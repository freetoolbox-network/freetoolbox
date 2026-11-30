# Production Feature Preservation Matrix

Audit date: 2026-11-30
Scope: repository source at the recorded production branches; this is a code-level inventory, not a live-browser or Cloudflare KV verification.
Rule: this document is a preservation checklist. It does not authorize production changes.

## 1. FreeToolBox — production main

Repository: xinghunbuxiu/freetoolbox
Branch: main
Audited commit: ecd4ec18349c232f11fbe4a7be87fd3dcac8396f
Canonical site: https://tryfreetoolbox.com

### Public routes in production sitemap
- /
- /about/
- /privacy-policy/
- /terms/
- /contact/
- /tools/image-compressor/
- /tools/image-resizer/
- /tools/image-converter/
- /tools/image-cropper/
- /tools/image-to-base64/
- /tools/color-picker/

### Protected product behavior
- Browser-side image processing; original files are not uploaded as part of normal tool processing.
- Image compressor, resizer, converter, cropper, image-to-Base64, and color picker.
- Tool page navigation, privacy/terms/contact pages, responsive layout, SEO metadata, canonical URLs, robots and sitemap.
- GA4 consent flow: analytics should not load until user consent is granted; cookie settings must remain available.
- AdSense homepage ad unit: publisher ID ca-pub-5915327923582064, slot 8350491552, autorelaxed format.
- Homepage sponsored link currently points to https://uplcm.com/4/12366669.
- Existing Monetag Admin at /admin/, backed by Pages Functions and KV; keep login, session handling, read/write config, and live injection behavior intact until replaced by a separately tested control plane.
- Cloudflare Pages Functions and middleware are part of production runtime; do not treat this as a static-only site.

