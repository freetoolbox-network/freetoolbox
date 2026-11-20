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

/**
 * Check the file's actual container signature instead of trusting only its
 * browser-reported MIME type.
 */
export async function validateImageFileSignature(file: File): Promise<string | null> {
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  let matches = false;

  if (file.type === 'image/jpeg') {
    matches = header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  } else if (file.type === 'image/png') {
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    matches = signature.every((byte, index) => header[index] === byte);
  } else if (file.type === 'image/webp') {
    matches = header.length >= 12
      && String.fromCharCode(...header.slice(0, 4)) === 'RIFF'
      && String.fromCharCode(...header.slice(8, 12)) === 'WEBP';
  }

  return matches ? null : 'The file contents do not match the selected image format.';
}
