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

const MAX_DIMENSION_HEADER_BYTES = 1024 * 1024;

function readUint24LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16);
}

async function readImageDimensions(file: File): Promise<{ width: number; height: number } | null> {
  const bytes = new Uint8Array(await file.slice(0, MAX_DIMENSION_HEADER_BYTES).arrayBuffer());
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  if (bytes.length >= 24
    && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
    && bytes[12] === 0x49 && bytes[13] === 0x48 && bytes[14] === 0x44 && bytes[15] === 0x52) {
    return { width: view.getUint32(16), height: view.getUint32(20) };
  }

  if (bytes.length >= 30 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF"
    && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") {
    const chunk = String.fromCharCode(...bytes.slice(12, 16));
    if (chunk === "VP8X") return { width: readUint24LE(bytes, 24) + 1, height: readUint24LE(bytes, 27) + 1 };
    if (chunk === "VP8 " && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
      return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
    }
    if (chunk === "VP8L" && bytes.length >= 25 && bytes[20] === 0x2f) {
      const b1 = bytes[21], b2 = bytes[22], b3 = bytes[23], b4 = bytes[24];
      return {
        width: 1 + (((b2 & 0x3f) << 8) | b1),
        height: 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6))
      };
    }
  }

  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2;
    while (offset + 4 <= bytes.length) {
      if (bytes[offset] !== 0xff) { offset++; continue; }
      while (bytes[offset] === 0xff) offset++;
      const marker = bytes[offset++];
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (offset + 2 > bytes.length) break;
      const segmentLength = view.getUint16(offset);
      if (segmentLength < 2 || offset + segmentLength > bytes.length) break;
      const startOfFrame = [0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker);
      if (startOfFrame && segmentLength >= 7) {
        return { height: view.getUint16(offset + 3), width: view.getUint16(offset + 5) };
      }
      offset += segmentLength;
    }
  }
  return null;
}

export async function compressImage(file: File, qualityPercent: number, format: CompressionFormat = "best"): Promise<CompressionResult> {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);
  if (typeof createImageBitmap !== "function") throw new Error("This browser does not support local image processing.");
  await validateSignature(file);
  const dimensions = await readImageDimensions(file);
  if (dimensions && (!dimensions.width || !dimensions.height || dimensions.width * dimensions.height > MAX_IMAGE_PIXELS)) {
    throw new Error("This image exceeds the 40-megapixel processing limit.");
  }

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