# Deploy FreeToolBox to Cloudflare Pages

FreeToolBox is a static Astro site. It does not require a server, database, image storage, or runtime environment variables.

## Before deployment

1. Keep the GitHub repository private.
2. Confirm the latest commit has a successful GitHub Actions CI run.
3. Review the Privacy Policy, Terms, and Contact details before making the site public.
4. Keep advertising disabled. Monetag is intentionally not configured in this release.

## Create the Pages project

1. Sign in to the Cloudflare dashboard.
2. Open **Workers & Pages** and choose **Create application → Pages → Connect to Git**.
3. Authorize Cloudflare to access the private `xinghunbuxiu/freetoolbox` repository.
4. Select the `main` production branch.
5. Configure the build:

| Setting | Value |
| --- | --- |
| Framework preset | Astro |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | `/` |
| Node.js version | `22` |

6. Save and deploy. No environment variables are required for the current static site.

## After the first deployment

- Open the generated `*.pages.dev` URL and check the homepage and all six tool routes.
- Test file selection, processing, preview, copy, and download in desktop and mobile browsers.
- Verify `/robots.txt` and `/sitemap.xml` load successfully.
- Confirm that images are processed locally and are not uploaded.
- Configure a custom domain only after DNS and ownership are ready. If the production hostname changes, update the canonical URL, Open Graph URL, sitemap, and robots sitemap URL together.
- Do not add Monetag until the site content, policies, and user experience have been reviewed and the advertising account has approved the site.

## Rollback

Cloudflare Pages keeps previous deployments. If a deployment causes a production issue, use the Pages deployment history to roll back to the last known-good deployment, then fix the source on GitHub and let CI validate the correction.
