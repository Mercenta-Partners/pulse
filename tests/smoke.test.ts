import { describe, it, expect } from 'vitest';
import { MARKETPLACES } from '../src/services/apiService.ts';

describe('pulse smoke', () => {
  it('exposes the 21 global marketplaces', () => {
    expect(MARKETPLACES.length).toBe(21);
  });
  it('has a UK meta', () => {
    expect(MARKETPLACES[0].code).toBe('UK');
  });
});
