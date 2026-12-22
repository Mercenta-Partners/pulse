export type IntegrationStatus = 'not-configured' | 'connected';

export interface SpApiSetupState {
  status: IntegrationStatus;
  inheritMercenta: boolean;
  lwaClientId: string;
  lwaClientSecret: string;
  refreshToken: string;
  lastVerifiedAt: string | null;
}

export interface StripeSetupState {
  status: IntegrationStatus;
  secretKey: string;
  pricesCreated: boolean;
  webhooksConfigured: boolean;
  lastVerifiedAt: string | null;
}

export interface PayPalSetupState {
  status: IntegrationStatus;
  clientId: string;
  clientSecret: string;
  plansProvisioned: boolean;
  lastVerifiedAt: string | null;
}

export interface WiseSetupState {
  status: IntegrationStatus;
  apiToken: string;
  balancesLoaded: boolean;
  gbpBalance: number;
  usdBalance: number;
  eurBalance: number;
  payoneerReference: string;
  lastSyncedAt: string | null;
}

export interface EmailEngineSetupState {
  status: IntegrationStatus;
  connected: boolean;
  testEmailAddress: string;
  lastTestSentAt: string | null;
}

export interface SetupWizardState {
  spApi: SpApiSetupState;
  stripe: StripeSetupState;
  paypal: PayPalSetupState;
  wise: WiseSetupState;
  email: EmailEngineSetupState;
}

export type SubscriberStatus =
  | 'Active'
  | '7-Day Guarantee'
  | 'Free Partner'
  | 'Suspended'
  | 'Refunded';

export type SubscriberProvider = 'Stripe' | 'PayPal' | 'Partner';

export interface AdminSubscriber {
  id: string;
  name: string;
  email: string;
  company: string;
  marketplace: string;
  provider: SubscriberProvider;
  billingCycle: 'Monthly' | 'Annual' | 'Partner';
  localCurrency: string;
  localAmountLabel: string;
  gbpMonthlyEquivalent: number;
  ukVatEnabled: boolean;
  status: SubscriberStatus;
  joinedAt: string;
  dailyLookups: number;
}

export interface DistributionLead {
  id: string;
  brandName: string;
  contactName: string;
  email: string;
  source: 'UK 1P Distribution Application' | 'Brand Audit Export';
  category: string;
  activeSkus: number;
  estMonthlySalesGbp: number;
  marketplace: string;
  submittedAt: string;
  status: 'New Lead' | 'Promoted to Partner Onboarding';
}

export interface AdminPreviewState {
  setup: SetupWizardState;
  subscribers: AdminSubscriber[];
  leads: DistributionLead[];
  basePartnerCountOffset: number;
  dailySpApiLookupsBase: number;
}

const STORAGE_KEY = 'pulse_super_admin_preview_v1';

