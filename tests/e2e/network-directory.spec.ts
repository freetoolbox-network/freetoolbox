import { test, expect } from '@playwright/test';

test('public network directory lists independent production tool sites at the root route', async ({ page }) => {
  await page.route('**/public/sites', route => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({ sites: [{ name: 'IP Network Tools', description: 'Check your public IP.', url: 'https://ip.tryfreetoolbox.com/' }] }),
  }));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /One connected network/i })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'IP Network Tools' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Visit service/i })).toHaveAttribute('href', 'https://ip.tryfreetoolbox.com/');
});
