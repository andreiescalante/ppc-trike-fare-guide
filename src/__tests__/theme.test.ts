import { beforeEach, describe, expect, it } from 'vitest';
import {
  LANGUAGE_STORAGE_KEY,
  MAP_STYLE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  getEffectiveLanguage,
  getEffectiveMapStyle,
  getEffectiveScheme,
  setAppLanguage,
  setColorScheme,
  setMapStyle,
} from '../lib/theme';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  };
}

describe('Theme, Language, and Map Style persistence', () => {
  beforeEach(() => {
    const storage = createMemoryStorage();
    Object.defineProperty(globalThis, 'localStorage', {
      value: storage,
      configurable: true,
    });
    Object.defineProperty(globalThis, 'document', {
      value: {
        documentElement: { dataset: {} as Record<string, string> },
        querySelector: () => ({ content: 'light' }),
      },
      configurable: true,
    });
  });

  it('defaults to light theme, original map color, and english language', () => {
    expect(getEffectiveScheme()).toBe('light');
    expect(getEffectiveMapStyle()).toBe('original');
    expect(getEffectiveLanguage()).toBe('english');
  });

  it('persists dark theme, monochrome map style, and taglish language in localStorage', () => {
    expect(setColorScheme('dark')).toBe('dark');
    expect(globalThis.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(getEffectiveScheme()).toBe('dark');

    expect(setMapStyle('monochrome')).toBe('monochrome');
    expect(globalThis.localStorage.getItem(MAP_STYLE_STORAGE_KEY)).toBe('monochrome');
    expect(getEffectiveMapStyle()).toBe('monochrome');
    expect(document.documentElement.dataset.mapStyle).toBe('monochrome');

    expect(setAppLanguage('taglish')).toBe('taglish');
    expect(globalThis.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('taglish');
    expect(getEffectiveLanguage()).toBe('taglish');
  });
});
