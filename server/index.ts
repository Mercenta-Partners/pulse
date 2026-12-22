/**
 * Pulse backend: Express API + static frontend serving.
 * Routes: /api/health, /api/sp-api/*, /api/auth/*, /api/billing/*,
 * /api/webhooks/*, and /api/admin/* (JWT-gated).
 */
import express from 'express';
import { createClient } from '@supabase/supabase-js';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getStorage, type Subscriber } from './db.ts';
import {
  requireAdmin,
  validateAdminCredentials,
  signAdminJwt,
  setAdminCookie,
  clearAdminCookie,
  getSuperAdminEmail,
} from './adminAuth.ts';
import {
  SUPPORTED_MARKETPLACES,
  lookupCatalogItem,
  checkRateLimit,
  computeUnitEconomics,
  estimateMonthlySalesFromBsr,
  computeListingQualityScore,
  verifySpApiCredentials,
} from './spApi.ts';
import {
  saveEncryptedConfig,
  provisionStripe,
  provisionPayPal,
  refundStripeSubscription,
  refundPayPalCapture,
  createStripeCheckout,
  createStripePortalSession,
  createPayPalSubscription,
  getStripeSecretKey,
  getPayPalCredentials,
  isSimulatedStripeKey,
  detectPayPalEnvironment,
} from './billing.ts';
import { renderAlertEmail, sendAlertEmail, type EmailLocale } from './emailEngine.ts';
import { startAlertWorker, runAlertWorkerOnce } from './workers/alertWorker.ts';

const app = express();
app.use(cors());
app.use(express.json());

function appUrl(): string {
  return process.env.APP_URL || 'http://localhost:3000';
}

function newId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// ---------------------------------------------------------------------------
// Health + marketplaces
// ---------------------------------------------------------------------------

app.get('/api/health', async (_req, res) => {
  const storage = getStorage();
  try {
    await storage.checkHealth();
    res.json({ status: 'ok', storage: storage.kind, marketplaces: SUPPORTED_MARKETPLACES.length });
  } catch {
    res.status(503).json({ status: 'unavailable', storage: storage.kind });
  }
});

app.get('/api/marketplaces', (_req, res) => {
  res.json(SUPPORTED_MARKETPLACES);
});

// ---------------------------------------------------------------------------
// SP-API routes (21 marketplaces, cache, rate limit, backoff, regression)
// ---------------------------------------------------------------------------

app.get('/api/sp-api/catalog-item', async (req, res) => {
  try {
    const asin = String(req.query.asin ?? '').trim();
    const marketplace = String(req.query.marketplace ?? 'UK').toUpperCase();
    const userId = String(req.query.userId ?? req.ip ?? 'anonymous');
    if (!/^[A-Z0-9]{10}$/i.test(asin)) {
      res.status(400).json({ error: 'Provide a valid 10-character ASIN.' });
      return;
    }
    if (!SUPPORTED_MARKETPLACES.includes(marketplace)) {
      res.status(400).json({ error: `Unsupported marketplace. Use one of: ${SUPPORTED_MARKETPLACES.join(', ')}` });
      return;
    }
    const subscriber = await getStorage().getSubscriberByEmail(userId).catch(() => null);
    const isPartner = subscriber?.access_tier === 'brand_partner';
    const rate = checkRateLimit(userId, isPartner);
    res.setHeader('X-RateLimit-Limit', String(rate.limit));
    res.setHeader('X-RateLimit-Remaining', String(rate.remaining));
    if (!rate.allowed) {
      res.status(429).json({ error: 'Hourly lookup limit reached. Brand Partners receive a higher limit.' });
      return;
    }
    const item = await lookupCatalogItem(asin, marketplace);
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Lookup failed' });
  }
});

app.get('/api/sp-api/bsr-estimate', (req, res) => {
  const bsr = Number(req.query.bsr ?? 0);
  const category = String(req.query.category ?? 'default');
  const marketplace = String(req.query.marketplace ?? 'UK').toUpperCase();
  if (!bsr || bsr <= 0) {
    res.status(400).json({ error: 'Provide a positive BSR.' });
    return;
  }
  res.json({
    bsr,
    category,
    marketplace,
    estimatedMonthlySales: estimateMonthlySalesFromBsr(bsr, category, marketplace),
  });
});

