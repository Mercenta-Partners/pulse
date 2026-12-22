export type Marketplace =
  | 'UK' | 'US' | 'DE' | 'FR' | 'IT' | 'ES' | 'NL' | 'SE' | 'PL' | 'BE'
  | 'CA' | 'MX' | 'BR' | 'AU' | 'JP' | 'SG' | 'IN' | 'AE' | 'SA' | 'TR' | 'EG';

export type AppMode = 'FBA' | 'VENDOR_1P';
export type SellerType = 'FBA' | 'FBM' | 'Amazon Retail 1P';
export type AlertSeverity = 'none' | 'low' | 'medium' | 'high';

export interface MarketplaceMeta {
  code: Marketplace;
  country: string;
  domain: string;
  currencyCode: string;
  symbol: string;
  locale: string;
  fxFromGbp: number;
  defaultTaxPct: number;
  monthlyPriceLabel: string;
  annualPriceLabel: string;
  annualTotalLabel: string;
  region: 'EU' | 'NA' | 'APAC' | 'MENA';
}

export const MARKETPLACES: MarketplaceMeta[] = [
  { code: 'UK', country: 'United Kingdom', domain: 'amazon.co.uk', currencyCode: 'GBP', symbol: '£', locale: 'en-GB', fxFromGbp: 1, defaultTaxPct: 20, monthlyPriceLabel: '£19', annualPriceLabel: '£15', annualTotalLabel: '£180/yr', region: 'EU' },
  { code: 'US', country: 'United States', domain: 'amazon.com', currencyCode: 'USD', symbol: '$', locale: 'en-US', fxFromGbp: 1.26, defaultTaxPct: 0, monthlyPriceLabel: '$24', annualPriceLabel: '$19', annualTotalLabel: '$228/yr', region: 'NA' },
  { code: 'DE', country: 'Germany', domain: 'amazon.de', currencyCode: 'EUR', symbol: '€', locale: 'de-DE', fxFromGbp: 1.16, defaultTaxPct: 19, monthlyPriceLabel: '€22', annualPriceLabel: '€17', annualTotalLabel: '€204/yr', region: 'EU' },
  { code: 'FR', country: 'France', domain: 'amazon.fr', currencyCode: 'EUR', symbol: '€', locale: 'fr-FR', fxFromGbp: 1.16, defaultTaxPct: 20, monthlyPriceLabel: '€22', annualPriceLabel: '€17', annualTotalLabel: '€204/yr', region: 'EU' },
  { code: 'IT', country: 'Italy', domain: 'amazon.it', currencyCode: 'EUR', symbol: '€', locale: 'it-IT', fxFromGbp: 1.16, defaultTaxPct: 22, monthlyPriceLabel: '€22', annualPriceLabel: '€17', annualTotalLabel: '€204/yr', region: 'EU' },
  { code: 'ES', country: 'Spain', domain: 'amazon.es', currencyCode: 'EUR', symbol: '€', locale: 'es-ES', fxFromGbp: 1.16, defaultTaxPct: 21, monthlyPriceLabel: '€22', annualPriceLabel: '€17', annualTotalLabel: '€204/yr', region: 'EU' },
  { code: 'NL', country: 'Netherlands', domain: 'amazon.nl', currencyCode: 'EUR', symbol: '€', locale: 'nl-NL', fxFromGbp: 1.16, defaultTaxPct: 21, monthlyPriceLabel: '€22', annualPriceLabel: '€17', annualTotalLabel: '€204/yr', region: 'EU' },
  { code: 'SE', country: 'Sweden', domain: 'amazon.se', currencyCode: 'SEK', symbol: 'kr ', locale: 'sv-SE', fxFromGbp: 13.2, defaultTaxPct: 25, monthlyPriceLabel: '249 kr', annualPriceLabel: '199 kr', annualTotalLabel: '2,388 kr/yr', region: 'EU' },
  { code: 'PL', country: 'Poland', domain: 'amazon.pl', currencyCode: 'PLN', symbol: 'zł ', locale: 'pl-PL', fxFromGbp: 5.05, defaultTaxPct: 23, monthlyPriceLabel: '95 zł', annualPriceLabel: '75 zł', annualTotalLabel: '900 zł/yr', region: 'EU' },
  { code: 'BE', country: 'Belgium', domain: 'amazon.com.be', currencyCode: 'EUR', symbol: '€', locale: 'fr-BE', fxFromGbp: 1.16, defaultTaxPct: 21, monthlyPriceLabel: '€22', annualPriceLabel: '€17', annualTotalLabel: '€204/yr', region: 'EU' },
  { code: 'CA', country: 'Canada', domain: 'amazon.ca', currencyCode: 'CAD', symbol: 'C$', locale: 'en-CA', fxFromGbp: 1.72, defaultTaxPct: 5, monthlyPriceLabel: 'C$32', annualPriceLabel: 'C$25', annualTotalLabel: 'C$300/yr', region: 'NA' },
  { code: 'MX', country: 'Mexico', domain: 'amazon.com.mx', currencyCode: 'MXN', symbol: 'MX$', locale: 'es-MX', fxFromGbp: 22.4, defaultTaxPct: 16, monthlyPriceLabel: 'MX$429', annualPriceLabel: 'MX$339', annualTotalLabel: 'MX$4,068/yr', region: 'NA' },
  { code: 'BR', country: 'Brazil', domain: 'amazon.com.br', currencyCode: 'BRL', symbol: 'R$', locale: 'pt-BR', fxFromGbp: 6.45, defaultTaxPct: 17, monthlyPriceLabel: 'R$122', annualPriceLabel: 'R$96', annualTotalLabel: 'R$1,152/yr', region: 'NA' },
  { code: 'AU', country: 'Australia', domain: 'amazon.com.au', currencyCode: 'AUD', symbol: 'A$', locale: 'en-AU', fxFromGbp: 1.92, defaultTaxPct: 10, monthlyPriceLabel: 'A$36', annualPriceLabel: 'A$29', annualTotalLabel: 'A$348/yr', region: 'APAC' },
  { code: 'JP', country: 'Japan', domain: 'amazon.co.jp', currencyCode: 'JPY', symbol: '¥', locale: 'ja-JP', fxFromGbp: 192, defaultTaxPct: 10, monthlyPriceLabel: '¥3,600', annualPriceLabel: '¥2,850', annualTotalLabel: '¥34,200/yr', region: 'APAC' },
  { code: 'SG', country: 'Singapore', domain: 'amazon.sg', currencyCode: 'SGD', symbol: 'S$', locale: 'en-SG', fxFromGbp: 1.69, defaultTaxPct: 9, monthlyPriceLabel: 'S$32', annualPriceLabel: 'S$25', annualTotalLabel: 'S$300/yr', region: 'APAC' },
  { code: 'IN', country: 'India', domain: 'amazon.in', currencyCode: 'INR', symbol: '₹', locale: 'en-IN', fxFromGbp: 105, defaultTaxPct: 18, monthlyPriceLabel: '₹1,990', annualPriceLabel: '₹1,590', annualTotalLabel: '₹19,080/yr', region: 'APAC' },
  { code: 'AE', country: 'UAE', domain: 'amazon.ae', currencyCode: 'AED', symbol: 'AED ', locale: 'en-AE', fxFromGbp: 4.65, defaultTaxPct: 5, monthlyPriceLabel: 'AED 89', annualPriceLabel: 'AED 69', annualTotalLabel: 'AED 828/yr', region: 'MENA' },
  { code: 'SA', country: 'Saudi Arabia', domain: 'amazon.sa', currencyCode: 'SAR', symbol: 'SAR ', locale: 'en-SA', fxFromGbp: 4.74, defaultTaxPct: 15, monthlyPriceLabel: 'SAR 90', annualPriceLabel: 'SAR 71', annualTotalLabel: 'SAR 852/yr', region: 'MENA' },
  { code: 'TR', country: 'Turkey', domain: 'amazon.com.tr', currencyCode: 'TRY', symbol: '₺', locale: 'tr-TR', fxFromGbp: 41.5, defaultTaxPct: 20, monthlyPriceLabel: '₺790', annualPriceLabel: '₺620', annualTotalLabel: '₺7,440/yr', region: 'MENA' },
  { code: 'EG', country: 'Egypt', domain: 'amazon.eg', currencyCode: 'EGP', symbol: 'E£', locale: 'en-EG', fxFromGbp: 61, defaultTaxPct: 14, monthlyPriceLabel: 'E£1,150', annualPriceLabel: 'E£910', annualTotalLabel: 'E£10,920/yr', region: 'MENA' },
];

