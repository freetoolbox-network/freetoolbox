import { expect, test, type Page } from '@playwright/test';
import { deflateSync } from 'node:zlib';

function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const name = Buffer.from(type);
  const body = Buffer.concat([name, data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

function makePng(): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(2, 0);
  header.writeUInt32BE(2, 4);
  header[8] = 8;
  header[9] = 6;
  const pixels = Buffer.from([
    0, 255, 0, 0, 255, 0, 255, 0, 255,
    0, 0, 0, 255, 255, 255, 255, 255, 255,
  ]);
  return Buffer.concat([
    signature,
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(pixels)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}


function makeAlphaPng(): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(128, 0);
  header.writeUInt32BE(128, 4);
  header[8] = 8;
  header[9] = 6;
  const rows: number[] = [];
  let seed = 123456789;
  for (let y = 0; y < 128; y++) {
    rows.push(0);
    for (let x = 0; x < 128; x++) {
      if (x < 16 && y < 16) rows.push(0, 0, 0, 0);
      else {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        rows.push(seed & 255, (seed >>> 8) & 255, (seed >>> 16) & 255, 255);
      }
    }
  }
  return Buffer.concat([signature, pngChunk('IHDR', header), pngChunk('IDAT', deflateSync(Buffer.from(rows))), pngChunk('IEND', Buffer.alloc(0))]);
}

async function uploadAlphaPng(page: Page): Promise<void> {
  await page.locator('#image-file').setInputFiles({
    name: 'alpha-sample.png',
    mimeType: 'image/png',
    buffer: makeAlphaPng(),
  });
}

async function uploadPng(page: Page): Promise<void> {
  await page.locator('#image-file').setInputFiles({
    name: 'sample.png',
    mimeType: 'image/png',
    buffer: makePng(),
  });
}

test('drag and drop uploads an image through the shared dropzone', async ({ page }) => {
  await page.goto('/tools/image-compressor/');
  const dataUrl = `data:image/png;base64,${makePng().toString('base64')}`;
  await page.locator('[data-file-dropzone]').evaluate((zone, source) => {
    const input = zone.querySelector<HTMLInputElement>('#image-file');
    if (!input) throw new Error('Dropzone input missing');
    const binary = atob(source.split(',')[1]);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const file = new File([bytes], 'dropped.png', { type: 'image/png' });
    const transfer = new DataTransfer();
    transfer.items.add(file);
    zone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }));
  }, dataUrl);
  await expect(page.locator('#status')).toContainText('No size reduction', { timeout: 15_000 });
  await expect(page.locator('#preview')).toBeVisible();
});

test('compressor uploads, processes, previews and exposes a download', async ({ page }) => {
  await page.goto('/tools/image-compressor/');
  await uploadPng(page);
  await expect(page.locator('#status')).toContainText('No size reduction', { timeout: 15_000 });
  await expect(page.locator('#preview')).toBeVisible();
  await expect(page.locator('#download')).toHaveAttribute('href', /^blob:/);
});

test('keeps an already optimized source when JPEG encoding would increase its size', async ({ page }) => {
  await page.goto('/tools/image-compressor/');
  await uploadPng(page);
  await expect(page.locator('#status')).toContainText('No size reduction', { timeout: 15_000 });
  await expect(page.locator('#size-note')).toBeVisible();
  await expect(page.locator('#download')).toHaveAttribute('download', 'sample.png');
  await expect(page.locator('#download')).toHaveText('Download original image');
  const output = await page.evaluate(async (url) => {
    const blob = await (await fetch(url!)).blob();
    return { type: blob.type, size: blob.size };
  }, await page.locator('#download').getAttribute('href'));
  expect(output.type).toBe('image/png');
  expect(output.size).toBe(makePng().length);
});

