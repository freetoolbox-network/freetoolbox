# FreeToolBox Astro + EmDash prototype

This directory is an isolated prototype. It does not replace the existing application.

## Requirements

- Node.js 22.23.4+
- pnpm 11 (or npm; use one package manager consistently)

## Start locally

```bash
cd rebuild
pnpm install
pnpm dev
```

The first run opens EmDash setup. Use local development storage and create the first administrator. Do not add production Cloudflare credentials or production data to this prototype.

## Validate the seed

```bash
pnpm seed:validate
```

The seed defines `tool_categories`, `tools`, their one-category-per-tool relation, and one Image Compressor sample record. Seed files initialize or explicitly evolve the content model; they are not automatically applied as database migrations on every deploy.

## Routes

- `/` — homepage and categories
- `/image/` — category page
- `/image/compressor/` — canonical tool page
- `/tools/compressor` — EmDash Live View/preview alias; redirects to the canonical category route

## Architecture guardrails

- Public routes use Astro SSR and EmDash's public content query APIs.
- CMS content controls names, descriptions, SEO fields, sort order and publication state.
- Executable implementations are imported from `src/registry/tools.ts`; CMS records cannot provide executable code or remote script URLs.
- A tool is served only when it is published, its category relation matches the URL, and its `tool_id` exists in the registry.
- The category relation is not duplicated as a text slug field.
- Cloudflare resources in `cloudflare.config.ts` are prototype resource names only. Do not deploy until local validation passes and resource names/account configuration have been reviewed.

## Current limitations

The Image Compressor prototype now performs local JPG, PNG and WebP processing in the browser, with format selection, quality control, output preview and download. It uses a 20 MB file limit and checks image signatures and dimensions before decoding.