export function getMarketplaceMeta(code: Marketplace): MarketplaceMeta {
  return MARKETPLACES.find((m) => m.code === code) ?? MARKETPLACES[0];
}

export const PRODUCT_THUMBNAILS = {
  kettle: '/src/assets/images/sku_gooseneck_kettle_1797819827406.jpg',
  airfryer: '/src/assets/images/sku_airfryer_liners_1797819826773.jpg',
  sleepmask: '/src/assets/images/sku_silk_sleepmask_1797819828169.jpg',
  dogbed: '/src/assets/images/sku_dog_bed_1797819825831.jpg',
  usbchub: '/src/assets/images/sku_usbc_hub_1797819827784.jpg',
  bikemount: '/src/assets/images/sku_bike_mount_1797819829762.jpg',
} as const;

export interface Product {
  asin: string;
  title: string;
  brand: string;
  category: string;
  marketplace: Marketplace;
  price: number;
  bsr: number;
  bsrTrend30dPct: number;
  salesTrend30dPct: number;
  priceTrend30dPct: number;
  monthlySales: number;
  monthlyRevenue: number;
  reviews: number;
  rating: number;
  lqs: number;
  sellerCount: number;
  sellerType: SellerType;
  weightKg: number;
  dimensionsCm: string;
  estimatedLandedCost: number;
  referralFeePct: number;
  fbaFee: number;
  monthlyStorageFee: number;
  wholesaleCost: number;
  coopAllowancePct: number;
  damageAllowancePct: number;
  bulletPoints: string[];
  estimatedStockUnits: number;
  dailyBurnRate: number;
  alertSeverity: AlertSeverity;
  alertType: string;
  alertMessage: string;
  buyBoxWinner: string;
  amazon1pSharePct: number;
  netWeightTier: 'Small Standard' | 'Large Standard' | 'Small Oversize';
  thumbnailUrl: string;
  salesSparkline: number[];
  revenueSparkline: number[];
  isSimulated?: boolean;
}

export interface ParsedAmazonInput {
  raw: string;
  kind: 'asin' | 'brand' | 'keyword' | 'empty';
  extractedAsin?: string;
  detectedMarketplace?: Marketplace;
  query: string;
  wasUrl: boolean;
}

export interface NicheKpis {
  avgMonthlySales: number;
  totalMonthlySales: number;
  avgPrice: number;
  avgReviews: number;
  avgRating: number;
  totalNicheRevenue: number;
  opportunityScore: number;
  salesTrendPct: number;
  priceTrendPct: number;
  salesSparkline: number[];
  revenueSparkline: number[];
}

export interface BrandAudit {
  brand: string;
  marketplace: Marketplace;
  totalActiveSkus: number;
  totalMonthlyRevenue: number;
  totalMonthlyUnits: number;
  onePSharePct: number;
  threePFbaSharePct: number;
  threePFbmSharePct: number;
  avgRating: number;
  avgLqs: number;
  avgPrice: number;
  buyBoxHealthPct: number;
  categories: string[];
  skus: Product[];
}

export interface KeywordRecord {
  id: string;
  keyword: string;
  searchVolume: number;
  competingListings: number;
  organicRank: number | null;
  sponsoredRank: number | null;
  suggestedCpc: number;
  breakEvenAcosPct: number;
  opportunityScore: number;
  inTitle: boolean;
  inBullets: boolean;
  intent: 'High Intent' | 'Category' | 'Competitor' | 'Long-Tail';
}

export interface SeoGapReport {
  asin: string;
  title: string;
  seoCoveragePct: number;
  coveredCount: number;
  missingCount: number;
  missedMonthlyVolume: number;
  missingHighVolumeKeywords: KeywordRecord[];
  coveredKeywords: KeywordRecord[];
}

export interface ReviewTheme {
  theme: string;
  mentionsPct: number;
  sentiment: 'positive' | 'negative';
  sampleQuote: string;
}

export interface FailureReason {
  id: string;
  issue: string;
  frequencyPct: number;
  severity: 'High' | 'Medium' | 'Low';
  starRange: string;
  sampleQuote: string;
  businessImpact: string;
}

export interface ReviewAnalysis {
  asin: string;
  title: string;
  avgRating: number;
  totalReviews: number;
  positiveSentimentPct: number;
  negativeSentimentPct: number;
  neutralSentimentPct: number;
  starBreakdown: Array<{ stars: string; pct: number; count: number }>;
  positiveThemes: ReviewTheme[];
  negativeThemes: ReviewTheme[];
  failureReasons: FailureReason[];
  improvementOpportunities: string[];
}

export interface HistoryPoint {
  date: string;
  price: number;
  bsr: number;
  buyBox1pPct: number;
  buyBox3pPct: number;
}

export interface SupplierEstimate {
  category: string;
  unitCostLow: number;
  unitCostMid: number;
  unitCostHigh: number;
  typicalMoq: number;
  leadTimeDays: string;
  freightMethod: string;
  certificationNotes: string;
  checklist: Array<{ id: string; label: string; detail: string; priority: 'Required' | 'Recommended' }>;
}

export interface StudioBlueprint {
  asin: string;
  mode: AppMode;
  marketplace: Marketplace;
  nicheSummary: string;
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  entryBarriers: Array<{ factor: string; level: 'Low' | 'Medium' | 'High'; note: string }>;
  optimizedTitle: string;
  optimizedBullets: string[];
  backendSearchTerms: string;
  capitalEstimate: string;
  recommendedChannelPlay: string;
  sourceLabel: string;
}

export interface ApiSettings {
  useDemoData: boolean;
  region: 'EU_UK' | 'NA_US' | 'APAC' | 'MENA';
  accountId: string;
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  aiApiKey: string;
}

const WATCHLIST_KEY = 'pulse_watchlist_asins_v1';
const SETTINGS_KEY = 'pulse_api_settings_v1';
const SIMULATED_CACHE_KEY = 'pulse_simulated_asins_v1';

const DEFAULT_SETTINGS: ApiSettings = {
  useDemoData: true,
  region: 'EU_UK',
  accountId: '',
  clientId: '',
  clientSecret: '',
  refreshToken: '',
  aiApiKey: '',
};

function deterministicHash(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash % 100000);
}

function buildSparkline(seed: string, base: number, trendPct: number, points = 10): number[] {
  const hash = deterministicHash(seed);
  const start = base / (1 + trendPct / 100);
  const result: number[] = [];
  for (let i = 0; i < points; i += 1) {
    const progress = i / (points - 1);
    const wave = Math.sin((i + hash) * 0.85) * 0.08 * base;
    result.push(Math.max(1, Number((start + (base - start) * progress + wave).toFixed(2))));
  }
  return result;
}

function thumbForProduct(title: string, category: string): string {
  const text = `${title} ${category}`.toLowerCase();
  if (text.includes('kettle') || text.includes('coffee') || text.includes('french press') || text.includes('grinder')) {
    return PRODUCT_THUMBNAILS.kettle;
  }
  if (text.includes('air fryer') || text.includes('storage') || text.includes('kitchen')) {
    return PRODUCT_THUMBNAILS.airfryer;
  }
  if (text.includes('sleep') || text.includes('magnesium') || text.includes('health')) {
    return PRODUCT_THUMBNAILS.sleepmask;
  }
  if (text.includes('dog') || text.includes('pet')) {
    return PRODUCT_THUMBNAILS.dogbed;
  }
  if (text.includes('usb-c') || text.includes('hub') || text.includes('electronics')) {
    return PRODUCT_THUMBNAILS.usbchub;
  }
  if (text.includes('bike') || text.includes('sports')) {
    return PRODUCT_THUMBNAILS.bikemount;
  }
  return PRODUCT_THUMBNAILS.kettle;
}

