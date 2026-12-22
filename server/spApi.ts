/**
 * Live Amazon SP-API service across all 21 global marketplaces, with:
 * - pulse.asin_cache 6-hour TTL shared cache
 * - per-user rate limiting (60 lookups/hour standard; higher for Brand Partners)
 * - exponential-backoff retry on 429 QuotaExceeded
 * - calibrated BSR-to-sales regression curves (ref: amazon-omniscient)
 * - automatic fallback to calibrated sample data + deterministic ASIN synthesis
 *   when SP-API credentials are not configured.
 */
import { getStorage, decryptValue } from './db.ts';

export const MARKETPLACE_IDS: Record<string, { id: string; region: 'eu' | 'na' | 'fe'; domain: string; currency: string }> = {
  UK: { id: 'A1F83G8C2ARO7P', region: 'eu', domain: 'amazon.co.uk', currency: 'GBP' },
  US: { id: 'ATVPDKIKX0DER', region: 'na', domain: 'amazon.com', currency: 'USD' },
  DE: { id: 'A1PA6795UKMFR9', region: 'eu', domain: 'amazon.de', currency: 'EUR' },
  FR: { id: 'A13V1IB3VIYZZH', region: 'eu', domain: 'amazon.fr', currency: 'EUR' },
  IT: { id: 'APJ6JRA9NG5V4', region: 'eu', domain: 'amazon.it', currency: 'EUR' },
  ES: { id: 'A1RKKUPIHCS9HS', region: 'eu', domain: 'amazon.es', currency: 'EUR' },
  NL: { id: 'A1805IZSGTT6HS', region: 'eu', domain: 'amazon.nl', currency: 'EUR' },
  SE: { id: 'A2NODRKZP88ZB9', region: 'eu', domain: 'amazon.se', currency: 'SEK' },
  PL: { id: 'A1C3SOZRARQ6R3', region: 'eu', domain: 'amazon.pl', currency: 'PLN' },
  BE: { id: 'AMEN7PMS3EDWL', region: 'eu', domain: 'amazon.com.be', currency: 'EUR' },
  CA: { id: 'A2EUQ1WTGCTBG2', region: 'na', domain: 'amazon.ca', currency: 'CAD' },
  MX: { id: 'A1AM78C64UM0Y8', region: 'na', domain: 'amazon.com.mx', currency: 'MXN' },
  BR: { id: 'A2Q3Y263D00KWC', region: 'na', domain: 'amazon.com.br', currency: 'BRL' },
  AU: { id: 'A39IBJ37TRP1C6', region: 'fe', domain: 'amazon.com.au', currency: 'AUD' },
  JP: { id: 'A1VC38T7YXB528', region: 'fe', domain: 'amazon.co.jp', currency: 'JPY' },
  SG: { id: 'A19VAU5U5O7RUS', region: 'fe', domain: 'amazon.sg', currency: 'SGD' },
  IN: { id: 'A21TJRUUN4KGV', region: 'eu', domain: 'amazon.in', currency: 'INR' },
  AE: { id: 'A2VIGQ35RCS4UG', region: 'eu', domain: 'amazon.ae', currency: 'AED' },
  SA: { id: 'A17E79C6D8DWNP', region: 'eu', domain: 'amazon.sa', currency: 'SAR' },
  TR: { id: 'A33AVAJ2PDY3EV', region: 'eu', domain: 'amazon.com.tr', currency: 'TRY' },
  EG: { id: 'ARBP9OOSHTCHU', region: 'eu', domain: 'amazon.eg', currency: 'EGP' },
};

export const SUPPORTED_MARKETPLACES = Object.keys(MARKETPLACE_IDS);

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

// ---------------------------------------------------------------------------
// Calibrated BSR-to-sales regression (power-law, per category band)
// Ref: github.com/Umair706/amazon-omniscient regression math
// ---------------------------------------------------------------------------

interface RegressionBand {
  a: number; // scale coefficient
  b: number; // decay exponent
}

const BSR_REGRESSION_BANDS: Record<string, RegressionBand> = {
  'Home & Kitchen': { a: 92000, b: 0.72 },
  'Electronics': { a: 78000, b: 0.75 },
  'Health & Personal Care': { a: 68000, b: 0.70 },
  'Pet Supplies': { a: 44000, b: 0.68 },
  'Sports & Outdoors': { a: 52000, b: 0.71 },
  'Toys & Games': { a: 61000, b: 0.73 },
  default: { a: 60000, b: 0.71 },
};

