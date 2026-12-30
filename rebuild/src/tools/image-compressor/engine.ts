export type RasterOutputType = "image/jpeg" | "image/png" | "image/webp";
export type CompressionFormat = "best" | RasterOutputType;

export interface CompressionResult {
  blob: Blob;
  width: number;
  height: number;
  outputType: RasterOutputType;
  compressed: boolean;
  keptOriginal: boolean;
}

const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 40_000_000;
const SUPPORTED_TYPES = new Set<RasterOutputType>(["image/jpeg", "image/png", "image/webp"]);

export function validateImageFile(file: File): string | null {
  if (!SUPPORTED_TYPES.has(file.type as RasterOutputType)) {
    return "Unsupported image format. Choose a JPG, PNG, or WebP image.";
  }
  if (file.size === 0) return "This file is empty.";
  if (file.size > MAX_IMAGE_BYTES) return "This image exceeds the 20 MB limit.";
  return null;
}

async function validateSignature(file: File): Promise<void> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  let valid = false;
  if (file.type === "image/jpeg") {
    valid = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  } else if (file.type === "image/png") {
    valid = [0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a].every((value, index) => bytes[index] === value);
  } else if (file.type === "image/webp") {
    valid = String.fromCharCode(...bytes.slice(0, 4)) === "RIFF"
      && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  if (!valid) throw new Error("The file contents do not match the selected image format.");
}

function canvasToBlob(canvas: HTMLCanvasElement, type: RasterOutputType, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("The browser could not export this image.")), type, quality);
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export async function compressImage(file: File, qualityPercent: number, format: CompressionFormat = "best"): Promise<CompressionResult> {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);
  if (typeof createImageBitmap !== "function") throw new Error("This browser does not support local image processing.");
  await validateSignature(file);

  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  if (!width || !height || width * height > MAX_IMAGE_PIXELS) {
    bitmap.close();
    throw new Error("This image exceeds the 40-megapixel processing limit.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("The browser could not start image processing.");
  }

  const quality = Math.min(1, Math.max(0.1, qualityPercent / 100));
  const encode = async (type: RasterOutputType) => {
    context.clearRect(0, 0, width, height);
    if (type === "image/jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
    }
    context.drawImage(bitmap, 0, 0);
    const blob = await canvasToBlob(canvas, type, type === "image/png" ? undefined : quality);
    if (blob.type !== type) throw new Error(`${type.split("/")[1].toUpperCase()} export is not supported by this browser.`);
    return blob;
  };

  try {
    if (format === "best") {
      const candidates: Array<{ blob: Blob; type: RasterOutputType }> = [];
      for (const type of ["image/webp", "image/jpeg"] as const) {
        try {
          const blob = await encode(type);
          if (blob.size < file.size) candidates.push({ blob, type });
        } catch {
          // Continue to the next supported encoder.
        }
      }
      candidates.sort((a, b) => a.blob.size - b.blob.size);
      const best = candidates[0];
      if (!best) {
        return { blob: file, width, height, outputType: file.type as RasterOutputType, compressed: false, keptOriginal: true };
      }
      return { blob: best.blob, width, height, outputType: best.type, compressed: true, keptOriginal: false };
    }

    const blob = await encode(format);
    return { blob, width, height, outputType: format, compressed: blob.size < file.size, keptOriginal: false };
  } finally {
    bitmap.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}