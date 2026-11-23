import { expect, test } from '@playwright/test';

const productionOrigin = 'https://freetoolbox-1lw.pages.dev';

test('unknown routes show a helpful custom 404 page', async ({ page }) => {
  const response = await page.goto('/this-page-does-not-exist/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'This page seems to be missing.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to homepage' })).toHaveAttribute('href', '/');
  await expect(page.getByRole('link', { name: 'Browse all image tools' })).toHaveAttribute('href', '/#tools');
});

test('homepage exposes a canonical URL and complete basic search metadata', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Free Online Image Tools | FreeToolBox');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /free browser-based tools/i);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${productionOrigin}/`);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Free Online Image Tools | FreeToolBox');
});

test('robots and sitemap reference the assigned production hostname and all public pages', async ({ request }) => {
  const [robotsResponse, sitemapResponse] = await Promise.all([
    request.get('/robots.txt'),
    request.get('/sitemap.xml'),
  ]);
  expect(robotsResponse.ok()).toBeTruthy();
  expect(sitemapResponse.ok()).toBeTruthy();

  const robots = await robotsResponse.text();
  const sitemap = await sitemapResponse.text();
  expect(robots).toContain(`Sitemap: ${productionOrigin}/sitemap.xml`);
  expect(sitemap).toContain(`${productionOrigin}/`);
  for (const route of [
    '/about/',
    '/privacy-policy/',
    '/terms/',
    '/contact/',
    '/tools/image-compressor/',
    '/tools/image-resizer/',
    '/tools/image-converter/',
    '/tools/image-cropper/',
    '/tools/image-to-base64/',
    '/tools/color-picker/',
  ]) {
    expect(sitemap).toContain(`${productionOrigin}${route}`);
  }
  expect(sitemap).not.toContain('localhost');
});
