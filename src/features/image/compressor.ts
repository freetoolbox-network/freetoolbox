import { loadImage } from '../../lib/image-loader';
import { canvasToBlob, type RasterOutputType } from '../../lib/image-export';

export interface CompressionResult {
  blob: Blob;
  width: number;
  height: number;
  outputType: RasterOutputType;
  compressed: boolean;
}

export async function compressImage(
  file: File,
  qualityPercent: number,
): Promise<CompressionResult> {
  const { bitmap, width, height } = await loadImage(file);
  const canvas = document.createElement('canvas');

  try {
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Your browser could not start image processing.');
    }

    // JPEG has no alpha channel. Paint white first to avoid transparent PNG
    // pixels becoming black when exported as JPEG.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0);

    const quality = Math.min(1, Math.max(0.1, qualityPercent / 100));
    const blob = await canvasToBlob(canvas, 'image/jpeg', quality);

    // Re-encoding an optimized image can increase its size. Keep the original in that case.
    if (blob.size >= file.size) {
      return { blob: file, width, height, outputType: file.type as RasterOutputType, compressed: false };
    }
    return { blob, width, height, outputType: 'image/jpeg', compressed: true };
  } finally {
    bitmap.close();
    // Release the potentially large backing store promptly.
    canvas.width = 0;
    canvas.height = 0;
  }
}
