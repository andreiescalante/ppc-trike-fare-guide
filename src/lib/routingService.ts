import {
  haversineDistanceKm,
  isWithinPpcBounds,
  type LatLngPoint,
} from '../data/ppcBounds';
import {
  analyzePpcRouteHighwayRestrictions,
  createEmptyHighwayAdvisory,
  isRestrictedPpcHighwayStep,
  type HighwayAdvisory,
  type OsrmStepLike,
} from './highwayRules';

export interface TrikeDetourRoute {
  distanceKm: number;
  durationMin: number;
  coordinates: [number, number][];
  viaRoads: string[];
  highwayAdvisory: HighwayAdvisory;
}

export interface RouteResult {
  distanceKm: number;
  durationMin: number;
  coordinates: [number, number][]; // [lat, lng] road polyline for Leaflet
  source: 'osrm' | 'offline-estimate';
  highwayAdvisory: HighwayAdvisory;
  /** Likely inner/secondary-road detour a tricycle may take when the main route uses a restricted highway */
  trikeDetour?: TrikeDetourRoute | null;
}

const ROUTE_CACHE_PREFIX = 'ppc-route-v5:';
const ROAD_WINDING_FACTOR = 1.28;

/**
 * Dual free OpenStreetMap road-routing endpoints (OSRM-compatible).
 * Primary: FOSSGIS routing.openstreetmap.de (fast, reliable, strictly follows OSM streets)
 * Fallback: router.project-osrm.org
 */
const OSRM_BASES = [
  'https://routing.openstreetmap.de/routed-car',
  'https://router.project-osrm.org',
] as const;

/**
 * Empirically verified connected Puerto Princesa secondary/inner-road bypass corridors
 * parallel to the San Pedro / San Manuel / Robinsons National Highway stretch.
 */
const PPC_INNER_BYPASS_CORRIDORS: ReadonlyArray<{
  id: string;
  waypointsSouthToNorth: LatLngPoint[];
}> = [
  {
    id: 'san-pedro-east-inner',
    // F. Ponce de Leon Rd -> Calle Santos Lanzanas -> Libis C Factor Rd -> BM Road
    waypointsSouthToNorth: [
      { lat: 9.7565, lng: 118.7528 },
      { lat: 9.7655, lng: 118.7532 },
    ],
  },
  {
    id: 'san-pedro-west-inner',
    // Abanico / Pineda Road west of the National Highway
    waypointsSouthToNorth: [{ lat: 9.7575, lng: 118.7435 }],
  },
];

function makeCacheKey(a: LatLngPoint, b: LatLngPoint): string {
  const fmt = (n: number) => n.toFixed(4);
  return `${ROUTE_CACHE_PREFIX}${fmt(a.lat)},${fmt(a.lng)}->${fmt(b.lat)},${fmt(b.lng)}`;
}

export function buildOfflineRouteEstimate(
  origin: LatLngPoint,
  destination: LatLngPoint
): RouteResult {
  const straightKm = haversineDistanceKm(origin, destination);
  const distanceKm = Math.max(0.2, Number((straightKm * ROAD_WINDING_FACTOR).toFixed(2)));
  const durationMin = Math.max(2, Math.round((distanceKm / 18) * 60));
  return {
    distanceKm,
    durationMin,
    coordinates: [
      [origin.lat, origin.lng],
      [destination.lat, destination.lng],
    ],
    source: 'offline-estimate',
    highwayAdvisory: createEmptyHighwayAdvisory(),
    trikeDetour: null,
  };
}

/**
 * Snaps an arbitrary searched building/POI coordinate to the nearest NAMED public
 * commuter street (preferring named public roads over unnamed back alleys/driveways)
 * within 180 meters so tricycle pick-up/drop-off lands at the road/main gate.
 */
