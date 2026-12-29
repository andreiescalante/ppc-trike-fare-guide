import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  ArrowUpRight,
  Bus,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Fuel,
  MapPin,
  ReceiptText,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  GAS_BRACKETS,
  ORDINANCE_1185,
  type FuelConfig,
  type GasBracketId,
} from '../data/ordinance1185';
import type { LatLngPoint } from '../data/ppcBounds';
import { PPC_LANDMARKS, type Landmark } from '../data/ppcTransitGraph';
import {
  formatPhp,
  type FareCalculationResult,
  type RiderCategory,
  type TripType,
} from '../lib/fareCalculator';
import type { PlaceSearchResult } from '../lib/geocodingService';
import type { HighwayAdvisory } from '../lib/highwayRules';
import type { TrikeDetourRoute } from '../lib/routingService';
import type { AppLanguage } from '../lib/theme';
import { FareBreakdownDialog } from './FareBreakdownDialog';
import { PlaceSearchInput } from './PlaceSearchInput';
import { PpcMap, type SelectedPoint } from './PpcMap';
import { PpcTrikePrivateIcon, PpcTrikeSharedIcon } from './PpcTrikeIcons';
import { ProjectCredits } from './ProjectCredits';

interface FareCalculatorViewProps {
  pickup: SelectedPoint | null;
  dropoff: SelectedPoint | null;
  activePinMode: 'pickup' | 'dropoff';
  routeCoordinates: [number, number][];
  highwayAdvisory: HighwayAdvisory | null;
  activeHighwayAdvisory: HighwayAdvisory | null;
  trikeDetour: TrikeDetourRoute | null;
  useTrikeDetour: boolean;
  routeSource: 'osrm' | 'offline-estimate' | null;
  durationMin: number | null;
  isRouting: boolean;
  fareResult: FareCalculationResult | null;
  riderCategory: RiderCategory;
  tripType: TripType;
  passengers: number;
  selectedBracketId: GasBracketId;
  fuelConfig: FuelConfig;
  language: AppLanguage;
  onSelectLandmark: (kind: 'pickup' | 'dropoff', lm: Landmark | null) => void;
  onSelectPlace: (kind: 'pickup' | 'dropoff', place: PlaceSearchResult) => void;
  onSwapRoute: () => void;
  onClearRoute: () => void;
  onClearPoint: (kind: 'pickup' | 'dropoff') => void;
  onReplacePoint: (kind: 'pickup' | 'dropoff') => void;
  onMapSelectPoint: (point: LatLngPoint) => void;
  onPinModeChange: (mode: 'pickup' | 'dropoff') => void;
  onOutOfBoundsAttempt: () => void;
  onUseMyLocation: () => void;
  onRiderCategoryChange: (cat: RiderCategory) => void;
  onTripTypeChange: (type: TripType) => void;
  onPassengersChange: (count: number) => void;
  onBracketChange: (id: GasBracketId) => void;
  onToggleTrikeDetour: () => void;
  onOpenTariff: () => void;
  onOpenJeepneyRoutes: () => void;
}

const QUICK_LANDMARK_IDS = [
  'robinsons-palawan',
  'malvar-sm',
  'baywalk',
  'pps-airport',
  'psu-main',
  'san-jose-new-market',
] as const;

const QUICK_LANDMARK_SHORT_LABELS: Record<string, string> = {
  'robinsons-palawan': 'Robinsons Palawan',
  'malvar-sm': 'SM City PPC',
  baywalk: 'Baywalk',
  'pps-airport': 'PPS Airport',
  'psu-main': 'PSU Main',
  'san-jose-new-market': 'San Jose Terminal',
};

