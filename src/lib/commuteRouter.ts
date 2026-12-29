import type { GasBracketId } from '../data/ordinance1185';
import { haversineDistanceKm } from '../data/ppcBounds';
import {
  PPC_CORRIDORS,
  PPC_TODAS,
  findLandmarkById,
  getLandmarkMainRoadAccess,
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
  /** Exact windshield route signboard to watch for on multicabs/jeepneys */
  signboardToLookFor?: string;
  /** Warning to avoid boarding wrong-route cabs */
  signboardWarning?: string;
  /** Advice for getting from Pick-up to the main multicab/jeepney road */
  pickupAccessTip?: string;
  /** Advice for getting from the main multicab/jeepney road to Drop-off */
  dropoffAccessTip?: string;
  /** Red-alert disclaimer when Direct Tricycle hits a restricted National Highway */
  highwayDisclaimer?: string;
  /** Opens map directly in inner-road trike detour preview when true */
  preferDetourOnMap?: boolean;
}

export interface CommuteResult {
  origin: Landmark;
  destination: Landmark;
  plans: CommutePlan[];
}

const ROAD_FACTOR = 1.28;

const HIGHWAY_BARANGAYS = new Set([
  'San Pedro',
  'San Manuel',
  'San Jose',
  'Tiniguiban',
  'Santa Monica',
  'Sicsican',
  'Tagburos',
]);

function estRoadKm(a: Landmark, b: Landmark): number {
  return Math.max(0.3, Number((haversineDistanceKm(a, b) * ROAD_FACTOR).toFixed(2)));
}

function findTodaForLandmark(lm: Landmark): TodaZone | undefined {
  return PPC_TODAS.find((t) => t.servesLandmarkIds.includes(lm.id));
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
    return 'Libis Shell Gas Station (Main Road Corner)';
  }
  return lm.name;
}

function routeTouchesNationalHighway(origin: Landmark, destination: Landmark): boolean {
  const involvesHighwayArea =
    HIGHWAY_BARANGAYS.has(origin.barangay) || HIGHWAY_BARANGAYS.has(destination.barangay);
  if (!involvesHighwayArea) return false;
  return haversineDistanceKm(origin, destination) >= 0.9;
}

function buildSignboardGuide(
  corridor: TransitCorridor,
  originId: string,
  destId: string,
  isTaglish: boolean
): { signboard: string; warning: string } {
  const fromIdx = corridor.stops.indexOf(originId);
  const toIdx = corridor.stops.indexOf(destId);
  const goingTowardCityProper = fromIdx > toIdx && fromIdx !== -1 && toIdx !== -1;

  const signboard = goingTowardCityProper
    ? corridor.id === 'multicab-sta-monica'
      ? 'San Jose / Tiniguiban / Bayan'
      : 'Bayan / Rizal / Malvar / SM'
    : corridor.signboard;

  const warning = isTaglish
    ? `Tiyaking "${signboard}" ang nakalagay sa signboard sa windshield — huwag sumakay sa ibang ruta para hindi maligaw.`
    : `Check the front windshield signboard for "${signboard}" — other multicabs serve different corridors and may head the wrong way.`;

  return { signboard, warning };
}

function buildMainRoadAccessTip(
  lm: Landmark,
  role: 'pickup' | 'dropoff',
  isTaglish: boolean
): string {
  const access = getLandmarkMainRoadAccess(lm);
  const lmName = displayLandmarkName(lm, isTaglish);

  if (access.type === 'walk_to_main_road') {
    const mins = access.walkMinutes ?? 4;
    if (role === 'pickup') {
      return isTaglish
        ? `Pick-up: Maglakad muna (~${mins} min) palabas sa ${access.mainRoadName} para makapara ng multicab/jeepney.`
        : `Pick-up: Walk ~${mins} min out to ${access.mainRoadName} to hail a passing multicab/jeepney.`;
    }
    return isTaglish
      ? `Drop-off: Bumaba sa ${access.mainRoadName} at maglakad ng ~${mins} min papuntang ${lmName}.`
      : `Drop-off: Get off along ${access.mainRoadName} and walk ~${mins} min to ${lmName}.`;
  }

  if (access.type === 'trike_to_main_road') {
    if (role === 'pickup') {
      return isTaglish
        ? `Pick-up: Medyo malayo sa highway — sumakay muna ng lokal na TODA tricycle papuntang ${access.mainRoadName} (kanto) bago mag-multicab/jeepney.`
        : `Pick-up: A bit far from the main road — take a local tricycle first to ${access.mainRoadName} (main road corner), then board the multicab/jeepney.`;
    }
    return isTaglish
      ? `Drop-off: Bumaba sa ${access.mainRoadName} (kanto) at lumipat sa lokal na TODA tricycle papuntang ${lmName}.`
      : `Drop-off: Get off at ${access.mainRoadName} (main road corner) and transfer to a local tricycle to ${lmName}.`;
  }

  if (role === 'pickup') {
    return isTaglish
      ? `Pick-up: Nasa main road na (${access.mainRoadName}) — pumara direkta ng multicab/jeepney.`
      : `Pick-up: Right on ${access.mainRoadName} — hail a multicab/jeepney directly from the roadside.`;
  }
  return isTaglish
    ? `Drop-off: Direkta ang babaan sa tapat ng ${lmName} along ${access.mainRoadName}.`
    : `Drop-off: Direct drop-off right along ${access.mainRoadName} in front of ${lmName}.`;
}