test('resizer shows the original image immediately after upload and keeps it beside the result', async ({ page }) => {
  await page.goto('/tools/image-resizer/');
  await uploadPng(page);
  await expect(page.locator('#source-preview-panel')).toBeVisible();
  await expect(page.locator('#source-preview')).toBeVisible();
  await expect(page.locator('#source-preview')).toHaveJSProperty('naturalWidth', 2);
  await expect(page.locator('#dimensions')).toBeVisible();
  await page.locator('#width').fill('4');
  await page.getByRole('button', { name: 'Resize image' }).click();
  await expect(page.locator('#status')).toContainText('Resize complete', { timeout: 15_000 });
  await expect(page.locator('#source-preview-panel')).toBeVisible();
  await expect(page.locator('#preview')).toBeVisible();
  await expect(page.locator('#details')).toContainText('4 × 4 px');
  await expect(page.locator('#download')).toHaveAttribute('href', /^blob:/);
});

test('resizer preserves the exact original bytes when dimensions and format are unchanged', async ({ page }) => {
  await page.goto('/tools/image-resizer/');
  const source = makePng();
  await page.locator('#image-file').setInputFiles({
    name: 'optimized-source.png',
    mimeType: 'image/png',
    buffer: source,
  });
  await expect(page.locator('#dimensions')).toBeVisible();
  await expect(page.locator('#width')).toHaveValue('2');
  await expect(page.locator('#height')).toHaveValue('2');
  await page.getByRole('button', { name: 'Resize image' }).click();
  await expect(page.locator('#status')).toContainText('Resize complete', { timeout: 15_000 });
  const href = await page.locator('#download').getAttribute('href');
  const output = await page.evaluate(async url => {
    const blob = await (await fetch(url!)).blob();
    return { type: blob.type, size: blob.size };
  }, href);
  expect(output).toEqual({ type: 'image/png', size: source.length });
  await expect(page.locator('#details')).toContainText('same size as original');
});

test('resizer changes dimensions and creates a downloadable image', async ({ page }) => {
  await page.goto('/tools/image-resizer/');
  await uploadPng(page);
  await expect(page.locator('#dimensions')).toBeVisible();
  await page.locator('#width').fill('4');
  await page.getByRole('button', { name: 'Resize image' }).click();
  await expect(page.locator('#status')).toContainText('Resize complete', { timeout: 15_000 });
  await expect(page.locator('#details')).toContainText('4 × 4 px');
  await expect(page.locator('#download')).toHaveAttribute('href', /^blob:/);
});

test('converter converts an image and creates a downloadable image', async ({ page }) => {
  await page.goto('/tools/image-converter/');
  await uploadPng(page);
  await page.getByRole('button', { name: 'Convert image' }).click();
  await expect(page.locator('#status')).toContainText('Conversion complete', { timeout: 15_000 });
  await expect(page.locator('#preview')).toBeVisible();
  await expect(page.locator('#download')).toHaveAttribute('href', /^blob:/);
});

test('cropper crops within source bounds and creates a download', async ({ page }) => {
  await page.goto('/tools/image-cropper/');
  await uploadPng(page);
  await expect(page.locator('#crop-controls')).toBeVisible();
  await page.getByRole('button', { name: 'Crop image' }).click();
  await expect(page.locator('#status')).toContainText('Crop complete', { timeout: 15_000 });
  await expect(page.locator('#preview')).toBeVisible();
  await expect(page.locator('#download')).toHaveAttribute('href', /^blob:/);
});

test('Base64 tool produces a data URL and a downloadable text file', async ({ page }) => {
  await page.goto('/tools/image-to-base64/');
  await uploadPng(page);
  await expect(page.locator('#status')).toContainText('Encoding complete', { timeout: 15_000 });
  await expect(page.locator('#base64-output')).toHaveValue(/^data:image\/png;base64,/);
  await expect(page.locator('#download')).toHaveAttribute('href', /^blob:/);
  await expect(page.locator('#size-warning')).toBeHidden();
});

test('color picker samples a pixel with keyboard access', async ({ page }) => {
  await page.goto('/tools/color-picker/');
  await uploadPng(page);
  await expect(page.locator('#picker')).toBeVisible({ timeout: 15_000 });
  await page.locator('#source-image').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#hex')).not.toHaveText('#------');
  await expect(page.locator('#rgb')).toContainText('rgb');
  await expect(page.getByRole('button', { name: 'Copy HEX' })).toBeEnabled();
});

