import cv2
import numpy as np

CARD_WIDTH_MM = 85.60
CARD_HEIGHT_MM = 53.98
CARD_ASPECT_RATIO = CARD_WIDTH_MM / CARD_HEIGHT_MM

def detect_card_and_scale(image: np.ndarray):
    if image is None or image.size == 0:
        return None, None

    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    gray = cv2.GaussianBlur(gray, (5, 5), 0)
    edges = cv2.Canny(gray, 50, 150)

    contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    best_rect = None
    best_diff = float("inf")
    h, w = gray.shape
    img_area = h * w

    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area < 0.005 * img_area:
            continue

        approx = cv2.approxPolyDP(cnt, 0.02 * cv2.arcLength(cnt, True), True)
        if len(approx) != 4:
            continue

        rect = cv2.minAreaRect(approx)
        (_, _), (rw, rh), _ = rect
        if rw == 0 or rh == 0:
            continue

        if rw < rh:
            rw, rh = rh, rw

        aspect = rw / rh
        diff = abs(aspect - CARD_ASPECT_RATIO)
        if diff < best_diff:
            best_diff = diff
            best_rect = rect

    if best_rect is None or best_diff > 0.25:
        return None, None

    (_, _), (width_px, height_px), _ = best_rect
    if width_px < height_px:
        width_px, height_px = height_px, width_px

    mm_per_pixel = CARD_WIDTH_MM / width_px
    if not (0.1 < mm_per_pixel < 2.5):
        return None, None

    return True, mm_per_pixel