/**
 * Deterministic, hallucination-free PPC commute router.
 * Produces up to 2 clear options:
 *  1. Budget Commute (Multicab/Jeepney along main corridors + walk or TODA trike to/from main road + signboard guidance)
 *  2. Direct Tricycle (Point-to-Point with National Highway detour disclaimer when applicable)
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

  const originAccess = getLandmarkMainRoadAccess(origin);
  const destAccess = getLandmarkMainRoadAccess(destination);
  const originToda = findTodaForLandmark(origin);
  const destToda = findTodaForLandmark(destination);
  const directCorridor = findCorridorConnecting(origin.id, destination.id);
  const directKm = estRoadKm(origin, destination);
  const hitsHighway = routeTouchesNationalHighway(origin, destination);

  // Only recommend a direct Multicab/Jeepney when the trip traverses a restricted National Highway
  // or is a longer corridor trip (>= 2.2 km). For short City Proper hops along trike-allowed roads
  // like Malvar St or Rizal Ave, a direct tricycle is the natural, legal option — no multicab needed.
  const shouldSuggestDirectMulticab = hitsHighway || directKm >= 2.2;

  // 1A. Both origin & destination sit directly on (or a short walk from) the same multicab/jeepney corridor
  if (directCorridor && shouldSuggestDirectMulticab) {
    const corridorFare = Number((directCorridor.baseFarePhp * discountMultiplier).toFixed(2));
    const distKm = estRoadKm(origin, destination);
    const modeWord = directCorridor.mode === 'jeepney' ? 'jeepney' : 'multicab';
    const { signboard, warning } = buildSignboardGuide(
      directCorridor,
      origin.id,
      destination.id,
      isTaglish
    );

    const legs: CommuteLeg[] = [];
    if (originAccess.type === 'walk_to_main_road') {
      legs.push({
        mode: 'walk',
        title: isTaglish
          ? `Lakad palabas sa ${originAccess.mainRoadName.split(' (')[0]}`
          : `Walk out to ${originAccess.mainRoadName.split(' (')[0]}`,
        detail: buildMainRoadAccessTip(origin, 'pickup', isTaglish),
        farePhp: 0,
      });
    }

    legs.push({
      mode: directCorridor.mode,
      title: isTaglish
        ? `Sakay ng ${modeWord} ("${signboard}")`
        : `Ride ${modeWord} ("${signboard}")`,
      detail: isTaglish
        ? `Dadaan sa ${directCorridor.streets.join(' / ')} hanggang ${destName}.`
        : `Travel along ${directCorridor.streets.join(' / ')} toward ${destName}.`,
      farePhp: corridorFare,
      distanceKm: distKm,
    });

    if (destAccess.type === 'walk_to_main_road') {
      legs.push({
        mode: 'walk',
        title: isTaglish
          ? `Lakad papuntang ${destName.split(' (')[0]}`
          : `Walk to ${destName.split(' (')[0]}`,
        detail: buildMainRoadAccessTip(destination, 'dropoff', isTaglish),
        farePhp: 0,
      });
    }

    const walkMins =
      (originAccess.walkMinutes ?? 0) + (destAccess.walkMinutes ?? 0);

    plans.push({
      id: 'budget',
      label: isTaglish
        ? 'Pinakamurang Biyahe (Direct Multicab/Jeep)'
        : 'Budget Commute (Direct Multicab/Jeepney)',
      badge: 'Recommended',
      totalFarePhp: corridorFare,
      estimatedMinutes: Math.max(8, Math.round((distKm / 20) * 60) + walkMins),
      legs,
      summaryText:
        originAccess.type === 'walk_to_main_road'
          ? isTaglish
            ? `Maglakad palabas sa ${originAccess.mainRoadName}, tapos sakay ng ${modeWord} ("${signboard}") papuntang ${destName}.`
            : `Walk out to ${originAccess.mainRoadName}, then take a ${modeWord} ("${signboard}") to ${destName}.`
          : isTaglish
            ? `Sakay ng ${modeWord} ("${signboard}") mula ${originAccess.mainRoadName} diretsong ${destName}.`
            : `Take a ${modeWord} ("${signboard}") along ${originAccess.mainRoadName} straight to ${destName}.`,
      signboardToLookFor: signboard,
      signboardWarning: warning,
      pickupAccessTip: buildMainRoadAccessTip(origin, 'pickup', isTaglish),
      dropoffAccessTip: buildMainRoadAccessTip(destination, 'dropoff', isTaglish),
    });
  } else if (!directCorridor) {
    // 1B. Multimodal Commute: Origin -> (optional TODA trike to main road) -> Multicab/Jeepney -> (optional TODA trike to Destination)
    const originHubId =
      originAccess.type === 'trike_to_main_road' && originAccess.kantoLandmarkId
        ? originAccess.kantoLandmarkId
        : origin.id;
    const destHubId =
      destAccess.type === 'trike_to_main_road' && destAccess.kantoLandmarkId
        ? destAccess.kantoLandmarkId
        : destToda && destToda.terminalLandmarkId !== destination.id
          ? destToda.terminalLandmarkId
          : destination.id;

    const corridor = findCorridorConnecting(originHubId, destHubId);
    const originHub = findLandmarkById(originHubId);
    const destHub = findLandmarkById(destHubId);

    if (corridor && originHub && destHub && originHub.id !== destHub.id) {
      const legs: CommuteLeg[] = [];
      let totalFare = 0;
      let totalMins = 4;

      // Leg 0: Origin -> Main Road Kanto via local TODA trike (if far from main road)
      if (originHub.id !== origin.id) {
        const trikeKm = estRoadKm(origin, originHub);
        const trikeFare = calculateOrdinance1185Fare({
          distanceKm: trikeKm,
          bracketId: params.bracketId,
          riderCategory: params.riderCategory,
        });
        const todaLabel = originToda?.name ?? 'Local TODA';
        const hubName = displayLandmarkName(originHub, isTaglish);
        legs.push({
          mode: 'trike',
          title: isTaglish
            ? `1. Mag-trike (${todaLabel}) palabas sa ${hubName.split(' (')[0]}`
            : `1. Take local trike (${todaLabel}) to ${hubName.split(' (')[0]}`,
          detail: isTaglish
            ? `Mula ${originName}, sumakay ng ${todaLabel} palabas sa kanto (${hubName}, ~${trikeKm} km, ${trikeFare.breakdownText}).`
            : `From ${originName}, take a ${todaLabel} tricycle out to the main road corner (${hubName}, ~${trikeKm} km, ${trikeFare.breakdownText}).`,
          farePhp: trikeFare.activePerPassengerPhp,
          distanceKm: trikeKm,
        });
        totalFare += trikeFare.activePerPassengerPhp;
        totalMins += Math.max(4, Math.round((trikeKm / 18) * 60));
      }

      // Main Corridor Leg: Multicab / Jeepney
      const corridorFare = Number((corridor.baseFarePhp * discountMultiplier).toFixed(2));
      const corridorKm = estRoadKm(originHub, destHub);
      const modeWord = corridor.mode === 'jeepney' ? 'jeepney' : 'multicab';
      const { signboard, warning } = buildSignboardGuide(
        corridor,
        originHub.id,
        destHub.id,
        isTaglish
      );
      const stepNum = legs.length + 1;
      const fromHubName = displayLandmarkName(originHub, isTaglish);
      const toHubName = displayLandmarkName(destHub, isTaglish);

      legs.push({
        mode: corridor.mode,
        title: isTaglish
          ? `${stepNum}. Sakay ng ${modeWord} ("${signboard}")`
          : `${stepNum}. Take ${modeWord} ("${signboard}")`,
        detail: isTaglish
          ? `Mula ${fromHubName}, hanapin ang signboard na "${signboard}" sa ${corridor.streets[0]} at bumaba sa ${toHubName}.`
          : `From ${fromHubName}, board a "${signboard}" ${modeWord} along ${corridor.streets[0]} and get off at ${toHubName}.`,
        farePhp: corridorFare,
        distanceKm: corridorKm,
      });
      totalFare += corridorFare;
      totalMins += Math.max(8, Math.round((corridorKm / 19) * 60));

      // Final Leg: Main Road Kanto -> Destination via local TODA trike (if destination is inside a side road)
      if (destHub.id !== destination.id) {
        const trikeKm = estRoadKm(destHub, destination);
        const trikeFare = calculateOrdinance1185Fare({
          distanceKm: trikeKm,
          bracketId: params.bracketId,
          riderCategory: params.riderCategory,
        });
        const todaLabel = destToda?.name ?? 'Local TODA';
        const finalStep = legs.length + 1;

        legs.push({
          mode: 'trike',
          title: isTaglish
            ? `${finalStep}. Lipat sa ${todaLabel} Tricycle`
            : `${finalStep}. Transfer to ${todaLabel} Tricycle`,
          detail: isTaglish
            ? `Sa ${toHubName}, sumakay ng ${todaLabel} papuntang ${destName} (~${trikeKm} km, ${trikeFare.breakdownText}).`
            : `At ${toHubName}, board a local tricycle (${todaLabel}) to ${destName} (~${trikeKm} km, ${trikeFare.breakdownText}).`,
          farePhp: trikeFare.activePerPassengerPhp,
          distanceKm: trikeKm,
        });
        totalFare += trikeFare.activePerPassengerPhp;
        totalMins += Math.max(4, Math.round((trikeKm / 18) * 60));
      }

      plans.push({
        id: 'budget',
        label: isTaglish
          ? 'Multicab + TODA Trike (Iwas Special/Pakyaw)'
          : 'Multicab + Local Tricycle (Avoid Charter Fare)',
        badge: 'Local Route',
        totalFarePhp: Number(totalFare.toFixed(2)),
        estimatedMinutes: totalMins,
        legs,
        summaryText:
          originHub.id !== origin.id && destHub.id === destination.id
            ? isTaglish
              ? `Mag-trike muna palabas sa ${fromHubName}, tapos sakay ng ${modeWord} ("${signboard}") papuntang ${destName}.`
              : `Take a local tricycle out to ${fromHubName}, then board a ${modeWord} ("${signboard}") to ${destName}.`
            : isTaglish
              ? `Una, sakay ng ${modeWord} ("${signboard}") mula ${fromHubName}, bumaba sa ${toHubName}, tapos mag-trike papuntang ${destName}.`
              : `First take a ${modeWord} ("${signboard}") from ${fromHubName}, get off at ${toHubName}, then ride a local tricycle to ${destName}.`,
        signboardToLookFor: signboard,
        signboardWarning: warning,
        pickupAccessTip: buildMainRoadAccessTip(origin, 'pickup', isTaglish),
        dropoffAccessTip: buildMainRoadAccessTip(destination, 'dropoff', isTaglish),
      });
    }
  }

  // 2. Always provide Direct Tricycle Option (Ordinance 1185) + Highway Reroute Disclaimer if applicable
  const directFare = calculateOrdinance1185Fare({
    distanceKm: directKm,
    bracketId: params.bracketId,
    riderCategory: params.riderCategory,
  });

  plans.push({
    id: 'direct',
    label: isTaglish ? 'Diretsong Tricycle (Point-to-Point)' : 'Direct Tricycle (Point-to-Point)',
    badge: hitsHighway
      ? isTaglish
        ? 'Inner-Road Detour'
        : 'Side-Road Detour'
      : plans.length === 0
        ? 'Recommended'
        : 'Fastest',
    totalFarePhp: directFare.activePerPassengerPhp,
    estimatedMinutes: Math.max(5, Math.round((directKm / (hitsHighway ? 16 : 19)) * 60)),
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
    summaryText: hitsHighway
      ? isTaglish
        ? `Dahil bawal ang tricycle sa National Highway, dadaan ito sa mga loobang/secondary road papuntang ${destName}.`
        : `Because tricycles cannot cruise the National Highway, drivers must reroute via inner secondary roads to ${destName}.`
      : plans.length === 0
        ? isTaglish
          ? `Pwedeng-pwede ang tricycle direkta sa rutang ito (${directKm} km, ₱${directFare.activePerPassengerPhp.toFixed(2)} shared) — hindi na kailangan ng multicab o jeep.`
          : `Tricycles can legally drive directly along this city-proper route (~${directKm} km, ₱${directFare.activePerPassengerPhp.toFixed(2)} shared) — no multicab or jeepney transfer needed.`
        : isTaglish
          ? `Diretsong sakay ng tricycle mula ${originName} hanggang ${destName} (~${directKm} km, ₱${directFare.activePerPassengerPhp.toFixed(2)} regular shared).`
          : `Take a direct tricycle from ${originName} to ${destName} (~${directKm} km, ₱${directFare.activePerPassengerPhp.toFixed(2)} shared ride).`,
    highwayDisclaimer: hitsHighway
      ? isTaglish
        ? 'Paalala: Hindi makakadaan nang diretso ang tricycle sa National Highway (DILG MC 2020-036). Maaaring ibang loobang kalsada ang daanan ng driver at maaaring mas mataas sa regular na pasahe ang singilin.'
        : 'Disclaimer: Tricycles cannot cruise along the National Highway (DILG MC 2020-036). Drivers may or may not take the suggested inner side road, and the fare may be higher than the normal shared rate.'
      : undefined,
    preferDetourOnMap: hitsHighway,
  });

  return {
    origin,
    destination,
    plans,
  };
}
