import type { I18nProviderProps } from '@cloudscape-design/components/i18n';
import arMessages from '@cloudscape-design/components/i18n/messages/all.ar';
import deMessages from '@cloudscape-design/components/i18n/messages/all.de';
import enMessages from '@cloudscape-design/components/i18n/messages/all.en';
import esMessages from '@cloudscape-design/components/i18n/messages/all.es';
import frMessages from '@cloudscape-design/components/i18n/messages/all.fr';
import itMessages from '@cloudscape-design/components/i18n/messages/all.it';
import jaMessages from '@cloudscape-design/components/i18n/messages/all.ja';
import ptBrMessages from '@cloudscape-design/components/i18n/messages/all.pt-BR';

export type LocaleCode = 'en' | 'ja' | 'de' | 'fr' | 'es' | 'it' | 'pt' | 'ar' | 'hi' | 'nl';

export interface LanguageOption {
  code: LocaleCode;
  label: string;
  shortLabel: string;
  dir: 'ltr' | 'rtl';
  cloudscapeLocale: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', shortLabel: 'EN', dir: 'ltr', cloudscapeLocale: 'en' },
  { code: 'ja', label: '日本語 (Japanese)', shortLabel: '日本語', dir: 'ltr', cloudscapeLocale: 'ja' },
  { code: 'de', label: 'Deutsch', shortLabel: 'DE', dir: 'ltr', cloudscapeLocale: 'de' },
  { code: 'fr', label: 'Français', shortLabel: 'FR', dir: 'ltr', cloudscapeLocale: 'fr' },
  { code: 'es', label: 'Español', shortLabel: 'ES', dir: 'ltr', cloudscapeLocale: 'es' },
  { code: 'it', label: 'Italiano', shortLabel: 'IT', dir: 'ltr', cloudscapeLocale: 'it' },
  { code: 'pt', label: 'Português', shortLabel: 'PT', dir: 'ltr', cloudscapeLocale: 'pt-BR' },
  { code: 'ar', label: 'العربية (Arabic)', shortLabel: 'العربية', dir: 'rtl', cloudscapeLocale: 'ar' },
  { code: 'hi', label: 'हिन्दी (Hindi)', shortLabel: 'हिन्दी', dir: 'ltr', cloudscapeLocale: 'en' },
  { code: 'nl', label: 'Nederlands', shortLabel: 'NL', dir: 'ltr', cloudscapeLocale: 'en' },
];

export interface UiStrings {
  navFeatures: string;
  navDualMode: string;
  navPricing: string;
  signIn: string;
  tryFree: string;
  openWorkspace: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  searchPlaceholder: string;
  analyze: string;
  trySample: string;
  fbaSeller: string;
  vendor1p: string;
  featuresKicker: string;
  featuresTitle: string;
  featuresSubtitle: string;
  pricingKicker: string;
  pricingTitle: string;
  pricingSubtitle: string;
  monthlyLabel: string;
  annualLabel: string;
  allAccessLabel: string;
  guaranteeBadge: string;
  getAllAccess: string;
  partnerBannerTitle: string;
  partnerBannerBody: string;
  partnerSignInCta: string;
  footerTagline: string;
  // Workspace shell
  wsResearchGroup: string;
  wsOptimizeGroup: string;
  wsExplorer: string;
  wsBrand: string;
  wsCalculator: string;
  wsKeywords: string;
  wsReviews: string;
  wsTracker: string;
  wsStudio: string;
  wsBackToLanding: string;
  wsLightCards: string;
  wsDarkCards: string;
  wsPartnerActive: string;
  wsAllAccessActive: string;
  wsFocusedAsin: string;
  wsSignOut: string;
}

