import { useEffect, useState, type FormEvent } from 'react';
import { getMarketplaceMeta, type Marketplace } from '../services/apiService.ts';
import {
  startBackendCheckout,
  verifiedSeller,
  verifiedGoogleSignIn,
  type AuthUser,
  type BillingCycle,
} from '../services/authService.ts';
import type { UiStrings } from '../services/i18nService.ts';
import { MERCENTA_ASSETS } from '../theme/mercentaTheme.ts';

interface AuthModalProps {
  visible: boolean;
  initialTab?: 'seller' | 'partner';
  initialMode?: 'signin' | 'signup';
  pendingQuery?: string;
  billingCycle: BillingCycle;
  onBillingCycleChange: (cycle: BillingCycle) => void;
  marketplace: Marketplace;
  strings: UiStrings;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

interface DraftAccount {
  name: string;
  email: string;
  method: 'email' | 'google';
  alertOptIn: boolean;
}

export default function AuthModal({
  visible,
  initialTab = 'seller',
  initialMode = 'signup',
  pendingQuery = '',
  billingCycle,
  onBillingCycleChange,
  marketplace,
  strings,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [tab, setTab] = useState<'seller' | 'partner'>(initialTab);
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [step, setStep] = useState<'credentials' | 'plan' | 'confirmed'>('credentials');
  const [draftAccount, setDraftAccount] = useState<DraftAccount | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [alertOptIn, setAlertOptIn] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmedUser, setConfirmedUser] = useState<AuthUser | null>(null);

  const meta = getMarketplaceMeta(marketplace);
  const activePrice = billingCycle === 'annual' ? meta.annualPriceLabel : meta.monthlyPriceLabel;
  const activePriceLabel =
    billingCycle === 'annual'
      ? `${meta.annualPriceLabel}/mo (${meta.annualTotalLabel})`
      : `${meta.monthlyPriceLabel}/mo`;

  useEffect(() => {
    if (visible) {
      setTab(initialTab);
      setMode(initialMode);
      setStep('credentials');
      setDraftAccount(null);
      setError(null);
      setConfirmedUser(null);
    }
  }, [visible, initialTab, initialMode]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible, onClose]);

  if (!visible) return null;

