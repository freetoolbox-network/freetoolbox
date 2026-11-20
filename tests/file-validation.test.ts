import { describe, expect, it } from 'vitest';
import { MAX_IMAGE_BYTES, SUPPORTED_IMAGE_TYPES, validateImageFile } from '../src/lib/file-validation';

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