test('color picker clears sampled values when a new image is selected', async ({ page }) => {
  await page.goto('/tools/color-picker/');
  await uploadPng(page);
  await expect(page.locator('#picker')).toBeVisible({ timeout: 15_000 });
  await page.locator('#source-image').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Copy HEX' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Copy RGB' })).toBeEnabled();

  await page.locator('#image-file').setInputFiles({
    name: 'replacement.png',
    mimeType: 'image/png',
    buffer: makePng(),
  });
  await expect(page.locator('#picker')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('button', { name: 'Copy HEX' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Copy RGB' })).toBeDisabled();
  await expect(page.locator('#hex')).toHaveText('#------');
  await expect(page.locator('#rgb')).toHaveText('RGB values appear here');
});

test('color picker provides separate HEX and RGB copy actions', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/tools/color-picker/');
  await uploadPng(page);
  await expect(page.locator('#picker')).toBeVisible({ timeout: 15_000 });
  await page.locator('#source-image').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Copy HEX' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Copy RGB' })).toBeEnabled();

  await page.getByRole('button', { name: 'Copy RGB' }).click();
  await expect(page.locator('#status')).toContainText('RGB value copied to clipboard');
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(await page.locator('#rgb').textContent());
});


test('compressor exports a readable JPEG at the source dimensions and flattens transparency to white', async ({ page }) => {
  await page.goto('/tools/image-compressor/');
  await page.locator('#format').selectOption('image/jpeg');
  await uploadAlphaPng(page);
  await expect(page.locator('#status')).toContainText('Compression complete', { timeout: 15_000 });
  const href = await page.locator('#download').getAttribute('href');
  const output = await page.evaluate(async (url) => {
    const response = await fetch(url!);
    const blob = await response.blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    const pixels = Array.from(context.getImageData(0, 0, 2, 2).data);
    const result = { type: blob.type, width: bitmap.width, height: bitmap.height, pixels };
    bitmap.close();
    return result;
  }, href);
  expect(output.type).toBe('image/jpeg');
  expect(output.width).toBe(128);
  expect(output.height).toBe(128);
  const transparentAreaPixel = await page.evaluate(async (url) => {
    const bitmap = await createImageBitmap(await (await fetch(url!)).blob());
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    const pixel = Array.from(context.getImageData(1, 1, 1, 1).data);
    bitmap.close();
    return pixel;
  }, href);
  expect(transparentAreaPixel.slice(0, 3).every(channel => channel >= 245)).toBe(true);
});

test('compressor exports WebP and lossless PNG while preserving transparency', async ({ page }) => {
  await page.goto('/tools/image-compressor/');
  await page.locator('#format').selectOption('image/webp');
  await uploadAlphaPng(page);
  await expect(page.locator('#status')).toContainText('Compression complete', { timeout: 15_000 });
  let href = await page.locator('#download').getAttribute('href');
  let output = await page.evaluate(async (url) => {
    const blob = await (await fetch(url!)).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    const alpha = context.getImageData(1, 1, 1, 1).data[3];
    bitmap.close();
    return { type: blob.type, alpha };
  }, href);
  expect(output).toEqual({ type: 'image/webp', alpha: 0 });
  await expect(page.locator('#download')).toHaveAttribute('download', 'alpha-sample-compressed.webp');

  await page.locator('#format').selectOption('image/png');
  await expect(page.locator('#quality-control')).toBeHidden();
  await expect(page.locator('#status')).toContainText(/Compression complete|Export complete/, { timeout: 15_000 });
  href = await page.locator('#download').getAttribute('href');
  output = await page.evaluate(async (url) => {
    const blob = await (await fetch(url!)).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    const alpha = context.getImageData(1, 1, 1, 1).data[3];
    bitmap.close();
    return { type: blob.type, alpha };
  }, href);
  expect(output).toEqual({ type: 'image/png', alpha: 0 });
  await expect(page.locator('#download')).toHaveAttribute('download', 'alpha-sample-compressed.png');
});

