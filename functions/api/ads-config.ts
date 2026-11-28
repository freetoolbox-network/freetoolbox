import { adsConfigKey, defaultAdsConfig, parseAdsConfig } from '../_lib/ads';
import type { Env } from '../_lib/auth';
import { json } from '../_lib/auth';

export const onRequestGet = async ({ env }: { env: Env }): Promise<Response> => {
  try {
    const stored = await env.ADS_CONFIG.get(adsConfigKey, 'text');
    const config = stored ? parseAdsConfig(JSON.parse(stored)) : null;
    return json(config ?? defaultAdsConfig);
  } catch {
    return json(defaultAdsConfig);
  }
};
