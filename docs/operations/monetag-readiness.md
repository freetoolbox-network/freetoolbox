# Monetag Readiness and Activation Gate

**Status:** Preparation only. No Monetag account, site verification, ad zone, or ad script has been configured.
**Site:** https://tryfreetoolbox.com
**Pages fallback hostname:** https://freetoolbox-1lw.pages.dev
**Custom domains:** `tryfreetoolbox.com` and `www.tryfreetoolbox.com` reported Active by the site owner on 2026-11-26. Live HTTPS/redirect smoke test is still pending.
**Last reviewed:** 2026-11-27

## Product fit

FreeToolBox is an English-first browser-based image utility site. Monetag's public site currently lists "Online Tools & Utilities" among the site categories it monetizes. This is a positive category fit, not a guarantee of approval. Monetag's publisher content rules still apply and the final decision belongs to the provider.

References:
- https://monetag.com/
- https://help.monetag.com/en/articles/6726292-website-content-main-rules-for-publishers

## Current readiness

| Area | Current state | Gate |
|---|---|---|
| Product | Six working browser-local image tools | Complete |
| Public pages | About, Contact, Privacy Policy, Terms | Present; legal review still required |
| Support channel | woainixinghunbuxiu@gmail.com | Published |
| Deployment | Cloudflare Pages Direct Upload through GitHub Actions | Operational |
| Live production smoke test | Not yet recorded | Required |
| Physical iPhone / Android checks | Not yet recorded | Required |
| Monetag publisher account | Not configured in this project | User-controlled |
| Website verification | Not started | Wait for provider-issued verification material |
| Ad zones / scripts | Disabled; placeholders only | Must remain disabled until gates pass |

## Recommended first rollout

1. Apply for the site only after the live smoke test and jurisdiction-specific legal review are complete.
2. Add the exact production hostname in the publisher dashboard. Do not assume that the Pages hostname will be accepted until the provider confirms it.
3. Prefer the provider's root-file verification method if it supplies a static verification file. Add only the exact provider-issued file to the site root, preserve it through deployment, and confirm the provider's verification check. The provider also documents a header meta-tag alternative.
4. Create one ad zone at a time. Start with a restrained, dismissible, non-interruptive format that can be measured without disrupting tool usage. Check the actual formats offered in the account; do not assume a conventional leaderboard is available.
5. Keep the existing reserved ad slots as placeholders until a format is deliberately selected. Do not load MultiTag or a site-wide script as a shortcut before reviewing every format it may activate.
6. Test on desktop and physical mobile devices, including file selection, processing, preview, copy, and download while ads are present.
7. Review the first several days of fill, revenue, user complaints, layout shifts, browser errors, and tool completion. Remove any placement that interrupts core tasks.

## Format policy for this product

- **First test candidate:** a fixed, clearly labeled display placement only if the publisher dashboard offers a suitable banner format and it fits the reserved inventory without covering controls.
- **Possible second test:** In-Page Push or Vignette only after reviewing its actual rendering, dismissal behavior, targeting, and data collection; test on a small percentage of traffic if controls permit.
- **Do not use in the initial rollout:** OnClick / Popunder, forced notification permission prompts, automatic redirects, SmartLink redirects, or ads that open tabs when users click tool controls.
- Do not place ads next to upload, process, copy, preview, or download controls. Never style an ad to resemble a tool action or navigation item.
- Never encourage users to click ads, manufacture impressions, buy bot traffic, or incentivize ad clicks.

These are product safety choices, not claims that every excluded format is prohibited by Monetag.

## Privacy and disclosure gate

Before any provider script is deployed:

- Identify the exact scripts, cookies, local storage, device signals, and third-party requests used by the selected format from provider documentation and browser Network inspection.
- Determine whether consent is required for the audiences and jurisdictions actually served; obtain legal review rather than assuming that a privacy-policy paragraph alone is sufficient.
- Update the Privacy Policy with the provider identity, purpose, data categories, third-party processing, retention/controls where documented, and opt-out/consent mechanism where applicable.
- Add a clear advertising disclosure and keep the existing statement that ads are not currently loaded accurate until the activation release.
- Re-test that image bytes remain local and are not sent to a FreeToolBox application endpoint. Advertising network requests must be distinguished from image-processing requests.
- Never publish account credentials, API keys, zone identifiers intended to be secret, or dashboard screenshots containing personal/payment information.

