import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, MapPin, Navigation, Search, X } from 'lucide-react';
import { haversineDistanceKm } from '../data/ppcBounds';
import {
  searchLocalPpcLandmarks,
  searchPpcPlacesOnline,
  type PlaceSearchResult,
} from '../lib/geocodingService';
import type { AppLanguage } from '../lib/theme';

interface PlaceSearchInputProps {
  id?: string;
  ariaLabel: string;
  valueLabel: string;
  placeholder: string;
  language: AppLanguage;
  onlineSearch?: boolean;
  dropdownDirection?: 'down' | 'up';
  size?: 'default' | 'compact' | 'xs';
  onSelectPlace: (place: PlaceSearchResult) => void;
  onClear?: () => void;
}

export function PlaceSearchInput({
  id,
  ariaLabel,
  valueLabel,
  placeholder,
  language,
  onlineSearch = true,
  dropdownDirection = 'down',
  size = 'default',
  onSelectPlace,
  onClear,
}: PlaceSearchInputProps) {
  const [query, setQuery] = useState(valueLabel);
  const [open, setOpen] = useState(false);
  const [onlineResults, setOnlineResults] = useState<PlaceSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Sync external selection (e.g., map tap, quick landmark, swap, clear)
  useEffect(() => {
    setQuery(valueLabel);
  }, [valueLabel]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery(valueLabel);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, valueLabel]);

  // Local offline-capable landmark filter (instant)
  const localResults = useMemo(() => {
    const effectiveQuery = open && query === valueLabel ? '' : query;
    return searchLocalPpcLandmarks(effectiveQuery, language);
  }, [open, query, valueLabel, language]);

  // Debounced live OSM search inside Puerto Princesa City when user types >= 2 chars
  useEffect(() => {
    if (!open || !onlineSearch) {
      setOnlineResults([]);
      setIsSearching(false);
      return;
    }

    const trimmed = query.trim();
    if (trimmed.length < 2 || trimmed === valueLabel) {
      setOnlineResults([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    const timer = window.setTimeout(() => {
      searchPpcPlacesOnline(trimmed, controller.signal)
        .then((res) => {
          if (!controller.signal.aborted) {
            setOnlineResults(res);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) setOnlineResults([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setIsSearching(false);
        });
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, onlineSearch, query, valueLabel]);

  // Merge local landmarks + deduplicated OSM street/business matches
  const combinedResults = useMemo(() => {
    const dedupedOnline = onlineResults.filter((o) => {
      const oLower = o.label.toLowerCase();
      return !localResults.some(
        (l) =>
          l.label.toLowerCase() === oLower ||
          haversineDistanceKm(l, o) < 0.08
      );
    });
    const isBrowsingAll = !query.trim() || query === valueLabel;
    return isBrowsingAll
      ? localResults
      : [...localResults, ...dedupedOnline].slice(0, 14);
  }, [localResults, onlineResults, query, valueLabel]);

  const handleChoose = (place: PlaceSearchResult) => {
    onSelectPlace(place);
    setQuery(place.label);
    setOpen(false);
    inputRef.current?.blur();
  };

  return (
    <div ref={rootRef} className="relative min-w-0 flex-1">
      <div
        className={`flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 transition focus-within:border-[var(--accent-primary)] ${
          size === 'xs' ? 'h-[36px]' : size === 'compact' ? 'h-[40px]' : 'h-[44px]'
        }`}
      >
        <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" aria-hidden="true" />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-label={ariaLabel}
          autoComplete="off"
          value={query}
          placeholder={placeholder}
          onFocus={() => {
            setOpen(true);
            inputRef.current?.select();
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
              setQuery(valueLabel);
              inputRef.current?.blur();
            } else if (e.key === 'Enter' && open && combinedResults.length > 0) {
              e.preventDefault();
              handleChoose(combinedResults[0]);
            }
          }}
          className="h-full min-w-0 flex-1 bg-transparent text-[13px] font-semibold text-[var(--ink-primary)] placeholder:font-medium placeholder:text-[var(--ink-secondary)] focus:outline-none"
        />

        {isSearching && (
          <Loader2
            className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--ink-secondary)]"
            aria-hidden="true"
          />
        )}

        {!isSearching && query && open && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Clear search text"
            onClick={() => {
              setQuery('');
              if (onClear && valueLabel) onClear();
              inputRef.current?.focus();
            }}
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {open && (
        <ul
          role="listbox"
          aria-label={`${ariaLabel} suggestions`}
          className={`thin-scroll surface-float absolute right-0 left-0 z-[700] max-h-[240px] overflow-y-auto p-1.5 ${
            dropdownDirection === 'up'
              ? 'bottom-[calc(100%+6px)]'
              : 'top-[calc(100%+6px)]'
          }`}
        >
          {combinedResults.length === 0 ? (
            <li className="px-3 py-3 text-center text-xs text-[var(--ink-secondary)]">
              {isSearching
                ? language === 'taglish'
                  ? 'Naghahanap ng lugar sa Puerto Princesa…'
                  : 'Searching places in Puerto Princesa…'
                : language === 'taglish'
                  ? 'Walang nahanap na lugar sa loob ng Puerto Princesa. Subukan ang ibang keyword o mag-tap sa mapa.'
                  : 'No matching places found in Puerto Princesa. Try another keyword or tap the map.'}
            </li>
          ) : (
            combinedResults.map((place) => (
              <li key={place.id} role="option" aria-selected={place.label === valueLabel}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleChoose(place)}
                  className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--bg-subtle)]"
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
                    {place.source === 'landmark' ? (
                      <MapPin className="h-3.5 w-3.5" />
                    ) : (
                      <Navigation className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold text-[var(--ink-primary)]">
                      {place.label}
                    </span>
                    <span className="block truncate text-[11px] text-[var(--ink-secondary)]">
                      {place.subtitle}
                      {place.source === 'osm' ? ' · Map place' : ''}
                    </span>
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
