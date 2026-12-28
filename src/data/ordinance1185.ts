export type GasBracketId =
  | 'gas_60_70'
  | 'gas_70_80'
  | 'gas_80_90'
  | 'gas_90_100'
  | 'gas_100_110'
  | 'gas_110_120';

export interface GasBracket {
  id: GasBracketId;
  label: string;
  shortLabel: string;
  minGasPhp: number;
  maxGasPhp: number;
  minFarePhp: number;
  isRegularBase?: boolean;
}

export interface FuelConfig {
  ordinance: string;
  overchargingOrdinance: string;
  activeBracketId: GasBracketId;
  overrideActive: boolean;
  effectiveDate: string;
  doeObserved: {
    city: string;
    region: string;
    period?: string;
    gasolineMinPhp: number;
    gasolineMaxPhp: number;
    commonPricePhp?: number;
    product?: string;
    sourceUrl: string;
    pdfUrl?: string;
    fetchedAt: string;
  };
  ctfrbNotice: string;
}

/**
 * City Ordinance No. 1185 ("The New Tricycle Fare Ordinance of Puerto Princesa City of 2021")
 * Base distance: first 2 km
 * Succeeding km: +₱2.00 per additional km
 * Mandatory discount: 20% for Senior Citizens, PWDs, and Students
 * Official table range: 1 km – 20 km
 */
export const ORDINANCE_1185 = {
  title: 'City Ordinance No. 1185',
  subtitle: 'The New Tricycle Fare Ordinance of Puerto Princesa City of 2021',
  baseDistanceKm: 2,
  perSucceedingKmPhp: 2,
  discountRate: 0.2,
  officialMaxKm: 20,
} as const;

export const GAS_BRACKETS: readonly GasBracket[] = [
  {
    id: 'gas_60_70',
    label: '₱60.00 – ₱70.00 / L',
    shortLabel: '₱60–70',
    minGasPhp: 60,
    maxGasPhp: 70,
    minFarePhp: 12,
    isRegularBase: true,
  },
  {
    id: 'gas_70_80',
    label: '₱70.00 – ₱80.00 / L',
    shortLabel: '₱70–80',
    minGasPhp: 70,
    maxGasPhp: 80,
    minFarePhp: 14,
  },
  {
    id: 'gas_80_90',
    label: '₱80.00 – ₱90.00 / L',
    shortLabel: '₱80–90',
    minGasPhp: 80,
    maxGasPhp: 90,
    minFarePhp: 16,
  },
  {
    id: 'gas_90_100',
    label: '₱90.00 – ₱100.00 / L',
    shortLabel: '₱90–100',
    minGasPhp: 90,
    maxGasPhp: 100,
    minFarePhp: 18,
  },
  {
    id: 'gas_100_110',
    label: '₱100.00 – ₱110.00 / L',
    shortLabel: '₱100–110',
    minGasPhp: 100,
    maxGasPhp: 110,
    minFarePhp: 20,
  },
  {
    id: 'gas_110_120',
    label: '₱110.00 – ₱120.00 / L',
    shortLabel: '₱110–120',
    minGasPhp: 110,
    maxGasPhp: 120,
    minFarePhp: 22,
  },
] as const;

/**
 * Section 3 of City Ordinance No. 1129: Prohibition to Overcharging
 */
export const ORDINANCE_1129_OVERCHARGING = {
  title: 'Section 3 of City Ordinance No. 1129',
  heading: 'Prohibition to Overcharging',
  violations: [
    'The driver proposes to pick up and convey the passenger on the condition that the passenger will pay beyond the prescribed regular rates.',
    'The driver charges more than the legal rate while the passenger is boarding or alighting the tricycle.',
    'The driver picks up the passenger but charges a fare beyond the legal rate while in transit.',
  ],
  penalties: [
    { offense: 'First Offense', finePhp: 1000 },
    { offense: 'Second Offense', finePhp: 2000 },
    { offense: 'Third Offense', finePhp: 5000 },
  ],
} as const;

export const DEFAULT_FUEL_CONFIG: FuelConfig = {
  ordinance: 'City Ordinance No. 1185',
  overchargingOrdinance: 'Section 3 of City Ordinance No. 1129',
  activeBracketId: 'gas_70_80',
  overrideActive: true,
  effectiveDate: '2026-12-23',
  doeObserved: {
    city: 'Puerto Princesa City',
    region: 'Region IV-B (MIMAROPA)',
    period: 'December 22–28, 2026',
    gasolineMinPhp: 67.9,
    gasolineMaxPhp: 75.91,
    commonPricePhp: 71.5,
    product: 'RON 91 (RON 95 common: ₱72.50)',
    sourceUrl:
      'https://doe.gov.ph/data-and-prices/liquid-fuels/retail-pump-prices/south-luzon-pump-prices',
    pdfUrl:
      'https://d24qbtp4vooyzi.cloudfront.net/api/media/file/Region%20IV-B%20MIMAROPA%2012.28.26.pdf?prefix=dev%2Fmedia',
    fetchedAt: '2026-12-28T08:00:00Z',
  },
  ctfrbNotice:
    'Report overcharging to the City Tricycle Franchising and Regulatory Board (CTFRB) at Puerto Princesa City Hall. Note the tricycle body/MTOP number, plate number, time, and route.',
};

export function getGasBracketById(id: GasBracketId): GasBracket {
  return GAS_BRACKETS.find((b) => b.id === id) ?? GAS_BRACKETS[0];
}

export function getBracketForGasPrice(gasPricePhp: number): GasBracket {
  if (gasPricePhp < 70) return GAS_BRACKETS[0];
  if (gasPricePhp < 80) return GAS_BRACKETS[1];
  if (gasPricePhp < 90) return GAS_BRACKETS[2];
  if (gasPricePhp < 100) return GAS_BRACKETS[3];
  if (gasPricePhp < 110) return GAS_BRACKETS[4];
  return GAS_BRACKETS[5];
}
