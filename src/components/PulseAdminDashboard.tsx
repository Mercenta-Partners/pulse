import Alert from '@cloudscape-design/components/alert';
import AppLayout from '@cloudscape-design/components/app-layout';
import Badge from '@cloudscape-design/components/badge';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import Flashbar, { type FlashbarProps } from '@cloudscape-design/components/flashbar';
import FormField from '@cloudscape-design/components/form-field';
import Header from '@cloudscape-design/components/header';
import Input from '@cloudscape-design/components/input';
import KeyValuePairs from '@cloudscape-design/components/key-value-pairs';
import Select, { type SelectProps } from '@cloudscape-design/components/select';
import SideNavigation, { type SideNavigationProps } from '@cloudscape-design/components/side-navigation';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import Table, { type TableProps } from '@cloudscape-design/components/table';
import Tabs from '@cloudscape-design/components/tabs';
import TextFilter from '@cloudscape-design/components/text-filter';
import Toggle from '@cloudscape-design/components/toggle';
import TopNavigation from '@cloudscape-design/components/top-navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  loadAdminPreviewState,
  resetAdminPreviewState,
  saveAdminPreviewState,
  type AdminPreviewState,
  type AdminSubscriber,
  type DistributionLead,
} from '../services/adminPreviewService.ts';
import {
  applyDarkTopNavScope,
  applyMercentaTheme,
  getSavedThemeMode,
  MERCENTA_ASSETS,
  type ThemeMode,
} from '../theme/mercentaTheme.ts';

type AdminSectionId = 'overview' | 'wizard' | 'subscribers' | 'leads';

const TOAST_TTL_MS = 4000;

const PROVIDER_FILTER_OPTIONS: SelectProps.Options = [
  { label: 'All Providers', value: 'ALL' },
  { label: 'Stripe', value: 'Stripe' },
  { label: 'PayPal', value: 'PayPal' },
  { label: 'Partner (Free)', value: 'Partner' },
];

const STATUS_FILTER_OPTIONS: SelectProps.Options = [
  { label: 'All Statuses', value: 'ALL' },
  { label: 'Active', value: 'Active' },
  { label: '7-Day Guarantee', value: '7-Day Guarantee' },
  { label: 'Free Partner', value: 'Free Partner' },
  { label: 'Suspended', value: 'Suspended' },
  { label: 'Refunded', value: 'Refunded' },
];

function nowTimestamp(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}

interface PulseAdminDashboardProps {
  adminEmail?: string;
  onSignOutAdmin: () => void;
}

