import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import {
  getMarketplaceMeta,
  MARKETPLACES,
  type Marketplace,
} from '../services/apiService.ts';
import type { AuthUser, BillingCycle } from '../services/authService.ts';
import {
  getLanguageMeta,
  getStrings,
  SUPPORTED_LANGUAGES,
  type LocaleCode,
} from '../services/i18nService.ts';
import { MERCENTA_ASSETS } from '../theme/mercentaTheme.ts';
import type { AuthTrigger } from '../App.tsx';
import AuthModal from './AuthModal.tsx';

interface LandingPageProps {
  locale: LocaleCode;
  onLocaleChange: (locale: LocaleCode) => void;
  marketplace: Marketplace;
  onMarketplaceChange: (mp: Marketplace) => void;
  currentUser: AuthUser | null;
  pendingQuery?: string;
  authTrigger?: AuthTrigger | null;
  onLaunchSearch: (query: string) => void;
  onEnterWorkspace: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

const SAMPLE_CHIPS = [
  { label: 'B0C9K8M2UK', value: 'B0C9K8M2UK' },
  { label: 'amazon.co.uk/dp/B09XYZ123', value: 'https://www.amazon.co.uk/dp/B09XYZ123' },
  { label: 'BrewCraft UK', value: 'BrewCraft UK' },
];

type EcosystemBrandId =
  | 'amz-advisers'
  | 'revenuegeeks'
  | 'smartscout'
  | 'techcrunch'
  | 'channelx'
  | 'ecomcy'
  | 'reddit'
  | 'liris';

const ECOSYSTEM_BRANDS: Array<{ id: EcosystemBrandId; name: string }> = [
  { id: 'amz-advisers', name: 'AMZ Advisers' },
  { id: 'revenuegeeks', name: 'RevenueGeeks' },
  { id: 'smartscout', name: 'SmartScout' },
  { id: 'techcrunch', name: 'TechCrunch' },
  { id: 'channelx', name: 'ChannelX' },
  { id: 'ecomcy', name: 'Ecomcy' },
  { id: 'reddit', name: 'Reddit' },
  { id: 'liris', name: 'LIRIS' },
];

function EcosystemLogoLockup({ id, name }: { id: EcosystemBrandId; name: string }) {
  const renderIcon = () => {
    switch (id) {
      case 'amz-advisers':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 18L12 4L20 18H16.2L12 10.6L7.8 18H4Z" fill="currentColor" />
            <rect x="9.5" y="15.5" width="5" height="2.5" rx="0.5" fill="currentColor" />
          </svg>
        );
      case 'revenuegeeks':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3" y="13" width="4" height="7" rx="1" fill="currentColor" />
            <rect x="10" y="9" width="4" height="11" rx="1" fill="currentColor" />
            <rect x="17" y="4" width="4" height="16" rx="1" fill="currentColor" />
          </svg>
        );
      case 'smartscout':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2.4" />
            <circle cx="11" cy="11" r="2.2" fill="currentColor" />
            <path d="M16 16L20.5 20.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        );
      case 'techcrunch':
        return (
          <svg width="24" height="18" viewBox="0 0 28 20" fill="none" aria-hidden="true">
            <path d="M1 2H13V6H9V18H5V6H1V2Z" fill="currentColor" />
            <path d="M15 2H27V6H19V14H27V18H15V2Z" fill="currentColor" />
          </svg>
        );
      case 'channelx':
        return (
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 4L12 12L4 20H8.5L14.2 14.2L20 20H20.5L16.5 16L20.5 4H16L12 10L8.5 4H4Z" fill="currentColor" />
          </svg>
        );
      case 'ecomcy':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M4 7.5L12 12L20 7.5M12 12V21" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        );
      case 'reddit':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <ellipse cx="12" cy="13.5" rx="7.5" ry="5.5" stroke="currentColor" strokeWidth="2" />
            <circle cx="9.2" cy="13" r="1.2" fill="currentColor" />
            <circle cx="14.8" cy="13" r="1.2" fill="currentColor" />
            <path d="M12 8L13.5 4L17.5 4.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="18.2" cy="5" r="1.3" fill="currentColor" />
          </svg>
        );
      case 'liris':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="4" height="16" rx="1" fill="currentColor" />
            <rect x="10.5" y="9" width="4" height="11" rx="1" fill="currentColor" opacity="0.72" />
            <circle cx="18.5" cy="17.5" r="2.5" fill="currentColor" />
          </svg>
        );
    }
  };

  return (
    <span className="pulse-ecosystem-item">
      {renderIcon()}
      <span
        style={{
          fontSize: id === 'techcrunch' ? 15 : 14.5,
          fontWeight: id === 'techcrunch' || id === 'liris' ? 800 : 700,
          letterSpacing: id === 'liris' ? '0.12em' : '-0.02em',
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {name}
      </span>
    </span>
  );
}

const BENTO_MODULES = [
  {
    id: 'explorer',
    index: '01',
    title: 'Product & Niche Explorer',
    desc: 'Instant 5-KPI summary strip, studio thumbnails, 30-day BSR velocity, Seller Type badges, and opportunity scoring across 21 Amazon catalogs.',
    visual: 'bars' as const,
    span: 'wide' as const,
  },
  {
    id: 'brand',
    index: '02',
    title: 'Brand & Storefront Analyzer',
    desc: 'Audit any storefront to uncover Amazon 1P vs. 3P Buy Box share, active SKU counts, and exportable CSV reports.',
    visual: 'split' as const,
    span: 'normal' as const,
  },
  {
    id: 'calculator',
    index: '03',
    title: 'Dual FBA & 1P Profit Calc',
    desc: 'Switch effortlessly between FBA fee waterfalls, Vendor 1P wholesale PO margins, local tax/VAT rates, and supplier cost benchmarks.',
    visual: 'spark' as const,
    span: 'normal' as const,
  },
  {
    id: 'keywords',
    index: '04',
    title: 'Keyword & PPC Bid Finder',
    desc: 'Spot high-intent terms, suggested CPC bids, break-even ACoS, and missing SEO keywords across titles and bullet points.',
    visual: 'bars' as const,
    span: 'normal' as const,
  },
  {
    id: 'reviews',
    index: '05',
    title: 'Review & Pain-Point Analyzer',
    desc: 'Synthesize customer complaints, star-rating themes, and packaging defects directly into product differentiation ideas.',
    visual: 'dots' as const,
    span: 'normal' as const,
  },
  {
    id: 'tracker',
    index: '06',
    title: 'Stock & Buy Box Alerts',
    desc: 'Monitor inventory burn rates, Buy Box hijacks, and 30-day BSR/price curves with instant CSV watchlist export.',
    visual: 'spark' as const,
    span: 'normal' as const,
  },
  {
    id: 'studio',
    index: '07',
    title: 'Listing & Niche Studio',
    desc: 'Draft conversion-ready Amazon titles, bullet points, backend search terms, and wholesale pitch positioning in seconds.',
    visual: 'lines' as const,
    span: 'normal' as const,
  },
  {
    id: 'spapi',
    index: '08',
    title: 'Global SP-API Readiness',
    desc: 'Connect regional Seller or Vendor Central credentials across EU/UK, North America, APAC, and MENA whenever you are ready.',
    visual: 'split' as const,
    span: 'wide' as const,
  },
];

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const listener = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);
  return reduced;
}

