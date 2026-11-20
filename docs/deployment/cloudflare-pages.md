# Deploy FreeToolBox to Cloudflare Pages

FreeToolBox is a static Astro site. It does not require a server, database, image storage, or runtime environment variables.

The production deployment uses **Cloudflare Pages Direct Upload** from GitHub Actions. GitHub remains the source of truth; Cloudflare does not need GitHub repository access. The repository stays private.

## One-time GitHub configuration

In the private repository, open **Settings → Secrets and variables → Actions → Repository secrets** and add:

| Secret | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | A scoped API token with **Account → Cloudflare Pages → Edit** permission |
| `CLOUDFLARE_ACCOUNT_ID` | The Cloudflare account ID |

Do not use the Global API Key, add DNS permissions, commit the token, or print it in workflow logs. If a token is exposed, revoke it and create a replacement.

## Automatic deployment

Every push to `main` runs the full validation pipeline:

1. Install dependencies and Playwright Chromium.
2. Run Astro type/content checks, unit tests, production build, and Playwright E2E tests.
3. Upload the validated `dist/` build as a short-lived workflow artifact.
4. Only after validation succeeds, the deploy job checks the Cloudflare Pages project. If it does not exist, the workflow creates the `freetoolbox` project with `main` as its production branch.
5. Wrangler uploads the already-validated static build to Cloudflare Pages.

Pull requests run validation but never deploy. A failed validation blocks deployment. The deployment job fails early with a clear error if either repository secret is missing or invalid.

The production URL is expected to be:

- `https://freetoolbox.pages.dev`

## Before public launch

1. Review the Privacy Policy, Terms, and Contact details before promoting the site publicly. Terms still need jurisdiction-specific legal review.
2. Open the production URL and check the homepage and all six tool routes.
3. Test file selection, processing, preview, copy, and download in desktop and mobile browsers.
4. Verify `/robots.txt` and `/sitemap.xml` load successfully.
5. Confirm images are processed locally and are not uploaded.
6. Keep advertising disabled. Monetag is intentionally not configured in this release; add it only after the site content, policies, and user experience have been reviewed and the advertising account has approved the site.

## Custom domain

Configure a custom domain only after DNS and ownership are ready. If the production hostname changes, update the canonical URL, Open Graph URL, sitemap, and robots sitemap URL together.

## Rollback

Cloudflare Pages keeps previous deployments. If a deployment causes a production issue, use the Pages deployment history to roll back to the last known-good deployment, then fix the source on GitHub and let CI validate the correction.
