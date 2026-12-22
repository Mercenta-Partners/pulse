import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import type { Server } from 'node:http';
import { resetRateLimitsForTests } from '../server/spApi.ts';

let baseUrl = '';
let server: Server;

beforeAll(async () => {
  delete process.env.DATABASE_URL;
  process.env.SUPER_ADMIN_EMAIL = 'admin@mercenta.co.uk';
  process.env.SUPER_ADMIN_PASSWORD = 'correct-horse-battery';
  process.env.ADMIN_JWT_SECRET = 'test-jwt-secret';
  const { default: app } = await import('../server/index.ts');
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address();
  if (addr && typeof addr === 'object') baseUrl = `http://127.0.0.1:${addr.port}`;
  return () => new Promise<void>((resolve) => server.close(() => resolve()));
});

beforeEach(() => {
  resetRateLimitsForTests();
});

async function api(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${baseUrl}${path}`, init);
}

async function adminToken(): Promise<string> {
  const res = await api('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@mercenta.co.uk', password: 'correct-horse-battery' }),
  });
  const json = (await res.json()) as { token: string };
  return json.token;
}

describe('health + marketplaces', () => {
  it('reports healthy with in-memory storage and 21 marketplaces', async () => {
    const res = await api('/api/health');
    const json = (await res.json()) as { status: string; storage: string; marketplaces: number };
    expect(res.status).toBe(200);
    expect(json.status).toBe('ok');
    expect(json.storage).toBe('memory');
    expect(json.marketplaces).toBe(21);
  });
});

describe('/api/sp-api/catalog-item', () => {
  it('returns a calibrated fallback item without credentials', async () => {
    const res = await api('/api/sp-api/catalog-item?asin=B0ROUTE001&marketplace=UK&userId=route-test');
    const json = (await res.json()) as { source: string; asin: string };
    expect(res.status).toBe(200);
    expect(json.source).toBe('calibrated_fallback');
    expect(json.asin).toBe('B0ROUTE001');
  });
  it('rejects invalid ASINs', async () => {
    const res = await api('/api/sp-api/catalog-item?asin=bad&marketplace=UK');
    expect(res.status).toBe(400);
  });
  it('rejects unsupported marketplaces', async () => {
    const res = await api('/api/sp-api/catalog-item?asin=B0ROUTE002&marketplace=XX');
    expect(res.status).toBe(400);
  });
  it('enforces the hourly rate limit with 429', async () => {
    let lastStatus = 200;
    for (let i = 0; i < 61; i += 1) {
      const res = await api(`/api/sp-api/catalog-item?asin=B0RATELIM${i % 10}&marketplace=UK&userId=rate-tester`);
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });
});

describe('auth + billing flow', () => {
  it('signs up, checks out (simulated), and opens the billing portal', async () => {
    const signup = await api('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'buyer@example.com', fullName: 'Buyer One', currency: 'GBP' }),
    });
    expect(signup.status).toBe(200);

    const checkout = await api('/api/billing/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'buyer@example.com', billingCycle: 'annual', provider: 'stripe' }),
    });
    const checkoutJson = (await checkout.json()) as { mode: string; guaranteeExpiresAt: string };
    expect(checkout.status).toBe(200);
    expect(checkoutJson.mode).toBe('simulated');
    expect(new Date(checkoutJson.guaranteeExpiresAt).getTime()).toBeGreaterThan(Date.now());

    const portal = await api('/api/billing/portal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'buyer@example.com' }),
    });
    expect(portal.status).toBe(200);
  });

  it('grants brand partners free access on signup', async () => {
    const res = await api('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'partner@brand.co.uk', authProvider: 'mercenta_partner' }),
    });
    const json = (await res.json()) as { subscriber: { access_tier: string } };
    expect(json.subscriber.access_tier).toBe('brand_partner');
  });

  it('rejects sign-in for unknown accounts', async () => {
    const res = await api('/api/auth/signin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@example.com' }),
    });
    expect(res.status).toBe(404);
  });
});

describe('webhooks: idempotency + past_due grace', () => {
  it('processes an event once and skips duplicates', async () => {
    const event = {
      id: 'evt_idempotency_1',
      type: 'invoice.payment_failed',
      data: { object: { customer_email: 'buyer@example.com' } },
    };
    const first = await api('/api/webhooks/stripe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
    });
    const firstJson = (await first.json()) as { processed: boolean; action: string };
    expect(firstJson.processed).toBe(true);
    expect(firstJson.action).toBe('past_due_grace_started');

    const second = await api('/api/webhooks/stripe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
    });
    const secondJson = (await second.json()) as { processed: boolean; action: string };
    expect(secondJson.processed).toBe(false);
    expect(secondJson.action).toBe('duplicate_skipped');
  });
});

describe('admin gating (/api/admin/*)', () => {
  it('blocks unauthenticated admin requests with 401', async () => {
    const res = await api('/api/admin/overview');
    expect(res.status).toBe(401);
  });
  it('rejects wrong admin credentials', async () => {
    const res = await api('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@mercenta.co.uk', password: 'wrong-password' }),
    });
    expect(res.status).toBe(401);
  });
  it('accepts the configured SUPER_ADMIN_EMAIL + password and serves admin data', async () => {
    const token = await adminToken();
    expect(token.length).toBeGreaterThan(20);
    const overview = await api('/api/admin/overview', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(overview.status).toBe(200);
    const json = (await overview.json()) as { paidCount: number };
    expect(typeof json.paidCount).toBe('number');
  });
});

describe('admin setup wizard + refund + leads', () => {
  it('runs all 5 setup steps (simulated with test keys)', async () => {
    const token = await adminToken();
    const auth = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

    const spApi = await api('/api/admin/setup/sp-api', {
      method: 'POST', headers: auth, body: JSON.stringify({ inheritMercenta: true }),
    });
    expect(((await spApi.json()) as { ok: boolean }).ok).toBe(true);

    const stripe = await api('/api/admin/setup/stripe', {
      method: 'POST', headers: auth, body: JSON.stringify({ secretKey: 'sk_test_simulation' }),
    });
    const stripeJson = (await stripe.json()) as { ok: boolean; mode: string; priceIds: Record<string, unknown> };
    expect(stripeJson.ok).toBe(true);
    expect(stripeJson.mode).toBe('simulated');
    expect(Object.keys(stripeJson.priceIds).length).toBeGreaterThanOrEqual(16);

    const paypal = await api('/api/admin/setup/paypal', {
      method: 'POST', headers: auth, body: JSON.stringify({ clientId: 'sb-client', clientSecret: 'sb-secret' }),
    });
    expect(((await paypal.json()) as { ok: boolean }).ok).toBe(true);

    const wise = await api('/api/admin/setup/wise', {
      method: 'POST', headers: auth, body: JSON.stringify({ apiToken: 'test', payoneerReference: 'PN-REF-1' }),
    });
    const wiseJson = (await wise.json()) as { ok: boolean; gbp: number };
    expect(wiseJson.ok).toBe(true);
    expect(wiseJson.gbp).toBeGreaterThan(0);

    const email = await api('/api/admin/setup/email', {
      method: 'POST', headers: auth, body: JSON.stringify({ apiKey: 'test-email-key' }),
    });
    expect(((await email.json()) as { ok: boolean }).ok).toBe(true);

    const testSend = await api('/api/admin/setup/email/test', {
      method: 'POST', headers: auth, body: JSON.stringify({ to: 'ops@mercenta.co.uk', locale: 'de' }),
    });
    const sendJson = (await testSend.json()) as { ok: boolean; mode: string };
    expect(sendJson.ok).toBe(true);
    expect(sendJson.mode).toBe('simulated');
  });

  it('processes the 1-click refund and promotes leads', async () => {
    const token = await adminToken();
    const auth = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

    const subs = await api('/api/admin/subscribers', { headers: auth });
    const list = (await subs.json()) as Array<{ id: string; email: string }>;
    const buyer = list.find((s) => s.email === 'buyer@example.com');
    expect(buyer).toBeDefined();

    const refund = await api(`/api/admin/subscribers/${buyer!.id}/refund`, {
      method: 'POST', headers: auth,
    });
    const refundJson = (await refund.json()) as { ok: boolean };
    expect(refundJson.ok).toBe(true);

    const lead = await api('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'Apply for UK 1P Distribution', email: 'brand@lead.com' }),
    });
    const leadJson = (await lead.json()) as { lead: { id: string } };
    const promote = await api(`/api/admin/leads/${leadJson.lead.id}/promote`, {
      method: 'POST', headers: auth,
    });
    const promoteJson = (await promote.json()) as { status: string };
    expect(promoteJson.status).toBe('promoted_to_partner_onboarding');
  });
});