app.post('/api/sp-api/unit-economics', (req, res) => {
  const { price, landedCost, referralFeePct, fbaFee, monthlyStorageFee, monthlySales } = req.body ?? {};
  if (typeof price !== 'number' || price <= 0) {
    res.status(400).json({ error: 'Provide a positive price.' });
    return;
  }
  res.json(
    computeUnitEconomics({
      price,
      landedCost: Number(landedCost ?? 0),
      referralFeePct: Number(referralFeePct ?? 15),
      fbaFee: Number(fbaFee ?? 0),
      monthlyStorageFee: Number(monthlyStorageFee ?? 0),
      monthlySales: Number(monthlySales ?? 0),
    })
  );
});

app.post('/api/sp-api/listing-quality', (req, res) => {
  const b = req.body ?? {};
  res.json({
    lqs: computeListingQualityScore({
      titleLength: Number(b.titleLength ?? 0),
      bulletCount: Number(b.bulletCount ?? 0),
      imageCount: Number(b.imageCount ?? 0),
      hasAplus: Boolean(b.hasAplus),
      reviewCount: Number(b.reviewCount ?? 0),
      rating: Number(b.rating ?? 0),
      hasVideo: Boolean(b.hasVideo),
    }),
  });
});

// ---------------------------------------------------------------------------
// Auth routes: 2-step onboarding, partner free access
// ---------------------------------------------------------------------------

const requireVerifiedEmail: express.RequestHandler = async (req, res, next) => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const authorization = req.get('Authorization');
  if (!url || !key) {
    res.status(503).json({ error: 'Verified sign-in is unavailable.' });
    return;
  }
  if (!authorization?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sign in with a verified email first.' });
    return;
  }
  try {
    const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error } = await client.auth.getUser(authorization.slice(7));
    if (error || !user) {
      res.status(error?.status === 401 || error?.status === 403 ? 401 : 503).json({ error: 'Could not verify sign-in.' });
      return;
    }
    if (!user.id || typeof user.email !== 'string' || !user.email_confirmed_at) {
      res.status(401).json({ error: 'Confirm your email before continuing.' });
      return;
    }
    res.locals.verifiedEmail = user.email.trim().toLowerCase();
    res.locals.verifiedUserId = user.id;
    next();
  } catch {
    res.status(503).json({ error: 'Could not verify sign-in.' });
  }
};

function isBrowserSupabaseKey(key: string | undefined): key is string {
  if (!key) return false;
  if (key.startsWith('sb_publishable_')) return true;
  try {
    const parts = key.split('.');
    return parts.length === 3 && JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')).role === 'anon';
  } catch {
    return false;
  }
}

app.get('/api/auth/config', (_req, res) => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !isBrowserSupabaseKey(key)) {
    res.status(503).json({ error: 'Verified sign-in is unavailable.' });
    return;
  }
  res.json({ url, key });
});

app.post('/api/auth/signup', requireVerifiedEmail, async (req, res) => {
  try {
    const { fullName, currency, marketplace, locale, alertOptIn } = req.body ?? {};
    const email = res.locals.verifiedEmail as string;
    if (typeof email !== 'string' || !email.includes('@')) {
      res.status(400).json({ error: 'Provide a valid email address.' });
      return;
    }
    const storage = getStorage();
    const userId = res.locals.verifiedUserId as string;
    const existing = await storage.getSubscriberById(userId);
    if (existing) {
      res.json({ subscriber: existing, existing: true });
      return;
    }
    if (await storage.getSubscriberByEmail(email)) {
      res.status(409).json({ error: 'This account needs to be linked before continuing.' });
      return;
    }
    const subscriber: Subscriber = {
      id: userId,
      email: email.trim().toLowerCase(),
      full_name: typeof fullName === 'string' ? fullName : null,
      auth_provider: 'email',
      access_tier: 'open_source_free',
      billing_cycle: 'monthly',
      payment_provider: 'none',
      provider_customer_id: null,
      provider_subscription_id: null,
      currency_code: typeof currency === 'string' ? currency.toUpperCase() : 'GBP',
      uk_vat_enabled: false,
      preferred_locale: typeof locale === 'string' ? locale : 'en',
      preferred_marketplace: typeof marketplace === 'string' ? marketplace.toUpperCase() : 'UK',
      status: 'active',
      guarantee_expires_at: null,
      email_alerts_opt_in: alertOptIn !== false,
      created_at: new Date().toISOString(),
    };
    await storage.upsertSubscriber(subscriber);
    res.json({ subscriber, existing: false });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Signup failed' });
  }
});

