"use client";

import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
import { Camera, CameraOff, ImageUp } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

interface DetectedBarcode {
  rawValue: string;
}

interface BarcodeDetectorInstance {
  detect(image: ImageBitmapSource): Promise<DetectedBarcode[]>;
}

interface BarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): BarcodeDetectorInstance;
  getSupportedFormats?: () => Promise<string[]>;
}

type WindowWithBarcodeDetector = Window & {
  BarcodeDetector?: BarcodeDetectorConstructor;
};

type QrScannerProps = {
  disabled?: boolean;
  onDetected: (code: string) => Promise<void> | void;
};

function getBarcodeDetector(): BarcodeDetectorConstructor | null {
  if (typeof window === "undefined") return null;
  return (window as WindowWithBarcodeDetector).BarcodeDetector ?? null;
}

async function hasNativeQrDetector(): Promise<boolean> {
  const Detector = getBarcodeDetector();
  if (!Detector) return false;
  if (typeof Detector.getSupportedFormats !== "function") return true;
  try {
    const formats = await Detector.getSupportedFormats();
    return formats.includes("qr_code");
  } catch {
    return false;
  }
}

/**
 * Staff QR code scanner supporting live camera capture and uploaded QR images.
 * Uses the native browser BarcodeDetector API when available and falls back to
 * @zxing/browser on devices without BarcodeDetector support.
 */
export function QrScanner({ disabled = false, onDetected }: QrScannerProps) {
  const [useNativeDetector, setUseNativeDetector] = useState<boolean | null>(
    null,
  );
  const [cameraActive, setCameraActive] = useState(false);
  const [scanningImage, setScanningImage] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<number | null>(null);
  const zxingControlsRef = useRef<IScannerControls | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const processingRef = useRef(false);

  const stopCamera = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (zxingControlsRef.current) {
      zxingControlsRef.current.stop();
      zxingControlsRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    hasNativeQrDetector().then((supported) => {
      if (!cancelled) {
        setUseNativeDetector(supported);
      }
    });
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [stopCamera]);

  const handleDecodedValue = useCallback(
    async (rawValue: string) => {
      const code = rawValue.trim();
      if (code.length !== 10) {
        setScannerError(
          `Invalid QR code: expected a 10-character ticket code (got ${code.length}).`,
        );
        return;
      }

      setScannerError(null);
      await onDetected(code);
    },
    [onDetected],
  );

  async function startCamera() {
    setScannerError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setScannerError("Camera access is not available in this browser.");
      return;
    }

    if (useNativeDetector === null) {
      setUseNativeDetector(await hasNativeQrDetector());
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "OverconstrainedError") {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
        } catch (fallbackErr) {
          setScannerError(
            fallbackErr instanceof Error
              ? fallbackErr.message
              : "Failed to access camera.",
          );
          return;
        }
      } else {
        setScannerError(
          err instanceof Error ? err.message : "Failed to access camera.",
        );
        return;
      }
    }

    streamRef.current = stream;
    setCameraActive(true);
  }

  useEffect(() => {
    if (!cameraActive || !streamRef.current || !videoRef.current) return;

    const videoEl = videoRef.current;
    const stream = streamRef.current;
    processingRef.current = false;

    const Detector = useNativeDetector ? getBarcodeDetector() : null;

    if (Detector) {
      videoEl.srcObject = stream;
      videoEl.play().catch(() => {
        // Ignore autoplay errors if browser blocks unmuted play; video is muted.
      });

      const detector = new Detector({ formats: ["qr_code"] });
      intervalRef.current = window.setInterval(async () => {
        if (
          processingRef.current ||
          videoEl.readyState < HTMLMediaElement.HAVE_ENOUGH_DATA
        ) {
          return;
        }

        processingRef.current = true;
        try {
          const codes = await detector.detect(videoEl);
          const firstValue = codes[0]?.rawValue?.trim();
          if (firstValue) {
            stopCamera();
            await handleDecodedValue(firstValue);
          }
        } catch {
          // Ignore transient frame decode errors while scanning.
        } finally {
          processingRef.current = false;
        }
      }, 200);

      return () => {
        if (intervalRef.current !== null) {
          window.clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      };
    }

    let cancelled = false;
    const reader = new BrowserQRCodeReader();

    reader
      .decodeFromStream(stream, videoEl, async (result, _error, controls) => {
        if (cancelled || processingRef.current) return;
        const text = result?.getText().trim();
        if (!text) return;

        processingRef.current = true;
        controls.stop();
        zxingControlsRef.current = null;
        stopCamera();
        try {
          await handleDecodedValue(text);
        } finally {
          processingRef.current = false;
        }
      })
      .then((controls) => {
        if (cancelled) {
          controls.stop();
          return;
        }
        zxingControlsRef.current = controls;
      })
      .catch((err) => {
        if (!cancelled) {
          stopCamera();
          setScannerError(
            err instanceof Error ? err.message : "Failed to start QR scanner.",
          );
        }
      });

    return () => {
      cancelled = true;
      if (zxingControlsRef.current) {
        zxingControlsRef.current.stop();
        zxingControlsRef.current = null;
      }
    };
  }, [cameraActive, useNativeDetector, stopCamera, handleDecodedValue]);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setScannerError(null);
    setScanningImage(true);
    try {
      const canUseNative = useNativeDetector ?? (await hasNativeQrDetector());
      const Detector = canUseNative ? getBarcodeDetector() : null;

      let decodedText: string | undefined;

      if (Detector) {
        const detector = new Detector({ formats: ["qr_code"] });
        const bitmap = await createImageBitmap(file);
        try {
          const codes = await detector.detect(bitmap);
          decodedText = codes[0]?.rawValue?.trim();
        } finally {
          bitmap.close();
        }
      } else {
        const reader = new BrowserQRCodeReader();
        const objectUrl = URL.createObjectURL(file);
        try {
          const result = await reader.decodeFromImageUrl(objectUrl);
          decodedText = result.getText().trim();
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      }

      if (!decodedText) {
        setScannerError("No QR code found in the selected image.");
        return;
      }
      await handleDecodedValue(decodedText);
    } catch (err) {
      if (err instanceof Error && err.name === "NotFoundException") {
        setScannerError("No QR code found in the selected image.");
      } else {
        setScannerError(
          err instanceof Error ? err.message : "Failed to scan QR image.",
        );
      }
    } finally {
      setScanningImage(false);
    }
  }

  return (
    <div className="space-y-3 border-t border-border pt-4">
      <div className="flex flex-wrap items-center gap-2">
        {cameraActive ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={stopCamera}
          >
            <CameraOff className="h-4 w-4 mr-1.5" />
            Stop camera
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={startCamera}
          >
            <Camera className="h-4 w-4 mr-1.5" />
            Scan QR code
          </Button>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || scanningImage}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImageUp className="h-4 w-4 mr-1.5" />
          {scanningImage ? "Scanning image..." : "Scan QR image"}
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageUpload}
          aria-label="Upload QR code image"
        />
      </div>

      {scannerError && (
        <p className="text-xs text-destructive">{scannerError}</p>
      )}

      {cameraActive && (
        <div className="space-y-2">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className="w-full max-w-md max-h-72 rounded-md border border-border bg-black object-cover"
          />
          <p className="text-xs text-muted-foreground">
            Point the camera at the attendee&apos;s QR code to validate
            automatically.
          </p>
        </div>
      )}
    </div>
  );
}