// Base GBP reference catalog — projected dynamically into all 21 Amazon marketplaces via live FX multipliers
const BASE_CATALOG_UK: Array<Omit<Product, 'thumbnailUrl' | 'bsrTrend30dPct' | 'salesTrend30dPct' | 'priceTrend30dPct' | 'salesSparkline' | 'revenueSparkline'>> = [
  {
    asin: 'B0C9K8M2UK',
    title: 'BrewCraft Barista Gooseneck Electric Kettle 0.9L Variable Temperature Matte Black',
    brand: 'BrewCraft UK',
    category: 'Home & Kitchen',
    marketplace: 'UK',
    price: 54.99,
    bsr: 312,
    monthlySales: 1840,
    monthlyRevenue: 101181.6,
    reviews: 1284,
    rating: 4.7,
    lqs: 9,
    sellerCount: 2,
    sellerType: 'FBA',
    weightKg: 1.35,
    dimensionsCm: '27 x 21 x 23',
    estimatedLandedCost: 16.4,
    referralFeePct: 15,
    fbaFee: 4.92,
    monthlyStorageFee: 0.65,
    wholesaleCost: 27.5,
    coopAllowancePct: 6,
    damageAllowancePct: 2,
    bulletPoints: [
      'Precision pour gooseneck spout engineered for V60 and Chemex filter coffee control',
      'Digital PID temperature hold from 40C to 100C with 60-minute keep warm timer',
      'Food-grade 304 stainless steel interior with zero plastic water contact',
      '1200W rapid boil base with boil-dry auto shutoff',
    ],
    estimatedStockUnits: 1420,
    dailyBurnRate: 61,
    alertSeverity: 'low',
    alertType: 'Price Watch',
    alertMessage: 'Minor 4% coupon discount detected on competing BrewCraft variant.',
    buyBoxWinner: 'BrewCraft Direct (FBA)',
    amazon1pSharePct: 0,
    netWeightTier: 'Large Standard',
  },
  {
    asin: 'B0C9K8M7UK',
    title: 'BrewCraft Double-Wall Insulated French Press Coffee Maker 1L Stainless Steel',
    brand: 'BrewCraft UK',
    category: 'Home & Kitchen',
    marketplace: 'UK',
    price: 36.99,
    bsr: 840,
    monthlySales: 1120,
    monthlyRevenue: 41428.8,
    reviews: 642,
    rating: 4.5,
    lqs: 8,
    sellerCount: 4,
    sellerType: 'Amazon Retail 1P',
    weightKg: 0.92,
    dimensionsCm: '22 x 15 x 12',
    estimatedLandedCost: 9.8,
    referralFeePct: 15,
    fbaFee: 3.95,
    monthlyStorageFee: 0.42,
    wholesaleCost: 18.2,
    coopAllowancePct: 7,
    damageAllowancePct: 2.5,
    bulletPoints: [
      'Dual-stage stainless mesh filter keeps coffee grit out of every cup',
      'Vacuum-insulated double wall keeps brew hot up to 90 minutes',
      'Dishwasher-safe carafe with cool-touch ergonomic handle',
    ],
    estimatedStockUnits: 510,
    dailyBurnRate: 37,
    alertSeverity: 'high',
    alertType: 'Stockout Gap Risk',
    alertMessage: 'Primary Amazon 1P offer holds ~14 days of cover at current daily velocity.',
    buyBoxWinner: 'Amazon Retail (1P)',
    amazon1pSharePct: 78,
    netWeightTier: 'Large Standard',
  },
  {
    asin: 'B0D2W9A4UK',
    title: 'BrewCraft Burr Coffee Grinder Manual Conical Ceramic Portable Espresso Mill',
    brand: 'BrewCraft UK',
    category: 'Home & Kitchen',
    marketplace: 'UK',
    price: 28.5,
    bsr: 1490,
    monthlySales: 760,
    monthlyRevenue: 21660,
    reviews: 318,
    rating: 4.4,
    lqs: 7,
    sellerCount: 3,
    sellerType: 'FBA',
    weightKg: 0.56,
    dimensionsCm: '19 x 9 x 9',
    estimatedLandedCost: 6.9,
    referralFeePct: 15,
    fbaFee: 3.38,
    monthlyStorageFee: 0.25,
    wholesaleCost: 14.1,
    coopAllowancePct: 5,
    damageAllowancePct: 2,
    bulletPoints: [
      '36-step external grind dial covering AeroPress, espresso, and cafetiere',
      'CNC machined stainless shaft eliminates wobble during coarse grinding',
    ],
    estimatedStockUnits: 890,
    dailyBurnRate: 25,
    alertSeverity: 'none',
    alertType: 'Healthy',
    alertMessage: 'Stable pricing and Buy Box control across the past 30 days.',
    buyBoxWinner: 'BrewCraft Direct (FBA)',
    amazon1pSharePct: 12,
    netWeightTier: 'Small Standard',
  },
  {
    asin: 'B0B7P4R1UK',
    title: 'Kettler Home Silicone Air Fryer Liners Reusable Twin Pack Dual Zone Basket',
    brand: 'Kettler Home',
    category: 'Home & Kitchen',
    marketplace: 'UK',
    price: 16.99,
    bsr: 194,
    monthlySales: 3420,
    monthlyRevenue: 58105.8,
    reviews: 2840,
    rating: 4.6,
    lqs: 9,
    sellerCount: 6,
    sellerType: 'FBA',
    weightKg: 0.34,
    dimensionsCm: '21 x 14 x 8',
    estimatedLandedCost: 2.95,
    referralFeePct: 15,
    fbaFee: 2.84,
    monthlyStorageFee: 0.18,
    wholesaleCost: 7.4,
    coopAllowancePct: 6,
    damageAllowancePct: 1.5,
    bulletPoints: [
      'Tailored fit for dual-basket 7.6L and 9.5L air fryers with airflow channels',
      'LFGB certified BPA-free silicone heat resistant up to 240C',
      'Replaces hundreds of disposable parchment sheets every year',
    ],
    estimatedStockUnits: 4100,
    dailyBurnRate: 114,
    alertSeverity: 'medium',
    alertType: 'Price Drop Alert',
    alertMessage: 'Buy Box dipped 11% after new FBA entrant undercut.',
    buyBoxWinner: 'Kettler Official (FBA)',
    amazon1pSharePct: 18,
    netWeightTier: 'Small Standard',
  },
  {
    asin: 'B0B7P4R8UK',
    title: 'Kettler Home Borosilicate Glass Food Storage Containers 10-Piece Set',
    brand: 'Kettler Home',
    category: 'Home & Kitchen',
    marketplace: 'UK',
    price: 32.99,
    bsr: 685,
    monthlySales: 1490,
    monthlyRevenue: 49155.1,
    reviews: 954,
    rating: 4.5,
    lqs: 8,
    sellerCount: 3,
    sellerType: 'Amazon Retail 1P',
    weightKg: 3.1,
    dimensionsCm: '32 x 22 x 19',
    estimatedLandedCost: 8.6,
    referralFeePct: 15,
    fbaFee: 5.85,
    monthlyStorageFee: 0.88,
    wholesaleCost: 16.5,
    coopAllowancePct: 8,
    damageAllowancePct: 4,
    bulletPoints: [
      'Oven, microwave, and freezer safe borosilicate glass',
      'Leakproof four-latch locking lids with silicone gasket',
    ],
    estimatedStockUnits: 920,
    dailyBurnRate: 50,
    alertSeverity: 'low',
    alertType: 'Amazon 1P Replenishment',
    alertMessage: 'Vendor Central PO replenishment lead time increased to 21 days.',
    buyBoxWinner: 'Amazon Retail (1P)',
    amazon1pSharePct: 84,
    netWeightTier: 'Small Oversize',
  },
  {
    asin: 'B0C5N3V2UK',
    title: 'AuraWell Living Weighted Sleep Eye Mask 100% Mulberry Silk Blackout',
    brand: 'AuraWell Living',
    category: 'Health & Personal Care',
    marketplace: 'UK',
    price: 22.99,
    bsr: 520,
    monthlySales: 1680,
    monthlyRevenue: 38623.2,
    reviews: 1105,
    rating: 4.6,
    lqs: 9,
    sellerCount: 2,
    sellerType: 'FBA',
    weightKg: 0.24,
    dimensionsCm: '24 x 11 x 3',
    estimatedLandedCost: 4.35,
    referralFeePct: 15,
    fbaFee: 2.72,
    monthlyStorageFee: 0.12,
    wholesaleCost: 10.6,
    coopAllowancePct: 5,
    damageAllowancePct: 1.5,
    bulletPoints: [
      'Micro-glass bead weighting relieves tension without eyelid pressure',
      'OEKO-TEX 22-momme mulberry silk stays cool across seasons',
    ],
    estimatedStockUnits: 2300,
    dailyBurnRate: 56,
    alertSeverity: 'none',
    alertType: 'Healthy',
    alertMessage: 'Buy Box held 98% of the last 30 days with zero unauthorized offers.',
    buyBoxWinner: 'AuraWell Official (FBA)',
    amazon1pSharePct: 0,
    netWeightTier: 'Small Standard',
  },
  {
    asin: 'B0C5N3V9UK',
    title: 'AuraWell Living Magnesium Glycinate Capsules 90 Day Supply Vegan',
    brand: 'AuraWell Living',
    category: 'Health & Personal Care',
    marketplace: 'UK',
    price: 18.49,
    bsr: 410,
    monthlySales: 2540,
    monthlyRevenue: 46964.6,
    reviews: 1920,
    rating: 4.7,
    lqs: 8,
    sellerCount: 1,
    sellerType: 'FBA',
    weightKg: 0.19,
    dimensionsCm: '12 x 7 x 7',
    estimatedLandedCost: 3.1,
    referralFeePct: 15,
    fbaFee: 2.6,
    monthlyStorageFee: 0.09,
    wholesaleCost: 8.2,
    coopAllowancePct: 6,
    damageAllowancePct: 1.5,
    bulletPoints: [
      'Chelated magnesium glycinate buffered free from oxide fillers',
      'Third-party batch lab tested in GMP-certified facility',
    ],
    estimatedStockUnits: 615,
    dailyBurnRate: 85,
    alertSeverity: 'high',
    alertType: 'Low Inventory Warning',
    alertMessage: 'Only ~7 days of FBA inventory remaining before potential rank drop.',
    buyBoxWinner: 'AuraWell Official (FBA)',
    amazon1pSharePct: 0,
    netWeightTier: 'Small Standard',
  },
  {
    asin: 'B0D1X7Q4UK',
    title: 'VeloGrip Pro Waterproof Bike Phone Mount Universal Quick Lock Handlebar',
    brand: 'VeloGrip Pro',
    category: 'Sports & Outdoors',
    marketplace: 'UK',
    price: 24.99,
    bsr: 970,
    monthlySales: 890,
    monthlyRevenue: 22241.1,
    reviews: 512,
    rating: 4.3,
    lqs: 7,
    sellerCount: 7,
    sellerType: 'FBM',
    weightKg: 0.28,
    dimensionsCm: '18 x 11 x 5',
    estimatedLandedCost: 5.2,
    referralFeePct: 15,
    fbaFee: 3.1,
    monthlyStorageFee: 0.16,
    wholesaleCost: 11.4,
    coopAllowancePct: 5,
    damageAllowancePct: 2,
    bulletPoints: [
      'IPX6 sealed rain shield compatible with Face ID touchscreen use',
      'Tool-free aluminium clamp secures 22mm to 35mm handlebars',
    ],
    estimatedStockUnits: 340,
    dailyBurnRate: 30,
    alertSeverity: 'high',
    alertType: 'Hijacker Detected',
    alertMessage: '3 unauthorized FBM sellers appeared on listing in the past 48 hours.',
    buyBoxWinner: 'CycleMart Express (FBM)',
    amazon1pSharePct: 15,
    netWeightTier: 'Small Standard',
  },
  {
    asin: 'B0B9L6T3UK',
    title: 'NordicPaw Orthopaedic Memory Foam Dog Bed Washable Cover Medium Grey',
    brand: 'NordicPaw',
    category: 'Pet Supplies',
    marketplace: 'UK',
    price: 49.99,
    bsr: 760,
    monthlySales: 1050,
    monthlyRevenue: 52489.5,
    reviews: 822,
    rating: 4.8,
    lqs: 9,
    sellerCount: 3,
    sellerType: 'Amazon Retail 1P',
    weightKg: 2.65,
    dimensionsCm: '46 x 24 x 22',
    estimatedLandedCost: 14.2,
    referralFeePct: 15,
    fbaFee: 6.1,
    monthlyStorageFee: 1.25,
    wholesaleCost: 24.9,
    coopAllowancePct: 8,
    damageAllowancePct: 3,
    bulletPoints: [
      'High-density egg-crate memory foam supports senior dogs',
      'Waterproof internal liner with machine-washable Sherpa cover',
    ],
    estimatedStockUnits: 610,
    dailyBurnRate: 35,
    alertSeverity: 'medium',
    alertType: 'Buy Box Share Shift',
    alertMessage: '3P FBA reseller captured 34% Buy Box share after brief 1P stockout.',
    buyBoxWinner: 'Amazon Retail (1P)',
    amazon1pSharePct: 66,
    netWeightTier: 'Small Oversize',
  },
  {
    asin: 'B0C8F2H5UK',
    title: 'TechDock Labs 8-in-1 USB-C Hub Adapter 4K HDMI 100W PD Ethernet SD Card',
    brand: 'TechDock Labs',
    category: 'Electronics',
    marketplace: 'UK',
    price: 39.99,
    bsr: 455,
    monthlySales: 1960,
    monthlyRevenue: 78380.4,
    reviews: 1540,
    rating: 4.5,
    lqs: 9,
    sellerCount: 5,
    sellerType: 'FBA',
    weightKg: 0.17,
    dimensionsCm: '17 x 9 x 3',
    estimatedLandedCost: 11.8,
    referralFeePct: 12,
    fbaFee: 2.95,
    monthlyStorageFee: 0.11,
    wholesaleCost: 20.4,
    coopAllowancePct: 6,
    damageAllowancePct: 2.5,
    bulletPoints: [
      '4K 60Hz HDMI output with dual USB 3.2 ports up to 10Gbps',
      '100W Power Delivery pass-through plus Gigabit Ethernet & SD readers',
    ],
    estimatedStockUnits: 1980,
    dailyBurnRate: 65,
    alertSeverity: 'medium',
    alertType: 'Price Drop Alert',
    alertMessage: 'Competitor launched promotional voucher driving temporary CTR shift.',
    buyBoxWinner: 'TechDock Official (FBA)',
    amazon1pSharePct: 22,
    netWeightTier: 'Small Standard',
  },
];

