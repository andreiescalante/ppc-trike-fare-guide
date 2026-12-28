import { describe, expect, it } from 'vitest';
import {
  analyzePpcRouteHighwayRestrictions,
  isRestrictedPpcHighwayStep,
} from '../lib/highwayRules';

describe('Puerto Princesa Tricycle Highway Ban Rules (DILG MC 2020-036 / Ord. 1043)', () => {
  it('flags Puerto Princesa North & South National Highway corridors (ref 490 / 491) and allows city-proper trike roads', () => {
    expect(isRestrictedPpcHighwayStep({ name: 'Puerto Princesa North Road', ref: '490' })).toBe(true);
    expect(isRestrictedPpcHighwayStep({ name: 'Puerto Princesa South Road', ref: '491' })).toBe(true);
    expect(isRestrictedPpcHighwayStep({ name: 'Irawan-Tagburos Bypass Road', ref: '' })).toBe(true);
    expect(isRestrictedPpcHighwayStep({ name: 'Malvar Street', ref: '' })).toBe(false);
    expect(isRestrictedPpcHighwayStep({ name: 'Malvar Street', ref: '491' })).toBe(false);
    expect(isRestrictedPpcHighwayStep({ name: 'Rizal Avenue', ref: '' })).toBe(false);
    expect(isRestrictedPpcHighwayStep({ name: 'Lacao Street', ref: '' })).toBe(false);
    expect(isRestrictedPpcHighwayStep({ name: 'F. Ponce de Leon Road', ref: '' })).toBe(false);
    expect(isRestrictedPpcHighwayStep({ name: 'BM Road', ref: '' })).toBe(false);
  });

  it('triggers highway restriction advisory when cruising > 250m on National Highway', () => {
    const result = analyzePpcRouteHighwayRestrictions([
      { name: 'Airport Access Road', distance: 548 },
      {
        name: 'Puerto Princesa South Road',
        ref: '491',
        distance: 1807,
        geometry: { coordinates: [[118.748, 9.748], [118.7475, 9.763]] },
      },
      {
        name: 'Puerto Princesa North Road',
        ref: '490',
        distance: 371,
        geometry: { coordinates: [[118.7475, 9.763], [118.7475, 9.767]] },
      },
    ]);

    expect(result.hasRestrictedHighway).toBe(true);
    expect(result.crossingOnly).toBe(false);
    expect(result.restrictedDistanceKm).toBe(2.18);
    expect(result.restrictedRoadNames).toEqual([
      'Puerto Princesa South Road',
      'Puerto Princesa North Road',
    ]);
    expect(result.restrictedSegments).toHaveLength(2);
  });

  it('allows short highway crossings (<= 250m) without triggering a ban advisory', () => {
    const result = analyzePpcRouteHighwayRestrictions([
      { name: 'Malvar Street', distance: 450 },
      { name: 'Puerto Princesa South Road', ref: '491', distance: 120 },
      { name: 'F. Ponce de Leon Road', distance: 600 },
    ]);

    expect(result.hasRestrictedHighway).toBe(false);
    expect(result.crossingOnly).toBe(true);
    expect(result.restrictedSegments).toHaveLength(0);
  });

  it('returns clean advisory on allowed downtown streets (Malvar, Rizal Ave, Lacao)', () => {
    const result = analyzePpcRouteHighwayRestrictions([
      { name: 'Malvar Street', distance: 310 },
      { name: 'H. Mendoza Street', distance: 280 },
      { name: 'Rizal Avenue', distance: 420 },
    ]);

    expect(result.hasRestrictedHighway).toBe(false);
    expect(result.crossingOnly).toBe(false);
    expect(result.restrictedRoadNames).toEqual([]);
  });
});
