export type ResolvedScheme = 'light' | 'dark';
export type MapStyle = 'original' | 'monochrome';

export const THEME_STORAGE_KEY = 'color-scheme';
export const MAP_STYLE_STORAGE_KEY = 'ppc-map-style';

export function getStoredScheme(): ResolvedScheme | null {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    return val === 'dark' || val === 'light' ? val : null;
  } catch {
    return null;
  }
}

/**
 * Light mode is the explicit default unless the user selects dark mode.
 */
export function getEffectiveScheme(): ResolvedScheme {
  return getStoredScheme() === 'dark' ? 'dark' : 'light';
}

export function applyMetaColorScheme(scheme: ResolvedScheme): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = scheme;
  }
}

export function setColorScheme(target: ResolvedScheme): ResolvedScheme {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, target);
  } catch {
    // ignore storage blocked
  }

  applyMetaColorScheme(target);
  return target;
}

export function toggleColorScheme(): ResolvedScheme {
  const current = getEffectiveScheme();
  return setColorScheme(current === 'dark' ? 'light' : 'dark');
}

export function getStoredMapStyle(): MapStyle | null {
  try {
    const val = localStorage.getItem(MAP_STYLE_STORAGE_KEY);
    return val === 'monochrome' || val === 'original' ? val : null;
  } catch {
    return null;
  }
}

/**
 * Original OpenStreetMap color is the default; monochrome is optional and persisted.
 */
export function getEffectiveMapStyle(): MapStyle {
  return getStoredMapStyle() === 'monochrome' ? 'monochrome' : 'original';
}

export function applyMapStyle(style: MapStyle): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.mapStyle = style;
  }
}

export function setMapStyle(style: MapStyle): MapStyle {
  try {
    localStorage.setItem(MAP_STYLE_STORAGE_KEY, style);
  } catch {
    // ignore storage blocked
  }

  applyMapStyle(style);
  return style;
}