function projectToMarketplace(item: typeof BASE_CATALOG_UK[number], marketplace: Marketplace): Product {
  const meta = getMarketplaceMeta(marketplace);
  const fx = meta.fxFromGbp;
  const marketMult = marketplace === 'US' ? 1.42 : marketplace === 'DE' ? 1.15 : marketplace === 'JP' ? 1.08 : marketplace === 'UK' ? 1 : 0.72 + (deterministicHash(marketplace) % 45) / 100;
  const hash = deterministicHash(item.asin + marketplace);
  const price = Number((item.price * fx).toFixed(meta.currencyCode === 'JPY' ? 0 : 2));
  const monthlySales = Math.max(120, Math.round(item.monthlySales * marketMult));
  const monthlyRevenue = Number((price * monthlySales).toFixed(2));
  const bsrTrend30dPct = -24 + (hash % 39);
  const salesTrend30dPct = -5 + (hash % 27);
  const priceTrend30dPct = -7 + (hash % 13);

  return {
    ...item,
    marketplace,
    price,
    monthlySales,
    monthlyRevenue,
    estimatedLandedCost: Number((item.estimatedLandedCost * fx).toFixed(2)),
    fbaFee: Number((item.fbaFee * fx).toFixed(2)),
    monthlyStorageFee: Number((item.monthlyStorageFee * fx).toFixed(2)),
    wholesaleCost: Number((item.wholesaleCost * fx).toFixed(2)),
    thumbnailUrl: thumbForProduct(item.title, item.category),
    bsrTrend30dPct,
    salesTrend30dPct,
    priceTrend30dPct,
    salesSparkline: buildSparkline(`${item.asin}-${marketplace}-s`, monthlySales, salesTrend30dPct),
    revenueSparkline: buildSparkline(`${item.asin}-${marketplace}-r`, monthlyRevenue, salesTrend30dPct * 0.9),
  };
}

function loadSimulatedCache(): Record<string, Product> {
  try {
    const raw = window.localStorage.getItem(SIMULATED_CACHE_KEY);
    if (raw) return JSON.parse(raw) as Record<string, Product>;
  } catch {
    // Ignore storage issues
  }
  return {};
}