const EN_STRINGS: UiStrings = {
  navFeatures: 'Features',
  navDualMode: 'FBA & 1P',
  navPricing: 'Pricing',
  signIn: 'Sign In',
  tryFree: 'Try Free',
  openWorkspace: 'Open Workspace',
  heroEyebrow: 'MERCENTA PARTNERS · GLOBAL AMAZON INTELLIGENCE',
  heroTitle: 'Global Amazon intelligence built for FBA Sellers and Vendor 1P teams.',
  heroSubtitle: 'Paste any Amazon URL, ASIN, or keyword across 21 global marketplaces to inspect sales velocity, 1P vs. 3P Buy Box share, margins, SEO gaps, and customer pain points.',
  searchPlaceholder: 'Paste Amazon URL (amazon.co.uk/dp/B0...), ASIN, keyword, or brand...',
  analyze: 'Analyze',
  trySample: 'Try sample:',
  fbaSeller: 'FBA Seller',
  vendor1p: 'Vendor 1P Wholesale',
  featuresKicker: 'Complete Research Suite',
  featuresTitle: 'Eight integrated tools. One unified workspace.',
  featuresSubtitle: 'Every workflow shares your active marketplace and ASIN context across Europe, North America, Asia-Pacific, and MENA.',
  pricingKicker: 'Simple Flat Pricing',
  pricingTitle: 'One All-Access plan. Every tool included.',
  pricingSubtitle: 'Zero tiered add-ons, zero credit packs, and full coverage for both FBA Seller and Vendor 1P teams.',
  monthlyLabel: 'Monthly',
  annualLabel: 'Annual · Save 21%',
  allAccessLabel: 'ALL-ACCESS PLAN',
  guaranteeBadge: '7-Day Money-Back Guarantee',
  getAllAccess: 'Start All-Access',
  partnerBannerTitle: 'Active Mercenta Brand Partner?',
  partnerBannerBody: 'Pulse is 100% free forever with your Mercenta Partner Portal (mercenta.co.uk) account — no extra signup required.',
  partnerSignInCta: 'Mercenta Partner Sign-In',
  footerTagline: 'Global Brands. UK Distribution. Smarter Growth.',
  wsResearchGroup: 'Research & Sourcing',
  wsOptimizeGroup: 'Optimization & Monitoring',
  wsExplorer: '1. Product & Niche Explorer',
  wsBrand: '2. Brand & Storefront Analyzer',
  wsCalculator: '3. Profit, Fee & Sourcing Calc',
  wsKeywords: '4. Keyword & PPC Bid Finder',
  wsReviews: '5. Review & Pain-Point Analyzer',
  wsTracker: '6. Stock & Buy Box Alerts',
  wsStudio: '7. AI Listing & Niche Studio',
  wsBackToLanding: 'Landing Page',
  wsLightCards: 'Light Mode',
  wsDarkCards: 'Dark Mode',
  wsPartnerActive: 'Mercenta Partner · Free Access',
  wsAllAccessActive: 'All-Access Active',
  wsFocusedAsin: 'Focused ASIN',
  wsSignOut: 'Sign Out',
};

