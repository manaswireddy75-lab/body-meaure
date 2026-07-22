# Testing Guide - Body Measurement Tailor

## System Overview

The system measures body dimensions using two calibration methods:

### **Method 1: Credit Card Calibration** 💳
- Hold a credit card in your photos
- Most accurate method
- Automatically detected - no additional input needed

### **Method 2: Height-Based Calibration** 📏
- Enter your actual height
- Uses pose landmarks to calculate proportions
- Backup method if card not detected

---

## How to Test

### **Setup Checklist**
- [ ] Backend running on `http://localhost:8000`
- [ ] Frontend running on `http://localhost:3001`
- [ ] Camera access enabled in browser
- [ ] Good lighting for pose detection

### **Test Case 1: Card Calibration (Recommended)**
1. Open `http://localhost:3001` in browser
2. Select **"💳 Credit Card"** calibration method
3. Click **"📷 Take Front Photo"**
   - Hold a **standard credit card** at your side
   - Ensure your full body is visible
   - Click **"📷 Capture Photo"**
4. Click **"📹 Take Side Photo"**
   - Hold the credit card visible in frame
   - Show full side profile
   - Click **"📷 Capture Photo"**
5. **(Optional)** Enter your height as backup
6. Click **"✓ Submit Scan"**
7. ✅ **Expected**: Results show `💳 Card: ✓ Detected`

### **Test Case 2: Height-Based Calibration**
1. Open `http://localhost:3001` in browser
2. Select **"📏 Your Height"** calibration method
3. Click **"📷 Take Front Photo"**
   - **NO credit card needed**
   - Ensure full body is visible
   - Click **"📷 Capture Photo"**
4. Click **"📹 Take Side Photo"**
   - Show full side profile
   - Click **"📷 Capture Photo"**
5. **MUST enter your height** (e.g., 175 cm)
6. Click **"✓ Submit Scan"**
7. ✅ **Expected**: Results show `📏 Height: 175cm`

### **Test Case 3: Fallback (Card → Height)**
1. Select **"💳 Credit Card"** method
2. Take photos **WITHOUT credit card**
3. **DO enter your height**
4. Submit
5. ✅ **Expected**: System detects card failed, falls back to height
6. Results show `💳 Card: ✗ Not detected` (but still works)

---

## Error Scenarios

### ❌ Error: "Could not detect your pose"
- **Cause**: Full body not visible in photo
- **Fix**: Ensure entire body (head to feet) is in frame
- **Distance**: Stand 1-2 meters from camera

### ❌ Error: "Card not detected and no height provided"
- **Cause**: No credit card AND no height entered
- **Fix**: Add height input or include credit card in photos

### ❌ Error: "Height-based calibration failed"
- **Cause**: Unclear photos, poor lighting, or pose not detected
- **Fix**: Take photos in bright area, ensure full body visibility

### ❌ Error: "Camera permission denied"
- **Cause**: Browser doesn't have camera access
- **Fix**: Check browser camera permissions in settings

---

## Measurement Output

Expected measurements (example):
```
✓ Bust: 92.5 cm (◆ 85%)
✓ Waist: 78.3 cm (◆ 82%)
✓ Hip: 98.1 cm (◆ 88%)
✓ Shoulder Width: 43.2 cm (◆ 90%)
✓ Armhole Circumference: 35.4 cm (◆ 78%)
✓ Sleeve Length: 58.9 cm (◆ 85%)
✓ Total Length: 162.3 cm (◆ 92%)
Overall Confidence: HIGH
```

Confidence levels indicate accuracy:
- **HIGH (>85%)**: Excellent measurement
- **MEDIUM (70-85%)**: Good measurement
- **LOW (<70%)**: Consider retaking photos

---

## Tips for Accurate Measurements

1. **Lighting**: Use natural light or well-lit room
2. **Clothing**: Wear fitted clothes, not bulky
3. **Posture**: Stand straight, arms at sides
4. **Distance**: Stand 1-2 meters from camera
5. **Card**: If using card, hold clearly visible at body side
6. **Framing**: Full body must be visible in frame
7. **Background**: Plain background works best
8. **Angle**: 
   - **Front photo**: Face camera directly
   - **Side photo**: Stand perpendicular to camera

---

## Validation Checks

✅ **Card Method Success**: `card_detected: true`
✅ **Height Method Success**: `calibration_method: "height"`
✅ **All Measurements Present**: 7 measurements + confidence
✅ **Confidence Scores**: All between 0 and 1

---

## Backend Verification

Check backend health:
```bash
curl http://localhost:8000/health
# Expected: {"status":"ok"}
```

Test with sample request:
```bash
curl -X POST http://localhost:8000/measurements \
  -F "front_image=@front.jpg" \
  -F "side_image=@side.jpg" \
  -F "reference_type=card" \
  -F "user_height_cm=175"
```

---

## Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Port 8000 in use | Kill other services on port 8000 |
| Port 3001 not responding | Frontend may be on different port; check terminal |
| Camera not working | Check browser permissions, try Chrome/Edge |
| Measurements seem off | Ensure good lighting and full body in frame |
| Card not detected | Try better lighting, hold card more visible |
| Height calculation fails | Make sure pose is clearly detectable |

---

## Performance Notes

- **Processing time**: 2-5 seconds per scan
- **Accuracy**: Typically 80-95% confidence
- **Card detection**: Works best with standard credit card
- **Height input**: Improves accuracy by 5-10%

---

**Last Updated**: 2026-07-21
