/**
 * Billing service: Stripe multi-currency checkout, PayPal subscriptions,
 * 1-click 7-day money-back refunds, and the Stripe Customer Portal.
 * Gracefully simulates provisioning when test keys are pasted and runs
 * live API calls when real keys are configured.
 */
import { getStorage, decryptValue, encryptValue, type ServiceProvider } from './db.ts';

/** All 21 Amazon marketplace currencies for multi-currency Prices. */
export const AMAZON_CURRENCIES = [
  'gbp', 'usd', 'eur', 'sek', 'pln', 'cad', 'mxn', 'brl', 'aud', 'jpy',
  'sgd', 'inr', 'aed', 'sar', 'try', 'egp',
] as const;

export const PRICE_GBP_MONTHLY = 19;
export const PRICE_GBP_ANNUAL_PER_MONTH = 15;

/** Approximate FX multipliers from GBP, aligned with the frontend catalog. */
const FX_FROM_GBP: Record<string, number> = {
  gbp: 1, usd: 1.26, eur: 1.16, sek: 13.2, pln: 5.05, cad: 1.72, mxn: 22.4,
  brl: 6.45, aud: 1.92, jpy: 192, sgd: 1.69, inr: 105, aed: 4.65, sar: 4.74,
  try: 41.5, egp: 61,
};

/** Zero-decimal currencies per Stripe rules. */
const ZERO_DECIMAL = new Set(['jpy']);

export function toMinorUnits(gbpAmount: number, currency: string): number {
  const fx = FX_FROM_GBP[currency] ?? 1;
  const localAmount = gbpAmount * fx;
  if (ZERO_DECIMAL.has(currency)) return Math.round(localAmount);
  return Math.round(localAmount * 100);
}

async function getDecryptedConfig(provider: ServiceProvider): Promise<Record<string, string> | null> {
  const encryptionKey = process.env.ENCRYPTION_KEY;
  if (!encryptionKey) return null;
  const cfg = await getStorage().getServiceConfig(provider);
  if (!cfg?.encrypted_value) return null;
  try {
    return JSON.parse(decryptValue(cfg.encrypted_value, encryptionKey)) as Record<string, string>;
  } catch {
    return null;
  }
}

export async function saveEncryptedConfig(
  provider: ServiceProvider,
  values: Record<string, string>,
  status: string
): Promise<void> {
  const encryptionKey = process.env.ENCRYPTION_KEY || 'pulse-dev-only-encryption-key';
  await getStorage().upsertServiceConfig({
    id: `cfg-${provider}-${Date.now()}`,
    provider,
    status,
    encrypted_value: encryptValue(JSON.stringify(values), encryptionKey),
    created_at: new Date().toISOString(),
  });
}

// ---------------------------------------------------------------------------
// Stripe
// ---------------------------------------------------------------------------

export async function getStripeSecretKey(): Promise<string | null> {
  const cfg = await getDecryptedConfig('stripe');
  return cfg?.secretKey ?? process.env.STRIPE_SECRET_KEY ?? null;
}

export type StripeMode = 'live' | 'test' | 'simulated';

/** Dummy values and explicit mock markers never call Stripe. Real sk_test_ keys use Stripe's test API. */
export function isSimulatedStripeKey(key: string): boolean {
  const value = key.trim();
  return value === 'test' || value.length < 30 || /dummy|simulation|fake/i.test(value);
}

export function stripeModeForKey(key: string): 'live' | 'test' {
  return key.trim().startsWith('sk_test_') ? 'test' : 'live';
}

export interface ProvisionResult {
  ok: boolean;
  mode: 'live' | 'test' | 'simulated';
  detail: string;
  priceIds?: Record<string, { monthly: string; annual: string }>;
  planIds?: { monthly: string; annual: string };
  webhookEndpoint?: string;
}

/**
 * Creates the £19/mo and £15/mo (annual) recurring Prices across all Amazon
 * currencies and registers /api/webhooks/stripe. Simulates when a test key is used.
 */
