"use client";

import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
import { useCallback, useEffect, useRef, useState } from "react";
import { getBarcodeDetector, hasNativeQrDetector } from "./barcode-helpers";

type UseQrCameraOptions = {
  disabled: boolean;
  autoStart: boolean;
  onDecode: (rawValue: string) => Promise<void> | void;
  onError: (msg: string | null) => void;
};

export function useQrCamera({
  disabled,
  autoStart,
  onDecode,
  onError,
}: UseQrCameraOptions) {
  const [useNativeDetector, setUseNativeDetector] = useState<boolean | null>(
    null,
  );
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<number | null>(null);
  const zxingControlsRef = useRef<IScannerControls | null>(null);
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

  const startCamera = useCallback(async () => {
    onError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      onError(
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
          onError(
            fallbackErr instanceof Error
              ? fallbackErr.message
              : "Failed to access camera.",
          );
          return;
        }
      } else {
        onError(
          err instanceof Error ? err.message : "Failed to access camera.",
        );
        return;
      }
    }

    streamRef.current = stream;
    setCameraActive(true);
  }, [useNativeDetector, onError]);

  useEffect(() => {
    let cancelled = false;
    hasNativeQrDetector().then((supported) => {
      if (!cancelled) setUseNativeDetector(supported);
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
            await onDecode(firstValue);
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
          await onDecode(text);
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
          onError(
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
  }, [cameraActive, useNativeDetector, stopCamera, onDecode, onError]);

  return {
    videoRef,
    cameraActive,
    useNativeDetector,
    startCamera,
    stopCamera,
  };
}
