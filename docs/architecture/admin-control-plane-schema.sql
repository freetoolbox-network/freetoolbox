-- Reference schema for the Site Operations Control Plane.
-- PostgreSQL 15+. Design artifact only: not applied to any database.
-- JSONB is reserved for bounded provider-specific metadata; query-critical fields are typed/indexed columns.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE site (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  site_type text NOT NULL CHECK (site_type IN ('portal','tool','ip','consulting','game','other')),
  primary_domain text NOT NULL UNIQUE,
  repository_full_name text NOT NULL UNIQUE,
  production_branch text NOT NULL DEFAULT 'main',
  deployment_provider text NOT NULL DEFAULT 'cloudflare_pages',
  deployment_project_ref text,
  template_id text,
  template_version text,
  lifecycle_status text NOT NULL DEFAULT 'planned'
    CHECK (lifecycle_status IN ('planned','initializing','preview','production','paused','retired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE site_environment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES site(id) ON DELETE RESTRICT,
  environment text NOT NULL CHECK (environment IN ('development','preview','production')),
  deployment_url text,
  provider_project_ref text,
  analytics_property_ref text,
  search_console_property_ref text,
  bing_site_ref text,
  last_verified_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata) = 'object'),
  UNIQUE (site_id, environment)
);
CREATE INDEX site_environment_site_idx ON site_environment(site_id);

-- Identity is supplied by an OIDC/OAuth identity provider; no password table in this MVP.
CREATE TABLE operator_identity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issuer text NOT NULL,
  subject text NOT NULL,
  email text,
  display_name text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (issuer, subject)
);

CREATE TABLE site_membership (
  operator_id uuid NOT NULL REFERENCES operator_identity(id) ON DELETE RESTRICT,
  site_id uuid NOT NULL REFERENCES site(id) ON DELETE RESTRICT,
  role text NOT NULL CHECK (role IN ('site_viewer','site_operator','site_admin')),
  granted_by uuid NOT NULL REFERENCES operator_identity(id) ON DELETE RESTRICT,
  granted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (operator_id, site_id)
);
CREATE INDEX site_membership_site_role_idx ON site_membership(site_id, role);

