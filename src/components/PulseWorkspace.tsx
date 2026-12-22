import AppLayout from '@cloudscape-design/components/app-layout';
import Badge from '@cloudscape-design/components/badge';
import Box from '@cloudscape-design/components/box';
import Flashbar, { type FlashbarProps } from '@cloudscape-design/components/flashbar';
import { I18nProvider } from '@cloudscape-design/components/i18n';
import SegmentedControl from '@cloudscape-design/components/segmented-control';
import SideNavigation, { type SideNavigationProps } from '@cloudscape-design/components/side-navigation';
import SpaceBetween from '@cloudscape-design/components/space-between';
import TopNavigation from '@cloudscape-design/components/top-navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getMarketplaceMeta,
  getProductByAsin,
  getProducts,
  loadWatchlist,
  MARKETPLACES,
  parseAmazonInput,
  saveWatchlist,
  synthesizeProductForAsin,
  type AppMode,
  type Marketplace,
  type Product,
} from '../services/apiService.ts';
import { openManageBilling, startBackendCheckout, type AuthUser } from '../services/authService.ts';
import {
  getCloudscapeMessages,
  getLanguageMeta,
  getStrings,
  SUPPORTED_LANGUAGES,
  type LocaleCode,
} from '../services/i18nService.ts';
import {
  applyDarkTopNavScope,
  applyMercentaTheme,
  getSavedThemeMode,
  MERCENTA_ASSETS,
  type ThemeMode,
} from '../theme/mercentaTheme.ts';
import AiListingStudioScreen from './AiListingStudioScreen.tsx';
import AlertsTrackerScreen from './AlertsTrackerScreen.tsx';
import BrandAnalyzerScreen from './BrandAnalyzerScreen.tsx';
import BrandMarkFooter from './BrandMarkFooter.tsx';
import ExplorerScreen from './ExplorerScreen.tsx';
import KeywordFinderScreen from './KeywordFinderScreen.tsx';
import ProfitCalculatorScreen from './ProfitCalculatorScreen.tsx';
import ReviewInsightsScreen from './ReviewInsightsScreen.tsx';
import WorkspaceHeroSearch from './WorkspaceHeroSearch.tsx';

type ScreenId =
  | 'explorer'
  | 'brand'
  | 'calculator'
  | 'keywords'
  | 'reviews'
  | 'tracker'
  | 'studio';

interface PulseWorkspaceProps {
  locale: LocaleCode;
  onLocaleChange: (locale: LocaleCode) => void;
  marketplace: Marketplace;
  onMarketplaceChange: (mp: Marketplace) => void;
  currentUser: AuthUser | null;
  initialSearchQuery?: string;
  onBackToLanding: () => void;
  onSignOut: () => void;
}

const TOAST_TTL_MS = 4000;