export function createInitialAdminPreviewState(): AdminPreviewState {
  return {
    setup: {
      spApi: {
        status: 'connected',
        inheritMercenta: true,
        lwaClientId: '',
        lwaClientSecret: '',
        refreshToken: '',
        lastVerifiedAt: '2026-12-20 09:14 UTC',
      },
      stripe: {
        status: 'not-configured',
        secretKey: '',
        pricesCreated: false,
        webhooksConfigured: false,
        lastVerifiedAt: null,
      },
      paypal: {
        status: 'not-configured',
        clientId: '',
        clientSecret: '',
        plansProvisioned: false,
        lastVerifiedAt: null,
      },
      wise: {
        status: 'not-configured',
        apiToken: '',
        balancesLoaded: false,
        gbpBalance: 14820.4,
        usdBalance: 9412.85,
        eurBalance: 6280.15,
        payoneerReference: 'PAYO-MER-88412-UK',
        lastSyncedAt: null,
      },
      email: {
        status: 'not-configured',
        connected: false,
        testEmailAddress: 'ops@mercenta.co.uk',
        lastTestSentAt: null,
      },
    },
    subscribers: [
      {
        id: 'sub-01',
        name: 'Hannah Reid',
        email: 'hannah@northfieldhome.co.uk',
        company: 'Northfield Homeware',
        marketplace: 'UK',
        provider: 'Stripe',
        billingCycle: 'Annual',
        localCurrency: 'GBP',
        localAmountLabel: '£15/mo',
        gbpMonthlyEquivalent: 15,
        ukVatEnabled: true,
        status: 'Active',
        joinedAt: '2026-10-12',
        dailyLookups: 412,
      },
      {
        id: 'sub-02',
        name: 'Marcus Weber',
        email: 'm.weber@klingwerk.de',
        company: 'Klingwerk GmbH',
        marketplace: 'DE',
        provider: 'Stripe',
        billingCycle: 'Monthly',
        localCurrency: 'EUR',
        localAmountLabel: '€22/mo',
        gbpMonthlyEquivalent: 19,
        ukVatEnabled: false,
        status: 'Active',
        joinedAt: '2026-11-04',
        dailyLookups: 286,
      },
      {
        id: 'sub-03',
        name: 'Devon Brooks',
        email: 'devon@peaktrailgear.com',
        company: 'Peak Trail Gear',
        marketplace: 'US',
        provider: 'PayPal',
        billingCycle: 'Annual',
        localCurrency: 'USD',
        localAmountLabel: '$19/mo',
        gbpMonthlyEquivalent: 15,
        ukVatEnabled: false,
        status: 'Active',
        joinedAt: '2026-11-18',
        dailyLookups: 530,
      },
      {
        id: 'sub-04',
        name: 'Claire Bennett',
        email: 'claire@brewcraftuk.co.uk',
        company: 'BrewCraft UK',
        marketplace: 'UK',
        provider: 'Partner',
        billingCycle: 'Partner',
        localCurrency: 'GBP',
        localAmountLabel: '£0 (Partner)',
        gbpMonthlyEquivalent: 0,
        ukVatEnabled: true,
        status: 'Free Partner',
        joinedAt: '2026-09-22',
        dailyLookups: 694,
      },
      {
        id: 'sub-05',
        name: 'Kenji Sato',
        email: 'k.sato@harborliving.jp',
        company: 'Harbor Living JP',
        marketplace: 'JP',
        provider: 'Stripe',
        billingCycle: 'Monthly',
        localCurrency: 'JPY',
        localAmountLabel: '¥3,680/mo',
        gbpMonthlyEquivalent: 19,
        ukVatEnabled: false,
        status: '7-Day Guarantee',
        joinedAt: '2026-12-18',
        dailyLookups: 178,
      },
      {
        id: 'sub-06',
        name: 'Sophia Patel',
        email: 'sophia@lumenkitchen.co.uk',
        company: 'Lumen Kitchen Co.',
        marketplace: 'UK',
        provider: 'PayPal',
        billingCycle: 'Monthly',
        localCurrency: 'GBP',
        localAmountLabel: '£19/mo',
        gbpMonthlyEquivalent: 19,
        ukVatEnabled: true,
        status: '7-Day Guarantee',
        joinedAt: '2026-12-19',
        dailyLookups: 145,
      },
      {
        id: 'sub-07',
        name: 'Lucas Tremblay',
        email: 'lucas@nordicsport.ca',
        company: 'NordicSport CA',
        marketplace: 'CA',
        provider: 'Stripe',
        billingCycle: 'Annual',
        localCurrency: 'CAD',
        localAmountLabel: 'CA$26/mo',
        gbpMonthlyEquivalent: 15,
        ukVatEnabled: false,
        status: 'Active',
        joinedAt: '2026-10-30',
        dailyLookups: 319,
      },
      {
        id: 'sub-08',
        name: 'Amira Hassan',
        email: 'amira@duneessentials.ae',
        company: 'Dune Essentials',
        marketplace: 'AE',
        provider: 'PayPal',
        billingCycle: 'Annual',
        localCurrency: 'AED',
        localAmountLabel: 'AED 69/mo',
        gbpMonthlyEquivalent: 15,
        ukVatEnabled: false,
        status: 'Active',
        joinedAt: '2026-11-27',
        dailyLookups: 224,
      },
      {
        id: 'sub-09',
        name: 'Oliver Grant',
        email: 'oliver@cotswoldpet.co.uk',
        company: 'Cotswold Pet Supply',
        marketplace: 'UK',
        provider: 'Stripe',
        billingCycle: 'Monthly',
        localCurrency: 'GBP',
        localAmountLabel: '£19/mo',
        gbpMonthlyEquivalent: 19,
        ukVatEnabled: true,
        status: 'Suspended',
        joinedAt: '2026-08-14',
        dailyLookups: 0,
      },
    ],
    leads: [
      {
        id: 'lead-01',
        brandName: 'Solstice Skincare',
        contactName: 'Emily Carter',
        email: 'emily@solsticeskin.co.uk',
        source: 'UK 1P Distribution Application',
        category: 'Beauty & Personal Care',
        activeSkus: 24,
        estMonthlySalesGbp: 68400,
        marketplace: 'UK',
        submittedAt: '2026-12-19',
        status: 'New Lead',
      },
      {
        id: 'lead-02',
        brandName: 'Bramwell Tools',
        contactName: 'Daniel Hughes',
        email: 'd.hughes@bramwelltools.com',
        source: 'Brand Audit Export',
        category: 'DIY & Tools',
        activeSkus: 41,
        estMonthlySalesGbp: 112500,
        marketplace: 'UK / DE',
        submittedAt: '2026-12-18',
        status: 'New Lead',
      },
      {
        id: 'lead-03',
        brandName: 'Kindred Botanicals',
        contactName: 'Priya Nair',
        email: 'priya@kindredbotanicals.co.uk',
        source: 'UK 1P Distribution Application',
        category: 'Health & Household',
        activeSkus: 16,
        estMonthlySalesGbp: 44200,
        marketplace: 'UK',
        submittedAt: '2026-12-16',
        status: 'New Lead',
      },
      {
        id: 'lead-04',
        brandName: 'Verve Audio Labs',
        contactName: 'Tomás Rivera',
        email: 'tomas@verveaudio.es',
        source: 'Brand Audit Export',
        category: 'Electronics',
        activeSkus: 12,
        estMonthlySalesGbp: 91800,
        marketplace: 'UK / ES / FR',
        submittedAt: '2026-12-14',
        status: 'Promoted to Partner Onboarding',
      },
    ],
    basePartnerCountOffset: 36,
    dailySpApiLookupsBase: 14680,
  };
}

function withoutCredentials(state: AdminPreviewState): AdminPreviewState {
  return {
    ...state,
    setup: {
      ...state.setup,
      spApi: { ...state.setup.spApi, lwaClientSecret: '', refreshToken: '' },
      stripe: { ...state.setup.stripe, secretKey: '' },
      paypal: { ...state.setup.paypal, clientSecret: '' },
      wise: { ...state.setup.wise, apiToken: '' },
    },
  };
}

export function loadAdminPreviewState(): AdminPreviewState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAdminPreviewState();
    const parsed = JSON.parse(raw) as Partial<AdminPreviewState>;
    if (parsed && parsed.setup && Array.isArray(parsed.subscribers) && Array.isArray(parsed.leads)) {
      return withoutCredentials(parsed as AdminPreviewState);
    }
  } catch {
    // Ignore malformed local preview state
  }
  return createInitialAdminPreviewState();
}

export function saveAdminPreviewState(state: AdminPreviewState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(withoutCredentials(state)));
  } catch {
    // Ignore quota errors
  }
}

export function resetAdminPreviewState(): AdminPreviewState {
  const initial = createInitialAdminPreviewState();
  saveAdminPreviewState(initial);
  return initial;
}
