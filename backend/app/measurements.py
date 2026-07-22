import math
from typing import Dict, Any, Tuple

def distance(p1: Dict[str, float], p2: Dict[str, float]) -> float:
    return math.hypot(p1["x"] - p2["x"], p1["y"] - p2["y"])

def shoulder_width_cm(pose_front: Dict[int, Dict[str, float]], cm_per_pixel: float) -> float:
    return distance(pose_front[11], pose_front[12]) * cm_per_pixel

def waist_level_y(pose_front: Dict[int, Dict[str, float]]) -> float:
    shoulder_y = (pose_front[11]["y"] + pose_front[12]["y"]) / 2.0
    hip_y = (pose_front[23]["y"] + pose_front[24]["y"]) / 2.0
    return shoulder_y + (hip_y - shoulder_y) * 0.55

def bust_level_y(pose_front: Dict[int, Dict[str, float]]) -> float:
    shoulder_y = (pose_front[11]["y"] + pose_front[12]["y"]) / 2.0
    waist_y = waist_level_y(pose_front)
    return shoulder_y + (waist_y - shoulder_y) * 0.35

def hip_level_y(pose_front: Dict[int, Dict[str, float]]) -> float:
    return (pose_front[23]["y"] + pose_front[24]["y"]) / 2.0

def horizontal_width_at_y(pose: Dict[int, Dict[str, float]], y_px: float, cm_per_pixel: float, level_name: str) -> float:
    sw = shoulder_width_cm(pose, cm_per_pixel)

    if level_name == "bust":
        return sw * 1.15
    if level_name == "waist":
        return sw * 0.85
    if level_name == "hip":
        return sw * 1.20
    return sw

def circumference_from_width_depth(width_cm: float, depth_cm: float) -> float:
    return math.pi * math.sqrt((width_cm ** 2 + depth_cm ** 2) / 2.0)

def bust_circumference_cm(pose_front, pose_side, cm_per_pixel):
    width_cm = horizontal_width_at_y(pose_front, bust_level_y(pose_front), cm_per_pixel, "bust")
    depth_cm = horizontal_width_at_y(pose_side, bust_level_y(pose_side), cm_per_pixel, "bust")
    return circumference_from_width_depth(width_cm, depth_cm)

def waist_circumference_cm(pose_front, pose_side, cm_per_pixel):
    width_cm = horizontal_width_at_y(pose_front, waist_level_y(pose_front), cm_per_pixel, "waist")
    depth_cm = horizontal_width_at_y(pose_side, waist_level_y(pose_side), cm_per_pixel, "waist")
    return circumference_from_width_depth(width_cm, depth_cm)

def hip_circumference_cm(pose_front, pose_side, cm_per_pixel):
    width_cm = horizontal_width_at_y(pose_front, hip_level_y(pose_front), cm_per_pixel, "hip")
    depth_cm = horizontal_width_at_y(pose_side, hip_level_y(pose_side), cm_per_pixel, "hip")
    return circumference_from_width_depth(width_cm, depth_cm)

def sleeve_length_cm(pose_front, cm_per_pixel):
    shoulder = pose_front[12]
    elbow = pose_front[14]
    wrist = pose_front[16]
    return (distance(shoulder, elbow) + distance(elbow, wrist)) * cm_per_pixel

def total_length_cm(pose_front, cm_per_pixel, end_landmark="ankle"):
    shoulder = pose_front[12]
    if end_landmark == "ankle":
        end = pose_front[28]
    elif end_landmark == "knee":
        end = pose_front[26]
    else:
        end = pose_front[24]
    return abs(shoulder["y"] - end["y"]) * cm_per_pixel

def armhole_circumference_cm(shoulder_width: float, bust_circumference: float) -> float:
    return 0.35 * bust_circumference + 0.15 * shoulder_width

def compute_measurements(pose_front, pose_side, mm_per_pixel) -> Tuple[Dict[str, float], Dict[str, Any]]:
    cm_per_pixel = mm_per_pixel / 10.0

    sw = shoulder_width_cm(pose_front, cm_per_pixel)
    bust = bust_circumference_cm(pose_front, pose_side, cm_per_pixel)
    waist = waist_circumference_cm(pose_front, pose_side, cm_per_pixel)
    hip = hip_circumference_cm(pose_front, pose_side, cm_per_pixel)
    sleeve = sleeve_length_cm(pose_front, cm_per_pixel)
    total = total_length_cm(pose_front, cm_per_pixel, "ankle")
    armhole = armhole_circumference_cm(sw, bust)

    measurements = {
        "bust_cm": bust,
        "waist_cm": waist,
        "hip_cm": hip,
        "shoulder_width_cm": sw,
        "armhole_circumference_cm": armhole,
        "sleeve_length_cm": sleeve,
        "total_length_cm": total,
    }

    confidence = {
        "overall": "medium",
        "bust": 0.75,
        "waist": 0.75,
        "hip": 0.75,
        "shoulder_width": 0.85,
        "armhole_circumference": 0.65,
        "sleeve_length": 0.80,
        "total_length": 0.80,
    }

    return measurements, confidence