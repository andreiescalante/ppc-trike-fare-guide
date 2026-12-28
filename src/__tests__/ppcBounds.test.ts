import { describe, expect, it } from 'vitest';
import { isWithinPpcBounds } from '../data/ppcBounds';
import { PPC_LANDMARKS } from '../data/ppcTransitGraph';

describe('PPC Main City Geofencing Bounds', () => {
  it('accepts all curated PPC urban & suburban landmarks', () => {
    for (const lm of PPC_LANDMARKS) {
      expect(isWithinPpcBounds({ lat: lm.lat, lng: lm.lng })).toBe(true);
    }
  });

  it('rejects rural barangays outside main city (e.g., Sabang) and other cities', () => {
    // Sabang / Underground River Wharf
    expect(isWithinPpcBounds({ lat: 10.1955, lng: 118.8946 })).toBe(false);
    // El Nido
    expect(isWithinPpcBounds({ lat: 11.1956, lng: 119.4075 })).toBe(false);
    // Manila
    expect(isWithinPpcBounds({ lat: 14.5995, lng: 120.9842 })).toBe(false);
  });
});
