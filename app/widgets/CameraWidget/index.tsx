"use client";

import { useState, useRef, useEffect } from "react";
import { getCurrentLocation, LocationData } from "@/app/utils/geolocation";
import { addWatermarkToImage, blobToFile } from "@/app/utils/watermark";
import styles from "./CameraWidget.module.scss";

export default function CameraWidget() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [isSupported, setIsSupported] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Check if camera API is supported
  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkSupport = () => {
      // Use browser's native secure context check (most reliable)
      const isSecureContext =
        window.isSecureContext ||
        window.location.protocol === "https:" ||
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1" ||
        window.location.hostname.endsWith(".localhost");

      // Check if navigator and mediaDevices exist
      const hasNavigator = typeof navigator !== "undefined";
      const hasMediaDevices =
        hasNavigator &&
        typeof navigator.mediaDevices !== "undefined" &&
        typeof navigator.mediaDevices.getUserMedia !== "undefined";

      if (!isSecureContext) {
        const currentUrl = window.location.href;
        setError(
          `Camera access requires HTTPS or localhost. Current URL: ${currentUrl}. Please access via https:// or localhost.`
        );
        setIsSupported(false);
        return;
      }

      if (!hasMediaDevices) {
        setError(
          "Camera API is not supported in this browser. Please use a modern browser like Chrome, Safari, or Firefox."
        );
        setIsSupported(false);
        return;
      }

      setIsSupported(true);
      setError(null);
    };

    checkSupport();
  }, []);

  // Helper function to get media stream with proper error handling
  const getUserMedia = async (
    constraints: MediaStreamConstraints
  ): Promise<MediaStream> => {
    if (typeof window === "undefined") {
      throw new Error("Camera access is only available in the browser.");
    }

    if (!navigator) {
      throw new Error("Navigator is not available.");
    }

    // Modern API (preferred)
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      return navigator.mediaDevices.getUserMedia(constraints);
    }

    // Legacy API fallback (for very old browsers)
    const getUserMediaLegacy =
      (navigator as any).getUserMedia ||
      (navigator as any).webkitGetUserMedia ||
      (navigator as any).mozGetUserMedia ||
      (navigator as any).msGetUserMedia;

    if (getUserMediaLegacy) {
      return new Promise((resolve, reject) => {
        getUserMediaLegacy.call(navigator, constraints, resolve, reject);
      });
    }

    throw new Error(
      "Camera API is not available. Please use a modern browser with HTTPS."
    );
  };

  // Request camera access
  const startCamera = async () => {
    // Check if we're on the client side
    if (typeof window === "undefined") {
      setError("Camera access is only available in the browser.");
      return;
    }

    // Check if mediaDevices is available
    if (
      !navigator ||
      (!navigator.mediaDevices?.getUserMedia &&
        !(navigator as any).getUserMedia &&
        !(navigator as any).webkitGetUserMedia &&
        !(navigator as any).mozGetUserMedia &&
        !(navigator as any).msGetUserMedia)
    ) {
      setError(
        "Camera API is not available. Please ensure you're using HTTPS and a supported browser."
      );
      return;
    }

    try {
      setError(null);
      
      // For mobile, try to use back camera first, fallback to any camera
      let constraints: MediaStreamConstraints = {
        video: {
          facingMode: "environment", // Use back camera on mobile
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      };

      let mediaStream: MediaStream;

      try {
        mediaStream = await getUserMedia(constraints);
      } catch (err: any) {
        // If back camera fails, try any camera
        if (
          err.name === "OverconstrainedError" ||
          err.name === "ConstraintNotSatisfiedError"
        ) {
          console.warn("Back camera not available, trying any camera...");
          constraints = {
            video: {
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            },
          };
          mediaStream = await getUserMedia(constraints);
        } else {
          throw err;
        }
      }

      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err: any) {
      let errorMessage = "Failed to access camera. ";
      
      if (
        err.name === "NotAllowedError" ||
        err.name === "PermissionDeniedError"
      ) {
        errorMessage +=
          "Please grant camera permissions in your browser settings.";
      } else if (
        err.name === "NotFoundError" ||
        err.name === "DevicesNotFoundError"
      ) {
        errorMessage += "No camera found on this device.";
      } else if (
        err.name === "NotReadableError" ||
        err.name === "TrackStartError"
      ) {
        errorMessage += "Camera is already in use by another application.";
      } else if (err.name === "SecurityError" || err.name === "PermissionDeniedError") {
        errorMessage +=
          "Camera access denied. Please enable camera permissions and ensure you're using HTTPS.";
      } else if (err.message) {
        errorMessage += err.message;
      } else {
        errorMessage += "Please check your camera permissions and try again.";
      }
      
      setError(errorMessage);
      console.error("Camera error:", err);
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsVideoReady(false);
  };

  // Convert canvas.toBlob to Promise
  const canvasToBlob = (canvas: HTMLCanvasElement): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("Failed to convert canvas to blob"));
          }
        },
        "image/jpeg",
        0.95
      );
    });
  };

  // Capture photo
  const capturePhoto = async () => {
    if (!videoRef.current || !canvasRef.current) {
      setError("Camera not ready");
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;

    // Check if video is ready
    if (video.readyState < 2) {
      setError("Video is not ready. Please wait a moment and try again.");
      return;
    }

    // Check if video has valid dimensions
    if (!video.videoWidth || !video.videoHeight) {
      setError("Video dimensions are invalid. Please restart the camera.");
      return;
    }

    try {
      setIsProcessing(true);
      setError(null);

      // Get current location
      const currentLocation = await getCurrentLocation();
      setLocation(currentLocation);

      if (currentLocation.error) {
        console.warn("Location error:", currentLocation.error);
        // Continue with default location if geolocation fails
      }

      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not get canvas context");
      }

      // Draw video frame to canvas
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Convert canvas to blob using Promise
      const blob = await canvasToBlob(canvas);

      // Create File from blob
      const imageFile = new File([blob], "photo.jpg", { type: "image/jpeg" });

      // Add watermark
      const locationData: LocationData = currentLocation.error
        ? { latitude: 0, longitude: 0, address: "Location unavailable" }
        : currentLocation;

      const watermarkedBlob = await addWatermarkToImage(imageFile, locationData);

      // Create preview URL
      const imageUrl = URL.createObjectURL(watermarkedBlob);
      setCapturedImage(imageUrl);

      setIsProcessing(false);
    } catch (err) {
      setIsProcessing(false);
      const errorMessage =
        err instanceof Error ? err.message : "Failed to capture photo";
      setError(errorMessage);
      console.error("Capture error:", err);
    }
  };

  // Download photo
  const downloadPhoto = () => {
    if (!capturedImage) return;

    const link = document.createElement("a");
    link.href = capturedImage;
    link.download = `geocamera-${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Reset and take another photo
  const resetCapture = () => {
    setCapturedImage(null);
    setLocation(null);
    if (capturedImage) {
      URL.revokeObjectURL(capturedImage);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
      if (capturedImage) {
        URL.revokeObjectURL(capturedImage);
      }
    };
  }, [capturedImage]);

  return (
    <div className={styles.cameraWidget}>
      <div className={styles.container}>
        {!stream && !capturedImage && (
          <div className={styles.startScreen}>
            <h2 className={styles.title}>Geo Camera</h2>
            <p className={styles.description}>
              Take photos with automatic geolocation and timestamp watermark
            </p>
            {isSupported === false && (
              <div className={styles.warning}>
                <p>
                  <strong>⚠️ Secure Connection Required</strong>
                </p>
                <p style={{ fontSize: "0.85rem", marginTop: "0.5rem" }}>
                  Camera access requires HTTPS or localhost. Current URL:{" "}
                  <code style={{ fontSize: "0.8rem", wordBreak: "break-all" }}>
                    {typeof window !== "undefined" ? window.location.href : ""}
                  </code>
                </p>
                <div
                  style={{
                    fontSize: "0.85rem",
                    marginTop: "1rem",
                    textAlign: "left",
                  }}
                >
                  <p>
                    <strong>To fix this:</strong>
                  </p>
                  <ul style={{ margin: "0.5rem 0", paddingLeft: "1.5rem" }}>
                    <li>Access via <code>http://localhost:3000</code> on the same device</li>
                    <li>Or set up HTTPS for local development</li>
                    <li>Or deploy to a service with HTTPS (Vercel, Netlify, etc.)</li>
                  </ul>
                </div>
              </div>
            )}
            <button
              className={`${styles.button} ${styles.primary}`}
              onClick={startCamera}
              disabled={isSupported === false}
            >
              Start Camera
            </button>
          </div>
        )}

        {stream && !capturedImage && (
          <div className={styles.cameraView}>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={styles.video}
              onLoadedMetadata={() => {
                // Video metadata loaded, ready for capture
                if (videoRef.current?.videoWidth && videoRef.current?.videoHeight) {
                  setIsVideoReady(true);
                  console.log("Video ready:", {
                    width: videoRef.current.videoWidth,
                    height: videoRef.current.videoHeight,
                  });
                }
              }}
              onError={() => {
                setIsVideoReady(false);
                setError("Failed to load video stream");
              }}
            />
            <canvas ref={canvasRef} style={{ display: "none" }} />
            <div className={styles.controls}>
              <button
                className={`${styles.button} ${styles.secondary}`}
                onClick={stopCamera}
              >
                Stop Camera
              </button>
              <button
                className={`${styles.button} ${styles.primary} ${styles.captureButton}`}
                onClick={capturePhoto}
                disabled={isProcessing || !isVideoReady}
              >
                {isProcessing
                  ? "Processing..."
                  : !isVideoReady
                  ? "Loading..."
                  : "📷 Capture"}
              </button>
            </div>
          </div>
        )}

        {capturedImage && (
          <div className={styles.previewView}>
            <img
              src={capturedImage}
              alt="Captured photo with watermark"
              className={styles.previewImage}
            />
            {location && (
              <div className={styles.locationInfo}>
                <p>
                  <strong>Location:</strong>{" "}
                  {location.address || "Location unavailable"}
                </p>
                {!location.error && (
                  <p>
                    <strong>Coordinates:</strong> {location.latitude.toFixed(6)},{" "}
                    {location.longitude.toFixed(6)}
                  </p>
                )}
              </div>
            )}
            <div className={styles.controls}>
              <button
                className={`${styles.button} ${styles.secondary}`}
                onClick={resetCapture}
              >
                Take Another
              </button>
              <button
                className={`${styles.button} ${styles.primary}`}
                onClick={downloadPhoto}
              >
                Download Photo
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className={styles.error}>
            <p>{error}</p>
            <button
              className={`${styles.button} ${styles.secondary}`}
              onClick={() => setError(null)}
            >
              Dismiss
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

