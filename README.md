# FreeToolBox

Free online image tools for everyone.

FreeToolBox is an English-first collection of browser-based image utilities. Image processing is performed locally in the user's browser; files are not uploaded to an application server.

## Network directory

- Public network directory: `/network/`.
- The directory reads the production-only public listing from the Site Operations Worker.
- The API returns only site name, short description, and public URL; private repository details and advertising configuration remain in the authenticated admin console.

## MVP scope

- Image Compressor
- Image Resizer
- Image Converter
- Image Cropper
- Image to Base64
- Color Picker

## Technology

- Astro + TypeScript
- Browser File, Canvas, Blob and ImageBitmap APIs
- Cloudflare Pages deployment
- GitHub Actions CI

## Local development

```bash
npm install
npm run dev
```

## Project principles

1. Privacy-first: process images locally by default.
2. Static-first: no application server or database for the MVP.
3. Useful before monetized: ads must never block a tool workflow.
4. Quality over page count: no thin or automatically generated SEO pages.
5. Validate files and image dimensions before expensive processing.

See [openspec/project.md](openspec/project.md) and [the MVP change](openspec/changes/launch-freetoolbox-mvp/).
