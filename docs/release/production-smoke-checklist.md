# Production Smoke-Test Checklist

## Purpose and status
This checklist is for validating the deployed FreeToolBox site in real browsers and devices. Automated CI, emulated devices, and a successful Cloudflare deployment do **not** count as completion of these live checks.

- Production URL: https://tryfreetoolbox.com
- Cloudflare Pages fallback hostname: https://freetoolbox-1lw.pages.dev
- Custom domains `tryfreetoolbox.com` and `www.tryfreetoolbox.com` were reported Active in Cloudflare by the site owner on 2026-11-26.
- Cloudflare Pages `_redirects` cannot match the request hostname. The `www` to apex redirect is configured with a Cloudflare Single Redirect rule (`www-to-apex-301`), not in the Pages `_redirects` file.
- Live external verification on 2026-11-26: apex homepage served over HTTPS; `www` homepage resolved to the apex URL; a nested cropper URL retained both its path and `?from=www` query string; homepage and cropper canonical URLs point to the apex; `robots.txt` and the 11-URL sitemap were served with the apex sitemap URL.
- Latest successful deployment commit: `cac5125e63f32197d3bb43fd753ab55c32c688b1` (documentation-only Monetag readiness update; application code is unchanged from the preceding application release).
- Corresponding successful GitHub Actions run: [45959295703](https://github.com/freetoolbox-network/freetoolbox/actions/runs/45959295703) (type checks, unit tests, build, Playwright E2E, and Cloudflare Pages deployment all succeeded).
- Execution status: **Partial live smoke passed** for the 2026-11-26 HTTPS/redirect/canonical/robots/sitemap checks. Six-tool production workflows, browser console/network inspection, privacy/contact page checks, and physical-device tests remain outstanding. The 2026-11-27 browser Network audit identified the `rum` endpoint and `beacon.min.js` as Cloudflare RUM. The site owner disabled Cloudflare Web Analytics / RUM and confirmed after disabling cache and hard-refreshing that neither request reappeared. Other third-party requests and the six-tool/device checks remain outstanding.
- For each new release, use the successful deployment run's `head_sha` as the release commit; do not treat this document's baseline SHA as permanently current.
- Record date, device, OS, browser version, result, and evidence for every run.

## Before testing

- [x] Open the GitHub Actions deployment run for the intended release and confirm its conclusion is successful (run `45959295703`, head `cac5125`).
- [x] Confirm the run's `head_sha` is the commit intended for production.
- [x] Confirm the production homepage is served over HTTPS (last externally checked 2026-11-26; recheck after this deployment).
- [ ] Confirm no unexpected console errors or failed first-party asset requests.
- [ ] Confirm privacy and contact pages show the current support address.
- [x] Confirm Cloudflare RUM requests are absent after disabling Cloudflare Web Analytics and hard-refreshing with cache disabled (2026-11-27); Monetag remains disabled.
- [ ] Audit all remaining third-party requests and confirm no advertising scripts are loaded.
- [x] Confirm the latest successful deployment workflow completed for commit `cac5125e63f32197d3bb43fd753ab55c32c688b1`; a separate live fetch is still needed to independently verify the currently served release.
- [x] Configure the Cloudflare Single Redirect `www-to-apex-301`: wildcard source `https://www.tryfreetoolbox.com/*`, target `https://tryfreetoolbox.com/${1}`, status 301, and Preserve query string enabled.
- [x] Verify `www` homepage redirects to the apex and a nested cropper URL preserves its path and query string (2026-11-26).

## Verified live checks (2026-11-26)

- [x] `https://tryfreetoolbox.com/` loads over HTTPS and exposes the expected FreeToolBox homepage and six-tool directory.
- [x] `https://www.tryfreetoolbox.com/` resolves to `https://tryfreetoolbox.com/`.
- [x] `https://www.tryfreetoolbox.com/tools/image-cropper/?from=www` resolves to `https://tryfreetoolbox.com/tools/image-cropper/?from=www`; both path and query are retained.
- [x] Homepage and cropper page canonical metadata use the apex hostname.
- [x] `robots.txt` is served and points to `https://tryfreetoolbox.com/sitemap.xml`.
- [x] `sitemap.xml` is served and lists 11 URLs on the apex hostname.

These checks were performed through an external page fetch. They do not establish physical-device compatibility, browser console cleanliness, or successful interactive processing of every tool. The 2026-11-27 deployment requires a fresh live check.

## Browser Network audit (2026-11-27)

- [x] Identified `https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c4301a35b7e07294d87301792088814092` as the Cloudflare Insights beacon script.
- [x] Identified `https://tryfreetoolbox.com/cdn-cgi/rum?` as the Cloudflare RUM collection endpoint.
- [x] Disabled Cloudflare Web Analytics / RUM for the site.
- [x] With browser cache disabled and a hard refresh, confirmed neither request reappeared.
- [ ] Review any remaining third-party requests and repeat this check after future analytics or advertising configuration changes.

## Six-tool functional checks

For every tool, use a valid JPG, PNG, and WebP sample where applicable. Also test an unsupported file, a file over 20 MB, and a malformed image. Confirm the user receives a clear error and can recover by selecting a valid image.

| Tool | Action | Expected result |
|---|---|---|
| Image Compressor | Test Best size, then explicitly export WebP, JPEG, and PNG; vary quality for lossy formats | Best size chooses the smaller valid WebP/JPEG output or retains the original; explicit formats produce matching MIME/extension; PNG is lossless and ignores quality; size comparison correctly reports when an explicit format is larger |
| Image Resizer | Set exact dimensions and toggle aspect-ratio lock | Output dimensions match requested values; invalid or excessive dimensions are rejected |
| Image Converter | Convert among JPG, PNG, and WebP | Download MIME type and extension match; transparent PNG/WebP converted to JPEG has a white background |
| Image Cropper | Select Free, Square, and Circle; drag the image, change zoom, reset, and crop; repeat repositioning with keyboard arrows and Shift+arrow fine adjustment | Image can be repositioned without exposing empty crop-frame areas; zoom and reset work; keyboard controls move the image and fine adjustment moves it by 1px; Free produces a rectangular crop, Square produces equal dimensions, and Circle produces a square PNG with transparent corners |
| Image to Base64 | Encode a sample, copy, and download text | Data URL prefix matches source MIME; decoding the Base64 payload reproduces original bytes |
| Color Picker | Sample known pixels, copy HEX and RGB, then select another image | Values match sampled pixels; both copy actions work; previous values clear on new selection |

## Navigation, recovery, and privacy

- [ ] Open every tool from the homepage and return using the tool's own return link.
- [ ] Verify browser Back and homepage navigation.
- [ ] Verify the site-wide "Skip to main content" link is the first keyboard stop, becomes visible on focus, and moves focus to the main content on every public route.
- [ ] Verify empty state, invalid file, processing error, and repeated file selection.
- [ ] Confirm image processing does not send image bytes to a FreeToolBox application endpoint (inspect browser Network panel).
- [ ] Confirm previews and downloads work after repeated processing without stale results.
- [ ] Check keyboard operation and visible focus for upload, tool controls, copy, and download.

## Real-device matrix

Emulation is useful regression coverage but is not a substitute for physical devices.

| Device | Browser | Required checks | Status |
|---|---|---|---|
| Physical iPhone | Safari | Photo picker, file selection, processing, clipboard fallback, Blob download/save/share | Not tested |
| Physical Android phone | Chrome | File picker, processing, clipboard, Blob download/open | Not tested |
| Desktop | Chrome | All six workflows, downloads, keyboard access | Not tested live |
| Desktop | Safari or Firefox | Core workflows and download behavior | Not tested live |

## Responsive layout and reserved ad inventory

- [ ] At 320–390 px, verify no horizontal overflow and no clipped tool controls.
- [ ] At tablet widths, verify navigation, tool cards, and tool panels remain usable.
- [ ] At desktop widths, verify content width and spacing.
- [ ] Inspect the top leaderboard placeholder and homepage inline placeholder at mobile and desktop widths.
- [ ] Confirm placeholders do not overlap upload, process, copy, preview, or download controls.
- [ ] Keep advertising disabled during this test. Do not insert live ad scripts merely to validate placeholder geometry.

## Sign-off

A test is complete only when the tester records the actual device/browser, date, result, and any issue reference. Failed checks must be fixed and rerun. Do not mark this checklist complete based on CI alone.