const TRANSLATIONS: Record<LocaleCode, Partial<UiStrings>> = {
  en: EN_STRINGS,
  ja: {
    navFeatures: '機能',
    navDualMode: 'FBA & 1P',
    navPricing: '料金',
    signIn: 'ログイン',
    tryFree: '無料で試す',
    openWorkspace: 'ワークスペースを開く',
    heroEyebrow: 'MERCENTA PARTNERS · グローバル AMAZON インテリジェンス',
    heroTitle: 'FBAセラーとベンダー1PチームのためのAmazon市場分析スイート。',
    heroSubtitle: '世界21のAmazonマーケットプレイスのURL・ASIN・キーワードを入力して、販売速度・Buy Box占有率・利益率・SEOギャップを即座に分析。',
    searchPlaceholder: 'Amazon URL・ASIN・キーワード・ブランドを入力...',
    analyze: '分析する',
    trySample: 'サンプル:',
    fbaSeller: 'FBAセラー',
    vendor1p: 'ベンダー1P卸売',
    pricingKicker: 'シンプルな定額料金',
    pricingTitle: 'オールアクセスプラン1つ。全8機能を利用可能。',
    monthlyLabel: '月額',
    annualLabel: '年額 · 21%OFF',
    guaranteeBadge: '7日間返金保証',
    getAllAccess: 'オールアクセスを開始',
    partnerBannerTitle: 'Mercentaブランドパートナーの方へ',
    partnerBannerBody: 'Mercenta Partner Portal (mercenta.co.uk)アカウントでPulseを永久無料でご利用いただけます。',
    partnerSignInCta: 'パートナーログイン',
    wsResearchGroup: 'リサーチ・調達',
    wsOptimizeGroup: '最適化・監視',
    wsExplorer: '1. 商品・ニッチ分析',
    wsBrand: '2. ブランド分析',
    wsCalculator: '3. 利益・手数料計算',
    wsKeywords: '4. キーワード・PPC分析',
    wsReviews: '5. レビュー課題分析',
    wsTracker: '6. 在庫・Buy Boxアラート',
    wsStudio: '7. AI出品スタジオ',
    wsBackToLanding: 'トップへ戻る',
    wsLightCards: 'ライト',
    wsDarkCards: 'ダーク',
    wsPartnerActive: 'パートナー無料アクセス有効',
    wsAllAccessActive: 'オールアクセス有効',
    wsFocusedAsin: '分析中 ASIN',
    wsSignOut: 'ログアウト',
  },
  de: {
    navFeatures: 'Funktionen',
    navDualMode: 'FBA & 1P',
    navPricing: 'Preise',
    signIn: 'Anmelden',
    tryFree: 'Gratis testen',
    openWorkspace: 'Workspace öffnen',
    heroTitle: 'Globale Amazon-Analyse für FBA-Seller und Vendor 1P Teams.',
    heroSubtitle: 'Amazon-URL, ASIN oder Keyword aus 21 Marktplätzen einfügen und Absatz, Buy-Box-Anteile, Margen und SEO-Lücken sofort prüfen.',
    searchPlaceholder: 'Amazon-URL, ASIN, Keyword oder Marke einfügen...',
    analyze: 'Analysieren',
    trySample: 'Beispiel:',
    fbaSeller: 'FBA-Seller',
    vendor1p: 'Vendor 1P Großhandel',
    pricingKicker: 'Ein Fairer Festpreis',
    pricingTitle: 'Ein All-Access-Tarif. Alle 8 Tools inklusive.',
    monthlyLabel: 'Monatlich',
    annualLabel: 'Jährlich · 21% sparen',
    guaranteeBadge: '7-Tage-Geld-zurück-Garantie',
    getAllAccess: 'All-Access starten',
    partnerBannerTitle: 'Aktiver Mercenta Brand Partner?',
    partnerBannerBody: 'Pulse ist mit Ihrem Mercenta Partner Portal (mercenta.co.uk) Konto dauerhaft kostenlos.',
    partnerSignInCta: 'Partner-Anmeldung',
    wsResearchGroup: 'Marktanalyse & Einkauf',
    wsOptimizeGroup: 'Optimierung & Alerts',
    wsExplorer: '1. Produkt-Explorer',
    wsBrand: '2. Marken-Analyse',
    wsCalculator: '3. Gewinn-Rechner',
    wsKeywords: '4. Keyword & PPC',
    wsReviews: '5. Review-Analyse',
    wsTracker: '6. Bestand & Buy Box',
    wsStudio: '7. AI Listing Studio',
    wsBackToLanding: 'Startseite',
    wsPartnerActive: 'Mercenta Partner · Gratis-Zugang',
    wsAllAccessActive: 'All-Access Aktiv',
    wsSignOut: 'Abmelden',
  },
  fr: {
    navFeatures: 'Fonctionnalités',
    navDualMode: 'FBA & 1P',
    navPricing: 'Tarifs',
    signIn: 'Connexion',
    tryFree: 'Essai gratuit',
    openWorkspace: 'Ouvrir l’espace',
    heroTitle: 'Intelligence Amazon mondiale pour vendeurs FBA et fournisseurs 1P.',
    heroSubtitle: 'Collez une URL Amazon, un ASIN ou un mot-clé sur 21 marketplaces pour analyser ventes, Buy Box, marges et lacunes SEO.',
    searchPlaceholder: 'Collez une URL Amazon, un ASIN, mot-clé ou marque...',
    analyze: 'Analyser',
    trySample: 'Exemple :',
    fbaSeller: 'Vendeur FBA',
    vendor1p: 'Vendor 1P Grossiste',
    pricingTitle: 'Un seul forfait Tout-Accès. 8 outils inclus.',
    monthlyLabel: 'Mensuel',
    annualLabel: 'Annuel · -21%',
    guaranteeBadge: 'Garantie satisfait ou remboursé 7 jours',
    getAllAccess: 'Activer Tout-Accès',
    partnerBannerTitle: 'Partenaire Mercenta actif ?',
    partnerBannerBody: 'Pulse est 100% gratuit à vie avec votre compte Mercenta Partner Portal (mercenta.co.uk).',
    partnerSignInCta: 'Connexion Partenaire',
    wsBackToLanding: 'Accueil',
    wsPartnerActive: 'Accès Partenaire Gratuit Actif',
    wsSignOut: 'Déconnexion',
  },
  es: {
    navFeatures: 'Funciones',
    navDualMode: 'FBA y 1P',
    navPricing: 'Precios',
    signIn: 'Iniciar sesión',
    tryFree: 'Probar gratis',
    openWorkspace: 'Abrir panel',
    heroTitle: 'Inteligencia global de Amazon para vendedores FBA y equipos 1P.',
    heroSubtitle: 'Pega cualquier URL, ASIN o palabra clave de 21 marketplaces para analizar ventas, Buy Box, márgenes y SEO al instante.',
    searchPlaceholder: 'Pega URL de Amazon, ASIN, palabra clave o marca...',
    analyze: 'Analizar',
    trySample: 'Ejemplo:',
    fbaSeller: 'Vendedor FBA',
    vendor1p: 'Vendor 1P Mayorista',
    pricingTitle: 'Un plan Todo Acceso. Las 8 herramientas incluidas.',
    monthlyLabel: 'Mensual',
    annualLabel: 'Anual · Ahorra 21%',
    guaranteeBadge: 'Garantía de devolución de 7 días',
    getAllAccess: 'Empezar ahora',
    partnerBannerTitle: '¿Eres Partner activo de Mercenta?',
    partnerBannerBody: 'Pulse es 100% gratis para siempre con tu cuenta de Mercenta Partner Portal (mercenta.co.uk).',
    partnerSignInCta: 'Acceso Partner',
    wsBackToLanding: 'Inicio',
    wsPartnerActive: 'Acceso Gratis Partner Activo',
    wsSignOut: 'Cerrar sesión',
  },
  it: {
    navFeatures: 'Funzioni',
    navDualMode: 'FBA e 1P',
    navPricing: 'Prezzi',
    signIn: 'Accedi',
    tryFree: 'Prova gratis',
    openWorkspace: 'Apri dashboard',
    heroTitle: 'Intelligence globale Amazon per seller FBA e team Vendor 1P.',
    heroSubtitle: 'Incolla un URL Amazon, un ASIN o una parola chiave su 21 marketplace per analizzare vendite, Buy Box, margini e SEO.',
    searchPlaceholder: 'Incolla URL Amazon, ASIN, parola chiave o brand...',
    analyze: 'Analizza',
    trySample: 'Esempio:',
    fbaSeller: 'Seller FBA',
    vendor1p: 'Vendor 1P Wholesale',
    pricingTitle: 'Un unico piano All-Access. Tutti gli 8 strumenti inclusi.',
    monthlyLabel: 'Mensile',
    annualLabel: 'Annuale · -21%',
    guaranteeBadge: 'Garanzia rimborso 7 giorni',
    getAllAccess: 'Attiva All-Access',
    wsBackToLanding: 'Home',
    wsPartnerActive: 'Accesso Gratuito Partner Attivo',
    wsSignOut: 'Esci',
  },
  pt: {
    navFeatures: 'Recursos',
    navDualMode: 'FBA e 1P',
    navPricing: 'Preços',
    signIn: 'Entrar',
    tryFree: 'Testar grátis',
    openWorkspace: 'Abrir painel',
    heroTitle: 'Inteligência global Amazon para vendedores FBA e equipes 1P.',
    heroSubtitle: 'Cole qualquer URL, ASIN ou palavra-chave de 21 marketplaces para analisar vendas, Buy Box, margens e SEO.',
    searchPlaceholder: 'Cole URL da Amazon, ASIN, palavra-chave ou marca...',
    analyze: 'Analisar',
    trySample: 'Exemplo:',
    fbaSeller: 'Vendedor FBA',
    vendor1p: 'Vendor 1P Atacado',
    pricingTitle: 'Um plano Acesso Total. Todas as 8 ferramentas liberadas.',
    monthlyLabel: 'Mensal',
    annualLabel: 'Anual · 21% off',
    guaranteeBadge: 'Garantia de reembolso de 7 dias',
    getAllAccess: 'Iniciar Acesso Total',
    wsBackToLanding: 'Início',
    wsPartnerActive: 'Acesso Gratuito Parceiro Ativo',
    wsSignOut: 'Sair',
  },
  ar: {
    navFeatures: 'المميزات',
    navDualMode: 'FBA و 1P',
    navPricing: 'الأسعار',
    signIn: 'تسجيل الدخول',
    tryFree: 'جرّب مجاناً',
    openWorkspace: 'افتح لوحة التحكم',
    heroEyebrow: 'MERCENTA PARTNERS · تحليلات أمازون العالمية',
    heroTitle: 'ذكاء أسواق أمازون العالمي لبائعي FBA وموردي Vendor 1P.',
    heroSubtitle: 'الصق أي رابط أمازون أو رمز ASIN أو كلمة بحث عبر 21 سوقاً عالمياً لتحليل المبيعات وحصة Buy Box والهوامش وفجوات SEO فوراً.',
    searchPlaceholder: 'الصق رابط أمازون أو ASIN أو كلمة بحث أو علامة تجارية...',
    analyze: 'تحليل',
    trySample: 'مثال:',
    fbaSeller: 'بائع FBA',
    vendor1p: 'مورد Vendor 1P',
    pricingKicker: 'تسعير موحد وواضح',
    pricingTitle: 'باقة شاملة واحدة. جميع الأدوات الـ 8 متاحة.',
    monthlyLabel: 'شهري',
    annualLabel: 'سنوي · وفر 21%',
    guaranteeBadge: 'ضمان استرداد الأموال خلال 7 أيام',
    getAllAccess: 'ابدأ الباقة الشاملة',
    partnerBannerTitle: 'هل أنت شريك نشط لدى Mercenta؟',
    partnerBannerBody: 'منصة Pulse مجانية بالكامل مدى الحياة عبر حسابك في Mercenta Partner Portal (mercenta.co.uk).',
    partnerSignInCta: 'دخول الشركاء',
    wsResearchGroup: 'البحث والتوريد',
    wsOptimizeGroup: 'التحسين والمراقبة',
    wsExplorer: '1. مستكشف المنتجات والأسواق',
    wsBrand: '2. محلل العلامات التجارية',
    wsCalculator: '3. حاسبة الأرباح والرسوم',
    wsKeywords: '4. الكلمات المفتاحية و PPC',
    wsReviews: '5. تحليل التقييمات والشكاوى',
    wsTracker: '6. تنبيهات المخزون و Buy Box',
    wsStudio: '7. استوديو القوائم بالذكاء الاصطناعي',
    wsBackToLanding: 'الصفحة الرئيسية',
    wsPartnerActive: 'شريك Mercenta · وصول مجاني',
    wsAllAccessActive: 'الباقة الشاملة مفعّلة',
    wsFocusedAsin: 'ASIN المحدد',
    wsSignOut: 'تسجيل الخروج',
  },
  hi: {
    navFeatures: 'फ़ीचर्स',
    navDualMode: 'FBA और 1P',
    navPricing: 'कीमत',
    signIn: 'साइन इन',
    tryFree: 'मुफ़्त शुरू करें',
    openWorkspace: 'वर्कस्पेस खोलें',
    heroTitle: 'FBA सेलर्स और Vendor 1P टीमों के लिए ग्लोबल Amazon इंटेलिजेंस।',
    heroSubtitle: '21 वैश्विक मार्केटप्लेस के लिए कोई भी Amazon URL, ASIN या कीवर्ड पेस्ट करें और बिक्री, Buy Box शेयर और मार्जिन तुरंत देखें।',
    searchPlaceholder: 'Amazon URL, ASIN, कीवर्ड या ब्रांड पेस्ट करें...',
    analyze: 'विश्लेषण करें',
    trySample: 'उदाहरण:',
    fbaSeller: 'FBA सेलर',
    vendor1p: 'Vendor 1P होलसेल',
    pricingTitle: 'एक ऑल-एक्सेस प्लान। सभी 8 टूल्स शामिल।',
    monthlyLabel: 'मासिक',
    annualLabel: 'वार्षिक · 21% बचत',
    guaranteeBadge: '7-दिन मनी-बैक गारंटी',
    getAllAccess: 'ऑल-एक्सेस शुरू करें',
    wsBackToLanding: 'होम पेज',
    wsPartnerActive: 'पार्टनर फ्री एक्सेस सक्रिय',
    wsSignOut: 'साइन आउट',
  },
  nl: {
    navFeatures: 'Functies',
    navDualMode: 'FBA & 1P',
    navPricing: 'Prijzen',
    signIn: 'Inloggen',
    tryFree: 'Gratis proberen',
    openWorkspace: 'Werkruimte openen',
    heroTitle: 'Wereldwijde Amazon-analyse voor FBA-verkopers en Vendor 1P-teams.',
    heroSubtitle: 'Plak een Amazon-URL, ASIN of zoekwoord uit 21 marktplaatsen voor directe omzet, Buy Box, marges en SEO-kansen.',
    searchPlaceholder: 'Plak Amazon-URL, ASIN, zoekwoord of merk...',
    analyze: 'Analyseren',
    trySample: 'Voorbeeld:',
    fbaSeller: 'FBA-verkoper',
    vendor1p: 'Vendor 1P Groothandel',
    pricingTitle: 'Eén All-Access abonnement. Alle 8 tools inbegrepen.',
    monthlyLabel: 'Maandelijks',
    annualLabel: 'Jaarlijks · Bespaar 21%',
    guaranteeBadge: '7 dagen niet-goed-geld-terug-garantie',
    getAllAccess: 'Start All-Access',
    wsBackToLanding: 'Startpagina',
    wsPartnerActive: 'Gratis Partner-toegang Actief',
    wsSignOut: 'Uitloggen',
  },
};

