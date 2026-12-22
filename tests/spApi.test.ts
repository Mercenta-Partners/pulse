import { describe, it, expect, beforeEach } from 'vitest';
import {
  SUPPORTED_MARKETPLACES,
  MARKETPLACE_IDS,
  estimateMonthlySalesFromBsr,
  computeListingQualityScore,
  computeUnitEconomics,
  checkRateLimit,
  resetRateLimitsForTests,
  withBackoff,
  lookupCatalogItem,
} from '../server/spApi.ts';
import { resetStorageForTests } from '../server/db.ts';

describe('21 global marketplaces', () => {
  it('supports exactly 21 marketplaces', () => {
    expect(SUPPORTED_MARKETPLACES.length).toBe(21);
  });
  it('includes all required marketplace codes', () => {
    const required = ['UK','US','DE','FR','IT','ES','NL','SE','PL','BE','CA','MX','BR','AU','JP','SG','IN','AE','SA','TR','EG'];
    for (const code of required) expect(SUPPORTED_MARKETPLACES).toContain(code);
  });
  it('maps UK to the correct Amazon marketplace id', () => {
    expect(MARKETPLACE_IDS.UK.id).toBe('A1F83G8C2ARO7P');
    expect(MARKETPLACE_IDS.US.id).toBe('ATVPDKIKX0DER');
  });
});

describe('BSR-to-sales regression (amazon-omniscient calibration)', () => {
  it('estimates higher sales for lower (better) BSR', () => {
    const better = estimateMonthlySalesFromBsr(100, 'Home & Kitchen', 'UK');
    const worse = estimateMonthlySalesFromBsr(10000, 'Home & Kitchen', 'UK');
    expect(better).toBeGreaterThan(worse);
  });
  it('scales by marketplace size (US > UK > EG)', () => {
    const us = estimateMonthlySalesFromBsr(500, 'Electronics', 'US');
    const uk = estimateMonthlySalesFromBsr(500, 'Electronics', 'UK');
    const eg = estimateMonthlySalesFromBsr(500, 'Electronics', 'EG');
    expect(us).toBeGreaterThan(uk);
    expect(uk).toBeGreaterThan(eg);
  });
  it('returns 0 for invalid BSR', () => {
    expect(estimateMonthlySalesFromBsr(0, 'default', 'UK')).toBe(0);
    expect(estimateMonthlySalesFromBsr(-5, 'default', 'UK')).toBe(0);
  });
});

describe('7-dimension Listing Quality Score', () => {
  it('scores a fully optimized listing near 10', () => {
    const lqs = computeListingQualityScore({
      titleLength: 150, bulletCount: 5, imageCount: 7,
      hasAplus: true, reviewCount: 2000, rating: 4.8, hasVideo: true,
    });
    expect(lqs).toBeGreaterThanOrEqual(9);
    expect(lqs).toBeLessThanOrEqual(10);
  });
  it('scores an empty listing near 0', () => {
    const lqs = computeListingQualityScore({
      titleLength: 10, bulletCount: 0, imageCount: 0,
      hasAplus: false, reviewCount: 0, rating: 0, hasVideo: false,
    });
    expect(lqs).toBeLessThan(2);
  });
});

describe('unit economics (amazon-omniscient)', () => {
  it('computes referral fee, margin, ROI and monthly profit', () => {
    const econ = computeUnitEconomics({
      price: 50, landedCost: 15, referralFeePct: 15,
      fbaFee: 5, monthlyStorageFee: 0.5, monthlySales: 1000,
    });
    expect(econ.referralFee).toBe(7.5);
    expect(econ.totalFees).toBe(13);
    expect(econ.netProfitPerUnit).toBe(22);
    expect(econ.marginPct).toBe(44);
    expect(econ.monthlyProfit).toBe(22000);
    expect(econ.roiPct).toBeCloseTo(146.67, 1);
  });
});

describe('per-user rate limiting', () => {
  beforeEach(() => resetRateLimitsForTests());

  it('allows 60 lookups/hour standard then blocks', () => {
    for (let i = 0; i < 60; i += 1) {
      expect(checkRateLimit('user-a', false).allowed).toBe(true);
    }
    expect(checkRateLimit('user-a', false).allowed).toBe(false);
  });
  it('gives Brand Partners a higher limit (240)', () => {
    const first = checkRateLimit('partner-a', true);
    expect(first.limit).toBe(240);
    for (let i = 0; i < 100; i += 1) checkRateLimit('partner-a', true);
    expect(checkRateLimit('partner-a', true).allowed).toBe(true);
  });
});

describe('exponential backoff on 429 QuotaExceeded', () => {
  it('retries quota errors then succeeds', async () => {
    let attempts = 0;
    const result = await withBackoff(
      async () => {
        attempts += 1;
        if (attempts < 3) throw new Error('429 QuotaExceeded');
        return 'ok';
      },
      4, 1, async () => undefined
    );
    expect(result).toBe('ok');
    expect(attempts).toBe(3);
  });
  it('does not retry non-quota errors', async () => {
    let attempts = 0;
    await expect(
      withBackoff(async () => {
        attempts += 1;
        throw new Error('500 InternalError');
      }, 4, 1, async () => undefined)
    ).rejects.toThrow('500');
    expect(attempts).toBe(1);
  });
});

describe('catalog lookup with cache + fallback', () => {
  beforeEach(() => {
    resetStorageForTests();
    delete process.env.DATABASE_URL;
    delete process.env.LWA_APP_ID;
    delete process.env.LWA_CLIENT_SECRET;
    delete process.env.SP_API_REFRESH_TOKEN;
  });

  it('falls back to deterministic synthesis without credentials', async () => {
    const item = await lookupCatalogItem('B0EXAMPLE1', 'UK');
    expect(item.source).toBe('calibrated_fallback');
    expect(item.asin).toBe('B0EXAMPLE1');
    expect(item.estimatedMonthlySales).toBeGreaterThan(0);
  });

  it('is deterministic for the same ASIN + marketplace', async () => {
    const a = await lookupCatalogItem('B0EXAMPLE2', 'DE');
    resetStorageForTests();
    const b = await lookupCatalogItem('B0EXAMPLE2', 'DE');
    expect(a.title).toBe(b.title);
    expect(a.bsr).toBe(b.bsr);
    expect(a.price).toBe(b.price);
  });

  it('serves the second lookup from the 6-hour cache', async () => {
    const first = await lookupCatalogItem('B0EXAMPLE3', 'US');
    expect(first.cached).toBe(false);
    const second = await lookupCatalogItem('B0EXAMPLE3', 'US');
    expect(second.cached).toBe(true);
  });

  it('rejects unsupported marketplaces', async () => {
    await expect(lookupCatalogItem('B0EXAMPLE4', 'XX')).rejects.toThrow('Unsupported marketplace');
  });
});
