import assert from 'node:assert/strict';
import { getStorage, type Subscriber } from '../server/db.ts';

if (!process.env.DATABASE_URL?.startsWith('postgresql:///postgres?host=/tmp/pulsepg.') || process.env.PULSE_SHARED_SUBSCRIPTIONS !== '1') {
  throw new Error('This test requires an isolated local PostgreSQL socket.');
}

const storage = getStorage();
const id = '00000000-0000-4000-8000-000000000001';
const subscriber: Subscriber = {
  id, email: 'not-stored@example.invalid', full_name: 'Synthetic Pulse user', auth_provider: 'email',
  access_tier: 'open_source_free', billing_cycle: 'monthly', payment_provider: 'none', provider_customer_id: null,
  provider_subscription_id: null, currency_code: 'GBP', uk_vat_enabled: false, preferred_locale: 'en-GB',
  preferred_marketplace: 'UK', status: 'active', guarantee_expires_at: null, email_alerts_opt_in: false,
  created_at: new Date().toISOString(),
};
try {
  assert.equal(storage.kind, 'postgres');
  await storage.checkHealth();
  await storage.upsertSubscriber(subscriber);
  await storage.upsertSubscriber({ ...subscriber, billing_cycle: 'annual', preferred_locale: 'fr-FR' });
  const record = await storage.getSubscriberById(id);
  assert.equal(record?.email, 'shared-user@example.invalid');
  assert.equal(record.billing_cycle, 'annual');
  assert.equal(record.preferred_locale, 'fr-FR');
  assert.equal((await storage.getSubscriberByEmail('SHARED-USER@example.invalid'))?.id, id);
  assert.equal((await storage.listSubscribers()).length, 1);
  await assert.rejects(storage.upsertSubscriber({ ...subscriber, id: '00000000-0000-4000-8000-000000000002' }), { code: '23503' });
  console.log('PASS: shared subscription insert, update, lookup, one row, and Auth account required');
} finally {
  await storage.close();
}