const LOCALE_STORAGE_KEY = 'pulse_locale_v1';

export function detectBrowserLocale(): LocaleCode {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
      return saved as LocaleCode;
    }
    const navLang = (navigator.language || 'en').toLowerCase().slice(0, 2);
    if (SUPPORTED_LANGUAGES.some((l) => l.code === navLang)) {
      return navLang as LocaleCode;
    }
  } catch {
    // Fallback to English
  }
  return 'en';
}

export function saveLocale(code: LocaleCode): void {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, code);
  } catch {
    // Ignore storage issues
  }
}

export function getLanguageMeta(code: LocaleCode): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) ?? SUPPORTED_LANGUAGES[0];
}

export function getStrings(code: LocaleCode): UiStrings {
  return { ...EN_STRINGS, ...(TRANSLATIONS[code] ?? {}) };
}

export function getCloudscapeMessages(code: LocaleCode): I18nProviderProps.Messages[] {
  const map: Record<LocaleCode, I18nProviderProps.Messages[]> = {
    en: [enMessages],
    ja: [jaMessages],
    de: [deMessages],
    fr: [frMessages],
    es: [esMessages],
    it: [itMessages],
    pt: [ptBrMessages],
    ar: [arMessages],
    hi: [enMessages],
    nl: [enMessages],
  };
  return map[code] ?? [enMessages];
}
