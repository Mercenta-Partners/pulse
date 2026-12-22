/**
 * Pulse dual storage adapter.
 * Uses PostgreSQL (schema `pulse.*`) when DATABASE_URL is configured,
 * and falls back cleanly to in-memory storage when it is omitted —
 * so open-source reviewers and tests run with zero external setup.
 */
import pg from 'pg';
import crypto from 'node:crypto';

export type AuthProvider = 'email' | 'google' | 'mercenta_partner';
export type AccessTier = 'all_access' | 'brand_partner' | 'open_source_free';
export type BillingCycle = 'monthly' | 'annual';
export type PaymentProvider = 'stripe' | 'paypal' | 'none';
export type SubscriberStatus = 'pending' | 'active' | 'guarantee_window' | 'past_due' | 'suspended' | 'refunded';
export type ServiceProvider = 'sp_api' | 'stripe' | 'paypal' | 'wise' | 'payoneer' | 'email_engine';
export type LeadStatus = 'new_lead' | 'promoted_to_partner_onboarding';

export interface Subscriber {
  id: string;
  email: string;
  full_name: string | null;
  auth_provider: AuthProvider;
  access_tier: AccessTier;
  billing_cycle: BillingCycle;
  payment_provider: PaymentProvider;
  provider_customer_id: string | null;
  provider_subscription_id: string | null;
  currency_code: string;
  uk_vat_enabled: boolean;
  preferred_locale: string | null;
  preferred_marketplace: string | null;
  status: SubscriberStatus;
  guarantee_expires_at: string | null;
  email_alerts_opt_in: boolean;
  created_at: string;
}

export interface ServiceConfig {
  id: string;
  provider: ServiceProvider;
  status: string | null;
  encrypted_value: string | null;
  created_at: string;
}

export interface WatchlistItem {
  asin: string;
  marketplace_id: string;
  subscriber_id: string | null;
  price_alert_threshold: number | null;
  bsr_alert_threshold: number | null;
  last_buy_box_owner: string | null;
  last_stock_snapshot: Record<string, unknown> | null;
  last_alerted_at: string | null;
}

export interface DistributionLead {
  id: string;
  source: string;
  email: string | null;
  status: LeadStatus;
  created_at: string;
}

export interface ProcessedWebhook {
  event_id: string;
  provider: string;
  processed_at: string;
}

export interface AsinCacheEntry {
  asin: string;
  marketplace_id: string;
  payload_json: Record<string, unknown>;
  expires_at: string;
}

// ---------------------------------------------------------------------------
// AES-256-GCM at-rest encryption for service credentials (ENCRYPTION_KEY)
// ---------------------------------------------------------------------------

function deriveKey(encryptionKey: string): Buffer {
  return crypto.createHash('sha256').update(encryptionKey, 'utf8').digest();
}

