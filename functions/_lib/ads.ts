export type AdsConfig = {
  popunder: boolean;
  push: boolean;
  vignette: boolean;
  inPagePushPrimary: boolean;
  inPagePushSecondary: boolean;
  directLink: boolean;
  directLinkSecondary: boolean;
};

// Temporary verification baseline: enable every Monetag format by default.
// After Monetag installation checks pass, turn off formats that should not be served
 // from the admin dashboard; saved KV settings continue to take precedence.
export const defaultAdsConfig: AdsConfig = {
  popunder: true,
  push: true,
  vignette: true,
  inPagePushPrimary: true,
  inPagePushSecondary: true,
  directLink: true,
  directLinkSecondary: true,
};

export const adsConfigKey = 'freetoolbox:ads-config';

export function parseAdsConfig(value: unknown): AdsConfig | null {
  if (!value || typeof value !== 'object') return null;
  const input = value as Record<string, unknown>;
  const keys = Object.keys(defaultAdsConfig) as (keyof AdsConfig)[];
  if (Object.keys(input).some((key) => !keys.includes(key as keyof AdsConfig))) return null;
  for (const key of keys) if (typeof input[key] !== 'boolean') return null;
  return input as AdsConfig;
}
