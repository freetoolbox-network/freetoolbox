import { MAX_IMAGE_PIXELS, validateImageFileSignature } from './file-validation';

export interface LoadedImage {
  bitmap: ImageBitmap;
  width: number;
  height: number;
}

export interface ImageDimensions {
  width: number;
  height: number;
}

const MAX_DIMENSION_HEADER_BYTES = 1024 * 1024;

function readUint24LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16);
}

/** Read raster dimensions from container metadata before allocating a decoded bitmap. */
export async function readImageDimensions(file: File): Promise<ImageDimensions | null> {
  const bytes = new Uint8Array(await file.slice(0, MAX_DIMENSION_HEADER_BYTES).arrayBuffer());
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // PNG: dimensions are the first fields in IHDR.
  if (bytes.length >= 24
    && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
    && bytes[12] === 0x49 && bytes[13] === 0x48 && bytes[14] === 0x44 && bytes[15] === 0x52) {
    return { width: view.getUint32(16), height: view.getUint32(20) };
  }

  // WebP: inspect the first image chunk (VP8X, VP8, or VP8L).
  if (bytes.length >= 30 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF'
    && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') {
    const chunk = String.fromCharCode(...bytes.slice(12, 16));
    if (chunk === 'VP8X' && bytes.length >= 30) {
      return { width: readUint24LE(bytes, 24) + 1, height: readUint24LE(bytes, 27) + 1 };
    }
    if (chunk === 'VP8 ' && bytes.length >= 30 && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
      return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
    }
    if (chunk === 'VP8L' && bytes.length >= 25 && bytes[20] === 0x2f) {
      const b1 = bytes[21], b2 = bytes[22], b3 = bytes[23], b4 = bytes[24];
      return {
        width: 1 + (((b2 & 0x3f) << 8) | b1),
        height: 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6)),
      };
    }
  }

  // JPEG: walk marker segments until a Start Of Frame marker is found.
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
      const isStartOfFrame = [0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker);
      if (isStartOfFrame && segmentLength >= 7) {
        return { height: view.getUint16(offset + 3), width: view.getUint16(offset + 5) };
      }
      offset += segmentLength;
    }
  }

  return null;
}

export async function loadImage(
  file: File,
  maxPixels = MAX_IMAGE_PIXELS,
): Promise<LoadedImage> {
  if (typeof createImageBitmap !== 'function') {
    throw new Error('Your browser does not support local image processing.');
  }

  const signatureError = await validateImageFileSignature(file);
  if (signatureError) throw new Error(signatureError);

  const dimensions = await readImageDimensions(file);
  if (dimensions && (!dimensions.width || !dimensions.height || dimensions.width * dimensions.height > maxPixels)) {
    throw new Error('This image is too large to process safely.');
  }

  const bitmap = await createImageBitmap(file);
  const pixels = bitmap.width * bitmap.height;

  if (!bitmap.width || !bitmap.height || pixels > maxPixels) {
    bitmap.close();
    throw new Error('This image is too large to process safely.');
  }

  return { bitmap, width: bitmap.width, height: bitmap.height };
}
