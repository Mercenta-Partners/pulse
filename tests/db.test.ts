import { describe, it, expect, beforeEach } from 'vitest';
import {
  getStorage,
  resetStorageForTests,
  encryptValue,
  decryptValue,
  type Subscriber,
} from '../server/db.ts';

function makeSubscriber(overrides: Partial<Subscriber> = {}): Subscriber {
  return {
    id: 'sub-test-1',
    email: 'test@example.com',
    full_name: 'Test User',
    auth_provider: 'email',
    access_tier: 'all_access',
    billing_cycle: 'monthly',
    payment_provider: 'stripe',
    provider_customer_id: null,
    provider_subscription_id: null,
    currency_code: 'GBP',
    uk_vat_enabled: false,
    preferred_locale: 'en-GB',
    preferred_marketplace: 'UK',
    status: 'active',
    guarantee_expires_at: null,
    email_alerts_opt_in: true,
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

describe('dual storage adapter (in-memory fallback)', () => {
  beforeEach(() => {
    resetStorageForTests();
    delete process.env.DATABASE_URL;
  });

  it('falls back to in-memory storage when DATABASE_URL is omitted', () => {
    const storage = getStorage();
    expect(storage.kind).toBe('memory');
  });

  it('upserts and reads subscribers by id and email', async () => {
    const storage = getStorage();
    await storage.upsertSubscriber(makeSubscriber());
    const byId = await storage.getSubscriberById('sub-test-1');
    expect(byId?.email).toBe('test@example.com');
    const byEmail = await storage.getSubscriberByEmail('TEST@EXAMPLE.COM');
    expect(byEmail?.id).toBe('sub-test-1');
  });

  it('keeps one service config per provider', async () => {
    const storage = getStorage();
    await storage.upsertServiceConfig({
      id: 'cfg-1', provider: 'stripe', status: 'connected',
      encrypted_value: 'aaa', created_at: new Date().toISOString(),
    });
    await storage.upsertServiceConfig({
      id: 'cfg-2', provider: 'stripe', status: 'connected',
      encrypted_value: 'bbb', created_at: new Date().toISOString(),
    });
    const cfg = await storage.getServiceConfig('stripe');
    expect(cfg?.id).toBe('cfg-2');
  });

  it('expires asin cache entries after their TTL', async () => {
    const storage = getStorage();
    await storage.setAsinCache({
      asin: 'B0TESTASIN',
      marketplace_id: 'UK',
      payload_json: { price: 19.99 },
      expires_at: new Date(Date.now() - 1000).toISOString(),
    });
    const expired = await storage.getAsinCache('B0TESTASIN', 'UK');
    expect(expired).toBeNull();

    await storage.setAsinCache({
      asin: 'B0TESTASIN',
      marketplace_id: 'UK',
      payload_json: { price: 19.99 },
      expires_at: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
    });
    const fresh = await storage.getAsinCache('B0TESTASIN', 'UK');
    expect(fresh?.payload_json).toEqual({ price: 19.99 });
  });

  it('records webhook idempotency', async () => {
    const storage = getStorage();
    expect(await storage.hasProcessedWebhook('evt_1')).toBe(false);
    await storage.recordProcessedWebhook({
      event_id: 'evt_1', provider: 'stripe', processed_at: new Date().toISOString(),
    });
    expect(await storage.hasProcessedWebhook('evt_1')).toBe(true);
  });

  it('tracks watchlist items and distribution leads', async () => {
    const storage = getStorage();
    await storage.upsertWatchlistItem({
      asin: 'B0WATCH1', marketplace_id: 'UK', subscriber_id: 'sub-test-1',
      price_alert_threshold: 20, bsr_alert_threshold: 1000,
      last_buy_box_owner: null, last_stock_snapshot: null, last_alerted_at: null,
    });
    expect((await storage.listWatchlistItems()).length).toBe(1);

    await storage.upsertDistributionLead({
      id: 'lead-1', source: 'Apply for UK 1P Distribution', email: 'brand@example.com',
      status: 'new_lead', created_at: new Date().toISOString(),
    });
    const leads = await storage.listDistributionLeads();
    expect(leads[0].status).toBe('new_lead');
  });
});

describe('AES-256-GCM credential encryption', () => {
  const key = 'test-encryption-key-32-bytes-ok!';

  it('round-trips a credential', () => {
    const secret = 'sk_test_fake_key_for_round_trip';
    const encrypted = encryptValue(secret, key);
    expect(encrypted).not.toContain(secret);
    expect(decryptValue(encrypted, key)).toBe(secret);
  });

  it('produces unique ciphertexts per call (random IV)', () => {
    const a = encryptValue('same-value', key);
    const b = encryptValue('same-value', key);
    expect(a).not.toBe(b);
  });

  it('rejects tampered payloads', () => {
    const encrypted = encryptValue('value', key);
    const tampered = encrypted.slice(0, -2) + '00';
    expect(() => decryptValue(tampered, key)).toThrow();
  });
});
