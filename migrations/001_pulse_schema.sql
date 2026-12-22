CREATE SCHEMA IF NOT EXISTS pulse;

\if :{?pulse_shared_storage}
\else
CREATE TABLE IF NOT EXISTS pulse.subscribers (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  auth_provider TEXT NOT NULL DEFAULT 'email',
  access_tier TEXT NOT NULL DEFAULT 'open_source_free',
  billing_cycle TEXT NOT NULL DEFAULT 'monthly',
  payment_provider TEXT NOT NULL DEFAULT 'none',
  provider_customer_id TEXT,
  provider_subscription_id TEXT,
  currency_code TEXT NOT NULL DEFAULT 'GBP',
  uk_vat_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  preferred_locale TEXT,
  preferred_marketplace TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  guarantee_expires_at TIMESTAMPTZ,
  email_alerts_opt_in BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
\endif

CREATE TABLE IF NOT EXISTS pulse.service_configs (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  status TEXT,
  encrypted_value TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS pulse.watchlist_items (
  asin TEXT NOT NULL,
  marketplace_id TEXT NOT NULL,
  subscriber_id TEXT,
  price_alert_threshold NUMERIC,
  bsr_alert_threshold NUMERIC,
  last_buy_box_owner TEXT,
  last_stock_snapshot JSONB,
  last_alerted_at TIMESTAMPTZ,
  PRIMARY KEY (asin, marketplace_id)
);
CREATE TABLE IF NOT EXISTS pulse.distribution_leads (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  email TEXT,
  status TEXT NOT NULL DEFAULT 'new_lead',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS pulse.processed_webhooks (
  event_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS pulse.asin_cache (
  asin TEXT NOT NULL,
  marketplace_id TEXT NOT NULL,
  payload_json JSONB NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (asin, marketplace_id)
);
