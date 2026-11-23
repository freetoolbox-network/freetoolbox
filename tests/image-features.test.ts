import { afterEach, describe, expect, it, vi } from 'vitest';
import { compressImage } from '../src/features/image/compressor';
import { convertImage } from '../src/features/image/converter';
import { cropImage } from '../src/features/image/cropper';
import { resizeImage } from '../src/features/image/resizer';
import { sampleImagePixel } from '../src/features/image/color-picker';
import { imageToDataUrl } from '../src/features/image/base64';
import { loadImage } from '../src/lib/image-loader';
import { canvasToBlob } from '../src/lib/image-export';

vi.mock('../src/lib/image-loader', () => ({ loadImage: vi.fn() }));
vi.mock('../src/lib/image-export', () => ({ canvasToBlob: vi.fn() }));

const bitmapClose = vi.fn();
const bitmap = { width: 20, height: 10, close: bitmapClose } as unknown as ImageBitmap;
const blob = new Blob(['encoded-image'], { type: 'image/png' });
const fillRect = vi.fn();
const drawImage = vi.fn();
const context = { fillStyle: '', fillRect, drawImage, getImageData: vi.fn(() => ({ data: [15, 128, 255, 255] })) };
const canvas = { width: 0, height: 0, getContext: vi.fn(() => context) } as unknown as HTMLCanvasElement;

function resetCanvasMocks() {
  bitmapClose.mockReset();
  fillRect.mockReset();
  drawImage.mockReset();
  context.getImageData.mockClear();
  canvas.width = 0;
  canvas.height = 0;
  vi.mocked(loadImage).mockReset().mockResolvedValue({ bitmap, width: 20, height: 10 });
  vi.mocked(canvasToBlob).mockReset().mockResolvedValue(blob);
  vi.stubGlobal('document', { createElement: vi.fn(() => canvas) });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('image feature processing boundaries', () => {
  it('compresses to JPEG, paints a white background, and releases bitmap and canvas', async () => {
    resetCanvasMocks();
    const file = new File(['source-image-with-enough-bytes-to-be-smaller-than-output'], 'photo.png', { type: 'image/png' });
    const result = await compressImage(file, 75);
    expect(result).toEqual({ blob, width: 20, height: 10, outputType: 'image/jpeg', compressed: true });
    expect(fillRect).toHaveBeenCalledWith(0, 0, 20, 10);
    expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0);
    expect(canvasToBlob).toHaveBeenCalledWith(canvas, 'image/jpeg', 0.75);
    expect(bitmapClose).toHaveBeenCalledOnce();
    expect([canvas.width, canvas.height]).toEqual([0, 0]);
  });

  it('keeps the original file when JPEG re-encoding would make it larger', async () => {
    resetCanvasMocks();
    const file = new File(['tiny'], 'already-optimized.webp', { type: 'image/webp' });
    const result = await compressImage(file, 80);
    expect(result).toEqual({ blob: file, width: 20, height: 10, outputType: 'image/webp', compressed: false });
    expect(canvasToBlob).toHaveBeenCalledWith(canvas, 'image/jpeg', 0.8);
    expect(bitmapClose).toHaveBeenCalledOnce();
    expect([canvas.width, canvas.height]).toEqual([0, 0]);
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