function saveSimulatedCache(cache: Record<string, Product>): void {
  try {
    window.localStorage.setItem(SIMULATED_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage issues
  }
}

export function parseAmazonInput(rawInput: string, defaultMarketplace: Marketplace): ParsedAmazonInput {
  const trimmed = rawInput.trim();
  if (!trimmed) return { raw: '', kind: 'empty', query: '', wasUrl: false };

  const lower = trimmed.toLowerCase();
  const matchedMarket = MARKETPLACES.find((m) => lower.includes(m.domain));
  const detectedMarketplace = matchedMarket?.code;

  const urlMatch = trimmed.match(/(?:\/dp\/|\/gp\/product\/|\/product\/|asin=)([A-Z0-9]{10})/i);
  if (urlMatch) {
    return {
      raw: trimmed,
      kind: 'asin',
      extractedAsin: urlMatch[1].toUpperCase(),
      detectedMarketplace: detectedMarketplace ?? defaultMarketplace,
      query: urlMatch[1].toUpperCase(),
      wasUrl: true,
    };
  }

  if (/^[A-Z0-9]{10}$/i.test(trimmed) && /\d/.test(trimmed)) {
    return {
      raw: trimmed,
      kind: 'asin',
      extractedAsin: trimmed.toUpperCase(),
      detectedMarketplace: defaultMarketplace,
      query: trimmed.toUpperCase(),
      wasUrl: false,
    };
  }

  const knownBrands = Array.from(new Set(BASE_CATALOG_UK.map((p) => p.brand.toLowerCase())));
  if (knownBrands.some((b) => b === lower || b.includes(lower))) {
    return { raw: trimmed, kind: 'brand', query: trimmed, wasUrl: false };
  }

  return { raw: trimmed, kind: 'keyword', query: trimmed, wasUrl: false };
}

export function synthesizeProductForAsin(asinInput: string, marketplace: Marketplace): Product {
  const asin = asinInput.toUpperCase();
  const key = `${asin}_${marketplace}`;
  const cache = loadSimulatedCache();
  if (cache[key]) return cache[key];

  const meta = getMarketplaceMeta(marketplace);
  const fx = meta.fxFromGbp;
  const hash = deterministicHash(key);
  const archetypes = [
    { title: 'Precision Thermal Pour-Over Kettle 1.0L Matte Edition', thumb: PRODUCT_THUMBNAILS.kettle, cat: 'Home & Kitchen' },
    { title: 'Heavy-Duty Reusable Silicone Air Fryer Liner Set', thumb: PRODUCT_THUMBNAILS.airfryer, cat: 'Home & Kitchen' },
    { title: 'Contoursilk Weighted Blackout Sleep Eye Mask', thumb: PRODUCT_THUMBNAILS.sleepmask, cat: 'Health & Personal Care' },
    { title: 'Washable Orthopaedic Memory Foam Pet Lounge Bed', thumb: PRODUCT_THUMBNAILS.dogbed, cat: 'Pet Supplies' },
    { title: 'USB-C 8-in-1 4K HDMI & Gigabit Aluminium Hub', thumb: PRODUCT_THUMBNAILS.usbchub, cat: 'Electronics' },
    { title: 'All-Weather Quick-Lock Aluminium Handlebar Phone Mount', thumb: PRODUCT_THUMBNAILS.bikemount, cat: 'Sports & Outdoors' },
  ];
  const brands = ['Meridian Home', 'PeakLine Direct', 'NordicCraft', 'ClearPulse Labs', 'Harbour Goods'];
  const arch = archetypes[hash % archetypes.length];
  const brand = brands[(hash >> 2) % brands.length];
  const price = Number(((19.99 + (hash % 48)) * fx).toFixed(meta.currencyCode === 'JPY' ? 0 : 2));
  const monthlySales = 480 + (hash % 2450);
  const monthlyRevenue = Number((price * monthlySales).toFixed(2));
  const sellerType: SellerType = (['FBA', 'Amazon Retail 1P', 'FBA', 'FBM'] as SellerType[])[hash % 4];
  const bsrTrend30dPct = -19 + (hash % 31);
  const salesTrend30dPct = -4 + (hash % 26);

  const generated: Product = {
    asin,
    title: `${brand} ${arch.title} (${asin})`,
    brand,
    category: arch.cat,
    marketplace,
    price,
    bsr: 180 + (hash % 2200),
    bsrTrend30dPct,
    salesTrend30dPct,
    priceTrend30dPct: -6 + (hash % 13),
    monthlySales,
    monthlyRevenue,
    reviews: 140 + (hash % 1860),
    rating: Number((4.1 + (hash % 8) * 0.1).toFixed(1)),
    lqs: 6 + (hash % 4),
    sellerCount: 1 + (hash % 6),
    sellerType,
    weightKg: Number((0.25 + (hash % 22) * 0.1).toFixed(2)),
    dimensionsCm: '24 x 16 x 11',
    estimatedLandedCost: Number((price * 0.27).toFixed(2)),
    referralFeePct: arch.cat === 'Electronics' ? 12 : 15,
    fbaFee: Number(((3.1 + (hash % 28) * 0.1) * fx).toFixed(2)),
    monthlyStorageFee: Number((0.35 * fx).toFixed(2)),
    wholesaleCost: Number((price * 0.49).toFixed(2)),
    coopAllowancePct: 6,
    damageAllowancePct: 2,
    bulletPoints: [
      `Engineered for daily ${arch.cat.toLowerCase()} durability with premium materials`,
      `Optimised retail packaging reduces transit damage and return frequency`,
      `Direct compatibility dimensions verified across ${meta.domain} queries`,
    ],
    estimatedStockUnits: 320 + (hash % 2600),
    dailyBurnRate: Math.max(8, Math.round(monthlySales / 30)),
    alertSeverity: hash % 4 === 0 ? 'high' : hash % 3 === 0 ? 'medium' : 'none',
    alertType: hash % 4 === 0 ? 'Buy Box Alert' : hash % 3 === 0 ? 'Price Watch' : 'Healthy',
    alertMessage:
      hash % 4 === 0
        ? 'Simulated alert: competing reseller undercut Buy Box by 7%.'
        : 'Stable pricing and Buy Box share across the past 30 days.',
    buyBoxWinner: sellerType === 'Amazon Retail 1P' ? `Amazon (${meta.code} 1P)` : `${brand} (${sellerType})`,
    amazon1pSharePct: sellerType === 'Amazon Retail 1P' ? 74 : 12,
    netWeightTier: hash % 3 === 0 ? 'Large Standard' : 'Small Standard',
    thumbnailUrl: arch.thumb,
    salesSparkline: buildSparkline(`${key}-s`, monthlySales, salesTrend30dPct),
    revenueSparkline: buildSparkline(`${key}-r`, monthlyRevenue, salesTrend30dPct),
    isSimulated: true,
  };

  cache[key] = generated;
  saveSimulatedCache(cache);
  return generated;
}

export function getCurrencySymbol(marketplace: Marketplace): string {
  return getMarketplaceMeta(marketplace).symbol;
}

export function formatCurrency(amount: number, marketplace: Marketplace): string {
  const meta = getMarketplaceMeta(marketplace);
  const decimals = meta.currencyCode === 'JPY' ? 0 : 2;
  return `${meta.symbol}${amount.toLocaleString(meta.locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatCompactCurrency(amount: number, marketplace: Marketplace): string {
  const meta = getMarketplaceMeta(marketplace);
  if (amount >= 1_000_000) return `${meta.symbol}${(amount / 1_000_000).toFixed(2)}M`;
  if (amount >= 1_000) return `${meta.symbol}${(amount / 1_000).toFixed(1)}k`;
  return `${meta.symbol}${amount.toFixed(0)}`;
}

export function getProducts(marketplace: Marketplace): Product[] {
  const cached = Object.values(loadSimulatedCache()).filter((p) => p.marketplace === marketplace);
  const projected = BASE_CATALOG_UK.map((item) => projectToMarketplace(item, marketplace));
  const baseAsins = new Set(projected.map((p) => p.asin));
  return [...cached.filter((p) => !baseAsins.has(p.asin)), ...projected];
}

export function getProductByAsin(asin: string, marketplace: Marketplace): Product {
  const clean = asin.trim().toUpperCase();
  const baseMatch = BASE_CATALOG_UK.find((p) => p.asin === clean);
  if (baseMatch) return projectToMarketplace(baseMatch, marketplace);
  const cache = loadSimulatedCache();
  if (cache[`${clean}_${marketplace}`]) return cache[`${clean}_${marketplace}`];
  if (clean.length === 10 && /\d/.test(clean)) return synthesizeProductForAsin(clean, marketplace);
  return getProducts(marketplace)[0];
}

export function getCategories(marketplace: Marketplace): string[] {
  return Array.from(new Set(getProducts(marketplace).map((p) => p.category))).sort();
}

export function getBrands(marketplace: Marketplace): string[] {
  return Array.from(new Set(getProducts(marketplace).map((p) => p.brand))).sort();
}

export function computeNicheKpis(products: Product[]): NicheKpis {
  if (products.length === 0) {
    return {
      avgMonthlySales: 0,
      totalMonthlySales: 0,
      avgPrice: 0,
      avgReviews: 0,
      avgRating: 0,
      totalNicheRevenue: 0,
      opportunityScore: 0,
      salesTrendPct: 0,
      priceTrendPct: 0,
      salesSparkline: [0, 0, 0, 0, 0, 0],
      revenueSparkline: [0, 0, 0, 0, 0, 0],
    };
  }
  const totalSales = products.reduce((sum, p) => sum + p.monthlySales, 0);
  const totalRevenue = products.reduce((sum, p) => sum + p.monthlyRevenue, 0);
  const totalPrice = products.reduce((sum, p) => sum + p.price, 0);
  const totalReviews = products.reduce((sum, p) => sum + p.reviews, 0);
  const avgRating = products.reduce((sum, p) => sum + p.rating, 0) / products.length;
  const salesTrendPct = products.reduce((sum, p) => sum + p.salesTrend30dPct, 0) / products.length;
  const priceTrendPct = products.reduce((sum, p) => sum + p.priceTrend30dPct, 0) / products.length;
  const avgSales = totalSales / products.length;
  const avgPrice = totalPrice / products.length;
  const avgReviews = totalReviews / products.length;
  const avgLqs = products.reduce((sum, p) => sum + p.lqs, 0) / products.length;
  const avg1pShare = products.reduce((sum, p) => sum + p.amazon1pSharePct, 0) / products.length;
  const rawScore =
    Math.min(4, avgSales / 450) +
    Math.max(0.5, 2.5 - avgReviews / 1600) +
    Math.max(0.5, 2.2 - (avgLqs - 6) * 0.4) +
    (avg1pShare > 60 ? 0.6 : 1.3);

  const len = products[0].salesSparkline.length;
  return {
    avgMonthlySales: Math.round(avgSales),
    totalMonthlySales: Math.round(totalSales),
    avgPrice: Number(avgPrice.toFixed(2)),
    avgReviews: Math.round(avgReviews),
    avgRating: Number(avgRating.toFixed(1)),
    totalNicheRevenue: Number(totalRevenue.toFixed(2)),
    opportunityScore: Number(Math.min(9.8, Math.max(2.4, rawScore)).toFixed(1)),
    salesTrendPct: Number(salesTrendPct.toFixed(1)),
    priceTrendPct: Number(priceTrendPct.toFixed(1)),
    salesSparkline: Array.from({ length: len }, (_, idx) =>
      products.reduce((s, p) => s + (p.salesSparkline[idx] ?? p.monthlySales), 0)
    ),
    revenueSparkline: Array.from({ length: len }, (_, idx) =>
      products.reduce((s, p) => s + (p.revenueSparkline[idx] ?? p.monthlyRevenue), 0)
    ),
  };
}

export function getBrandAudit(brandName: string, marketplace: Marketplace): BrandAudit | null {
  const products = getProducts(marketplace).filter(
    (p) => p.brand.toLowerCase() === brandName.trim().toLowerCase()
  );
  if (products.length === 0) return null;
  const n = products.length;
  return {
    brand: products[0].brand,
    marketplace,
    totalActiveSkus: n,
    totalMonthlyRevenue: Number(products.reduce((s, p) => s + p.monthlyRevenue, 0).toFixed(2)),
    totalMonthlyUnits: products.reduce((s, p) => s + p.monthlySales, 0),
    onePSharePct: Math.round((products.filter((p) => p.sellerType === 'Amazon Retail 1P').length / n) * 100),
    threePFbaSharePct: Math.round((products.filter((p) => p.sellerType === 'FBA').length / n) * 100),
    threePFbmSharePct: Math.round((products.filter((p) => p.sellerType === 'FBM').length / n) * 100),
    avgRating: Number((products.reduce((s, p) => s + p.rating, 0) / n).toFixed(2)),
    avgLqs: Number((products.reduce((s, p) => s + p.lqs, 0) / n).toFixed(1)),
    avgPrice: Number((products.reduce((s, p) => s + p.price, 0) / n).toFixed(2)),
    buyBoxHealthPct: Math.round(
      (products.filter((p) => p.alertSeverity === 'none' || p.alertSeverity === 'low').length / n) * 100
    ),
    categories: Array.from(new Set(products.map((p) => p.category))),
    skus: [...products].sort((a, b) => b.monthlyRevenue - a.monthlyRevenue),
  };
}

const KEYWORD_TEMPLATES = [
  { keyword: 'gooseneck electric kettle', vol: 24800, comp: 1420, cpc: 0.88, intent: 'High Intent' as const },
  { keyword: 'silicone air fryer liners reusable', vol: 46200, comp: 3400, cpc: 0.92, intent: 'High Intent' as const },
  { keyword: 'weighted silk sleep eye mask', vol: 19600, comp: 940, cpc: 0.84, intent: 'High Intent' as const },
  { keyword: 'usb c hub 4k 60hz hdmi', vol: 27400, comp: 2410, cpc: 1.12, intent: 'High Intent' as const },
  { keyword: 'orthopaedic memory foam dog bed', vol: 29400, comp: 2120, cpc: 1.08, intent: 'High Intent' as const },
  { keyword: 'waterproof bike phone mount', vol: 21400, comp: 1840, cpc: 0.76, intent: 'High Intent' as const },
  { keyword: 'variable temp pour over kettle', vol: 11200, comp: 640, cpc: 0.72, intent: 'Long-Tail' as const },
  { keyword: 'compact durable home organizer', vol: 8900, comp: 510, cpc: 0.61, intent: 'Category' as const },
];

export function getKeywordsForQuery(query: string, marketplace: Marketplace): {
  activeProduct: Product;
  keywords: KeywordRecord[];
  seoGap: SeoGapReport;
} {
  const parsed = parseAmazonInput(query, marketplace);
  const products = getProducts(marketplace);
  const meta = getMarketplaceMeta(marketplace);
  const activeProduct =
    parsed.kind === 'asin' && parsed.extractedAsin
      ? getProductByAsin(parsed.extractedAsin, marketplace)
      : products.find(
          (p) =>
            p.title.toLowerCase().includes(parsed.query.toLowerCase()) ||
            p.brand.toLowerCase().includes(parsed.query.toLowerCase())
        ) ?? products[0];

  const titleLower = activeProduct.title.toLowerCase();
  const bulletsLower = activeProduct.bulletPoints.join(' ').toLowerCase();
  const breakEvenAcos = Math.max(
    18,
    Math.min(
      52,
      Math.round(
        ((activeProduct.price - activeProduct.estimatedLandedCost - activeProduct.fbaFee - activeProduct.price * (activeProduct.referralFeePct / 100)) /
          Math.max(1, activeProduct.price)) *
          100
      )
    )
  );

  const keywords: KeywordRecord[] = KEYWORD_TEMPLATES.map((tpl, idx) => {
    const hash = deterministicHash(`${activeProduct.asin}-${tpl.keyword}-${marketplace}`);
    const words = tpl.keyword.split(' ').filter((w) => w.length > 2);
    const inTitle = words.filter((w) => titleLower.includes(w)).length >= Math.max(2, words.length - 1);
    const inBullets = words.filter((w) => bulletsLower.includes(w)).length >= Math.max(2, words.length - 1);
    const volScale = marketplace === 'US' ? 2.4 : marketplace === 'DE' ? 1.1 : 1;
    const searchVolume = Math.round(tpl.vol * volScale);
    return {
      id: `${activeProduct.asin}-kw-${idx}`,
      keyword: tpl.keyword,
      searchVolume,
      competingListings: tpl.comp + (hash % 220),
      organicRank: hash % 5 === 0 ? null : 2 + (hash % 36),
      sponsoredRank: hash % 3 === 0 ? null : 1 + (hash % 18),
      suggestedCpc: Number((tpl.cpc * meta.fxFromGbp).toFixed(meta.currencyCode === 'JPY' ? 0 : 2)),
      breakEvenAcosPct: breakEvenAcos,
      opportunityScore: Math.min(96, Math.max(46, Math.round(58 + (hash % 34)))),
      inTitle,
      inBullets,
      intent: tpl.intent,
    };
  });

  const covered = keywords.filter((k) => k.inTitle || k.inBullets);
  const missing = keywords.filter((k) => !k.inTitle && !k.inBullets);
  return {
    activeProduct,
    keywords: keywords.sort((a, b) => b.searchVolume - a.searchVolume),
    seoGap: {
      asin: activeProduct.asin,
      title: activeProduct.title,
      seoCoveragePct: Math.round((covered.length / Math.max(1, keywords.length)) * 100),
      coveredCount: covered.length,
      missingCount: missing.length,
      missedMonthlyVolume: missing.reduce((sum, k) => sum + k.searchVolume, 0),
      missingHighVolumeKeywords: missing,
      coveredKeywords: covered,
    },
  };
}

export function getReviewAnalysis(asin: string, marketplace: Marketplace): ReviewAnalysis {
  const product = getProductByAsin(asin, marketplace);
  const positivePct = Math.min(89, Math.max(58, Math.round(68 + (product.rating - 4.2) * 28)));
  const negativePct = Math.max(6, Math.round((100 - positivePct) * 0.62));
  const neutralPct = 100 - positivePct - negativePct;
  const pct5 = Math.round(positivePct * 0.78);
  const pct4 = Math.max(8, positivePct - pct5);
  const pct2 = Math.max(2, Math.round(negativePct * 0.38));
  const pct1 = Math.max(2, negativePct - pct2);

  return {
    asin: product.asin,
    title: product.title,
    avgRating: product.rating,
    totalReviews: product.reviews,
    positiveSentimentPct: positivePct,
    negativeSentimentPct: negativePct,
    neutralSentimentPct: neutralPct,
    starBreakdown: [
      { stars: '5 Stars', pct: pct5, count: Math.round((product.reviews * pct5) / 100) },
      { stars: '4 Stars', pct: pct4, count: Math.round((product.reviews * pct4) / 100) },
      { stars: '3 Stars', pct: neutralPct, count: Math.round((product.reviews * neutralPct) / 100) },
      { stars: '2 Stars', pct: pct2, count: Math.round((product.reviews * pct2) / 100) },
      { stars: '1 Star', pct: pct1, count: Math.round((product.reviews * pct1) / 100) },
    ],
    positiveThemes: [
      { theme: 'Strong Build Quality for Price', mentionsPct: 48, sentiment: 'positive', sampleQuote: 'Substantially thicker and cleaner finish than generic alternatives.' },
      { theme: 'Immediate Setup & Daily Comfort', mentionsPct: 39, sentiment: 'positive', sampleQuote: 'Worked straight out of the box with zero hassle.' },
      { theme: 'Gift-Ready Clean Presentation', mentionsPct: 26, sentiment: 'positive', sampleQuote: 'Ordered a second unit because packaging looked smart.' },
    ],
    negativeThemes: [
      { theme: 'Sizing / Compatibility Confusion', mentionsPct: 15, sentiment: 'negative', sampleQuote: 'Slightly tighter than expected against newer model dimensions.' },
      { theme: 'Packaging Crushed in Transit', mentionsPct: 11, sentiment: 'negative', sampleQuote: 'Thin outer mailer allowed a minor corner scuff.' },
      { theme: 'Small Print Care Instructions', mentionsPct: 7, sentiment: 'negative', sampleQuote: 'Would appreciate clearer pre-use care guidance.' },
    ],
    failureReasons: [
      { id: 'f1', issue: 'Model compatibility expectation gap', frequencyPct: 39, severity: 'High', starRange: '1–2 Stars', sampleQuote: 'Slightly off fit for my variant.', businessImpact: 'Primary driver of avoidable returns and 1-star reviews.' },
      { id: 'f2', issue: 'Parcel transit damage / corner scuff', frequencyPct: 26, severity: 'Medium', starRange: '2–3 Stars', sampleQuote: 'Arrived scratched inside thin sleeve.', businessImpact: 'Upgrade carton before scaling Vendor 1P PO volume.' },
      { id: 'f3', issue: 'Unclear care & warranty support insert', frequencyPct: 18, severity: 'Low', starRange: '3 Stars', sampleQuote: 'No support email included for spare parts.', businessImpact: 'Include scannable care card to lift ratings.' },
    ],
    improvementOpportunities: [
      'Place a crisp mm/inch compatibility chart directly inside gallery image #2.',
      'Upgrade retail carton to ISTA-3A drop-tested dividers before scaling Vendor Central POs.',
      'Include a printed quick-start & spare-parts care card to turn 3-star buyers into 5-star reviews.',
    ],
  };
}

export function getHistorySeries(asin: string, marketplace: Marketplace): HistoryPoint[] {
  const product = getProductByAsin(asin, marketplace);
  const hash = deterministicHash(asin + marketplace);
  const today = new Date('2026-12-20');
  const points: HistoryPoint[] = [];
  for (let i = 29; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const label = d.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
    const wave = Math.sin((i + hash) * 0.45);
    const price = Number(Math.max(product.price * 0.82, product.price + wave * product.price * 0.035).toFixed(2));
    const bsr = Math.max(40, product.bsr + Math.round(wave * product.bsr * 0.14));
    const buyBox1pPct = Math.max(0, Math.min(100, product.amazon1pSharePct + Math.round(wave * 6)));
    points.push({ date: label, price, bsr, buyBox1pPct, buyBox3pPct: 100 - buyBox1pPct });
  }
  return points;
}

export function getSupplierEstimate(category: string, marketplace: Marketplace): SupplierEstimate {
  const fx = getMarketplaceMeta(marketplace).fxFromGbp;
  return {
    category,
    unitCostLow: Number((3.4 * fx).toFixed(2)),
    unitCostMid: Number((7.8 * fx).toFixed(2)),
    unitCostHigh: Number((15.2 * fx).toFixed(2)),
    typicalMoq: 500,
    leadTimeDays: '25–35 days production + 28–38 days sea freight',
    freightMethod: 'LCL Sea Freight (2–5 CBM) or Air Express DDP',
    certificationNotes: 'UKCA / CE / FCC compliance reports, LFGB / FDA where applicable',
    checklist: [
      { id: 'c1', label: 'Request Regional Compliance & Lab Certificates', detail: 'Verify testing docs prior to deposit.', priority: 'Required' },
      { id: 'c2', label: 'Order Golden Samples & Drop-Test Packaging', detail: 'Validate retail carton survives parcel transit.', priority: 'Required' },
      { id: 'c3', label: 'Apply GS1 EAN / UPC Barcodes at Factory', detail: 'Avoid prep-centre relabelling surcharges.', priority: 'Recommended' },
    ],
  };
}

export function generateStudioBlueprint(
  asin: string,
  marketplace: Marketplace,
  mode: AppMode,
  customAngle: string,
  hasAiKey: boolean
): StudioBlueprint {
  const product = getProductByAsin(asin, marketplace);
  const { keywords } = getKeywordsForQuery(asin, marketplace);
  const topKws = keywords.slice(0, 5).map((k) => k.keyword);
  const isWholesale = mode === 'VENDOR_1P';
  const meta = getMarketplaceMeta(marketplace);
  const angleSuffix = customAngle.trim() ? ` — ${customAngle.trim()}` : '';

  return {
    asin: product.asin,
    mode,
    marketplace,
    nicheSummary: isWholesale
      ? `Evaluating ${product.brand} on ${meta.domain} for Vendor 1P Wholesale distribution — prioritising PO velocity, low chargebacks, and RRP stability.`
      : `Evaluating ${product.title} on ${meta.domain} for FBA Seller launch — prioritising keyword gap capture and net margin after PPC.`,
    swot: {
      strengths: [
        `Strong velocity (${product.monthlySales.toLocaleString()} units/mo) generating ${formatCompactCurrency(product.monthlyRevenue, marketplace)} revenue.`,
        `Healthy customer validation (${product.rating}★ across ${product.reviews.toLocaleString()} reviews).`,
      ],
      weaknesses: [
        `LQS (${product.lqs}/10) leaves headroom to sharpen SEO indexing and A+ modules.`,
        `${product.sellerCount} active sellers require Buy Box monitoring.`,
      ],
      opportunities: [
        `Close high-intent keyword gaps (${topKws.slice(0, 2).join(', ')}).`,
        isWholesale
          ? 'Consolidate 3P reseller fragmentation under authorised distribution.'
          : 'Launch a gift-ready bundle addressing top review pain points.',
      ],
      threats: [
        `Coupon discounting and CPC inflation across ${meta.domain}.`,
        `Amazon Retail 1P share (${product.amazon1pSharePct}%) creates price-match sensitivity.`,
      ],
    },
    entryBarriers: [
      { factor: 'Review Moat', level: product.reviews > 1500 ? 'High' : 'Medium', note: `${product.reviews.toLocaleString()} incumbent reviews.` },
      { factor: 'Compliance & Testing', level: product.category === 'Electronics' ? 'High' : 'Medium', note: getSupplierEstimate(product.category, marketplace).certificationNotes },
    ],
    optimizedTitle: isWholesale
      ? `${product.brand} ${product.title.split(' ').slice(1, 8).join(' ')} | Retail Case-Ready${angleSuffix}`
      : `${product.brand} ${product.title.split(' ').slice(1, 8).join(' ')} — ${topKws[0] ?? 'Pro Grade'}${angleSuffix}`,
    optimizedBullets: isWholesale
      ? [
          `RETAIL-READY COMPLIANCE: Pre-labelled GS1 barcodes, SIOC drop-tested master cartons, and ${meta.domain} compliance docs.`,
          `PROVEN DEMAND: ~${product.monthlySales.toLocaleString()} monthly units at ${formatCurrency(product.price, marketplace)} RRP.`,
          `MARGIN PROTECTION: ${formatCurrency(product.wholesaleCost, marketplace)} wholesale cost with predictable ${product.coopAllowancePct}% co-op & ${product.damageAllowancePct}% damage allowances.`,
          `LOW-RETURN BUILD: Upgraded materials and clear sizing charts reduce avoidable return chargebacks.`,
          `BRAND REGISTRY READY: Incorporates top search intent (${topKws.slice(0, 3).join(', ')}).`,
        ]
      : [
          `BUILT FOR ${topKws[0]?.toUpperCase() ?? 'PERFORMANCE'}: Premium finish engineered for everyday durability.`,
          `CONVERSION-FIRST COMPATIBILITY: Clear dimension diagrams directly inside gallery image #2.`,
          `GIFT-READY DROP-TESTED PACKAGING: Eliminates transit scuffs to lift 5-star review velocity.`,
          `COMPACT PRIME TIER: Keeps fulfillment and monthly storage overhead lean.`,
          `SOLVES TOP 1–3★ COMPLAINTS: Includes quick-start & spare-parts support card.`,
        ],
    backendSearchTerms: Array.from(new Set(topKws.join(' ').toLowerCase().split(/\s+/).filter((w) => w.length > 2))).join(' ').slice(0, 240),
    capitalEstimate: isWholesale
      ? `${formatCompactCurrency(product.wholesaleCost * 600, marketplace)} – ${formatCompactCurrency(product.wholesaleCost * 1200, marketplace)}`
      : `${formatCompactCurrency(product.estimatedLandedCost * 500 + 1800 * meta.fxFromGbp, marketplace)} – ${formatCompactCurrency(product.estimatedLandedCost * 1000 + 3200 * meta.fxFromGbp, marketplace)}`,
    recommendedChannelPlay: isWholesale
      ? 'Secure authorised distribution agreement, map-price monitoring, and automated EDI ordering.'
      : 'Lead with differentiated hero imagery and exact-match PPC targeting top gap keywords.',
    sourceLabel: hasAiKey ? 'Generated via configured AI key profile (offline preview)' : 'Generated via Pulse Built-in Niche Engine (Demo Data)',
  };
}

