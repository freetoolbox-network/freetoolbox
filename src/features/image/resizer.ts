import { loadImage, readImageDimensions } from '../../lib/image-loader';
import { canvasToBlob, type RasterOutputType } from '../../lib/image-export';

export interface ResizeResult {
  blob: Blob;
  width: number;
  height: number;
  outputType: RasterOutputType;
}

export const MAX_OUTPUT_PIXELS = 40_000_000;

export async function resizeImage(
  file: File,
  width: number,
  height: number,
  outputType: RasterOutputType = 'image/png',
  quality = 0.9,
): Promise<ResizeResult> {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1) {
    throw new Error('Width and height must be positive whole numbers.');
  }
  if (width * height > MAX_OUTPUT_PIXELS) {
    throw new Error('The requested output is too large. Choose dimensions below 40 megapixels.');
  }

  // Check the encoded file metadata before decoding. This preserves optimized,
  // indexed and palette PNG bytes when the requested operation changes nothing.
  if (outputType === file.type) {
    const sourceDimensions = await readImageDimensions(file);
    if (sourceDimensions
      && width === sourceDimensions.width
      && height === sourceDimensions.height) {
      return { blob: file, width, height, outputType };
    }
  }

  const { bitmap } = await loadImage(file);
  try {
    const canvas = document.createElement('canvas');
    try {
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Your browser could not start image processing.');
      if (outputType === 'image/jpeg') {
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, width, height);
      }
      context.drawImage(bitmap, 0, 0, width, height);
      const blob = await canvasToBlob(canvas, outputType, quality);
      return { blob, width, height, outputType };
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  } finally {
    bitmap.close();
  }
}
