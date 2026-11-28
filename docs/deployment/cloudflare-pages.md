# Deploy FreeToolBox to Cloudflare Pages

FreeToolBox uses Astro static output plus Cloudflare Pages Functions for the online ad-management API. It does not require a separate server or database. GitHub remains the source of truth and Cloudflare Pages Direct Upload is performed by GitHub Actions.

## One-time GitHub configuration

In the private repository, open **Settings → Secrets and variables → Actions → Repository secrets** and configure:

| Secret | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Scoped API token with **Account → Cloudflare Pages → Edit** permission |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID |

Create an API Token, not a Global API Key. Never paste secrets into chat or commit them to the repository.

## One-time Cloudflare Pages configuration for ad management

In **Workers & Pages → freetoolbox → Settings → Bindings** configure:

- KV namespace binding: variable name `ADS_CONFIG`, namespace `FREETOOLBOX_ADS`.
- Production secret `ADMIN_PASSWORD`: the password used to sign in at `/admin/`.
- Production secret `SESSION_SECRET`: a separate long, random secret used to sign session cookies.

Do not reuse the admin password as the session secret. Keep both values private. Apply the bindings/secrets to the Production environment. The admin API will not accept logins until these are configured.

## Automatic deployment

Every push to `main` runs checks, unit tests, build, and Playwright E2E tests. The deploy job then checks out the source repository (including the root-level `functions/` directory), downloads the validated `dist/` artifact, verifies the Cloudflare API token, and runs Wrangler Pages Direct Upload.

The source checkout in the deploy job is essential: Pages Functions must be present in the project root alongside the `dist/` build directory when Wrangler deploys. Pull requests validate but do not deploy. A failed validation blocks deployment.

## Ad management

After a successful deployment and Cloudflare binding setup, open:

- `https://tryfreetoolbox.com/admin/`

Sign in with `ADMIN_PASSWORD`. The page reads and updates ad-format switches stored in the `ADS_CONFIG` KV namespace. The public site reads the published config through `/api/ads-config`. If configuration is unavailable, the public endpoint falls back to safe defaults (all interruptive formats off; primary Direct Link on).

## Security notes

- Use a strong, unique admin password and a separate high-entropy session secret.
- Do not share either secret in chat, screenshots, issue comments, or logs.
- Keep the admin session cookie HttpOnly, Secure, and SameSite Strict.
- Ad-format changes are persisted in KV and should not require a code deployment.
- Do not enable intrusive formats until their user experience and privacy disclosures have been reviewed.

## Rollback

Cloudflare Pages retains deployment history. If a release causes a production issue, roll back to the last known-good deployment in Pages, then fix the source on GitHub and let CI validate the correction.
