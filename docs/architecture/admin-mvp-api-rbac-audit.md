# Admin MVP API Contract and Authorization Baseline

Status: design baseline; not deployed and not connected to production credentials.

## 1. Scope

The first Admin milestone is a read-only operations control plane. It registers independently operated sites, exposes their declared metadata and health observations, records operator actions, and provides an approval workflow for future privileged operations.

The MVP MUST NOT:
- publish or deploy production sites;
- change DNS, Cloudflare Pages settings, KV values, ad tags, analytics tags, or monetization settings;
- read or expose raw third-party credentials;
- mutate a site's repository or production runtime;
- allow an agent to approve its own proposed operation.

A site remains independently deployable and must continue serving visitors if the Admin control plane is unavailable.

## 2. API conventions

- Base path: `/api/v1`.
- JSON request and response bodies; UTF-8.
- IDs are opaque UUIDs. Timestamps are UTC RFC 3339.
- Every list endpoint is cursor-paginated; default page size 25, maximum 100.
- Mutating requests require an authenticated human operator, CSRF protection for cookie sessions, and an idempotency key.
- Every response includes `request_id`; errors use a stable `code`, safe `message`, and `request_id`.
- Never return secret values. Integrations expose only provider, scope summary, status, expiry metadata, and a secret-manager reference identifier that is not itself usable as a credential.

## 3. MVP resources and endpoints

### Sites

- `GET /sites` — list sites visible to the caller.
- `POST /sites` — register a site in `pending` state.
- `GET /sites/{site_id}` — read site metadata.
- `PATCH /sites/{site_id}` — update descriptive metadata only; no domain, deployment, or integration side effects.
- `GET /sites/{site_id}/environments` — list declared environments and their public endpoint metadata.

A site record contains: `id`, `slug`, `display_name`, `repository_url`, `production_url`, `platform`, `lifecycle_state`, `owner_operator_id`, `created_at`, `updated_at`.

Allowed lifecycle values for MVP: `pending`, `active_read_only`, `suspended`, `archived`. Only a platform owner can change lifecycle state. Registration never provisions infrastructure.

### Health observations

- `GET /sites/{site_id}/health-checks` — list stored observations.
- `POST /sites/{site_id}/health-checks:run` — enqueue a safe public-endpoint check.

Checks are limited to public HTTP(S) availability, response status, latency, TLS expiry metadata where available, and declared sitemap/robots reachability. Do not crawl private paths, submit forms, execute scripts, or infer ad/analytics configuration from a health result. Store observation time, checker version, target URL, outcome, latency, and sanitized diagnostic.

### Integrations (metadata only)

- `GET /integrations` — list provider connections visible to caller.
- `POST /integrations` — register provider metadata and an external secret reference.
- `GET /sites/{site_id}/integrations` — list explicitly granted integration metadata.

Site grants are separate records. A provider connection is not implicitly shared with every site. MVP does not implement OAuth flows or credential retrieval.

### Approvals and audit

- `GET /approvals`, `GET /approvals/{approval_id}`.
- `POST /approvals` — create a proposal with operation type, target, diff/plan digest, risk class, expiry, and requester.
- `POST /approvals/{approval_id}:approve` and `:reject` — decision by an eligible human other than the requester.
- `GET /audit-events` — append-only audit history, filtered by site, actor, action, and time.

Approval in MVP records a decision only. It does not execute the proposed operation. Any later executor must revalidate the approval, target digest, expiry, actor permissions, and policy immediately before execution.

## 4. Authorization model

Roles are scoped; there is no implicit global access from being a site operator.

| Capability | Platform owner | Site owner | Site operator | Read-only auditor | Agent |
|---|---:|---:|---:|---:|---:|
| View platform site registry | Yes | Scoped | Scoped | Yes | Explicit scope only |
| Register a site | Yes | No | No | No | No |
| Edit descriptive site metadata | Yes | Own site | Granted site | No | No |
| Run public health check | Yes | Own site | Granted site | No | Explicit scope only |
| Register integration metadata | Yes | No | No | No | No |
| Grant integration to a site | Yes | No | No | No | No |
| Create approval proposal | Yes | Own/granted site | Granted site | No | Explicit scope only |
| Approve/reject own proposal | No | No | No | No | No |
| Approve/reject another proposal | Yes, subject to separation of duties | No in MVP | No in MVP | No | No |
| Read audit events | Yes | Own site | Granted site | Yes | Explicit scope only |
| Execute production operation | Not in MVP | No | No | No | No |

Implementation requirements:
- Enforce authorization in the service layer for every object access; UI hiding is not authorization.
- Deny by default. A missing membership or grant means no access.
- Agent identities are non-human principals with explicit site/resource scopes, expiry, and revocation.
- Agents cannot create human identities, elevate roles, grant integrations, or approve.
- Platform owner actions are audited; high-risk operations require a second human approver in any future execution milestone.
- Prevent cross-site IDOR by checking both resource ID and membership scope on every request.

## 5. Approval state machine

Allowed states: `pending`, `approved`, `rejected`, `expired`, `cancelled`.

Transitions:
- requester creates proposal → `pending`;
- eligible independent approver → `approved` or `rejected`;
- requester may cancel while pending → `cancelled`;
- expiry worker marks overdue pending proposal → `expired`.

Decisions are immutable. A changed plan or target digest requires a new proposal. No self-approval, no approval reuse, and no implicit approval by timeout.

## 6. Audit event minimum

Record: event ID, UTC timestamp, actor type and ID, effective role/scope, action, resource type and ID, outcome, request ID, source IP metadata subject to retention policy, and redacted before/after summaries. Never record passwords, session tokens, API keys, OAuth tokens, or secret values.

Audit storage is append-only at the application level. Deletion and mutation endpoints are not provided. Retention and export policy must be defined before production use.

## 7. Data and database rules

- Keep query-critical fields relational and indexed: tenant/site scope, status, provider, actor, created time, expiry.
- Use JSONB only for bounded provider metadata, health diagnostics, and versioned operation payloads.
- Do not store arbitrary unbounded event blobs in hot transactional tables.
- Add database constraints for unique site slug, valid lifecycle/state values, foreign keys, and approval requester/approver separation where feasible.
- Every tenant-scoped query must include the authorized site scope; indexes should begin with the scope key for common access paths.
- Use migrations with forward and rollback plans; never apply this design schema to production without a separate reviewed migration and explicit approval.

## 8. Acceptance tests before implementation is considered complete

1. Anonymous requests cannot read private site metadata or mutate any resource.
2. Site operator A cannot read, update, or run checks for site B by substituting IDs.
3. Missing membership/grant denies access.
4. Agent scope expiry and revocation take effect immediately.
5. Agent cannot approve; requester cannot approve their own proposal.
6. Approval decision cannot be changed or reused against a different plan digest.
7. Health checks contact only declared public endpoints and never execute page scripts or interact with ad destinations.
8. API responses and logs contain no secret material.
9. Audit events are written for successful and denied privileged actions without storing credentials.
10. Admin outage does not affect either public site's availability or delivery.

## 9. Implementation sequence

1. Identity/session adapter and scoped authorization tests.
2. Site registry read/write metadata only.
3. Append-only audit events.
4. Public health-check queue and result storage.
5. Approval proposal/decision records (no executor).
6. Read-only dashboards and operational alerts.

Do not begin deployment automation, DNS control, ad control, or production release automation until this MVP is independently reviewed and separately authorized.