CREATE TABLE integration (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid REFERENCES site(id) ON DELETE RESTRICT,
  provider text NOT NULL CHECK (provider IN (
    'github','cloudflare','google_analytics','google_search_console','bing_webmaster',
    'claude','monetag','adsterra','adsense'
  )),
  external_account_ref text,
  credential_ref text, -- secret-manager reference only; never a raw token/key
  granted_scopes text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','expired','revoked','error')),
  last_checked_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX integration_site_provider_idx ON integration(site_id, provider, status);
CREATE INDEX integration_provider_status_idx ON integration(provider, status);
-- NULL site_id means a deliberately global account; it still needs explicit site grants.
CREATE UNIQUE INDEX integration_global_provider_account_uq
  ON integration(provider, external_account_ref) WHERE site_id IS NULL AND external_account_ref IS NOT NULL;

CREATE TABLE integration_site_grant (
  integration_id uuid NOT NULL REFERENCES integration(id) ON DELETE RESTRICT,
  site_id uuid NOT NULL REFERENCES site(id) ON DELETE RESTRICT,
  allowed_operations text[] NOT NULL DEFAULT '{}',
  granted_by uuid NOT NULL REFERENCES operator_identity(id) ON DELETE RESTRICT,
  granted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (integration_id, site_id)
);
CREATE INDEX integration_site_grant_site_idx ON integration_site_grant(site_id);

CREATE TABLE ad_network (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES site(id) ON DELETE RESTRICT,
  integration_id uuid REFERENCES integration(id) ON DELETE RESTRICT,
  provider text NOT NULL CHECK (provider IN ('monetag','adsterra','adsense','other')),
  account_ref text,
  status text NOT NULL DEFAULT 'disabled' CHECK (status IN ('disabled','enabled','paused','error')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (site_id, provider, account_ref)
);
CREATE INDEX ad_network_site_status_idx ON ad_network(site_id, status);

CREATE TABLE ad_placement (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES site(id) ON DELETE RESTRICT,
  network_id uuid NOT NULL REFERENCES ad_network(id) ON DELETE RESTRICT,
  placement_key text NOT NULL,
  zone_ref text,
  format text NOT NULL,
  risk_class text NOT NULL CHECK (risk_class IN ('low','medium','high')),
  enabled boolean NOT NULL DEFAULT false,
  environment text NOT NULL DEFAULT 'production'
    CHECK (environment IN ('preview','production')),
  config jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(config) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (site_id, placement_key),
  UNIQUE (network_id, zone_ref)
);
CREATE INDEX ad_placement_site_enabled_idx ON ad_placement(site_id, enabled);
CREATE INDEX ad_placement_network_idx ON ad_placement(network_id);

CREATE TABLE metric_snapshot (
  id bigserial PRIMARY KEY,
  site_id uuid NOT NULL REFERENCES site(id) ON DELETE RESTRICT,
  source text NOT NULL CHECK (source IN ('ga4','google_search_console','bing_webmaster','monetag','adsterra','adsense')),
  metric_date date NOT NULL,
  dimension_key text NOT NULL DEFAULT '',
  clicks bigint,
  impressions bigint,
  ctr numeric(9,6),
  average_position numeric(10,4),
  sessions bigint,
  users bigint,
  engaged_sessions bigint,
  revenue_amount numeric(18,6),
  revenue_currency char(3),
  raw_payload_ref text,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (site_id, source, metric_date, dimension_key)
);
CREATE INDEX metric_snapshot_site_date_idx ON metric_snapshot(site_id, metric_date DESC);
CREATE INDEX metric_snapshot_source_date_idx ON metric_snapshot(source, metric_date DESC);

CREATE TABLE approval (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action_type text NOT NULL,
  target_site_id uuid REFERENCES site(id) ON DELETE RESTRICT,
  requested_by uuid NOT NULL REFERENCES operator_identity(id) ON DELETE RESTRICT,
  proposed_diff_summary text NOT NULL,
  proposed_diff_hash text NOT NULL,
  environment text NOT NULL CHECK (environment IN ('preview','production','account')),
  risk_level text NOT NULL CHECK (risk_level IN ('low','medium','high','critical')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','approved','rejected','expired','executed','failed','cancelled')),
  approved_by uuid REFERENCES operator_identity(id) ON DELETE RESTRICT,
  approved_at timestamptz,
  expires_at timestamptz NOT NULL,
  execution_ref text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (approved_by IS NULL OR approved_by <> requested_by)
);
CREATE INDEX approval_status_created_idx ON approval(status, created_at DESC);
CREATE INDEX approval_site_status_idx ON approval(target_site_id, status);

CREATE TABLE provisioning_job (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES site(id) ON DELETE RESTRICT,
  requested_by uuid NOT NULL REFERENCES operator_identity(id) ON DELETE RESTRICT,
  approval_id uuid REFERENCES approval(id) ON DELETE RESTRICT,
  action text NOT NULL,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued','running','waiting_approval','succeeded','failed','cancelled')),
  idempotency_key text NOT NULL UNIQUE,
  input_summary jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(input_summary) = 'object'),
  execution_ref text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX provisioning_job_site_created_idx ON provisioning_job(site_id, created_at DESC);
CREATE INDEX provisioning_job_status_idx ON provisioning_job(status, created_at);

-- Append-only audit log. Application role should have INSERT/SELECT but no UPDATE/DELETE.
CREATE TABLE audit_event (
  id bigserial PRIMARY KEY,
  actor_type text NOT NULL CHECK (actor_type IN ('operator','agent','system')),
  actor_ref text NOT NULL,
  site_id uuid REFERENCES site(id) ON DELETE RESTRICT,
  action text NOT NULL,
  target_type text NOT NULL,
  target_ref text,
  before_hash text,
  after_hash text,
  result text NOT NULL CHECK (result IN ('success','failure','denied','pending')),
  request_id text NOT NULL,
  safe_metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(safe_metadata) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_event_site_created_idx ON audit_event(site_id, created_at DESC);
CREATE INDEX audit_event_actor_created_idx ON audit_event(actor_type, actor_ref, created_at DESC);
CREATE INDEX audit_event_request_idx ON audit_event(request_id);

-- Implementation requirements:
-- 1. Enforce site scope in the API and database (prefer PostgreSQL RLS for site-scoped roles).
-- 2. Never place credentials, session tokens, passwords, or raw OAuth responses in JSONB/audit records.
-- 3. Use transactions for approval + execution state transitions.
-- 4. Approval binds to proposed_diff_hash, site, environment, action, and expiry; changed diff invalidates approval.
-- 5. Keep metric snapshots idempotent via the unique key and upsert; retain source timestamps/freshness.
-- 6. JSONB GIN indexes are intentionally not added until a concrete query requires them.
