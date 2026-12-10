# Multi-site Platform Architecture Baseline

Status: approved baseline
Decision: portal-admin / independent sites / approval-gated production operations
Date: 2026-11-30

## 1. Mission and non-negotiable constraints

Build a reusable operating platform for multiple independently deployable websites. The first-stage business objective is qualified organic traffic and durable search visibility, not maximizing site count or short-term ad impressions.

- FreeToolBox remains a public website and becomes the public portal for the network.
- The operations console is a separate application and deployment. The proposed hostname is `ops.tryfreetoolbox.com`; this is a planning value only and must not be configured without explicit approval.
- Every public site keeps its own repository, production branch, domain, deployment project, analytics property, search-console property, sitemap, canonical URLs, advertising account/zone configuration, and operational data boundary.
- Shared platform services provide inventory, authorization, audit, reporting, provisioning orchestration, and reusable templates. They are not a runtime dependency for public sites.
- AI may inspect, propose, implement on isolated branches, run checks, and prepare deployments. Production publish, DNS changes, credential grants, ad activation/deactivation, billing changes, and destructive operations require explicit human approval.
- Existing production features must be inventoried and protected before any migration. No silent feature removal, fallback compatibility layer, cross-site credential sharing, or production branch rewrite.

## 2. System topology

```
Public visitors
  |-- tryfreetoolbox.com          FreeToolBox public portal and tools
  |-- ip.tryfreetoolbox.com       IP Network Tools (independent site)
  |-- future-domain.example      Future vertical sites (independent sites)

Operations users
  |-- ops.tryfreetoolbox.com     Separate Admin application (planned)
          |
          +-- Control Plane API
          +-- Site Registry and Integration Registry
          +-- Approval and Audit service
          +-- Metrics aggregation
          +-- Provisioning orchestrator
          +-- Template catalog

Each public site ---------------- independent runtime and deployment
          \
           +-- optional outbound integration to authorized platform APIs
```

A public site's availability must not depend on the Admin, Control Plane API, or another public site. Admin outage must never take down public traffic.

## 3. Ownership and trust boundaries

### Platform owner
- Registers sites and owns global policy.
- Grants narrowly scoped access to operators and automation agents.
- Approves production-impacting operations.
- Can view cross-site aggregate metrics, but secret values remain masked and access is audited.

### Site operator
- Can manage only explicitly assigned sites and capabilities.
- Cannot read another site's credentials or change its DNS/deployment unless separately authorized.

### Automation agent
- Receives short-lived, least-privilege capabilities for a specific site and task.
- Can prepare changes and execute non-production checks.
- Cannot approve its own production action.
- Cannot elevate scope by following links or data returned by another site.

### Public site
- Owns its own content, SEO configuration, analytics identifiers, advertising placements, and runtime.
- Does not receive access to other sites' secrets or private metrics.
- Does not call another site's private admin endpoints.

## 4. Control-plane data model (initial logical schema)

Use a relational database for normalized identity, ownership, lifecycle, and audit records. Use JSON only for provider-specific, schema-validated configuration where variability is real. Do not place all operational data in one unindexed JSON document.

### site
- id (UUID, primary key)
- slug (unique)
- name
- site_type (tool, ip, consulting, game, portal, other)
- primary_domain
- repository_full_name
- production_branch
- deployment_provider
- deployment_project_ref
- template_id (nullable)
- template_version (nullable)
- lifecycle_status (planned, initializing, preview, production, paused, retired)
- created_at, updated_at

### site_environment
- id, site_id, environment (development, preview, production)
- deployment_url
- provider_project_ref
- analytics_property_ref (nullable)
- search_console_property_ref (nullable)
- bing_site_ref (nullable)
- last_verified_at
- unique(site_id, environment)

### integration
- id, site_id (nullable only for explicitly global integrations)
- provider (github, cloudflare, google_analytics, search_console, bing, claude, monetag, adsterra, adsense)
- external_account_ref
- credential_ref (secret-manager reference only; never raw secret)
- granted_scopes
- status, last_checked_at
- unique constraints prevent accidental duplicate grants

