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

async function uploadPng(page: Page): Promise<void> {
  await page.locator('#image-file').setInputFiles({
    name: 'mobile-sample.png',
    mimeType: 'image/png',
    buffer: makePng(),
  });
}

test('mobile browser accepts, processes and previews an image without horizontal overflow', async ({ page }) => {
  await page.goto('/tools/image-compressor/');
  await uploadPng(page);
  await expect(page.locator('#status')).toContainText('Compression complete', { timeout: 15_000 });
  await expect(page.locator('#preview')).toBeVisible();

  const layout = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    inputVisible: !!document.querySelector<HTMLInputElement>('#image-file')?.getClientRects().length,
  }));
  expect(layout.document).toBeLessThanOrEqual(layout.viewport);
  expect(layout.inputVisible).toBe(true);
});

test('mobile Base64 copy fallback selects text when clipboard access is denied', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => { throw new Error('Clipboard permission denied'); } },
    });
    Object.defineProperty(document, 'execCommand', { configurable: true, value: () => false });
  });

  await page.goto('/tools/image-to-base64/');
  await uploadPng(page);
  await expect(page.locator('#status')).toContainText('Encoding complete', { timeout: 15_000 });

  const output = page.locator('#base64-output');
  const value = await output.inputValue();
  await page.locator('#copy').tap();

  await expect(page.locator('#status')).toContainText('text is selected above');
  const selection = await output.evaluate(element => ({
    start: (element as HTMLTextAreaElement).selectionStart,
    end: (element as HTMLTextAreaElement).selectionEnd,
    length: (element as HTMLTextAreaElement).value.length,
  }));
  expect(selection).toEqual({ start: 0, end: value.length, length: value.length });
});

test('mobile browser downloads generated Blob URLs with the expected filenames', async ({ page }) => {
  await page.goto('/tools/image-compressor/');
  await uploadPng(page);
  await expect(page.locator('#status')).toContainText('Compression complete', { timeout: 15_000 });
  const [compressedDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#download').click(),
  ]);
  expect(compressedDownload.suggestedFilename()).toBe('mobile-sample-compressed.jpg');

  await page.goto('/tools/image-to-base64/');
  await uploadPng(page);
  await expect(page.locator('#status')).toContainText('Encoding complete', { timeout: 15_000 });
  const [textDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#download').click(),
  ]);
  expect(textDownload.suggestedFilename()).toBe('image-data-url.txt');
});
