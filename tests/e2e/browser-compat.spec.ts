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
  const body = Buffer.concat([Buffer.from(type), data]);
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

function makeCompressiblePng(): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(128, 0);
  header.writeUInt32BE(128, 4);
  header[8] = 8;
  header[9] = 2;
  const rows: number[] = [];
  let seed = 987654321;
  for (let y = 0; y < 128; y++) {
    rows.push(0);
    for (let x = 0; x < 128; x++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      rows.push(seed & 255, (seed >>> 8) & 255, (seed >>> 16) & 255);
    }
  }
  return Buffer.concat([signature, pngChunk('IHDR', header), pngChunk('IDAT', deflateSync(Buffer.from(rows))), pngChunk('IEND', Buffer.alloc(0))]);
}

async function uploadPng(page: Page): Promise<void> {
  await page.locator('#image-file').setInputFiles({
    name: 'webkit-sample.png',
    mimeType: 'image/png',
    buffer: makePng(),
  });
}

test('WebKit decodes, compresses, previews and downloads a JPEG', async ({ page }) => {
  await page.goto('/tools/image-compressor/');
  await page.locator('#format').selectOption('image/jpeg');
  await page.locator('#image-file').setInputFiles({
    name: 'webkit-sample.png', mimeType: 'image/png', buffer: makeCompressiblePng(),
  });
  await expect(page.locator('#status')).toContainText('Compression complete', { timeout: 15_000 });
  await expect(page.locator('#preview')).toBeVisible();

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#download').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('webkit-sample-compressed.jpg');

  const href = await page.locator('#download').getAttribute('href');
  const output = await page.evaluate(async (url) => {
    const response = await fetch(url!);
    const blob = await response.blob();
    const bitmap = await createImageBitmap(blob);
    const result = { type: blob.type, width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return result;
  }, href);
  expect(output).toEqual({ type: 'image/jpeg', width: 128, height: 128 });
});

test('WebKit compressor exports WebP with the requested MIME type and filename', async ({ page }) => {
  await page.goto('/tools/image-compressor/');
  await page.locator('#format').selectOption('image/webp');
  await page.locator('#image-file').setInputFiles({
    name: 'webkit-sample.png', mimeType: 'image/png', buffer: makeCompressiblePng(),
  });
  await expect(page.locator('#status')).toContainText('Compression complete', { timeout: 15_000 });
  const href = await page.locator('#download').getAttribute('href');
  const output = await page.evaluate(async (url) => {
    const blob = await (await fetch(url!)).blob();
    const bitmap = await createImageBitmap(blob);
    const result = { type: blob.type, width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return result;
  }, href);
  expect(output).toEqual({ type: 'image/webp', width: 128, height: 128 });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#download').click(),
  ]);
  expect(download.suggestedFilename()).toBe('webkit-sample-compressed.webp');
});

test('WebKit resizes to exact dimensions and downloads the selected format', async ({ page }) => {
  await page.goto('/tools/image-resizer/');
  await uploadPng(page);
  await expect(page.locator('#dimensions')).toBeVisible({ timeout: 15_000 });
  await page.locator('#lock-ratio').uncheck();
  await page.locator('#width').fill('3');
  await page.locator('#height').fill('2');
  await page.getByRole('button', { name: 'Resize image' }).click();
  await expect(page.locator('#status')).toContainText('Resize complete', { timeout: 15_000 });

  const href = await page.locator('#download').getAttribute('href');
  const dimensions = await page.evaluate(async (url) => {
    const bitmap = await createImageBitmap(await (await fetch(url!)).blob());
    const result = [bitmap.width, bitmap.height];
    bitmap.close();
    return result;
  }, href);
  expect(dimensions).toEqual([3, 2]);

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#download').click();
  expect((await downloadPromise).suggestedFilename()).toBe('resized-image.png');
});

test('WebKit Base64 output round-trips the original file bytes', async ({ page }) => {
  await page.goto('/tools/image-to-base64/');
  const source = makePng();
  await page.locator('#image-file').setInputFiles({
    name: 'roundtrip.png',
    mimeType: 'image/png',
    buffer: source,
  });
  await expect(page.locator('#status')).toContainText('Encoding complete', { timeout: 15_000 });
  const value = await page.locator('#base64-output').inputValue();
  expect(value).toBe(`data:image/png;base64,${source.toString('base64')}`);

  const [downloaded] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#download').click(),
  ]);
  expect(downloaded.suggestedFilename()).toBe('image-data-url.txt');
});

test('WebKit color picker samples the expected pixel from the image preview', async ({ page }) => {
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