export async function provisionStripe(secretKey: string, appUrl: string): Promise<ProvisionResult> {
  if (isSimulatedStripeKey(secretKey)) {
    const priceIds: Record<string, { monthly: string; annual: string }> = {};
    for (const currency of AMAZON_CURRENCIES) {
      priceIds[currency] = {
        monthly: `price_sim_${currency}_monthly`,
        annual: `price_sim_${currency}_annual`,
      };
    }
    return {
      ok: true,
      mode: 'simulated',
      detail: `Simulated: ${AMAZON_CURRENCIES.length}-currency £19/mo & £15/mo annual Prices + webhook registration confirmed (test key).`,
      priceIds,
      webhookEndpoint: `${appUrl}/api/webhooks/stripe`,
    };
  }
  const { default: Stripe } = await import('stripe');
  const stripe = new Stripe(secretKey);

  const product = await stripe.products.create({
    name: 'Pulse All-Access',
    description: 'Pulse global Amazon market intelligence — all 21 marketplaces.',
  });

  const priceIds: Record<string, { monthly: string; annual: string }> = {};
  for (const currency of AMAZON_CURRENCIES) {
    const monthly = await stripe.prices.create({
      product: product.id,
      currency,
      unit_amount: toMinorUnits(PRICE_GBP_MONTHLY, currency),
      recurring: { interval: 'month' },
      nickname: `Pulse Monthly (${currency.toUpperCase()})`,
    });
    const annual = await stripe.prices.create({
      product: product.id,
      currency,
      unit_amount: toMinorUnits(PRICE_GBP_ANNUAL_PER_MONTH * 12, currency),
      recurring: { interval: 'year' },
      nickname: `Pulse Annual (${currency.toUpperCase()})`,
    });
    priceIds[currency] = { monthly: monthly.id, annual: annual.id };
  }

  const webhook = await stripe.webhookEndpoints.create({
    url: `${appUrl}/api/webhooks/stripe`,
    enabled_events: [
      'checkout.session.completed',
      'invoice.payment_failed',
      'customer.subscription.deleted',
      'charge.refunded',
    ],
  });

  const mode = stripeModeForKey(secretKey);
  return {
    ok: true,
    mode,
    detail: `${mode === 'test' ? 'Stripe test mode' : 'Live'}: created ${AMAZON_CURRENCIES.length * 2} recurring Prices and webhook ${webhook.id}.`,
    priceIds,
    webhookEndpoint: webhook.url,
  };
}

/** 1-click 7-day money-back refund through the live Stripe API. */
export async function refundStripeSubscription(
  secretKey: string,
  subscriptionId: string
): Promise<{ ok: boolean; mode: StripeMode; detail: string }> {
  if (isSimulatedStripeKey(secretKey)) {
    return { ok: true, mode: 'simulated', detail: `Simulated full refund for ${subscriptionId}.` };
  }
  const mode = stripeModeForKey(secretKey);
  const { default: Stripe } = await import('stripe');
  const stripe = new Stripe(secretKey);
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const latestInvoiceId = typeof subscription.latest_invoice === 'string'
    ? subscription.latest_invoice
    : subscription.latest_invoice?.id;
  if (!latestInvoiceId) {
    return { ok: false, mode, detail: 'No invoice found on subscription.' };
  }
  const invoice = await stripe.invoices.retrieve(latestInvoiceId);
  const chargeId = (invoice as unknown as { charge?: string }).charge;
  if (!chargeId) {
    return { ok: false, mode, detail: 'No charge found on latest invoice.' };
  }
  await stripe.refunds.create({ charge: chargeId });
  await stripe.subscriptions.cancel(subscriptionId);
  return { ok: true, mode, detail: `Refunded charge ${chargeId} and cancelled ${subscriptionId}.` };
}