app.post('/api/auth/signin', requireVerifiedEmail, async (_req, res) => {
  try {
    const email = res.locals.verifiedEmail as string;
    if (typeof email !== 'string' || !email.includes('@')) {
      res.status(400).json({ error: 'Provide a valid email address.' });
      return;
    }
    const subscriber = await getStorage().getSubscriberById(res.locals.verifiedUserId);
    if (!subscriber) {
      res.status(404).json({ error: 'No account found. Complete the 2-step Sign Up first.' });
      return;
    }
    if (subscriber.status === 'suspended') {
      res.status(403).json({ error: 'This account is suspended. Contact hello@mercenta.co.uk.' });
      return;
    }
    res.json({ subscriber });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Sign in failed' });
  }
});

// ---------------------------------------------------------------------------
// Billing routes: Stripe Checkout, PayPal, Customer Portal, 7-day guarantee
// ---------------------------------------------------------------------------

app.post('/api/billing/checkout', requireVerifiedEmail, async (req, res) => {
  try {
    const { billingCycle, currency, provider } = req.body ?? {};
    const email = res.locals.verifiedEmail as string;
    if (typeof email !== 'string' || !email.includes('@')) {
      res.status(400).json({ error: 'Provide a valid email address.' });
      return;
    }
    const cycle = billingCycle === 'annual' ? 'annual' : 'monthly';
    const storage = getStorage();
    const subscriber = await storage.getSubscriberById(res.locals.verifiedUserId);
    if (!subscriber) {
      res.status(404).json({ error: 'Complete Step 1 (account creation) first.' });
      return;
    }
    const guaranteeExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    if (provider === 'paypal') {
      const creds = await getPayPalCredentials();
      const paypalEnvironment = creds
        ? await detectPayPalEnvironment(creds.clientId, creds.clientSecret)
        : 'invalid';
      if (creds && paypalEnvironment === 'invalid') {
        res.status(503).json({
          error:
            'PayPal refused the configured credentials (the sandbox and the live token endpoint both answered 401), so checkout was NOT started.',
        });
        return;
      }
      const simulated = !creds || paypalEnvironment === 'sandbox';
      if (simulated) {
        await storage.upsertSubscriber({
          ...subscriber,
          access_tier: 'all_access',
          billing_cycle: cycle,
          payment_provider: 'paypal',
          provider_subscription_id: 'pp-sim-subscription',
          status: 'guarantee_window',
          guarantee_expires_at: guaranteeExpiry,
        });
        res.json({
          ok: true,
          provider: 'paypal',
          mode: 'simulated',
          url: `${appUrl()}/app?checkout=paypal&cycle=${cycle}&subscription=simulated`,
          guaranteeExpiresAt: guaranteeExpiry,
        });
        return;
      }
      if (!creds.planIds) {
        res.status(503).json({ error: 'PayPal plans are not provisioned yet.' });
        return;
      }
      const subscription = await createPayPalSubscription({
        clientId: creds.clientId,
        clientSecret: creds.clientSecret,
        planId: creds.planIds[cycle],
        email,
        userId: res.locals.verifiedUserId as string,
        appUrl: appUrl(),
      });
      await storage.upsertSubscriber({
        ...subscriber,
        billing_cycle: cycle,
        payment_provider: 'paypal',
        provider_subscription_id: subscription.subscriptionId,
        status: 'pending',
        guarantee_expires_at: null,
      });
      res.json({ provider: 'paypal', ...subscription });
      return;
    }

    const secretKey = await getStripeSecretKey();
    const simulated = !secretKey || isSimulatedStripeKey(secretKey);
    if (simulated) {
      await storage.upsertSubscriber({
        ...subscriber,
        access_tier: 'all_access',
        billing_cycle: cycle,
        payment_provider: 'stripe',
        provider_subscription_id: 'stripe-sim-subscription',
        status: 'guarantee_window',
        guarantee_expires_at: guaranteeExpiry,
      });
      res.json({
        ok: true,
        provider: 'stripe',
        mode: 'simulated',
        url: `${appUrl()}/app?checkout=simulated&cycle=${cycle}`,
        guaranteeExpiresAt: guaranteeExpiry,
      });
      return;
    }
    const checkout = await createStripeCheckout({
      secretKey: secretKey as string,
      email,
      currency: typeof currency === 'string' ? currency : subscriber.currency_code,
      billingCycle: cycle,
      appUrl: appUrl(),
    });
    await storage.upsertSubscriber({
      ...subscriber,
      billing_cycle: cycle,
      payment_provider: 'stripe',
      status: 'pending',
      guarantee_expires_at: null,
    });
    res.json({ ...checkout, provider: 'stripe' });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Checkout failed' });
  }
});

