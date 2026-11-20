import { MAX_IMAGE_PIXELS, validateImageFileSignature } from './file-validation';

export interface LoadedImage {
  bitmap: ImageBitmap;
  width: number;
  height: number;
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

  const bitmap = await createImageBitmap(file);
  const pixels = bitmap.width * bitmap.height;

  if (!bitmap.width || !bitmap.height || pixels > maxPixels) {
    bitmap.close();
    throw new Error('This image is too large to process safely.');
  }

  return { bitmap, width: bitmap.width, height: bitmap.height };
}
