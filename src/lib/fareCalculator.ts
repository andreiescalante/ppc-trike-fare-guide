import {
  ORDINANCE_1185,
  getGasBracketById,
  type GasBracket,
  type GasBracketId,
} from '../data/ordinance1185';

export type RiderCategory = 'regular' | 'discounted';
export type TripType = 'shared' | 'special';

export interface FareCalculationInput {
  distanceKm: number;
  bracketId: GasBracketId;
  riderCategory?: RiderCategory;
  tripType?: TripType;
  passengers?: number;
}

export interface FareCalculationResult {
  rawDistanceKm: number;
  rawDistanceMeters: number;
  billableKm: number;
  bracket: GasBracket;
  extraKm: number;
  regularPerPassengerPhp: number;
  discountedPerPassengerPhp: number;
  activePerPassengerPhp: number;
  totalSharedPhp: number;
  specialEstimateMinPhp: number;
  specialEstimateMaxPhp: number;
  isWithinOfficialTable: boolean;
  breakdownText: string;
  cashHint: string | null;
}

/**
 * Calculates tricycle fare under Puerto Princesa City Ordinance No. 1185.
 * - Billable distance rounds to nearest whole km (minimum 1 km), matching betterpuertoprincesa.org.
 * - First 2 km = bracket minimum fare; +₱2.00 per succeeding km.
 * - 20% mandatory discount for Senior Citizens, PWDs, and Students.
 */
export function calculateOrdinance1185Fare(
  input: FareCalculationInput
): FareCalculationResult {
  const rawDistanceKm = Math.max(0.1, input.distanceKm);
  const rawDistanceMeters = Math.round(rawDistanceKm * 1000);
  const billableKm = Math.max(1, Math.round(rawDistanceKm));
  const bracket = getGasBracketById(input.bracketId);
  const riderCategory = input.riderCategory ?? 'regular';
  const passengers = Math.max(1, Math.min(6, Math.round(input.passengers ?? 1)));

  const extraKm = Math.max(0, billableKm - ORDINANCE_1185.baseDistanceKm);
  const regularPerPassengerPhp =
    bracket.minFarePhp + extraKm * ORDINANCE_1185.perSucceedingKmPhp;
  const discountedPerPassengerPhp = Number(
    (regularPerPassengerPhp * (1 - ORDINANCE_1185.discountRate)).toFixed(2)
  );

  const activePerPassengerPhp =
    riderCategory === 'discounted'
      ? discountedPerPassengerPhp
      : regularPerPassengerPhp;

  const totalSharedPhp = Number((activePerPassengerPhp * passengers).toFixed(2));

  // Unofficial Special / Chartered ("Pakyaw") heuristic: 3x–4x single regular fare, floor ₱50
  const specialEstimateMinPhp = Math.max(50, Math.round(regularPerPassengerPhp * 3));
  const specialEstimateMaxPhp = Math.max(60, Math.round(regularPerPassengerPhp * 4));

  const isWithinOfficialTable = billableKm <= ORDINANCE_1185.officialMaxKm;

  const basePart = `₱${bracket.minFarePhp.toFixed(2)} for first ${ORDINANCE_1185.baseDistanceKm} km`;
  const extraPart =
    extraKm > 0
      ? ` + ₱${(extraKm * ORDINANCE_1185.perSucceedingKmPhp).toFixed(2)} for ${extraKm} more km`
      : '';
  const discountPart = riderCategory === 'discounted' ? ', less 20% discount' : '';
  const breakdownText = `${basePart}${extraPart}${discountPart}`;

  const hasCentavos = Math.abs(activePerPassengerPhp - Math.round(activePerPassengerPhp)) > 0.001;
  const perPaxSuffix = passengers > 1 ? ' / person' : '';
  const cashHint = hasCentavos
    ? `Exact legal fare: ₱${activePerPassengerPhp.toFixed(2)}${perPaxSuffix} (typical cash: ₱${Math.floor(activePerPassengerPhp)}–₱${Math.ceil(activePerPassengerPhp)}${perPaxSuffix})`
    : null;

  return {
    rawDistanceKm,
    rawDistanceMeters,
    billableKm,
    bracket,
    extraKm,
    regularPerPassengerPhp,
    discountedPerPassengerPhp,
    activePerPassengerPhp,
    totalSharedPhp,
    specialEstimateMinPhp,
    specialEstimateMaxPhp,
    isWithinOfficialTable,
    breakdownText,
    cashHint,
  };
}

export function formatPhp(amount: number): string {
  return `₱${amount.toFixed(2)}`;
}
