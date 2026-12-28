export type ResolvedScheme = 'light' | 'dark';
export type MapStyle = 'original' | 'monochrome';
export type AppLanguage = 'english' | 'taglish';

export const THEME_STORAGE_KEY = 'color-scheme';
export const MAP_STYLE_STORAGE_KEY = 'ppc-map-style';
export const LANGUAGE_STORAGE_KEY = 'ppc-language';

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
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    const isChanging = root.dataset.theme && root.dataset.theme !== scheme;
    if (isChanging) {
      root.setAttribute('data-theme-switching', 'true');
    }
    root.dataset.theme = scheme;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (meta) {
      meta.content = scheme;
    }
    if (isChanging) {
      // Force synchronous style flush so every transitioned button/input updates in the same frame
      void root.offsetHeight;
      requestAnimationFrame(() => {
        root.removeAttribute('data-theme-switching');
      });
    }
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

export function getStoredLanguage(): AppLanguage | null {
  try {
    const val = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return val === 'english' || val === 'taglish' ? val : null;
  } catch {
    return null;
  }
}

/**
 * English is the default so both foreigners and locals can read immediately;
 * Taglish is one tap away and persisted across reloads & installed PWA launches.
 */
export function getEffectiveLanguage(): AppLanguage {
  return getStoredLanguage() === 'taglish' ? 'taglish' : 'english';
}

export function setAppLanguage(lang: AppLanguage): AppLanguage {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // ignore storage blocked
  }
  return lang;
}
