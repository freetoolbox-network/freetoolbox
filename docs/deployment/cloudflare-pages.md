# Deploy FreeToolBox to Cloudflare Pages

FreeToolBox is a static Astro site. It does not require a server, database, image storage, or runtime environment variables.

The production deployment uses **Cloudflare Pages Direct Upload** from GitHub Actions. GitHub remains the source of truth; Cloudflare does not need GitHub repository access. The repository stays private.

## One-time GitHub configuration

In the private repository, open **Settings → Secrets and variables → Actions → Repository secrets** and add:

| Secret | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | A scoped API token with **Account → Cloudflare Pages → Edit** permission |
| `CLOUDFLARE_ACCOUNT_ID` | The Cloudflare account ID |

Create an API Token, not a Global API Key. Do not add DNS permissions, commit the token, or print it in workflow logs. If a token is exposed, revoke it and create a replacement.

## Automatic deployment

Every push to `main` runs the full validation pipeline:

1. Install dependencies and Playwright Chromium.
2. Run Astro type/content checks, unit tests, production build, and Playwright E2E tests.
3. Upload the validated `dist/` build as a short-lived workflow artifact.
4. Verify that the Cloudflare API token is active.
5. Check the Cloudflare Pages project. If it does not exist, the workflow creates the `freetoolbox` project with `main` as its production branch.
6. Wrangler uploads the already-validated static build to Cloudflare Pages.
7. Verify the production homepage, robots file, and sitemap after deployment.

Pull requests run validation but never deploy. A failed validation blocks deployment. The deployment job checks credentials before making Cloudflare changes and never prints the token.

Cloudflare assigned the Pages hostname below because the shorter `freetoolbox.pages.dev` hostname is already occupied by a different site. Use this assigned hostname consistently for production URLs until a custom domain is configured:

- `https://freetoolbox-1lw.pages.dev`

## Troubleshooting authorization

If the workflow reports `HTTP 401` or Cloudflare error `10000 Authentication error`:

1. Open Cloudflare → My Profile → API Tokens.
2. Confirm the token is an API Token (not the Global API Key), is active, and has **Account → Cloudflare Pages → Edit** permission for the intended account.
3. Copy the token value again and replace the `CLOUDFLARE_API_TOKEN` repository secret. Never paste it into chat or source files.
4. Confirm `CLOUDFLARE_ACCOUNT_ID` is the Account ID for that same Cloudflare account.
5. Re-run the failed workflow from GitHub Actions, or push a new commit to `main`.

If token verification succeeds but the Pages project lookup returns an authorization error, check that the token's account scope includes the account identified by `CLOUDFLARE_ACCOUNT_ID`.

## Before public launch

1. Review the Privacy Policy, Terms, and Contact details before promoting the site publicly. Terms still need jurisdiction-specific legal review.
2. Open the production URL and check the homepage and all six tool routes.
3. Test file selection, processing, preview, copy, and download in desktop and mobile browsers.
4. Verify `/robots.txt` and `/sitemap.xml` load successfully and reference the assigned production hostname.
5. Confirm images are processed locally and are not uploaded.
6. Keep advertising disabled. Monetag is intentionally not configured in this release; add it only after the site content, policies, and user experience have been reviewed and the advertising account has approved the site.

## Custom domain

Configure a custom domain only after DNS and ownership are ready. If the production hostname changes, update `astro.config.mjs`, `src/config/site.ts`, the sitemap, and the robots sitemap URL together.

## Rollback

Cloudflare Pages keeps previous deployments. If a deployment causes a production issue, use the Pages deployment history to roll back to the last known-good deployment, then fix the source on GitHub and let CI validate the correction.
