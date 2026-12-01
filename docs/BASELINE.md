# FreeToolBox Network — Project Baseline

> Version: 1.0  
> Established: 2026-12-01  
> Status: Binding architecture baseline. Every implementation task must be checked against this document before work and after work.

## 1. Product boundary

FreeToolBox is a network of independent tool sites, not one large website whose tools are organized under URL paths.

- The root domain is the public network directory.
- Each tool/product is an independent sub-site with its own subdomain, deployment, navigation scope, and operational lifecycle.
- The operations console is a private management backend. It is not a public product landing page.
- The network directory discovers and links to registered production sub-sites. It does not host their product interfaces.

## 2. Canonical domain map

| Role | Canonical address | Responsibility |
|---|---|---|
| Network home | `https://tryfreetoolbox.com/` | Public directory of registered production sub-sites only |
| Image tools site | `https://tools.tryfreetoolbox.com/` | Image-tool product landing page and image tools |
| IP tools site | `https://ip.tryfreetoolbox.com/` | Independent IP/network diagnostic product |
| Operations backend | Existing private Worker admin URL | Login-protected management of sub-sites, Cloudflare Pages setup/verification, and per-site ad configuration |

The image-tools hostname above is the intended canonical subdomain. DNS and Cloudflare Pages custom-domain attachment must be verified before treating it as live. Do not silently fall back to a path such as `/tools/`.

## 3. URL and routing invariants

1. `/` on `tryfreetoolbox.com` is the network directory. It must not become an image-tool homepage.
2. Image tools live on `tools.tryfreetoolbox.com`, not `tryfreetoolbox.com/tools/`.
3. IP tools live on `ip.tryfreetoolbox.com`.
4. Product pages and product navigation remain within their own sub-site.
5. Do not introduce path-based sub-site mounting, cross-site compatibility routes, aliases, or fallback redirects.
6. `/network/` is not a supported compatibility route. Do not recreate it or redirect it.
7. `/tools/` on the root domain is not the canonical image-tools entry point. Do not add or retain it as a substitute for the tools subdomain.
8. The network directory links directly to each site's canonical HTTPS production URL, sourced from the central registry.
9. Only registry entries with production status are publicly listed. Planned, preview, paused, and retired sites are excluded.

## 4. Responsibilities

### Network home

- Present the FreeToolBox network identity and a clear directory of available services.
- Load public site data from the existing Worker `/public/sites` endpoint.
- Keep a safe static snapshot only as an availability fallback; it must not fabricate sites or expose private registry fields.
- Link to canonical subdomains.
- Do not duplicate product tools, product workflows, or product-specific advertising scripts.

### Independent sub-sites

- Own their own pages, assets, SEO metadata, product UI, and product behavior.
- Use their own canonical subdomain.
- May share network branding and operational conventions, but are independently deployable.
- Keep their own ad behavior/configuration scoped to that site.

### Operations backend

- Remains a private, authenticated management backend.
- Manages site registry data, public descriptions, canonical production URLs, deployment project details, and per-site ad settings.
- Must not expose management UI or sensitive configuration to anonymous visitors.
- Reuse the existing Worker, KV namespace, Cloudflare credentials, and GitHub integration. Do not create duplicate infrastructure without explicit approval.
- Never store API tokens or passwords in source control.

## 5. Explicit non-goals / prohibited drift

- Do not turn the root domain back into the image-tools product site.
- Do not consolidate independent sub-sites into root-domain path prefixes.
- Do not add compatibility redirects just to preserve a wrong URL shape.
- Do not create extra Workers, KV namespaces, Cloudflare API tokens, Pages projects, GitHub Apps, or databases when existing resources suffice.
- Do not change live ad delivery, DNS, production domains, or deployment settings without checking impact and obtaining approval where the change is externally visible or destructive.
- Do not add ads to the network directory by assumption. Product-site ad settings remain separately controlled.
- Do not claim production deployment or test success without actual evidence.

## 6. Required implementation workflow

Every task must follow this sequence:

1. **Read baseline:** identify the relevant rules in this document before editing.
2. **Define scope:** list the exact files, routes, domains, APIs, and infrastructure affected.
3. **Check current state:** inspect the current branch and implementation; do not assume prior edits deployed.
4. **Implement narrowly:** change only what is needed to meet the baseline.
5. **Baseline diff:** compare the result against Sections 2–5 and explicitly report pass/fail for each affected invariant.
6. **Functional verification:** run relevant automated tests and inspect route/API behavior where possible.
7. **Deployment verification:** distinguish committed, CI-passed, deployed, and production-smoke-tested states. Never conflate them.
8. **Record outcome:** update this document only when an approved architectural decision changes. Record task-specific results in the relevant change log or task report.

A task is not complete if it builds but violates the domain map, routing invariants, product boundaries, or security requirements.

## 7. Mandatory completion checklist

- [ ] Root domain remains the network directory.
- [ ] Each product remains on its own subdomain.
- [ ] No new path-based product mount or compatibility redirect was introduced.
- [ ] Network directory links to canonical HTTPS subdomains from the public registry.
- [ ] Product UI and advertising behavior remain within the owning sub-site.
- [ ] Admin remains private and authenticated.
- [ ] Existing infrastructure is reused; no duplicate resources were created.
- [ ] Tests cover the changed route/domain behavior.
- [ ] CI, deployment, and production verification states are reported separately.
- [ ] Any baseline deviation is corrected before calling the task complete, or explicitly approved by the project owner.

## 8. Current known deviation to resolve

The recent root-site change introduced `src/pages/tools/index.astro` and moved the image-tools landing page to the root-domain `/tools/` path. This is not the canonical architecture.

The corrective implementation must move the image-tools site to the `tools.tryfreetoolbox.com` subdomain and ensure the root directory links to that subdomain. Do not simply redirect `/tools/` as a compatibility measure. Preserve the existing image-tool functionality and its independent-site behavior while correcting the domain boundary.

The domain/DNS/Cloudflare Pages attachment and deployment mapping must be checked before declaring the correction live.
