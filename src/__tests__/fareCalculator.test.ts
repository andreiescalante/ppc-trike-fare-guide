import { describe, expect, it } from 'vitest';
import { GAS_BRACKETS } from '../data/ordinance1185';
import { calculateOrdinance1185Fare } from '../lib/fareCalculator';

describe('City Ordinance No. 1185 Fare Calculator', () => {
  it('matches official table minimum fares for 1 km and 2 km across all 6 fuel brackets', () => {
    const expectedMins = [12, 14, 16, 18, 20, 22];

    GAS_BRACKETS.forEach((bracket, idx) => {
      const f1 = calculateOrdinance1185Fare({ distanceKm: 1, bracketId: bracket.id });
      const f2 = calculateOrdinance1185Fare({ distanceKm: 2, bracketId: bracket.id });
      expect(f1.regularPerPassengerPhp).toBe(expectedMins[idx]);
      expect(f2.regularPerPassengerPhp).toBe(expectedMins[idx]);
    });
  });

  it('matches official 20 km fares across all 6 fuel brackets', () => {
    const expected20Km = [48, 50, 52, 54, 56, 58];

    GAS_BRACKETS.forEach((bracket, idx) => {
      const res = calculateOrdinance1185Fare({ distanceKm: 20, bracketId: bracket.id });
      expect(res.regularPerPassengerPhp).toBe(expected20Km[idx]);
      expect(res.isWithinOfficialTable).toBe(true);
    });
  });

  it('rounds fractional distances to the nearest whole km (minimum 1 km)', () => {
    const fLow = calculateOrdinance1185Fare({ distanceKm: 0.4, bracketId: 'gas_60_70' });
    expect(fLow.billableKm).toBe(1);
    expect(fLow.regularPerPassengerPhp).toBe(12);

    const f23 = calculateOrdinance1185Fare({ distanceKm: 2.3, bracketId: 'gas_60_70' });
    expect(f23.billableKm).toBe(2);
    expect(f23.regularPerPassengerPhp).toBe(12);

    const f25 = calculateOrdinance1185Fare({ distanceKm: 2.5, bracketId: 'gas_60_70' });
    expect(f25.billableKm).toBe(3);
    expect(f25.regularPerPassengerPhp).toBe(14);
  });

  it('applies mandatory 20% discount for Senior Citizens, PWDs, and Students', () => {
    const res = calculateOrdinance1185Fare({
      distanceKm: 3,
      bracketId: 'gas_60_70',
      riderCategory: 'discounted',
    });
    expect(res.regularPerPassengerPhp).toBe(14);
    expect(res.discountedPerPassengerPhp).toBe(11.2);
    expect(res.activePerPassengerPhp).toBe(11.2);
    expect(res.cashHint).toContain('₱11.20');
  });

  it('flags distances beyond 20 km as outside the official table', () => {
    const res = calculateOrdinance1185Fare({ distanceKm: 22, bracketId: 'gas_60_70' });
    expect(res.isWithinOfficialTable).toBe(false);
    expect(res.regularPerPassengerPhp).toBe(52);
  });
});
