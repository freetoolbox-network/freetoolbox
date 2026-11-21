import { describe, expect, it } from 'vitest';
import { MAX_IMAGE_BYTES, SUPPORTED_IMAGE_TYPES, validateImageFile, validateImageFileSignature } from '../src/lib/file-validation';

describe('validateImageFile', () => {
  it('accepts supported non-empty raster images within the size limit', () => {
    const file = new File([new Uint8Array([1, 2, 3])], 'photo.webp', { type: 'image/webp' });
    expect(validateImageFile(file)).toBeNull();
  });

  it('rejects unsupported MIME types', () => {
    const file = new File(['not an image'], 'document.txt', { type: 'text/plain' });
    expect(validateImageFile(file)).toContain('Unsupported image format');
  });

  it('rejects empty files even when the MIME type is supported', () => {
    const file = new File([], 'empty.png', { type: 'image/png' });
    expect(validateImageFile(file)).toContain('empty');
  });

  it('rejects files larger than the configured limit', () => {
    const file = new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], 'large.jpg', { type: 'image/jpeg' });
    expect(validateImageFile(file)).toContain('20 MB limit');
  });

  it('supports narrower per-tool limits and allowed types', () => {
    const file = new File([new Uint8Array(1024 * 1024 + 1)], 'photo.png', { type: 'image/png' });
    expect(validateImageFile(file, { maxBytes: 1024 * 1024 })).toContain('1 MB limit');
    expect(validateImageFile(file, { allowedTypes: ['image/jpeg'] })).toContain('Unsupported image format');
  });

  it('exposes only the intended raster input types', () => {
    expect(SUPPORTED_IMAGE_TYPES).toEqual(['image/jpeg', 'image/png', 'image/webp']);
  });
});

describe('validateImageFileSignature', () => {
  it('accepts JPEG, PNG, and WebP file signatures', async () => {
    const jpeg = new File([new Uint8Array([0xff, 0xd8, 0xff, 0x00])], 'a.jpg', { type: 'image/jpeg' });
    const png = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'a.png', { type: 'image/png' });
    const webp = new File([new TextEncoder().encode('RIFF0000WEBP')], 'a.webp', { type: 'image/webp' });
    await expect(validateImageFileSignature(jpeg)).resolves.toBeNull();
    await expect(validateImageFileSignature(png)).resolves.toBeNull();
    await expect(validateImageFileSignature(webp)).resolves.toBeNull();
  });

  it('rejects mismatched or invalid file signatures', async () => {
    const spoofed = new File(['not a png'], 'fake.png', { type: 'image/png' });
    await expect(validateImageFileSignature(spoofed)).resolves.toContain('do not match');
  });
});

import { readImageDimensions } from '../src/lib/image-loader';

describe('readImageDimensions', () => {
  it('reads PNG dimensions from the IHDR before decoding', async () => {
    const header = new Uint8Array(24);
    header.set([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a],0);
    header.set([0x49,0x48,0x44,0x52],12);
    new DataView(header.buffer).setUint32(16, 10000);
    new DataView(header.buffer).setUint32(20, 5000);
    const file = new File([header], 'large.png', { type: 'image/png' });
    await expect(readImageDimensions(file)).resolves.toEqual({ width: 10000, height: 5000 });
  });
});