test('resizer output has the exact requested pixel dimensions and preserves aspect ratio', async ({ page }) => {
  await page.goto('/tools/image-resizer/');
  await uploadPng(page);
  await expect(page.locator('#dimensions')).toBeVisible();
  await page.locator('#width').fill('6');
  await expect(page.locator('#height')).toHaveValue('6');
  await page.getByRole('button', { name: 'Resize image' }).click();
  await expect(page.locator('#status')).toContainText('Resize complete', { timeout: 15_000 });
  const href = await page.locator('#download').getAttribute('href');
  const dimensions = await page.evaluate(async (url) => {
    const bitmap = await createImageBitmap(await (await fetch(url!)).blob());
    const result = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return result;
  }, href);
  expect(dimensions).toEqual({ width: 6, height: 6 });
});

test('converter preserves PNG alpha and fills transparent JPEG pixels with white', async ({ page }) => {
  await page.goto('/tools/image-converter/');
  await uploadAlphaPng(page);
  await page.locator('#format').selectOption('image/png');
  await page.getByRole('button', { name: 'Convert image' }).click();
  await expect(page.locator('#status')).toContainText('Conversion complete', { timeout: 15_000 });
  let href = await page.locator('#download').getAttribute('href');
  const png = await page.evaluate(async (url) => {
    const blob = await (await fetch(url!)).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    const alpha = context.getImageData(0, 0, 1, 1).data[3];
    bitmap.close();
    return { type: blob.type, alpha };
  }, href);
  expect(png.type).toBe('image/png');
  expect(png.alpha).toBe(0);

  await page.locator('#format').selectOption('image/jpeg');
  await page.getByRole('button', { name: 'Convert image' }).click();
  await expect(page.locator('#status')).toContainText('Conversion complete', { timeout: 15_000 });
  href = await page.locator('#download').getAttribute('href');
  const jpeg = await page.evaluate(async (url) => {
    const blob = await (await fetch(url!)).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    const pixel = Array.from(context.getImageData(0, 0, 1, 1).data);
    bitmap.close();
    return { type: blob.type, pixel };
  }, href);
  expect(jpeg.type).toBe('image/jpeg');
  expect(jpeg.pixel.slice(0, 3).every(channel => channel >= 245)).toBe(true);
});

test('cropper supports drag repositioning, zoom and square output', async ({ page }) => {
  await page.goto('/tools/image-cropper/');
  await uploadAlphaPng(page);
  await expect(page.locator('#crop-controls')).toBeVisible();
  await page.getByRole('button', { name: 'Square' }).click();
  await page.locator('#zoom').fill('1.4');
  const stage = page.locator('#crop-stage');
  const bounds = await stage.boundingBox();
  if (!bounds) throw new Error('Crop stage is not visible');
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width / 2 + 18, bounds.y + bounds.height / 2 + 12);
  await page.mouse.up();
  await page.getByRole('button', { name: 'Crop image' }).click();
  await expect(page.locator('#status')).toContainText('Crop complete', { timeout: 15_000 });
  const href = await page.locator('#download').getAttribute('href');
  const output = await page.evaluate(async url => {
    const blob = await (await fetch(url!)).blob();
    const bitmap = await createImageBitmap(blob);
    const result = { type: blob.type, width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return result;
  }, href);
  expect(output.type).toBe('image/png');
  expect(output.width).toBe(output.height);
});

test('cropper can zoom out from its initial framing without exposing empty crop areas', async ({ page }) => {
  await page.goto('/tools/image-cropper/');
  await uploadAlphaPng(page);
  await page.getByRole('button', { name: 'Square' }).click();

  const zoom = page.locator('#zoom');
  const image = page.locator('#source-preview');
  await expect(zoom).toHaveValue('1.5');
  const initialWidth = await image.evaluate(element => Number.parseFloat((element as HTMLImageElement).style.width));

  await zoom.fill('1');
  const reducedWidth = await image.evaluate(element => Number.parseFloat((element as HTMLImageElement).style.width));
  expect(reducedWidth).toBeLessThan(initialWidth);

  const coverage = await page.evaluate(() => {
    const frame = document.querySelector('#crop-frame')!.getBoundingClientRect();
    const image = document.querySelector('#source-preview')!.getBoundingClientRect();
    const borderTolerance = 3;
    return image.left <= frame.left + borderTolerance && image.top <= frame.top + borderTolerance &&
      image.right >= frame.right - borderTolerance && image.bottom >= frame.bottom - borderTolerance;
  });
  expect(coverage).toBe(true);

  await page.locator('#zoom-out').click();
  await expect(zoom).toHaveValue('1');
});

