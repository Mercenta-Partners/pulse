export type UserPlan = 'all-access' | 'partner-free';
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
}
