import { afterEach, describe, expect, it, vi } from 'vitest';
import { compressImage } from '../src/features/image/compressor';
import { convertImage } from '../src/features/image/converter';
import { cropImage } from '../src/features/image/cropper';
import { resizeImage } from '../src/features/image/resizer';
import { sampleImagePixel } from '../src/features/image/color-picker';
import { imageToDataUrl } from '../src/features/image/base64';
import { loadImage, readImageDimensions } from '../src/lib/image-loader';
import { canvasToBlob } from '../src/lib/image-export';

vi.mock('../src/lib/image-loader', () => ({
  loadImage: vi.fn(),
  readImageDimensions: vi.fn(),
}));
vi.mock('../src/lib/image-export', () => ({ canvasToBlob: vi.fn() }));

const bitmapClose = vi.fn();
const bitmap = { width: 20, height: 10, close: bitmapClose } as unknown as ImageBitmap;
const blob = new Blob(['encoded-image'], { type: 'image/png' });
const fillRect = vi.fn();
const clearRect = vi.fn();
const drawImage = vi.fn();
const context = { fillStyle: '', fillRect, clearRect, drawImage, getImageData: vi.fn(() => ({ data: [15, 128, 255, 255] })) };
const canvas = { width: 0, height: 0, getContext: vi.fn(() => context) } as unknown as HTMLCanvasElement;

