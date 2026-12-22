import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type UserPlan = 'all-access' | 'partner-free' | 'free';
export type BillingCycle = 'monthly' | 'annual';
export type PaymentMethod = 'stripe' | 'paypal' | 'partner' | 'google';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  plan: UserPlan;
  billingCycle?: BillingCycle;
  paymentMethod?: PaymentMethod;
  localPriceLabel?: string;
  checkoutRef?: string;
  alertOptIn: boolean;
  organization?: string;
  signedInAt: string;
}

const AUTH_STORAGE_KEY = 'pulse_auth_session_v1';

let clientPromise: Promise<SupabaseClient> | undefined;
function authClient() {
  return clientPromise ??= (async () => {
    const response = await fetch('/api/auth/config');
    if (!response.ok) throw new Error('Verified sign-in is unavailable.');
    const { url, key } = await response.json();
    return createClient(url, key);
  })().catch(error => { clientPromise = undefined; throw error; });
}

export async function verifiedSeller(email: string, password: string, name?: string, alertOptIn = false): Promise<AuthUser | null> {
  const client = await authClient();
  if (name !== undefined) {
    const { error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
    if (error) throw new Error('Could not create your account.');
    return null;
  }
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) throw new Error('Check your password and confirm your email before signing in.');
  return loadVerifiedSession(alertOptIn);
}

export async function loadVerifiedSession(alertOptIn = false): Promise<AuthUser | null> {
  const client = await authClient();
  const { data: { session } } = await client.auth.getSession();
  if (!session) return null;
  const headers = { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' };
  const response = await fetch('/api/auth/signup', { method: 'POST', headers, body: JSON.stringify({ alertOptIn }) });
  if (!response.ok) throw new Error('Could not load your verified account.');
  const { subscriber } = await response.json() as { subscriber: BackendSubscriber };
  if (subscriber.status === 'suspended') throw new Error('This account is suspended.');
  return {
    id: subscriber.id,
    email: subscriber.email,
    name: subscriber.full_name || subscriber.email.split('@')[0],
    plan: subscriber.access_tier === 'brand_partner' ? 'partner-free' : subscriber.access_tier === 'all_access' ? 'all-access' : 'free',
    alertOptIn: subscriber.email_alerts_opt_in,
    signedInAt: session.user.last_sign_in_at ?? session.user.created_at,
  };
}

export async function verifiedGoogleSignIn() {
  const client = await authClient();
  const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
  if (error) throw new Error('Google sign-in is unavailable.');
}

async function verifiedRequestHeaders() {
  const client = await authClient();
  const { data: { session } } = await client.auth.getSession();
  if (!session) throw new Error('Sign in before managing billing.');
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` };
}

function persistSession(user: AuthUser | null): void {
  try {
    if (!user) window.localStorage.removeItem(AUTH_STORAGE_KEY);
    else window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage issues
  }
}

export function loadAuthSession(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { email?: string; plan?: string };
    // Reject and purge any legacy demo bypass sessions
    if (
      parsed &&
      typeof parsed.email === 'string' &&
      (parsed.plan === 'all-access' || parsed.plan === 'partner-free')
    ) {
      return parsed as AuthUser;
    }
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore malformed data
  }
  return null;
}

export function completeSellerCheckout(params: {
  name: string;
  email: string;
  billingCycle: BillingCycle;
  paymentMethod: 'stripe' | 'paypal';
  localPriceLabel: string;
  alertOptIn: boolean;
}): AuthUser {
  const user: AuthUser = {
    id: `usr-${Date.now()}`,
    name: params.name.trim() || params.email.split('@')[0] || 'Seller Account',
    email: params.email.trim().toLowerCase(),
    plan: 'all-access',
    billingCycle: params.billingCycle,
    paymentMethod: params.paymentMethod,
    localPriceLabel: params.localPriceLabel,
    checkoutRef: `PLS-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    alertOptIn: params.alertOptIn,
    signedInAt: new Date().toISOString(),
  };
  persistSession(user);
  return user;
}

