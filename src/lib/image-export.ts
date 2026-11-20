export type RasterOutputType = 'image/jpeg' | 'image/png' | 'image/webp';

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: RasterOutputType,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Your browser could not export this image.'));
      },
      type,
      quality,
    );
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function replaceObjectUrl(previousUrl: string | null, blob: Blob): string {
  if (previousUrl) URL.revokeObjectURL(previousUrl);
  return URL.createObjectURL(blob);
}
