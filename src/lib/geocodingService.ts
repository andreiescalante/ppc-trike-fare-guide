import {
  PPC_CITY_BOUNDS,
  haversineDistanceKm,
  isWithinPpcBounds,
  type LatLngPoint,
} from '../data/ppcBounds';
import { PPC_LANDMARKS } from '../data/ppcTransitGraph';

const GEOCODE_CACHE_PREFIX = 'ppc-revgeo-v1:';
const SEARCH_CACHE_PREFIX = 'ppc-search-v1:';

export interface PlaceSearchResult {
  id: string;
  label: string;
  subtitle: string;
  lat: number;
  lng: number;
  source: 'landmark' | 'osm';
  landmarkId?: string;
}

/**
 * Instant offline-capable search across curated Puerto Princesa City landmarks & aliases.
 */
export function searchLocalPpcLandmarks(
  query: string,
  language: 'english' | 'taglish' = 'english'
): PlaceSearchResult[] {
  const q = query.trim().toLowerCase();

  const matches = q
    ? PPC_LANDMARKS.filter(
        (lm) =>
          lm.name.toLowerCase().includes(q) ||
          lm.barangay.toLowerCase().includes(q) ||
          lm.aliases.some((a) => a.toLowerCase().includes(q))
      )
    : PPC_LANDMARKS;

  return matches.map((lm) => ({
    id: `lm:${lm.id}`,
    label:
      language === 'english' && lm.id === 'kanto-libis'
        ? 'Libis Shell Gas Station (Main Road Corner)'
        : lm.name,
    subtitle:
      language === 'english' ? `${lm.barangay} District` : `Brgy. ${lm.barangay}`,
    lat: lm.lat,
    lng: lm.lng,
    source: 'landmark',
    landmarkId: lm.id,
  }));
}

/**
 * Searches OpenStreetMap Nominatim strictly bounded to Puerto Princesa City's main zone.
 * Gracefully returns [] when offline or aborted so local landmarks always work.
 */
export async function searchPpcPlacesOnline(
  query: string,
  signal?: AbortSignal
): Promise<PlaceSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const cacheKey = `${SEARCH_CACHE_PREFIX}${trimmed.toLowerCase()}`;
  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      return JSON.parse(cached) as PlaceSearchResult[];
    }
  } catch {
    // ignore storage errors
  }

  const viewbox = `${PPC_CITY_BOUNDS.west},${PPC_CITY_BOUNDS.north},${PPC_CITY_BOUNDS.east},${PPC_CITY_BOUNDS.south}`;
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    `${trimmed}, Puerto Princesa`
  )}&format=jsonv2&addressdetails=1&limit=6&viewbox=${viewbox}&bounded=1`;

  try {
    const res = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];

    const raw = (await res.json()) as Array<{
      place_id: number;
      lat: string;
      lon: string;
      name?: string;
      display_name?: string;
      address?: {
        road?: string;
        suburb?: string;
        quarter?: string;
        neighbourhood?: string;
        village?: string;
      };
    }>;

    const results: PlaceSearchResult[] = [];
    for (const item of raw) {
      const lat = Number.parseFloat(item.lat);
      const lng = Number.parseFloat(item.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      if (!isWithinPpcBounds({ lat, lng })) continue;

      const addr = item.address ?? {};
      const primary =
        item.name ||
        addr.road ||
        item.display_name?.split(',')[0]?.trim() ||
        'Puerto Princesa Location';
      const area =
        addr.suburb ||
        addr.quarter ||
        addr.neighbourhood ||
        addr.village ||
        'Puerto Princesa City';

      results.push({
        id: `osm:${item.place_id}`,
        label: primary,
        subtitle: area,
        lat,
        lng,
        source: 'osm',
      });
    }

    try {
      sessionStorage.setItem(cacheKey, JSON.stringify(results));
    } catch {
      // ignore storage errors
    }

    return results;
  } catch (err) {
    if (signal?.aborted) throw err;
    return [];
  }
}

/**
 * Returns an immediate human-friendly PPC location label without raw GPS numbers.
 * - Within 120m of a known PPC landmark: returns the exact landmark name.
 * - Otherwise: returns "Near <Closest Landmark>" as an instant fallback while
 *   Nominatim reverse-geocoding fetches the exact street/district name.
 */
export function getImmediateFriendlyLabel(point: LatLngPoint): {
  label: string;
  isExactLandmark: boolean;
} {
  let closest = PPC_LANDMARKS[0];
  let bestKm = Number.POSITIVE_INFINITY;

  for (const lm of PPC_LANDMARKS) {
    const d = haversineDistanceKm(point, lm);
    if (d < bestKm) {
      bestKm = d;
      closest = lm;
    }
  }

  if (bestKm <= 0.12) {
    return { label: closest.name, isExactLandmark: true };
  }

  const shortName = closest.name.split(' (')[0].split(' /')[0];
  return { label: `Near ${shortName}`, isExactLandmark: false };
}

/**
 * Resolves a tapped coordinate inside Puerto Princesa City into a readable street/place name
 * using free OpenStreetMap Nominatim reverse geocoding (never exposing raw GPS numbers).
 */
export async function reverseGeocodePpcPoint(
  point: LatLngPoint,
  signal?: AbortSignal
): Promise<string> {
  const immediate = getImmediateFriendlyLabel(point);
  if (immediate.isExactLandmark) {
    return immediate.label;
  }

  const key = `${GEOCODE_CACHE_PREFIX}${point.lat.toFixed(4)},${point.lng.toFixed(4)}`;
  try {
    const cached = sessionStorage.getItem(key);
    if (cached) return cached;
  } catch {
    // ignore storage errors
  }

  const url = `https://nominatim.openstreetmap.org/reverse?lat=${point.lat}&lon=${point.lng}&format=jsonv2&zoom=17&addressdetails=1`;

  try {
    const res = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return immediate.label;

    const data = (await res.json()) as {
      name?: string;
      address?: {
        road?: string;
        pedestrian?: string;
        neighbourhood?: string;
        suburb?: string;
        quarter?: string;
        village?: string;
        amenity?: string;
        building?: string;
      };
    };

    const addr = data.address ?? {};
    const primary =
      data.name ||
      addr.amenity ||
      addr.building ||
      addr.road ||
      addr.pedestrian ||
      addr.neighbourhood;
    const area = addr.suburb || addr.quarter || addr.village;

    let label = immediate.label;
    if (primary && area && !primary.toLowerCase().includes(area.toLowerCase())) {
      label = `${primary}, ${area}`;
    } else if (primary) {
      label = primary;
    } else if (area) {
      label = `${area}, Puerto Princesa`;
    }

    try {
      sessionStorage.setItem(key, label);
    } catch {
      // ignore storage errors
    }

    return label;
  } catch {
    return immediate.label;
  }
}