### Browser request audit (2026-11-27)

The site owner disabled Cloudflare Web Analytics / RUM for `tryfreetoolbox.com` in Cloudflare and verified in the production browser after disabling cache and hard-refreshing that neither of these requests appeared:

- `https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c4301a35b7e07294d87301792088814092`
- `https://tryfreetoolbox.com/cdn-cgi/rum?`

This confirms those Cloudflare RUM requests are no longer observed in the tested browser session. Monetag remains unconfigured and no ad scripts are enabled. Repeat the request audit after any Cloudflare analytics setting change or deployment that modifies headers/layout/scripts.

## Provider documentation review (2026-11-27)

The following details were checked against Monetag's public documentation. They are implementation clues, not a substitute for inspecting the actual zone/account configuration:

- Website verification documentation describes either a provider-issued `sw.js` file in the site root or a provider-issued verification meta tag in the document head. Use only the exact material generated in the publisher dashboard.
- Installation instructions vary by format: OnClick, In-Page Push, and Vignette use an ad tag in the head; Push Notifications and MultiTag additionally require a root-level JS file. Do not implement a generic MultiTag installation before selecting and reviewing the actual format.
- Monetag's consumer opt-out page describes an opt-out cookie for OnClick (popup/popunder), Native, and Interstitial ads. This is format-specific and must not be treated as a universal consent-management solution.
- Monetag's public Cookies Policy currently displays a last-updated date of 2022-11-30 and lists specific analytics/advertising examples. Treat it as potentially stale background material, not as a reliable inventory of the cookies or requests that a future FreeToolBox integration will create.
- Before activation, inspect the exact current provider documentation and live browser requests for the selected format, then document only verified behavior in FreeToolBox's own Privacy Policy.

References:
- https://help.monetag.com/en/articles/6726312-how-do-i-get-started-as-a-publisher-add-and-verify-your-website-s
- https://help.monetag.com/en/articles/6726318-how-do-i-get-started-as-a-publisher-paste-the-ad-tag-into-your-website
- https://monetag.com/opt-out/
- https://monetag.com/cookies-policy/

## Verification and deployment notes

Monetag's publisher help currently documents two website verification approaches for non-WordPress sites: upload the provider-issued `sw.js` file to the site root, or insert the provider-issued verification meta tag. Follow the exact instructions shown in the publisher dashboard; do not fabricate a verification file or tag.

Reference:
- https://help.monetag.com/en/articles/6726312-how-do-i-get-started-as-a-publisher-add-and-verify-your-website-s

The ad installation guide says the ad tag is generated after an ad zone is created and recommends placing the tag high in the document head. Some formats also require a root-level JS file. This project must not implement that generic instruction until the selected format, privacy impact, and rollout plan are approved.

Reference:
- https://help.monetag.com/en/articles/6726318-how-do-i-get-started-as-a-publisher-paste-the-ad-tag-into-your-website

## Rollback

- Keep ad activation isolated behind the existing AdSlot configuration.
- A single configuration switch must be able to disable provider scripts without changing image-tool code.
- If ads interfere with navigation, file selection, processing, clipboard, downloads, or privacy expectations, disable the provider integration immediately and redeploy.
- Record the affected deployment SHA, provider format/zone, browser/device, and observed behavior before re-enabling.

## Definition of ready

Monetag activation is allowed only when all are true:

- [ ] Live production smoke test is recorded against the current successful deployment SHA.
- [ ] Physical iPhone Safari and Android Chrome checks are recorded.
- [ ] Jurisdiction-specific Privacy Policy and Terms review is complete.
- [ ] Publisher site approval and verification are confirmed.
- [ ] A specific ad format and placement have been selected and reviewed.
- [ ] Privacy disclosure / consent requirements are implemented for the actual provider behavior.
- [ ] Ad disable switch and rollback procedure are verified.
- [ ] Post-activation desktop and mobile regression checks pass.
