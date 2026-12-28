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

function displayLandmarkName(lm: Landmark, isTaglish: boolean): string {
  if (!isTaglish && lm.id === 'kanto-libis') {
    return 'Libis Gas Station (Main Road Corner)';
  }
  return lm.name;
}

/**
 * Deterministic, hallucination-free PPC commute router.
 * Produces up to 2 clear options:
 *  1. Budget Commute (Multicab/Jeepney along main corridors -> Main Road Transfer Corner -> Local Tricycle)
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
  const originName = displayLandmarkName(origin, isTaglish);
  const destName = displayLandmarkName(destination, isTaglish);
  const discountMultiplier = params.riderCategory === 'discounted' ? 0.8 : 1;
  const plans: CommutePlan[] = [];

  // 1. Check for Budget Multimodal Route (Corridor -> Transfer Corner -> Local Tricycle)
  const destToda = findTodaForDestination(destination);
  const directCorridor = findCorridorConnecting(origin.id, destination.id);

  if (directCorridor) {
    // Both origin and destination sit directly on the same multicab/jeepney corridor!
    const corridorFare = Number((directCorridor.baseFarePhp * discountMultiplier).toFixed(2));
    const distKm = estRoadKm(origin, destination);
    const modeWord = directCorridor.mode === 'jeepney' ? 'jeepney' : 'multicab';

    plans.push({
      id: 'budget',
      label: isTaglish ? 'Pinakamurang Biyahe (Direct Multicab/Jeep)' : 'Budget Commute (Direct Multicab/Jeepney)',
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
            ? `Mula ${originName}, dadaan sa ${directCorridor.streets.join(' / ')} hanggang ${destName}.`
            : `From ${originName}, travel along ${directCorridor.streets.join(' / ')} directly to ${destName}.`,
          farePhp: corridorFare,
          distanceKm: distKm,
        },
      ],
      summaryText: isTaglish
        ? `Sakay lang ng ${modeWord} ("${directCorridor.signboard}") mula ${originName} diretsong ${destName}.`
        : `Take a ${modeWord} ("${directCorridor.signboard}") from ${originName} straight to ${destName}.`,
    });
  } else if (destToda && destToda.terminalLandmarkId !== destination.id) {
    const transferHub = findLandmarkById(destToda.terminalLandmarkId);
    if (transferHub) {
      const hubName = displayLandmarkName(transferHub, isTaglish);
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
            : 'Multicab + Local Tricycle (Avoid Charter Fare)',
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
                ? `Hanapin ang signboard na "${corridor.signboard}" mula ${originName} at bumaba sa ${hubName}.`
                : `Board a "${corridor.signboard}" ${modeWord} from ${originName} and get off at ${hubName}.`,
              farePhp: corridorFare,
              distanceKm: corridorKm,
            },
            {
              mode: 'trike',
              title: isTaglish
                ? `2. Lipat sa ${destToda.name} Tricycle`
                : `2. Transfer to ${destToda.name} Tricycle`,
              detail: isTaglish
                ? `Sa ${hubName}, sumakay ng ${destToda.name} papuntang ${destName} (~${trikeKm} km, ${trikeFareResult.breakdownText}).`
                : `At ${hubName}, board a local tricycle (${destToda.name}) to ${destName} (~${trikeKm} km, ${trikeFareResult.breakdownText}).`,
              farePhp: trikeFareResult.activePerPassengerPhp,
              distanceKm: trikeKm,
            },
          ],
          summaryText: isTaglish
            ? `Una, sakay ng ${modeWord} (${corridor.signboard}) mula ${originName}, bumaba sa ${hubName}, tapos sakay ng ${destToda.name} trike papuntang ${destName}.`
            : `First take a ${modeWord} (${corridor.signboard}) from ${originName}, get off at ${hubName}, then ride a local tricycle (${destToda.name}) to ${destName}.`,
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
          ? `Diretsong Trike papuntang ${destName}`
          : `Direct Tricycle to ${destName}`,
        detail: isTaglish
          ? `Tinatayang ${directKm} km (${directFare.billableKm} km billable) · ${directFare.breakdownText}. Kung special/pakyaw: ₱${directFare.specialEstimateMinPhp}–₱${directFare.specialEstimateMaxPhp}.`
          : `Est. ${directKm} km (${directFare.billableKm} km billable) · ${directFare.breakdownText}. If private/chartered: ₱${directFare.specialEstimateMinPhp}–₱${directFare.specialEstimateMaxPhp}.`,
        farePhp: directFare.activePerPassengerPhp,
        distanceKm: directKm,
      },
    ],
    summaryText: isTaglish
      ? `Diretsong sakay ng tricycle mula ${originName} hanggang ${destName} (~${directKm} km, ₱${directFare.activePerPassengerPhp.toFixed(2)} regular shared).`
      : `Take a direct tricycle from ${originName} to ${destName} (~${directKm} km, ₱${directFare.activePerPassengerPhp.toFixed(2)} shared ride).`,
  });

  return {
    origin,
    destination,
    plans,
  };
}