export async function snapPointToCommuterRoad(
  point: LatLngPoint,
  signal?: AbortSignal
): Promise<LatLngPoint> {
  if (!isWithinPpcBounds(point)) return point;

  for (const base of OSRM_BASES) {
    const url = `${base}/nearest/v1/driving/${point.lng},${point.lat}?number=6`;
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => timeoutController.abort(), 4500);
    const onParentAbort = () => timeoutController.abort();
    signal?.addEventListener('abort', onParentAbort, { once: true });

    try {
      const response = await fetch(url, { signal: timeoutController.signal });
      if (!response.ok) continue;

      const data = (await response.json()) as {
        code?: string;
        waypoints?: Array<{
          name?: string;
          distance: number;
          location: [number, number];
        }>;
      };

      const waypoints = data.waypoints ?? [];
      if (data.code !== 'Ok' || waypoints.length === 0) continue;

      const namedRoad = waypoints.find(
        (w) => Boolean(w.name && w.name.trim().length > 0) && w.distance <= 180
      );
      const chosen = namedRoad ?? waypoints[0];
      const snapped = {
        lat: Number(chosen.location[1].toFixed(5)),
        lng: Number(chosen.location[0].toFixed(5)),
      };
      if (isWithinPpcBounds(snapped)) {
        return snapped;
      }
    } catch {
      if (signal?.aborted) return point;
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onParentAbort);
    }
  }

  return point;
}

interface RawOsrmRoute {
  distanceKm: number;
  durationMin: number;
  coordinates: [number, number][];
  steps: OsrmStepLike[];
  highwayAdvisory: HighwayAdvisory;
}

async function queryOsrmWaypoints(
  base: string,
  points: LatLngPoint[],
  signal?: AbortSignal
): Promise<RawOsrmRoute | null> {
  const coordStr = points.map((p) => `${p.lng},${p.lat}`).join(';');
  const url = `${base}/route/v1/driving/${coordStr}?overview=full&geometries=geojson&steps=true&continue_straight=false`;

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 7500);
  const onParentAbort = () => timeoutController.abort();
  signal?.addEventListener('abort', onParentAbort, { once: true });

  try {
    const response = await fetch(url, { signal: timeoutController.signal });
    if (!response.ok) return null;

    const data = (await response.json()) as {
      code?: string;
      routes?: Array<{
        distance: number;
        duration: number;
        geometry?: { coordinates?: [number, number][] };
        legs?: Array<{ steps?: OsrmStepLike[] }>;
      }>;
    };

    const route = data.routes?.[0];
    const coords = route?.geometry?.coordinates;
    if (data.code !== 'Ok' || !route || !coords || coords.length < 2) {
      return null;
    }

    const steps: OsrmStepLike[] = (route.legs ?? []).flatMap((leg) => leg.steps ?? []);
    const highwayAdvisory = analyzePpcRouteHighwayRestrictions(steps);

    return {
      distanceKm: Number((route.distance / 1000).toFixed(2)),
      durationMin: Math.max(2, Math.round(route.duration / 60)),
      coordinates: coords.map(([lng, lat]) => [lat, lng]),
      steps,
      highwayAdvisory,
    };
  } catch (err) {
    if (signal?.aborted) {
      throw err;
    }
    return null;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onParentAbort);
  }
}

/**
 * Attempts to find a real street-following inner/secondary-road detour when the main route
 * uses restricted National Highways along the San Pedro / San Manuel / Robinsons stretch.
 */
