import { afterEach, describe, expect, it, vi } from 'vitest';
import { canvasToBlob, formatBytes, replaceObjectUrl } from '../src/lib/image-export';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('formatBytes', () => {
  it('formats byte, kilobyte, and megabyte boundaries consistently', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1023)).toBe('1023 B');
    expect(formatBytes(1024)).toBe('1.0 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(1024 * 1024)).toBe('1.00 MB');
    expect(formatBytes(1.5 * 1024 * 1024)).toBe('1.50 MB');
  });
});

describe('canvasToBlob', () => {
  it('resolves the browser-produced Blob and forwards format and quality', async () => {
    const blob = new Blob(['image-data'], { type: 'image/webp' });
    const toBlob = vi.fn((callback: BlobCallback, _type?: string, _quality?: number) => callback(blob));
    const canvas = { toBlob } as unknown as HTMLCanvasElement;

    await expect(canvasToBlob(canvas, 'image/webp', 0.75)).resolves.toBe(blob);
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/webp', 0.75);
  });

  it('rejects when the browser cannot produce an output Blob', async () => {
    const toBlob = vi.fn((callback: BlobCallback) => callback(null));
    const canvas = { toBlob } as unknown as HTMLCanvasElement;

    await expect(canvasToBlob(canvas, 'image/png')).rejects.toThrow(
      'Your browser could not export this image.',
    );
  });
});

describe('replaceObjectUrl', () => {
  it('revokes a previous URL before creating the replacement', () => {
    const revokeObjectURL = vi.fn();
    const createObjectURL = vi.fn(() => 'blob:new-result');
    vi.stubGlobal('URL', { revokeObjectURL, createObjectURL });
    const blob = new Blob(['new image']);

    expect(replaceObjectUrl('blob:old-result', blob)).toBe('blob:new-result');
    expect(revokeObjectURL).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:old-result');
    expect(createObjectURL).toHaveBeenCalledWith(blob);
  });

  it('does not revoke when there is no previous URL', () => {
    const revokeObjectURL = vi.fn();
    const createObjectURL = vi.fn(() => 'blob:first-result');
    vi.stubGlobal('URL', { revokeObjectURL, createObjectURL });

    expect(replaceObjectUrl(null, new Blob(['image']))).toBe('blob:first-result');
    expect(revokeObjectURL).not.toHaveBeenCalled();
  });
});