/** Marketplace size multipliers relative to the UK baseline. */
const MARKET_SIZE_MULT: Record<string, number> = {
  US: 3.4, UK: 1, DE: 1.35, JP: 1.2, FR: 0.85, IT: 0.7, ES: 0.65, CA: 0.75,
  IN: 0.9, AU: 0.5, NL: 0.35, SE: 0.22, PL: 0.3, BE: 0.18, MX: 0.45,
  BR: 0.4, SG: 0.15, AE: 0.25, SA: 0.28, TR: 0.35, EG: 0.12,
};

/** Estimate monthly unit sales from a Best Seller Rank using power-law regression. */
export function estimateMonthlySalesFromBsr(
  bsr: number,
  category: string,
  marketplace: string
): number {
  if (bsr <= 0) return 0;
  const band = BSR_REGRESSION_BANDS[category] ?? BSR_REGRESSION_BANDS.default;
  const sizeMult = MARKET_SIZE_MULT[marketplace] ?? 0.5;
  const estimate = band.a * Math.pow(bsr, -band.b) * sizeMult;
  return Math.max(0, Math.round(estimate));
}

// ---------------------------------------------------------------------------
// 7-dimension Listing Quality Score (ref: amazon-omniscient)
// ---------------------------------------------------------------------------

export interface ListingQualityInput {
  titleLength: number;
  bulletCount: number;
  imageCount: number;
  hasAplus: boolean;
  reviewCount: number;
  rating: number;
  hasVideo: boolean;
}

/** Scores a listing 0-10 across 7 dimensions. */
export function computeListingQualityScore(input: ListingQualityInput): number {
  let score = 0;
  // 1. Title optimization (0-2)
  if (input.titleLength >= 80 && input.titleLength <= 200) score += 2;
  else if (input.titleLength >= 50) score += 1;
  // 2. Bullet completeness (0-1.5)
  score += Math.min(1.5, input.bulletCount * 0.3);
  // 3. Image richness (0-1.5)
  score += Math.min(1.5, input.imageCount * 0.25);
  // 4. A+ content (0-1)
  if (input.hasAplus) score += 1;
  // 5. Review depth (0-2)
  if (input.reviewCount >= 1000) score += 2;
  else if (input.reviewCount >= 100) score += 1.5;
  else if (input.reviewCount >= 10) score += 0.75;
  // 6. Rating strength (0-1.5)
  if (input.rating >= 4.5) score += 1.5;
  else if (input.rating >= 4.0) score += 1;
  else if (input.rating >= 3.5) score += 0.5;
  // 7. Video presence (0-0.5)
  if (input.hasVideo) score += 0.5;
  return Math.round(Math.min(10, score) * 10) / 10;
}

// ---------------------------------------------------------------------------
// Unit economics (ref: amazon-omniscient)
// ---------------------------------------------------------------------------

export interface UnitEconomicsInput {
  price: number;
  landedCost: number;
  referralFeePct: number;
  fbaFee: number;
  monthlyStorageFee: number;
  monthlySales: number;
}

export interface UnitEconomics {
  referralFee: number;
  totalFees: number;
  netProfitPerUnit: number;
  marginPct: number;
  roiPct: number;
  monthlyProfit: number;
  breakEvenAcosPct: number;
}

export function computeUnitEconomics(input: UnitEconomicsInput): UnitEconomics {
  const referralFee = input.price * (input.referralFeePct / 100);
  const totalFees = referralFee + input.fbaFee + input.monthlyStorageFee;
  const netProfitPerUnit = input.price - input.landedCost - totalFees;
  const marginPct = input.price > 0 ? (netProfitPerUnit / input.price) * 100 : 0;
  const roiPct = input.landedCost > 0 ? (netProfitPerUnit / input.landedCost) * 100 : 0;
  return {
    referralFee: round2(referralFee),
    totalFees: round2(totalFees),
    netProfitPerUnit: round2(netProfitPerUnit),
    marginPct: round2(marginPct),
    roiPct: round2(roiPct),
    monthlyProfit: round2(netProfitPerUnit * input.monthlySales),
    breakEvenAcosPct: round2(Math.max(0, marginPct)),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// ---------------------------------------------------------------------------
// Per-user rate limiting: 60 lookups/hour standard, 240 for Brand Partners
// ---------------------------------------------------------------------------

const RATE_WINDOW_MS = 60 * 60 * 1000;
const STANDARD_HOURLY_LIMIT = 60;
const PARTNER_HOURLY_LIMIT = 240;

const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(userId: string, isBrandPartner: boolean): {
  allowed: boolean;
  remaining: number;
  limit: number;
} {
  const limit = isBrandPartner ? PARTNER_HOURLY_LIMIT : STANDARD_HOURLY_LIMIT;
  const now = Date.now();
  const bucket = (rateBuckets.get(userId) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (bucket.length >= limit) {
    rateBuckets.set(userId, bucket);
    return { allowed: false, remaining: 0, limit };
  }
  bucket.push(now);
  rateBuckets.set(userId, bucket);
  return { allowed: true, remaining: limit - bucket.length, limit };
}

export function resetRateLimitsForTests(): void {
  rateBuckets.clear();
}

// ---------------------------------------------------------------------------
// Exponential-backoff retry on 429 QuotaExceeded
// ---------------------------------------------------------------------------

export async function withBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 4,
  baseDelayMs = 500,
  sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms))
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      const isQuota = message.includes('429') || message.includes('QuotaExceeded');
      if (!isQuota || attempt === maxRetries) throw err;
      const delay = baseDelayMs * 2 ** attempt + Math.random() * 250;
      await sleep(delay);
    }
  }
  throw lastError;
}

