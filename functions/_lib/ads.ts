export type AdsConfig = {
  popunder: boolean;
  push: boolean;
  vignette: boolean;
  inPagePushPrimary: boolean;
  inPagePushSecondary: boolean;
  directLink: boolean;
  directLinkSecondary: boolean;
};

export const defaultAdsConfig: AdsConfig = {
  popunder: false,
  push: false,
  vignette: false,
  inPagePushPrimary: false,
  inPagePushSecondary: false,
  directLink: true,
  directLinkSecondary: false,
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
