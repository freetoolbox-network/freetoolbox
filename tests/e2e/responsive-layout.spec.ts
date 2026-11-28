import { expect, test } from '@playwright/test';

const toolRoutes = [
  '/tools/image-compressor/',
  '/tools/image-resizer/',
  '/tools/image-converter/',
  '/tools/image-cropper/',
  '/tools/image-to-base64/',
  '/tools/color-picker/',
];

const additionalViewports = [375, 430, 600, 768, 1024, 1440];

test('all six tool layouts stay within mobile, tablet and desktop viewport widths', async ({ page }) => {
  for (const width of additionalViewports) {
    await page.setViewportSize({ width, height: 900 });

    for (const route of toolRoutes) {
      await page.goto(route);
      await expect(page.locator('main h1')).toBeVisible();
      await expect(page.locator('#image-file')).toBeVisible();
      const upload = page.locator('#image-file');
      await expect(upload).toHaveAccessibleName('Choose an image');
      await expect(upload).toHaveAttribute('aria-describedby', 'image-file-hint');
      await expect(page.locator('#image-file-hint')).toContainText('Maximum 20 MB');

      const layout = await page.evaluate(() => {
        const panel = document.querySelector<HTMLElement>('.tool-panel');
        const dropzone = document.querySelector<HTMLElement>('[data-file-dropzone]');
        if (!panel || !dropzone) throw new Error('Tool panel or file dropzone is missing');

        const panelRect = panel.getBoundingClientRect();
        const dropzoneRect = dropzone.getBoundingClientRect();

        return {
          documentWidth: document.documentElement.scrollWidth,
          viewportWidth: document.documentElement.clientWidth,
          panelLeft: panelRect.left,
          panelRight: panelRect.right,
          dropzoneLeft: dropzoneRect.left,
          dropzoneRight: dropzoneRect.right,
        };
      });

      expect(layout.documentWidth, `Document overflow at ${width}px on ${route}`).toBeLessThanOrEqual(layout.viewportWidth);
      expect(layout.panelLeft, `Tool panel starts outside viewport at ${width}px on ${route}`).toBeGreaterThanOrEqual(0);
      expect(layout.panelRight, `Tool panel ends outside viewport at ${width}px on ${route}`).toBeLessThanOrEqual(width);
      expect(layout.dropzoneLeft, `Dropzone starts outside viewport at ${width}px on ${route}`).toBeGreaterThanOrEqual(layout.panelLeft);
      expect(layout.dropzoneRight, `Dropzone ends outside panel at ${width}px on ${route}`).toBeLessThanOrEqual(layout.panelRight);
    }
  }
});

test('homepage navigation and sponsored link fit common viewport widths', async ({ page }) => {
  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    const layout = await page.evaluate(() => {
      const header = document.querySelector<HTMLElement>('.site-header');
      const sponsored = document.querySelector<HTMLElement>('.sponsored-link');
      if (!header || !sponsored) throw new Error('Header or sponsored link is missing');

      const headerRect = header.getBoundingClientRect();
      const sponsoredRect = sponsored.getBoundingClientRect();

      return {
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: document.documentElement.clientWidth,
        headerLeft: headerRect.left,
        headerRight: headerRect.right,
        sponsoredLeft: sponsoredRect.left,
        sponsoredRight: sponsoredRect.right,
        sponsoredHeight: sponsoredRect.height,
      };
    });

    expect(layout.documentWidth, `Homepage overflow at ${width}px`).toBeLessThanOrEqual(layout.viewportWidth);
    expect(layout.headerLeft).toBeGreaterThanOrEqual(0);
    expect(layout.headerRight).toBeLessThanOrEqual(width);
    expect(layout.sponsoredLeft).toBeGreaterThanOrEqual(0);
    expect(layout.sponsoredRight).toBeLessThanOrEqual(width);
    expect(layout.sponsoredHeight).toBeGreaterThan(0);
    await expect(page.locator('.sponsored-link a')).toHaveAttribute('rel', 'sponsored noopener noreferrer');
  }
});