### Important source files
- src/config/tools.ts — tool registry
- src/pages/index.astro — homepage, sponsored link, AdSense slot
- src/pages/tools/* — individual tools
- src/pages/admin/index.astro — current ad admin UI
- functions/_lib/ads.ts — ad configuration schema/defaults
- functions/_lib/auth.ts — admin authentication/session helpers
- functions/_middleware.ts — dynamic ad-tag injection
- functions/api/admin/[[path]].ts — admin login/config/logout API
- functions/api/ads-config.ts — public config API
- public/sitemap.xml, public/robots.txt
- .github/workflows/ci.yml — CI and production deploy
- docs/deployment/cloudflare-pages.md — required bindings/secrets

### High-priority configuration risk — investigation only
At audited main:
- functions/_lib/ads.ts sets every default Monetag boolean to true.
- functions/_middleware.ts uses this all-enabled default when the KV key is missing.
- The middleware disables ads only for malformed KV data or read failure; a missing KV entry is not treated as an explicit safe-off state.
- The admin config GET and public ads-config GET also return defaultAdsConfig when no stored value exists.
- The homepage separately renders the AdSense unit and sponsored direct link.

This is a code-confirmed default behavior, not proof of the current production KV value or exact ads currently served. Do not alter it in this preservation task. Next safe check is a read-only verification of the production KV key and live tag behavior; changing the default requires a separate approved ad-safety change with a preview and rollback plan.

### CI/deployment preservation
- CI runs npm ci, Playwright browser install, check, unit tests, build, and E2E.
- Production deploy runs only on push to main after validation.
- Cloudflare Pages project: freetoolbox.
- Pages Functions source must be included in deployment.

## 2. IP Network Tools — production main

Repository: xinghunbuxiu/ip-network-tools
Branch: main
Audited commit: 05696eaecde7f34de616ee655c04514ae1b5ad42
Canonical site: https://ip.tryfreetoolbox.com

### Public routes in production sitemap
- /ip/
- /speed-test/
- /ip-lookup/
- /dns-lookup/
- /dns-propagation/
- /connectivity/
- /webrtc/
- /http-headers/
- /privacy/
- Root / redirects to /ip/ and is marked noindex,follow.

### Protected product behavior
- My IP lookup.
- Live speed test with real-time speedometer behavior.
- IP address lookup.
- DNS record lookup.
- DNS propagation comparison.
- IPv4/IPv6 connectivity test.
- WebRTC leak test.
- HTTP header checker.
- Responsive desktop rails and top/bottom placements plus mobile ad placements.
- Privacy disclosure, canonical metadata, Open Graph metadata, JSON-LD WebPage, robots and sitemap.
- GA4 ID G-TZWGG3FB3R is loaded in the production ToolLayout.
- Adsterra is embedded in production AdPlaceholder:
  - leaderboard: key 334c9fbe29b38119b860781f8632b18a, bauval.org/22/...
  - rectangle: key 09763da59e73396fb1d554820fafc186, bauval.org/21/...
  - skyscraper: key 584087bdbb76492e675f54712bbf74ae, bauval.org/22/...
  - mobile: key d68a49b87bc69e6282edb45ffcc082d6, bauval.org/22/...

### Important source files
- src/layouts/ToolLayout.astro — shared layout, nav, ads, GA4, structured data
- src/components/AdPlaceholder.astro — actual production Adsterra snippets
- src/pages/ip/index.astro
- src/pages/speed-test/index.astro
- src/pages/ip-lookup/index.astro
- src/pages/dns-lookup/index.astro
- src/pages/dns-propagation/index.astro
- src/pages/connectivity/index.astro
- src/pages/webrtc/index.astro
- src/pages/http-headers/index.astro
- src/pages/privacy/index.astro
- public/sitemap.xml, public/robots.txt
- .github/workflows/ci.yml

### Branch divergence — do not merge wholesale
At this audit, GitHub compare reports:
- base main: 05696eaecde7f34de616ee655c04514ae1b5ad42
- head feature/network-tools-dashboard
- status: diverged
- feature branch ahead by 110 commits and behind main by 10 commits.

Confirmed material differences:
- Production main AdPlaceholder contains live Adsterra snippets and four ad formats. Feature branch AdPlaceholder is a visual placeholder only and removes those scripts.
- Production main ToolLayout includes GA4 G-TZWGG3FB3R and Baidu verification metadata. Feature branch ToolLayout omits the GA4 loader and Baidu verification metadata.
- Feature branch changes the homepage, IP page, and speed-test page; it also adds or revises tool pages, sitemap, favicon, and CI workflow.
- Therefore a wholesale merge could remove production ads/analytics and change public page behavior. Reconcile file-by-file and preserve intentional security/UX improvements only after reviewing the exact diff.

### CI/deployment preservation
- CI validates and builds both main and feature/network-tools-dashboard.
- Deploy job runs on push events and uses the branch name as the Cloudflare Pages deployment branch. Verify Cloudflare Pages production-branch settings before assuming a feature push affects only preview.
- Cloudflare Pages project: ip-network-tools-pages.
- Production branch is configured as main in the workflow's project creation payload.

## 3. Cross-site isolation rules

- FreeToolBox Monetag/AdSense settings must never be copied into IP Network Tools.
- IP Network Tools Adsterra tags must never be injected into FreeToolBox.
- GA4 property/stream identifiers remain site-specific.
- Search Console and Bing ownership records remain site-specific.
- Each site keeps its own canonical origin, sitemap, robots directives, privacy disclosures, and deployment target.
- The future Admin stores provider credential references and per-site scope, not raw credentials in public repositories or browser bundles.

## 4. Required verification before any future production migration

For each site:
1. Re-read current main SHA; do not rely on this historical audit SHA.
2. Capture the live sitemap, robots, canonical, and route status.
3. Run existing unit, build, and E2E checks.
4. Verify live analytics consent and events.
5. Verify ad behavior by placement and device class; do not assume source code alone proves runtime state.
6. For FreeToolBox, inspect KV key freetoolbox:ads-config read-only and compare it to expected approved settings.
7. For IP Network Tools, compare main and feature branch files individually and verify Cloudflare branch-to-deployment mapping.
8. Produce a change-specific rollback plan and obtain approval before production operations.