test('cropper supports keyboard repositioning with fine adjustment', async ({ page }) => {
  await page.goto('/tools/image-cropper/');
  await uploadAlphaPng(page);
  await page.getByRole('button', { name: 'Square' }).click();
  await page.locator('#zoom').fill('1.4');
  const stage = page.locator('#crop-stage');
  const image = page.locator('#source-preview');
  const before = await image.evaluate(element => Number.parseFloat((element as HTMLImageElement).style.left));
  await stage.focus();
  await stage.press('ArrowRight');
  const afterArrow = await image.evaluate(element => Number.parseFloat((element as HTMLImageElement).style.left));
  expect(afterArrow).toBeGreaterThan(before);
  const beforeFineAdjust = await image.evaluate(element => Number.parseFloat((element as HTMLImageElement).style.top));
  await stage.press('Shift+ArrowDown');
  const afterFineAdjust = await image.evaluate(element => Number.parseFloat((element as HTMLImageElement).style.top));
  expect(afterFineAdjust - beforeFineAdjust).toBeCloseTo(1, 0);
});

test('cropper exports circular crops as PNG with transparent corners', async ({ page }) => {
  await page.goto('/tools/image-cropper/');
  await uploadAlphaPng(page);
  await page.getByRole('button', { name: 'Circle' }).click();
  await expect(page.locator('#format')).toHaveValue('image/png');
  await expect(page.locator('#format')).toBeDisabled();
  await page.getByRole('button', { name: 'Crop image' }).click();
  await expect(page.locator('#status')).toContainText('Crop complete', { timeout: 15_000 });
  const href = await page.locator('#download').getAttribute('href');
  const output = await page.evaluate(async url => {
    const blob = await (await fetch(url!)).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    const cornerAlpha = context.getImageData(0, 0, 1, 1).data[3];
    const centerAlpha = context.getImageData(Math.floor(bitmap.width / 2), Math.floor(bitmap.height / 2), 1, 1).data[3];
    const result = { type: blob.type, width: bitmap.width, height: bitmap.height, cornerAlpha, centerAlpha };
    bitmap.close();
    return result;
  }, href);
  expect(output.type).toBe('image/png');
  expect(output.width).toBe(output.height);
  expect(output.cornerAlpha).toBe(0);
  expect(output.centerAlpha).toBe(255);
});

test('Base64 output decodes byte-for-byte to the original image file', async ({ page }) => {
  await page.goto('/tools/image-to-base64/');
  const source = makePng();
  await page.locator('#image-file').setInputFiles({
    name: 'byte-check.png', mimeType: 'image/png', buffer: source,
  });
  await expect(page.locator('#status')).toContainText('Encoding complete', { timeout: 15_000 });
  const dataUrl = await page.locator('#base64-output').inputValue();
  const expected = source.toString('base64');
  expect(dataUrl).toBe(`data:image/png;base64,${expected}`);
  const decoded = await page.evaluate((value) => {
    const encoded = value.split(',')[1];
    const binary = atob(encoded);
    return Array.from(binary, character => character.charCodeAt(0));
  }, dataUrl);
  expect(Buffer.from(decoded)).toEqual(source);
});

test('color picker maps clicks on a scaled preview to the correct source pixel', async ({ page }) => {
  await page.goto('/tools/color-picker/');
  await uploadPng(page);
  await expect(page.locator('#picker')).toBeVisible({ timeout: 15_000 });
  const image = page.locator('#source-image');
  await image.evaluate(element => {
    (element as HTMLImageElement).style.width = '200px';
    (element as HTMLImageElement).style.height = '200px';
  });
  await image.click({ position: { x: 150, y: 50 } });
  await expect(page.locator('#hex')).toHaveText('#00FF00');
  await expect(page.locator('#rgb')).toHaveText('rgb(0, 255, 0)');
});

