# Production Smoke-Test Checklist

## Purpose and status

This checklist is for validating the deployed FreeToolBox site in real browsers and devices. Automated CI, emulated devices, and a successful Cloudflare deployment do **not** count as completion of these live checks.

- Production URL: https://tryfreetoolbox.com
- Cloudflare Pages fallback hostname: https://freetoolbox-1lw.pages.dev
- Custom domains `tryfreetoolbox.com` and `www.tryfreetoolbox.com` were reported Active in Cloudflare by the site owner on 2026-11-26.
- Cloudflare Pages `_redirects` cannot match the request hostname. The `www` to apex redirect must be configured as a Cloudflare Bulk Redirect (not in the Pages `_redirects` file); live HTTPS, redirect, and content smoke checks remain **not yet run**.
- Latest verified production code commit: `d24cfbc3486a5e0596b8b7ea75ffcd5f872a0847`
- Corresponding successful GitHub Actions run: [45816043966](https://github.com/xinghunbuxiu/freetoolbox/actions/runs/45816043966) (validation, Playwright E2E, and Cloudflare Pages deployment all succeeded)
- Execution status: **Not yet run as a live production smoke test**
- For each new release, use the successful deployment run's `head_sha` as the release commit; do not treat this document's baseline SHA as permanently current.
- Record date, device, OS, browser version, result, and evidence for every run.

## Before testing

- [ ] Open the GitHub Actions deployment run for the intended release and confirm its conclusion is successful.
- [ ] Confirm the run's `head_sha` is the commit intended for production.
- [ ] Open the production site over HTTPS on a clean browser session.
- [ ] Confirm no unexpected console errors or failed first-party asset requests.
- [ ] Confirm privacy and contact pages show the current support address.
- [ ] Confirm no advertising or analytics scripts are loaded while those features remain disabled.
- [ ] Confirm the deployed release matches commit `d24cfbc3486a5e0596b8b7ea75ffcd5f872a0847` before recording results; update this line after each later release.
- [ ] Configure a Cloudflare Bulk Redirect from `www.tryfreetoolbox.com/*` to `https://tryfreetoolbox.com/$1` with status 301, preserve query string, subpath matching, and path suffix; verify the redirect chain.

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
