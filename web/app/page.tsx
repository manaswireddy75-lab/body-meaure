"use client";

import React, { useState, useRef, useEffect } from "react";

type Result = {
  reference_type: string;
  calibration_method: "card" | "height";
  card_detected: boolean;
  used_height_fallback: boolean;
  user_height_cm: number | null;
  scale_mm_per_pixel: number;
  bust_cm: number;
  waist_cm: number;
  hip_cm: number;
  shoulder_width_cm: number;
  armhole_circumference_cm: number;
  sleeve_length_cm: number;
  total_length_cm: number;
  confidence: {
    overall: string;
    bust: number;
    waist: number;
    hip: number;
    shoulder_width: number;
    armhole_circumference: number;
    sleeve_length: number;
    total_length: number;
  };
};

// Use relative API path so the frontend can proxy requests to the backend (avoids mixed-content issues when using HTTPS tunnels)
const API_URL = ""; // not used directly; fetch uses relative path `/api/measurements` below

export default function Page() {
  const [frontImage, setFrontImage] = useState<File | null>(null);
  const [sideImage, setSideImage] = useState<File | null>(null);
  const [frontPreview, setFrontPreview] = useState<string>("");
  const [sidePreview, setSidePreview] = useState<string>("");
  const [userHeightCm, setUserHeightCm] = useState<string>("");
  const [calibrationMethod, setCalibrationMethod] = useState<"card" | "height">("card");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [result, setResult] = useState<Result | null>(null);
  
  // Camera states
  const [cameraActive, setCameraActive] = useState<"front" | "side" | null>(null);
  const [cameraPermission, setCameraPermission] = useState<boolean>(true);
  const [timerCount, setTimerCount] = useState<number>(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Timer effect
  useEffect(() => {
    if (cameraActive && timerCount > 0) {
      timerRef.current = setTimeout(() => {
        setTimerCount(timerCount - 1);
      }, 1000);
    } else if (cameraActive && timerCount === 0 && videoRef.current?.videoWidth) {
      // Auto-capture when timer reaches 0 and video is ready
      setTimeout(() => {
        capturePhoto();
      }, 100);
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [cameraActive, timerCount]);

  // Start timer when camera opens
  useEffect(() => {
    if (cameraActive) {
      setTimerCount(4);
    }
  }, [cameraActive]);
  const startCamera = async (type: "front" | "side") => {
    try {
      setError("");
      
      // Stop any existing stream first
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: "user",
          width: { ideal: 1280 }, 
          height: { ideal: 720 },
          aspectRatio: { ideal: 16 / 9 }
        },
        audio: false,
      });
      
      streamRef.current = stream;
      setCameraActive(type);
      
      // Set the stream to video element after a short delay to ensure DOM is ready
      setTimeout(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          videoRef.current.play().catch((err) => {
            console.error("Error playing video:", err);
            setError("Failed to start video playback. Please refresh and try again.");
          });
        }
      }, 100);
    } catch (err: any) {
      setCameraPermission(false);
      const errorMsg = err?.name === 'NotAllowedError' 
        ? "Camera permission denied. Please enable camera access in your browser settings."
        : err?.name === 'NotFoundError'
        ? "No camera found. Please ensure your device has a camera."
        : `Camera error: ${err?.message || 'Unknown error'}`;
      setError(errorMsg);
      console.error("Camera error:", err);
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(null);
    setTimerCount(0);
  };

  // Capture photo
  const capturePhoto = async () => {
    if (!videoRef.current || !canvasRef.current) {
      setError("Camera not ready. Please try again.");
      return;
    }

    if (videoRef.current.videoWidth === 0 || videoRef.current.videoHeight === 0) {
      setError("Video stream not loaded yet. Please wait a moment and try again.");
      return;
    }

    const context = canvasRef.current.getContext("2d");
    if (!context) {
      setError("Failed to access canvas. Please refresh the page.");
      return;
    }

    // Set canvas size to match video
    canvasRef.current.width = videoRef.current.videoWidth;
    canvasRef.current.height = videoRef.current.videoHeight;

    // Draw video frame to canvas
    context.drawImage(videoRef.current, 0, 0);

    // Convert canvas to blob
    canvasRef.current.toBlob((blob) => {
      if (!blob) {
        setError("Failed to capture image. Please try again.");
        return;
      }

      const file = new File([blob], `${cameraActive}_image.jpg`, { type: "image/jpeg" });
      const preview = canvasRef.current?.toDataURL("image/jpeg") || "";

      if (cameraActive === "front") {
        setFrontImage(file);
        setFrontPreview(preview);
      } else if (cameraActive === "side") {
        setSideImage(file);
        setSidePreview(preview);
      }

      stopCamera();
    }, "image/jpeg", 0.95);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setResult(null);

    // Validation
    if (!frontImage || !sideImage) {
      setError("Please capture both front and side photos.");
      return;
    }

    // Validate calibration method requirements
    if (calibrationMethod === "height") {
      if (!userHeightCm.trim()) {
        setError("Please enter your height for calibration.");
        return;
      }
      const height = parseFloat(userHeightCm);
      if (isNaN(height) || height < 100 || height > 250) {
        setError("Please enter a valid height between 100cm and 250cm.");
        return;
      }
    }

    const formData = new FormData();
    formData.append("front_image", frontImage);
    formData.append("side_image", sideImage);
    formData.append("reference_type", "card");

    // Only send height if using height-based calibration
    if (calibrationMethod === "height" && userHeightCm.trim()) {
      formData.append("user_height_cm", userHeightCm);
    }

    try {
      setLoading(true);
      // Use relative path so Next.js rewrites/proxy will forward to backend
      const response = await fetch(`/api/measurements`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        const detail = data.detail || "Request failed. Please try again.";
        
        // Provide helpful error messages based on error type and calibration method
        if (detail === "POSE_NOT_DETECTED_FRONT") {
          setError("❌ Could not detect your pose in the front photo. Ensure your full body is visible and centered in the frame.");
        } else if (detail === "POSE_NOT_DETECTED_SIDE") {
          setError("❌ Could not detect your pose in the side photo. Ensure your full body is visible and centered in the frame.");
        } else if (detail === "CALIBRATION_FAILED_NO_HEIGHT") {
          setError("❌ Credit card not detected and no height provided. Please either include a credit card in your photos or provide your height.");
        } else if (detail === "SCALE_DETECTION_FAILED") {
          if (calibrationMethod === "card") {
            setError("❌ Card calibration failed. Try including a credit card in both photos or switch to height-based calibration.");
          } else {
            setError("❌ Height-based calibration failed. Please verify your height and try with clearer photos.");
          }
        } else {
          setError(`❌ ${detail}`);
        }
        return;
      }

      setResult(data);
      // Reset form after successful submission
      setFrontImage(null);
      setSideImage(null);
      setFrontPreview("");
      setSidePreview("");
      setUserHeightCm("");
    } catch (err) {
      setError(
        `Network error. Please make sure the backend server is running at ${API_URL}`
      );
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container">
      <h1 className="title">📏 Body Measurement Scanner</h1>
      <p className="subtitle">
        Take front and side photos to get your accurate body measurements
      </p>

      {!cameraPermission && (
        <div className="error-banner">
          📷 Camera access is required. Please enable camera permissions in your browser settings.
        </div>
      )}

      <form onSubmit={handleSubmit} className="form">
        {/* Calibration Method Section */}
        <div className="calibration-section">
          <h2 className="section-title">🎯 Choose Calibration Method</h2>
          <p className="section-description">Select how to calibrate body measurements</p>
          
          <div className="calibration-options">
            <label className="calibration-option">
              <input
                type="radio"
                name="calibration"
                value="card"
                checked={calibrationMethod === "card"}
                onChange={(e) => setCalibrationMethod(e.target.value as "card" | "height")}
                className="radio-input"
                disabled={loading}
              />
              <span className="option-label">
                <span className="option-icon">💳</span>
                <span className="option-text">
                  <span className="option-title">Credit Card</span>
                  <span className="option-description">Hold a credit card in your photo for precise calibration</span>
                </span>
              </span>
            </label>

            <label className="calibration-option">
              <input
                type="radio"
                name="calibration"
                value="height"
                checked={calibrationMethod === "height"}
                onChange={(e) => setCalibrationMethod(e.target.value as "card" | "height")}
                className="radio-input"
                disabled={loading}
              />
              <span className="option-label">
                <span className="option-icon">📏</span>
                <span className="option-text">
                  <span className="option-title">Your Height</span>
                  <span className="option-description">Enter your height for body proportion calibration</span>
                </span>
              </span>
            </label>
          </div>
        </div>
        {/* Camera Section */}
        {cameraActive && (
          <div className="camera-modal">
            <div className="camera-container">
              <div className="camera-header">
                <h2>{cameraActive === "front" ? "📸 Front Photo" : "📹 Side Photo"}</h2>
                <p>Position yourself clearly in the frame</p>
              </div>
              
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="camera-video"
              />
              
              {/* Timer Display */}
              <div className="camera-timer">
                <span className="timer-number">{timerCount}</span>
              </div>
              
              <canvas ref={canvasRef} className="hidden-canvas" />

              <div className="camera-controls">
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="capture-btn"
                >
                  📷 Capture Now
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="cancel-btn"
                >
                  ✕ Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="form-group">
          <label className="label-text">Front Photo *</label>
          {frontPreview ? (
            <div className="preview-container">
              <img
                src={frontPreview}
                alt="Front preview"
                className="preview-image"
              />
              <div className="preview-actions">
                <button
                  type="button"
                  onClick={() => {
                    setFrontImage(null);
                    setFrontPreview("");
                  }}
                  className="remove-btn"
                >
                  ✕ Remove
                </button>
                <button
                  type="button"
                  onClick={() => startCamera("front")}
                  className="retake-btn"
                  disabled={loading}
                >
                  🔄 Retake
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => startCamera("front")}
              className="camera-btn"
              disabled={loading || cameraActive !== null}
            >
              📷 Take Front Photo
            </button>
          )}
        </div>

        <div className="form-group">
          <label className="label-text">Side Photo *</label>
          {sidePreview ? (
            <div className="preview-container">
              <img
                src={sidePreview}
                alt="Side preview"
                className="preview-image"
              />
              <div className="preview-actions">
                <button
                  type="button"
                  onClick={() => {
                    setSideImage(null);
                    setSidePreview("");
                  }}
                  className="remove-btn"
                >
                  ✕ Remove
                </button>
                <button
                  type="button"
                  onClick={() => startCamera("side")}
                  className="retake-btn"
                  disabled={loading}
                >
                  🔄 Retake
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => startCamera("side")}
              className="camera-btn"
              disabled={loading || cameraActive !== null}
            >
              📹 Take Side Photo
            </button>
          )}
        </div>

        <div className="form-group">
          <label className="label-text" htmlFor="height-cm">
            Your Height {calibrationMethod === "height" && <span className="required">*</span>}
            {calibrationMethod === "card" && <span className="optional">(Optional)</span>}
          </label>
          <input
            id="height-cm"
            className="input-field"
            type="number"
            value={userHeightCm}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setUserHeightCm(e.target.value)
            }
            placeholder="e.g. 175"
            min="100"
            max="250"
            disabled={loading}
          />
          {calibrationMethod === "height" && (
            <p className="field-hint">
              📝 Your height is required for calibration when not using a credit card
            </p>
          )}
          {calibrationMethod === "card" && (
            <p className="field-hint">
              💡 Optional: Adding your height as backup if card detection fails
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || !frontImage || !sideImage}
          className="submit-btn"
        >
          {loading ? "⏳ Processing..." : "✓ Submit Scan"}
        </button>
      </form>

      {error && <div className="error-banner">{error}</div>}

      {result && (
        <div className="results-card">
          <h2 className="results-title">📊 Measurement Results</h2>
          <div className="measurements-grid">
            <div className="measurement-item">
              <span className="measurement-label">Bust</span>
              <span className="measurement-value">{result.bust_cm.toFixed(1)} cm</span>
              <span className="measurement-confidence">
                ◆ {(result.confidence.bust * 100).toFixed(0)}%
              </span>
            </div>
            <div className="measurement-item">
              <span className="measurement-label">Waist</span>
              <span className="measurement-value">{result.waist_cm.toFixed(1)} cm</span>
              <span className="measurement-confidence">
                ◆ {(result.confidence.waist * 100).toFixed(0)}%
              </span>
            </div>
            <div className="measurement-item">
              <span className="measurement-label">Hip</span>
              <span className="measurement-value">{result.hip_cm.toFixed(1)} cm</span>
              <span className="measurement-confidence">
                ◆ {(result.confidence.hip * 100).toFixed(0)}%
              </span>
            </div>
            <div className="measurement-item">
              <span className="measurement-label">Shoulder Width</span>
              <span className="measurement-value">{result.shoulder_width_cm.toFixed(1)} cm</span>
              <span className="measurement-confidence">
                ◆ {(result.confidence.shoulder_width * 100).toFixed(0)}%
              </span>
            </div>
            <div className="measurement-item">
              <span className="measurement-label">Armhole Circumference</span>
              <span className="measurement-value">{result.armhole_circumference_cm.toFixed(1)} cm</span>
              <span className="measurement-confidence">
                ◆ {(result.confidence.armhole_circumference * 100).toFixed(0)}%
              </span>
            </div>
            <div className="measurement-item">
              <span className="measurement-label">Sleeve Length</span>
              <span className="measurement-value">{result.sleeve_length_cm.toFixed(1)} cm</span>
              <span className="measurement-confidence">
                ◆ {(result.confidence.sleeve_length * 100).toFixed(0)}%
              </span>
            </div>
            <div className="measurement-item">
              <span className="measurement-label">Total Length</span>
              <span className="measurement-value">{result.total_length_cm.toFixed(1)} cm</span>
              <span className="measurement-confidence">
                ◆ {(result.confidence.total_length * 100).toFixed(0)}%
              </span>
            </div>
            <div className="measurement-item">
              <span className="measurement-label">Overall Confidence</span>
              <span className="measurement-value">{result.confidence.overall}</span>
              <span className="measurement-confidence">
                {result.calibration_method === "card" 
                  ? `💳 Card: ${result.card_detected ? "✓ Detected" : "✗ Not detected"}`
                  : `📏 Height: ${result.user_height_cm}cm`
                }
              </span>
            </div>
          </div>

          <details className="json-details">
            <summary>View Raw Data</summary>
            <pre className="json-output">
              {JSON.stringify(result, null, 2)}
            </pre>
          </details>
        </div>
      )}
    </main>
  );
}