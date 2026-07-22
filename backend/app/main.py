from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import cv2
import numpy as np
from typing import Optional

from .calibrate import detect_card_and_scale
from .pose import run_mediapipe_pose
from .measurements import compute_measurements
from .scale_from_height import compute_scale_from_height

app = FastAPI()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allow all methods
    allow_headers=["*"],  # Allow all headers
)

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/measurements")
async def measure(
    front_image: UploadFile = File(...),
    side_image: UploadFile = File(...),
    reference_type: str = Form("card"),
    user_height_cm: Optional[float] = Form(None),
):
    """
    Calculate body measurements from front and side photos.
    
    Supports two calibration methods:
    1. Credit card detection (reference_type="card")
    2. User height fallback (if user_height_cm provided)
    """
    if reference_type != "card":
        raise HTTPException(status_code=400, detail="Only card reference is supported.")

    front_bytes = await front_image.read()
    side_bytes = await side_image.read()

    front = cv2.imdecode(np.frombuffer(front_bytes, np.uint8), cv2.IMREAD_COLOR)
    side = cv2.imdecode(np.frombuffer(side_bytes, np.uint8), cv2.IMREAD_COLOR)

    if front is None or side is None:
        raise HTTPException(status_code=400, detail="Invalid image format.")

    # Try to detect credit card in front and side images
    card_front, scale_f = detect_card_and_scale(front)
    card_side, scale_s = detect_card_and_scale(side)

    scale_mm_per_px = scale_f if scale_f is not None else scale_s
    card_detected = card_front is True or card_side is True
    used_height_fallback = False
    calibration_method = "card"

    # If card not detected, try height-based calibration
    if scale_mm_per_px is None:
        if user_height_cm is not None and user_height_cm > 0:
            # First detect pose to compute scale from height
            pose_temp = run_mediapipe_pose(front)
            if pose_temp is None:
                raise HTTPException(status_code=400, detail="POSE_NOT_DETECTED_FRONT")
            
            scale_mm_per_px = compute_scale_from_height(pose_temp, user_height_cm)
            if scale_mm_per_px is not None:
                used_height_fallback = True
                calibration_method = "height"
        
        # If still no scale, raise error
        if scale_mm_per_px is None:
            if user_height_cm is None or user_height_cm <= 0:
                raise HTTPException(
                    status_code=400, 
                    detail="CALIBRATION_FAILED_NO_HEIGHT"
                )
            else:
                raise HTTPException(
                    status_code=400, 
                    detail="SCALE_DETECTION_FAILED"
                )

    # Detect pose in both images
    pose_front = run_mediapipe_pose(front)
    pose_side = run_mediapipe_pose(side)

    if pose_front is None:
        raise HTTPException(status_code=400, detail="POSE_NOT_DETECTED_FRONT")
    if pose_side is None:
        raise HTTPException(status_code=400, detail="POSE_NOT_DETECTED_SIDE")

    # Compute measurements using detected pose and scale
    measurements, confidence = compute_measurements(pose_front, pose_side, scale_mm_per_px)

    return {
        "reference_type": reference_type,
        "calibration_method": calibration_method,
        "card_detected": card_detected,
        "used_height_fallback": used_height_fallback,
        "user_height_cm": user_height_cm,
        "scale_mm_per_pixel": scale_mm_per_px,
        **measurements,
        "confidence": confidence,
    }