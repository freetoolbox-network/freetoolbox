# Content and Maintenance Process

## Production domain and SEO

- Canonical production origin: `https://tryfreetoolbox.com`.
- `https://www.tryfreetoolbox.com/*` is permanently redirected to the apex domain by `public/_redirects`.
- Keep Astro `site`, `src/config/site.ts`, `robots.txt`, sitemap URLs, and SEO tests aligned with the canonical origin.
- The Cloudflare Pages hostname remains a secondary deployment address; do not use it for canonical URLs.

## Content quality

- Keep the site English-first and focused on image tasks in the current product scope.
- Each tool page must explain supported formats, limits, local-processing behavior, steps, realistic use cases, and relevant FAQs.
- Do not publish near-duplicate landing pages that target the same query without adding distinct utility.
- Verify every internal link, return path, title, description, canonical URL, and structured-data entry when adding or renaming a page.
- Avoid claims such as "100% secure" or absolute privacy guarantees. Describe the actual browser-side processing and hosting behavior accurately.
- Keep Privacy Policy, Terms, Contact, and ad disclosures aligned with the services and scripts actually enabled.

## Change workflow

1. Identify a user problem or measurable quality issue before adding a feature.
2. Update the relevant OpenSpec requirement and acceptance criteria.
3. Implement the smallest coherent change; preserve browser-local processing.
4. Add unit tests for pure logic and E2E tests for user-visible workflows.
5. Run project checks, unit tests, build, and E2E locally when possible; require the same CI checks before release.
6. Review mobile layout, keyboard access, errors, resource cleanup, and SEO metadata.
7. Deploy through the existing GitHub Actions Cloudflare Pages workflow.
8. Verify the deployed commit and execute relevant production smoke checks.
9. Record user-facing changes and update docs/OpenSpec in the same coherent change.

## Operational review

- Review dependency/security advisories and update dependencies deliberately; inspect breaking changes and rerun CI.
- Review broken links, page metadata, browser errors, and tool failure reports periodically.
- Keep a dated record of production smoke checks and real-device coverage.
- Do not add analytics or monitoring scripts without choosing a provider, documenting collected data, reviewing privacy impact, and updating the Privacy Policy before activation.
- Do not enable Monetag until provider approval, placement review, policy updates, and live-device checks are complete.
- Follow `docs/operations/monetag-readiness.md` for the provider verification, ad-format selection, privacy, and rollout gates.

## Incident handling

- Reproduce the issue with the affected browser, input type, and steps.
- Check whether the problem affects input validation, image decoding, Canvas export, stale asynchronous work, clipboard, download, or layout.
- Prefer a focused fix with a regression test.
- Roll back through the documented Cloudflare Pages deployment process if a production regression is severe.
- Record root cause, affected release, fix, and verification result.
