import { loadImage } from '../../lib/image-loader';
import { canvasToBlob, type RasterOutputType } from '../../lib/image-export';

export type CompressionFormat = 'best' | RasterOutputType;

export interface CompressionResult {
  blob: Blob;
  width: number;
  height: number;
  outputType: RasterOutputType;
  compressed: boolean;
  keptOriginal: boolean;
}

export async function compressImage(
  file: File,
  qualityPercent: number,
  format: CompressionFormat = 'best',
): Promise<CompressionResult> {
  const { bitmap, width, height } = await loadImage(file);
  const canvas = document.createElement('canvas');

  try {
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your browser could not start image processing.');

    const quality = Math.min(1, Math.max(0.1, qualityPercent / 100));
    const encode = async (type: RasterOutputType): Promise<Blob> => {
      context.clearRect(0, 0, width, height);
      if (type === 'image/jpeg') {
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, width, height);
      }
      context.drawImage(bitmap, 0, 0);
      const blob = await canvasToBlob(canvas, type, type === 'image/png' ? undefined : quality);
      if (blob.type !== type) {
        throw new Error(`Your browser does not support ${type === 'image/webp' ? 'WebP' : 'this image format'} export.`);
      }
      return blob;
    };

    if (format === 'best') {
      const candidates: Array<{ blob: Blob; type: RasterOutputType }> = [];
      try {
        const webp = await encode('image/webp');
        if (webp.size < file.size) candidates.push({ blob: webp, type: 'image/webp' });
      } catch {
        // Continue with JPEG if WebP encoding is unavailable.
      }
      try {
        const jpeg = await encode('image/jpeg');
        if (jpeg.size < file.size) candidates.push({ blob: jpeg, type: 'image/jpeg' });
      } catch {
        // Keep the source if neither encoder creates a smaller file.
      }
      candidates.sort((a, b) => a.blob.size - b.blob.size);
      const best = candidates[0];
      if (!best) {
        return {
          blob: file,
          width,
          height,
          outputType: file.type as RasterOutputType,
          compressed: false,
          keptOriginal: true,
        };
      }
      return {
        blob: best.blob,
        width,
        height,
        outputType: best.type,
        compressed: true,
        keptOriginal: false,
      };
    }

    const blob = await encode(format);
    return {
      blob,
      width,
      height,
      outputType: format,
      compressed: blob.size < file.size,
      keptOriginal: false,
    };
  } finally {
    bitmap.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}
