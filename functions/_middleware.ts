declare const HTMLRewriter: {
  new (): {
    on(selector: string, handlers: {
      element(element: { prepend(content: string, options: { html: true }): void }): void;
    }): {
      transform(response: Response): Response;
    };
  };
};

import { adsConfigKey, defaultAdsConfig, parseAdsConfig } from './_lib/ads';

type Env = {
  ADS_CONFIG: {
    get(key: string, type: 'text'): Promise<string | null>;
  };
};

type Context = {
  request: Request;
  env: Env;
  next(): Promise<Response>;
};

const disabledAdsConfig = {
  popunder: false,
  push: false,
  vignette: false,
  inPagePushPrimary: false,
  inPagePushSecondary: false,
  directLink: false,
  directLinkSecondary: false,
};

export const onRequest = async ({ request, env, next }: Context): Promise<Response> => {
  const response = await next();
  if (request.method !== 'GET' || response.status !== 200) return response;
  if (!(response.headers.get('content-type') ?? '').includes('text/html')) return response;

  // Do not let cached HTML keep stale ad switches after the KV configuration changes.
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store');
  const uncachedResponse = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });

  // Missing KV uses the temporary all-enabled verification baseline.
  // A malformed value or KV failure disables ads rather than serving an unknown config.
  let config = defaultAdsConfig;
  try {
    const stored = await env.ADS_CONFIG.get(adsConfigKey, 'text');
    if (stored !== null) {
      const parsed = parseAdsConfig(JSON.parse(stored));
      config = parsed ?? disabledAdsConfig;
    }
  } catch {
    config = disabledAdsConfig;
  }

  const tags: string[] = [];

  if (config.popunder) {
    tags.push('<script data-cfasync="false" async data-zone="12371350" src="https://al5sm.com/tag.min.js"></script>');
  }

  if (config.push) {
    // Start SW registration before the deferred Monetag loader is evaluated.
    tags.push('<script>if ("serviceWorker" in navigator) { navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(function(error) { console.warn("FreeToolBox push setup failed:", error); }); }</script>');
    tags.push('<script data-cfasync="false" defer src="https://5gvci.com/act/files/tag.min.js?z=12369369"></script>');
  } else {
    // Remove only this site's Monetag SW; do not unregister unrelated service workers.
    tags.push('<script>if ("serviceWorker" in navigator) { navigator.serviceWorker.getRegistration("/").then(function(registration) { if (registration && registration.active && registration.active.scriptURL === new URL("/sw.js", location.origin).href) registration.unregister(); }).catch(function(error) { console.warn("FreeToolBox push cleanup failed:", error); }); }</script>');
  }

  if (config.vignette) {
    tags.push('<script data-cfasync="false" async data-zone="12366608" src="https://n6wxm.com/vignette.min.js"></script>');
  }
  if (config.inPagePushPrimary) {
    tags.push('<script data-cfasync="false" async data-zone="12366589" src="https://nap5k.com/tag.min.js"></script>');
  }
  if (config.inPagePushSecondary) {
    tags.push('<script data-cfasync="false" async data-zone="12366173" src="https://nap5k.com/tag.min.js"></script>');
  }

  const html = new HTMLRewriter().on('head', {
    element(element) {
      element.prepend(tags.join('\n'), { html: true });
    },
  }).transform(uncachedResponse);

  return html;
};