test('rejects a file over the 20 MB limit before encoding it', async ({ page }) => {
  await page.goto('/tools/image-to-base64/');
  await page.locator('#image-file').setInputFiles({
    name: 'over-limit.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(20 * 1024 * 1024 + 1),
  });
  await expect(page.locator('#status')).toContainText('20 MB limit');
  await expect(page.locator('#result')).toBeHidden();
});

test('replacing a processed image revokes the previous download URL and uses the new filename', async ({ page }) => {
  await page.goto('/tools/image-compressor/');
  await page.evaluate(() => {
    const revoked: string[] = [];
    const nativeRevoke = URL.revokeObjectURL.bind(URL);
    URL.revokeObjectURL = (url: string) => {
      revoked.push(url);
      nativeRevoke(url);
    };
    (window as Window & { __revokedObjectUrls?: string[] }).__revokedObjectUrls = revoked;
  });

  await page.locator('#image-file').setInputFiles({
    name: 'first.png', mimeType: 'image/png', buffer: makePng(),
  });
  await expect(page.locator('#status')).toContainText('No size reduction', { timeout: 15_000 });
  const firstUrl = await page.locator('#download').getAttribute('href');
  expect(firstUrl).toMatch(/^blob:/);

  await page.locator('#image-file').setInputFiles({
    name: 'second.png', mimeType: 'image/png', buffer: makePng(),
  });
  await expect(page.locator('#status')).toContainText('No size reduction', { timeout: 15_000 });
  await expect(page.locator('#download')).toHaveAttribute('download', 'second.png');
  const revoked = await page.evaluate(() =>
    (window as Window & { __revokedObjectUrls?: string[] }).__revokedObjectUrls ?? [],
  );
  expect(revoked).toContain(firstUrl);
  await expect(page.locator('#result')).toBeVisible();
});

test('rejects an unsupported upload without exposing a result', async ({ page }) => {
  await page.goto('/tools/image-compressor/');
  await page.locator('#image-file').setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not an image'),
  });
  await expect(page.locator('#status')).toContainText('Unsupported image format');
  await expect(page.locator('#result')).toBeHidden();
});


test('all six tools fit a narrow mobile viewport without horizontal scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const routes = [
    '/tools/image-compressor/',
    '/tools/image-resizer/',
    '/tools/image-converter/',
    '/tools/image-cropper/',
    '/tools/image-to-base64/',
    '/tools/color-picker/',
  ];

  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('#image-file')).toBeVisible();
    const hasHorizontalOverflow = await page.evaluate(() =>
      document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow, `Unexpected horizontal overflow on ${route}`).toBe(false);
  }
});


test('rejects an image whose MIME type does not match its file signature', async ({ page }) => {
  await page.goto('/tools/image-compressor/');
  await page.locator('#image-file').setInputFiles({
    name: 'spoofed.png',
    mimeType: 'image/png',
    buffer: Buffer.from('this is not a PNG file'),
  });
  await expect(page.locator('#status')).toContainText('file contents do not match', { timeout: 15_000 });
  await expect(page.locator('#result')).toBeHidden();
});


test('all six tool pages provide a working return link and complete guide sections', async ({ page }) => {
  const routes = [
    '/tools/image-compressor/',
    '/tools/image-resizer/',
    '/tools/image-converter/',
    '/tools/image-cropper/',
    '/tools/image-to-base64/',
    '/tools/color-picker/',
  ];

  for (const route of routes) {
    await page.goto(route);
    const backLink = page.getByRole('link', { name: 'All image tools' });
    await expect(backLink).toBeVisible();
    await expect(backLink).toHaveAttribute('href', '/tools/');
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('.tool-faq details')).toHaveCount(route === '/tools/image-cropper/' ? 4 : 3);
    await expect(page.locator('.related-tools a').first()).toBeVisible();

    await backLink.click();
    await expect(page).toHaveURL(/\/tools\/$/);
    await expect(page.locator('#tools')).toBeVisible();
  }
});