app.post('/api/billing/portal', requireVerifiedEmail, async (_req, res) => {
  try {
    const subscriber = await getStorage().getSubscriberById(res.locals.verifiedUserId);
    if (!subscriber) {
      res.status(404).json({ error: 'Subscriber not found.' });
      return;
    }
    if (subscriber.payment_provider === 'paypal') {
      const creds = await getPayPalCredentials();
      if (!creds || subscriber.provider_subscription_id === 'pp-sim-subscription') {
        res.json({ ok: true, mode: 'simulated', url: `${appUrl()}/app?portal=simulated` });
        return;
      }
      const paypalEnvironment = await detectPayPalEnvironment(creds.clientId, creds.clientSecret);
      if (paypalEnvironment === 'sandbox') {
        res.json({ ok: true, mode: 'simulated', url: `${appUrl()}/app?portal=simulated` });
        return;
      }
      if (paypalEnvironment === 'invalid') {
        res.status(503).json({
          error:
            'PayPal refused the configured credentials (the sandbox and the live token endpoint both answered 401).',
        });
        return;
      }
      res.json({ ok: true, mode: 'live', url: 'https://www.paypal.com/myaccount/autopay/' });
      return;
    }
    const secretKey = await getStripeSecretKey();
    if (!secretKey || !subscriber.provider_customer_id) {
      res.json({ ok: true, mode: 'simulated', url: `${appUrl()}/app?portal=simulated` });
      return;
    }
    const portal = await createStripePortalSession({
      secretKey,
      customerId: subscriber.provider_customer_id,
      appUrl: appUrl(),
    });
    res.json(portal);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Portal session failed' });
  }
});

// ---------------------------------------------------------------------------
// Webhooks (idempotent via pulse.processed_webhooks)
// ---------------------------------------------------------------------------

async function handleWebhookEvent(
  provider: 'stripe' | 'paypal',
  eventId: string,
  eventType: string,
  email: string | null
): Promise<{ processed: boolean; action: string }> {
  const storage = getStorage();
  if (await storage.hasProcessedWebhook(eventId)) {
    return { processed: false, action: 'duplicate_skipped' };
  }
  await storage.recordProcessedWebhook({
    event_id: eventId,
    provider,
    processed_at: new Date().toISOString(),
  });

  if (!email) return { processed: true, action: 'recorded_no_subscriber' };
  const subscriber = await storage.getSubscriberByEmail(email);
  if (!subscriber) return { processed: true, action: 'recorded_no_subscriber' };

  if (eventType === 'invoice.payment_failed' || eventType === 'BILLING.SUBSCRIPTION.PAYMENT.FAILED') {
    // 3-day past_due grace state
    await storage.upsertSubscriber({ ...subscriber, status: 'past_due' });
    return { processed: true, action: 'past_due_grace_started' };
  }
  if (eventType === 'checkout.session.completed' || eventType === 'BILLING.SUBSCRIPTION.ACTIVATED') {
    await storage.upsertSubscriber({ ...subscriber, status: 'active', access_tier: 'all_access' });
    return { processed: true, action: 'subscription_activated' };
  }
  if (eventType === 'charge.refunded' || eventType === 'PAYMENT.CAPTURE.REFUNDED') {
    await storage.upsertSubscriber({ ...subscriber, status: 'refunded', access_tier: 'open_source_free' });
    return { processed: true, action: 'refund_recorded' };
  }
  if (eventType === 'customer.subscription.deleted' || eventType === 'BILLING.SUBSCRIPTION.CANCELLED') {
    await storage.upsertSubscriber({ ...subscriber, status: 'suspended' });
    return { processed: true, action: 'subscription_cancelled' };
  }
  return { processed: true, action: 'recorded_unhandled_type' };
}

