import { describe, expect, it } from 'vitest';
import { isSimulatedStripeKey, stripeModeForKey } from '../server/billing.ts';

describe('Stripe sandbox key classification', () => {
  it('calls Stripe test API for a real-looking sk_test key but simulates dummy keys', () => {
    const sandboxKey = `sk_test_${'A1b2C3d4E5f6G7h8'.repeat(4)}`;
    expect(isSimulatedStripeKey(sandboxKey)).toBe(false);
    expect(stripeModeForKey(sandboxKey)).toBe('test');
    expect(isSimulatedStripeKey('sk_test_dummy_pulse_key')).toBe(true);
    expect(isSimulatedStripeKey('sk_test_simulation')).toBe(true);
    expect(stripeModeForKey(`sk_live_${'A1b2C3d4E5f6G7h8'.repeat(4)}`)).toBe('live');
  });
});
