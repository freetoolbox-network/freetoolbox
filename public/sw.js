// Push is intentionally disabled by default. When enabling the Push format
// in src/config/ads.ts, replace this block with the matching Monetag worker
// configuration (domain 3nbf4.com, zoneId 12369369).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(self.registration.unregister());
});