app.post('/api/webhooks/stripe', async (req, res) => {
  try {
    const event = req.body ?? {};
    const eventId = String(event.id ?? newId('evt-stripe'));
    const eventType = String(event.type ?? 'unknown');
    const email =
      event.data?.object?.customer_email ??
      event.data?.object?.customer_details?.email ??
      null;
    const result = await handleWebhookEvent('stripe', eventId, eventType, email);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Webhook failed' });
  }
});

app.post('/api/webhooks/paypal', async (req, res) => {
  try {
    const event = req.body ?? {};
    const eventId = String(event.id ?? newId('evt-paypal'));
    const eventType = String(event.event_type ?? 'unknown');
    const email = event.resource?.subscriber?.email_address ?? null;
    const result = await handleWebhookEvent('paypal', eventId, eventType, email);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Webhook failed' });
  }
});

// ---------------------------------------------------------------------------
// Admin auth: SUPER_ADMIN_EMAIL + password/OTP -> signed HTTP-only JWT
// ---------------------------------------------------------------------------

app.post('/api/admin/login', (req, res) => {
  const { email, password, otp } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Provide email and password.' });
    return;
  }
  if (!validateAdminCredentials(email, password, typeof otp === 'string' ? otp : undefined)) {
    res.status(401).json({ error: 'Invalid super-admin credentials.' });
    return;
  }
  const token = signAdminJwt(email);
  setAdminCookie(res, token);
  res.json({ ok: true, email: getSuperAdminEmail(), token });
});

app.post('/api/admin/logout', (_req, res) => {
  clearAdminCookie(res);
  res.json({ ok: true });
});

// Everything below /api/admin requires the signed JWT
app.use('/api/admin', requireAdmin);

app.get('/api/admin/overview', async (_req, res) => {
  const storage = getStorage();
  const [subscribers, leads] = await Promise.all([
    storage.listSubscribers(),
    storage.listDistributionLeads(),
  ]);
  const paid = subscribers.filter(
    (s) => s.access_tier === 'all_access' && (s.status === 'active' || s.status === 'guarantee_window')
  );
  res.json({
    paidCount: paid.length,
    stripeCount: paid.filter((s) => s.payment_provider === 'stripe').length,
    paypalCount: paid.filter((s) => s.payment_provider === 'paypal').length,
    partnerCount: subscribers.filter((s) => s.access_tier === 'brand_partner').length,
    guaranteeCount: subscribers.filter((s) => s.status === 'guarantee_window').length,
    pastDueCount: subscribers.filter((s) => s.status === 'past_due').length,
    openLeads: leads.filter((l) => l.status === 'new_lead').length,
    totalLeads: leads.length,
  });
});

app.get('/api/admin/subscribers', async (_req, res) => {
  res.json(await getStorage().listSubscribers());
});

app.post('/api/admin/subscribers/:id/vat', async (req, res) => {
  const storage = getStorage();
  const sub = await storage.getSubscriberById(req.params.id);
  if (!sub) {
    res.status(404).json({ error: 'Subscriber not found.' });
    return;
  }
  const enabled = Boolean(req.body?.enabled);
  await storage.upsertSubscriber({ ...sub, uk_vat_enabled: enabled });
  res.json({ ok: true, ukVatEnabled: enabled });
});

app.post('/api/admin/subscribers/:id/grant-free', async (req, res) => {
  const storage = getStorage();
  const sub = await storage.getSubscriberById(req.params.id);
  if (!sub) {
    res.status(404).json({ error: 'Subscriber not found.' });
    return;
  }
  await storage.upsertSubscriber({
    ...sub,
    access_tier: 'brand_partner',
    payment_provider: 'none',
    status: 'active',
  });
  res.json({ ok: true, accessTier: 'brand_partner' });
});

