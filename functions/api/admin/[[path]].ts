import { adsConfigKey, defaultAdsConfig, parseAdsConfig } from '../../_lib/ads';
import type { Env } from '../../_lib/auth';
import { clearSessionCookie, createSession, isAdmin, json, passwordMatches, sameOrigin, sessionCookie } from '../../_lib/auth';

type Context = { request: Request; env: Env };

export const onRequest = async ({ request, env }: Context): Promise<Response> => {
  const path = new URL(request.url).pathname.replace(/\\/+$/, '').split('/').pop();

  if (path === 'login' && request.method === 'POST') {
    if (!sameOrigin(request)) return json({ error: 'Invalid origin' }, 403);
    if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET || !env.ADS_CONFIG) return json({ error: 'Admin is not configured' }, 503);
    let body: { password?: unknown };
    try { body = await request.json() as { password?: unknown }; } catch { return json({ error: 'Invalid request' }, 400); }
    if (typeof body.password !== 'string' || !(await passwordMatches(body.password, env.ADMIN_PASSWORD))) {
      return json({ error: 'Incorrect password' }, 401);
    }
    const token = await createSession(env.SESSION_SECRET);
    return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(token) });
  }

  if (path === 'logout' && request.method === 'POST') {
    if (!sameOrigin(request)) return json({ error: 'Invalid origin' }, 403);
    return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie() });
  }

  if (path === 'config' && request.method === 'GET') {
    if (!(await isAdmin(request, env.SESSION_SECRET))) return json({ error: 'Unauthorized' }, 401);
    try {
      const stored = await env.ADS_CONFIG.get(adsConfigKey, 'text');
      const config = stored ? parseAdsConfig(JSON.parse(stored)) : null;
      return json(config ?? defaultAdsConfig);
    } catch {
      return json({ error: 'Unable to read ad settings' }, 500);
    }
  }

  if (path === 'config' && request.method === 'PUT') {
    if (!sameOrigin(request)) return json({ error: 'Invalid origin' }, 403);
    if (!(await isAdmin(request, env.SESSION_SECRET))) return json({ error: 'Unauthorized' }, 401);
    let body: unknown;
    try { body = await request.json(); } catch { return json({ error: 'Invalid request' }, 400); }
    const config = parseAdsConfig(body);
    if (!config) return json({ error: 'Invalid ad settings' }, 400);
    await env.ADS_CONFIG.put(adsConfigKey, JSON.stringify(config));
    return json({ ok: true, config });
  }

  return json({ error: 'Not found' }, 404);
};
