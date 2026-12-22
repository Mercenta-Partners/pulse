import { useCallback, useEffect, useState } from 'react';
import AdminSignInPage from './components/AdminSignInPage.tsx';
import PulseAdminDashboard from './components/PulseAdminDashboard.tsx';
import PulseWorkspace from './components/PulseWorkspace.tsx';
import LandingPage from './landing/LandingPage.tsx';
import {
  loadAdminSession,
  signOutAdmin,
  type AdminSession,
} from './services/adminAuthService.ts';
import type { Marketplace } from './services/apiService.ts';
import { loadVerifiedSession, signOut, type AuthUser } from './services/authService.ts';
import {
  detectBrowserLocale,
  getLanguageMeta,
  saveLocale,
  type LocaleCode,
} from './services/i18nService.ts';
import { applyMercentaTheme, getSavedThemeMode } from './theme/mercentaTheme.ts';

type RoutePath = '/' | '/app' | '/admin' | '/super-admin-preview';

export interface AuthTrigger {
  nonce: number;
  tab: 'seller' | 'partner';
  mode: 'signin' | 'signup';
}

function readRoute(): RoutePath {
  const path = window.location.pathname;
  if (path.startsWith('/admin')) return '/admin';
  if (path.startsWith('/super-admin-preview')) return '/super-admin-preview';
  if (path.startsWith('/app')) return '/app';
  return '/';
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(() => loadAdminSession());
  const [route, setRoute] = useState<RoutePath>(() => {
    const requested = readRoute();
    if (requested === '/app') {
      window.history.replaceState({}, '', '/');
      return '/';
    }
    return requested;
  });
  const [locale, setLocale] = useState<LocaleCode>(() => detectBrowserLocale());
  const [marketplace, setMarketplace] = useState<Marketplace>('UK');
  const [pendingSearchQuery, setPendingSearchQuery] = useState('');
  const [authTrigger, setAuthTrigger] = useState<AuthTrigger | null>(() => {
    const requested = window.location.pathname.startsWith('/app');
    if (requested) {
      return { nonce: 1, tab: 'seller', mode: 'signin' };
    }
    return null;
  });

  useEffect(() => {
    let active = true;
    if (readRoute() === '/admin' || readRoute() === '/super-admin-preview') return;
    void loadVerifiedSession().then(user => {
      if (!active || !user) return;
      setCurrentUser(user);
      window.history.replaceState({}, '', '/app');
      setRoute('/app');
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  // Strict route guard on browser Back/Forward navigation
  useEffect(() => {
    const onPopState = () => {
      const requested = readRoute();
      if (requested === '/app' && !currentUser) {
        window.history.replaceState({}, '', '/');
        setRoute('/');
        setAuthTrigger({ nonce: Date.now(), tab: 'seller', mode: 'signin' });
        return;
      }
      setRoute(requested);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [currentUser]);

  // Also kick back to landing + Sign In modal if session is ever cleared while on /app
  useEffect(() => {
    if (route === '/app' && !currentUser) {
      window.history.replaceState({}, '', '/');
      setRoute('/');
      setAuthTrigger({ nonce: Date.now(), tab: 'seller', mode: 'signin' });
    }
  }, [route, currentUser]);

  useEffect(() => {
    const langMeta = getLanguageMeta(locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = langMeta.dir;
    saveLocale(locale);
  }, [locale]);

  useEffect(() => {
    if (route === '/app' && currentUser) {
      applyMercentaTheme(getSavedThemeMode());
    }
  }, [route, currentUser]);

  const navigate = useCallback((nextRoute: RoutePath) => {
    if (window.location.pathname !== nextRoute) {
      window.history.pushState({}, '', nextRoute);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleLocaleChange = useCallback((nextLocale: LocaleCode) => {
    setLocale(nextLocale);
  }, []);

  // Gate search submissions behind authentication while saving the searched ASIN/query
  const handleLaunchSearch = useCallback(
    (rawQuery: string) => {
      setPendingSearchQuery(rawQuery);
      if (currentUser) {
        navigate('/app');
        return;
      }
      setAuthTrigger({ nonce: Date.now(), tab: 'seller', mode: 'signup' });
    },
    [currentUser, navigate]
  );

  // Gate direct workspace entry clicks (e.g., bento cards)
  const handleEnterWorkspace = useCallback(() => {
    if (currentUser) {
      navigate('/app');
      return;
    }
    setAuthTrigger({ nonce: Date.now(), tab: 'seller', mode: 'signin' });
  }, [currentUser, navigate]);

  const handleAuthenticated = useCallback(
    (user: AuthUser) => {
      setCurrentUser(user);
      setAuthTrigger(null);
      navigate('/app');
    },
    [navigate]
  );

  const handleSignOut = useCallback(() => {
    signOut();
    setCurrentUser(null);
    setPendingSearchQuery('');
    navigate('/');
  }, [navigate]);

  const handleAdminSignOut = useCallback(() => {
    signOutAdmin();
    setAdminSession(null);
    navigate('/');
  }, [navigate]);

  if (route === '/admin' || route === '/super-admin-preview') {
    if (!adminSession) {
      return <AdminSignInPage onAuthenticated={setAdminSession} />;
    }
    return (
      <PulseAdminDashboard
        adminEmail={adminSession.email}
        onSignOutAdmin={handleAdminSignOut}
      />
    );
  }

  if (route === '/app' && currentUser) {
    return (
      <PulseWorkspace
        locale={locale}
        onLocaleChange={handleLocaleChange}
        marketplace={marketplace}
        onMarketplaceChange={setMarketplace}
        currentUser={currentUser}
        initialSearchQuery={pendingSearchQuery}
        onBackToLanding={() => navigate('/')}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <LandingPage
      locale={locale}
      onLocaleChange={handleLocaleChange}
      marketplace={marketplace}
      onMarketplaceChange={setMarketplace}
      currentUser={currentUser}
      pendingQuery={pendingSearchQuery}
      authTrigger={authTrigger}
      onLaunchSearch={handleLaunchSearch}
      onEnterWorkspace={handleEnterWorkspace}
      onAuthenticated={handleAuthenticated}
    />
  );
}