app.post('/api/admin/subscribers/:id/suspend', async (req, res) => {
  const storage = getStorage();
  const sub = await storage.getSubscriberById(req.params.id);
  if (!sub) {
    res.status(404).json({ error: 'Subscriber not found.' });
    return;
  }
  await storage.upsertSubscriber({ ...sub, status: 'suspended' });
  res.json({ ok: true, status: 'suspended' });
});

/** Real 1-Click 7-Day Money-Back Refund via Stripe/PayPal refund APIs. */
app.post('/api/admin/subscribers/:id/refund', async (req, res) => {
  try {
    const storage = getStorage();
    const sub = await storage.getSubscriberById(req.params.id);
    if (!sub) {
      res.status(404).json({ error: 'Subscriber not found.' });
      return;
    }
    let refundResult: { ok: boolean; mode: 'live' | 'test' | 'simulated'; detail: string };
    if (sub.payment_provider === 'stripe' && sub.provider_subscription_id) {
      const secretKey = (await getStripeSecretKey()) ?? 'test';
      refundResult = await refundStripeSubscription(secretKey, sub.provider_subscription_id);
    } else if (sub.payment_provider === 'paypal' && sub.provider_subscription_id) {
      const creds = await getPayPalCredentials();
      refundResult = await refundPayPalCapture(
        creds?.clientId ?? 'test',
        creds?.clientSecret ?? 'test',
        sub.provider_subscription_id
      );
    } else {
      refundResult = { ok: true, mode: 'simulated', detail: 'No live payment on file; marked refunded.' };
    }
    if (refundResult.ok) {
      await storage.upsertSubscriber({ ...sub, status: 'refunded', access_tier: 'open_source_free' });
    }
    res.json(refundResult);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Refund failed' });
  }
});

// ---------------------------------------------------------------------------
// Admin: 1P Distribution Leads Queue
// ---------------------------------------------------------------------------

app.get('/api/admin/leads', async (_req, res) => {
  res.json(await getStorage().listDistributionLeads());
});

app.post('/api/admin/leads/:id/promote', async (req, res) => {
  const storage = getStorage();
  const leads = await storage.listDistributionLeads();
  const lead = leads.find((l) => l.id === req.params.id);
  if (!lead) {
    res.status(404).json({ error: 'Lead not found.' });
    return;
  }
  await storage.upsertDistributionLead({ ...lead, status: 'promoted_to_partner_onboarding' });
  res.json({ ok: true, status: 'promoted_to_partner_onboarding' });
});

// Public lead capture ("Apply for UK 1P Distribution" / Brand Audit export)
app.post('/api/leads', async (req, res) => {
  const { source, email } = req.body ?? {};
  if (typeof source !== 'string' || !source.trim()) {
    res.status(400).json({ error: 'Provide a lead source.' });
    return;
  }
  const lead = {
    id: newId('lead'),
    source: source.trim(),
    email: typeof email === 'string' ? email.trim().toLowerCase() : null,
    status: 'new_lead' as const,
    created_at: new Date().toISOString(),
  };
  await getStorage().upsertDistributionLead(lead);
  res.json({ ok: true, lead });
});

// ---------------------------------------------------------------------------
// Admin: 5-step One-Click Setup Wizard
// ---------------------------------------------------------------------------

/** Step 1 — Amazon SP-API: inherit toggle OR save LWA keys + getCatalogItem verification. */
app.post('/api/admin/setup/sp-api', async (req, res) => {
  try {
    const { inheritMercenta, lwaAppId, lwaClientSecret, refreshToken } = req.body ?? {};
    if (inheritMercenta === true) {
      await saveEncryptedConfig(
        'sp_api',
        { lwaAppId: 'inherit', lwaClientSecret: 'inherit', refreshToken: 'inherit' },
        'connected'
      );
      res.json({ ok: true, mode: 'simulated', detail: 'Inherited existing Mercenta SP-API credentials (server-side).' });
      return;
    }
    if (typeof lwaAppId !== 'string' || typeof lwaClientSecret !== 'string' || typeof refreshToken !== 'string') {
      res.status(400).json({ error: 'Provide LWA_APP_ID, LWA_CLIENT_SECRET, and SP_API_REFRESH_TOKEN.' });
      return;
    }
    const verification = await verifySpApiCredentials({ lwaAppId, lwaClientSecret, refreshToken });
    await saveEncryptedConfig(
      'sp_api',
      { lwaAppId, lwaClientSecret, refreshToken },
      verification.ok ? 'connected' : 'failed'
    );
    res.json(verification);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'SP-API setup failed' });
  }
});

