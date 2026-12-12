"use client";

import { Camera, CameraOff, ImageUp, ScanLine } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { decodeQrFromImageFile } from "./barcode-helpers";
import { useQrCamera } from "./use-qr-camera";

type QrScannerProps = {
  disabled?: boolean;
  autoStart?: boolean;
  onDetected: (code: string) => Promise<void> | void;
};

/**
 * Mobile-first QR scanner with camera viewfinder, native BarcodeDetector /
 * @zxing/browser fallback, and image upload fallback.
 */
export function QrScanner({
  disabled = false,
  autoStart = false,
  onDetected,
}: QrScannerProps) {
  const [scanningImage, setScanningImage] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const { videoRef, cameraActive, useNativeDetector, startCamera, stopCamera } =
    useQrCamera({
      disabled,
      autoStart,
      onDecode: handleDecodedValue,
      onError: setScannerError,
    });

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setScannerError(null);
    setScanningImage(true);
    try {
      const decodedText = await decodeQrFromImageFile(file, useNativeDetector);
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
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border border-border bg-zinc-950 text-white",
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
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25"
            >
              <div className="relative h-52 w-52 sm:h-60 sm:w-60">
                <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-xl border-l-4 border-t-4 border-primary" />
                <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-xl border-r-4 border-t-4 border-primary" />
                <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-xl border-b-4 border-l-4 border-primary" />
                <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-xl border-b-4 border-r-4 border-primary" />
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
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/10">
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
