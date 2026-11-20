export interface SampledColor {
  hex: string;
  rgb: string;
  red: number;
  green: number;
  blue: number;
}

export function sampleImagePixel(image: HTMLImageElement, x: number, y: number): SampledColor {
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= image.naturalWidth || y >= image.naturalHeight) {
    throw new Error('Choose a point inside the image.');
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  try {
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Your browser could not sample this image.');
    context.drawImage(image, x, y, 1, 1, 0, 0, 1, 1);
    const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
    const hex = `#${[red, green, blue].map(value => value.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    return { hex, rgb: `rgb(${red}, ${green}, ${blue})`, red, green, blue };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
