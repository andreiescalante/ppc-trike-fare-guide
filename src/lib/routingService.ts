import {
  haversineDistanceKm,
  isWithinPpcBounds,
  type LatLngPoint,
} from '../data/ppcBounds';
import {
  analyzePpcRouteHighwayRestrictions,
  createEmptyHighwayAdvisory,
  type HighwayAdvisory,
  type OsrmStepLike,
} from './highwayRules';

export interface RouteResult {
  distanceKm: number;
  durationMin: number;
  coordinates: [number, number][]; // [lat, lng] road polyline for Leaflet
  source: 'osrm' | 'offline-estimate';
  highwayAdvisory: HighwayAdvisory;
}

const ROUTE_CACHE_PREFIX = 'ppc-route-v4:';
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

async function queryOsrmEndpoint(
  base: string,
  origin: LatLngPoint,
  destination: LatLngPoint,
  signal?: AbortSignal
): Promise<RouteResult | null> {
  const url = `${base}/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson&steps=true&continue_straight=false`;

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
      source: 'osrm',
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
 * Computes road-following street route strictly inside Puerto Princesa City bounds.
 * Queries two independent OSM OSRM road routers (with an automatic online retry) so routes
 * strictly follow real streets and detect restricted National Highway stretches.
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
      const result = await queryOsrmEndpoint(base, origin, destination, signal);
      if (result) {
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
