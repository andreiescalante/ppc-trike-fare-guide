import type { GasBracketId } from '../data/ordinance1185';
import { haversineDistanceKm } from '../data/ppcBounds';
import {
  PPC_CORRIDORS,
  PPC_TODAS,
  findLandmarkById,
  type Landmark,
  type TodaZone,
  type TransitCorridor,
} from '../data/ppcTransitGraph';
import { calculateOrdinance1185Fare, type RiderCategory } from './fareCalculator';

export type CommuteLanguage = 'taglish' | 'english';

export interface CommuteLeg {
  mode: 'walk' | 'multicab' | 'jeepney' | 'trike';
  title: string;
  detail: string;
  farePhp: number;
  distanceKm?: number;
}

export interface CommutePlan {
  id: 'budget' | 'direct';
  label: string;
  badge: string;
  totalFarePhp: number;
  estimatedMinutes: number;
  legs: CommuteLeg[];
  summaryText: string;
}

export interface CommuteResult {
  origin: Landmark;
  destination: Landmark;
  plans: CommutePlan[];
}

const ROAD_FACTOR = 1.28;

function estRoadKm(a: Landmark, b: Landmark): number {
  return Math.max(0.3, Number((haversineDistanceKm(a, b) * ROAD_FACTOR).toFixed(2)));
}

function findTodaForDestination(dest: Landmark): TodaZone | undefined {
  return PPC_TODAS.find((t) => t.servesLandmarkIds.includes(dest.id));
}

function findCorridorConnecting(
  originId: string,
  targetStopId: string
): TransitCorridor | undefined {
  return PPC_CORRIDORS.find(
    (c) => c.stops.includes(originId) && c.stops.includes(targetStopId)
  );
}

/**
 * Deterministic, hallucination-free PPC commute router.
 * Produces up to 2 clear options:
 *  1. Budget Commute (Multicab/Jeepney along main corridors -> Kanto Drop-off -> TODA Trike)
 *  2. Direct Tricycle (single leg using City Ordinance No. 1185)
 */