function useCountUp(target: number, durationMs = 650, disabled = false): number {
  const [value, setValue] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    if (disabled) {
      setValue(target);
      prevRef.current = target;
      return;
    }
    const startVal = prevRef.current;
    prevRef.current = target;
    let raf = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(startVal + (target - startVal) * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs, disabled]);

  return value;
}

function BentoMiniVisual({ kind }: { kind: 'bars' | 'split' | 'spark' | 'dots' | 'lines' }) {
  if (kind === 'bars') {
    const heights = [42, 68, 52, 86, 62, 94, 78, 88];
    return (
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 42, marginTop: 18 }}>
        {heights.map((h, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: `${h}%`,
              borderRadius: 3,
              background: i === 5 || i === 7 ? '#FF6B00' : i % 2 === 0 ? '#1A1A1A' : '#DCDCDC',
            }}
          />
        ))}
      </div>
    );
  }
  if (kind === 'split') {
    return (
      <div style={{ marginTop: 18 }}>
        <div style={{ display: 'flex', height: 12, borderRadius: 6, overflow: 'hidden', gap: 2 }}>
          <div style={{ width: '58%', background: '#FF6B00' }} />
          <div style={{ width: '29%', background: '#000000' }} />
          <div style={{ width: '13%', background: '#DCDCDC' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 7, fontSize: 11, color: '#666666' }}>
          <span>1P Retail 58%</span>
          <span>FBA 29%</span>
          <span>FBM 13%</span>
        </div>
      </div>
    );
  }
  if (kind === 'spark') {
    return (
      <svg viewBox="0 0 220 44" style={{ width: '100%', height: 42, marginTop: 18, overflow: 'visible' }}>
        <path
          d="M2,36 L34,28 L66,31 L98,18 L130,22 L162,11 L194,14 L218,5"
          fill="none"
          stroke="#FF6B00"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="218" cy="5" r="4" fill="#FF6B00" />
      </svg>
    );
  }
  if (kind === 'dots') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 22 }}>
        {[
          { label: 'Positive', pct: 74, color: '#000000' },
          { label: 'Neutral', pct: 16, color: '#A3A3A3' },
          { label: 'Pain pts', pct: 10, color: '#FF6B00' },
        ].map((item) => (
          <div
            key={item.label}
            style={{
              flex: 1,
              border: '1px solid #DCDCDC',
              borderRadius: 6,
              padding: '6px 8px',
              background: '#F4F4F2',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10, color: '#666666' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: item.color }} />
              {item.label}
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#000000' }}>{item.pct}%</div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 20 }}>
      {[92, 74, 84].map((w, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: i === 0 ? '#FF6B00' : '#000000' }} />
          <div style={{ height: 7, width: `${w}%`, borderRadius: 4, background: i === 0 ? '#111111' : '#DCDCDC' }} />
        </div>
      ))}
    </div>
  );
}