async function computeLikelyTrikeDetour(
  origin: LatLngPoint,
  destination: LatLngPoint,
  mainRoute: RawOsrmRoute,
  signal?: AbortSignal
): Promise<TrikeDetourRoute | null> {
  if (!mainRoute.highwayAdvisory.hasRestrictedHighway) return null;

  const minLat = Math.min(origin.lat, destination.lat);
  const maxLat = Math.max(origin.lat, destination.lat);
  const goingNorth = destination.lat >= origin.lat;

  // Only attempt San Pedro / San Manuel parallel bypass if route spans across that band
  const spansSanPedroBand = maxLat >= 9.758 && minLat <= 9.766;
  if (!spansSanPedroBand) return null;

  const candidates = await Promise.all(
    PPC_INNER_BYPASS_CORRIDORS.map(async (corridor) => {
      const ordered = goingNorth
        ? corridor.waypointsSouthToNorth
        : [...corridor.waypointsSouthToNorth].reverse();
      // Keep only waypoints roughly between origin & destination lat band (with small buffer)
      const inBand = ordered.filter(
        (wp) => wp.lat >= minLat - 0.004 && wp.lat <= maxLat + 0.004
      );
      if (inBand.length === 0) return null;

      const raw = await queryOsrmWaypoints(
        OSRM_BASES[0],
        [origin, ...inBand, destination],
        signal
      );
      if (!raw) return null;

      // Accept only if it genuinely reduces National Highway usage and stays a plausible detour
      const hwyReducedBy =
        mainRoute.highwayAdvisory.restrictedDistanceKm -
        raw.highwayAdvisory.restrictedDistanceKm;
      if (hwyReducedBy < 0.25) return null;
      if (raw.distanceKm > Math.max(mainRoute.distanceKm * 1.9, mainRoute.distanceKm + 2.5)) {
        return null;
      }

      const viaRoads = Array.from(
        new Set(
          raw.steps
            .filter((s) => s.name && s.distance >= 80 && !isRestrictedPpcHighwayStep(s))
            .map((s) => s.name!.trim())
        )
      ).slice(0, 4);

      return {
        distanceKm: raw.distanceKm,
        durationMin: raw.durationMin,
        coordinates: raw.coordinates,
        viaRoads,
        highwayAdvisory: raw.highwayAdvisory,
      } satisfies TrikeDetourRoute;
    })
  );

  const valid = candidates.filter((c): c is TrikeDetourRoute => Boolean(c));
  if (valid.length === 0) return null;

  // Pick the detour with the least remaining highway distance (tie-break: shortest total distance)
  valid.sort((a, b) => {
    const hwyDiff =
      a.highwayAdvisory.restrictedDistanceKm - b.highwayAdvisory.restrictedDistanceKm;
    if (Math.abs(hwyDiff) > 0.25) return hwyDiff;
    return a.distanceKm - b.distanceKm;
  });

  return valid[0];
}

/**
 * Computes road-following street route strictly inside Puerto Princesa City bounds.
 * Detects restricted National Highway segments and, when applicable, computes a likely
 * inner/secondary-road tricycle detour for commuter transparency.
 */
export async function fetchPpcRoute(
  origin: LatLngPoint,
  destination: LatLngPoint,
  signal?: AbortSignal
): Promise<RouteResult> {
  if (!isWithinPpcBounds(origin) || !isWithinPpcBounds(destination)) {
    throw new Error('Both pickup and drop-off must be inside Puerto Princesa City.');
  }

  const key = makeCacheKey(origin, destination);
  try {
    const cached = sessionStorage.getItem(key);
    if (cached) {
      const parsed = JSON.parse(cached) as RouteResult;
      if (parsed.source === 'osrm' && parsed.coordinates.length >= 2 && parsed.highwayAdvisory) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }

  const maxPasses =
    typeof navigator === 'undefined' || navigator.onLine ? 2 : 1;

  for (let pass = 0; pass < maxPasses; pass++) {
    for (const base of OSRM_BASES) {
      const raw = await queryOsrmWaypoints(base, [origin, destination], signal);
      if (raw) {
        const trikeDetour = raw.highwayAdvisory.hasRestrictedHighway
          ? await computeLikelyTrikeDetour(origin, destination, raw, signal)
          : null;

        const result: RouteResult = {
          distanceKm: raw.distanceKm,
          durationMin: raw.durationMin,
          coordinates: raw.coordinates,
          source: 'osrm',
          highwayAdvisory: raw.highwayAdvisory,
          trikeDetour,
        };

        try {
          sessionStorage.setItem(key, JSON.stringify(result));
        } catch {
          // ignore storage quota errors
        }
        return result;
      }
    }

    if (signal?.aborted) {
      throw new DOMException('Route request aborted', 'AbortError');
    }

    if (pass + 1 < maxPasses) {
      await new Promise((res) => setTimeout(res, 450));
    }
  }

  return buildOfflineRouteEstimate(origin, destination);
}
