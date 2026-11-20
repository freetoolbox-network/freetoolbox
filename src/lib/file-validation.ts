export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
export const MAX_IMAGE_PIXELS = 40_000_000;

export const SUPPORTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type SupportedImageType = (typeof SUPPORTED_IMAGE_TYPES)[number];

export interface FileValidationOptions {
  maxBytes?: number;
  allowedTypes?: readonly string[];
}

export function validateImageFile(
  file: File,
  options: FileValidationOptions = {},
): string | null {
  const allowedTypes = options.allowedTypes ?? SUPPORTED_IMAGE_TYPES;
  const maxBytes = options.maxBytes ?? MAX_IMAGE_BYTES;

  if (!allowedTypes.includes(file.type)) {
    return 'Unsupported image format. Please choose a JPG, PNG, or WebP image.';
  }

  if (file.size === 0) {
    return 'This file is empty. Please choose another image.';
  }

  if (file.size > maxBytes) {
    return `This file is larger than the ${Math.round(maxBytes / 1024 / 1024)} MB limit.`;
  }

  return null;
}