export default function PulseAdminDashboard({
  adminEmail,
  onSignOutAdmin,
}: PulseAdminDashboardProps) {
  const topNavWrapperRef = useRef<HTMLDivElement | null>(null);
  const centerScrollRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<Map<string, number>>(new Map());

  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getSavedThemeMode());
  const [navOpen, setNavOpen] = useState(true);
  const [activeSection, setActiveSection] = useState<AdminSectionId>('overview');
  const [activeWizardStep, setActiveWizardStep] = useState<string>('step-sp-api');
  const [state, setState] = useState<AdminPreviewState>(() => loadAdminPreviewState());
  const [notifications, setNotifications] = useState<FlashbarProps.MessageDefinition[]>([]);

  // Subscriber filters
  const [subSearch, setSubSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState<SelectProps.Option>(PROVIDER_FILTER_OPTIONS[0]);
  const [statusFilter, setStatusFilter] = useState<SelectProps.Option>(STATUS_FILTER_OPTIONS[0]);

  useEffect(() => {
    applyMercentaTheme(themeMode);
    applyDarkTopNavScope(topNavWrapperRef.current);
  }, [themeMode]);

  useEffect(() => {
    saveAdminPreviewState(state);
  }, [state]);

  useEffect(() => {
    const map = timersRef.current;
    return () => {
      map.forEach((id) => window.clearTimeout(id));
      map.clear();
    };
  }, []);

  useEffect(() => {
    centerScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeSection]);

  const dismissNotification = useCallback((id: string) => {
    const t = timersRef.current.get(id);
    if (t !== undefined) {
      window.clearTimeout(t);
      timersRef.current.delete(id);
    }
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (content: string, type: FlashbarProps.Type = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setNotifications((prev) => {
        prev.slice(1).forEach((old) => {
          if (old.id) {
            const oldTimer = timersRef.current.get(old.id);
            if (oldTimer !== undefined) {
              window.clearTimeout(oldTimer);
              timersRef.current.delete(old.id);
            }
          }
        });
        return [
          {
            id,
            type,
            content,
            dismissible: true,
            onDismiss: () => dismissNotification(id),
          },
          ...prev.slice(0, 1),
        ];
      });
      const timerId = window.setTimeout(() => dismissNotification(id), TOAST_TTL_MS);
      timersRef.current.set(id, timerId);
    },
    [dismissNotification]
  );

  // Live computed Admin KPI metrics
  const kpis = useMemo(() => {
    const paidActive = state.subscribers.filter(
      (s) => (s.status === 'Active' || s.status === '7-Day Guarantee') && s.provider !== 'Partner'
    );
    const stripeCount = paidActive.filter((s) => s.provider === 'Stripe').length;
    const paypalCount = paidActive.filter((s) => s.provider === 'PayPal').length;
    const mrrGbp = paidActive.reduce((sum, s) => sum + s.gbpMonthlyEquivalent, 0);
    const freePartners =
      state.basePartnerCountOffset +
      state.subscribers.filter((s) => s.status === 'Free Partner').length +
      state.leads.filter((l) => l.status === 'Promoted to Partner Onboarding').length;
    const guaranteeCount = state.subscribers.filter((s) => s.status === '7-Day Guarantee').length;
    const dailyLookups =
      state.dailySpApiLookupsBase +
      state.subscribers.reduce((sum, s) => sum + s.dailyLookups, 0);

    const connectedIntegrations = [
      state.setup.spApi.status,
      state.setup.stripe.status,
      state.setup.paypal.status,
      state.setup.wise.status,
      state.setup.email.status,
    ].filter((s) => s === 'connected').length;

    return {
      paidCount: paidActive.length,
      stripeCount,
      paypalCount,
      mrrGbp,
      freePartners,
      guaranteeCount,
      dailyLookups,
      connectedIntegrations,
    };
  }, [state]);

  const filteredSubscribers = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    return state.subscribers.filter((sub) => {
      if (providerFilter.value !== 'ALL' && sub.provider !== providerFilter.value) {
        return false;
      }
      if (statusFilter.value !== 'ALL' && sub.status !== statusFilter.value) {
        return false;
      }
      if (!q) return true;
      return (
        sub.name.toLowerCase().includes(q) ||
        sub.email.toLowerCase().includes(q) ||
        sub.company.toLowerCase().includes(q) ||
        sub.localCurrency.toLowerCase().includes(q) ||
        sub.marketplace.toLowerCase().includes(q)
      );
    });
  }, [state.subscribers, subSearch, providerFilter, statusFilter]);

  const handleResetPreview = () => {
    const next = resetAdminPreviewState();
    setState(next);
    setSubSearch('');
    setProviderFilter(PROVIDER_FILTER_OPTIONS[0]);
    setStatusFilter(STATUS_FILTER_OPTIONS[0]);
    pushToast('Preview data reset to baseline defaults.', 'info');
  };

  // Setup Wizard handlers
  const handleToggleInheritSpApi = (checked: boolean) => {
    setState((prev) => ({
      ...prev,
      setup: {
        ...prev.setup,
        spApi: {
          ...prev.setup.spApi,
          inheritMercenta: checked,
          status: checked ? 'connected' : 'not-configured',
          lastVerifiedAt: checked ? nowTimestamp() : null,
        },
      },
    }));
    pushToast(
      checked
        ? 'Inherited existing Mercenta SP-API credentials.'
        : 'Switched Amazon SP-API to custom credentials mode.',
      checked ? 'success' : 'info'
    );
  };

  const handleVerifySpApi = () => {
    const { lwaClientId, lwaClientSecret, refreshToken, inheritMercenta } = state.setup.spApi;
    if (!inheritMercenta && (!lwaClientId.trim() || !lwaClientSecret.trim() || !refreshToken.trim())) {
      pushToast('Enter LWA Client ID, Client Secret, and Refresh Token to verify.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      setup: {
        ...prev.setup,
        spApi: {
          ...prev.setup.spApi,
          status: 'connected',
          lastVerifiedAt: nowTimestamp(),
        },
      },
    }));
    pushToast('Amazon SP-API credentials verified & activated (preview).', 'success');
  };

  const handleProvisionStripe = async () => {
    const secretKey = state.setup.stripe.secretKey.trim();
    if (!secretKey) {
      pushToast('Paste a Stripe Secret Key first.', 'error');
      return;
    }
    try {
      const response = await fetch('/api/admin/setup/stripe', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secretKey }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error ?? result.detail ?? 'Stripe setup failed.');
      setState((prev) => ({
        ...prev,
        setup: {
          ...prev.setup,
          stripe: {
            ...prev.setup.stripe,
            secretKey: '',
            status: 'connected',
            pricesCreated: Boolean(result.priceIds),
            webhooksConfigured: Boolean(result.webhookEndpoint),
            lastVerifiedAt: nowTimestamp(),
          },
        },
      }));
      pushToast(result.mode === 'simulated' ? `Stripe saved. Test keys use simulated mode only. ${result.detail}` : result.detail, 'success');
    } catch (error) {
      pushToast(error instanceof Error ? error.message : 'Stripe setup failed.', 'error');
    }
  };

  const handleProvisionPayPal = async () => {
    const clientId = state.setup.paypal.clientId.trim();
    const clientSecret = state.setup.paypal.clientSecret.trim();
    if (!clientId || !clientSecret) {
      pushToast('Paste both PayPal Client ID and Client Secret first.', 'error');
      return;
    }
    try {
      const response = await fetch('/api/admin/setup/paypal', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, clientSecret }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error ?? result.detail ?? 'PayPal setup failed.');
      setState((prev) => ({
        ...prev,
        setup: {
          ...prev.setup,
          paypal: {
            ...prev.setup.paypal,
            clientSecret: '',
            status: 'connected',
            plansProvisioned: Boolean(result.planIds || result.mode === 'simulated'),
            lastVerifiedAt: nowTimestamp(),
          },
        },
      }));
      pushToast(result.mode === 'simulated' ? `PayPal saved. Sandbox keys use simulated mode only. ${result.detail}` : result.detail, 'success');
    } catch (error) {
      pushToast(error instanceof Error ? error.message : 'PayPal setup failed.', 'error');
    }
  };

  const handleConnectWise = () => {
    if (!state.setup.wise.apiToken.trim()) {
      pushToast('Paste a read-only Wise Business API Token first.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      setup: {
        ...prev.setup,
        wise: {
          ...prev.setup.wise,
          status: 'connected',
          balancesLoaded: true,
          lastSyncedAt: nowTimestamp(),
        },
      },
    }));
    pushToast('Wise Business read-only payout balances synced (preview).', 'success');
  };

  const handleToggleEmailEngine = (checked: boolean) => {
    setState((prev) => ({
      ...prev,
      setup: {
        ...prev.setup,
        email: {
          ...prev.setup.email,
          connected: checked,
          status: checked ? 'connected' : 'not-configured',
        },
      },
    }));
    pushToast(
      checked ? 'Mercenta Automated Email Engine connected.' : 'Email Engine paused.',
      checked ? 'success' : 'info'
    );
  };

  const handleSendTestEmail = () => {
    const addr = state.setup.email.testEmailAddress.trim() || 'ops@mercenta.co.uk';
    setState((prev) => ({
      ...prev,
      setup: {
        ...prev.setup,
        email: {
          ...prev.setup.email,
          connected: true,
          status: 'connected',
          lastTestSentAt: nowTimestamp(),
        },
      },
    }));
    pushToast(`Test Buy Box alert email queued for ${addr} (preview).`, 'success');
  };

  // Subscriber table actions
  const handleToggleUkVat = (id: string, nextVal: boolean) => {
    setState((prev) => ({
      ...prev,
      subscribers: prev.subscribers.map((s) =>
        s.id === id ? { ...s, ukVatEnabled: nextVal } : s
      ),
    }));
    pushToast(`UK VAT ${nextVal ? 'enabled' : 'disabled'} for subscriber.`, 'info');
  };

  const handleSubscriberAction = (
    sub: AdminSubscriber,
    action: 'grant-free' | 'suspend' | 'refund'
  ) => {
    setState((prev) => ({
      ...prev,
      subscribers: prev.subscribers.map((item) => {
        if (item.id !== sub.id) return item;
        if (action === 'grant-free') {
          return {
            ...item,
            provider: 'Partner',
            billingCycle: 'Partner',
            localAmountLabel: '£0 (Partner)',
            gbpMonthlyEquivalent: 0,
            status: 'Free Partner',
          };
        }
        if (action === 'suspend') {
          return { ...item, status: 'Suspended', dailyLookups: 0 };
        }
        return { ...item, status: 'Refunded', gbpMonthlyEquivalent: 0, dailyLookups: 0 };
      }),
    }));

    if (action === 'grant-free') {
      pushToast(`Granted Free Partner access to ${sub.name}.`, 'success');
    } else if (action === 'suspend') {
      pushToast(`Suspended access for ${sub.name}.`, 'warning');
    } else {
      pushToast(`Processed 7-day refund for ${sub.name} (${sub.localAmountLabel}).`, 'info');
    }
  };

  // 1P Distribution Lead promotion
  const handlePromoteLead = (lead: DistributionLead) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((item) =>
        item.id === lead.id
          ? { ...item, status: 'Promoted to Partner Onboarding' }
          : item
      ),
    }));
    pushToast(`Promoted ${lead.brandName} to Brand Partner Onboarding.`, 'success');
  };

  const isDark = themeMode === 'dark';

  const navItems: SideNavigationProps.Item[] = useMemo(
    () => [
      {
        type: 'section',
        text: 'Operations',
        items: [
          { type: 'link', text: 'Overview & KPIs', href: '#overview' },
          { type: 'link', text: 'Service Setup Wizard', href: '#wizard' },
        ],
      },
      {
        type: 'section',
        text: 'Customers & Growth',
        items: [
          { type: 'link', text: 'Subscribers & Access', href: '#subscribers' },
          { type: 'link', text: '1P Distribution Leads', href: '#leads' },
        ],
      },
    ],
    []
  );

  const subscriberColumns: TableProps.ColumnDefinition<AdminSubscriber>[] = [
    {
      id: 'user',
      header: 'Subscriber / Company',
      width: '23%',
      cell: (item) => (
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 12 }}>{item.name}</div>
          <div style={{ fontSize: 11, opacity: 0.78 }}>{item.company}</div>
          <div style={{ fontSize: 10.5, opacity: 0.65 }}>{item.email}</div>
        </div>
      ),
    },
    {
      id: 'provider',
      header: 'Provider & Cycle',
      width: '13%',
      cell: (item) => (
        <div>
          <Badge
            color={
              item.provider === 'Stripe'
                ? 'blue'
                : item.provider === 'PayPal'
                  ? 'grey'
                  : 'green'
            }
          >
            {item.provider}
          </Badge>
          <div style={{ fontSize: 11, opacity: 0.75, marginTop: 3 }}>
            {item.billingCycle} · {item.marketplace}
          </div>
        </div>
      ),
    },
    {
      id: 'currency',
      header: 'Local / GBP MRR',
      width: '13%',
      cell: (item) => (
        <div className="pulse-tabular">
          <div style={{ fontWeight: 700 }}>{item.localAmountLabel}</div>
          <div style={{ fontSize: 11, opacity: 0.72 }}>
            {item.localCurrency} · £{item.gbpMonthlyEquivalent.toFixed(0)}/mo
          </div>
        </div>
      ),
    },
    {
      id: 'vat',
      header: 'UK VAT',
      width: '10%',
      cell: (item) => (
        <Toggle
          checked={item.ukVatEnabled}
          onChange={({ detail }) => handleToggleUkVat(item.id, detail.checked)}
        >
          <span style={{ fontSize: 11 }}>{item.ukVatEnabled ? '20%' : 'Off'}</span>
        </Toggle>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      width: '14%',
      cell: (item) => {
        const type =
          item.status === 'Active' || item.status === 'Free Partner'
            ? 'success'
            : item.status === '7-Day Guarantee'
              ? 'in-progress'
              : item.status === 'Suspended'
                ? 'error'
                : 'stopped';
        return <StatusIndicator type={type}>{item.status}</StatusIndicator>;
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      width: '27%',
      cell: (item) => (
        <SpaceBetween direction="horizontal" size="xxs">
          <Button
            variant="inline-link"
            disabled={item.status === 'Free Partner'}
            onClick={() => handleSubscriberAction(item, 'grant-free')}
          >
            Grant Free Access
          </Button>
          <span style={{ opacity: 0.35 }}>·</span>
          <Button
            variant="inline-link"
            disabled={item.status === 'Suspended'}
            onClick={() => handleSubscriberAction(item, 'suspend')}
          >
            Suspend
          </Button>
          <span style={{ opacity: 0.35 }}>·</span>
          <Button
            variant="inline-link"
            disabled={item.status === 'Refunded' || item.provider === 'Partner'}
            onClick={() => handleSubscriberAction(item, 'refund')}
          >
            Process 7-Day Refund
          </Button>
        </SpaceBetween>
      ),
    },
  ];

  const leadColumns: TableProps.ColumnDefinition<DistributionLead>[] = [
    {
      id: 'brand',
      header: 'Brand / Contact',
      width: '25%',
      cell: (item) => (
        <div>
          <div style={{ fontWeight: 700, fontSize: 12 }}>{item.brandName}</div>
          <div style={{ fontSize: 11, opacity: 0.78 }}>{item.contactName}</div>
          <div style={{ fontSize: 10.5, opacity: 0.65 }}>{item.email}</div>
        </div>
      ),
    },
    {
      id: 'source',
      header: 'Source & Category',
      width: '21%',
      cell: (item) => (
        <div>
          <div style={{ fontWeight: 600, fontSize: 11.5 }}>{item.source}</div>
          <div style={{ fontSize: 11, opacity: 0.72 }}>
            {item.category} · {item.marketplace}
          </div>
        </div>
      ),
    },
    {
      id: 'metrics',
      header: 'Est. Monthly Sales',
      width: '15%',
      cell: (item) => (
        <div className="pulse-tabular">
          <div style={{ fontWeight: 700 }}>£{item.estMonthlySalesGbp.toLocaleString()}</div>
          <div style={{ fontSize: 11, opacity: 0.72 }}>{item.activeSkus} active SKUs</div>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Pipeline Status',
      width: '18%',
      cell: (item) => (
        <StatusIndicator
          type={item.status === 'Promoted to Partner Onboarding' ? 'success' : 'pending'}
        >
          {item.status}
        </StatusIndicator>
      ),
    },
    {
      id: 'action',
      header: 'Action',
      width: '21%',
      cell: (item) => (
        <Button
          variant={item.status === 'Promoted to Partner Onboarding' ? 'normal' : 'primary'}
          disabled={item.status === 'Promoted to Partner Onboarding'}
          onClick={() => handlePromoteLead(item)}
        >
          {item.status === 'Promoted to Partner Onboarding'
            ? 'Promoted'
            : 'Promote to Brand Partner Onboarding'}
        </Button>
      ),
    },
  ];

  const renderKpiStrip = () => (
    <Container>
      <ColumnLayout columns={5} variant="text-grid">
        <div>
          <Box variant="awsui-key-label">Active Paid Subscribers</Box>
          <Box variant="h2" fontWeight="bold">
            <span className="pulse-tabular">{kpis.paidCount}</span>
          </Box>
          <Box variant="small" color="text-body-secondary">
            <span className="pulse-tabular">
              Stripe: {kpis.stripeCount} · PayPal: {kpis.paypalCount}
            </span>
          </Box>
        </div>

        <div>
          <Box variant="awsui-key-label">Pulse MRR (£ GBP)</Box>
          <Box variant="h2" fontWeight="bold">
            <span className="pulse-tabular">£{kpis.mrrGbp.toLocaleString()}</span>
          </Box>
          <Box variant="small" color="text-body-secondary">
            Normalized monthly recurring
          </Box>
        </div>

        <div>
          <Box variant="awsui-key-label">Free Brand Partner Users</Box>
          <Box variant="h2" fontWeight="bold">
            <span className="pulse-tabular">{kpis.freePartners}</span>
          </Box>
          <Box variant="small" color="text-body-secondary">
            Active 1P network accounts
          </Box>
        </div>

        <div>
          <Box variant="awsui-key-label">Daily SP-API Lookups</Box>
          <Box variant="h2" fontWeight="bold">
            <span className="pulse-tabular">{kpis.dailyLookups.toLocaleString()}</span>
          </Box>
          <Box variant="small" color="text-body-secondary">
            {state.setup.spApi.status === 'connected' ? 'Feed connected' : 'Awaiting credentials'}
          </Box>
        </div>

        <div>
          <Box variant="awsui-key-label">7-Day Guarantee Accounts</Box>
          <Box variant="h2" fontWeight="bold">
            <span className="pulse-tabular">{kpis.guaranteeCount}</span>
          </Box>
          <Box variant="small" color="text-body-secondary">
            Eligible for instant refund
          </Box>
        </div>
      </ColumnLayout>
    </Container>
  );

  const renderWizard = () => (
    <Container
      header={
        <Header
          variant="h2"
          description="Configure live credentials and billing rails for Pulse. Values entered in preview persist locally in this browser only."
          actions={
            <Badge color={kpis.connectedIntegrations === 5 ? 'green' : 'blue'}>
              {kpis.connectedIntegrations} / 5 Connected
            </Badge>
          }
        >
          One-Click Service Setup Wizard
        </Header>
      }
    >
      <Tabs
        activeTabId={activeWizardStep}
        onChange={({ detail }) => setActiveWizardStep(detail.activeTabId)}
        tabs={[
          {
            id: 'step-sp-api',
            label: '1. Amazon SP-API',
            content: (
              <SpaceBetween size="m">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <StatusIndicator type={state.setup.spApi.status === 'connected' ? 'success' : 'pending'}>
                    {state.setup.spApi.status === 'connected'
                      ? `Connected${state.setup.spApi.lastVerifiedAt ? ` (${state.setup.spApi.lastVerifiedAt})` : ''}`
                      : 'Not Configured'}
                  </StatusIndicator>
                  <Toggle
                    checked={state.setup.spApi.inheritMercenta}
                    onChange={({ detail }) => handleToggleInheritSpApi(detail.checked)}
                  >
                    Inherit Existing Mercenta SP-API Credentials
                  </Toggle>
                </div>

                {state.setup.spApi.inheritMercenta ? (
                  <Alert type="success" header="Mercenta Parent SP-API Credentials Inherited">
                    Pulse is configured to share Mercenta Partners&apos; regional EU/UK, North America, APAC, and MENA SP-API tokens securely server-side.
                  </Alert>
                ) : (
                  <ColumnLayout columns={3}>
                    <FormField label="LWA Client ID">
                      <Input
                        value={state.setup.spApi.lwaClientId}
                        placeholder="amzn1.application-oa2-client..."
                        onChange={({ detail }) =>
                          setState((prev) => ({
                            ...prev,
                            setup: {
                              ...prev.setup,
                              spApi: { ...prev.setup.spApi, lwaClientId: detail.value },
                            },
                          }))
                        }
                      />
                    </FormField>
                    <FormField label="LWA Client Secret">
                      <Input
                        type="password"
                        value={state.setup.spApi.lwaClientSecret}
                        placeholder="Paste LWA Client Secret"
                        onChange={({ detail }) =>
                          setState((prev) => ({
                            ...prev,
                            setup: {
                              ...prev.setup,
                              spApi: { ...prev.setup.spApi, lwaClientSecret: detail.value },
                            },
                          }))
                        }
                      />
                    </FormField>
                    <FormField label="Refresh Token">
                      <Input
                        type="password"
                        value={state.setup.spApi.refreshToken}
                        placeholder="Atzr|..."
                        onChange={({ detail }) =>
                          setState((prev) => ({
                            ...prev,
                            setup: {
                              ...prev.setup,
                              spApi: { ...prev.setup.spApi, refreshToken: detail.value },
                            },
                          }))
                        }
                      />
                    </FormField>
                  </ColumnLayout>
                )}

                <div>
                  <Button variant="primary" onClick={handleVerifySpApi}>
                    Verify &amp; Activate
                  </Button>
                </div>
              </SpaceBetween>
            ),
          },
          {
            id: 'step-stripe',
            label: '2. Stripe Checkout',
            content: (
              <SpaceBetween size="m">
                <StatusIndicator type={state.setup.stripe.status === 'connected' ? 'success' : 'pending'}>
                  {state.setup.stripe.status === 'connected'
                    ? `Active — Global Prices & Webhooks Ready (${state.setup.stripe.lastVerifiedAt})`
                    : 'Awaiting Stripe Secret Key'}
                </StatusIndicator>

                <FormField
                  label="Stripe Secret Key"
                  description="Used to auto-create multi-currency £19/mo & £15/mo Annual price objects across 21 Amazon marketplaces."
                >
                  <Input
                    type="password"
                    value={state.setup.stripe.secretKey}
                    placeholder="sk_live_... or sk_test_..."
                    onChange={({ detail }) =>
                      setState((prev) => ({
                        ...prev,
                        setup: {
                          ...prev.setup,
                          stripe: { ...prev.setup.stripe, secretKey: detail.value },
                        },
                      }))
                    }
                  />
                </FormField>

                <KeyValuePairs
                  columns={2}
                  items={[
                    {
                      label: 'Multi-Currency Price Objects',
                      value: (
                        <StatusIndicator type={state.setup.stripe.pricesCreated ? 'success' : 'stopped'}>
                          {state.setup.stripe.pricesCreated ? '£19/mo & £15/mo Annual Created' : 'Not created'}
                        </StatusIndicator>
                      ),
                    },
                    {
                      label: 'Webhook Signing Endpoint',
                      value: (
                        <StatusIndicator type={state.setup.stripe.webhooksConfigured ? 'success' : 'stopped'}>
                          {state.setup.stripe.webhooksConfigured ? 'Active (checkout & refunds)' : 'Not configured'}
                        </StatusIndicator>
                      ),
                    },
                  ]}
                />

                <div>
                  <Button variant="primary" onClick={handleProvisionStripe}>
                    Auto-Create £19/mo &amp; £15/mo Annual Global Prices &amp; Webhooks
                  </Button>
                </div>
              </SpaceBetween>
            ),
          },
          {
            id: 'step-paypal',
            label: '3. PayPal Wallet',
            content: (
              <SpaceBetween size="m">
                <StatusIndicator type={state.setup.paypal.status === 'connected' ? 'success' : 'pending'}>
                  {state.setup.paypal.status === 'connected'
                    ? `Subscription Plans Provisioned (${state.setup.paypal.lastVerifiedAt})`
                    : 'Awaiting PayPal REST Credentials'}
                </StatusIndicator>

                <ColumnLayout columns={2}>
                  <FormField label="PayPal Client ID">
                    <Input
                      value={state.setup.paypal.clientId}
                      placeholder="Paste PayPal Client ID"
                      onChange={({ detail }) =>
                        setState((prev) => ({
                          ...prev,
                          setup: {
                            ...prev.setup,
                            paypal: { ...prev.setup.paypal, clientId: detail.value },
                          },
                        }))
                      }
                    />
                  </FormField>
                  <FormField label="PayPal Client Secret">
                    <Input
                      type="password"
                      value={state.setup.paypal.clientSecret}
                      placeholder="Paste PayPal Client Secret"
                      onChange={({ detail }) =>
                        setState((prev) => ({
                          ...prev,
                          setup: {
                            ...prev.setup,
                            paypal: { ...prev.setup.paypal, clientSecret: detail.value },
                          },
                        }))
                      }
                    />
                  </FormField>
                </ColumnLayout>

                <div>
                  <Button variant="primary" onClick={handleProvisionPayPal}>
                    Provision Subscription Plans
                  </Button>
                </div>
              </SpaceBetween>
            ),
          },
          {
            id: 'step-wise',
            label: '4. Wise & Payoneer',
            content: (
              <SpaceBetween size="m">
                <StatusIndicator type={state.setup.wise.status === 'connected' ? 'success' : 'pending'}>
                  {state.setup.wise.status === 'connected'
                    ? `Balances Synced (${state.setup.wise.lastSyncedAt})`
                    : 'Connect read-only Wise API token to sync balances'}
                </StatusIndicator>

                <ColumnLayout columns={2}>
                  <FormField
                    label="Wise Business API Token (Read-Only)"
                    description="Displays live treasury & payout balances without write permissions."
                  >
                    <Input
                      type="password"
                      value={state.setup.wise.apiToken}
                      placeholder="Paste read-only Wise API token"
                      onChange={({ detail }) =>
                        setState((prev) => ({
                          ...prev,
                          setup: {
                            ...prev.setup,
                            wise: { ...prev.setup.wise, apiToken: detail.value },
                          },
                        }))
                      }
                    />
                  </FormField>
                  <FormField label="Payoneer Payout Reference">
                    <Input
                      value={state.setup.wise.payoneerReference}
                      onChange={({ detail }) =>
                        setState((prev) => ({
                          ...prev,
                          setup: {
                            ...prev.setup,
                            wise: { ...prev.setup.wise, payoneerReference: detail.value },
                          },
                        }))
                      }
                    />
                  </FormField>
                </ColumnLayout>

                <div>
                  <Button variant="primary" onClick={handleConnectWise}>
                    Sync Live Payout Balances
                  </Button>
                </div>

                {state.setup.wise.balancesLoaded && (
                  <ColumnLayout columns={3} variant="text-grid">
                    <div>
                      <Box variant="awsui-key-label">GBP Treasury Balance</Box>
                      <Box variant="h2">
                        <span className="pulse-tabular">
                          £{state.setup.wise.gbpBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </Box>
                    </div>
                    <div>
                      <Box variant="awsui-key-label">USD Receiving Balance</Box>
                      <Box variant="h2">
                        <span className="pulse-tabular">
                          ${state.setup.wise.usdBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </Box>
                    </div>
                    <div>
                      <Box variant="awsui-key-label">EUR Receiving Balance</Box>
                      <Box variant="h2">
                        <span className="pulse-tabular">
                          €{state.setup.wise.eurBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </Box>
                    </div>
                  </ColumnLayout>
                )}

                <Container header={<Header variant="h3">Receiving Bank &amp; Payoneer Payout Checklist</Header>}>
                  <KeyValuePairs
                    columns={2}
                    items={[
                      { label: 'Wise GBP Sort Code / Account', value: '23-14-70 · •••• 4821 (Ready)' },
                      { label: 'Wise USD Routing / Account', value: '026073150 · •••• 9104 (Ready)' },
                      { label: 'Wise EUR IBAN', value: 'BE68 •••• •••• 4129 (Ready)' },
                      { label: 'Payoneer Payout Reference', value: state.setup.wise.payoneerReference || 'Not set' },
                    ]}
                  />
                </Container>
              </SpaceBetween>
            ),
          },
          {
            id: 'step-email',
            label: '5. Email Engine',
            content: (
              <SpaceBetween size="m">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <StatusIndicator type={state.setup.email.status === 'connected' ? 'success' : 'pending'}>
                    {state.setup.email.status === 'connected'
                      ? `Connected${state.setup.email.lastTestSentAt ? ` · Last test ${state.setup.email.lastTestSentAt}` : ''}`
                      : 'Not Connected'}
                  </StatusIndicator>
                  <Toggle
                    checked={state.setup.email.connected}
                    onChange={({ detail }) => handleToggleEmailEngine(detail.checked)}
                  >
                    Connect Mercenta Email Engine
                  </Toggle>
                </div>

                <FormField label="Test Alert Recipient">
                  <Input
                    value={state.setup.email.testEmailAddress}
                    placeholder="ops@mercenta.co.uk"
                    onChange={({ detail }) =>
                      setState((prev) => ({
                        ...prev,
                        setup: {
                          ...prev.setup,
                          email: { ...prev.setup.email, testEmailAddress: detail.value },
                        },
                      }))
                    }
                  />
                </FormField>

                <div>
                  <Button variant="primary" onClick={handleSendTestEmail}>
                    Send Test Alert Email
                  </Button>
                </div>
              </SpaceBetween>
            ),
          },
        ]}
      />
    </Container>
  );

  const renderSubscribersTable = () => (
    <Container
      header={
        <Header
          variant="h2"
          counter={`(${filteredSubscribers.length})`}
          description="Manage public Pulse subscriptions, payment providers, UK VAT toggles, refunds, and partner grants."
        >
          Subscribers &amp; Access Management
        </Header>
      }
    >
      <Table<AdminSubscriber>
        items={filteredSubscribers}
        trackBy="id"
        variant="embedded"
        stripedRows
        wrapLines
        columnDefinitions={subscriberColumns}
        filter={
          <ColumnLayout columns={3}>
            <TextFilter
              filteringText={subSearch}
              onChange={({ detail }) => setSubSearch(detail.filteringText)}
              filteringPlaceholder="Search name, email, company, market..."
              countText={`${filteredSubscribers.length} matches`}
            />
            <Select
              selectedOption={providerFilter}
              onChange={({ detail }) => setProviderFilter(detail.selectedOption)}
              options={PROVIDER_FILTER_OPTIONS}
              placeholder="Payment provider"
            />
            <Select
              selectedOption={statusFilter}
              onChange={({ detail }) => setStatusFilter(detail.selectedOption)}
              options={STATUS_FILTER_OPTIONS}
              placeholder="Account status"
            />
          </ColumnLayout>
        }
        empty={
          <Box textAlign="center" padding="l">
            <SpaceBetween size="xs">
              <b>No subscribers match your current filters.</b>
              <Button
                onClick={() => {
                  setSubSearch('');
                  setProviderFilter(PROVIDER_FILTER_OPTIONS[0]);
                  setStatusFilter(STATUS_FILTER_OPTIONS[0]);
                }}
              >
                Clear filters
              </Button>
            </SpaceBetween>
          </Box>
        }
      />
    </Container>
  );

  const renderLeadsQueue = () => {
    const openLeads = state.leads.filter((l) => l.status === 'New Lead').length;
    return (
      <Container
        header={
          <Header
            variant="h2"
            counter={`(${openLeads} open / ${state.leads.length} total)`}
            description="Pulse users who applied for UK 1P Distribution or exported Brand Audits. Promote qualified brands directly into Mercenta Partner Onboarding."
          >
            1P Distribution Leads Queue
          </Header>
        }
      >
        <Table<DistributionLead>
          items={state.leads}
          trackBy="id"
          variant="embedded"
          stripedRows
          wrapLines
          columnDefinitions={leadColumns}
          empty={
            <Box textAlign="center" padding="l">
              <b>No 1P distribution leads yet.</b>
            </Box>
          }
        />
      </Container>
    );
  };

  return (
    <div
      className={`pulse-admin-shell ${isDark ? 'pulse-admin-dark' : 'pulse-admin-light'}`}
    >
      <style>{`
        html, body, #root {
          margin: 0;
          padding: 0;
          height: 100%;
        }
        .pulse-admin-shell {
          height: 100vh;
          width: 100%;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          background: ${isDark ? '#000000' : '#F4F4F2'};
        }
        .pulse-admin-topnav-lock {
          flex: 0 0 auto;
          background-color: #000000 !important;
          border-bottom: 1px solid #262626;
          z-index: 900;
        }
        .pulse-admin-topnav-lock header,
        .pulse-admin-topnav-lock [class*="awsui_top-navigation"] {
          background-color: #000000 !important;
        }
        .pulse-admin-topnav-lock img {
          background: transparent !important;
          height: 28px !important;
          width: auto !important;
          max-height: 28px !important;
          max-width: none !important;
          object-fit: contain !important;
          display: block !important;
        }
        .pulse-admin-topnav-lock [class*="awsui_title_"] {
          display: inline-flex !important;
          align-items: center !important;
          margin-inline-start: 10px !important;
          padding: 2px 9px !important;
          border-radius: 6px !important;
          background: rgba(255, 107, 0, 0.16) !important;
          border: 1px solid #FF6B00 !important;
          color: #FF6B00 !important;
          font-size: 11px !important;
          font-weight: 700 !important;
          letter-spacing: 0.04em !important;
          text-transform: uppercase !important;
          line-height: 18px !important;
          white-space: nowrap !important;
        }
        .pulse-admin-body {
          flex: 1 1 auto;
          min-height: 0;
          overflow: hidden;
          position: relative;
        }
        .pulse-admin-body [class*="awsui_root_"],
        .pulse-admin-body [class*="awsui_layout_"] {
          height: 100% !important;
          min-height: 0 !important;
          overflow: hidden !important;
        }
        .pulse-admin-body [class*="awsui_navigation_"] {
          height: 100% !important;
          max-height: 100% !important;
          position: static !important;
          overflow-y: auto !important;
          overflow-x: hidden !important;
          background: ${isDark ? '#0A0A0A' : '#FFFFFF'} !important;
          border-inline-end: 1px solid ${isDark ? '#262626' : '#DCDCDC'} !important;
        }
        .pulse-admin-body [class*="awsui_main_"],
        .pulse-admin-body [class*="awsui_content-wrapper_"],
        .pulse-admin-body main {
          height: 100% !important;
          min-height: 0 !important;
          overflow: hidden !important;
          padding: 0 !important;
        }
        .pulse-admin-center-scroll {
          height: 100%;
          overflow-y: auto;
          overflow-x: hidden;
          padding: 16px 20px 32px;
          box-sizing: border-box;
          background: ${isDark ? '#000000' : '#F4F4F2'};
        }
        .pulse-admin-toast-slot {
          position: fixed;
          top: 58px;
          inset-inline-end: 20px;
          z-index: 1200;
          width: min(440px, calc(100vw - 32px));
          pointer-events: none;
        }
        .pulse-admin-toast-slot > * {
          pointer-events: auto;
        }
        .pulse-admin-body [class*="awsui_link-active"] {
          color: #FF6B00 !important;
          font-weight: 700 !important;
        }
        .pulse-admin-shell table {
          width: 100% !important;
          table-layout: fixed !important;
          border-collapse: collapse !important;
          font-variant-numeric: tabular-nums;
        }
        .pulse-admin-shell table th,
        .pulse-admin-shell table td {
          padding: 8px 9px !important;
          font-size: 12px !important;
          line-height: 1.35 !important;
          vertical-align: middle !important;
          border-inline-end: 1px solid ${isDark ? '#262626' : '#E6E6E2'} !important;
          border-bottom: 1px solid ${isDark ? '#262626' : '#E6E6E2'} !important;
          overflow-wrap: anywhere !important;
          word-break: break-word !important;
        }
        .pulse-admin-shell table th:last-child,
        .pulse-admin-shell table td:last-child {
          border-inline-end: none !important;
        }
        .pulse-admin-shell table thead th {
          background: ${isDark ? '#161616' : '#F4F4F2'} !important;
          font-size: 11px !important;
          font-weight: 700 !important;
          color: ${isDark ? '#E5E5E5' : '#111111'} !important;
          border-bottom: 2px solid ${isDark ? '#333333' : '#DCDCDC'} !important;
        }
        .pulse-tabular {
          font-variant-numeric: tabular-nums;
        }
      `}</style>

      {/* Permanently Dark #000000 TopNavigation with Unstretched White Pulse Logo + Super Admin Badge */}
      <div ref={topNavWrapperRef} className="pulse-admin-topnav-lock">
        <TopNavigation
          identity={{
            href: '#overview',
            title: 'Mercenta Super Admin',
            logo: {
              src: MERCENTA_ASSETS.pulseLogoDarkBg,
              alt: 'Pulse by Mercenta',
            },
            onFollow: (e) => {
              e.preventDefault();
              setActiveSection('overview');
            },
          }}
          utilities={[
            {
              type: 'button',
              text: themeMode === 'dark' ? 'Light Mode' : 'Dark Mode',
              iconName: themeMode === 'dark' ? 'status-positive' : 'view-full',
              ariaLabel: 'Toggle Light or Dark Mode',
              onClick: () => setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark')),
            },
            {
              type: 'button',
              text: 'Reset Preview Data',
              iconName: 'refresh',
              onClick: handleResetPreview,
            },
            {
              type: 'button',
              variant: 'primary-button',
              text: 'Sign Out of Admin',
              onClick: onSignOutAdmin,
            },
          ]}
        />
      </div>

      {notifications.length > 0 && (
        <div className="pulse-admin-toast-slot" role="status" aria-live="polite">
          <Flashbar items={notifications} stackItems />
        </div>
      )}

      <div className="pulse-admin-body">
        <AppLayout
          navigationOpen={navOpen}
          onNavigationChange={({ detail }) => setNavOpen(detail.open)}
          toolsHide
          navigationWidth={238}
          disableContentPaddings
          navigation={
            <SideNavigation
              activeHref={`#${activeSection}`}
              header={{ text: 'Super Admin Portal', href: '#overview' }}
              onFollow={(event) => {
                event.preventDefault();
                setActiveSection(event.detail.href.replace('#', '') as AdminSectionId);
              }}
              items={navItems}
            />
          }
          content={
            <div ref={centerScrollRef} className="pulse-admin-center-scroll">
              <SpaceBetween size="m">
                <Header
                  variant="h1"
                  description={`Signed in as ${adminEmail ?? 'admin@mercenta.co.uk'}. Internal operations console — credentials and actions persist locally in this browser only.`}
                >
                  Pulse Super Admin Console
                </Header>

                {/* Single-Row Admin KPI Strip (always visible at top) */}
                {renderKpiStrip()}

                {activeSection === 'overview' && (
                  <SpaceBetween size="m">
                    {renderWizard()}
                    {renderSubscribersTable()}
                    {renderLeadsQueue()}
                  </SpaceBetween>
                )}
                {activeSection === 'wizard' && renderWizard()}
                {activeSection === 'subscribers' && renderSubscribersTable()}
                {activeSection === 'leads' && renderLeadsQueue()}
              </SpaceBetween>
            </div>
          }
        />
      </div>
    </div>
  );
}
