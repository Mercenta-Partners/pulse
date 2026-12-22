-- Run after the portal's shared subscription and runtime role migrations.
-- The original Pulse migration remains unchanged for existing installations.
begin;
grant usage on schema pulse to pulse_runtime;
grant select, insert, delete on pulse.service_configs to pulse_runtime;
grant select, insert, update on pulse.watchlist_items, pulse.distribution_leads, pulse.asin_cache to pulse_runtime;
grant select, insert on pulse.processed_webhooks to pulse_runtime;
commit;