test('rejects resize output above 40 megapixels before decoding the source', async ({ page }) => {
  await page.goto('/tools/image-resizer/');
  await uploadPng(page);
  await expect(page.locator('#dimensions')).toBeVisible();
  await page.locator('#lock-ratio').uncheck();
  await page.locator('#width').fill('40000');
  await page.locator('#height').fill('1001');
  await page.getByRole('button', { name: 'Resize image' }).click();
  await expect(page.locator('#status')).toContainText('requested output is too large');
  await expect(page.locator('#result')).toBeHidden();
});

test('a slower earlier image cannot overwrite a newer compressor result', async ({ page }) => {
  await page.addInitScript(() => {
    const nativeCreateImageBitmap = window.createImageBitmap.bind(window);
    (window as Window & { __slowDecodeStarted?: boolean }).__slowDecodeStarted = false;
    window.createImageBitmap = ((source: ImageBitmapSource, ...args: [options?: ImageBitmapOptions]) => {
      if (source instanceof File && source.name === 'slow-first.png') {
        (window as Window & { __slowDecodeStarted?: boolean }).__slowDecodeStarted = true;
        return new Promise((resolve, reject) => {
          window.setTimeout(() => nativeCreateImageBitmap(source, ...args).then(resolve, reject), 500);
        });
      }
      return nativeCreateImageBitmap(source, ...args);
    }) as typeof window.createImageBitmap;
  });
  await page.goto('/tools/image-compressor/');
  await page.locator('#image-file').setInputFiles({
    name: 'slow-first.png', mimeType: 'image/png', buffer: makePng(),
  });
  await page.waitForFunction(() =>
    (window as Window & { __slowDecodeStarted?: boolean }).__slowDecodeStarted === true,
  );
  await page.locator('#image-file').setInputFiles({
    name: 'fast-second.png', mimeType: 'image/png', buffer: makePng(),
  });
  await expect(page.locator('#status')).toContainText('No size reduction', { timeout: 15_000 });
  await expect(page.locator('#download')).toHaveAttribute('download', 'fast-second.png');
  await page.waitForTimeout(650);
  await expect(page.locator('#download')).toHaveAttribute('download', 'fast-second.png');
  await expect(page.locator('#result')).toBeVisible();
});

test('a PNG with a valid signature but damaged image data fails without a stale result', async ({ page }) => {
  await page.goto('/tools/image-compressor/');
  const damagedPng = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]);
  await page.locator('#image-file').setInputFiles({
    name: 'damaged.png', mimeType: 'image/png', buffer: damagedPng,
  });
  await expect(page.locator('#status')).not.toHaveText('Select an image to get started.', { timeout: 15_000 });
  await expect(page.locator('#status')).not.toContainText('Compression complete');
  await expect(page.locator('#result')).toBeHidden();
});


test('rejects oversized PNG dimensions from the header before calling createImageBitmap', async ({ page }) => {
  await page.addInitScript(() => {
    const nativeCreateImageBitmap = window.createImageBitmap.bind(window);
    (window as Window & { __bitmapDecodeCalls?: number }).__bitmapDecodeCalls = 0;
    window.createImageBitmap = ((...args: Parameters<typeof window.createImageBitmap>) => {
      const state = window as Window & { __bitmapDecodeCalls?: number };
      state.__bitmapDecodeCalls = (state.__bitmapDecodeCalls ?? 0) + 1;
      return nativeCreateImageBitmap(...args);
    }) as typeof window.createImageBitmap;
  });
  await page.goto('/tools/image-compressor/');

  const oversizedHeader = Buffer.alloc(24);
  oversizedHeader.set([137, 80, 78, 71, 13, 10, 26, 10], 0);
  oversizedHeader.set(Buffer.from('IHDR'), 12);
  oversizedHeader.writeUInt32BE(10000, 16);
  oversizedHeader.writeUInt32BE(5000, 20);
  await page.locator('#image-file').setInputFiles({
    name: 'oversized-header.png',
    mimeType: 'image/png',
    buffer: oversizedHeader,
  });

  await expect(page.locator('#status')).toContainText('too large to process safely');
  await expect(page.locator('#result')).toBeHidden();
  await expect.poll(() => page.evaluate(() =>
    (window as Window & { __bitmapDecodeCalls?: number }).__bitmapDecodeCalls ?? 0,
  )).toBe(0);
});