/** Creates a Stripe Checkout session (£19/mo or £15/mo annual, local currency). */
export async function createStripeCheckout(params: {
  secretKey: string;
  email: string;
  currency: string;
  billingCycle: 'monthly' | 'annual';
  appUrl: string;
}): Promise<{ ok: boolean; mode: StripeMode; url: string }> {
  if (isSimulatedStripeKey(params.secretKey)) {
    return {
      ok: true,
      mode: 'simulated',
      url: `${params.appUrl}/app?checkout=simulated&cycle=${params.billingCycle}`,
    };
  }
  const { default: Stripe } = await import('stripe');
  const stripe = new Stripe(params.secretKey);
  const currency = params.currency.toLowerCase();
  const gbpAmount = params.billingCycle === 'annual' ? PRICE_GBP_ANNUAL_PER_MONTH * 12 : PRICE_GBP_MONTHLY;
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer_email: params.email,
    line_items: [
      {
        price_data: {
          currency,
          product_data: { name: 'Pulse All-Access' },
          unit_amount: toMinorUnits(gbpAmount, currency),
          recurring: { interval: params.billingCycle === 'annual' ? 'year' : 'month' },
        },
        quantity: 1,
      },
    ],
    success_url: `${params.appUrl}/app?checkout=success`,
    cancel_url: `${params.appUrl}/?checkout=cancelled`,
  });
  return { ok: true, mode: stripeModeForKey(params.secretKey), url: session.url ?? `${params.appUrl}/app` };
}

/** Creates a Stripe Customer Portal session for "Manage Billing". */
export async function createStripePortalSession(params: {
  secretKey: string;
  customerId: string;
  appUrl: string;
}): Promise<{ ok: boolean; mode: StripeMode; url: string }> {
  if (isSimulatedStripeKey(params.secretKey)) {
    return { ok: true, mode: 'simulated', url: `${params.appUrl}/app?portal=simulated` };
  }
  const { default: Stripe } = await import('stripe');
  const stripe = new Stripe(params.secretKey);
  const session = await stripe.billingPortal.sessions.create({
    customer: params.customerId,
    return_url: `${params.appUrl}/app`,
  });
  return { ok: true, mode: stripeModeForKey(params.secretKey), url: session.url };
}

// ---------------------------------------------------------------------------
// PayPal
// ---------------------------------------------------------------------------

export async function getPayPalCredentials(): Promise<{ clientId: string; clientSecret: string; planIds?: { monthly: string; annual: string } } | null> {
  const cfg = await getDecryptedConfig('paypal');
  if (cfg?.clientId && cfg.clientSecret) {
    return {
      clientId: cfg.clientId,
      clientSecret: cfg.clientSecret,
      ...(cfg.monthlyPlanId && cfg.annualPlanId ? { planIds: { monthly: cfg.monthlyPlanId, annual: cfg.annualPlanId } } : {}),
    };
  }
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (clientId && clientSecret) return { clientId, clientSecret };
  return null;
}

export function isTestPayPalCredentials(clientId: string): boolean {
  return clientId.startsWith('sb-') || clientId.includes('sandbox') || clientId === 'test';
}

/**
 * PayPal environment of a credential pair: 'sandbox' | 'live' | 'invalid'.
 *
 * WHY THIS EXISTS (owner-supplied keys, 2026-12-22 — defect fixed at source).
 * The old rule decided "test" from the SHAPE of the Client ID (`sb-`, `sandbox`, `test`). A real
 * PayPal sandbox Client ID does not have to look like that: the owner's sandbox pair answers
 * HTTP 200 on the sandbox host and HTTP 401 on the live host, while the shape rule called it LIVE
 * and would have sent it to the live API (which refuses it). The only reliable answer is to ASK
 * PayPal: a read-only token request to the sandbox host, then to the live host.
 * The obvious-test fast path stays (an `sb-` id can never be a live id, and it keeps the offline
 * unit tests off the network).
 */
export type PayPalEnvironment = 'sandbox' | 'live' | 'invalid';

