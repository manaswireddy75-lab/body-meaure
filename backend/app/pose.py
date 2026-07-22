import cv2
import numpy as np

def run_mediapipe_pose(image: np.ndarray):
    import mediapipe as mp
    
    if image is None or image.size == 0:
        return None

    h, w = image.shape[:2]
    
    mp_pose = mp.solutions.pose

    with mp_pose.Pose(
        static_image_mode=True,
        model_complexity=1,
        min_detection_confidence=0.5
    ) as pose:
        rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        result = pose.process(rgb)

        if result.pose_landmarks is None:
            return None

        landmarks = {}
        for i, lm in enumerate(result.pose_landmarks.landmark):
            landmarks[i] = {
                "x": lm.x * w,
                "y": lm.y * h,
                "visibility": lm.visibility,
            }
        return landmarks