declare const HTMLRewriter: {
  new (): {
    on(selector: string, handlers: {
      element(element: { append(content: string, options: { html: true }): void }): void;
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

export const onRequest = async ({ request, env, next }: Context): Promise<Response> => {
  const response = await next();
  if (request.method !== 'GET' || response.status !== 200) return response;
  if (!(response.headers.get('content-type') ?? '').includes('text/html')) return response;

  // Fail closed: a missing, malformed, or unavailable KV value must never enable ads.
  let config = defaultAdsConfig;
  try {
    const stored = await env.ADS_CONFIG.get(adsConfigKey, 'text');
    const parsed = stored ? parseAdsConfig(JSON.parse(stored)) : null;
    if (parsed) config = parsed;
  } catch {
    config = {
      popunder: false,
      push: false,
      vignette: false,
      inPagePushPrimary: false,
      inPagePushSecondary: false,
      directLink: false,
      directLinkSecondary: false,
    };
  }

  const tags: string[] = [];
  if (config.popunder) {
    tags.push("<script>(function(s){s.dataset.zone='12371350',s.src='https://al5sm.com/tag.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))</script>");
  }
  if (config.push) {
    tags.push('<script>(async function(){if (!("serviceWorker" in navigator)) return; try { await navigator.serviceWorker.register("/sw.js", {scope:"/"}); var s=document.createElement("script"); s.src="https://5gvci.com/act/files/tag.min.js?z=12369369"; s.async=true; s.dataset.cfasync="false"; document.head.appendChild(s); } catch(error) { console.warn("FreeToolBox push setup failed:",error); }})();</script>');
  }
  if (config.vignette) {
    tags.push("<script>(function(s){s.dataset.zone='12366608',s.src='https://n6wxm.com/vignette.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))</script>");
  }
  if (config.inPagePushPrimary) {
    tags.push("<script>(function(s){s.dataset.zone='12366589',s.src='https://nap5k.com/tag.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))</script>");
  }
  if (config.inPagePushSecondary) {
    tags.push("<script>(function(s){s.dataset.zone='12366173',s.src='https://nap5k.com/tag.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))</script>");
  }

  if (tags.length === 0) return response;

  const html = new HTMLRewriter().on('head', {
    element(element) {
      element.append(tags.join('\n'), { html: true });
    },
  }).transform(response);

  return html;
};
