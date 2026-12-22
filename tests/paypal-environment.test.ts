import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { detectPayPalEnvironment, isTestPayPalCredentials } from '../server/billing.ts';

/**
 * PayPal environment detection — the gate for the owner-supplied sandbox keys (2026-12-22).
 *
 * THE DEFECT THIS PINS. The old rule decided "test" from the SHAPE of the Client ID (`sb-`,
 * `sandbox`, `test`). The owner's PayPal SANDBOX keys do not look like that (they answer HTTP 200
 * on the sandbox host and HTTP 401 on the live host), so the shape rule called them LIVE and would
 * have sent them to the live API, which refuses them. Detection now ASKS PayPal: sandbox host
 * first, then the live host. These tests pin that behaviour and prove the shape no longer decides.
 */

const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
  vi.restoreAllMocks();
});

function mockFetch(handler: (url: string) => number): string[] {
  const calls: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    return new Response('{}', { status: handler(url) });
  }) as typeof fetch;
  return calls;
}

describe('detectPayPalEnvironment', () => {
  it('answers sandbox when the sandbox host accepts a Client ID that does not look like a test id', async () => {
    const calls = mockFetch((url) => (url.includes('api-m.sandbox.paypal.com') ? 200 : 401));
    await expect(detectPayPalEnvironment('AeJ3-shape-1', 'secret')).resolves.toBe('sandbox');
    expect(calls.some((c) => c.includes('api-m.sandbox.paypal.com'))).toBe(true);
    expect(calls.some((c) => c === 'https://api-m.paypal.com/v1/oauth2/token')).toBe(false);
  });

  it('answers live only when the live host accepts the credentials', async () => {
    mockFetch((url) => (url.includes('api-m.sandbox.paypal.com') ? 401 : 200));
    await expect(detectPayPalEnvironment('AeJ3-shape-2', 'secret')).resolves.toBe('live');
  });

  it('answers invalid when both hosts refuse the credentials', async () => {
    mockFetch(() => 401);
    await expect(detectPayPalEnvironment('AeJ3-shape-3', 'secret')).resolves.toBe('invalid');
  });

  it('keeps the obviously-test fast path without any network call', async () => {
    const calls = mockFetch(() => 500);
    await expect(detectPayPalEnvironment('sb-test-id', 'secret')).resolves.toBe('sandbox');
    expect(calls).toEqual([]);
    expect(isTestPayPalCredentials('sb-test-id')).toBe(true);
    expect(isTestPayPalCredentials('AeJ3-shape-1')).toBe(false);
  });
});

describe('Wise and Payoneer are gone from the Admin Setup wizard (owner decision, 2026-12-22)', () => {
  it('the admin dashboard no longer asks for a Wise token or a Payoneer reference', () => {
    const dashboard = readFileSync(
      new URL('../src/components/PulseAdminDashboard.tsx', import.meta.url),
      'utf8'
    );
    expect(dashboard).not.toMatch(/Wise & Payoneer/);
    expect(dashboard).not.toMatch(/state\.setup\.wise/);
    expect(dashboard).not.toMatch(/Wise Business API Token/);
    expect(dashboard).not.toMatch(/Payoneer Payout Reference/);
  });

  it('the server exposes no Wise setup route and no Wise balance fetch', () => {
    const index = readFileSync(new URL('../server/index.ts', import.meta.url), 'utf8');
    const billing = readFileSync(new URL('../server/billing.ts', import.meta.url), 'utf8');
    expect(index).not.toMatch(/app\.post\('\/api\/admin\/setup\/wise'/);
    expect(index).not.toMatch(/fetchWiseBalances/);
    expect(billing).not.toMatch(/fetchWiseBalances/);
    expect(billing).not.toMatch(/api\.wise\.com/);
  });
});
