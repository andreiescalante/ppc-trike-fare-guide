import { haversineDistanceKm, type LatLngPoint } from '../data/ppcBounds';
import { PPC_LANDMARKS } from '../data/ppcTransitGraph';

const GEOCODE_CACHE_PREFIX = 'ppc-revgeo-v1:';

/**
 * Returns an immediate human-friendly PPC location label without raw GPS numbers.
 * - Within 120m of a known PPC landmark: returns the exact landmark name.
 * - Otherwise: returns "Near <Closest Landmark>" as an instant fallback while
 *   Nominatim reverse-geocoding fetches the exact street/barangay name.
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
