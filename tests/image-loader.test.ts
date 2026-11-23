import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadImage } from '../src/lib/image-loader';

afterEach(() => {
  vi.unstubAllGlobals();
});

function pngHeader(width: number, height: number): ArrayBuffer {
  const buffer = new ArrayBuffer(24);
  const header = new Uint8Array(buffer);
  header.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  header.set([0x49, 0x48, 0x44, 0x52], 12);
  const view = new DataView(buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return buffer;
}

describe('loadImage safety boundaries', () => {
  it('rejects a MIME/signature mismatch before attempting bitmap decoding', async () => {
    const decode = vi.fn();
    vi.stubGlobal('createImageBitmap', decode);
    const file = new File(['not a png'], 'spoofed.png', { type: 'image/png' });

    await expect(loadImage(file)).rejects.toThrow('do not match');
    expect(decode).not.toHaveBeenCalled();
  });

  it('rejects oversized dimensions from the header before bitmap decoding', async () => {
    const decode = vi.fn();
    vi.stubGlobal('createImageBitmap', decode);
    const file = new File([pngHeader(10_000, 5_000)], 'oversized.png', { type: 'image/png' });

    await expect(loadImage(file)).rejects.toThrow('too large');
    expect(decode).not.toHaveBeenCalled();
  });

  it('closes a decoded bitmap if its actual dimensions exceed the limit', async () => {
    const close = vi.fn();
    const bitmap = { width: 100, height: 100, close } as unknown as ImageBitmap;
    const decode = vi.fn().mockResolvedValue(bitmap);
    vi.stubGlobal('createImageBitmap', decode);
    const file = new File([pngHeader(100, 100)], 'image.png', { type: 'image/png' });

    await expect(loadImage(file, 9_999)).rejects.toThrow('too large');
    expect(decode).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
  });

  it('returns dimensions and keeps a valid decoded bitmap open for the caller', async () => {
    const close = vi.fn();
    const bitmap = { width: 100, height: 50, close } as unknown as ImageBitmap;
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
    const file = new File([pngHeader(100, 50)], 'image.png', { type: 'image/png' });

    await expect(loadImage(file, 5_000)).resolves.toEqual({
      bitmap,
      width: 100,
      height: 50,
    });
    expect(close).not.toHaveBeenCalled();
  });

  it('reports unsupported browsers without attempting to decode', async () => {
    vi.stubGlobal('createImageBitmap', undefined);
    const file = new File([pngHeader(1, 1)], 'image.png', { type: 'image/png' });

    await expect(loadImage(file)).rejects.toThrow('does not support local image processing');
  });
});
