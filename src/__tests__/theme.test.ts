import { beforeEach, describe, expect, it } from 'vitest';
import {
  MAP_STYLE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  getEffectiveMapStyle,
  getEffectiveScheme,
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

describe('Theme and Map Style persistence', () => {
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

  it('defaults to light theme and original map color', () => {
    expect(getEffectiveScheme()).toBe('light');
    expect(getEffectiveMapStyle()).toBe('original');
  });

  it('persists dark theme and monochrome map style in localStorage', () => {
    expect(setColorScheme('dark')).toBe('dark');
    expect(globalThis.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(getEffectiveScheme()).toBe('dark');

    expect(setMapStyle('monochrome')).toBe('monochrome');
    expect(globalThis.localStorage.getItem(MAP_STYLE_STORAGE_KEY)).toBe('monochrome');
    expect(getEffectiveMapStyle()).toBe('monochrome');
    expect(document.documentElement.dataset.mapStyle).toBe('monochrome');

    expect(setMapStyle('original')).toBe('original');
    expect(globalThis.localStorage.getItem(MAP_STYLE_STORAGE_KEY)).toBe('original');
    expect(getEffectiveMapStyle()).toBe('original');
    expect(document.documentElement.dataset.mapStyle).toBe('original');
  });
});
