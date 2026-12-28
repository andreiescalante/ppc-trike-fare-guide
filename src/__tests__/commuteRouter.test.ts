import { describe, expect, it } from 'vitest';
import { planPpcCommute } from '../lib/commuteRouter';

describe('PPC Rule-Based Commute Assistant', () => {
  it('routes Rizal Ave to Libis Interior via multicab -> Kanto ng Libis -> Libis TODA trike', () => {
    const result = planPpcCommute({
      originId: 'rizal-ave-mendoza',
      destinationId: 'libis-interior',
      bracketId: 'gas_60_70',
      riderCategory: 'regular',
      language: 'taglish',
    });

    expect(result).not.toBeNull();
    const budget = result?.plans.find((p) => p.id === 'budget');
    expect(budget).toBeDefined();
    expect(budget?.legs).toHaveLength(2);
    expect(budget?.legs[0].mode).toBe('multicab');
    expect(budget?.legs[0].detail).toContain('Kanto ng Libis');
    expect(budget?.legs[1].mode).toBe('trike');
    expect(budget?.legs[1].title).toContain('Libis TODA');
  });

  it('routes SM Malvar to Robinsons Palawan via direct multicab plus direct trike option', () => {
    const result = planPpcCommute({
      originId: 'malvar-sm',
      destinationId: 'robinsons-palawan',
      bracketId: 'gas_60_70',
      riderCategory: 'regular',
      language: 'english',
    });

    expect(result).not.toBeNull();
    expect(result?.plans.length).toBe(2);
    expect(result?.plans[0].legs[0].mode).toBe('multicab');
    expect(result?.plans[1].legs[0].mode).toBe('trike');
  });
});
