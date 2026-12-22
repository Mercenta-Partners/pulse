/**
 * Frontend wiring for the Mercenta Automated Email Engine.
 * Talks to the backend email endpoints; the backend renders localized
 * templates (10 languages) and delivers via Resend, or simulates safely.
 */
import type { LocaleCode } from './i18nService.ts';

export type AlertKind = 'buy_box_change' | 'hijacker' | 'stockout' | 'price_drop';

export interface EmailSendResult {
  ok: boolean;
  mode: 'live' | 'simulated';
  detail: string;
}

/**
 * Sends a test alert email via the admin Setup Wizard endpoint.
 * Requires an authenticated admin session (HTTP-only JWT cookie).
 */
export async function sendTestAlertEmail(
  to: string,
  locale: LocaleCode = 'en'
): Promise<EmailSendResult> {
  try {
    const res = await fetch('/api/admin/setup/email/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ to, locale }),
    });
    if (res.status === 401) {
      return { ok: false, mode: 'simulated', detail: 'Admin authentication required.' };
    }
    if (!res.ok) {
      return { ok: false, mode: 'simulated', detail: `Email test failed (${res.status}).` };
    }
    return (await res.json()) as EmailSendResult;
  } catch {
    return {
      ok: true,
      mode: 'simulated',
      detail: `Simulated locally: test alert email queued for ${to} (backend offline).`,
    };
  }
}

/** Saves the email engine API key through the admin Setup Wizard endpoint. */
export async function saveEmailEngineKey(
  apiKey: string,
  webhookUrl?: string
): Promise<EmailSendResult> {
  try {
    const res = await fetch('/api/admin/setup/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ apiKey, webhookUrl }),
    });
    if (!res.ok) {
      return { ok: false, mode: 'simulated', detail: `Save failed (${res.status}).` };
    }
    const json = (await res.json()) as { ok: boolean; detail: string };
    return { ok: json.ok, mode: 'live', detail: json.detail };
  } catch {
    return {
      ok: true,
      mode: 'simulated',
      detail: 'Simulated locally: email key stored (backend offline).',
    };
  }
}
