# FreeToolBox Astro + EmDash prototype

This directory is an isolated prototype. It does not replace the existing application.

## Requirements

- Node.js 22.23.4+
- npm

## Start locally

```bash
cd rebuild
npm install
npm run dev
```

Open the EmDash dashboard at [http://localhost:4321/_emdash/admin](http://localhost:4321/_emdash/admin). On first run, complete the setup wizard and register an administrator passkey. The wizard applies the seed's content model to the new database. Include the sample content if you want the Image Tools category and Image Compressor example preloaded.

Do not add production Cloudflare credentials or production data to this local prototype.

## Validate the seed

```bash
npm run seed:validate
```

The seed defines `tool_categories`, `tools`, their one-category-per-tool relation, and one Image Compressor sample record. Seed files initialize a new database; they are not automatically reapplied as migrations on every deploy. Manage changes to an existing content model through EmDash's Content Types UI, then update and validate the repository's schema baseline deliberately.

## Operating the CMS

### Add or edit a category

1. Open **Tool Categories** in the EmDash dashboard.
2. Create a category and set its name, description, sort order, SEO title and SEO description.
3. Use a lowercase URL-safe slug, for example `pdf` or `developer`.
4. Save and publish it.

The category appears on the homepage and in the header navigation after publication. Its public URL is `/<category-slug>/`. Avoid reserved paths such as `tools`, `admin`, `api`, `sitemap.xml` and `robots.txt`.

### Add a tool

A tool has two parts: its executable implementation is code in Git; its title, description, category, ordering and SEO metadata are content in EmDash. **Creating a CMS record alone does not create a new executable tool.**

1. Implement the tool under `src/tools/<tool-id>/`. Keep browser-only file processing in the browser where practical; do not upload user files unless the tool explicitly requires it.
2. Export the Astro component for the tool.
3. Register it in `src/registry/tools.ts`. The registry key is the permanent `tool_id`; its `category` must match the category slug.
4. Commit and deploy the code change. The implementation must exist in the deployed build before the CMS record can render it.
5. In EmDash, open **Tools** and create a record:
   - **Slug**: the URL segment, e.g. `merge-pdf`.
   - **Implementation ID**: the exact registry key, e.g. `pdf-merge`.
   - **Name** and **Description**: user-facing copy.
   - **Category**: select exactly one category using the relation picker.
   - **Featured**: enable it if it belongs in Popular tools.
   - **Sort order**: smaller numbers appear first.
   - **SEO title** and **SEO description**: concise page metadata.
6. Save, then publish.

The public URL becomes `/<category-slug>/<tool-slug>/`. Once the code is deployed, later content edits and publication changes are read at request time; they do not require a new build. A record with an unknown `tool_id`, an unpublished status, or a category mismatch is intentionally not rendered.

### Change ordering or unpublish

Edit the relevant `sort_order` or publication state in EmDash and publish the change. Category and tool lists are queried at request time. The homepage's Popular tools section includes published tools marked Featured.

## Routes

- `/` — homepage, category links, featured tools and client-side search
- `/image/` — category page
- `/image/compressor/` — canonical tool page
- `/tools/compressor` — EmDash Live View/preview alias; redirects to the canonical category route
- `/_emdash/admin` — EmDash dashboard

## Architecture guardrails

- Public routes use Astro SSR and EmDash's public content query APIs.
- CMS content controls names, descriptions, SEO fields, sort order and publication state.
- Executable implementations are imported from `src/registry/tools.ts`; CMS records cannot provide executable code or remote script URLs.
- A tool is served only when it is published, its category relation matches the URL, and its `tool_id` exists in the registry.
- The category relation is not duplicated as a text slug field.
- Cloudflare resources in `cloudflare.config.ts` are prototype resource names only. Do not deploy until local validation passes and resource names/account configuration have been reviewed.

## Local smoke test

After the first-run setup is complete and the sample Image Tools and Image Compressor content has been published, keep the dev server running in one terminal and run this in another:

```bash
npm run smoke
```

The smoke test checks the homepage, sample category, sample tool, sitemap, robots.txt, unknown category/tool 404s, wrong-category 404, and the EmDash preview alias redirect. It uses Node's built-in `fetch` and has no extra dependencies.

To test a different local or preview origin:

```bash
SMOKE_BASE_URL=https://your-preview.example.workers.dev npm run smoke
```

The sample-route checks require the seeded sample content. A failed check prints the expected and actual HTTP result; the command exits non-zero if any check fails.

## Manual acceptance checklist

- [ ] First-run setup opens at `/_emdash/admin` and creates the administrator passkey.
- [ ] The dashboard contains the `tool_categories` and `tools` collections.
- [ ] The sample Image Tools category and Image Compressor record appear when sample content is selected.
- [ ] A newly published category appears on the homepage and in navigation.
- [ ] A newly published tool with a registered implementation appears under its selected category.
- [ ] Changing a published name, description or sort order is reflected after reloading the public page, without rebuilding.
- [ ] Unpublishing a tool removes it from public lists and the sitemap.
- [ ] A tool record with an unknown implementation ID returns 404 instead of executing CMS-provided code.
- [ ] A tool opened under the wrong category returns 404.
- [ ] `/sitemap.xml` contains only published categories and implemented tools.
- [ ] `/robots.txt` points to the current origin's sitemap.

## Current implementation sample

The Image Compressor prototype supports JPG, PNG and WebP input; WebP, JPEG and PNG output; quality control; preview and download. Processing runs locally in the browser, with a 20 MB file limit and image signature/dimension checks. This implementation still requires a real local run and browser testing before it can be considered production-ready.