export default function LandingPage({
  locale,
  onLocaleChange,
  marketplace,
  onMarketplaceChange,
  currentUser,
  pendingQuery = '',
  authTrigger = null,
  onLaunchSearch,
  onEnterWorkspace,
  onAuthenticated,
}: LandingPageProps) {
  const strings = getStrings(locale);
  const langMeta = getLanguageMeta(locale);
  const mpMeta = getMarketplaceMeta(marketplace);
  const reducedMotion = usePrefersReducedMotion();

  const [query, setQuery] = useState('');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('annual');
  const [previewMode, setPreviewMode] = useState<'FBA' | 'VENDOR_1P'>('FBA');
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'seller' | 'partner'>('seller');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signup');
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  // Cursor spotlight inside hero
  const [spotlight, setSpotlight] = useState({ x: 50, y: 38 });
  // 3D tilt inside hero telemetry console
  const [tilt, setTilt] = useState({ rx: 4, ry: -3 });

  // Scroll-reveal tracking for bento grid
  const bentoRef = useRef<HTMLDivElement | null>(null);
  const [bentoVisible, setBentoVisible] = useState(false);

  useEffect(() => {
    const el = bentoRef.current;
    if (!el) return;
    if (reducedMotion) {
      setBentoVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setBentoVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reducedMotion]);

  useEffect(() => {
    if (authTrigger) {
      setAuthTab(authTrigger.tab);
      setAuthMode(authTrigger.mode);
      setAuthOpen(true);
    }
  }, [authTrigger]);

  const openAuth = (tab: 'seller' | 'partner', mode: 'signin' | 'signup') => {
    setAuthTab(tab);
    setAuthMode(mode);
    setAuthOpen(true);
  };

  const handleHeroSubmit = (e: FormEvent) => {
    e.preventDefault();
    onLaunchSearch(query.trim() || 'B0C9K8M2UK');
  };

  const handleHeroMouseMove = (e: ReactMouseEvent<HTMLElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlight({ x, y });
  };

  const handleConsoleMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 10, ry: px * 12 });
  };

  // Animated counters for the live console
  const liveMarginTarget = previewMode === 'FBA' ? 28.4 : 22.8;
  const liveRevenueTarget = previewMode === 'FBA' ? 48.2 * mpMeta.fxFromGbp : 31.6 * mpMeta.fxFromGbp;
  const liveScoreTarget = previewMode === 'FBA' ? 8.6 : 9.1;

  const animatedMargin = useCountUp(liveMarginTarget, 550, reducedMotion);
  const animatedRevenue = useCountUp(liveRevenueTarget, 550, reducedMotion);
  const animatedScore = useCountUp(liveScoreTarget, 550, reducedMotion);

  const fxPrice = useMemo(() => {
    const val = 54.99 * mpMeta.fxFromGbp;
    return val >= 500
      ? `${mpMeta.symbol}${Math.round(val).toLocaleString()}`
      : `${mpMeta.symbol}${val.toFixed(2)}`;
  }, [mpMeta]);

  const activePrice = billingCycle === 'annual' ? mpMeta.annualPriceLabel : mpMeta.monthlyPriceLabel;

  const sparkPath =
    previewMode === 'FBA'
      ? 'M4,76 L46,66 L88,70 L130,48 L172,54 L214,34 L256,38 L298,20 L340,14'
      : 'M4,62 L46,58 L88,50 L130,52 L172,38 L214,42 L256,28 L298,24 L340,18';

  const comparisonRows = [
    { tool: 'Pulse All-Access (Mercenta)', price: `${mpMeta.annualPriceLabel}–${mpMeta.monthlyPriceLabel}/mo`, fba: 'Included', v1p: 'Included', global: '21 Markets', highlight: true },
    { tool: 'AMZScout', price: '$59.99/mo + add-ons', fba: 'Included', v1p: 'Limited', global: '10 Markets', highlight: false },
    { tool: 'Jungle Scout', price: '$49–$149/mo', fba: 'Included', v1p: 'Enterprise only', global: '10 Markets', highlight: false },
    { tool: 'Helium 10', price: '$129–$359/mo', fba: 'Included', v1p: 'Add-on required', global: '14 Markets', highlight: false },
  ];

  return (
    <div
      className="pulse-landing-root"
      dir={langMeta.dir}
      style={{
        fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
        background: '#000000',
        color: '#FFFFFF',
        minHeight: '100vh',
        overflowX: 'clip',
      }}
    >
      {/* Scoped animations strictly for landing page */}
      <style>{`
        .pulse-landing-root * { box-sizing: border-box; }
        .pulse-landing-grid-bg {
          background-image:
            linear-gradient(to right, rgba(255,255,255,0.045) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.045) 1px, transparent 1px);
          background-size: 56px 56px;
        }
        @keyframes pulseRadarExpand {
          0% { transform: translate(-50%, -50%) scale(0.55); opacity: 0.55; }
          100% { transform: translate(-50%, -50%) scale(2.15); opacity: 0; }
        }
        @keyframes pulseNodeFloat {
          0%, 100% { transform: translateY(0px); opacity: 0.8; }
          50% { transform: translateY(-10px); opacity: 1; }
        }
        @keyframes pulseMarqueeScroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes pulseSparkDraw {
          from { stroke-dashoffset: 480; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes pulseFadeUp {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .pulse-radar-ring {
          position: absolute;
          left: 50%;
          top: 42%;
          width: 420px;
          height: 420px;
          border-radius: 50%;
          border: 1px solid rgba(255, 107, 0, 0.34);
          pointer-events: none;
          animation: pulseRadarExpand 6.8s ease-out infinite;
        }
        .pulse-radar-ring.r2 { animation-delay: 2.2s; }
        .pulse-radar-ring.r3 { animation-delay: 4.4s; }
        .pulse-marquee-mask {
          overflow: hidden;
          width: 100%;
          -webkit-mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
          mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
        }
        .pulse-marquee-track {
          display: flex;
          align-items: center;
          width: max-content;
          animation: pulseMarqueeScroll 38s linear infinite;
          will-change: transform;
        }
        .pulse-marquee-mask:hover .pulse-marquee-track {
          animation-play-state: paused;
        }
        .pulse-ecosystem-item {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          color: #A3A3A3;
          padding: 6px 34px;
          transition: color 0.18s ease, opacity 0.18s ease;
          opacity: 0.86;
          user-select: none;
        }
        .pulse-ecosystem-item:hover {
          color: #FFFFFF;
          opacity: 1;
        }
        .pulse-spark-line {
          stroke-dasharray: 480;
          stroke-dashoffset: 0;
          animation: pulseSparkDraw 1.05s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .pulse-fade-up {
          animation: pulseFadeUp 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .pulse-bento-card {
          background: #FFFFFF;
          border: 1px solid #DCDCDC;
          border-radius: 14px;
          padding: 24px;
          transition: transform 0.24s ease, border-color 0.24s ease, box-shadow 0.24s ease, opacity 0.55s ease;
        }
        .pulse-bento-card:hover {
          transform: translateY(-4px);
          border-color: #FF6B00;
          box-shadow: 0 18px 42px rgba(0, 0, 0, 0.08);
        }
        .pulse-nav-link {
          color: #A3A3A3;
          text-decoration: none;
          font-size: 13px;
          font-weight: 500;
          transition: color 0.18s ease;
        }
        .pulse-nav-link:hover { color: #FFFFFF; }
        @media (prefers-reduced-motion: reduce) {
          .pulse-radar-ring,
          .pulse-marquee-track,
          .pulse-spark-line,
          .pulse-fade-up,
          .pulse-float-node {
            animation: none !important;
          }
          .pulse-bento-card {
            transition: none !important;
          }
        }
        @media (max-width: 900px) {
          .pulse-hero-console-grid { grid-template-columns: 1fr !important; }
          .pulse-bento-grid { grid-template-columns: 1fr !important; }
          .pulse-bento-span-wide { grid-column: span 1 !important; }
          .pulse-nav-links { display: none !important; }
        }
      `}</style>

      {/* Sticky Dark Glassmorphic Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          background: 'rgba(0, 0, 0, 0.82)',
          backdropFilter: 'blur(14px)',
          borderBottom: '1px solid #262626',
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            padding: '13px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <a
            href="#top"
            aria-label="Pulse by Mercenta"
            style={{
              display: 'flex',
              alignItems: 'center',
              textDecoration: 'none',
              color: '#FFFFFF',
              flexShrink: 0,
            }}
          >
            <img
              src={MERCENTA_ASSETS.pulseLogoDarkBg}
              alt="Pulse by Mercenta"
              style={{
                height: 28,
                width: 'auto',
                objectFit: 'contain',
                display: 'block',
                flexShrink: 0,
              }}
            />
          </a>

          <nav className="pulse-nav-links" style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
            <a href="#features" className="pulse-nav-link">{strings.navFeatures}</a>
            <a href="#dual-mode" className="pulse-nav-link">{strings.navDualMode}</a>
            <a href="#pricing" className="pulse-nav-link">{strings.navPricing}</a>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* 10-Language Selector */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                aria-label="Select language"
                style={{
                  background: '#0F0F0F',
                  border: '1px solid #262626',
                  color: '#FFFFFF',
                  borderRadius: 8,
                  padding: '7px 11px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span style={{ color: '#FF6B00' }}>●</span>
                {langMeta.shortLabel}
              </button>
              {langMenuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    insetInlineEnd: 0,
                    minWidth: 200,
                    background: '#0F0F0F',
                    border: '1px solid #262626',
                    borderRadius: 10,
                    padding: 6,
                    boxShadow: '0 18px 48px rgba(0,0,0,0.72)',
                    zIndex: 120,
                  }}
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        onLocaleChange(lang.code);
                        setLangMenuOpen(false);
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'start',
                        padding: '8px 10px',
                        borderRadius: 6,
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: 12,
                        fontWeight: lang.code === locale ? 700 : 500,
                        background: lang.code === locale ? '#262626' : 'transparent',
                        color: lang.code === locale ? '#FF6B00' : '#FFFFFF',
                      }}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {currentUser ? (
              <button
                type="button"
                onClick={onEnterWorkspace}
                style={{
                  background: '#FF6B00',
                  color: '#000000',
                  border: 'none',
                  borderRadius: 8,
                  padding: '8px 16px',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {strings.openWorkspace}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuth('seller', 'signin')}
                  style={{
                    background: 'transparent',
                    color: '#FFFFFF',
                    border: '1px solid #262626',
                    borderRadius: 8,
                    padding: '8px 14px',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {strings.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => openAuth('seller', 'signup')}
                  style={{
                    background: '#FF6B00',
                    color: '#000000',
                    border: 'none',
                    borderRadius: 8,
                    padding: '8px 16px',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {strings.tryFree}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Kinetic Obsidian Hero */}
      <section
        id="top"
        onMouseMove={handleHeroMouseMove}
        className="pulse-landing-grid-bg"
        style={{
          position: 'relative',
          backgroundColor: '#000000',
          padding: '68px 20px 56px',
          overflow: 'hidden',
          borderBottom: '1px solid #262626',
        }}
      >
        {/* Cursor-tracking neutral + orange spotlight */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: `radial-gradient(520px circle at ${spotlight.x}% ${spotlight.y}%, rgba(255,107,0,0.14), rgba(0,0,0,0) 68%)`,
          }}
        />

        {/* Concentric Signal Orange radar pulse waves */}
        <div aria-hidden="true" className="pulse-radar-ring" />
        <div aria-hidden="true" className="pulse-radar-ring r2" />
        <div aria-hidden="true" className="pulse-radar-ring r3" />

        {/* Floating glowing data nodes */}
        {[
          { left: '11%', top: '24%', delay: '0s' },
          { left: '88%', top: '28%', delay: '1.1s' },
          { left: '16%', top: '68%', delay: '2.0s' },
          { left: '84%', top: '64%', delay: '0.6s' },
        ].map((node, i) => (
          <div
            key={i}
            aria-hidden="true"
            className="pulse-float-node"
            style={{
              position: 'absolute',
              left: node.left,
              top: node.top,
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: '#FF6B00',
              boxShadow: '0 0 18px 4px rgba(255,107,0,0.45)',
              pointerEvents: 'none',
              animation: `pulseNodeFloat 4.2s ease-in-out ${node.delay} infinite`,
            }}
          />
        ))}

        <div style={{ position: 'relative', zIndex: 2, maxWidth: 1140, margin: '0 auto' }}>
          {/* Eyebrow */}
          <div className="pulse-fade-up" style={{ textAlign: 'center', marginBottom: 20 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 14px',
                borderRadius: 999,
                border: '1px solid #262626',
                background: '#0F0F0F',
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.1em',
                color: '#FFFFFF',
              }}
            >
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#FF6B00' }} />
              {strings.heroEyebrow}
            </span>
          </div>

          <h1
            className="pulse-fade-up"
            style={{
              textAlign: 'center',
              fontSize: 'clamp(34px, 5vw, 60px)',
              lineHeight: 1.07,
              letterSpacing: '-0.035em',
              fontWeight: 800,
              maxWidth: 920,
              margin: '0 auto 18px',
            }}
          >
            {strings.heroTitle}
          </h1>

          <p
            className="pulse-fade-up"
            style={{
              textAlign: 'center',
              fontSize: 'clamp(15px, 1.8vw, 18px)',
              lineHeight: 1.6,
              color: '#A3A3A3',
              maxWidth: 700,
              margin: '0 auto 30px',
            }}
          >
            {strings.heroSubtitle}
          </p>

          {/* Hero Amazon URL / ASIN / Keyword Search Bar + 21-country selector */}
          <form
            onSubmit={handleHeroSubmit}
            className="pulse-fade-up"
            style={{
              maxWidth: 820,
              margin: '0 auto',
              background: '#0F0F0F',
              border: '1px solid #262626',
              borderRadius: 14,
              padding: 8,
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              boxShadow: '0 24px 64px rgba(0, 0, 0, 0.65)',
            }}
          >
            <select
              value={marketplace}
              onChange={(e) => onMarketplaceChange(e.target.value as Marketplace)}
              aria-label="Select Amazon marketplace country"
              style={{
                background: '#000000',
                color: '#FFFFFF',
                border: '1px solid #262626',
                borderRadius: 9,
                padding: '11px 12px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                minWidth: 118,
              }}
            >
              {MARKETPLACES.map((m) => (
                <option key={m.code} value={m.code} style={{ background: '#0F0F0F', color: '#FFFFFF' }}>
                  {m.code} · {m.currencyCode}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={strings.searchPlaceholder}
              aria-label={strings.searchPlaceholder}
              style={{
                flex: '1 1 260px',
                background: 'transparent',
                border: 'none',
                color: '#FFFFFF',
                fontSize: 14,
                padding: '10px 12px',
                outline: 'none',
              }}
            />

            <button
              type="submit"
              style={{
                background: '#FF6B00',
                color: '#000000',
                border: 'none',
                borderRadius: 9,
                padding: '12px 24px',
                fontSize: 14,
                fontWeight: 800,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {strings.analyze} →
            </button>
          </form>

          {/* Sample Chips */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              marginTop: 14,
              fontSize: 12,
              color: '#A3A3A3',
            }}
          >
            <span>{strings.trySample}</span>
            {SAMPLE_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => onLaunchSearch(chip.value)}
                style={{
                  background: '#0F0F0F',
                  border: '1px solid #262626',
                  color: '#FFFFFF',
                  borderRadius: 6,
                  padding: '5px 10px',
                  fontSize: 12,
                  fontFamily: 'monospace',
                  cursor: 'pointer',
                }}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* 3D Mouse-Tilt-Reactive Live Telemetry Console */}
          <div
            style={{
              perspective: 1200,
              maxWidth: 960,
              margin: '42px auto 0',
            }}
          >
            <div
              onMouseMove={handleConsoleMouseMove}
              onMouseLeave={() => setTilt({ rx: 3, ry: -2 })}
              style={{
                background: '#0F0F0F',
                border: '1px solid #262626',
                borderRadius: 16,
                padding: 24,
                boxShadow: '0 40px 100px rgba(0, 0, 0, 0.8)',
                transform: reducedMotion
                  ? 'none'
                  : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                transition: 'transform 0.18s ease-out',
              }}
            >
              {/* Console Top Bar */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  paddingBottom: 16,
                  marginBottom: 18,
                  borderBottom: '1px solid #262626',
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: '#A3A3A3', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                    Live Telemetry Console · {mpMeta.domain}
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 700, marginTop: 2 }}>
                    B0C9K8M2UK · Electric Gooseneck Pour-Over Kettle · {fxPrice}
                  </div>
                </div>

                {/* Live morph toggle right inside console */}
                <div
                  style={{
                    display: 'inline-flex',
                    background: '#000000',
                    border: '1px solid #262626',
                    borderRadius: 8,
                    padding: 3,
                    gap: 4,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setPreviewMode('FBA')}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 6,
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: 12,
                      fontWeight: 700,
                      background: previewMode === 'FBA' ? '#FF6B00' : 'transparent',
                      color: previewMode === 'FBA' ? '#000000' : '#A3A3A3',
                    }}
                  >
                    {strings.fbaSeller}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('VENDOR_1P')}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 6,
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: 12,
                      fontWeight: 700,
                      background: previewMode === 'VENDOR_1P' ? '#FF6B00' : 'transparent',
                      color: previewMode === 'VENDOR_1P' ? '#000000' : '#A3A3A3',
                    }}
                  >
                    {strings.vendor1p}
                  </button>
                </div>
              </div>

              <div
                className="pulse-hero-console-grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.25fr 1fr',
                  gap: 20,
                  alignItems: 'center',
                }}
              >
                {/* Live-drawing SVG sparkline panel */}
                <div
                  style={{
                    background: '#000000',
                    border: '1px solid #262626',
                    borderRadius: 12,
                    padding: 18,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
                    <span style={{ fontSize: 12, color: '#A3A3A3' }}>
                      {previewMode === 'FBA' ? '30-Day FBA Revenue Velocity' : '30-Day Vendor 1P PO Run-Rate'}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#FF6B00' }}>
                      {previewMode === 'FBA' ? '+18.4% MoM' : 'PO Confirmed'}
                    </span>
                  </div>
                  <svg viewBox="0 0 344 88" style={{ width: '100%', height: 92, overflow: 'visible' }}>
                    <line x1="0" y1="22" x2="344" y2="22" stroke="#1E1E1E" strokeDasharray="3 4" />
                    <line x1="0" y1="54" x2="344" y2="54" stroke="#1E1E1E" strokeDasharray="3 4" />
                    <path
                      key={previewMode}
                      d={sparkPath}
                      fill="none"
                      stroke="#FF6B00"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="pulse-spark-line"
                    />
                    <circle
                      cx="340"
                      cy={previewMode === 'FBA' ? 14 : 18}
                      r="5"
                      fill="#FF6B00"
                    />
                  </svg>
                </div>

                {/* Animated KPI tiles */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div style={{ background: '#000000', border: '1px solid #262626', borderRadius: 10, padding: 14 }}>
                    <div style={{ fontSize: 11, color: '#A3A3A3' }}>
                      {previewMode === 'FBA' ? 'Net FBA Margin' : 'Distributor Margin'}
                    </div>
                    <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4, color: '#FFFFFF' }}>
                      {animatedMargin.toFixed(1)}%
                    </div>
                    <div style={{ fontSize: 11, color: '#FF6B00', marginTop: 2 }}>
                      {previewMode === 'FBA' ? 'After PPC & fees' : `Ex-${mpMeta.defaultTaxPct}% tax`}
                    </div>
                  </div>

                  <div style={{ background: '#000000', border: '1px solid #262626', borderRadius: 10, padding: 14 }}>
                    <div style={{ fontSize: 11, color: '#A3A3A3' }}>
                      {previewMode === 'FBA' ? 'Est. Monthly Rev' : 'Est. Monthly PO'}
                    </div>
                    <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4, color: '#FFFFFF' }}>
                      {mpMeta.symbol}
                      {animatedRevenue.toFixed(1)}K
                    </div>
                    <div style={{ fontSize: 11, color: '#A3A3A3', marginTop: 2 }}>
                      {mpMeta.currencyCode} · Live FX
                    </div>
                  </div>

                  <div style={{ background: '#000000', border: '1px solid #262626', borderRadius: 10, padding: 14 }}>
                    <div style={{ fontSize: 11, color: '#A3A3A3' }}>Opportunity Score</div>
                    <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4, color: '#FF6B00' }}>
                      {animatedScore.toFixed(1)} / 10
                    </div>
                    <div style={{ fontSize: 11, color: '#A3A3A3', marginTop: 2 }}>High demand</div>
                  </div>

                  <div style={{ background: '#000000', border: '1px solid #262626', borderRadius: 10, padding: 14 }}>
                    <div style={{ fontSize: 11, color: '#A3A3A3' }}>Buy Box Leader</div>
                    <div style={{ fontSize: 17, fontWeight: 800, marginTop: 8, color: '#FFFFFF' }}>
                      {previewMode === 'FBA' ? '3P FBA (68%)' : 'Amazon 1P (84%)'}
                    </div>
                    <div style={{ fontSize: 11, color: '#A3A3A3', marginTop: 4 }}>
                      {previewMode === 'FBA' ? '4 active sellers' : 'Co-op 6% est.'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ecosystem & Media Monochrome Logo Marquee (ONLY scrolling strip on page) */}
      <section
        aria-label="Featured and discussed across the Amazon ecosystem"
        style={{
          background: '#000000',
          borderBottom: '1px solid #262626',
          padding: '26px 0 30px',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            textAlign: 'center',
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.12em',
            color: '#737373',
            textTransform: 'uppercase',
            marginBottom: 18,
            padding: '0 20px',
          }}
        >
          FEATURED &amp; DISCUSSED ACROSS THE AMAZON ECOSYSTEM
        </div>
        <div className="pulse-marquee-mask">
          <div className="pulse-marquee-track">
            {[...ECOSYSTEM_BRANDS, ...ECOSYSTEM_BRANDS].map((brand, idx) => (
              <EcosystemLogoLockup key={`${brand.id}-${idx}`} id={brand.id} name={brand.name} />
            ))}
          </div>
        </div>
      </section>

      {/* Scroll-Triggered Light Bento Grid (#F4F4F2 canvas) */}
      <section id="features" style={{ background: '#F4F4F2', color: '#000000', padding: '88px 20px' }}>
        <div style={{ maxWidth: 1160, margin: '0 auto' }}>
          <div style={{ maxWidth: 680, marginBottom: 42 }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: '0.1em',
                color: '#FF6B00',
                textTransform: 'uppercase',
                marginBottom: 8,
              }}
            >
              {strings.featuresKicker}
            </div>
            <h2 style={{ fontSize: 'clamp(28px, 3.6vw, 42px)', letterSpacing: '-0.03em', fontWeight: 800, margin: '0 0 12px' }}>
              {strings.featuresTitle}
            </h2>
            <p style={{ fontSize: 16, lineHeight: 1.6, color: '#525252', margin: 0 }}>
              {strings.featuresSubtitle}
            </p>
          </div>

          <div
            ref={bentoRef}
            className="pulse-bento-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 18,
            }}
          >
            {BENTO_MODULES.map((mod, idx) => (
              <div
                key={mod.id}
                className={`pulse-bento-card ${mod.span === 'wide' ? 'pulse-bento-span-wide' : ''}`}
                onClick={onEnterWorkspace}
                style={{
                  gridColumn: mod.span === 'wide' ? 'span 2' : 'span 1',
                  cursor: 'pointer',
                  opacity: bentoVisible ? 1 : 0,
                  transform: bentoVisible ? 'translateY(0)' : 'translateY(20px)',
                  transitionDelay: reducedMotion ? '0ms' : `${idx * 45}ms`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#FF6B00', fontFamily: 'monospace' }}>
                    {mod.index}
                  </span>
                  <span style={{ fontSize: 12, color: '#A3A3A3' }}>↗</span>
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em', margin: '0 0 8px' }}>
                  {mod.title}
                </h3>
                <p style={{ fontSize: 14, lineHeight: 1.55, color: '#525252', margin: 0 }}>
                  {mod.desc}
                </p>
                <BentoMiniVisual kind={mod.visual} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dual-Mode FBA vs. Vendor 1P Showcase */}
      <section
        id="dual-mode"
        style={{
          background: '#000000',
          color: '#FFFFFF',
          padding: '84px 20px',
          borderTop: '1px solid #262626',
          borderBottom: '1px solid #262626',
        }}
      >
        <div style={{ maxWidth: 1160, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: 680, margin: '0 auto 38px' }}>
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', color: '#FF6B00', textTransform: 'uppercase', marginBottom: 8 }}>
              Dual Operating Lens
            </div>
            <h2 style={{ fontSize: 'clamp(28px, 3.6vw, 40px)', letterSpacing: '-0.03em', fontWeight: 800, margin: '0 0 12px' }}>
              Purpose-built for both 3P Sellers and 1P Wholesale Brands.
            </h2>
            <p style={{ fontSize: 15, color: '#A3A3A3', margin: 0 }}>
              Toggle the entire workspace between FBA unit economics and Vendor Central PO profitability in one click.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 20,
            }}
          >
            <div style={{ background: '#0F0F0F', border: '1px solid #262626', borderRadius: 14, padding: 28 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#FF6B00', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>
                {strings.fbaSeller} Mode
              </div>
              <h3 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 14px' }}>Scale profitable private label &amp; arbitrage SKUs</h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, color: '#D4D4D4' }}>
                <li>• Referral, FBA fulfillment, storage &amp; PPC buffer breakdown</li>
                <li>• Break-even ACoS and suggested CPC bid targets</li>
                <li>• Buy Box hijack and FBA seller-count monitoring</li>
                <li>• Factory unit cost benchmarks, MOQ &amp; lead times</li>
              </ul>
            </div>

            <div style={{ background: '#0F0F0F', border: '1px solid #FF6B00', borderRadius: 14, padding: 28 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#FF6B00', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>
                {strings.vendor1p} Mode
              </div>
              <h3 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 14px' }}>Protect wholesale margins &amp; Amazon Retail health</h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, color: '#D4D4D4' }}>
                <li>• Ex-VAT/tax retail margin waterfall across 21 regions</li>
                <li>• Co-op, damage &amp; freight allowance deductions</li>
                <li>• Monthly PO run-rate &amp; distributor net margin estimator</li>
                <li>• Amazon 1P vs. 3P Buy Box share audit per brand</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Single Flat All-Access Pricing + Competitor Comparison + Partner Banner */}
      <section id="pricing" style={{ background: '#F4F4F2', color: '#000000', padding: '88px 20px' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: 680, margin: '0 auto 30px' }}>
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', color: '#FF6B00', textTransform: 'uppercase', marginBottom: 8 }}>
              {strings.pricingKicker}
            </div>
            <h2 style={{ fontSize: 'clamp(28px, 3.6vw, 42px)', letterSpacing: '-0.03em', fontWeight: 800, margin: '0 0 12px' }}>
              {strings.pricingTitle}
            </h2>
            <p style={{ fontSize: 15, color: '#525252', margin: '0 0 22px' }}>
              {strings.pricingSubtitle}
            </p>

            {/* Monthly / Annual toggle */}
            <div
              style={{
                display: 'inline-flex',
                background: '#FFFFFF',
                border: '1px solid #DCDCDC',
                borderRadius: 10,
                padding: 4,
                gap: 4,
              }}
            >
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                style={{
                  padding: '9px 18px',
                  borderRadius: 7,
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 700,
                  background: billingCycle === 'monthly' ? '#000000' : 'transparent',
                  color: billingCycle === 'monthly' ? '#FFFFFF' : '#525252',
                }}
              >
                {strings.monthlyLabel}
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                style={{
                  padding: '9px 18px',
                  borderRadius: 7,
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 700,
                  background: billingCycle === 'annual' ? '#FF6B00' : 'transparent',
                  color: billingCycle === 'annual' ? '#000000' : '#525252',
                }}
              >
                {strings.annualLabel}
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 22,
              alignItems: 'stretch',
            }}
          >
            {/* Single Flat All-Access Card */}
            <div
              style={{
                background: '#000000',
                color: '#FFFFFF',
                border: '2px solid #FF6B00',
                borderRadius: 16,
                padding: 32,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', color: '#FF6B00' }}>
                    {strings.allAccessLabel}
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#A3A3A3' }}>
                    {mpMeta.country} ({mpMeta.currencyCode})
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 48, fontWeight: 800, letterSpacing: '-0.04em' }}>{activePrice}</span>
                  <span style={{ fontSize: 15, color: '#A3A3A3' }}>/ month</span>
                </div>
                <div style={{ fontSize: 13, color: '#A3A3A3', marginBottom: 20 }}>
                  {billingCycle === 'annual' ? `Billed annually at ${mpMeta.annualTotalLabel}` : 'Cancel anytime · No lock-in'}
                </div>

                <div
                  style={{
                    display: 'inline-block',
                    border: '1px solid #262626',
                    background: '#0F0F0F',
                    borderRadius: 6,
                    padding: '6px 10px',
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#FFFFFF',
                    marginBottom: 22,
                  }}
                >
                  ✓ {strings.guaranteeBadge}
                </div>

                <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 26px', display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, color: '#D4D4D4' }}>
                  <li>✓ All 8 Amazon research &amp; margin tools</li>
                  <li>✓ All 21 global Amazon marketplaces included</li>
                  <li>✓ Both FBA Seller &amp; Vendor 1P Wholesale modes</li>
                  <li>✓ Automated Buy Box &amp; price drop alerts</li>
                  <li>✓ Exportable CSV reports &amp; 10-language UI</li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => openAuth('seller', 'signup')}
                style={{
                  width: '100%',
                  background: '#FF6B00',
                  color: '#000000',
                  border: 'none',
                  borderRadius: 10,
                  padding: '14px 18px',
                  fontSize: 15,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {strings.getAllAccess} →
              </button>
            </div>

            {/* Competitor Comparison Table */}
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #DCDCDC',
                borderRadius: 16,
                padding: 28,
                overflowX: 'auto',
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>
                Compare against legacy Amazon suites
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #DCDCDC', textAlign: 'start', color: '#666666' }}>
                    <th style={{ padding: '10px 8px', textAlign: 'start' }}>Suite</th>
                    <th style={{ padding: '10px 8px', textAlign: 'start' }}>Price</th>
                    <th style={{ padding: '10px 8px', textAlign: 'start' }}>1P Wholesale</th>
                    <th style={{ padding: '10px 8px', textAlign: 'start' }}>Coverage</th>
                  </tr>
                </thead>
                <tbody>
                  {comparisonRows.map((row) => (
                    <tr
                      key={row.tool}
                      style={{
                        borderBottom: '1px solid #ECECE8',
                        background: row.highlight ? '#FFF7F0' : 'transparent',
                        fontWeight: row.highlight ? 700 : 500,
                      }}
                    >
                      <td style={{ padding: '14px 8px', color: row.highlight ? '#000000' : '#333333' }}>
                        {row.tool}
                      </td>
                      <td style={{ padding: '14px 8px', color: row.highlight ? '#FF6B00' : '#333333' }}>
                        {row.price}
                      </td>
                      <td style={{ padding: '14px 8px', color: '#333333' }}>{row.v1p}</td>
                      <td style={{ padding: '14px 8px', color: '#333333' }}>{row.global}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ fontSize: 12, color: '#666666', marginTop: 18, lineHeight: 1.5 }}>
                All-Access checkout supports Stripe (Cards, Apple Pay, Google Pay &amp; local bank methods) and PayPal in your local marketplace currency.
              </div>
            </div>
          </div>

          {/* Single Sleek Mercenta Brand Partners Banner */}
          <div
            style={{
              marginTop: 28,
              background: '#0F0F0F',
              color: '#FFFFFF',
              border: '1px solid #262626',
              borderRadius: 14,
              padding: '24px 28px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 18,
            }}
          >
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
                {strings.partnerBannerTitle}
              </div>
              <div style={{ fontSize: 14, color: '#A3A3A3' }}>
                {strings.partnerBannerBody}
              </div>
            </div>
            <button
              type="button"
              onClick={() => openAuth('partner', 'signin')}
              style={{
                background: '#FFFFFF',
                color: '#000000',
                border: 'none',
                borderRadius: 9,
                padding: '11px 20px',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {strings.partnerSignInCta} →
            </button>
          </div>
        </div>
      </section>

      {/* Clean Dark #000000 Footer Matching mercenta.co.uk */}
      <footer
        style={{
          background: '#000000',
          color: '#FFFFFF',
          borderTop: '1px solid #262626',
          padding: '48px 20px',
        }}
      >
        <div
          style={{
            maxWidth: 1160,
            margin: '0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 28,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 460 }}>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <img
                  src={MERCENTA_ASSETS.pulseLogoDarkBg}
                  alt="Pulse"
                  style={{
                    height: 28,
                    width: 'auto',
                    objectFit: 'contain',
                    display: 'block',
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: 11, fontWeight: 500, color: '#737373', whiteSpace: 'nowrap' }}>
                  by Mercenta
                </span>
              </div>
              <span
                aria-hidden="true"
                style={{ width: 1, height: 22, background: '#2E2E2E', flexShrink: 0 }}
              />
              <img
                src={MERCENTA_ASSETS.logoDarkBg}
                alt="Mercenta Partners — Global Brands. UK Distribution. Smarter Growth."
                style={{
                  height: 26,
                  width: 'auto',
                  objectFit: 'contain',
                  display: 'block',
                  flexShrink: 0,
                }}
              />
            </div>
            <div style={{ fontSize: 13, color: '#A3A3A3', lineHeight: 1.5 }}>
              {strings.footerTagline}
            </div>
            <a
              href="mailto:hello@mercenta.co.uk"
              style={{ fontSize: 13, color: '#D4D4D4', textDecoration: 'none', alignSelf: 'flex-start' }}
            >
              hello@mercenta.co.uk
            </a>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 22,
              fontSize: 13,
              paddingTop: 4,
            }}
          >
            <a
              href="https://mercenta.co.uk"
              target="_blank"
              rel="noreferrer"
              style={{ color: '#FFFFFF', textDecoration: 'none', whiteSpace: 'nowrap' }}
            >
              mercenta.co.uk
            </a>
            <a
              href="https://mercenta.co.uk/privacy"
              target="_blank"
              rel="noreferrer"
              style={{ color: '#A3A3A3', textDecoration: 'none', whiteSpace: 'nowrap' }}
            >
              Privacy Policy
            </a>
            <a
              href="https://mercenta.co.uk/terms"
              target="_blank"
              rel="noreferrer"
              style={{ color: '#A3A3A3', textDecoration: 'none', whiteSpace: 'nowrap' }}
            >
              Terms
            </a>
            <a
              href="https://github.com/Mercenta-Partners/pulse"
              target="_blank"
              rel="noreferrer"
              style={{ color: '#737373', textDecoration: 'none', fontSize: 12, whiteSpace: 'nowrap' }}
            >
              GitHub
            </a>
          </div>
        </div>
        <div
          style={{
            maxWidth: 1160,
            margin: '28px auto 0',
            paddingTop: 18,
            borderTop: '1px solid #1C1C1C',
            fontSize: 12,
            color: '#666666',
          }}
        >
          © {new Date().getFullYear()} Mercenta Partners. All rights reserved.
        </div>
      </footer>

      <AuthModal
        visible={authOpen}
        initialTab={authTab}
        initialMode={authMode}
        pendingQuery={pendingQuery}
        billingCycle={billingCycle}
        onBillingCycleChange={setBillingCycle}
        marketplace={marketplace}
        strings={strings}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(user) => {
          setAuthOpen(false);
          onAuthenticated(user);
        }}
      />
    </div>
  );
}
