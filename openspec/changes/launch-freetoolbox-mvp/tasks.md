# Tasks: FreeToolBox MVP

## P0 — Foundation

- [x] Create repository and initialize Astro + TypeScript.
- [x] Record product scope and architecture in OpenSpec.
- [x] Verify a clean production build and CI result on the latest main commit.

## P1 — Website shell

- [x] Add shared layout, global styles, site configuration, and navigation.
- [x] Build the responsive homepage with a clear visual hierarchy and tool directory.
- [x] Add About, Privacy Policy, Terms, and Contact pages.
- [x] Add shared responsive ad-slot placeholders without loading advertising scripts.
- [x] Add a shared accessible upload/dropzone component used by all six image tools.
- [x] Align the public privacy and contact pages with the current no-analytics, no-advertising, browser-local processing configuration.
- [ ] Complete jurisdiction-specific legal review of the Privacy Policy and Terms before commercial launch.
- [x] Publish a working public support/privacy contact channel before commercial launch.

## P2 — Core tools

- [x] Define shared file validation, image decoding, and Canvas export utilities.
- [x] Image Compressor: local processing, automatic smallest-output selection, explicit WebP/JPEG/PNG export, quality control, preview, size comparison, and download.
- [x] Image Resizer: dimensions, aspect-ratio lock, output format, preview, and download.
- [x] Image Converter: JPEG, PNG, and WebP conversion with transparency handling.
- [x] Add unit tests for compressor, resizer, converter, cropper, Base64 validation, and Color Picker pixel sampling boundaries.

## P3 — Additional tools

- [x] Image Cropper: visual free/square/circle crop frames, drag-to-reposition, zoom, keyboard arrow repositioning with 1px Shift+arrow fine adjustment, local processing, preview, and download.
- [x] Image to Base64: encode locally, copy result, and download as a text file.
- [x] Color Picker: sample pixels and copy both HEX and RGB values from a locally loaded image; reset sampled values when a new image is selected.

## P4 — Quality and discovery

- [x] Write OpenSpec behavior and acceptance criteria for all six tools.
- [x] Add unit tests for file type, size, empty-file, and binary-signature validation.
- [x] Add unit tests for image byte formatting, Canvas export success/failure, and object URL replacement/revocation.
- [x] Add unit tests for image decode safety: signature mismatch, pre-decode pixel limits, post-decode pixel limits, and unsupported browser APIs.
- [x] Verify oversized PNG headers are rejected before browser bitmap decoding in Chromium E2E.
- [x] Cover JPEG SOF and WebP VP8X, VP8, and VP8L dimension-header parsing with unit tests.
- [x] Add and pass Playwright browser-level tests for compressor, resizer, converter, cropper, Base64, and color picker workflows.
- [x] Verify actual output pixels, alpha handling, exact resized dimensions, square/circular crop output and transparent circular corners, drag/zoom and keyboard crop interaction, Base64 byte-for-byte fidelity, and scaled-preview color sampling in Chromium E2E.
- [x] Add canonical URLs, Open Graph and Twitter metadata, WebSite structured data, favicon metadata, static sitemap, and robots.txt.
- [x] Verify unique page titles, canonical URLs, metadata, and structured data across all public routes.
- [x] Add a custom 404 page with clear recovery links and automated SEO/robots/sitemap checks.
- [x] Verify keyboard access for Color Picker, narrow 320px layout for all six tools, upload error handling, and drag-and-drop upload in Chromium E2E tests.
- [x] Add a site-wide keyboard skip link to the main content and verify it across all public routes.
- [x] Verify all six tool panels and homepage ad placements at additional mobile, tablet, and desktop viewport widths in Chromium E2E.
- [x] Verify stale image-processing failures cannot overwrite newer results, and Canvas export failures produce a visible error without exposing a stale download.
- [x] Add dedicated Playwright WebKit compatibility coverage for image decode, Canvas export, image download, Base64 byte fidelity, and color sampling.
- [x] Add dedicated mobile Chromium (Pixel 7 emulation) and mobile WebKit (iPhone 13 emulation) tests for file injection, local processing, preview, narrow-screen overflow, and clipboard-denied fallback.
- [x] Verify generated Blob download events and filenames in mobile Chromium and mobile WebKit emulation.
- [ ] Verify file selection, image processing, clipboard behavior, and Blob downloads on physical iPhone Safari and Android Chrome devices; device emulation is not a substitute for real-device validation.
- [ ] Run a live production smoke test for all six tools and verify reserved ad slots on mobile and desktop.

- [ ] Prepare Monetag publisher account and submit the production site for review only after the live production smoke test and legal review are complete.
- [ ] Verify the site using the provider-issued root file or meta tag; do not commit provider credentials or zone IDs.
- [ ] Review available ad formats and test only non-interruptive placements first; keep OnClick/Popunder, forced push prompts, and SmartLink redirects disabled.
- [ ] Update Privacy Policy and ad disclosure with the actual provider behavior and data collection before loading any ad script.

## P5 — Release

- [x] Configure Cloudflare Pages Direct Upload deployment through GitHub Actions.
- [x] Complete first production deployment and verify the assigned Pages hostname.
- [x] Attach `tryfreetoolbox.com` and `www.tryfreetoolbox.com` as Cloudflare Pages custom domains (owner-confirmed Active, 2026-11-26).
- [x] Set `tryfreetoolbox.com` as the canonical Astro/SEO origin.
- [x] Configure the Cloudflare Single Redirect `www-to-apex-301` for `https://www.tryfreetoolbox.com/*` → `https://tryfreetoolbox.com/${1}`, 301, with query-string preservation.
- [x] Run live production checks for apex HTTPS, www-to-apex redirect destination and path/query preservation, canonical metadata, robots.txt, and sitemap on the custom domain (2026-11-26).
- [x] Align canonical URLs, robots.txt, and sitemap with the assigned production hostname.

- [ ] Configure analytics only after selecting the property/provider.
- [ ] Apply for and configure Monetag only after the site is complete and reviewed.
- [x] Keep ads disabled until explicit production configuration.

## P6 — Operations

- [ ] Add lightweight traffic and error reporting.
- [x] Document deployment, production hostname, smoke checks, and rollback.
- [x] Document ad inventory, activation gates, and safe placement principles.
- [x] Add tool-specific English usage guides, use cases, FAQs, and related-tool internal links.
- [x] Add E2E coverage for all six tool-page return links, FAQ sections, related-tool links, and navigation back to the homepage tool directory.
- [x] Document maintenance and content-quality process.
