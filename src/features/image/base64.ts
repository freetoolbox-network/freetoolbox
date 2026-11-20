import { validateImageFile, validateImageFileSignature } from '../../lib/file-validation';

export async function imageToDataUrl(file: File): Promise<string> {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);
  const signatureError = await validateImageFileSignature(file);
  if (signatureError) throw new Error(signatureError);

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not encode this image.'));
    }, { once: true });
    reader.addEventListener('error', () => reject(new Error('Could not read this image file.')), { once: true });
    reader.addEventListener('abort', () => reject(new Error('Image encoding was cancelled.')), { once: true });
    reader.readAsDataURL(file);
  });
}
