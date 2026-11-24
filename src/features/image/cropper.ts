import { loadImage } from '../../lib/image-loader';
import { canvasToBlob, type RasterOutputType } from '../../lib/image-export';

export interface CropOptions {
  x: number; y: number; width: number; height: number;
  outputType: RasterOutputType;
  shape?: 'rectangle' | 'circle';
}
export interface CropResult { blob: Blob; width: number; height: number; outputType: RasterOutputType; }

export async function cropImage(file: File, options: CropOptions): Promise<CropResult> {
  const { x, y, width, height, outputType, shape = 'rectangle' } = options;
  if (![x, y, width, height].every(Number.isSafeInteger) || x < 0 || y < 0 || width < 1 || height < 1) throw new Error('Enter valid whole-number crop coordinates and dimensions.');
  if (width * height > 40_000_000) throw new Error('The crop area is too large. Choose an area below 40 megapixels.');
  if (shape === 'circle' && width !== height) throw new Error('A circular crop must have equal width and height.');
  const { bitmap, width: sourceWidth, height: sourceHeight } = await loadImage(file);
  const canvas = document.createElement('canvas');
  try {
    if (x + width > sourceWidth || y + height > sourceHeight) throw new Error('The crop must stay inside the image bounds (' + sourceWidth + ' × ' + sourceHeight + ' px).');
    const effectiveType: RasterOutputType = shape === 'circle' ? 'image/png' : outputType;
    canvas.width = width; canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your browser could not start image processing.');
    if (shape === 'circle') { context.beginPath(); context.arc(width / 2, height / 2, width / 2, 0, Math.PI * 2); context.closePath(); context.clip(); }
    if (effectiveType === 'image/jpeg') { context.fillStyle = '#ffffff'; context.fillRect(0, 0, width, height); }
    context.drawImage(bitmap, x, y, width, height, 0, 0, width, height);
    const blob = await canvasToBlob(canvas, effectiveType);
    return { blob, width, height, outputType: effectiveType };
  } finally { bitmap.close(); canvas.width = 0; canvas.height = 0; }
}