export function FareCalculatorView({
  pickup,
  dropoff,
  activePinMode,
  routeCoordinates,
  highwayAdvisory,
  activeHighwayAdvisory,
  trikeDetour,
  useTrikeDetour,
  routeSource,
  durationMin,
  isRouting,
  fareResult,
  riderCategory,
  tripType,
  passengers,
  selectedBracketId,
  fuelConfig,
  language,
  onSelectLandmark,
  onSelectPlace,
  onSwapRoute,
  onClearRoute,
  onClearPoint,
  onReplacePoint,
  onMapSelectPoint,
  onPinModeChange,
  onOutOfBoundsAttempt,
  onUseMyLocation,
  onRiderCategoryChange,
  onTripTypeChange,
  onPassengersChange,
  onBracketChange,
  onToggleTrikeDetour,
  onOpenTariff,
  onOpenJeepneyRoutes,
}: FareCalculatorViewProps) {
  const isTaglish = language === 'taglish';

  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [swapSpin, setSwapSpin] = useState(false);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  // Smooth swipe / drag state for mobile bottom sheet (supports both touch & mouse pointer drag)
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const dragStartYRef = useRef<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const contentTouchStartYRef = useRef<number | null>(null);

  const quickLandmarks = QUICK_LANDMARK_IDS.map((id) =>
    PPC_LANDMARKS.find((l) => l.id === id)
  ).filter((l): l is Landmark => Boolean(l));

  const isCustomBracket = selectedBracketId !== fuelConfig.activeBracketId;
  const hasAnyPoint = Boolean(pickup || dropoff);

  const sharedLabel = isTaglish ? 'Shared (Pasakay)' : 'Shared Ride';
  const specialLabel = isTaglish ? 'Special / Pakyaw' : 'Private / Chartered Ride';
  const specialSubLabel = isTaglish
    ? 'Arkila ng buong trike · Magtanong muna bago sumakay'
    : 'Private tricycle charter · Agree on fare before boarding';

  const handleSwap = () => {
    if (!pickup && !dropoff) return;
    setSwapSpin((s) => !s);
    onSwapRoute();
  };

  const handleReplacePoint = (kind: 'pickup' | 'dropoff') => {
    setMobileSheetExpanded(false);
    onReplacePoint(kind);
  };

  const handleCopyQuote = async () => {
    if (!fareResult || !pickup || !dropoff) return;
    const totalText =
      tripType === 'shared'
        ? formatPhp(fareResult.totalSharedPhp)
        : `₱${fareResult.specialEstimateMinPhp}–₱${fareResult.specialEstimateMaxPhp} (${isTaglish ? 'Special est.' : 'Private charter est.'})`;
    const summary = `ppc trike. (${ORDINANCE_1185.title})\nPick-up: ${pickup.label}\nDrop-off: ${dropoff.label}\nDistance: ${fareResult.rawDistanceKm.toFixed(2)} km (billed ${fareResult.billableKm} km)\nGas Bracket: ${fareResult.bracket.label}\nEstimated Fare: ${totalText}`;

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked
    }
  };

  // Pointer-based swipe on drag handle / header bar (works on mobile touch & desktop drag)
  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-no-drag="true"]')) return;
    dragStartYRef.current = e.clientY;
    setDragOffsetY(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return;
    const delta = e.clientY - dragStartYRef.current;
    // Directional rubber-band resistance: smooth toward target state, subtle resist opposite way
    const clamped = mobileSheetExpanded
      ? Math.max(-16, Math.min(120, delta))
      : Math.max(-96, Math.min(14, delta));
    setDragOffsetY(clamped);
  };

  const handleHeaderPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return;
    const delta = e.clientY - dragStartYRef.current;
    dragStartYRef.current = null;
    setDragOffsetY(0);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (delta < -26) {
      setMobileSheetExpanded(true);
    } else if (delta > 26) {
      setMobileSheetExpanded(false);
    }
  };

  // Also allow swiping up/down from the sheet body when at scroll top (or collapsed)
  const handleContentTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('input, select, button')) return;
    contentTouchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleContentTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (contentTouchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? contentTouchStartYRef.current;
    const delta = endY - contentTouchStartYRef.current;
    contentTouchStartYRef.current = null;

    const atTop = (scrollContainerRef.current?.scrollTop ?? 0) <= 2;
    if (!mobileSheetExpanded && delta < -32) {
      setMobileSheetExpanded(true);
    } else if (mobileSheetExpanded && atTop && delta > 36) {
      setMobileSheetExpanded(false);
    }
  };

  /** Reusable calculator internals rendered cleanly in both Mobile Expanded Sheet & Desktop Card */
  const renderExpandedDetails = (isMobileContext: boolean) => (
    <>
      {/* Regular vs 20% Discount Segmented Control */}
      <div
        className="surface-inner grid grid-cols-2 gap-1 p-1"
        role="group"
        aria-label="Passenger type"
      >
        <button
          type="button"
          onClick={() => onRiderCategoryChange('regular')}
          className="min-h-[40px] rounded-[10px] px-2.5 text-xs font-semibold transition"
          style={
            riderCategory === 'regular'
              ? {
                  background: 'var(--accent-primary)',
                  color: 'var(--accent-primary-ink)',
                }
              : { color: 'var(--ink-secondary)' }
          }
        >
          Regular
        </button>
        <button
          type="button"
          onClick={() => onRiderCategoryChange('discounted')}
          className="min-h-[40px] rounded-[10px] px-2.5 text-xs font-semibold transition"
          style={
            riderCategory === 'discounted'
              ? {
                  background: 'var(--accent-primary)',
                  color: 'var(--accent-primary-ink)',
                }
              : { color: 'var(--ink-secondary)' }
          }
        >
          Student / Sr / PWD (−20%)
        </button>
      </div>

      {/* Compact Passengers + Active Gas Bracket Strip */}
      <div className="grid grid-cols-12 gap-2">
        <div className="col-span-5 flex items-center justify-between rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1.5">
          <span className="text-xs font-medium text-[var(--ink-secondary)]">Pax:</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Decrease passengers"
              disabled={passengers <= 1 || tripType === 'special'}
              onClick={() => onPassengersChange(Math.max(1, passengers - 1))}
              className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--bg-subtle)] text-sm font-bold text-[var(--ink-primary)] disabled:opacity-40"
            >
              −
            </button>
            <span className="matrix-num w-4 text-center text-xs text-[var(--ink-primary)]">
              {passengers}
            </span>
            <button
              type="button"
              aria-label="Increase passengers"
              disabled={passengers >= 6 || tripType === 'special'}
              onClick={() => onPassengersChange(Math.min(6, passengers + 1))}
              className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--bg-subtle)] text-sm font-bold text-[var(--ink-primary)] disabled:opacity-40"
            >
              +
            </button>
          </div>
        </div>

        <div className="col-span-7 flex items-center gap-1.5 rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5">
          <Fuel className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" />
          <select
            aria-label="Gasoline price bracket"
            value={selectedBracketId}
            onChange={(e) => onBracketChange(e.target.value as GasBracketId)}
            className="h-10 w-full truncate bg-transparent py-1 text-xs leading-normal font-semibold text-[var(--ink-primary)] focus:outline-none"
          >
            {GAS_BRACKETS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.shortLabel}/L · Min ₱{b.minFarePhp}
                {b.id === fuelConfig.activeBracketId ? ' ★' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Fare Output */}
      <div className="space-y-2" aria-live="polite">
        {isRouting ? (
          <div className="rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] py-6 text-center text-xs font-semibold text-[var(--ink-secondary)]">
            {isTaglish
              ? 'Kinakalkula ang ruta sa Puerto Princesa…'
              : 'Calculating Puerto Princesa road route…'}
          </div>
        ) : !fareResult ? (
          <div className="rounded-[14px] border border-dashed border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-4 py-5 text-center">
            <p className="text-xs font-bold text-[var(--ink-primary)]">
              {isTaglish ? 'Pumili ng Sakayan at Babaan' : 'Choose a Pick-up and Drop-off'}
            </p>
            <p className="mt-1 text-[11px] text-[var(--ink-secondary)]">
              {isTaglish
                ? 'Mag-type ng lugar sa itaas, pumili ng quick landmark sa ibaba, o mag-tap sa mapa.'
                : 'Search any place above, tap a quick landmark below, or tap directly on the Puerto Princesa map.'}
            </p>
          </div>
        ) : (
          <>
            {/* Card 1: Shared Ride */}
            <button
              type="button"
              onClick={() => onTripTypeChange('shared')}
              className="w-full rounded-[14px] border p-3.5 text-left transition"
              style={
                tripType === 'shared'
                  ? {
                      borderColor: 'var(--accent-primary)',
                      background: 'var(--accent-primary-soft)',
                      boxShadow: 'inset 0 0 0 1px var(--accent-primary)',
                    }
                  : {
                      borderColor: 'var(--border-hairline)',
                      background: 'var(--bg-elevated)',
                    }
              }
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                    style={{
                      background: 'var(--accent-primary)',
                      color: 'var(--accent-primary-ink)',
                    }}
                  >
                    <PpcTrikeSharedIcon className="h-[18px] w-[18px]" />
                  </span>
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-[var(--ink-primary)]">
                      {sharedLabel}
                    </div>
                    <div className="text-[11px] font-medium text-[var(--ink-secondary)]">
                      <span className="matrix-num text-[11px] text-[var(--ink-primary)]">
                        {fareResult.rawDistanceKm.toFixed(2)} km
                      </span>{' '}
                      · Billed {fareResult.billableKm} km
                      {durationMin ? ` · ~${durationMin} min` : ''} · Ord. 1185
                    </div>
                    <div className="text-[11px] text-[var(--ink-secondary)]">
                      {fareResult.breakdownText}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="fare-total text-[var(--ink-primary)]">
                    {formatPhp(fareResult.totalSharedPhp)}
                  </div>
                  <div className="matrix-num text-[11px] text-[var(--ink-secondary)]">
                    {formatPhp(fareResult.activePerPassengerPhp)} / person
                  </div>
                </div>
              </div>
            </button>

            {/* Card 2: Private / Chartered Ride */}
            <button
              type="button"
              onClick={() => onTripTypeChange('special')}
              className="w-full rounded-[14px] border p-3.5 text-left transition"
              style={
                tripType === 'special'
                  ? {
                      borderColor: 'var(--accent-primary)',
                      background: 'var(--accent-primary-soft)',
                      boxShadow: 'inset 0 0 0 1px var(--accent-primary)',
                    }
                  : {
                      borderColor: 'var(--border-hairline)',
                      background: 'var(--bg-elevated)',
                    }
              }
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
                    <PpcTrikePrivateIcon className="h-[18px] w-[18px]" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-[var(--ink-primary)]">
                      {specialLabel}
                    </div>
                    <div className="text-[11px] text-[var(--ink-secondary)]">
                      {specialSubLabel}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="matrix-num text-sm font-extrabold text-[var(--ink-primary)]">
                    ₱{fareResult.specialEstimateMinPhp}–₱{fareResult.specialEstimateMaxPhp} est.
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)]">Negotiable</div>
                </div>
              </div>
            </button>

            {/* National Highway Tricycle Ban Alert (Subtle Translucent Red Alert — DILG MC 2020-036) */}
            {highwayAdvisory?.hasRestrictedHighway && (
              <div
                role="alert"
                className="rounded-[14px] border p-3 text-left"
                style={{
                  background: 'var(--alert-bg)',
                  borderColor: 'var(--alert-border)',
                  color: 'var(--alert-ink)',
                }}
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-extrabold">
                        {useTrikeDetour && trikeDetour
                          ? isTaglish
                            ? 'Tinatayang Side-Road Detour ng Trike'
                            : 'Likely Trike Side-Road Detour'
                          : isTaglish
                            ? 'Bawal ang Trike sa National Highway'
                            : 'National Highway — No Commuter Trikes'}
                      </span>
                      <span
                        className="rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide"
                        style={{ borderColor: 'var(--alert-border)' }}
                      >
                        DILG MC 2020-036
                      </span>
                    </div>

                    {useTrikeDetour && trikeDetour ? (
                      <p className="text-[11px] leading-snug" style={{ color: 'var(--alert-sub)' }}>
                        {isTaglish ? (
                          <>
                            Posibleng daan ng trike via{' '}
                            <strong>{trikeDetour.viaRoads.join(' → ') || 'inner side roads'}</strong>{' '}
                            (~{trikeDetour.distanceKm} km). <strong>Paalala:</strong> Maaaring ibang
                            loobang kalsada ang daanan ng driver at maaaring mas mataas sa normal na
                            pasahe ang singilin.
                          </>
                        ) : (
                          <>
                            Estimated inner-road route via{' '}
                            <strong>{trikeDetour.viaRoads.join(' → ') || 'secondary streets'}</strong>{' '}
                            (~{trikeDetour.distanceKm} km). <strong>Disclaimer:</strong> Drivers may
                            or may not take this side road and may charge more than standard shared
                            fares.
                          </>
                        )}
                      </p>
                    ) : (
                      <p className="text-[11px] leading-snug" style={{ color: 'var(--alert-sub)' }}>
                        {isTaglish ? (
                          <>
                            Dumadaan ito sa{' '}
                            <strong>{highwayAdvisory.restrictedRoadNames.join(' & ')}</strong> (~
                            {highwayAdvisory.restrictedDistanceKm} km). Sumakay ng{' '}
                            <strong>Multicab o Jeepney</strong> (₱13–₱15), o i-preview ang posibleng
                            side-road detour ng tricycle.
                          </>
                        ) : (
                          <>
                            This path uses{' '}
                            <strong>{highwayAdvisory.restrictedRoadNames.join(' & ')}</strong> (~
                            {highwayAdvisory.restrictedDistanceKm} km), where commuter tricycles
                            cannot cruise. Take a <strong>Multicab or Jeepney</strong> (~₱13–₱15),
                            or preview a likely inner side-road detour.
                          </>
                        )}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={onOpenJeepneyRoutes}
                        className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-bold transition hover:opacity-90"
                        style={{
                          background: 'var(--alert-btn-bg)',
                          color: 'var(--alert-btn-ink)',
                        }}
                      >
                        <Bus className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {isTaglish
                            ? 'Multicab / Jeep Route'
                            : 'See Multicab / Jeepney Route'}
                        </span>
                        <ArrowRight className="h-3 w-3 shrink-0" />
                      </button>

                      {trikeDetour && (
                        <button
                          type="button"
                          onClick={onToggleTrikeDetour}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border bg-[var(--bg-elevated)] px-2.5 text-[11px] font-bold transition hover:opacity-90"
                          style={{
                            borderColor: 'var(--alert-border)',
                            color: 'var(--alert-ink)',
                          }}
                        >
                          {useTrikeDetour
                            ? isTaglish
                              ? 'Balik sa Main Road'
                              : 'Show Main Highway'
                            : isTaglish
                              ? `Trike Detour (~${trikeDetour.distanceKm} km)`
                              : `Trike Side-Road (~${trikeDetour.distanceKm} km)`}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Primary Actions — Clearly Clickable Modal Trigger + Copy Button */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={!fareResult}
          onClick={() => setBreakdownOpen(true)}
          className="tap-target inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-bold text-[var(--ink-primary)] shadow-xs transition hover:border-[var(--accent-primary)] hover:bg-[var(--bg-subtle)] active:scale-[0.98] disabled:opacity-35"
        >
          <ReceiptText className="h-3.5 w-3.5 shrink-0" />
          <span>{isTaglish ? 'Detalye ng pasahe' : 'See breakdown'}</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" />
        </button>
        <button
          type="button"
          disabled={!fareResult}
          onClick={handleCopyQuote}
          className="tap-target inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--ink-primary)] shadow-xs transition hover:border-[var(--accent-primary)] hover:bg-[var(--bg-subtle)] active:scale-[0.98] disabled:opacity-35"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 shrink-0" />
              <span>{isTaglish ? 'Nakopya na' : 'Quote copied'}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 shrink-0" />
              <span>{isTaglish ? 'Kopyahin' : 'Copy fare quote'}</span>
            </>
          )}
        </button>
      </div>

      {/* Quick Landmarks */}
      <div className="border-t border-[var(--border-hairline)] pt-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] font-bold tracking-wider uppercase text-[var(--ink-secondary)]">
            Quick Landmarks (Sets {activePinMode === 'pickup' ? 'Pick-up' : 'Drop-off'})
          </span>
          <button
            type="button"
            onClick={onOpenTariff}
            className="text-[11px] font-semibold text-[var(--ink-primary)] hover:underline"
          >
            Ord. 1185 table →
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {quickLandmarks.map((lm) => (
            <button
              key={lm.id}
              type="button"
              onClick={() => onSelectLandmark(activePinMode, lm)}
              className="flex min-h-[36px] items-center gap-1.5 truncate rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-left text-[11px] font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
            >
              <MapPin className="h-3 w-3 shrink-0 text-[var(--ink-secondary)]" />
              <span className="truncate">
                {QUICK_LANDMARK_SHORT_LABELS[lm.id] ?? lm.name.split(' (')[0].split(' /')[0]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Expanded Sheet Fuel Monitor Card (Desktop shows it on map upper-right) */}
      {isMobileContext && (
        <div className="rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 text-[11px] text-[var(--ink-secondary)]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wide text-[var(--ink-primary)]">
              <Fuel className="h-3.5 w-3.5" />
              PPC Fuel Monitor
            </span>
            <a
              href={fuelConfig.doeObserved.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 font-semibold text-[var(--ink-primary)] underline"
            >
              DOE IV-B
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="matrix-num text-xs font-extrabold text-[var(--ink-primary)]">
              ₱{fuelConfig.doeObserved.gasolineMinPhp.toFixed(2)} – ₱
              {fuelConfig.doeObserved.gasolineMaxPhp.toFixed(2)}/L
            </span>
            {fuelConfig.doeObserved.commonPricePhp && (
              <span className="matrix-num text-[11px]">
                Common ₱{fuelConfig.doeObserved.commonPricePhp.toFixed(2)}
              </span>
            )}
          </div>
          <p className="mt-1 text-[10px] leading-snug">
            Not updated daily — adjusts weekly every Tuesday (6 AM) via DOE Region IV-B monitoring.
          </p>
        </div>
      )}

      <ProjectCredits compact />
    </>
  );

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      {/* Full-Bleed Interactive Map Layer (Booking-App Style on Both Mobile & Desktop) */}
      <div className="absolute inset-0 h-full w-full">
        <PpcMap
          pickup={pickup}
          dropoff={dropoff}
          activePinMode={activePinMode}
          routeCoordinates={routeCoordinates}
          restrictedSegments={activeHighwayAdvisory?.restrictedSegments ?? []}
          showingDetour={useTrikeDetour}
          routeSource={routeSource}
          fuelConfig={fuelConfig}
          selectedBracketId={selectedBracketId}
          mobileSheetExpanded={mobileSheetExpanded}
          hasFareResult={Boolean(fareResult)}
          hasHighwayStrip={Boolean(fareResult && highwayAdvisory?.hasRestrictedHighway)}
          onMapSelectPoint={onMapSelectPoint}
          onPinModeChange={onPinModeChange}
          onOutOfBoundsAttempt={onOutOfBoundsAttempt}
          onUseMyLocation={onUseMyLocation}
        />
      </div>

      {/* MOBILE SWIPEABLE BOOKING-APP BOTTOM SHEET (< 1024px) */}
      <section
        aria-label="Mobile Tricycle Fare Booking Sheet"
        className="booking-sheet-shadow fixed inset-x-0 z-[500] flex flex-col rounded-t-[22px] border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)] after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-40 after:bg-[var(--bg-elevated)] lg:hidden"
        style={{
          bottom: 'calc(61px + var(--safe-b))',
          maxHeight: mobileSheetExpanded
            ? 'calc(100dvh - 138px - var(--safe-b))'
            : fareResult
              ? highwayAdvisory?.hasRestrictedHighway
                ? '252px'
                : '214px'
              : '156px',
          transform: dragOffsetY ? `translateY(${dragOffsetY}px)` : undefined,
          transitionProperty: dragOffsetY ? 'none' : 'max-height, transform',
          transitionDuration: '260ms',
          transitionTimingFunction: 'var(--ease-out)',
        }}
      >
        {/* Swipeable Drag Handle + Header Bar (Touch & Pointer Drag) */}
        <div
          onPointerDown={handleHeaderPointerDown}
          onPointerMove={handleHeaderPointerMove}
          onPointerUp={handleHeaderPointerUp}
          onPointerCancel={handleHeaderPointerUp}
          className="shrink-0 cursor-grab touch-none px-3.5 pt-2 pb-1.5 select-none active:cursor-grabbing"
        >
          <button
            type="button"
            onClick={() => setMobileSheetExpanded((v) => !v)}
            aria-expanded={mobileSheetExpanded}
            aria-label={mobileSheetExpanded ? 'Collapse fare calculator' : 'Expand fare options'}
            className="mx-auto mb-1.5 flex w-full flex-col items-center focus:outline-none"
          >
            <span className="h-1 w-10 rounded-full bg-[var(--border-hairline)]" />
          </button>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              {isRouting ? (
                <div className="text-sm font-extrabold text-[var(--ink-primary)]">
                  {isTaglish ? 'Kinakalkula ang ruta…' : 'Calculating route…'}
                </div>
              ) : fareResult ? (
                <div className="flex items-baseline gap-2">
                  <span className="matrix-num text-lg font-extrabold tracking-tight text-[var(--ink-primary)]">
                    {tripType === 'shared'
                      ? formatPhp(fareResult.totalSharedPhp)
                      : `₱${fareResult.specialEstimateMinPhp}–₱${fareResult.specialEstimateMaxPhp}`}
                  </span>
                  <span className="truncate text-[11px] font-semibold text-[var(--ink-secondary)]">
                    {tripType === 'shared' ? 'Shared' : isTaglish ? 'Special' : 'Charter'} ·{' '}
                    {fareResult.rawDistanceKm.toFixed(1)} km · {fareResult.billableKm} km
                  </span>
                </div>
              ) : (
                <h2 className="text-sm font-extrabold tracking-tight text-[var(--ink-primary)]">
                  {isTaglish ? 'Saan ka pupunta?' : 'Where to?'}
                </h2>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {hasAnyPoint && (
                <button
                  type="button"
                  data-no-drag="true"
                  onClick={onClearRoute}
                  aria-label={isTaglish ? 'I-clear ang mapa at pins' : 'Clear map pins'}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 text-[11px] font-bold text-[var(--ink-primary)] transition active:scale-95"
                >
                  <X className="h-3 w-3 shrink-0" />
                  <span>Clear</span>
                </button>
              )}
              <button
                type="button"
                data-no-drag="true"
                onClick={() => setMobileSheetExpanded((v) => !v)}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 text-[11px] font-semibold text-[var(--ink-primary)]"
              >
                {mobileSheetExpanded ? (
                  <>
                    <span>Map</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    <span>{fareResult ? 'Details' : 'Options'}</span>
                    <ChevronUp className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Sheet Content (also swipeable when collapsed or scrolled to top) */}
        <div
          ref={scrollContainerRef}
          onTouchStart={handleContentTouchStart}
          onTouchEnd={handleContentTouchEnd}
          className={`thin-scroll flex-1 space-y-2 px-3.5 pb-2.5 ${
            mobileSheetExpanded ? 'overflow-y-auto overscroll-contain pb-4' : 'overflow-visible'
          }`}
        >
          {/* Booking-Style Connected Searchable Pick-up & Drop-off Box */}
          <div className="relative rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/65 p-2">
            <div className="flex items-stretch gap-2">
              {/* Vertical A -> B Track Indicator */}
              <div className="flex flex-col items-center py-2.5" aria-hidden="true">
                <span
                  className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold"
                  style={
                    pickup
                      ? {
                          background: 'var(--accent-primary)',
                          color: 'var(--accent-primary-ink)',
                        }
                      : {
                          border: '2px solid var(--ink-secondary)',
                          background: 'var(--bg-elevated)',
                        }
                  }
                >
                  {pickup ? 'A' : ''}
                </span>
                <span className="my-1 w-px flex-1 border-l border-dashed border-[var(--ink-secondary)]/45" />
                <span
                  className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold"
                  style={
                    dropoff
                      ? {
                          border: '2px solid var(--accent-primary)',
                          background: 'var(--bg-elevated)',
                          color: 'var(--ink-primary)',
                        }
                      : {
                          border: '2px solid var(--ink-secondary)',
                          background: 'var(--bg-elevated)',
                        }
                  }
                >
                  {dropoff ? 'B' : ''}
                </span>
              </div>

              {/* Searchable Pick-up & Drop-off Inputs */}
              <div className="min-w-0 flex-1 space-y-1.5 pr-8">
                <div className="flex items-center gap-1">
                  <PlaceSearchInput
                    ariaLabel="Mobile Pick-up"
                    valueLabel={pickup?.label ?? ''}
                    placeholder={
                      isTaglish ? 'Maghanap ng sakayan…' : 'Search pick-up place…'
                    }
                    language={language}
                    size={mobileSheetExpanded ? 'compact' : 'xs'}
                    dropdownDirection={mobileSheetExpanded ? 'down' : 'up'}
                    onSelectPlace={(p) => onSelectPlace('pickup', p)}
                    onClear={() => onClearPoint('pickup')}
                  />
                  {pickup && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleReplacePoint('pickup')}
                        aria-label="Replace Pick-up on map"
                        title="Replace Pick-up on map"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onClearPoint('pickup')}
                        aria-label="Delete Pick-up point A"
                        title="Delete Pick-up"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <PlaceSearchInput
                    ariaLabel="Mobile Drop-off"
                    valueLabel={dropoff?.label ?? ''}
                    placeholder={
                      isTaglish ? 'Maghanap ng babaan…' : 'Search drop-off place…'
                    }
                    language={language}
                    size={mobileSheetExpanded ? 'compact' : 'xs'}
                    dropdownDirection={mobileSheetExpanded ? 'down' : 'up'}
                    onSelectPlace={(p) => onSelectPlace('dropoff', p)}
                    onClear={() => onClearPoint('dropoff')}
                  />
                  {dropoff && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleReplacePoint('dropoff')}
                        aria-label="Replace Drop-off on map"
                        title="Replace Drop-off on map"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onClearPoint('dropoff')}
                        aria-label="Delete Drop-off point B"
                        title="Delete Drop-off"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSwap}
              disabled={!hasAnyPoint}
              aria-label="Swap pick-up and drop-off"
              className="absolute top-1/2 right-1.5 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-xs disabled:opacity-35"
            >
              <ArrowUpDown
                className="h-3.5 w-3.5 transition-transform duration-200"
                style={{ transform: swapSpin ? 'rotate(180deg)' : 'rotate(0deg)' }}
              />
            </button>
          </div>

          {/* Peek Footer Strip (only when fare is calculated; empty state maximizes map view) */}
          {!mobileSheetExpanded && fareResult && (
            <div className="space-y-1.5 pt-0.5">
              {highwayAdvisory?.hasRestrictedHighway && (
                <button
                  type="button"
                  onClick={onOpenJeepneyRoutes}
                  className="flex min-h-[32px] w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-1 text-left text-[11px] font-bold"
                  style={{
                    background: 'var(--alert-bg)',
                    borderColor: 'var(--alert-border)',
                    color: 'var(--alert-ink)',
                  }}
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {useTrikeDetour
                        ? isTaglish
                          ? 'Side-road detour · Tingnan ang Jeep/Cab'
                          : 'Side-road detour · Or take Jeep/Cab'
                        : isTaglish
                          ? 'National Hwy · Mas ok ang Multicab/Jeep'
                          : 'National Hwy · Jeep / Multicab advised'}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-0.5 underline">
                    Routes <ArrowRight className="h-3 w-3" />
                  </span>
                </button>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBreakdownOpen(true)}
                  className="flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 text-xs font-bold text-[var(--ink-primary)] shadow-xs transition hover:border-[var(--accent-primary)] active:scale-[0.98]"
                >
                  <ReceiptText className="h-3.5 w-3.5 shrink-0" />
                  <span>{isTaglish ? 'Detalye' : 'See breakdown'}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileSheetExpanded(true)}
                  className="flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 text-xs font-semibold text-[var(--ink-primary)] active:scale-[0.98]"
                >
                  <span>Pax &amp; Options</span>
                  <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" />
                </button>
              </div>
            </div>
          )}

          {/* Full Calculator Options (when Expanded) */}
          {mobileSheetExpanded && (
            <div className="space-y-3.5 pt-1">
              {isCustomBracket && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onBracketChange(fuelConfig.activeBracketId)}
                    className="text-xs font-semibold text-[var(--ink-primary)] underline"
                  >
                    Reset gas bracket
                  </button>
                </div>
              )}
              {renderExpandedDetails(true)}
            </div>
          )}
        </div>
      </section>

      {/* DESKTOP FLOATING LEFT FARE CALCULATOR CARD (>= 1024px) */}
      <aside
        aria-label="Tricycle Fare Calculator"
        className="thin-scroll relative z-[500] hidden lg:pointer-events-auto lg:mt-[82px] lg:ml-4 lg:block lg:max-h-[calc(100dvh-98px)] lg:w-[412px] lg:overflow-y-auto"
      >
        <div className="surface-float space-y-3.5 p-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-[var(--ink-primary)]">
                Fare Calculator
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                {isTaglish
                  ? 'Opisyal na pasahe sa tricycle sa Puerto Princesa (Ord. 1185)'
                  : 'Puerto Princesa City tricycle rates under Ord. 1185'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {hasAnyPoint && (
                <button
                  type="button"
                  onClick={onClearRoute}
                  className="text-xs font-semibold text-[var(--ink-secondary)] underline hover:text-[var(--ink-primary)]"
                >
                  Clear
                </button>
              )}
              {isCustomBracket && (
                <button
                  type="button"
                  onClick={() => onBracketChange(fuelConfig.activeBracketId)}
                  className="text-xs font-semibold text-[var(--ink-primary)] underline"
                >
                  Reset gas
                </button>
              )}
            </div>
          </div>

          {/* Searchable Pick-up & Drop-off Inputs with Dedicated Non-Overlapping Swap Row */}
          <div className="space-y-2">
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label
                  htmlFor="pickup-search"
                  className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  {pickup && (
                    <span
                      className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold"
                      style={{
                        background: 'var(--accent-primary)',
                        color: 'var(--accent-primary-ink)',
                      }}
                    >
                      A
                    </span>
                  )}
                  <span>{isTaglish ? 'Sakayan (Pick-up)' : 'Pick-up'}</span>
                </label>

                {pickup && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleReplacePoint('pickup')}
                      title="Replace Pick-up on map"
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
                    >
                      <RefreshCw className="h-2.5 w-2.5" />
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => onClearPoint('pickup')}
                      aria-label="Delete Pick-up point A"
                      title="Delete Pick-up (A)"
                      className="inline-flex h-5 w-5 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--ink-primary)]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>

              <PlaceSearchInput
                id="pickup-search"
                ariaLabel="Pick-up"
                valueLabel={pickup?.label ?? ''}
                placeholder={
                  isTaglish
                    ? 'Maghanap ng sakayan (hal. Robinsons, SM, Rizal Ave)…'
                    : 'Search pick-up place (e.g. Airport, Robinsons, SM)…'
                }
                language={language}
                onSelectPlace={(p) => onSelectPlace('pickup', p)}
                onClear={() => onClearPoint('pickup')}
              />
            </div>

            {/* Clean Centered Swap Divider — Never Overlaps Replace / Delete */}
            <div className="flex items-center gap-2 py-0.5">
              <div className="h-px flex-1 bg-[var(--border-hairline)]" />
              <button
                type="button"
                onClick={handleSwap}
                disabled={!hasAnyPoint}
                aria-label="Swap pick-up and drop-off"
                title="Swap pick-up and drop-off"
                className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-[11px] font-semibold text-[var(--ink-primary)] shadow-2xs transition hover:border-[var(--accent-primary)] disabled:opacity-35"
              >
                <ArrowUpDown
                  className="h-3 w-3 transition-transform duration-200"
                  style={{ transform: swapSpin ? 'rotate(180deg)' : 'rotate(0deg)' }}
                />
                <span>{isTaglish ? 'Pagpalitin A ↔ B' : 'Swap A ↔ B'}</span>
              </button>
              <div className="h-px flex-1 bg-[var(--border-hairline)]" />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label
                  htmlFor="dropoff-search"
                  className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  {dropoff && (
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border-2 border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[10px] font-bold text-[var(--ink-primary)]">
                      B
                    </span>
                  )}
                  <span>{isTaglish ? 'Babaan (Drop-off)' : 'Drop-off'}</span>
                </label>

                {dropoff && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleReplacePoint('dropoff')}
                      title="Replace Drop-off on map"
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
                    >
                      <RefreshCw className="h-2.5 w-2.5" />
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => onClearPoint('dropoff')}
                      aria-label="Delete Drop-off point B"
                      title="Delete Drop-off (B)"
                      className="inline-flex h-5 w-5 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--ink-primary)]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>

              <PlaceSearchInput
                id="dropoff-search"
                ariaLabel="Drop-off"
                valueLabel={dropoff?.label ?? ''}
                placeholder={
                  isTaglish
                    ? 'Maghanap ng babaan (hal. Libis, Baywalk, PSU)…'
                    : 'Search drop-off place (e.g. Baywalk, Libis, PSU)…'
                }
                language={language}
                onSelectPlace={(p) => onSelectPlace('dropoff', p)}
                onClear={() => onClearPoint('dropoff')}
              />
            </div>
          </div>

          {renderExpandedDetails(false)}
        </div>
      </aside>

      <FareBreakdownDialog
        open={breakdownOpen}
        onClose={() => setBreakdownOpen(false)}
        fareResult={fareResult}
        pickupLabel={pickup?.label ?? 'Pick-up'}
        dropoffLabel={dropoff?.label ?? 'Drop-off'}
        riderCategory={riderCategory}
        tripType={tripType}
        passengers={passengers}
        routeSource={routeSource}
        highwayAdvisory={highwayAdvisory}
        isSideRoadDetour={useTrikeDetour}
        language={language}
      />
    </div>
  );
}
