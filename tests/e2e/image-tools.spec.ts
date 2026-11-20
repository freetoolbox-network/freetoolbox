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
  await expect(page.locator('#status')).toContainText('Compression complete', { timeout: 15_000 });
  await expect(page.locator('#preview')).toBeVisible();
});

test('compressor uploads, processes, previews and exposes a download', async ({ page }) => {
  await page.goto('/tools/image-compressor/');
  await uploadPng(page);
  await expect(page.locator('#status')).toContainText('Compression complete', { timeout: 15_000 });
  await expect(page.locator('#preview')).toBeVisible();
  await expect(page.locator('#download')).toHaveAttribute('href', /^blob:/);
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
    await expect(backLink).toHaveAttribute('href', '/#tools');
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('.tool-faq details')).toHaveCount(3);
    await expect(page.locator('.related-tools a').first()).toBeVisible();

    await backLink.click();
    await expect(page).toHaveURL(/#tools$/);
    await expect(page.locator('#tools')).toBeVisible();
  }
});
