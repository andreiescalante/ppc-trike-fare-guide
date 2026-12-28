export interface LatLngPoint {
  lat: number;
  lng: number;
}

/**
 * Strict Main City Proper & Suburban Trike Service Area of Puerto Princesa City.
 * Intentionally excludes outer rural barangays (e.g., Sabang, Bahile, Napsan)
 * so the map, search, and routing stay locked to PPC's urban/suburban trike zone.
 */
export const PPC_CITY_BOUNDS = {
  south: 9.69,
  west: 118.685,
  north: 9.825,
  east: 118.805,
} as const;

export const PPC_CENTER: LatLngPoint = {
  lat: 9.744,
  lng: 118.745,
};

export const PPC_MAP_ZOOM = {
  default: 14,
  min: 13,
  max: 19,
} as const;

export function isWithinPpcBounds(point: LatLngPoint): boolean {
  return (
    point.lat >= PPC_CITY_BOUNDS.south &&
    point.lat <= PPC_CITY_BOUNDS.north &&
    point.lng >= PPC_CITY_BOUNDS.west &&
    point.lng <= PPC_CITY_BOUNDS.east
  );
}

/**
 * Returns a strict Photon/Nominatim bounding box string: "west,south,east,north"
 */
export function getPpcBboxParam(): string {
  return `${PPC_CITY_BOUNDS.west},${PPC_CITY_BOUNDS.south},${PPC_CITY_BOUNDS.east},${PPC_CITY_BOUNDS.north}`;
}

/**
 * Haversine straight-line distance in kilometers between two coordinates.
 */
export function haversineDistanceKm(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
