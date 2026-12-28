import { useEffect, useRef, useState } from 'react';
import { Contrast, Map as MapIcon, Moon, SlidersHorizontal, Sun } from 'lucide-react';
import type { MapStyle, ResolvedScheme } from '../lib/theme';

interface AppearanceMenuProps {
  scheme: ResolvedScheme;
  mapStyle: MapStyle;
  onSchemeChange: (scheme: ResolvedScheme) => void;
  onMapStyleChange: (style: MapStyle) => void;
}

export function AppearanceMenu({
  scheme,
  mapStyle,
  onSchemeChange,
  onMapStyleChange,
}: AppearanceMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Display and map style settings"
        title="Theme & map color"
        className="flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
      >
        {scheme === 'dark' ? (
          <Moon className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <Sun className="h-3.5 w-3.5 shrink-0" />
        )}
        <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Theme and map color settings"
          className="surface-float absolute top-[calc(100%+8px)] right-0 z-50 w-[256px] space-y-3.5 p-3.5"
        >
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              App Theme
            </div>
            <div className="surface-inner grid grid-cols-2 gap-1 p-1" role="group" aria-label="App theme">
              <button
                type="button"
                onClick={() => onSchemeChange('light')}
                aria-pressed={scheme === 'light'}
                className="flex min-h-[36px] items-center justify-center gap-1.5 rounded-[10px] text-xs font-semibold transition"
                style={
                  scheme === 'light'
                    ? {
                        background: 'var(--accent-primary)',
                        color: 'var(--accent-primary-ink)',
                      }
                    : { color: 'var(--ink-secondary)' }
                }
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => onSchemeChange('dark')}
                aria-pressed={scheme === 'dark'}
                className="flex min-h-[36px] items-center justify-center gap-1.5 rounded-[10px] text-xs font-semibold transition"
                style={
                  scheme === 'dark'
                    ? {
                        background: 'var(--accent-primary)',
                        color: 'var(--accent-primary-ink)',
                      }
                    : { color: 'var(--ink-secondary)' }
                }
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              Map Style
            </div>
            <div className="surface-inner grid grid-cols-2 gap-1 p-1" role="group" aria-label="Map style">
              <button
                type="button"
                onClick={() => onMapStyleChange('original')}
                aria-pressed={mapStyle === 'original'}
                className="flex min-h-[36px] items-center justify-center gap-1.5 rounded-[10px] text-xs font-semibold transition"
                style={
                  mapStyle === 'original'
                    ? {
                        background: 'var(--accent-primary)',
                        color: 'var(--accent-primary-ink)',
                      }
                    : { color: 'var(--ink-secondary)' }
                }
              >
                <MapIcon className="h-3.5 w-3.5" />
                Original
              </button>
              <button
                type="button"
                onClick={() => onMapStyleChange('monochrome')}
                aria-pressed={mapStyle === 'monochrome'}
                className="flex min-h-[36px] items-center justify-center gap-1.5 rounded-[10px] text-xs font-semibold transition"
                style={
                  mapStyle === 'monochrome'
                    ? {
                        background: 'var(--accent-primary)',
                        color: 'var(--accent-primary-ink)',
                      }
                    : { color: 'var(--ink-secondary)' }
                }
              >
                <Contrast className="h-3.5 w-3.5" />
                Monochrome
              </button>
            </div>
          </div>

          <p className="border-t border-[var(--border-hairline)] pt-2 text-[10px] text-[var(--ink-secondary)]">
            Preferences are remembered automatically on this browser &amp; installed app.
          </p>
        </div>
      )}
    </div>
  );
}
