export interface OsrmStepLike {
  name?: string;
  ref?: string;
  distance: number;
  geometry?: {
    coordinates?: [number, number][]; // [lng, lat]
  };
}

export interface HighwayAdvisory {
  /** True when the route cruises > 250m along a restricted PPC National Highway */
  hasRestrictedHighway: boolean;
  /** True when the route only crosses or touches a highway briefly (<= 250m) */
  crossingOnly: boolean;
  /** Deduplicated names of restricted National Highway segments on this route */
  restrictedRoadNames: string[];
  /** Total distance (km) along restricted National Highway segments */
  restrictedDistanceKm: number;
  /** Exact [lat, lng] polyline segments of restricted highway stretches for map styling */
  restrictedSegments: [number, number][][];
}

/**
 * Under DILG MC 2020-036 and Puerto Princesa City Ordinance No. 1043 (Tricycle Route Plan),
 * tricycles are barred from continuously cruising along National Highways (Route 490 / 491:
 * Puerto Princesa North Road & urban Puerto Princesa South Road), while short crossings or
 * brief transitions (<= 250m) into side streets are permitted at designated intersections.
 */
export const RESTRICTED_HIGHWAY_THRESHOLD_M = 250;

const RESTRICTED_ROAD_NAME_PATTERNS = [
  /puerto princesa north road/i,
  /puerto princesa south road/i,
  /palawan north road/i,
  /palawan south road/i,
  /north national highway/i,
  /south national highway/i,
  /\bnational highway\b/i,
];

const RESTRICTED_HIGHWAY_REFS = new Set(['490', '491', 'N490', 'N491']);

export function isRestrictedPpcHighwayStep(step: Pick<OsrmStepLike, 'name' | 'ref'>): boolean {
  const name = (step.name ?? '').trim();
  const ref = (step.ref ?? '').trim().toUpperCase();

  if (ref) {
    const tokens = ref.split(/[;,\s/]+/);
    if (tokens.some((t) => RESTRICTED_HIGHWAY_REFS.has(t))) {
      return true;
    }
  }

  if (name) {
    return RESTRICTED_ROAD_NAME_PATTERNS.some((re) => re.test(name));
  }

  return false;
}

export function createEmptyHighwayAdvisory(): HighwayAdvisory {
  return {
    hasRestrictedHighway: false,
    crossingOnly: false,
    restrictedRoadNames: [],
    restrictedDistanceKm: 0,
    restrictedSegments: [],
  };
}

export function analyzePpcRouteHighwayRestrictions(steps: OsrmStepLike[]): HighwayAdvisory {
  let restrictedMeters = 0;
  const namesSet = new Set<string>();
  const segments: [number, number][][] = [];

  for (const step of steps) {
    if (!isRestrictedPpcHighwayStep(step)) continue;
    if (step.distance <= 0) continue;

    restrictedMeters += step.distance;
    const cleanName = step.name?.trim() || 'National Highway';
    namesSet.add(cleanName);

    const coords = step.geometry?.coordinates;
    if (coords && coords.length >= 2) {
      segments.push(coords.map(([lng, lat]) => [lat, lng]));
    }
  }

  const restrictedDistanceKm = Number((restrictedMeters / 1000).toFixed(2));
  const hasRestrictedHighway = restrictedMeters > RESTRICTED_HIGHWAY_THRESHOLD_M;
  const crossingOnly = restrictedMeters > 0 && !hasRestrictedHighway;

  return {
    hasRestrictedHighway,
    crossingOnly,
    restrictedRoadNames: Array.from(namesSet),
    restrictedDistanceKm,
    restrictedSegments: hasRestrictedHighway ? segments : [],
  };
}
