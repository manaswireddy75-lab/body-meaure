import numpy as np

def compute_scale_from_height(pose_data: dict, user_height_cm: float):
    """
    Compute scale (mm per pixel) from user height and pose landmarks.
    
    Args:
        pose_data: Dictionary of pose landmarks with x, y, visibility
        user_height_cm: User's height in centimeters
        
    Returns:
        Scale in mm per pixel, or None if calculation fails
    """
    try:
        if not pose_data or len(pose_data) == 0:
            return None
        
        # Use shoulder and ankle landmarks to estimate scale
        # Landmark 11: Left Shoulder, Landmark 12: Right Shoulder
        # Landmark 23: Left Ankle, Landmark 24: Right Ankle
        
        if 11 not in pose_data or 12 not in pose_data or 23 not in pose_data or 24 not in pose_data:
            return None
        
        left_shoulder_y = pose_data[11]["y"]
        right_shoulder_y = pose_data[12]["y"]
        left_ankle_y = pose_data[23]["y"]
        right_ankle_y = pose_data[24]["y"]
        
        # Average shoulder Y position
        avg_shoulder_y = (left_shoulder_y + right_shoulder_y) / 2
        # Average ankle Y position
        avg_ankle_y = (left_ankle_y + right_ankle_y) / 2
        
        # Calculate pixel distance between shoulder and ankle
        pixel_distance = abs(avg_ankle_y - avg_shoulder_y)
        
        if pixel_distance == 0:
            return None
        
        # User height is approximately from shoulder to ankle
        # Assume shoulder to ankle is about 60% of total height
        estimated_height_mm = user_height_cm * 10 * 0.6  # 60% of height in mm
        
        scale_mm_per_px = estimated_height_mm / pixel_distance
        
        return max(0.1, min(10.0, scale_mm_per_px))  # Clamp between 0.1 and 10.0
        
    except (KeyError, ValueError, ZeroDivisionError):
        return None