/** Step 2 — Stripe: save key -> auto-create multi-currency Prices + webhook. */
app.post('/api/admin/setup/stripe', async (req, res) => {
  try {
    const { secretKey } = req.body ?? {};
    if (typeof secretKey !== 'string' || !secretKey.trim()) {
      res.status(400).json({ error: 'Provide a Stripe Secret Key.' });
      return;
    }
    const result = await provisionStripe(secretKey.trim(), appUrl());
    await saveEncryptedConfig('stripe', { secretKey: secretKey.trim() }, result.ok ? 'connected' : 'failed');
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Stripe setup failed' });
  }
});

/** Step 3 — PayPal: save credentials -> provision subscription plans + webhook. */
app.post('/api/admin/setup/paypal', async (req, res) => {
  try {
    const { clientId, clientSecret } = req.body ?? {};
    if (typeof clientId !== 'string' || typeof clientSecret !== 'string') {
      res.status(400).json({ error: 'Provide PayPal Client ID and Client Secret.' });
      return;
    }
    const result = await provisionPayPal(clientId.trim(), clientSecret.trim(), appUrl());
    await saveEncryptedConfig(
      'paypal',
      {
        clientId: clientId.trim(),
        clientSecret: clientSecret.trim(),
        monthlyPlanId: result.planIds?.monthly ?? '',
        annualPlanId: result.planIds?.annual ?? '',
      },
      result.ok ? 'connected' : 'failed'
    );
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'PayPal setup failed' });
  }
});

/**
 * ABSENCE (owner decision, 2026-12-22): there is no /api/admin/setup/wise route.
 * Wise and Payoneer are backend settlement rails behind Stripe and PayPal and need no setup.
 */

/** Step 4 — Email Engine: save key + Send Test Alert Email. */
app.post('/api/admin/setup/email', async (req, res) => {
  try {
    const { apiKey, webhookUrl } = req.body ?? {};
    if (typeof apiKey !== 'string' || !apiKey.trim()) {
      res.status(400).json({ error: 'Provide an email engine API key.' });
      return;
    }
    await saveEncryptedConfig(
      'email_engine',
      { apiKey: apiKey.trim(), webhookUrl: typeof webhookUrl === 'string' ? webhookUrl : '' },
      'connected'
    );
    res.json({ ok: true, detail: 'Email engine key saved (AES-256 encrypted).' });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Email setup failed' });
  }
});

app.post('/api/admin/setup/email/test', async (req, res) => {
  try {
    const to = typeof req.body?.to === 'string' && req.body.to.includes('@')
      ? req.body.to
      : 'ops@mercenta.co.uk';
    const locale = (typeof req.body?.locale === 'string' ? req.body.locale : 'en') as EmailLocale;
    const email = renderAlertEmail({
      kind: 'buy_box_change',
      locale,
      asin: 'B0TESTASIN',
      detail: 'This is a test alert from the Pulse admin Setup Wizard.',
      appUrl: appUrl(),
    });
    const result = await sendAlertEmail(to, email);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Test email failed' });
  }
});

/** Manual worker trigger for admins (the schedule runs every 6 hours). */
app.post('/api/admin/worker/run', async (_req, res) => {
  try {
    res.json(await runAlertWorkerOnce(appUrl()));
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Worker run failed' });
  }
});

// ---------------------------------------------------------------------------
// Static frontend (dist) + SPA fallback
// ---------------------------------------------------------------------------

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^\/(?!api\/).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(500).json({ error: err.message });
});

// ---------------------------------------------------------------------------
// Bootstrap (skipped under Vitest so tests can import the app)
// ---------------------------------------------------------------------------

const PORT = Number(process.env.PORT || 3000);
if (!process.env.VITEST) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[pulse] API + frontend listening on :${PORT} (storage: ${getStorage().kind})`);
    startAlertWorker(appUrl());
  });
}

export default app;

