"use client";

import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
import { Camera, CameraOff, ImageUp, ScanLine } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
  autoStart?: boolean;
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
 * Mobile-first QR scanner with full-bleed camera viewfinder, targeting reticle,
 * native BarcodeDetector + @zxing/browser fallback, and image upload fallback.
 */
export function QrScanner({
  disabled = false,
  autoStart = false,
  onDetected,
}: QrScannerProps) {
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
  const autoStartedRef = useRef(false);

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

  const handleDecodedValue = useCallback(
    async (rawValue: string) => {
      const code = rawValue.trim();
      if (!code) {
        setScannerError("QR code was empty.");
        return;
      }
      setScannerError(null);
      await onDetected(code);
    },
    [onDetected],
  );

  const startCamera = useCallback(async () => {
    setScannerError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setScannerError(
        "Camera access is unavailable in this browser. Use manual entry or upload a QR image below.",
      );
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
  }, [useNativeDetector]);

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

  useEffect(() => {
    if (autoStart && !autoStartedRef.current && !disabled) {
      autoStartedRef.current = true;
      startCamera();
    }
  }, [autoStart, disabled, startCamera]);

  useEffect(() => {
    if (!cameraActive || !streamRef.current || !videoRef.current) return;

    const videoEl = videoRef.current;
    const stream = streamRef.current;
    processingRef.current = false;

    const Detector = useNativeDetector ? getBarcodeDetector() : null;

    if (Detector) {
      videoEl.srcObject = stream;
      videoEl.play().catch(() => {});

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
          // Ignore transient frame decode errors
        } finally {
          processingRef.current = false;
        }
      }, 180);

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
    <div className="space-y-3">
      {/* Camera Viewfinder */}
      <div
        className={cn(
          "relative overflow-hidden rounded-3xl border border-border bg-zinc-950 text-white",
          cameraActive ? "h-[46vh] min-h-[280px] max-h-[440px]" : "h-56",
        )}
      >
        {cameraActive ? (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="h-full w-full object-cover"
            />
            {/* Corner Reticle Overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25"
            >
              <div className="relative h-52 w-52 sm:h-60 sm:w-60">
                <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-2xl border-l-4 border-t-4 border-primary" />
                <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-2xl border-r-4 border-t-4 border-primary" />
                <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-2xl border-b-4 border-l-4 border-primary" />
                <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-2xl border-b-4 border-r-4 border-primary" />
                <div className="absolute inset-x-3 top-1/2 h-0.5 bg-primary/80 shadow-[0_0_12px_var(--primary)] animate-pulse" />
              </div>
            </div>
            <div className="absolute inset-x-0 bottom-3 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
                <ScanLine className="h-3.5 w-3.5 text-primary" />
                Align attendee QR code inside frame
              </span>
            </div>
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
              <Camera className="h-7 w-7 text-primary" />
            </div>
            <div className="space-y-1">
              <p className="font-display text-base font-semibold">
                Door Camera Ready
              </p>
              <p className="text-xs text-zinc-400 max-w-xs">
                Tap below to open your rear camera and scan guest passes
                hands-free.
              </p>
            </div>
          </div>
        )}
      </div>

      {scannerError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs sm:text-sm text-destructive"
        >
          {scannerError}
        </div>
      )}

      {/* One-handed Large Touch Controls */}
      <div className="grid grid-cols-2 gap-2.5">
        {cameraActive ? (
          <Button
            type="button"
            variant="destructive"
            size="xl"
            className="col-span-1"
            onClick={stopCamera}
          >
            <CameraOff className="h-5 w-5" />
            Stop Camera
          </Button>
        ) : (
          <Button
            type="button"
            size="xl"
            className="col-span-1"
            disabled={disabled}
            onClick={startCamera}
          >
            <Camera className="h-5 w-5" />
            Open Camera
          </Button>
        )}

        <Button
          type="button"
          variant="outline"
          size="xl"
          disabled={disabled || scanningImage}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImageUp className="h-5 w-5" />
          {scanningImage ? "Reading..." : "QR Image"}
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
    </div>
  );
}
