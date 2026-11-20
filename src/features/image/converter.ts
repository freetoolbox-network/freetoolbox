import { loadImage } from '../../lib/image-loader';
import { canvasToBlob, type RasterOutputType } from '../../lib/image-export';

export interface ConversionResult {
  blob: Blob;
  width: number;
  height: number;
  outputType: RasterOutputType;
}

export async function convertImage(
  file: File,
  outputType: RasterOutputType,
  quality = 0.9,
): Promise<ConversionResult> {
  const { bitmap, width, height } = await loadImage(file);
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
    context.drawImage(bitmap, 0, 0);
    const blob = await canvasToBlob(canvas, outputType, quality);
    return { blob, width, height, outputType };
  } finally {
    bitmap.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}