  const handleStepOneSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Please enter a password (at least 4 characters).');
      return;
    }

    try {
      const user = await verifiedSeller(email.trim(), password, mode === 'signup' ? name.trim() : undefined, alertOptIn);
      if (user) onAuthenticated(user);
      else {
        setMode('signin');
        setError('Check your inbox to confirm your email, then sign in.');
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Sign-in failed.');
    }
  };

  const handleGoogleContinue = async () => {
    setError(null);
    try {
      await verifiedGoogleSignIn();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Google sign-in failed.');
    }
  };

  const handleActivatePlan = async (method: 'stripe' | 'paypal') => {
    if (!draftAccount) return;
    setError(null);
    try {
      const result = await startBackendCheckout({
        email: draftAccount.email,
        billingCycle,
        provider: method,
      });
      if (!result?.url) throw new Error('Checkout is unavailable. No charge was made.');
      window.location.assign(result.url);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Checkout is unavailable. No charge was made.');
    }
  };

  const handleBackToCredentials = () => {
    setError(null);
    setStep('credentials');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pulse-auth-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        background: 'rgba(0, 0, 0, 0.82)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 468,
          background: '#0F0F0F',
          border: '1px solid #262626',
          borderRadius: 16,
          padding: 28,
          color: '#FFFFFF',
          boxShadow: '0 32px 96px rgba(0, 0, 0, 0.78)',
          fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
        }}
      >
        {/* Dedicated Pulse Header Logo */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src={MERCENTA_ASSETS.pulseLogoDarkBg}
              alt="Pulse by Mercenta"
              style={{
                height: 26,
                width: 'auto',
                objectFit: 'contain',
                display: 'block',
                flexShrink: 0,
              }}
            />
            <span
              id="pulse-auth-title"
              style={{
                position: 'absolute',
                width: 1,
                height: 1,
                padding: 0,
                margin: -1,
                overflow: 'hidden',
                clip: 'rect(0, 0, 0, 0)',
                whiteSpace: 'nowrap',
                border: 0,
              }}
            >
              Pulse by Mercenta Account
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              background: '#000000',
              border: '1px solid #262626',
              color: '#A3A3A3',
              borderRadius: 8,
              width: 32,
              height: 32,
              cursor: 'pointer',
              fontSize: 18,
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>

        {pendingQuery.trim() && step !== 'confirmed' && (
          <div
            style={{
              fontSize: 12,
              color: '#D4D4D4',
              background: '#000000',
              border: '1px solid #262626',
              borderRadius: 8,
              padding: '9px 12px',
              marginBottom: 16,
            }}
          >
            {step === 'plan' ? 'Almost there — activate Pulse to open ' : 'Sign in or create an account to analyze '}
            <strong style={{ color: '#FF6B00', fontFamily: 'monospace' }}>{pendingQuery.trim()}</strong>.
          </div>
        )}

        {step === 'confirmed' && confirmedUser ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                background: '#000000',
                border: '1px solid #FF6B00',
                borderRadius: 12,
                padding: 20,
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  color: '#FF6B00',
                  textTransform: 'uppercase',
                  marginBottom: 8,
                }}
              >
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#FF6B00' }} />
                Plan Activated
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>
                Welcome to Pulse, {confirmedUser.name}
              </div>
              <div style={{ fontSize: 13, color: '#A3A3A3', marginBottom: 14 }}>
                {pendingQuery.trim()
                  ? `Ready to open your analysis for ${pendingQuery.trim()}.`
                  : 'Your All-Access workspace is ready.'}
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 10,
                  borderTop: '1px solid #262626',
                  paddingTop: 14,
                  fontSize: 13,
                }}
              >
                <div>
                  <div style={{ color: '#A3A3A3', fontSize: 11 }}>Plan</div>
                  <div style={{ fontWeight: 600 }}>All-Access ({confirmedUser.billingCycle})</div>
                </div>
                <div>
                  <div style={{ color: '#A3A3A3', fontSize: 11 }}>Localized Rate</div>
                  <div style={{ fontWeight: 600 }}>{confirmedUser.localPriceLabel}</div>
                </div>
                <div>
                  <div style={{ color: '#A3A3A3', fontSize: 11 }}>Payment Method</div>
                  <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>
                    {confirmedUser.paymentMethod === 'paypal' ? 'PayPal' : 'Stripe (Cards / Wallet)'}
                  </div>
                </div>
                <div>
                  <div style={{ color: '#A3A3A3', fontSize: 11 }}>Reference</div>
                  <div style={{ fontWeight: 600, fontFamily: 'monospace' }}>{confirmedUser.checkoutRef}</div>
                </div>
              </div>
            </div>

            <div style={{ fontSize: 12, color: '#A3A3A3', textAlign: 'center' }}>
              Protected by our <strong style={{ color: '#FFFFFF' }}>{strings.guaranteeBadge}</strong> · {meta.country} ({meta.currencyCode})
            </div>

            <button
              type="button"
              onClick={() => onAuthenticated(confirmedUser)}
              style={{
                padding: '13px 16px',
                background: '#FF6B00',
                color: '#000000',
                fontWeight: 700,
                fontSize: 14,
                border: 'none',
                borderRadius: 10,
                cursor: 'pointer',
              }}
            >
              Launch Pulse Workspace →
            </button>
          </div>
        ) : step === 'plan' && draftAccount ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  color: '#FF6B00',
                  textTransform: 'uppercase',
                  marginBottom: 6,
                }}
              >
                Step 2 of 2
              </div>
              <h2 style={{ fontSize: 21, fontWeight: 800, letterSpacing: '-0.025em', margin: '0 0 4px' }}>
                Activate Your All-Access Plan
              </h2>
              <div style={{ fontSize: 13, color: '#A3A3A3' }}>
                Account ready for <strong style={{ color: '#FFFFFF' }}>{draftAccount.name}</strong> ({draftAccount.email})
              </div>
            </div>

            {/* Monthly / Annual Billing Toggle */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 6,
                background: '#000000',
                border: '1px solid #262626',
                borderRadius: 10,
                padding: 4,
              }}
            >
              <button
                type="button"
                onClick={() => onBillingCycleChange('monthly')}
                style={{
                  padding: '9px 10px',
                  borderRadius: 7,
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: billingCycle === 'monthly' ? '#1F1F1F' : 'transparent',
                  color: billingCycle === 'monthly' ? '#FFFFFF' : '#A3A3A3',
                }}
              >
                {strings.monthlyLabel} · {meta.monthlyPriceLabel}/mo
              </button>
              <button
                type="button"
                onClick={() => onBillingCycleChange('annual')}
                style={{
                  padding: '9px 10px',
                  borderRadius: 7,
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: billingCycle === 'annual' ? '#1F1F1F' : 'transparent',
                  color: billingCycle === 'annual' ? '#FF6B00' : '#A3A3A3',
                }}
              >
                Annual · {meta.annualPriceLabel}/mo (−21%)
              </button>
            </div>

            {/* Localized Price & Guarantee Summary */}
            <div
              style={{
                background: '#000000',
                border: '1px solid #262626',
                borderRadius: 12,
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 12, color: '#A3A3A3', marginBottom: 2 }}>
                    Pulse All-Access · {meta.country} ({meta.currencyCode})
                  </div>
                  <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-0.03em' }}>
                    {activePrice}
                    <span style={{ fontSize: 14, fontWeight: 500, color: '#A3A3A3' }}> / month</span>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#000000',
                    background: '#FF6B00',
                    borderRadius: 6,
                    padding: '4px 8px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  21 Markets
                </span>
              </div>

              <div style={{ fontSize: 12, color: '#A3A3A3' }}>
                {billingCycle === 'annual'
                  ? `Billed annually at ${meta.annualTotalLabel}. Cancel anytime.`
                  : 'Billed monthly. Cancel anytime with no lock-in.'}
              </div>

              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  alignSelf: 'flex-start',
                  background: '#141414',
                  border: '1px solid #2E2E2E',
                  borderRadius: 6,
                  padding: '5px 10px',
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#FFFFFF',
                }}
              >
                <span style={{ color: '#FF6B00' }}>✓</span>
                {strings.guaranteeBadge}
              </div>
            </div>

            {/* Checkout Action Buttons (Stripe / PayPal — Step 2 only) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                onClick={() => handleActivatePlan('stripe')}
                style={{
                  padding: '13px 16px',
                  background: '#FF6B00',
                  color: '#000000',
                  fontWeight: 800,
                  fontSize: 14,
                  border: 'none',
                  borderRadius: 9,
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>Pay with Stripe</span>
                <span style={{ fontSize: 12, fontWeight: 600 }}>Cards, Apple / Google Pay →</span>
              </button>

              <button
                type="button"
                onClick={() => handleActivatePlan('paypal')}
                style={{
                  padding: '12px 16px',
                  background: '#000000',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: 14,
                  border: '1px solid #3A3A3A',
                  borderRadius: 9,
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>Pay with PayPal</span>
                <span style={{ fontSize: 12, color: '#A3A3A3', fontWeight: 500 }}>Express &amp; Local Bank →</span>
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                onClick={handleBackToCredentials}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#A3A3A3',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                ← Back to account details
              </button>
              <span style={{ fontSize: 11, color: '#737373' }}>Simulated checkout · No charge</span>
            </div>
          </div>
        ) : (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 4,
                background: '#000000',
                padding: 4,
                borderRadius: 10,
                marginBottom: 20,
                border: '1px solid #262626',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setTab('seller');
                  setError(null);
                }}
                style={{
                  padding: '9px 12px',
                  borderRadius: 7,
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: 13,
                  background: tab === 'seller' ? '#FF6B00' : 'transparent',
                  color: tab === 'seller' ? '#000000' : '#A3A3A3',
                }}
              >
                Sellers &amp; Agencies
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('partner');
                  setError(null);
                }}
                style={{
                  padding: '9px 12px',
                  borderRadius: 7,
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: 13,
                  background: tab === 'partner' ? '#FF6B00' : 'transparent',
                  color: tab === 'partner' ? '#000000' : '#A3A3A3',
                }}
              >
                Mercenta Partners
              </button>
            </div>

            {tab === 'seller' ? (
              <form onSubmit={handleStepOneSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#FFFFFF' }}>
                    {mode === 'signup' ? 'Create your account' : 'Sign in to Pulse'}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMode(mode === 'signup' ? 'signin' : 'signup');
                      setError(null);
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#FF6B00',
                      cursor: 'pointer',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {mode === 'signup' ? 'Have an account? Sign In' : 'Need an account? Sign Up'}
                  </button>
                </div>

                {mode === 'signup' && (
                  <input
                    type="text"
                    placeholder="Full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={{
                      background: '#000000',
                      border: '1px solid #262626',
                      borderRadius: 8,
                      padding: '11px 12px',
                      color: '#FFFFFF',
                      fontSize: 14,
                      outline: 'none',
                    }}
                  />
                )}

                <input
                  type="email"
                  placeholder="Work email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{
                    background: '#000000',
                    border: '1px solid #262626',
                    borderRadius: 8,
                    padding: '11px 12px',
                    color: '#FFFFFF',
                    fontSize: 14,
                    outline: 'none',
                  }}
                />

                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{
                    background: '#000000',
                    border: '1px solid #262626',
                    borderRadius: 8,
                    padding: '11px 12px',
                    color: '#FFFFFF',
                    fontSize: 14,
                    outline: 'none',
                  }}
                />

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 9,
                    fontSize: 12,
                    color: '#A3A3A3',
                    cursor: 'pointer',
                    marginTop: 2,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={alertOptIn}
                    onChange={(e) => setAlertOptIn(e.target.checked)}
                    style={{ accentColor: '#FF6B00', marginTop: 2 }}
                  />
                  <span>Send me automated Buy Box &amp; Price Drop email alerts for my tracked ASINs.</span>
                </label>

                {error && (
                  <div
                    style={{
                      fontSize: 12,
                      color: '#FFFFFF',
                      background: 'rgba(255,107,0,0.16)',
                      border: '1px solid #FF6B00',
                      borderRadius: 8,
                      padding: '8px 10px',
                    }}
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  style={{
                    marginTop: 4,
                    padding: '12px 16px',
                    background: '#FF6B00',
                    color: '#000000',
                    fontWeight: 700,
                    fontSize: 14,
                    border: 'none',
                    borderRadius: 8,
                    cursor: 'pointer',
                  }}
                >
                  {mode === 'signup' ? 'Create Account →' : `${strings.signIn} →`}
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '4px 0' }}>
                  <div style={{ flex: 1, height: 1, background: '#262626' }} />
                  <span style={{ fontSize: 11, color: '#737373', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    or
                  </span>
                  <div style={{ flex: 1, height: 1, background: '#262626' }} />
                </div>

                <button
                  type="button"
                  onClick={handleGoogleContinue}
                  style={{
                    padding: '11px 14px',
                    background: '#000000',
                    color: '#FFFFFF',
                    border: '1px solid #262626',
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.5c-.2 1.2-1.5 3.6-5.5 3.6-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3 14.6 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-1.7H12z"
                    />
                  </svg>
                  Continue with Google
                </button>
              </form>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div
                  style={{
                    background: '#000000',
                    border: '1px solid #262626',
                    borderRadius: 10,
                    padding: 18,
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#FF6B00', marginBottom: 6 }}>
                    Mercenta Brand Partners — {meta.symbol}0 Forever
                  </div>
                  <div style={{ fontSize: 13, lineHeight: 1.55, color: '#D4D4D4' }}>
                    Active Mercenta distribution partners receive unrestricted access to all Pulse tools across all 21 global Amazon marketplaces and automated Buy Box alerts via the <strong>Mercenta Partner Portal (mercenta.co.uk)</strong>.
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => window.location.assign('https://app.mercenta.co.uk')}
                  style={{
                    padding: '13px 16px',
                    background: '#FF6B00',
                    color: '#000000',
                    fontWeight: 700,
                    fontSize: 14,
                    border: 'none',
                    borderRadius: 8,
                    cursor: 'pointer',
                  }}
                >
                  Sign in with Mercenta Partner Account (Free Access)
                </button>

                <div style={{ fontSize: 11, color: '#A3A3A3', textAlign: 'center' }}>
                  Opens the Mercenta Partner Portal to sign in.
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
