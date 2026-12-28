export type ResolvedScheme = 'light' | 'dark';

const STORAGE_KEY = 'color-scheme';

export function getStoredScheme(): ResolvedScheme | null {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === 'dark' || val === 'light' ? val : null;
  } catch {
    return null;
  }
}

/**
 * Light mode is the explicit default unless the user toggles dark mode.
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

export function toggleColorScheme(): ResolvedScheme {
  const current = getEffectiveScheme();
  const target: ResolvedScheme = current === 'dark' ? 'light' : 'dark';

  try {
    if (target === 'dark') {
      localStorage.setItem(STORAGE_KEY, 'dark');
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore storage blocked
  }

  applyMetaColorScheme(target);
  return target;
}