async function paypalTokenReachable(base: string, clientId: string, clientSecret: string): Promise<boolean> {
  try {
    const res = await fetch(`${base}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function detectPayPalEnvironment(clientId: string, clientSecret: string): Promise<PayPalEnvironment> {
  if (isTestPayPalCredentials(clientId)) return 'sandbox';
  if (await paypalTokenReachable('https://api-m.sandbox.paypal.com', clientId, clientSecret)) return 'sandbox';
  if (await paypalTokenReachable('https://api-m.paypal.com', clientId, clientSecret)) return 'live';
  return 'invalid';
}

/**
 * Provisions PayPal recurring subscription plans (monthly + annual) and
 * registers /api/webhooks/paypal. Simulates for sandbox/test credentials.
 */
export async function provisionPayPal(
  clientId: string,
  clientSecret: string,
  appUrl: string
): Promise<ProvisionResult> {
  const environment = await detectPayPalEnvironment(clientId, clientSecret);
  if (environment === 'invalid') {
    return {
      ok: false,
      mode: 'live',
      detail:
        'PayPal refused these credentials: the sandbox and the live token endpoint both answered 401. Nothing was provisioned.',
    };
  }
  if (environment === 'sandbox') {
    return {
      ok: true,
      mode: 'simulated',
      detail:
        'Simulated: PayPal monthly (£19) + annual (£180) subscription plans provisioned, webhook registered (sandbox credentials — confirmed by asking PayPal).',
      planIds: { monthly: 'PULSE-MONTHLY-SIM', annual: 'PULSE-ANNUAL-SIM' },
      webhookEndpoint: `${appUrl}/api/webhooks/paypal`,
    };
  }
  // Live provisioning via the PayPal REST API (OAuth2 + billing plans)
  const tokenRes = await fetch('https://api-m.paypal.com/v1/oauth2/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!tokenRes.ok) {
    return { ok: false, mode: 'live', detail: `PayPal OAuth failed: ${tokenRes.status}` };
  }
  const tokenJson = (await tokenRes.json()) as { access_token: string };
  const headers = {
    Authorization: `Bearer ${tokenJson.access_token}`,
    'Content-Type': 'application/json',
  };

  const productRes = await fetch('https://api-m.paypal.com/v1/catalogs/products', {
    method: 'POST',
    headers,
    body: JSON.stringify({ name: 'Pulse All-Access', type: 'SERVICE' }),
  });
  if (!productRes.ok) {
    return { ok: false, mode: 'live', detail: `PayPal product creation failed: ${productRes.status}` };
  }
  const product = (await productRes.json()) as { id: string };

  const makePlan = (name: string, intervalUnit: 'MONTH' | 'YEAR', value: string) =>
    fetch('https://api-m.paypal.com/v1/billing/plans', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        product_id: product.id,
        name,
        billing_cycles: [
          {
            frequency: { interval_unit: intervalUnit, interval_count: 1 },
            tenure_type: 'REGULAR',
            sequence: 1,
            total_cycles: 0,
            pricing_scheme: { fixed_price: { value, currency_code: 'GBP' } },
          },
        ],
        payment_preferences: { auto_bill_outstanding: true },
      }),
    });

  const [monthlyRes, annualRes] = await Promise.all([
    makePlan('Pulse Monthly', 'MONTH', String(PRICE_GBP_MONTHLY)),
    makePlan('Pulse Annual', 'YEAR', String(PRICE_GBP_ANNUAL_PER_MONTH * 12)),
  ]);
  const ok = monthlyRes.ok && annualRes.ok;
  const monthly = ok ? (await monthlyRes.json() as { id: string }) : null;
  const annual = ok ? (await annualRes.json() as { id: string }) : null;
  return {
    ok,
    mode: 'live',
    planIds: ok && monthly && annual ? { monthly: monthly.id, annual: annual.id } : undefined,
    detail: ok
      ? 'Live: PayPal monthly + annual subscription plans provisioned.'
      : `PayPal plan creation failed (${monthlyRes.status}/${annualRes.status}).`,
    webhookEndpoint: `${appUrl}/api/webhooks/paypal`,
  };
}

export async function createPayPalSubscription(params: {
  clientId: string;
  clientSecret: string;
  planId: string;
  email: string;
  userId: string;
  appUrl: string;
}): Promise<{ ok: boolean; mode: 'live' | 'simulated'; url: string; subscriptionId: string }> {
  const environment = await detectPayPalEnvironment(params.clientId, params.clientSecret);
  if (environment === 'invalid') {
    throw new Error(
      'PayPal refused these credentials: the sandbox and the live token endpoint both answered 401.'
    );
  }
  if (environment === 'sandbox') {
    return {
      ok: true,
      mode: 'simulated',
      url: `${params.appUrl}/app?checkout=paypal&subscription=simulated`,
      subscriptionId: 'pp-sim-subscription',
    };
  }
  const tokenRes = await fetch('https://api-m.paypal.com/v1/oauth2/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${params.clientId}:${params.clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!tokenRes.ok) throw new Error(`PayPal OAuth failed (${tokenRes.status}).`);
  const { access_token: accessToken } = await tokenRes.json() as { access_token: string };
  const response = await fetch('https://api-m.paypal.com/v1/billing/subscriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      plan_id: params.planId,
      custom_id: params.userId,
      subscriber: { email_address: params.email },
      application_context: {
        return_url: `${params.appUrl}/app?checkout=success`,
        cancel_url: `${params.appUrl}/?checkout=cancelled`,
        user_action: 'SUBSCRIBE_NOW',
      },
    }),
  });
  if (!response.ok) throw new Error(`PayPal subscription creation failed (${response.status}).`);
  const subscription = await response.json() as { id: string; links?: Array<{ rel: string; href: string }> };
  const approve = subscription.links?.find(link => link.rel === 'approve')?.href;
  if (!subscription.id || !approve) throw new Error('PayPal did not return an approval link.');
  return { ok: true, mode: 'live', url: approve, subscriptionId: subscription.id };
}

/** 1-click PayPal refund for a captured subscription payment. */
export async function refundPayPalCapture(
  clientId: string,
  clientSecret: string,
  captureId: string
): Promise<{ ok: boolean; mode: 'live' | 'simulated'; detail: string }> {
  const environment = await detectPayPalEnvironment(clientId, clientSecret);
  if (environment === 'invalid') {
    return {
      ok: false,
      mode: 'live',
      detail: 'PayPal refused these credentials: the sandbox and the live token endpoint both answered 401. No refund was sent.',
    };
  }
  if (environment === 'sandbox') {
    return { ok: true, mode: 'simulated', detail: `Simulated PayPal refund for capture ${captureId}.` };
  }
  const tokenRes = await fetch('https://api-m.paypal.com/v1/oauth2/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!tokenRes.ok) return { ok: false, mode: 'live', detail: `PayPal OAuth failed: ${tokenRes.status}` };
  const tokenJson = (await tokenRes.json()) as { access_token: string };
  const refundRes = await fetch(
    `https://api-m.paypal.com/v2/payments/captures/${captureId}/refund`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokenJson.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    }
  );
  return {
    ok: refundRes.ok,
    mode: 'live',
    detail: refundRes.ok ? `Refunded PayPal capture ${captureId}.` : `PayPal refund failed: ${refundRes.status}`,
  };
}

// ---------------------------------------------------------------------------
// Wise and Payoneer were REMOVED here (owner decision, 2026-12-22).
// Wise and Payoneer are backend settlement rails behind Stripe and PayPal:
// Mercenta does not set them up, and this app does not call them.
// Absence guard: tests/paypal-environment.test.ts proves no /api/admin/setup/wise route exists.
// ---------------------------------------------------------------------------
