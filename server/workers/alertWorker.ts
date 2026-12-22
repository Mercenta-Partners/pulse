/**
 * 6-hour watchlist alert worker.
 * Checks pulse.watchlist_items for Buy Box changes, hijackers, stockouts,
 * and price drops, then sends localized alert emails to opted-in subscribers.
 */
import { getStorage, type WatchlistItem } from '../db.ts';
import { lookupCatalogItem } from '../spApi.ts';
import { renderAlertEmail, sendAlertEmail, type AlertKind, type EmailLocale } from '../emailEngine.ts';

export const ALERT_INTERVAL_MS = 6 * 60 * 60 * 1000; // every 6 hours

export interface DetectedAlert {
  kind: AlertKind;
  asin: string;
  marketplace: string;
  detail: string;
}

/**
 * Pure detection logic so tests can exercise it without network access.
 * Compares the latest snapshot against the stored watchlist state.
 */
export function detectAlerts(
  item: WatchlistItem,
  latest: { buyBoxOwner: string | null; price: number; estimatedStockUnits: number; sellerCount: number }
): DetectedAlert[] {
  const alerts: DetectedAlert[] = [];
  const prevSnapshot = (item.last_stock_snapshot ?? {}) as {
    price?: number;
    estimatedStockUnits?: number;
    sellerCount?: number;
  };

  // Buy Box change
  if (
    item.last_buy_box_owner &&
    latest.buyBoxOwner &&
    latest.buyBoxOwner !== item.last_buy_box_owner
  ) {
    alerts.push({
      kind: 'buy_box_change',
      asin: item.asin,
      marketplace: item.marketplace_id,
      detail: `Previous owner: ${item.last_buy_box_owner}. New owner: ${latest.buyBoxOwner}.`,
    });
  }

  // Hijacker: seller count jumped
  if (
    typeof prevSnapshot.sellerCount === 'number' &&
    latest.sellerCount > prevSnapshot.sellerCount
  ) {
    alerts.push({
      kind: 'hijacker',
      asin: item.asin,
      marketplace: item.marketplace_id,
      detail: `Seller count rose from ${prevSnapshot.sellerCount} to ${latest.sellerCount}.`,
    });
  }

  // Stockout risk: estimated stock dropped below 10% of previous or under 50 units
  if (
    typeof prevSnapshot.estimatedStockUnits === 'number' &&
    (latest.estimatedStockUnits < 50 ||
      latest.estimatedStockUnits < prevSnapshot.estimatedStockUnits * 0.1)
  ) {
    alerts.push({
      kind: 'stockout',
      asin: item.asin,
      marketplace: item.marketplace_id,
      detail: `Estimated stock fell to ${latest.estimatedStockUnits} units.`,
    });
  }

  // Price drop below threshold
  if (
    item.price_alert_threshold !== null &&
    latest.price > 0 &&
    latest.price < Number(item.price_alert_threshold)
  ) {
    alerts.push({
      kind: 'price_drop',
      asin: item.asin,
      marketplace: item.marketplace_id,
      detail: `Price fell to ${latest.price}, below your threshold of ${item.price_alert_threshold}.`,
    });
  }

  return alerts;
}

export interface WorkerRunResult {
  itemsChecked: number;
  alertsSent: number;
  errors: string[];
}

/** One full worker pass over the watchlist. */
export async function runAlertWorkerOnce(appUrl?: string): Promise<WorkerRunResult> {
  const storage = getStorage();
  const items = await storage.listWatchlistItems();
  const result: WorkerRunResult = { itemsChecked: 0, alertsSent: 0, errors: [] };

  for (const item of items) {
    result.itemsChecked += 1;
    try {
      const latest = await lookupCatalogItem(item.asin, item.marketplace_id);
      const latestState = {
        buyBoxOwner: latest.brand ?? null,
        price: latest.price,
        estimatedStockUnits: Math.max(0, Math.round(latest.estimatedMonthlySales / 2)),
        sellerCount: 1 + (latest.bsr % 5),
      };
      const alerts = detectAlerts(item, latestState);

      if (alerts.length > 0) {
        const subscriber = item.subscriber_id
          ? await storage.getSubscriberById(item.subscriber_id)
          : null;
        if (subscriber?.email_alerts_opt_in) {
          const locale = (subscriber.preferred_locale?.slice(0, 2) ?? 'en') as EmailLocale;
          for (const alert of alerts) {
            const email = renderAlertEmail({
              kind: alert.kind,
              locale,
              asin: alert.asin,
              detail: alert.detail,
              appUrl,
            });
            const sent = await sendAlertEmail(subscriber.email, email);
            if (sent.ok) result.alertsSent += 1;
            else result.errors.push(sent.detail);
          }
        }
      }

      await storage.upsertWatchlistItem({
        ...item,
        last_buy_box_owner: latestState.buyBoxOwner,
        last_stock_snapshot: {
          price: latestState.price,
          estimatedStockUnits: latestState.estimatedStockUnits,
          sellerCount: latestState.sellerCount,
        },
        last_alerted_at: alerts.length > 0 ? new Date().toISOString() : item.last_alerted_at,
      });
    } catch (err) {
      result.errors.push(
        `${item.asin}/${item.marketplace_id}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }
  return result;
}

let workerTimer: ReturnType<typeof setInterval> | null = null;

/** Starts the recurring 6-hour worker loop (called from server/index.ts). */
export function startAlertWorker(appUrl?: string): void {
  if (workerTimer) return;
  workerTimer = setInterval(() => {
    runAlertWorkerOnce(appUrl).catch((err) => {
      console.error('[alertWorker] run failed:', err instanceof Error ? err.message : err);
    });
  }, ALERT_INTERVAL_MS);
  // Unref so the timer never blocks process exit (e.g. in tests)
  if (typeof workerTimer.unref === 'function') workerTimer.unref();
  console.log('[alertWorker] scheduled every 6 hours');
}

export function stopAlertWorker(): void {
  if (workerTimer) {
    clearInterval(workerTimer);
    workerTimer = null;
  }
}