### ad_network and ad_placement
- network records provider and account scope
- placement records site_id, network_id, zone_id, placement_key, format, enabled, risk_class, environment
- credentials are referenced, never copied into site records
- no provider or zone is enabled by default for a newly registered site

### metric_snapshot
- id, site_id, source, metric_date, dimensions (normalized where practical)
- clicks, impressions, ctr, average_position
- sessions, users, engaged_sessions
- revenue_amount, revenue_currency
- raw_payload_ref (optional, access controlled)
- unique(site_id, source, metric_date, dimension_key)

### provisioning_job
- id, site_id, requested_by, requested_action, status, input_summary
- approval_id, execution_ref, started_at, finished_at
- idempotency_key and retry policy

### approval
- id, action_type, target_site_id, requested_by, proposed_diff_summary
- risk_level, status (pending, approved, rejected, expired, executed)
- approved_by, approved_at, expires_at
- immutable link to execution result

### audit_event
- id, actor_type, actor_id, site_id, action, target_type, target_id
- before_hash, after_hash, result, request_id, created_at
- append-only; sensitive values must never be stored in event payloads

## 5. Credential and integration security

- Prefer OAuth for Google Analytics and Search Console; avoid asking users to paste per-site Google API tokens.
- Use GitHub App or minimum-scope installation access instead of a long-lived personal token where feasible.
- Use Cloudflare API tokens restricted to the required account, zone, and operations.
- Claude API keys and ad-network credentials are stored in a managed secret store; the database stores references only.
- Encrypt secrets at rest and in transit; mask all secret values in UI and logs.
- Separate credentials by provider account and site scope. Shared account credentials require an explicit global integration record and a narrow grant map.
- Rotate/revoke credentials and record the actor and reason.
- Never expose secrets to browser code, public site builds, analytics payloads, or AI prompts unless a narrowly scoped operation explicitly requires it.

## 6. Approval policy

Always require human approval for:
- Production deployment or rollback.
- DNS, domain, TLS, redirect, or Cloudflare zone changes.
- Enabling, disabling, or changing ad networks, tags, zones, formats, or placement behavior.
- Creating, granting, rotating, or revoking credentials and OAuth scopes.
- Billing, spend limits, monetization account changes, or external account linking.
- Deleting a site, repository, data, integration, or production resource.

May run automatically:
- Read-only repository, deployment, SEO, and analytics checks.
- Preview deployments on isolated branches when configured to avoid production side effects.
- Build, lint, tests, link checks, sitemap validation, structured-data validation, and smoke tests.
- Draft content and proposed metadata, with publication gated by the site's content policy.

Approvals are bound to an exact target, proposed diff, environment, and expiry. Any material change invalidates the approval. The requesting agent cannot approve its own request.

## 7. Site provisioning workflow

1. Register site identity, vertical, language, domain intent, owner, and template version.
2. Check domain, repository, and deployment-project uniqueness.
3. Create an isolated repository from a versioned template; do not copy another site's secrets or analytics IDs.
4. Configure CI and preview deployment with no production domain attached.
5. Validate required pages, metadata, canonical URLs, robots.txt, sitemap.xml, structured data, privacy/contact pages, accessibility, and performance budgets.
6. Create or link analytics and search-console properties through authorized OAuth; verify ownership.
7. Configure Bing Webmaster integration when authorized.
8. Register ad networks and placements disabled by default; run policy and UX review.
9. Run preview smoke tests and organic-search readiness checks.
10. Present a production change plan with exact diffs, target domain, DNS changes, integrations, and rollback plan for human approval.
11. After approval, deploy and verify production. Record evidence and audit events.

Provisioning must be idempotent: retries must not create duplicate repositories, properties, DNS records, or placements.

## 8. Organic growth operating principles

- First-stage KPI: non-branded organic clicks, impressions, indexed useful pages, qualified sessions, engagement, and conversions where applicable.
- Every site must provide distinct user value and original content. A shared template is allowed; cloned thin pages with only brand/domain substitutions are not.
- Each site owns its sitemap, canonical URLs, robots directives, structured data, Search Console property, analytics property, and privacy disclosures.
- Cross-link only where editorially useful and contextually relevant. Do not manufacture a sitewide link network.
- Admin pages and APIs must be authenticated, excluded from indexing, and must not appear in public sitemaps.
- Ad placements must not obstruct core tasks, trigger deceptive navigation, or create forced interactions. New sites start with ads disabled pending review.

