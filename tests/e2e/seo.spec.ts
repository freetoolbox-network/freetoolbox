import { expect, test } from '@playwright/test';

const productionOrigin = 'https://tryfreetoolbox.com';

test('unknown routes show a helpful custom 404 page', async ({ page }) => {
  const response = await page.goto('/this-page-does-not-exist/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'This page seems to be missing.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to homepage' })).toHaveAttribute('href', '/');
  await expect(page.getByRole('link', { name: 'Browse image tools' })).toHaveAttribute('href', '/tools/');
});

test('homepage is the network directory and exposes canonical search metadata', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('The FreeToolBox Network | FreeToolBox');
  await expect(page.getByRole('heading', { name: /One connected network/i })).toBeVisible();
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /independent online tools/i);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${productionOrigin}/`);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'The FreeToolBox Network | FreeToolBox');
});

test('legacy /network/ route is not retained', async ({ page }) => {
  const response = await page.goto('/network/');
  expect(response?.status()).toBe(404);
});

test('image tools have a dedicated landing page', async ({ page }) => {
  await page.goto('/tools/');
  await expect(page).toHaveTitle('Image Tools | FreeToolBox');
  await expect(page.getByRole('heading', { name: 'Free Online Image Tools' })).toBeVisible();
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /compress JPG, PNG and WebP/i);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', /compress JPG, PNG and WebP/i);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${productionOrigin}/tools/`);
  await expect(page.getByRole('link', { name: 'Image Compressor' })).toBeVisible();
});

test('robots and sitemap reference the assigned production hostname and all public pages', async ({ request }) => {
  const [robotsResponse, sitemapResponse] = await Promise.all([request.get('/robots.txt'), request.get('/sitemap.xml')]);
  expect(robotsResponse.ok()).toBeTruthy();
  expect(sitemapResponse.ok()).toBeTruthy();
  const robots = await robotsResponse.text();
  const sitemap = await sitemapResponse.text();
  expect(robots).toContain(`Sitemap: ${productionOrigin}/sitemap.xml`);
  expect(sitemap).toContain(`${productionOrigin}/`);
  for (const route of ['/tools/','/about/','/privacy-policy/','/terms/','/contact/','/tools/image-compressor/','/tools/image-resizer/','/tools/image-converter/','/tools/image-cropper/','/tools/image-to-base64/','/tools/color-picker/']) {
    expect(sitemap).toContain(`${productionOrigin}${route}`);
  }
  expect(sitemap).not.toContain('/network/');
  expect(sitemap).not.toContain('localhost');
});

test('all public pages have page-specific metadata, canonical URLs, and valid WebSite structured data', async ({ page }) => {
  const routes = ['/', '/tools/', '/about/', '/privacy-policy/', '/terms/', '/contact/', '/tools/image-compressor/', '/tools/image-resizer/', '/tools/image-converter/', '/tools/image-cropper/', '/tools/image-to-base64/', '/tools/color-picker/'];
  const titles = new Set<string>();
  for (const route of routes) {
    await page.goto(route);
    const title = await page.title();
    titles.add(title);
    expect(title).toContain('FreeToolBox');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${productionOrigin}${route}`);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', `${productionOrigin}${route}`);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary');
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.svg');
    const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
    expect(JSON.parse(jsonLd ?? 'null')).toMatchObject({'@context':'https://schema.org','@type':'WebSite',name:'FreeToolBox',url:productionOrigin});
  }
  expect(titles.size).toBe(routes.length);
});

test('terms page publishes the working support contact and does not show the old placeholder', async ({ page }) => {
  await page.goto('/terms/');
  await expect(page.getByRole('link', { name: 'woainixinghunbuxiu@gmail.com' })).toHaveAttribute('href', 'mailto:woainixinghunbuxiu@gmail.com');
  await expect(page.getByText(/support contact has not yet been published/i)).toHaveCount(0);
});

test('every public page provides a keyboard skip link to its main content', async ({ page }) => {
  const routes = ['/', '/tools/', '/about/', '/privacy-policy/', '/terms/', '/contact/', '/tools/image-compressor/', '/tools/image-resizer/', '/tools/image-converter/', '/tools/image-cropper/', '/tools/image-to-base64/', '/tools/color-picker/'];
  for (const route of routes) {
    await page.goto(route);
    const skipLink = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skipLink).toHaveAttribute('href', '#main-content');
    await expect(page.locator('#main-content')).toHaveAttribute('tabindex', '-1');
  }
  await page.goto('/tools/image-cropper/');
  await page.keyboard.press('Tab');
  const skipLink = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
});