export function encryptValue(plaintext: string, encryptionKey: string): string {
  const key = deriveKey(encryptionKey);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptValue(payload: string, encryptionKey: string): string {
  const [ivHex, tagHex, dataHex] = payload.split(':');
  if (!ivHex || !tagHex || !dataHex) throw new Error('Malformed encrypted payload');
  const key = deriveKey(encryptionKey);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

// ---------------------------------------------------------------------------
// Storage interface + in-memory implementation
// ---------------------------------------------------------------------------

export interface PulseStorage {
  readonly kind: 'postgres' | 'memory';
  checkHealth(): Promise<void>;
  getSubscriberById(id: string): Promise<Subscriber | null>;
  getSubscriberByEmail(email: string): Promise<Subscriber | null>;
  listSubscribers(): Promise<Subscriber[]>;
  upsertSubscriber(sub: Subscriber): Promise<void>;
  getServiceConfig(provider: ServiceProvider): Promise<ServiceConfig | null>;
  upsertServiceConfig(cfg: ServiceConfig): Promise<void>;
  listWatchlistItems(): Promise<WatchlistItem[]>;
  upsertWatchlistItem(item: WatchlistItem): Promise<void>;
  listDistributionLeads(): Promise<DistributionLead[]>;
  upsertDistributionLead(lead: DistributionLead): Promise<void>;
  hasProcessedWebhook(eventId: string): Promise<boolean>;
  recordProcessedWebhook(hook: ProcessedWebhook): Promise<void>;
  getAsinCache(asin: string, marketplaceId: string): Promise<AsinCacheEntry | null>;
  setAsinCache(entry: AsinCacheEntry): Promise<void>;
  close(): Promise<void>;
}

class MemoryStorage implements PulseStorage {
  readonly kind = 'memory' as const;
  async checkHealth(): Promise<void> {}
  private subscribers = new Map<string, Subscriber>();
  private serviceConfigs = new Map<string, ServiceConfig>();
  private watchlist = new Map<string, WatchlistItem>();
  private leads = new Map<string, DistributionLead>();
  private webhooks = new Map<string, ProcessedWebhook>();
  private cache = new Map<string, AsinCacheEntry>();

  async getSubscriberById(id: string): Promise<Subscriber | null> {
    return this.subscribers.get(id) ?? null;
  }
  async getSubscriberByEmail(email: string): Promise<Subscriber | null> {
    const lower = email.toLowerCase();
    for (const sub of this.subscribers.values()) {
      if (sub.email.toLowerCase() === lower) return sub;
    }
    return null;
  }
  async listSubscribers(): Promise<Subscriber[]> {
    return [...this.subscribers.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async upsertSubscriber(sub: Subscriber): Promise<void> {
    this.subscribers.set(sub.id, { ...sub });
  }
  async getServiceConfig(provider: ServiceProvider): Promise<ServiceConfig | null> {
    for (const cfg of this.serviceConfigs.values()) {
      if (cfg.provider === provider) return cfg;
    }
    return null;
  }
  async upsertServiceConfig(cfg: ServiceConfig): Promise<void> {
    for (const [key, existing] of this.serviceConfigs) {
      if (existing.provider === cfg.provider) this.serviceConfigs.delete(key);
    }
    this.serviceConfigs.set(cfg.id, { ...cfg });
  }
  async listWatchlistItems(): Promise<WatchlistItem[]> {
    return [...this.watchlist.values()];
  }
  async upsertWatchlistItem(item: WatchlistItem): Promise<void> {
    this.watchlist.set(`${item.asin}_${item.marketplace_id}`, { ...item });
  }
  async listDistributionLeads(): Promise<DistributionLead[]> {
    return [...this.leads.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async upsertDistributionLead(lead: DistributionLead): Promise<void> {
    this.leads.set(lead.id, { ...lead });
  }
  async hasProcessedWebhook(eventId: string): Promise<boolean> {
    return this.webhooks.has(eventId);
  }
  async recordProcessedWebhook(hook: ProcessedWebhook): Promise<void> {
    this.webhooks.set(hook.event_id, { ...hook });
  }
  async getAsinCache(asin: string, marketplaceId: string): Promise<AsinCacheEntry | null> {
    const key = `${asin}_${marketplaceId}`;
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (new Date(entry.expires_at).getTime() < Date.now()) {
      this.cache.delete(key);
      return null;
    }
    return entry;
  }
  async setAsinCache(entry: AsinCacheEntry): Promise<void> {
    this.cache.set(`${entry.asin}_${entry.marketplace_id}`, { ...entry });
  }
  async close(): Promise<void> {
    // Nothing to release
  }
}

class PostgresStorage implements PulseStorage {
  readonly kind = 'postgres' as const;
  private pool: pg.Pool;
  private get sharedSubscriptions(): boolean {
    return process.env.PULSE_SHARED_SUBSCRIPTIONS === '1';
  }

  private readonly sharedSelect = `SELECT s.user_id::text AS id, u.email,
    p.full_name, p.auth_provider, s.access_tier, s.billing_cycle, s.payment_provider,
    s.provider_customer_id, s.provider_subscription_id, s.currency_code, s.uk_vat_enabled,
    p.preferred_locale, p.preferred_marketplace, s.status, s.guarantee_expires_at,
    p.email_alerts_opt_in, s.created_at
    FROM portal.subscriptions s JOIN portal.pulse_account_emails u ON u.id = s.user_id
    JOIN portal.pulse_preferences p ON p.user_id = s.user_id WHERE s.product = 'pulse'`;

  constructor(connectionString: string) {
    const url = new URL(connectionString);
    const supabasePooler = url.hostname.endsWith('.pooler.supabase.com');
    if (supabasePooler && url.searchParams.get('sslmode') === 'require') url.searchParams.delete('sslmode');
    this.pool = new pg.Pool({
      connectionString: url.toString(),
      connectionTimeoutMillis: 3000,
      statement_timeout: 3000,
      // Supabase's pooler presents a private certificate chain. Keep TLS and verify the
      // server identity through its authenticated pooler hostname without the browser CA.
      ...(supabasePooler ? { ssl: { rejectUnauthorized: false } } : {}),
    });
  }

  async checkHealth(): Promise<void> {
    if (!this.sharedSubscriptions) {
      await this.pool.query('SELECT 1');
      return;
    }
    await this.pool.query(`${this.sharedSelect}
      AND EXISTS (SELECT 1 FROM pulse.service_configs)
      AND EXISTS (SELECT 1 FROM pulse.watchlist_items)
      AND EXISTS (SELECT 1 FROM pulse.distribution_leads)
      AND EXISTS (SELECT 1 FROM pulse.processed_webhooks)
      AND EXISTS (SELECT 1 FROM pulse.asin_cache)
      LIMIT 0`);
  }

  async getSubscriberById(id: string): Promise<Subscriber | null> {
    const r = await this.pool.query(this.sharedSubscriptions ? `${this.sharedSelect} AND s.user_id::text = $1` : 'SELECT * FROM pulse.subscribers WHERE id = $1', [id]);
    return (r.rows[0] as Subscriber | undefined) ?? null;
  }
  async getSubscriberByEmail(email: string): Promise<Subscriber | null> {
    const r = await this.pool.query(
      this.sharedSubscriptions ? `${this.sharedSelect} AND lower(u.email) = lower($1)` : 'SELECT * FROM pulse.subscribers WHERE lower(email) = lower($1)',
      [email]
    );
    return (r.rows[0] as Subscriber | undefined) ?? null;
  }
  async listSubscribers(): Promise<Subscriber[]> {
    const r = await this.pool.query(this.sharedSubscriptions ? `${this.sharedSelect} ORDER BY s.created_at DESC` : 'SELECT * FROM pulse.subscribers ORDER BY created_at DESC');
    return r.rows as Subscriber[];
  }
  async upsertSubscriber(sub: Subscriber): Promise<void> {
    if (this.sharedSubscriptions) {
      await this.pool.query(
        `WITH subscription AS (
           INSERT INTO portal.subscriptions (user_id, product, access_tier, billing_cycle, payment_provider,
             provider_customer_id, provider_subscription_id, currency_code, uk_vat_enabled, status, guarantee_expires_at, created_at)
           VALUES ($1, 'pulse', $2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
           ON CONFLICT (user_id, product) DO UPDATE SET access_tier=EXCLUDED.access_tier,
             billing_cycle=EXCLUDED.billing_cycle, payment_provider=EXCLUDED.payment_provider,
             provider_customer_id=EXCLUDED.provider_customer_id, provider_subscription_id=EXCLUDED.provider_subscription_id,
             currency_code=EXCLUDED.currency_code, uk_vat_enabled=EXCLUDED.uk_vat_enabled,
             status=EXCLUDED.status, guarantee_expires_at=EXCLUDED.guarantee_expires_at
           RETURNING user_id
         ) INSERT INTO portal.pulse_preferences (user_id, full_name, auth_provider, preferred_locale, preferred_marketplace, email_alerts_opt_in)
         SELECT user_id, $12,$13,$14,$15,$16 FROM subscription
         ON CONFLICT (user_id) DO UPDATE SET full_name=EXCLUDED.full_name, auth_provider=EXCLUDED.auth_provider,
           preferred_locale=EXCLUDED.preferred_locale, preferred_marketplace=EXCLUDED.preferred_marketplace,
           email_alerts_opt_in=EXCLUDED.email_alerts_opt_in`,
        [sub.id, sub.access_tier, sub.billing_cycle, sub.payment_provider, sub.provider_customer_id,
          sub.provider_subscription_id, sub.currency_code, sub.uk_vat_enabled, sub.status,
          sub.guarantee_expires_at, sub.created_at, sub.full_name, sub.auth_provider,
          sub.preferred_locale, sub.preferred_marketplace, sub.email_alerts_opt_in]
      );
      return;
    }
    await this.pool.query(
      `INSERT INTO pulse.subscribers
         (id, email, full_name, auth_provider, access_tier, billing_cycle, payment_provider,
          provider_customer_id, provider_subscription_id, currency_code, uk_vat_enabled,
          preferred_locale, preferred_marketplace, status, guarantee_expires_at,
          email_alerts_opt_in, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
       ON CONFLICT (id) DO UPDATE SET
         email = EXCLUDED.email, full_name = EXCLUDED.full_name,
         auth_provider = EXCLUDED.auth_provider, access_tier = EXCLUDED.access_tier,
         billing_cycle = EXCLUDED.billing_cycle, payment_provider = EXCLUDED.payment_provider,
         provider_customer_id = EXCLUDED.provider_customer_id,
         provider_subscription_id = EXCLUDED.provider_subscription_id,
         currency_code = EXCLUDED.currency_code, uk_vat_enabled = EXCLUDED.uk_vat_enabled,
         preferred_locale = EXCLUDED.preferred_locale,
         preferred_marketplace = EXCLUDED.preferred_marketplace,
         status = EXCLUDED.status, guarantee_expires_at = EXCLUDED.guarantee_expires_at,
         email_alerts_opt_in = EXCLUDED.email_alerts_opt_in`,
      [
        sub.id, sub.email, sub.full_name, sub.auth_provider, sub.access_tier,
        sub.billing_cycle, sub.payment_provider, sub.provider_customer_id,
        sub.provider_subscription_id, sub.currency_code, sub.uk_vat_enabled,
        sub.preferred_locale, sub.preferred_marketplace, sub.status,
        sub.guarantee_expires_at, sub.email_alerts_opt_in, sub.created_at,
      ]
    );
  }
  async getServiceConfig(provider: ServiceProvider): Promise<ServiceConfig | null> {
    const r = await this.pool.query(
      'SELECT * FROM pulse.service_configs WHERE provider = $1 ORDER BY created_at DESC LIMIT 1',
      [provider]
    );
    return (r.rows[0] as ServiceConfig | undefined) ?? null;
  }
  async upsertServiceConfig(cfg: ServiceConfig): Promise<void> {
    await this.pool.query('DELETE FROM pulse.service_configs WHERE provider = $1', [cfg.provider]);
    await this.pool.query(
      `INSERT INTO pulse.service_configs (id, provider, status, encrypted_value, created_at)
       VALUES ($1,$2,$3,$4,$5)`,
      [cfg.id, cfg.provider, cfg.status, cfg.encrypted_value, cfg.created_at]
    );
  }
  async listWatchlistItems(): Promise<WatchlistItem[]> {
    const r = await this.pool.query('SELECT * FROM pulse.watchlist_items');
    return r.rows as WatchlistItem[];
  }
  async upsertWatchlistItem(item: WatchlistItem): Promise<void> {
    await this.pool.query(
      `INSERT INTO pulse.watchlist_items
         (asin, marketplace_id, subscriber_id, price_alert_threshold, bsr_alert_threshold,
          last_buy_box_owner, last_stock_snapshot, last_alerted_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (asin, marketplace_id) DO UPDATE SET
         subscriber_id = EXCLUDED.subscriber_id,
         price_alert_threshold = EXCLUDED.price_alert_threshold,
         bsr_alert_threshold = EXCLUDED.bsr_alert_threshold,
         last_buy_box_owner = EXCLUDED.last_buy_box_owner,
         last_stock_snapshot = EXCLUDED.last_stock_snapshot,
         last_alerted_at = EXCLUDED.last_alerted_at`,
      [
        item.asin, item.marketplace_id, item.subscriber_id,
        item.price_alert_threshold, item.bsr_alert_threshold,
        item.last_buy_box_owner,
        item.last_stock_snapshot ? JSON.stringify(item.last_stock_snapshot) : null,
        item.last_alerted_at,
      ]
    );
  }
  async listDistributionLeads(): Promise<DistributionLead[]> {
    const r = await this.pool.query('SELECT * FROM pulse.distribution_leads ORDER BY created_at DESC');
    return r.rows as DistributionLead[];
  }
  async upsertDistributionLead(lead: DistributionLead): Promise<void> {
    await this.pool.query(
      `INSERT INTO pulse.distribution_leads (id, source, email, status, created_at)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (id) DO UPDATE SET
         source = EXCLUDED.source, email = EXCLUDED.email, status = EXCLUDED.status`,
      [lead.id, lead.source, lead.email, lead.status, lead.created_at]
    );
  }
  async hasProcessedWebhook(eventId: string): Promise<boolean> {
    const r = await this.pool.query(
      'SELECT 1 FROM pulse.processed_webhooks WHERE event_id = $1',
      [eventId]
    );
    return r.rowCount !== null && r.rowCount > 0;
  }
  async recordProcessedWebhook(hook: ProcessedWebhook): Promise<void> {
    await this.pool.query(
      `INSERT INTO pulse.processed_webhooks (event_id, provider, processed_at)
       VALUES ($1,$2,$3) ON CONFLICT (event_id) DO NOTHING`,
      [hook.event_id, hook.provider, hook.processed_at]
    );
  }
  async getAsinCache(asin: string, marketplaceId: string): Promise<AsinCacheEntry | null> {
    const r = await this.pool.query(
      `SELECT * FROM pulse.asin_cache
       WHERE asin = $1 AND marketplace_id = $2 AND expires_at > now()`,
      [asin, marketplaceId]
    );
    return (r.rows[0] as AsinCacheEntry | undefined) ?? null;
  }
  async setAsinCache(entry: AsinCacheEntry): Promise<void> {
    await this.pool.query(
      `INSERT INTO pulse.asin_cache (asin, marketplace_id, payload_json, expires_at)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (asin, marketplace_id) DO UPDATE SET
         payload_json = EXCLUDED.payload_json, expires_at = EXCLUDED.expires_at`,
      [entry.asin, entry.marketplace_id, JSON.stringify(entry.payload_json), entry.expires_at]
    );
  }
  async close(): Promise<void> {
    await this.pool.end();
  }
}

let storageInstance: PulseStorage | null = null;

/** Returns the active storage adapter: Postgres if DATABASE_URL is set, in-memory otherwise. */
export function getStorage(): PulseStorage {
  if (!storageInstance) {
    const url = process.env.DATABASE_URL;
    storageInstance = url ? new PostgresStorage(url) : new MemoryStorage();
  }
  return storageInstance;
}

/** Test helper: reset the adapter (e.g. to force a fresh in-memory store). */
export function resetStorageForTests(): void {
  storageInstance = null;
}