export function loadWatchlist(): string[] {
  try {
    const raw = window.localStorage.getItem(WATCHLIST_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.every((x) => typeof x === 'string')) return parsed;
    }
  } catch {
    // Ignore errors
  }
  return ['B0B7P4R1UK', 'B0C9K8M7UK', 'B0D1X7Q4UK', 'B0C5N3V9UK'];
}

export function saveWatchlist(asins: string[]): void {
  try {
    window.localStorage.setItem(WATCHLIST_KEY, JSON.stringify(asins));
  } catch {
    // Ignore errors
  }
}

export function loadApiSettings(): ApiSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    // Ignore errors
  }
  return DEFAULT_SETTINGS;
}

export function saveApiSettings(settings: ApiSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore errors
  }
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportBrandAuditCsv(audit: BrandAudit): void {
  const symbol = getCurrencySymbol(audit.marketplace);
  downloadCsv(
    `Pulse_Brand_Audit_${audit.brand.replace(/\s+/g, '_')}_${audit.marketplace}.csv`,
    ['Brand', 'Marketplace', 'ASIN', 'Title', 'Category', `Price (${symbol})`, 'BSR', '30d BSR Trend %', 'Est. Monthly Sales', `Est. Monthly Revenue (${symbol})`, 'Reviews', 'Rating', 'LQS', 'Sellers', 'Seller Type'],
    audit.skus.map((sku) => [
      audit.brand, audit.marketplace, sku.asin, `"${sku.title.replace(/"/g, '""')}"`, sku.category,
      sku.price.toFixed(2), sku.bsr, sku.bsrTrend30dPct, sku.monthlySales, sku.monthlyRevenue.toFixed(2),
      sku.reviews, sku.rating, sku.lqs, sku.sellerCount, sku.sellerType,
    ])
  );
}

