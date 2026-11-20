# Design: FreeToolBox MVP

## Architecture

A static Astro site serves pages and assets. Interactive tools use small TypeScript modules in the browser. There is no application backend or database in the MVP.

```text
Visitor
  -> Cloudflare Pages (Astro static site)
      -> Tool page
          -> File validation
          -> Browser decode (ImageBitmap / image element)
          -> Canvas processing
          -> Blob / download
      -> SEO pages and static assets
      -> AdSlot (disabled by default)
      -> Analytics adapter (optional)
```

## Image pipeline

1. Accept a user-selected file or drag-and-drop file.
2. Validate MIME type, extension as a secondary hint, byte size, and decoded dimensions.
3. Decode locally using createImageBitmap where supported.
4. Process with Canvas APIs.
5. Export a Blob in a supported output format.
6. Provide preview and download.
7. Release ImageBitmap resources and revoke temporary Object URLs.

The initial maximum input size target is 20 MB. The implementation must also guard against excessive pixel dimensions because compressed file size alone does not bound decoded memory use.

## Tool boundaries

Shared utilities handle validation, loading, export, and errors. Each tool owns its specific transformations and UI state. Keep tool logic independent of ad and analytics code.

## Advertising

AdSlot is the only ad rendering boundary. It reads a public build-time enable flag and renders nothing by default. Ads must not overlap primary controls or block the upload-to-download path.

## Deployment

GitHub is the source of truth. GitHub Actions runs dependency installation, Astro checks, and production build. Cloudflare Pages serves the generated dist directory.
