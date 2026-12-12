import { BrowserQRCodeReader } from "@zxing/browser";

export interface DetectedBarcode {
  rawValue: string;
}

export interface BarcodeDetectorInstance {
  detect(image: ImageBitmapSource): Promise<DetectedBarcode[]>;
}

export interface BarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): BarcodeDetectorInstance;
  getSupportedFormats?: () => Promise<string[]>;
}

type WindowWithBarcodeDetector = Window & {
  BarcodeDetector?: BarcodeDetectorConstructor;
};

export function getBarcodeDetector(): BarcodeDetectorConstructor | null {
  if (typeof window === "undefined") return null;
  return (window as WindowWithBarcodeDetector).BarcodeDetector ?? null;
}

export async function hasNativeQrDetector(): Promise<boolean> {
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

export async function decodeQrFromImageFile(
  file: File,
  preferNative: boolean | null,
): Promise<string | undefined> {
  const canUseNative = preferNative ?? (await hasNativeQrDetector());
  const Detector = canUseNative ? getBarcodeDetector() : null;

  if (Detector) {
    const detector = new Detector({ formats: ["qr_code"] });
    const bitmap = await createImageBitmap(file);
    try {
      const codes = await detector.detect(bitmap);
      return codes[0]?.rawValue?.trim();
    } finally {
      bitmap.close();
    }
  }

  const reader = new BrowserQRCodeReader();
  const objectUrl = URL.createObjectURL(file);
  try {
    const result = await reader.decodeFromImageUrl(objectUrl);
    return result.getText().trim();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