## 9. Existing production inventory and preservation rules

### FreeToolBox
- Repository: xinghunbuxiu/freetoolbox
- Production branch: main
- Baseline commit at approval: ecd4ec18349c232f11fbe4a7be87fd3dcac8396f
- Existing tool pages, image-processing flows, SEO metadata, sitemap/robots, GA4 consent, AdSense, Monetag Admin/KV/middleware behavior, and verification files are protected.
- Known risk requiring a separate audit: ad middleware may fall back to enabled defaults when no explicit KV configuration exists. Do not change ad state as part of this architecture baseline.

### IP Network Tools
- Repository: xinghunbuxiu/ip-network-tools
- Production branch: main
- Baseline commit at approval: 05696eaecde7f34de616ee655c04514ae1b5ad42
- Existing IP, speed-test, DNS, connectivity, WebRTC, HTTP-header tools, responsive ad positions, Adsterra integration, GA4, privacy, SEO, and verification files are protected.
- The feature/network-tools-dashboard branch is not a drop-in replacement for main. Audit and reconcile file-by-file; do not merge wholesale.

These commit references are audit snapshots, not permission to reset or overwrite branches. Before every implementation task, fetch the current target branch head and compare it with the recorded snapshot.

## 10. Phased execution roadmap

### Phase 0 — Baseline and safety (current)
- Freeze production architecture changes.
- Record current branch heads, workflows, integrations, routes, ads, analytics, SEO, and deployment targets.
- Create an explicit feature-preservation checklist for both sites.
- Identify production risks without changing runtime behavior.

Exit criteria: reproducible inventory, no unreviewed production changes, rollback evidence.

### Phase 1 — Admin foundation (next)
- Create a separate Admin repository and deployment project after confirming repository-creation permissions and deployment ownership.
- Implement authentication, site registry, role/scope model, append-only audit, approval workflow, and read-only health checks.
- Register FreeToolBox and IP Network Tools as independent sites.
- Keep integrations read-only initially; no secrets need to be imported to create the inventory.

Exit criteria: Admin can list both sites, show verified repository/deployment metadata, enforce per-site access, and produce audit records without affecting public sites.

### Phase 2 — Read-only metrics
- Connect GA4 and Search Console through OAuth with explicit user authorization.
- Aggregate daily metrics with source/property identifiers and freshness timestamps.
- Add index coverage and sitemap health checks.
- Do not infer revenue or clicks when providers have not supplied data.

Exit criteria: source-backed cross-site dashboard with per-site drill-down and clear missing-data states.

### Phase 3 — Safe provisioning
- Build and version a reusable site template.
- Provision preview-only independent sites.
- Add idempotency, secret references, and policy checks.
- Add approval-bound production deployment plans.

Exit criteria: a new preview site can be created repeatably without changing existing production sites.

### Phase 4 — Controlled operations
- Add scoped ad configuration, deployment, DNS, and credential workflows.
- Require approvals for all production-impacting actions.
- Add rollback and evidence capture for every execution.

Exit criteria: end-to-end audited operation with human approval and tested rollback.

### Phase 5 — Vertical expansion
- Validate the template with one consulting site and one game site.
- Evaluate organic traffic quality before scaling site count.
- Keep each site's content, data, and monetization strategy distinct.

## 11. Explicit non-goals

- No migration to a monorepo.
- No shared runtime for public websites.
- No cross-site direct admin access.
- No automatic production deployment, DNS change, ad activation, or credential grant.
- No blanket merge of IP feature branch into production.
- No changes to production ads or analytics during baseline documentation.
- No mass generation of thin SEO pages or artificial cross-linking.

## 12. Change-control checklist

Before every change:
1. Read the current target branch head and relevant files.
2. Identify protected user-visible features and integrations.
3. Make changes only on a dedicated branch.
4. Run available tests and inspect the diff.
5. Confirm preview deployment has no production side effects.
6. Present exact production impact, rollback plan, and approval request.
7. Merge/deploy only after explicit approval.
8. Verify production and append evidence to the audit log.