export function exportWatchlistCsv(products: Product[], marketplace: Marketplace): void {
  const symbol = getCurrencySymbol(marketplace);
  downloadCsv(
    `Pulse_Watchlist_Alerts_${marketplace}.csv`,
    ['ASIN', 'Title', 'Brand', `Price (${symbol})`, 'BSR', 'Est. Stock', 'Daily Burn Rate', 'Alert Type', 'Alert Detail'],
    products.map((p) => [
      p.asin, `"${p.title.replace(/"/g, '""')}"`, p.brand, p.price.toFixed(2), p.bsr,
      p.estimatedStockUnits, p.dailyBurnRate, p.alertType, `"${p.alertMessage.replace(/"/g, '""')}"`,
    ])
  );
}

// ---------------------------------------------------------------------------
// Backend /api/sp-api/* wiring (live SP-API lookups with graceful fallback)
// ---------------------------------------------------------------------------

export interface BackendCatalogItem {
  asin: string;
  marketplace: string;
  marketplaceId: string;
  title: string;
  brand: string;
  category: string;
  price: number;
  currency: string;
  bsr: number;
  estimatedMonthlySales: number;
  lqs: number;
  source: 'sp_api' | 'calibrated_fallback';
  cached: boolean;
}

/**
 * Looks up an ASIN through the backend (/api/sp-api/catalog-item), which
 * handles the 6-hour shared cache, per-user rate limits, exponential backoff,
 * and BSR-to-sales regression. Returns null when the backend is unreachable
 * so callers fall back to the local calibrated sample dataset.
 */
export async function fetchBackendCatalogItem(
  asin: string,
  marketplace: Marketplace,
  userId?: string
): Promise<BackendCatalogItem | null> {
  try {
    const params = new URLSearchParams({ asin, marketplace });
    if (userId) params.set('userId', userId);
    const res = await fetch(`/api/sp-api/catalog-item?${params.toString()}`);
    if (!res.ok) return null;
    return (await res.json()) as BackendCatalogItem;
  } catch {
    return null;
  }
}

/** Submits a 1P Distribution lead ("Apply for UK 1P Distribution" / Brand Audit export). */
export async function submitDistributionLead(source: string, email?: string): Promise<boolean> {
  try {
    const res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source, email }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
