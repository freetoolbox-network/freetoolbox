import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const layout = readFileSync(new URL('../src/layouts/MainLayout.astro', import.meta.url), 'utf8');
const adsConfig = readFileSync(new URL('../src/config/ads.ts', import.meta.url), 'utf8');

describe('centralized advertising configuration', () => {
  it('loads ads only from the site-scoped operations endpoint', () => {
    expect(layout).toContain('/public/ads-config?siteId=');
    expect(layout).toContain("config.siteId!==siteId");
    expect(layout).toContain("config.provider!=='monetag'");
    expect(layout).toContain('config.enabled!==true');
    expect(layout).toContain('Array.isArray(config.zones)');
    expect(layout).not.toContain("fetch('/api/ads-config'");
  });

  it('does not inject ad scripts or links when central configuration is disabled', () => {
    const guard = "if(config.siteId!==siteId||config.provider!=='monetag'||config.enabled!==true||!Array.isArray(config.zones))return";
    expect(layout).toContain(guard);
  });

  it('keeps legacy local Monetag defaults disabled', () => {
    expect(adsConfig).toMatch(/directLink:\s*\{\s*enabled:\s*false/);
    expect(adsConfig).toMatch(/directLinkSecondary:\s*\{\s*enabled:\s*false/);
  });

  it('does not load an independent AdSense tag outside central control', () => {
    expect(layout).not.toContain('pagead2.googlesyndication.com');
    expect(layout).not.toContain('google-adsense-account');
  });
});

describe('centralized analytics configuration', () => {
  it('loads public analytics identifiers from the site-scoped operations endpoint', () => {
    expect(layout).toContain('/public/analytics-config?siteId=');
    expect(layout).toContain("config.siteId!==siteId");
    expect(layout).not.toContain("const measurementId='G-0YBT2RYBHK'");
  });

  it('does not load analytics before explicit visitor consent', () => {
    expect(layout).toContain("if(existingChoice==='accepted')loadAnalytics()");
    expect(layout).toContain("else if(existingChoice!=='rejected')showSettings()");
    expect(layout).toContain("choice==='accepted'");
  });
});