export function planPpcCommute(params: {
  originId: string;
  destinationId: string;
  bracketId: GasBracketId;
  riderCategory: RiderCategory;
  language: CommuteLanguage;
}): CommuteResult | null {
  const origin = findLandmarkById(params.originId);
  const destination = findLandmarkById(params.destinationId);
  if (!origin || !destination || origin.id === destination.id) {
    return null;
  }

  const isTaglish = params.language === 'taglish';
  const discountMultiplier = params.riderCategory === 'discounted' ? 0.8 : 1;
  const plans: CommutePlan[] = [];

  // 1. Check for Budget Multimodal Route (Corridor -> Transfer Kanto -> TODA Trike)
  const destToda = findTodaForDestination(destination);
  const directCorridor = findCorridorConnecting(origin.id, destination.id);

  if (directCorridor) {
    // Both origin and destination sit directly on the same multicab/jeepney corridor!
    const corridorFare = Number((directCorridor.baseFarePhp * discountMultiplier).toFixed(2));
    const distKm = estRoadKm(origin, destination);
    const modeWord = directCorridor.mode === 'jeepney' ? 'jeepney' : 'multicab';

    plans.push({
      id: 'budget',
      label: isTaglish ? 'Pinakamurang Biyahe (Direct Multicab/Jeep)' : 'Budget Commute (Direct Multicab/Jeep)',
      badge: 'Recommended',
      totalFarePhp: corridorFare,
      estimatedMinutes: Math.max(8, Math.round((distKm / 20) * 60)),
      legs: [
        {
          mode: directCorridor.mode,
          title: isTaglish
            ? `Sakay ng ${modeWord} (${directCorridor.signboard})`
            : `Ride ${modeWord} (${directCorridor.signboard})`,
          detail: isTaglish
            ? `Mula ${origin.name}, dadaan sa ${directCorridor.streets.join(' / ')} hanggang ${destination.name}.`
            : `From ${origin.name}, travel along ${directCorridor.streets.join(' / ')} directly to ${destination.name}.`,
          farePhp: corridorFare,
          distanceKm: distKm,
        },
      ],
      summaryText: isTaglish
        ? `Sakay lang ng ${modeWord} ("${directCorridor.signboard}") mula ${origin.name} diretsong ${destination.name}.`
        : `Take a ${modeWord} ("${directCorridor.signboard}") from ${origin.name} straight to ${destination.name}.`,
    });
  } else if (destToda && destToda.terminalLandmarkId !== destination.id) {
    const transferHub = findLandmarkById(destToda.terminalLandmarkId);
    if (transferHub) {
      // Find a corridor from origin (or nearest corridor stop) to the transferHub
      const corridor = findCorridorConnecting(origin.id, transferHub.id);
      if (corridor) {
        const corridorFare = Number((corridor.baseFarePhp * discountMultiplier).toFixed(2));
        const corridorKm = estRoadKm(origin, transferHub);
        const trikeKm = estRoadKm(transferHub, destination);
        const trikeFareResult = calculateOrdinance1185Fare({
          distanceKm: trikeKm,
          bracketId: params.bracketId,
          riderCategory: params.riderCategory,
        });
        const totalFare = Number(
          (corridorFare + trikeFareResult.activePerPassengerPhp).toFixed(2)
        );
        const modeWord = corridor.mode === 'jeepney' ? 'jeepney' : 'multicab';

        plans.push({
          id: 'budget',
          label: isTaglish
            ? 'Multicab + TODA Trike (Iwas Special/Pakyaw)'
            : 'Multicab + TODA Trike (Avoid Special Fare)',
          badge: 'Local Route',
          totalFarePhp: totalFare,
          estimatedMinutes: Math.max(12, Math.round(((corridorKm + trikeKm) / 18) * 60) + 4),
          legs: [
            {
              mode: corridor.mode,
              title: isTaglish
                ? `1. Sakay ng ${modeWord} sa ${corridor.streets[0]}`
                : `1. Take a ${modeWord} along ${corridor.streets[0]}`,
              detail: isTaglish
                ? `Hanapin ang signboard na "${corridor.signboard}" mula ${origin.name} at bumaba sa ${transferHub.name}.`
                : `Board a "${corridor.signboard}" ${modeWord} from ${origin.name} and drop off at ${transferHub.name}.`,
              farePhp: corridorFare,
              distanceKm: corridorKm,
            },
            {
              mode: 'trike',
              title: isTaglish
                ? `2. Lipat sa ${destToda.name} Tricycle`
                : `2. Transfer to ${destToda.name} Tricycle`,
              detail: isTaglish
                ? `Sa ${transferHub.name}, sumakay ng ${destToda.name} papuntang ${destination.name} (~${trikeKm} km, ${trikeFareResult.breakdownText}).`
                : `At ${transferHub.name}, ride a ${destToda.name} tricycle to ${destination.name} (~${trikeKm} km, ${trikeFareResult.breakdownText}).`,
              farePhp: trikeFareResult.activePerPassengerPhp,
              distanceKm: trikeKm,
            },
          ],
          summaryText: isTaglish
            ? `Una, sakay ng ${modeWord} (${corridor.signboard}) mula ${origin.name}, bumaba sa ${transferHub.name}, tapos sakay ng ${destToda.name} trike papuntang ${destination.name}.`
            : `First take a ${modeWord} (${corridor.signboard}) from ${origin.name}, drop off at ${transferHub.name}, then ride a ${destToda.name} tricycle to ${destination.name}.`,
        });
      }
    }
  }

  // 2. Always provide Direct Tricycle Option (Ordinance 1185)
  const directKm = estRoadKm(origin, destination);
  const directFare = calculateOrdinance1185Fare({
    distanceKm: directKm,
    bracketId: params.bracketId,
    riderCategory: params.riderCategory,
  });

  plans.push({
    id: 'direct',
    label: isTaglish ? 'Diretsong Tricycle (Point-to-Point)' : 'Direct Tricycle (Point-to-Point)',
    badge: plans.length === 0 ? 'Best Option' : 'Fastest',
    totalFarePhp: directFare.activePerPassengerPhp,
    estimatedMinutes: Math.max(5, Math.round((directKm / 19) * 60)),
    legs: [
      {
        mode: 'trike',
        title: isTaglish
          ? `Diretsong Trike papuntang ${destination.name}`
          : `Direct Tricycle to ${destination.name}`,
        detail: isTaglish
          ? `Tinatayang ${directKm} km (${directFare.billableKm} km billable) · ${directFare.breakdownText}. Kung special/pakyaw: ₱${directFare.specialEstimateMinPhp}–₱${directFare.specialEstimateMaxPhp}.`
          : `Est. ${directKm} km (${directFare.billableKm} km billable) · ${directFare.breakdownText}. If chartered/special: ₱${directFare.specialEstimateMinPhp}–₱${directFare.specialEstimateMaxPhp}.`,
        farePhp: directFare.activePerPassengerPhp,
        distanceKm: directKm,
      },
    ],
    summaryText: isTaglish
      ? `Diretsong sakay ng tricycle mula ${origin.name} hanggang ${destination.name} (~${directKm} km, ₱${directFare.activePerPassengerPhp.toFixed(2)} regular shared).`
      : `Take a direct tricycle from ${origin.name} to ${destination.name} (~${directKm} km, ₱${directFare.activePerPassengerPhp.toFixed(2)} shared fare).`,
  });

  return {
    origin,
    destination,
    plans,
  };
}