export default function PulseWorkspace({
  locale,
  onLocaleChange,
  marketplace,
  onMarketplaceChange,
  currentUser,
  initialSearchQuery = '',
  onBackToLanding,
  onSignOut,
}: PulseWorkspaceProps) {
  const topNavWrapperRef = useRef<HTMLDivElement | null>(null);
  const centerScrollRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<Map<string, number>>(new Map());

  const strings = useMemo(() => getStrings(locale), [locale]);
  const langMeta = useMemo(() => getLanguageMeta(locale), [locale]);
  const cloudscapeMessages = useMemo(() => getCloudscapeMessages(locale), [locale]);
  const mpMeta = useMemo(() => getMarketplaceMeta(marketplace), [marketplace]);

  const [activeScreen, setActiveScreen] = useState<ScreenId>('explorer');
  const [appMode, setAppMode] = useState<AppMode>('FBA');
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getSavedThemeMode());
  const [navOpen, setNavOpen] = useState(true);

  const [globalQuery, setGlobalQuery] = useState('');
  const [watchlistAsins, setWatchlistAsins] = useState<string[]>(() => loadWatchlist());
  const [notifications, setNotifications] = useState<FlashbarProps.MessageDefinition[]>([]);
  const [selectedAsin, setSelectedAsin] = useState<string>(
    () => getProducts(marketplace)[0]?.asin ?? 'B0C9K8M2UK'
  );

  const isPartner = currentUser?.plan === 'partner-free';
  const isPaid = currentUser?.plan === 'all-access';
  const planBadgeLabel = isPartner
    ? strings.wsPartnerActive
    : isPaid
      ? strings.wsAllAccessActive
      : 'Free';

  const navItems: SideNavigationProps.Item[] = useMemo(
    () => [
      {
        type: 'section',
        text: strings.wsResearchGroup,
        items: [
          { type: 'link', text: strings.wsExplorer, href: '#explorer' },
          { type: 'link', text: strings.wsBrand, href: '#brand' },
          { type: 'link', text: strings.wsCalculator, href: '#calculator' },
          { type: 'link', text: strings.wsKeywords, href: '#keywords' },
        ],
      },
      {
        type: 'section',
        text: strings.wsOptimizeGroup,
        items: [
          { type: 'link', text: strings.wsReviews, href: '#reviews' },
          { type: 'link', text: strings.wsTracker, href: '#tracker' },
          { type: 'link', text: strings.wsStudio, href: '#studio' },
        ],
      },
    ],
    [strings]
  );

  // Clean up any active toast timers on unmount
  useEffect(() => {
    const map = timersRef.current;
    return () => {
      map.forEach((timerId) => window.clearTimeout(timerId));
      map.clear();
    };
  }, []);

  // Permanently lock the top navigation bar to Obsidian Black (#000000) dark mode
  useEffect(() => {
    applyDarkTopNavScope(topNavWrapperRef.current);
  }, [themeMode]);

  // Reset center pane scroll to top when switching screens
  useEffect(() => {
    if (centerScrollRef.current) {
      centerScrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeScreen]);

  const dismissNotification = useCallback((id: string) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setNotifications((curr) => curr.filter((item) => item.id !== id));
  }, []);

  const pushNotification = useCallback(
    (content: string, type: FlashbarProps.Type = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setNotifications((prev) => {
        const kept = prev.slice(0, 1);
        // Clear timers for any evicted older notifications
        prev.slice(1).forEach((old) => {
          if (old.id) {
            const t = timersRef.current.get(old.id);
            if (t !== undefined) {
              window.clearTimeout(t);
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
          ...kept,
        ];
      });

      const timerId = window.setTimeout(() => {
        dismissNotification(id);
      }, TOAST_TTL_MS);
      timersRef.current.set(id, timerId);
    },
    [dismissNotification]
  );

  const handleGlobalAnalyze = useCallback(
    (rawInput: string) => {
      const parsed = parseAmazonInput(rawInput, marketplace);
      if (parsed.kind === 'empty') {
        setGlobalQuery('');
        return;
      }

      const targetMarketplace = parsed.detectedMarketplace ?? marketplace;
      if (targetMarketplace !== marketplace) {
        onMarketplaceChange(targetMarketplace);
      }

      if (parsed.kind === 'asin' && parsed.extractedAsin) {
        const products = getProducts(targetMarketplace);
        const existing = products.find((p) => p.asin === parsed.extractedAsin);
        const resolved = existing ?? synthesizeProductForAsin(parsed.extractedAsin, targetMarketplace);
        setSelectedAsin(resolved.asin);
        setGlobalQuery(resolved.asin);
        pushNotification(
          parsed.wasUrl
            ? `Loaded ${resolved.asin} from ${getMarketplaceMeta(targetMarketplace).domain}.`
            : `Loaded analysis for ${resolved.asin}.`,
          resolved.isSimulated ? 'info' : 'success'
        );
        return;
      }

      setGlobalQuery(parsed.query);
      if (parsed.kind === 'brand') {
        const match = getProducts(targetMarketplace).find((p) =>
          p.brand.toLowerCase().includes(parsed.query.toLowerCase())
        );
        if (match) setSelectedAsin(match.asin);
        pushNotification(`Filtered to brand "${parsed.query}".`, 'info');
      } else {
        const match = getProducts(targetMarketplace).find(
          (p) =>
            p.title.toLowerCase().includes(parsed.query.toLowerCase()) ||
            p.category.toLowerCase().includes(parsed.query.toLowerCase())
        );
        if (match) setSelectedAsin(match.asin);
        pushNotification(`Analyzing "${parsed.query}" on ${getMarketplaceMeta(targetMarketplace).domain}.`, 'info');
      }
    },
    [marketplace, onMarketplaceChange, pushNotification]
  );

  useEffect(() => {
    if (initialSearchQuery.trim()) {
      handleGlobalAnalyze(initialSearchQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSearchQuery]);

  const activeProduct = useMemo(
    () => getProductByAsin(selectedAsin, marketplace),
    [selectedAsin, marketplace]
  );

  const handleThemeModeChange = useCallback((nextMode: ThemeMode) => {
    setThemeMode(nextMode);
    applyMercentaTheme(nextMode);
    applyDarkTopNavScope(topNavWrapperRef.current);
  }, []);

  const handleToggleTrack = useCallback(
    (product: Product) => {
      setWatchlistAsins((prev) => {
        const exists = prev.includes(product.asin);
        const next = exists ? prev.filter((a) => a !== product.asin) : [...prev, product.asin];
        saveWatchlist(next);
        pushNotification(
          exists
            ? `Removed ${product.asin} from Watchlist.`
            : `Tracking ${product.asin} in Alerts Tracker.`,
          exists ? 'info' : 'success'
        );
        return next;
      });
    },
    [pushNotification]
  );

  const renderActiveScreen = () => {
    switch (activeScreen) {
      case 'explorer':
        return (
          <ExplorerScreen
            marketplace={marketplace}
            appMode={appMode}
            globalQuery={globalQuery}
            focusedAsin={selectedAsin}
            watchlistAsins={watchlistAsins}
            onFocusAsin={(asin) => {
              setSelectedAsin(asin);
              pushNotification(`Focused ${asin} across all Pulse tools.`, 'info');
            }}
            onToggleTrack={handleToggleTrack}
            onOpenCalculator={(asin) => {
              setSelectedAsin(asin);
              setActiveScreen('calculator');
            }}
            onOpenKeywords={(asin) => {
              setSelectedAsin(asin);
              setActiveScreen('keywords');
            }}
            onOpenReviews={(asin) => {
              setSelectedAsin(asin);
              setActiveScreen('reviews');
            }}
            onClearGlobalSearch={() => setGlobalQuery('')}
          />
        );
      case 'brand':
        return (
          <BrandAnalyzerScreen
            marketplace={marketplace}
            onNotify={pushNotification}
            onOpenCalculator={(asin) => {
              setSelectedAsin(asin);
              setActiveScreen('calculator');
            }}
            onOpenKeywords={(asin) => {
              setSelectedAsin(asin);
              setActiveScreen('keywords');
            }}
            onOpenReviews={(asin) => {
              setSelectedAsin(asin);
              setActiveScreen('reviews');
            }}
          />
        );
      case 'calculator':
        return (
          <ProfitCalculatorScreen
            marketplace={marketplace}
            appMode={appMode}
            selectedAsin={selectedAsin}
            onSelectAsin={setSelectedAsin}
          />
        );
      case 'keywords':
        return (
          <KeywordFinderScreen
            marketplace={marketplace}
            selectedAsin={globalQuery || selectedAsin}
            onSelectAsin={(asin) => {
              setSelectedAsin(asin);
              setGlobalQuery(asin);
            }}
            onOpenStudio={(asin) => {
              setSelectedAsin(asin);
              setActiveScreen('studio');
            }}
            onNotify={pushNotification}
          />
        );
      case 'reviews':
        return (
          <ReviewInsightsScreen
            marketplace={marketplace}
            appMode={appMode}
            selectedAsin={selectedAsin}
            onSelectAsin={setSelectedAsin}
          />
        );
      case 'tracker':
        return (
          <AlertsTrackerScreen
            marketplace={marketplace}
            focusedAsin={selectedAsin}
            watchlistAsins={watchlistAsins}
            onToggleTrack={handleToggleTrack}
            onNotify={pushNotification}
          />
        );
      case 'studio':
        return (
          <AiListingStudioScreen
            marketplace={marketplace}
            appMode={appMode}
            selectedAsin={selectedAsin}
            onSelectAsin={setSelectedAsin}
            hasAiKey
            onNotify={pushNotification}
          />
        );
      default:
        return null;
    }
  };

  const isDark = themeMode === 'dark';

  return (
    <I18nProvider locale={langMeta.cloudscapeLocale} messages={cloudscapeMessages}>
      <div
        className={`pulse-ws-shell ${isDark ? 'pulse-ws-dark' : 'pulse-ws-light'}`}
        dir={langMeta.dir}
      >
        {/* Minimal scoped layout & table readability rules for locked 100vh shell & zero horizontal scroll */}
        <style>{`
          html, body, #root {
            margin: 0;
            padding: 0;
            height: 100%;
          }
          .pulse-ws-shell {
            height: 100vh;
            width: 100%;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            background: ${isDark ? '#000000' : '#F4F4F2'};
          }
          .pulse-ws-topnav-lock {
            flex: 0 0 auto;
            background-color: #000000 !important;
            border-bottom: 1px solid #262626;
            z-index: 900;
          }
          .pulse-ws-topnav-lock header,
          .pulse-ws-topnav-lock [class*="awsui_top-navigation"] {
            background-color: #000000 !important;
          }
          .pulse-ws-topnav-lock img {
            background: transparent !important;
            height: 28px !important;
            width: auto !important;
            max-height: 28px !important;
            max-width: none !important;
            object-fit: contain !important;
            display: block !important;
          }
          .pulse-ws-topnav-lock [class*="awsui_title_"] {
            display: none !important;
          }
          .pulse-ws-body {
            flex: 1 1 auto;
            min-height: 0;
            overflow: hidden;
            position: relative;
          }
          .pulse-ws-body [class*="awsui_root_"],
          .pulse-ws-body [class*="awsui_layout_"] {
            height: 100% !important;
            min-height: 0 !important;
            overflow: hidden !important;
          }
          .pulse-ws-body [class*="awsui_navigation_"] {
            height: 100% !important;
            max-height: 100% !important;
            position: static !important;
            overflow-y: auto !important;
            overflow-x: hidden !important;
            background: ${isDark ? '#0A0A0A' : '#FFFFFF'} !important;
            border-inline-end: 1px solid ${isDark ? '#262626' : '#DCDCDC'} !important;
          }
          .pulse-ws-body [class*="awsui_main_"],
          .pulse-ws-body [class*="awsui_content-wrapper_"],
          .pulse-ws-body main {
            height: 100% !important;
            min-height: 0 !important;
            overflow: hidden !important;
            padding: 0 !important;
          }
          .pulse-ws-center-scroll {
            height: 100%;
            overflow-y: auto;
            overflow-x: hidden;
            padding: 14px 18px 28px;
            box-sizing: border-box;
            background: ${isDark ? '#000000' : '#F4F4F2'};
          }
          .pulse-ws-toast-slot {
            position: fixed;
            top: 58px;
            inset-inline-end: 20px;
            z-index: 1200;
            width: min(440px, calc(100vw - 32px));
            pointer-events: none;
          }
          .pulse-ws-toast-slot > * {
            pointer-events: auto;
          }
          /* Active sidebar link & focus ring in Signal Orange #FF6B00 */
          .pulse-ws-body [class*="awsui_link-active"] {
            color: #FF6B00 !important;
            font-weight: 700 !important;
          }
          .pulse-ws-shell :focus-visible {
            outline: 2px solid #FF6B00 !important;
            outline-offset: 1px;
          }
          /* Zero horizontal table scrolling + crisp column dividers + tabular numerals */
          .pulse-ws-shell [class*="awsui_wrapper_"][class*="table"],
          .pulse-ws-shell div[class*="awsui_wrapper_"] {
            overflow-x: hidden !important;
          }
          .pulse-ws-shell table {
            width: 100% !important;
            table-layout: fixed !important;
            border-collapse: collapse !important;
            font-variant-numeric: tabular-nums;
          }
          .pulse-ws-shell table th,
          .pulse-ws-shell table td {
            padding: 7px 8px !important;
            font-size: 12px !important;
            line-height: 1.35 !important;
            vertical-align: middle !important;
            border-inline-end: 1px solid ${isDark ? '#262626' : '#E6E6E2'} !important;
            border-bottom: 1px solid ${isDark ? '#262626' : '#E6E6E2'} !important;
            overflow-wrap: anywhere !important;
            word-break: break-word !important;
          }
          .pulse-ws-shell table th:last-child,
          .pulse-ws-shell table td:last-child {
            border-inline-end: none !important;
          }
          .pulse-ws-shell table thead th {
            background: ${isDark ? '#161616' : '#F4F4F2'} !important;
            font-size: 11px !important;
            font-weight: 700 !important;
            letter-spacing: 0.01em;
            color: ${isDark ? '#E5E5E5' : '#111111'} !important;
            border-bottom: 2px solid ${isDark ? '#333333' : '#DCDCDC'} !important;
          }
          .pulse-clamp-2 {
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            text-overflow: ellipsis;
            line-height: 1.3;
          }
          .pulse-tabular {
            font-variant-numeric: tabular-nums;
          }
          .pulse-ws-shell table td button[class*="inline-link"] {
            font-size: 11.5px !important;
            padding: 0 !important;
          }
        `}</style>

        {/* Permanent Pure #000000 Top Navigation Bar */}
        <div ref={topNavWrapperRef} className="pulse-ws-topnav-lock">
          <TopNavigation
            identity={{
              href: '#explorer',
              title: '',
              logo: {
                src: MERCENTA_ASSETS.pulseLogoDarkBg,
                alt: 'Pulse by Mercenta',
              },
              onFollow: (e) => {
                e.preventDefault();
                setActiveScreen('explorer');
              },
            }}
            utilities={[
              {
                type: 'menu-dropdown',
                text: `${mpMeta.code} (${mpMeta.currencyCode})`,
                iconName: 'globe',
                ariaLabel: 'Switch Amazon marketplace',
                items: MARKETPLACES.map((m) => ({
                  id: m.code,
                  text: `${m.code} — ${m.country} (${m.domain} · ${m.currencyCode})`,
                })),
                onItemClick: ({ detail }) => {
                  const next = detail.id as Marketplace;
                  const meta = getMarketplaceMeta(next);
                  onMarketplaceChange(next);
                  pushNotification(
                    `Marketplace set to ${meta.country} (${meta.currencyCode}).`,
                    'info'
                  );
                },
              },
              {
                type: 'menu-dropdown',
                text: langMeta.shortLabel,
                ariaLabel: 'Switch interface language',
                items: SUPPORTED_LANGUAGES.map((l) => ({
                  id: l.code,
                  text: l.label,
                })),
                onItemClick: ({ detail }) => {
                  const next = detail.id as LocaleCode;
                  onLocaleChange(next);
                  pushNotification(`Language changed to ${getLanguageMeta(next).label}.`, 'info');
                },
              },
              {
                type: 'button',
                variant: 'primary-button',
                text: appMode === 'FBA' ? strings.fbaSeller : strings.vendor1p,
                title: 'Toggle FBA Seller vs Vendor 1P Wholesale Mode',
                onClick: () => {
                  const nextMode: AppMode = appMode === 'FBA' ? 'VENDOR_1P' : 'FBA';
                  setAppMode(nextMode);
                  pushNotification(
                    `Mode set to ${nextMode === 'FBA' ? strings.fbaSeller : strings.vendor1p}.`,
                    'info'
                  );
                },
              },
              {
                type: 'button',
                text: themeMode === 'dark' ? strings.wsLightCards : strings.wsDarkCards,
                iconName: themeMode === 'dark' ? 'status-positive' : 'view-full',
                ariaLabel: 'Toggle Light or Dark workspace theme',
                onClick: () => handleThemeModeChange(themeMode === 'dark' ? 'light' : 'dark'),
              },
              {
                type: 'menu-dropdown',
                text: isPartner ? 'Partner · Free' : 'All-Access',
                iconName: 'user-profile',
                ariaLabel: currentUser && !isPartner ? 'Account and billing details' : 'Account and plan details',
                items: [
                  {
                    id: 'plan',
                    text: `Plan: ${planBadgeLabel}`,
                    disabled: true,
                  },
                  {
                    id: 'email',
                    text: currentUser?.email ?? 'Workspace Member',
                    disabled: true,
                  },
                  {
                    id: 'coverage',
                    text: 'Coverage: 21 Global Marketplaces',
                    disabled: true,
                  },
                  ...(currentUser && !isPartner && !isPaid
                    ? [
                        { id: 'upgrade-stripe', text: 'Upgrade with Stripe' },
                        { id: 'upgrade-paypal', text: 'Upgrade with PayPal' },
                      ]
                    : []),
                  ...(currentUser && isPaid
                    ? [{ id: 'manage-billing', text: 'Manage billing' }]
                    : []),
                  {
                    id: 'landing',
                    text: strings.wsBackToLanding,
                  },
                  ...(currentUser
                    ? [
                        {
                          id: 'signout',
                          text: strings.wsSignOut,
                        },
                      ]
                    : []),
                ],
                onItemClick: async ({ detail }) => {
                  if (detail.id === 'landing') onBackToLanding();
                  if (detail.id === 'signout') onSignOut();
                  if (!currentUser || isPartner) return;
                  if (detail.id === 'manage-billing') {
                    const url = await openManageBilling(currentUser.email);
                    if (url) window.location.assign(url);
                    else pushNotification('Billing portal is unavailable. Try again later.', 'error');
                  }
                  if (detail.id === 'upgrade-stripe' || detail.id === 'upgrade-paypal') {
                    const result = await startBackendCheckout({
                      email: currentUser.email,
                      billingCycle: 'monthly',
                      provider: detail.id === 'upgrade-stripe' ? 'stripe' : 'paypal',
                    });
                    if (result?.url) window.location.assign(result.url);
                    else pushNotification('Checkout is unavailable. No charge was made.', 'error');
                  }
                },
              },
            ]}
          />
        </div>

        {/* Auto-dismissing 4-second Floating Toast Stack */}
        {notifications.length > 0 && (
          <div className="pulse-ws-toast-slot" role="status" aria-live="polite">
            <Flashbar items={notifications} stackItems />
          </div>
        )}

        {/* Fixed Left Sidebar + Vertically Scrolling Center Content Pane */}
        <div className="pulse-ws-body">
          <AppLayout
            navigationOpen={navOpen}
            onNavigationChange={({ detail }) => setNavOpen(detail.open)}
            toolsHide
            navigationWidth={232}
            disableContentPaddings
            navigation={
              <SideNavigation
                activeHref={`#${activeScreen}`}
                header={{ text: 'Pulse Suite', href: '#explorer' }}
                onFollow={(event) => {
                  event.preventDefault();
                  const target = event.detail.href.replace('#', '');
                  setActiveScreen(target as ScreenId);
                }}
                items={navItems}
              />
            }
            content={
              <div ref={centerScrollRef} className="pulse-ws-center-scroll">
                <SpaceBetween size="m">
                  {/* Compact Mode Switcher & Account Status Line */}
                  <SpaceBetween direction="horizontal" size="m" alignItems="center">
                    <SegmentedControl
                      selectedId={appMode}
                      onChange={({ detail }) => {
                        const next = detail.selectedId as AppMode;
                        setAppMode(next);
                        pushNotification(
                          `Workspace lens set to ${next === 'FBA' ? strings.fbaSeller : strings.vendor1p}.`,
                          'info'
                        );
                      }}
                      label="Operating mode toggle"
                      options={[
                        { id: 'FBA', text: strings.fbaSeller },
                        { id: 'VENDOR_1P', text: strings.vendor1p },
                      ]}
                    />

                    <Badge color={isPartner ? 'green' : 'blue'}>{planBadgeLabel}</Badge>

                    <Box variant="small" color="text-body-secondary">
                      {strings.wsFocusedAsin}: <strong className="pulse-tabular">{activeProduct.asin}</strong>
                    </Box>
                  </SpaceBetween>

                  {/* Global Hero Amazon URL / ASIN / Keyword Search Bar */}
                  <WorkspaceHeroSearch
                    query={globalQuery}
                    marketplace={marketplace}
                    activeProduct={activeProduct}
                    onAnalyze={handleGlobalAnalyze}
                    onClear={() => setGlobalQuery('')}
                  />

                  {renderActiveScreen()}

                  <BrandMarkFooter themeMode={themeMode} marketplace={marketplace} />
                </SpaceBetween>
              </div>
            }
          />
        </div>
      </div>
    </I18nProvider>
  );
}