test('a failed earlier conversion cannot overwrite a newer successful result', async ({ page }) => {
  await page.addInitScript(() => {
    const nativeCreateImageBitmap = window.createImageBitmap.bind(window);
    (window as Window & { __slowFailureStarted?: boolean }).__slowFailureStarted = false;
    window.createImageBitmap = ((source: ImageBitmapSource, ...args: [options?: ImageBitmapOptions]) => {
      if (source instanceof File && source.name === 'slow-fail.png') {
        (window as Window & { __slowFailureStarted?: boolean }).__slowFailureStarted = true;
        return new Promise((_, reject) => {
          window.setTimeout(() => reject(new Error('simulated earlier decode failure')), 500);
        });
      }
      return nativeCreateImageBitmap(source, ...args);
    }) as typeof window.createImageBitmap;
  });

  await page.goto('/tools/image-converter/');
  await page.locator('#image-file').setInputFiles({
    name: 'slow-fail.png', mimeType: 'image/png', buffer: makePng(),
  });
  await page.getByRole('button', { name: 'Convert image' }).click();
  await page.waitForFunction(() =>
    (window as Window & { __slowFailureStarted?: boolean }).__slowFailureStarted === true,
  );

  await page.locator('#image-file').setInputFiles({
    name: 'new-success.png', mimeType: 'image/png', buffer: makePng(),
  });
  await page.getByRole('button', { name: 'Convert image' }).click();
  await expect(page.locator('#status')).toContainText('Conversion complete', { timeout: 15_000 });
  await page.waitForTimeout(650);
  await expect(page.locator('#status')).toContainText('Conversion complete');
  await expect(page.locator('#result')).toBeVisible();
  await expect(page.locator('#download')).toHaveAttribute('href', /^blob:/);
});

test('shows a clear export error and hides the result when canvas encoding fails', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      callback(null);
    };
  });
  await page.goto('/tools/image-compressor/');
  await page.locator('#format').selectOption('image/jpeg');
  await uploadPng(page);
  await expect(page.locator('#status')).toContainText('browser could not export this image');
  await expect(page.locator('#result')).toBeHidden();
});


test('resizer keeps the original format by default and reports source and output file sizes', async ({ page }) => {
  await page.goto('/tools/image-resizer/');
  await uploadPng(page);
  await expect(page.locator('#format')).toHaveValue('original');
  await expect(page.locator('#format option[value="original"]')).toHaveText('Keep original format (PNG)');
  await expect(page.locator('#quality-control')).toBeHidden();
  await page.locator('#width').fill('400');
  await page.getByRole('button', { name: 'Resize image' }).click();
  await expect(page.locator('#status')).toContainText('larger than the original', { timeout: 15_000 });
  await expect(page.locator('#details')).toContainText('Original:');
  await expect(page.locator('#details')).toContainText('Output:');
  const href = await page.locator('#download').getAttribute('href');
  const outputType = await page.evaluate(async url => (await fetch(url!)).blob().then(blob => blob.type), href);
  expect(outputType).toBe('image/png');
});

test('resizer exposes adjustable quality only for JPEG and WebP output', async ({ page }) => {
  await page.goto('/tools/image-resizer/');
  await uploadPng(page);
  await expect(page.locator('#quality-control')).toBeHidden();
  await page.locator('#format').selectOption('image/jpeg');
  await expect(page.locator('#quality-control')).toBeVisible();
  await page.locator('#quality').fill('70');
  await expect(page.locator('#quality-value')).toHaveText('70%');
  await page.locator('#format').selectOption('image/webp');
  await expect(page.locator('#quality-control')).toBeVisible();
  await page.locator('#format').selectOption('image/png');
  await expect(page.locator('#quality-control')).toBeHidden();
});
