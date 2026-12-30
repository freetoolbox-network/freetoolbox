# FreeToolBox rebuild prototype

## Scope

This branch is an isolated rebuild track. It does not change `main`, production deployment settings, existing routes, or existing ad configuration.

The prototype validates the following path before any production cutover:

1. EmDash Admin creates and edits tool/category records.
2. Astro renders published records on the public site at request time.
3. Tool implementation modules remain versioned in Git and are never uploaded/executed by the CMS.
4. Publishing or editing CMS content changes the next server-rendered response without rebuilding the Worker.

## Baseline

Start from the official EmDash Cloudflare Starter template, not a hand-built approximation:

- `npm create emdash@latest freetoolbox-prototype -- --template cloudflare:starter --yes`
- Current official starter uses Astro server output, `@astrojs/cloudflare`, EmDash, D1 and R2.
- The admin UI requires the Astro React integration. This is an EmDash admin dependency; it does not mean FreeToolBox public pages or tools should be authored in React.
- Do not enable sandboxed plugins or Worker Loader in this first prototype.
- Keep the official Worker entry point and Cron Trigger wiring from the starter.

## Content model

### `tool_categories`

| Field | Type | Rules |
|---|---|---|
| `name` | string | required |
| `slug` | EmDash system field | required, unique; used as the category URL segment |
| `description` | text | optional |
| `icon` | image | optional |
| `sort_order` | integer | default 100 |
| `seo_title` | string | optional |
| `seo_description` | text | optional |

### `tools`

| Field | Type | Rules |
|---|---|---|
| `tool_id` | string | required, unique; stable code identifier |
| `name` | string | required |
| `slug` | EmDash system field | required, unique; used as the tool URL segment |
| `description` | text | required |
| `category` | reference | exactly one `tool_categories` entry |
| `icon` | image | optional |
| `featured` | boolean | default false |
| `sort_order` | integer | default 100 |
| `seo_title` | string | optional |
| `seo_description` | text | optional |

Use an explicit EmDash relation from `tools` (parent) to `tool_categories` (child), with `maxChildrenPerParent: 1`. A category may be referenced by many tools. The relation is represented by a `reference` field on each end; the linked entry is returned under `entry.references`, not `entry.data`. Keep publication status, drafts and revisions in EmDash's built-in content lifecycle; do not create duplicate status fields.

## Code registry

The code registry is the source of truth for executable tool modules:

```ts
export const toolRegistry = {
  "image-compressor": {
    id: "image-compressor",
    category: "image",
    component: ImageCompressor,
  },
} as const;
```

At request time, a published CMS record is renderable only when its `tool_id` exists in this registry. A missing registry entry must fail closed (404 or unpublished), never fall back to arbitrary code or a remote script.

## URL contract

- Home: `/`
- Category: `/:category/` (for example `/image/`)
- Tool: `/:category/:tool/` (for example `/image/compressor/`)
- EmDash preview alias: `/tools/:tool` redirects to the canonical category route because EmDash URL patterns cannot derive a path segment from a relation field.

The category and tool slugs are EmDash system fields and public URL segments. The tool record remains globally unique by `slug`; the route must also verify that its category relation matches the first URL segment. This prevents a tool from being exposed under the wrong category.

## Rendering contract

- Use Astro server output on Cloudflare Workers.
- Use EmDash's documented `getEmDashCollection()` / `getEmDashEntry()` APIs and the official live collection loader.
- Anonymous public queries must return published entries only.
- Generate title, description, canonical URL, Open Graph metadata and sitemap entries from published CMS content.
- Cache only after verifying EmDash cache hints invalidate correctly after publish/edit. Do not introduce a long-lived custom cache in the first prototype.

## Prototype acceptance criteria

- [ ] Fresh local install from the official Cloudflare Starter template succeeds.
- [ ] Admin setup completes against local development storage.
- [ ] Seed applies `tools`, `tool_categories`, their relation and one sample tool.
- [ ] Admin can create/edit a category and tool without code changes.
- [ ] `/`, `/image/`, and `/image/compressor/` render server-side.
- [ ] Draft tool is not visible to anonymous visitors.
- [ ] Editing and publishing a tool changes the next public response without a new build.
- [ ] A CMS tool with an unknown `tool_id` is not executable or publicly exposed.
- [ ] Typecheck and production build pass.
- [ ] Cloudflare deployment is performed only after the local acceptance criteria pass.

## Explicit non-goals for this phase

- No production DNS/domain cutover.
- No old-route compatibility layer or bulk redirects.
- No ad network integration.
- No analytics dashboard.
- No custom React Admin page.
- No plugin sandbox, Worker Loader or arbitrary code upload.
- No full migration of old tool inventory.

## Official references

- EmDash Cloudflare deployment: https://docs.emdashcms.com/deployment/cloudflare/
- EmDash seed file format: https://docs.emdashcms.com/themes/seed-files/
- EmDash querying content: https://docs.emdashcms.com/guides/querying-content/
- Official Cloudflare starter template: https://github.com/emdash-cms/templates/tree/main/starter-cloudflare


## Implemented scaffold

The isolated code scaffold now lives under `rebuild/`. It includes the official Cloudflare Worker integration shape, the two Collections and their relation, sample category/tool records, Astro routes, a code registry, and a working local image-compression module (the first tool implementation). The homepage resolves each category's inverse `tools` relation to generate correct category-prefixed links.

The reference selection is seeded through the parent-side `tools.category` field using a `$ref:category-image` value in the entry's `data`; EmDash resolves that value into a relation edge during seed application. Reference fields are not stored as ordinary scalar columns.

A branch-scoped GitHub Actions workflow was added for seed validation, Astro type checking and production build. It has not yet produced a confirmed run, so the scaffold is not yet considered build-verified.