function resetCanvasMocks() {
  bitmapClose.mockReset();
  fillRect.mockReset();
  clearRect.mockReset();
  drawImage.mockReset();
  context.getImageData.mockClear();
  canvas.width = 0;
  canvas.height = 0;
  vi.mocked(loadImage).mockReset().mockResolvedValue({ bitmap, width: 20, height: 10 });
  vi.mocked(readImageDimensions).mockReset().mockResolvedValue({ width: 20, height: 10 });
  vi.mocked(canvasToBlob).mockReset().mockResolvedValue(blob);
  vi.stubGlobal('document', { createElement: vi.fn(() => canvas) });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('image feature processing boundaries', () => {
  it('best-size mode selects a smaller WebP candidate and releases bitmap and canvas', async () => {
    resetCanvasMocks();
    const webp = new Blob(['webp'], { type: 'image/webp' });
    vi.mocked(canvasToBlob).mockResolvedValueOnce(webp);
    const file = new File(['source-image-with-enough-bytes-to-be-smaller-than-output'], 'photo.png', { type: 'image/png' });
    const result = await compressImage(file, 75);
    expect(result).toEqual({ blob: webp, width: 20, height: 10, outputType: 'image/webp', compressed: true, keptOriginal: false });
    expect(fillRect).toHaveBeenCalledWith(0, 0, 20, 10);
    expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0);
    expect(canvasToBlob).toHaveBeenNthCalledWith(1, canvas, 'image/webp', 0.75);
    expect(canvasToBlob).toHaveBeenNthCalledWith(2, canvas, 'image/jpeg', 0.75);
    expect(bitmapClose).toHaveBeenCalledOnce();
    expect([canvas.width, canvas.height]).toEqual([0, 0]);
  });

  it('keeps the original file when JPEG re-encoding would make it larger', async () => {
    resetCanvasMocks();
    const file = new File(['tiny'], 'already-optimized.webp', { type: 'image/webp' });
    const result = await compressImage(file, 80);
    expect(result).toEqual({ blob: file, width: 20, height: 10, outputType: 'image/webp', compressed: false, keptOriginal: true });
    expect(canvasToBlob).toHaveBeenNthCalledWith(1, canvas, 'image/webp', 0.8);
    expect(canvasToBlob).toHaveBeenNthCalledWith(2, canvas, 'image/jpeg', 0.8);
    expect(bitmapClose).toHaveBeenCalledOnce();
    expect([canvas.width, canvas.height]).toEqual([0, 0]);
  });

  it('exports an explicitly selected PNG without lossy quality', async () => {
    resetCanvasMocks();
    const png = new Blob(['png-output'], { type: 'image/png' });
    vi.mocked(canvasToBlob).mockResolvedValue(png);
    const file = new File(['x'], 'photo.webp', { type: 'image/webp' });
    const result = await compressImage(file, 80, 'image/png');
    expect(result).toEqual({ blob: png, width: 20, height: 10, outputType: 'image/png', compressed: false, keptOriginal: false });
    expect(canvasToBlob).toHaveBeenCalledWith(canvas, 'image/png', undefined);
    expect(fillRect).not.toHaveBeenCalled();
  });

  it('exports an explicitly selected JPEG and flattens transparency onto white', async () => {
    resetCanvasMocks();
    const jpeg = new Blob(['jpeg'], { type: 'image/jpeg' });
    vi.mocked(canvasToBlob).mockResolvedValue(jpeg);
    const file = new File(['source'], 'photo.png', { type: 'image/png' });
    const result = await compressImage(file, 70, 'image/jpeg');
    expect(result.outputType).toBe('image/jpeg');
    expect(result.compressed).toBe(true);
    expect(result.keptOriginal).toBe(false);
    expect(fillRect).toHaveBeenCalledWith(0, 0, 20, 10);
    expect(canvasToBlob).toHaveBeenCalledWith(canvas, 'image/jpeg', 0.7);
  });

  it('fails clearly when an explicitly selected encoder returns a different MIME type', async () => {
    resetCanvasMocks();
    vi.mocked(canvasToBlob).mockResolvedValue(new Blob(['png-fallback'], { type: 'image/png' }));
    await expect(compressImage(new File(['source'], 'photo.png', { type: 'image/png' }), 80, 'image/webp'))
      .rejects.toThrow('does not support WebP export');
  });

  it('converts to PNG without flattening transparency', async () => {
    resetCanvasMocks();
    const result = await convertImage(new File(['image'], 'photo.png', { type: 'image/png' }), 'image/png');
    expect(result.outputType).toBe('image/png');
    expect(fillRect).not.toHaveBeenCalled();
    expect(canvasToBlob).toHaveBeenCalledWith(canvas, 'image/png', 0.9);
    expect(bitmapClose).toHaveBeenCalledOnce();
  });

  it('flattens transparency when converting to JPEG', async () => {
    resetCanvasMocks();
    await convertImage(new File(['image'], 'photo.png', { type: 'image/png' }), 'image/jpeg');
    expect(fillRect).toHaveBeenCalledWith(0, 0, 20, 10);
  });

  it('rejects an invalid crop before decoding the image', async () => {
    resetCanvasMocks();
    await expect(cropImage(new File(['image'], 'photo.png', { type: 'image/png' }), {
      x: -1, y: 0, width: 2, height: 2, outputType: 'image/png',
    })).rejects.toThrow('whole-number crop');
    expect(loadImage).not.toHaveBeenCalled();
  });

  it('rejects a crop outside source bounds and still releases the decoded bitmap', async () => {
    resetCanvasMocks();
    await expect(cropImage(new File(['image'], 'photo.png', { type: 'image/png' }), {
      x: 19, y: 0, width: 2, height: 2, outputType: 'image/png',
    })).rejects.toThrow('inside the image bounds');
    expect(bitmapClose).toHaveBeenCalledOnce();
  });

  it('crops the requested source rectangle and returns its exact dimensions', async () => {
    resetCanvasMocks();
    const result = await cropImage(new File(['image'], 'photo.png', { type: 'image/png' }), {
      x: 2, y: 3, width: 4, height: 5, outputType: 'image/png',
    });
    expect(result).toEqual({ blob, width: 4, height: 5, outputType: 'image/png' });
    expect(drawImage).toHaveBeenCalledWith(bitmap, 2, 3, 4, 5, 0, 0, 4, 5);
    expect(bitmapClose).toHaveBeenCalledOnce();
  });

  it('rejects oversized resize dimensions before decoding', async () => {
    resetCanvasMocks();
    await expect(resizeImage(new File(['image'], 'photo.png', { type: 'image/png' }), 40_000, 1_001))
      .rejects.toThrow('40 megapixels');
    expect(loadImage).not.toHaveBeenCalled();
  });

  it('returns the exact original PNG bytes without decoding or Canvas when dimensions and format are unchanged', async () => {
    resetCanvasMocks();
    const sourceBytes = new Uint8Array(24);
    sourceBytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    sourceBytes.set([0x49, 0x48, 0x44, 0x52], 12);
    new DataView(sourceBytes.buffer).setUint32(16, 20);
    new DataView(sourceBytes.buffer).setUint32(20, 10);
    const file = new File([sourceBytes], 'optimized.png', { type: 'image/png' });
    const result = await resizeImage(file, 20, 10, 'image/png');
    expect(result.blob).toBe(file);
    expect(result.blob.size).toBe(file.size);
    expect(result.outputType).toBe('image/png');
    expect(readImageDimensions).toHaveBeenCalledWith(file);
    expect(loadImage).not.toHaveBeenCalled();
    expect(canvasToBlob).not.toHaveBeenCalled();
    expect(bitmapClose).not.toHaveBeenCalled();
  });

  it('resizes to exact output dimensions and closes resources', async () => {
    resetCanvasMocks();
    const result = await resizeImage(new File(['image'], 'photo.png', { type: 'image/png' }), 8, 6, 'image/webp', 0.8);
    expect(result).toEqual({ blob, width: 8, height: 6, outputType: 'image/webp' });
    expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 8, 6);
    expect(canvasToBlob).toHaveBeenCalledWith(canvas, 'image/webp', 0.8);
    expect(bitmapClose).toHaveBeenCalledOnce();
    expect([canvas.width, canvas.height]).toEqual([0, 0]);
  });

  it('samples exact RGB and HEX values and releases its temporary canvas', () => {
    resetCanvasMocks();
    const image = { naturalWidth: 20, naturalHeight: 10 } as HTMLImageElement;
    expect(sampleImagePixel(image, 3, 4)).toEqual({
      hex: '#0F80FF', rgb: 'rgb(15, 128, 255)', red: 15, green: 128, blue: 255,
    });
    expect(drawImage).toHaveBeenCalledWith(image, 3, 4, 1, 1, 0, 0, 1, 1);
    expect([canvas.width, canvas.height]).toEqual([0, 0]);
  });

  it('rejects out-of-bounds color samples before allocating a canvas', () => {
    const createElement = vi.fn();
    vi.stubGlobal('document', { createElement });
    const image = { naturalWidth: 4, naturalHeight: 4 } as HTMLImageElement;
    expect(() => sampleImagePixel(image, 4, 0)).toThrow('inside the image');
    expect(createElement).not.toHaveBeenCalled();
  });

  it('rejects unsupported Base64 input before reading file bytes', async () => {
    const file = new File(['not an image'], 'notes.txt', { type: 'text/plain' });
    await expect(imageToDataUrl(file)).rejects.toThrow('Unsupported image format');
  });
});
