import { useEffect, useRef, useState } from 'react';
import { Contrast, Download, Globe, Map as MapIcon, Moon, SlidersHorizontal, Sun } from 'lucide-react';
import type { AppLanguage, MapStyle, ResolvedScheme } from '../lib/theme';

interface AppearanceMenuProps {
  scheme: ResolvedScheme;
  mapStyle: MapStyle;
  language: AppLanguage;
  isInstalled: boolean;
  onSchemeChange: (scheme: ResolvedScheme) => void;
  onMapStyleChange: (style: MapStyle) => void;
  onLanguageChange: (language: AppLanguage) => void;
  onInstallClick: () => void;
}

export function AppearanceMenu({
  scheme,
  mapStyle,
  language,
  isInstalled,
  onSchemeChange,
  onMapStyleChange,
  onLanguageChange,
  onInstallClick,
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
        aria-label="Display, language, and map style settings"
        title="Theme, language & map style"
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
          aria-label="Display, language, and map style settings"
          className="surface-float absolute top-[calc(100%+8px)] right-0 z-50 w-[264px] space-y-3.5 p-3.5"
        >
          {/* Language */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              <Globe className="h-3 w-3" />
              Language
            </div>
            <div
              className="surface-inner grid grid-cols-2 gap-1 p-1"
              role="group"
              aria-label="App language"
            >
              <button
                type="button"
                onClick={() => onLanguageChange('english')}
                aria-pressed={language === 'english'}
                className="flex min-h-[36px] items-center justify-center rounded-[10px] text-xs font-semibold transition"
                style={
                  language === 'english'
                    ? {
                        background: 'var(--accent-primary)',
                        color: 'var(--accent-primary-ink)',
                      }
                    : { color: 'var(--ink-secondary)' }
                }
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onLanguageChange('taglish')}
                aria-pressed={language === 'taglish'}
                className="flex min-h-[36px] items-center justify-center rounded-[10px] text-xs font-semibold transition"
                style={
                  language === 'taglish'
                    ? {
                        background: 'var(--accent-primary)',
                        color: 'var(--accent-primary-ink)',
                      }
                    : { color: 'var(--ink-secondary)' }
                }
              >
                Taglish
              </button>
            </div>
          </div>

          {/* App Theme */}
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

          {/* Map Style */}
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

          {!isInstalled && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onInstallClick();
              }}
              className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>{language === 'taglish' ? 'I-install bilang App (Offline)' : 'Install Offline App'}</span>
            </button>
          )}

          <p className="border-t border-[var(--border-hairline)] pt-2 text-[10px] text-[var(--ink-secondary)]">
            {language === 'taglish'
              ? 'Awtomatikong nase-save ang settings mo sa browser at installed app.'
              : 'Preferences are remembered automatically on this browser & installed app.'}
          </p>
        </div>
      )}
    </div>
  );
}
