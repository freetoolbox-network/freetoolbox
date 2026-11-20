# FreeToolBox Project Context

## Product

FreeToolBox provides practical, free online image tools for a global English-speaking audience.

## Product principles

- Privacy-first: image files are processed in the browser and are not sent to an application backend.
- Static-first: the MVP has no user accounts, database, image storage service, or VPS.
- User value first: tools must be genuinely usable before monetization is enabled.
- Ads are supplemental: advertising must not obstruct upload, processing, preview, or download.
- Search quality: publish only useful pages with distinct functionality and clear instructions.
- Accessibility and responsive behavior are required for every tool.

## Technical constraints

- Astro + TypeScript; static output.
- Browser APIs: File, Blob, Canvas, createImageBitmap and Object URL.
- Cloudflare Pages hosting.
- GitHub Actions for validation and deployment.
- No external upload for image processing in the MVP.
- Validate actual file content/type where possible; do not trust filename extensions alone.
- Enforce a configurable input size limit (initial target: 20 MB) and guard against extreme dimensions.
- Revoke object URLs and release image resources when no longer needed.
- Animated GIF and SVG input are out of the first release scope unless explicitly supported and tested.

## Monetization

- A single AdSlot abstraction owns ad placement.
- Ads are disabled by default and enabled only after provider approval and configuration.
- Never encourage invalid traffic, artificial impressions, or ad clicks.
- Ads must not block core tool interactions.

## Initial release

Six tools: compressor, resizer, converter, cropper, image-to-Base64, and color picker. English only.