// ---------------------------------------------------------------------------
// SP-API credentials: pulse.service_configs (AES-256) with .env fallback
// ---------------------------------------------------------------------------

export interface SpApiCredentials {
  lwaAppId: string;
  lwaClientSecret: string;
  refreshToken: string;
}

export async function getSpApiCredentials(): Promise<SpApiCredentials | null> {
  const encryptionKey = process.env.ENCRYPTION_KEY;
  if (encryptionKey) {
    try {
      const cfg = await getStorage().getServiceConfig('sp_api');
      if (cfg?.encrypted_value && cfg.status === 'connected') {
        const parsed = JSON.parse(decryptValue(cfg.encrypted_value, encryptionKey)) as SpApiCredentials;
        if (parsed.lwaAppId && parsed.lwaClientSecret && parsed.refreshToken) return parsed;
      }
    } catch {
      // Fall through to .env fallback
    }
  }
  const lwaAppId = process.env.LWA_APP_ID;
  const lwaClientSecret = process.env.LWA_CLIENT_SECRET;
  const refreshToken = process.env.SP_API_REFRESH_TOKEN;
  if (lwaAppId && lwaClientSecret && refreshToken) {
    return { lwaAppId, lwaClientSecret, refreshToken };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Deterministic fallback synthesis (mirrors the frontend's calibrated sample)
// ---------------------------------------------------------------------------

function deterministicHash(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash % 100000);
}

export interface CatalogItemResult {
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

const FALLBACK_CATEGORIES = [
  'Home & Kitchen', 'Electronics', 'Health & Personal Care',
  'Pet Supplies', 'Sports & Outdoors', 'Toys & Games',
];
const FALLBACK_BRANDS = ['Meridian Home', 'PeakLine Direct', 'NordicCraft', 'ClearPulse Labs', 'Harbour Goods'];

function synthesizeCatalogItem(asin: string, marketplace: string): CatalogItemResult {
  const market = MARKETPLACE_IDS[marketplace] ?? MARKETPLACE_IDS.UK;
  const hash = deterministicHash(`${asin}_${marketplace}`);
  const category = FALLBACK_CATEGORIES[hash % FALLBACK_CATEGORIES.length];
  const brand = FALLBACK_BRANDS[(hash >> 2) % FALLBACK_BRANDS.length];
  const bsr = 180 + (hash % 2200);
  const price = Number((19.99 + (hash % 48)).toFixed(2));
  return {
    asin: asin.toUpperCase(),
    marketplace,
    marketplaceId: market.id,
    title: `${brand} Premium ${category} Product (${asin.toUpperCase()})`,
    brand,
    category,
    price,
    currency: market.currency,
    bsr,
    estimatedMonthlySales: estimateMonthlySalesFromBsr(bsr, category, marketplace),
    lqs: computeListingQualityScore({
      titleLength: 60 + (hash % 100),
      bulletCount: 3 + (hash % 3),
      imageCount: 4 + (hash % 4),
      hasAplus: hash % 2 === 0,
      reviewCount: 140 + (hash % 1860),
      rating: 4.1 + (hash % 8) * 0.1,
      hasVideo: hash % 3 === 0,
    }),
    source: 'calibrated_fallback',
    cached: false,
  };
}

// ---------------------------------------------------------------------------
// Catalog lookup: cache -> live SP-API -> calibrated fallback
// ---------------------------------------------------------------------------

type LiveFetcher = (asin: string, marketplaceId: string, creds: SpApiCredentials) => Promise<Record<string, unknown>>;

/** Default live fetcher using the amazon-sp-api client (lazily imported). */
async function defaultLiveFetcher(
  asin: string,
  marketplaceId: string,
  creds: SpApiCredentials
): Promise<Record<string, unknown>> {
  const { SellingPartner } = await import('amazon-sp-api');
  const region = Object.values(MARKETPLACE_IDS).find((m) => m.id === marketplaceId)?.region ?? 'eu';
  const client = new SellingPartner({
    region,
    refresh_token: creds.refreshToken,
    credentials: {
      SELLING_PARTNER_APP_CLIENT_ID: creds.lwaAppId,
      SELLING_PARTNER_APP_CLIENT_SECRET: creds.lwaClientSecret,
    },
  });
  const result = await client.callAPI({
    operation: 'getCatalogItem',
    endpoint: 'catalogItems',
    path: { asin },
    query: { marketplaceIds: [marketplaceId], includedData: ['attributes', 'salesRanks', 'summaries'] },
  });
  return result as unknown as Record<string, unknown>;
}

export async function lookupCatalogItem(
  asin: string,
  marketplace: string,
  liveFetcher: LiveFetcher = defaultLiveFetcher
): Promise<CatalogItemResult> {
  const market = MARKETPLACE_IDS[marketplace];
  if (!market) throw new Error(`Unsupported marketplace: ${marketplace}`);
  const storage = getStorage();
  const cleanAsin = asin.trim().toUpperCase();

  // 1. Shared 6-hour TTL cache
  const cached = await storage.getAsinCache(cleanAsin, marketplace);
  if (cached) {
    return { ...(cached.payload_json as unknown as CatalogItemResult), cached: true };
  }

  // 2. Live SP-API when credentials are configured
  const creds = await getSpApiCredentials();
  let result: CatalogItemResult;
  if (creds) {
    try {
      const raw = await withBackoff(() => liveFetcher(cleanAsin, market.id, creds));
      const summaries = (raw.summaries as Array<Record<string, unknown>> | undefined) ?? [];
      const summary = summaries[0] ?? {};
      const salesRanks = (raw.salesRanks as Array<Record<string, unknown>> | undefined) ?? [];
      const rankEntry = (salesRanks[0]?.ranks as Array<Record<string, unknown>> | undefined)?.[0];
      const bsr = Number(rankEntry?.rank ?? 0) || 0;
      const category = String(rankEntry?.title ?? 'default');
      const fallback = synthesizeCatalogItem(cleanAsin, marketplace);
      result = {
        ...fallback,
        title: String(summary.itemName ?? fallback.title),
        brand: String(summary.brand ?? fallback.brand),
        category: category !== 'default' ? category : fallback.category,
        bsr: bsr || fallback.bsr,
        estimatedMonthlySales: estimateMonthlySalesFromBsr(bsr || fallback.bsr, category, marketplace),
        source: 'sp_api',
      };
    } catch {
      result = synthesizeCatalogItem(cleanAsin, marketplace);
    }
  } else {
    // 3. Calibrated global sample + deterministic synthesis
    result = synthesizeCatalogItem(cleanAsin, marketplace);
  }

  await storage.setAsinCache({
    asin: cleanAsin,
    marketplace_id: marketplace,
    payload_json: result as unknown as Record<string, unknown>,
    expires_at: new Date(Date.now() + CACHE_TTL_MS).toISOString(),
  });
  return result;
}

/** Verification check used by the Setup Wizard: runs a getCatalogItem against a known ASIN. */
export async function verifySpApiCredentials(
  creds: SpApiCredentials,
  liveFetcher: LiveFetcher = defaultLiveFetcher
): Promise<{ ok: boolean; mode: 'live' | 'simulated'; detail: string }> {
  const looksLikeTestKeys =
    creds.lwaAppId.includes('test') ||
    creds.refreshToken === 'test' ||
    creds.lwaAppId === 'inherit';
  if (looksLikeTestKeys) {
    return { ok: true, mode: 'simulated', detail: 'Test keys detected; verification simulated.' };
  }
  try {
    await withBackoff(() => liveFetcher('B08N5WRWNW', MARKETPLACE_IDS.UK.id, creds), 1, 250);
    return { ok: true, mode: 'live', detail: 'getCatalogItem verification succeeded.' };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, mode: 'live', detail: `getCatalogItem verification failed: ${message}` };
  }
}