export function signInSeller(params: { email: string; alertOptIn: boolean }): AuthUser {
  const cleanEmail = params.email.trim().toLowerCase();
  const displayName = cleanEmail.split('@')[0].replace(/[._-]+/g, ' ');
  const user: AuthUser = {
    id: `usr-${Date.now()}`,
    name: displayName.charAt(0).toUpperCase() + displayName.slice(1),
    email: cleanEmail,
    plan: 'all-access',
    billingCycle: 'annual',
    paymentMethod: 'stripe',
    alertOptIn: params.alertOptIn,
    signedInAt: new Date().toISOString(),
  };
  persistSession(user);
  return user;
}

export function signInWithGoogle(alertOptIn: boolean): AuthUser {
  const user: AuthUser = {
    id: `ggl-${Date.now()}`,
    name: 'Alex Morgan',
    email: 'alex.morgan@brandgrowth.co.uk',
    plan: 'all-access',
    billingCycle: 'annual',
    paymentMethod: 'google',
    alertOptIn,
    signedInAt: new Date().toISOString(),
  };
  persistSession(user);
  return user;
}

export function signInMercentaPartner(): AuthUser {
  const user: AuthUser = {
    id: 'partner-mercenta-01',
    name: 'Mercenta Brand Partner',
    email: 'partner@mercenta.co.uk',
    plan: 'partner-free',
    paymentMethod: 'partner',
    organization: 'Mercenta Partners Network',
    alertOptIn: true,
    signedInAt: new Date().toISOString(),
  };
  persistSession(user);
  return user;
}

export function signOut(): void {
  persistSession(null);
  void clientPromise?.then(client => client.auth.signOut({ scope: 'local' })).catch(() => undefined);
}

// ---------------------------------------------------------------------------
// Backend /api/auth/* and /api/billing/* wiring
// ---------------------------------------------------------------------------

interface BackendSubscriber {
  id: string;
  email: string;
  full_name: string | null;
  access_tier: 'all_access' | 'brand_partner' | 'open_source_free';
  billing_cycle: 'monthly' | 'annual';
  payment_provider: 'stripe' | 'paypal' | 'none';
  status: string;
  guarantee_expires_at: string | null;
  email_alerts_opt_in: boolean;
}

/**
 * Registers the account with the backend (Step 1 of the 2-step onboarding).
 * Fire-and-forget safe: local session still works when the API is unreachable.
 */
export async function registerWithBackend(params: {
  email: string;
  fullName?: string;
  authProvider?: 'email' | 'google' | 'mercenta_partner';
  currency?: string;
  marketplace?: string;
  locale?: string;
  alertOptIn?: boolean;
}): Promise<BackendSubscriber | null> {
  try {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { subscriber: BackendSubscriber };
    return json.subscriber;
  } catch {
    return null;
  }
}

/**
 * Starts Step 2 checkout (Stripe Checkout or PayPal Subscription) through
 * the backend, which applies the 7-day guarantee window. Returns the
 * provider redirect URL, or null when the API is unreachable.
 */
export async function startBackendCheckout(params: {
  email: string;
  billingCycle: BillingCycle;
  currency?: string;
  provider: 'stripe' | 'paypal';
}): Promise<{ url: string; mode: 'live' | 'simulated'; guaranteeExpiresAt?: string } | null> {
  try {
    const res = await fetch('/api/billing/checkout', {
      method: 'POST',
      headers: await verifiedRequestHeaders(),
      body: JSON.stringify(params),
    });
    if (!res.ok) return null;
    return (await res.json()) as { url: string; mode: 'live' | 'simulated'; guaranteeExpiresAt?: string };
  } catch {
    return null;
  }
}

/**
 * Opens "Manage Billing": the Stripe Customer Portal or the PayPal
 * subscription management page, depending on the subscriber's provider.
 */
export async function openManageBilling(email: string): Promise<string | null> {
  try {
    const res = await fetch('/api/billing/portal', {
      method: 'POST',
      headers: await verifiedRequestHeaders(),
      body: JSON.stringify({ email }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { url: string };
    return json.url;
  } catch {
    return null;
  }
}
