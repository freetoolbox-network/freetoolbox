export type KVNamespaceLike = {
  get(key: string, type: 'text'): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
};

export type Env = {
  ADS_CONFIG: KVNamespaceLike;
  ADMIN_PASSWORD: string;
  SESSION_SECRET: string;
};

const encoder = new TextEncoder();
const cookieName = 'ft_admin';
const sessionSeconds = 8 * 60 * 60;

function base64url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function decodeBase64url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(normalized + '='.repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function sign(value: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return base64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(value))));
}

function cookieValue(request: Request): string | null {
  const cookies = request.headers.get('Cookie') ?? '';
  const match = cookies.split(';').map((part) => part.trim()).find((part) => part.startsWith(cookieName + '='));
  return match ? decodeURIComponent(match.slice(cookieName.length + 1)) : null;
}

export async function createSession(secret: string): Promise<string> {
  const payload = base64url(encoder.encode(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + sessionSeconds })));
  return payload + '.' + await sign(payload, secret);
}

export async function isAdmin(request: Request, secret: string): Promise<boolean> {
  const token = cookieValue(request);
  if (!token || !secret) return false;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return false;
  const expected = await sign(payload, secret);
  const a = encoder.encode(signature);
  const b = encoder.encode(expected);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  if (diff !== 0) return false;
  try {
    const data = JSON.parse(new TextDecoder().decode(decodeBase64url(payload))) as { exp?: number };
    return typeof data.exp === 'number' && data.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export async function passwordMatches(input: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(input)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  const left = new Uint8Array(a);
  const right = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

export function sameOrigin(request: Request): boolean {
  return request.headers.get('Origin') === new URL(request.url).origin;
}

export function sessionCookie(token: string): string {
  return cookieName + '=' + encodeURIComponent(token) + '; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=' + sessionSeconds;
}

export function clearSessionCookie(): string {
  return cookieName + '=; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=0';
}

export function json(data: unknown, status = 200, headers: HeadersInit = {}): Response {
  const responseHeaders = new Headers(headers);
  responseHeaders.set('Content-Type', 'application/json; charset=utf-8');
  responseHeaders.set('Cache-Control', 'no-store');
  return new Response(JSON.stringify(data), { status, headers: responseHeaders });
}
