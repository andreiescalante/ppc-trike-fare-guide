import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getImmediateFriendlyLabel,
  reverseGeocodePpcPoint,
} from '../lib/geocodingService';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('PPC Reverse Geocoding & Friendly Pin Labels', () => {
  it('never returns raw GPS coordinates and matches nearby landmarks directly', () => {
    const exact = getImmediateFriendlyLabel({ lat: 9.7399, lng: 118.7359 });
    expect(exact.isExactLandmark).toBe(true);
    expect(exact.label).toContain('Mendoza Park');

    const nearby = getImmediateFriendlyLabel({ lat: 9.7448, lng: 118.7427 });
    expect(nearby.isExactLandmark).toBe(false);
    expect(nearby.label).toMatch(/^Near /);
    expect(nearby.label).not.toMatch(/\d+\.\d{3}/);
  });

  it('resolves readable street and barangay name from Nominatim response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          address: {
            road: 'Don Pedro Vicente Street',
            suburb: 'San Miguel',
          },
        }),
      })
    );

    const label = await reverseGeocodePpcPoint({ lat: 9.7448, lng: 118.7427 });
    expect(label).toBe('Don Pedro Vicente Street, San Miguel');
  });
});
