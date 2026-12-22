import { describe, it, expect, beforeEach } from 'vitest';
import {
  renderAlertEmail,
  sendAlertEmail,
  SUPPORTED_EMAIL_LOCALES,
  type AlertKind,
} from '../server/emailEngine.ts';
import { detectAlerts, runAlertWorkerOnce } from '../server/workers/alertWorker.ts';
import { getStorage, resetStorageForTests, type WatchlistItem } from '../server/db.ts';

const ALERT_KINDS: AlertKind[] = ['buy_box_change', 'hijacker', 'stockout', 'price_drop'];

describe('localized email templates (10 languages)', () => {
  it('covers all 10 supported locales', () => {
    expect(SUPPORTED_EMAIL_LOCALES.length).toBe(10);
  });

  it('renders every alert kind in every locale', () => {
    for (const locale of SUPPORTED_EMAIL_LOCALES) {
      for (const kind of ALERT_KINDS) {
        const email = renderAlertEmail({ kind, locale, asin: 'B0TESTASIN', detail: 'Detail.' });
        expect(email.subject).toContain('B0TESTASIN');
        expect(email.html).toContain('B0TESTASIN');
        expect(email.locale).toBe(locale);
      }
    }
  });

  it('renders Arabic with RTL direction', () => {
    const email = renderAlertEmail({ kind: 'price_drop', locale: 'ar', asin: 'B0TESTASIN', detail: 'x' });
    expect(email.html).toContain('dir="rtl"');
  });

  it('falls back to English for unknown locales', () => {
    const email = renderAlertEmail({
      kind: 'stockout',
      locale: 'zz' as never,
      asin: 'B0TESTASIN',
      detail: 'x',
    });
    expect(email.locale).toBe('en');
  });

  it('simulates delivery when no email key is configured', async () => {
    delete process.env.EMAIL_API_KEY;
    resetStorageForTests();
    const email = renderAlertEmail({ kind: 'hijacker', locale: 'en', asin: 'B0TESTASIN', detail: 'x' });
    const result = await sendAlertEmail('ops@example.com', email);
    expect(result.ok).toBe(true);
    expect(result.mode).toBe('simulated');
  });
});

function makeWatchlistItem(overrides: Partial<WatchlistItem> = {}): WatchlistItem {
  return {
    asin: 'B0WATCHED1',
    marketplace_id: 'UK',
    subscriber_id: null,
    price_alert_threshold: null,
    bsr_alert_threshold: null,
    last_buy_box_owner: null,
    last_stock_snapshot: null,
    last_alerted_at: null,
    ...overrides,
  };
}

describe('alert detection (worker logic)', () => {
  it('detects Buy Box changes', () => {
    const alerts = detectAlerts(
      makeWatchlistItem({ last_buy_box_owner: 'Brand A' }),
      { buyBoxOwner: 'Brand B', price: 20, estimatedStockUnits: 500, sellerCount: 2 }
    );
    expect(alerts.some((a) => a.kind === 'buy_box_change')).toBe(true);
  });

  it('detects hijackers via seller count increase', () => {
    const alerts = detectAlerts(
      makeWatchlistItem({ last_stock_snapshot: { sellerCount: 2, estimatedStockUnits: 500, price: 20 } }),
      { buyBoxOwner: null, price: 20, estimatedStockUnits: 500, sellerCount: 5 }
    );
    expect(alerts.some((a) => a.kind === 'hijacker')).toBe(true);
  });

  it('detects stockout risk', () => {
    const alerts = detectAlerts(
      makeWatchlistItem({ last_stock_snapshot: { sellerCount: 2, estimatedStockUnits: 800, price: 20 } }),
      { buyBoxOwner: null, price: 20, estimatedStockUnits: 30, sellerCount: 2 }
    );
    expect(alerts.some((a) => a.kind === 'stockout')).toBe(true);
  });

  it('detects price drops below the threshold', () => {
    const alerts = detectAlerts(
      makeWatchlistItem({ price_alert_threshold: 25 }),
      { buyBoxOwner: null, price: 19.99, estimatedStockUnits: 500, sellerCount: 2 }
    );
    expect(alerts.some((a) => a.kind === 'price_drop')).toBe(true);
  });

  it('stays quiet when nothing changed', () => {
    const alerts = detectAlerts(
      makeWatchlistItem({
        last_buy_box_owner: 'Brand A',
        price_alert_threshold: 10,
        last_stock_snapshot: { sellerCount: 2, estimatedStockUnits: 500, price: 20 },
      }),
      { buyBoxOwner: 'Brand A', price: 20, estimatedStockUnits: 500, sellerCount: 2 }
    );
    expect(alerts.length).toBe(0);
  });
});

describe('alert worker end-to-end (in-memory)', () => {
  beforeEach(() => {
    resetStorageForTests();
    delete process.env.DATABASE_URL;
    delete process.env.EMAIL_API_KEY;
  });

  it('checks every watchlist item and updates snapshots', async () => {
    const storage = getStorage();
    await storage.upsertWatchlistItem(makeWatchlistItem({ asin: 'B0WORKER01' }));
    await storage.upsertWatchlistItem(makeWatchlistItem({ asin: 'B0WORKER02', marketplace_id: 'US' }));

    const result = await runAlertWorkerOnce();
    expect(result.itemsChecked).toBe(2);
    expect(result.errors).toEqual([]);

    const items = await storage.listWatchlistItems();
    for (const item of items) {
      expect(item.last_stock_snapshot).not.toBeNull();
    }
  });
});
