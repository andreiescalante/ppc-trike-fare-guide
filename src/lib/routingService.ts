import {
  haversineDistanceKm,
  isWithinPpcBounds,
  type LatLngPoint,
} from '../data/ppcBounds';

export interface RouteResult {
  distanceKm: number;
  durationMin: number;
  coordinates: [number, number][]; // [lat, lng] road polyline for Leaflet
  source: 'osrm' | 'offline-estimate';
}

const ROUTE_CACHE_PREFIX = 'ppc-route-v2:';
const ROAD_WINDING_FACTOR = 1.28;

/**
 * Dual free OpenStreetMap road-routing endpoints (OSRM-compatible).
 * Primary: FOSSGIS routing.openstreetmap.de (fast, reliable, snapped to OSM roads)
 * Fallback: router.project-osrm.org
 */
const OSRM_ENDPOINTS = [
  'https://routing.openstreetmap.de/routed-car/route/v1/driving',
  'https://router.project-osrm.org/route/v1/driving',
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
  };
}

async function queryOsrmEndpoint(
  baseUrl: string,
  origin: LatLngPoint,
  destination: LatLngPoint,
  signal?: AbortSignal
): Promise<RouteResult | null> {
  const url = `${baseUrl}/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson&steps=false`;

  // Combine caller abort signal with a per-endpoint 7s timeout
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 7000);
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
      }>;
    };

    const route = data.routes?.[0];
    const coords = route?.geometry?.coordinates;
    if (data.code !== 'Ok' || !route || !coords || coords.length < 2) {
      return null;
    }

    return {
      distanceKm: Number((route.distance / 1000).toFixed(2)),
      durationMin: Math.max(2, Math.round(route.duration / 60)),
      coordinates: coords.map(([lng, lat]) => [lat, lng]),
      source: 'osrm',
    };
  } catch (err) {
    // If the *caller* aborted (e.g. StrictMode unmount or user picked a new pin),
    // re-throw AbortError immediately instead of falling back to a straight line!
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
 * Computes road-following route and distance strictly inside Puerto Princesa City bounds.
 * Tries two free OSM OSRM road routers before falling back to a dashed offline estimate.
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
      if (parsed.source === 'osrm' && parsed.coordinates.length >= 2) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }

  for (const endpoint of OSRM_ENDPOINTS) {
    const result = await queryOsrmEndpoint(endpoint, origin, destination, signal);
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

  return buildOfflineRouteEstimate(origin, destination);
}
