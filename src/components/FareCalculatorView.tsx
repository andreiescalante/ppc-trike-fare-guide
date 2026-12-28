import { useRef, useState } from 'react';
import {
  ArrowUpDown,
  CarFront,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Fuel,
  MapPin,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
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
import { FareBreakdownDialog } from './FareBreakdownDialog';
import { PpcMap, type SelectedPoint } from './PpcMap';
import { ProjectCredits } from './ProjectCredits';

interface FareCalculatorViewProps {
  pickup: SelectedPoint | null;
  dropoff: SelectedPoint | null;
  activePinMode: 'pickup' | 'dropoff';
  routeCoordinates: [number, number][];
  routeSource: 'osrm' | 'offline-estimate' | null;
  durationMin: number | null;
  isRouting: boolean;
  fareResult: FareCalculationResult | null;
  riderCategory: RiderCategory;
  tripType: TripType;
  passengers: number;
  selectedBracketId: GasBracketId;
  fuelConfig: FuelConfig;
  onSelectLandmark: (kind: 'pickup' | 'dropoff', lm: Landmark | null) => void;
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
  onOpenTariff: () => void;
}

const QUICK_LANDMARK_IDS = [
  'robinsons-palawan',
  'malvar-sm',
  'baywalk',
  'pps-airport',
  'psu-main',
  'san-jose-new-market',
] as const;

export function FareCalculatorView({
  pickup,
  dropoff,
  activePinMode,
  routeCoordinates,
  routeSource,
  durationMin,
  isRouting,
  fareResult,
  riderCategory,
  tripType,
  passengers,
  selectedBracketId,
  fuelConfig,
  onSelectLandmark,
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
  onOpenTariff,
}: FareCalculatorViewProps) {
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [swapSpin, setSwapSpin] = useState(false);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);
  const touchStartYRef = useRef<number | null>(null);

  const selectedOriginId = !pickup
    ? ''
    : (PPC_LANDMARKS.find((l) => l.name === pickup.label)?.id ?? '__custom__');
  const selectedDestId = !dropoff
    ? ''
    : (PPC_LANDMARKS.find((l) => l.name === dropoff.label)?.id ?? '__custom__');

  const quickLandmarks = QUICK_LANDMARK_IDS.map((id) =>
    PPC_LANDMARKS.find((l) => l.id === id)
  ).filter((l): l is Landmark => Boolean(l));

  const isCustomBracket = selectedBracketId !== fuelConfig.activeBracketId;
  const hasAnyPoint = Boolean(pickup || dropoff);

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
        : `₱${fareResult.specialEstimateMinPhp}–₱${fareResult.specialEstimateMaxPhp} (Special est.)`;
    const summary = `ppc trike. (${ORDINANCE_1185.title})\nPick-up: ${pickup.label}\nDrop-off: ${dropoff.label}\nDistance: ${fareResult.rawDistanceKm.toFixed(2)} km (billed ${fareResult.billableKm} km)\nGas Bracket: ${fareResult.bracket.label}\nEstimated Fare: ${totalText}`;

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked
    }
  };

  const handleHandleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleHandleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const delta = endY - touchStartYRef.current;
    touchStartYRef.current = null;
    if (delta < -28) setMobileSheetExpanded(true);
    else if (delta > 28) setMobileSheetExpanded(false);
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
            Calculating Puerto Princesa road route…
          </div>
        ) : !fareResult ? (
          <div className="rounded-[14px] border border-dashed border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-4 py-5 text-center">
            <p className="text-xs font-bold text-[var(--ink-primary)]">
              Choose a Pick-up and Drop-off
            </p>
            <p className="mt-1 text-[11px] text-[var(--ink-secondary)]">
              Select from the dropdowns, tap a quick landmark below, or tap directly on the Puerto
              Princesa map.
            </p>
          </div>
        ) : (
          <>
            {/* Card 1: Shared (Pasakay) */}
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
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                    style={{
                      background: 'var(--accent-primary)',
                      color: 'var(--accent-primary-ink)',
                    }}
                  >
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-[var(--ink-primary)]">
                      Shared (Pasakay)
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

            {/* Card 2: Special / Pakyaw */}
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
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
                    <CarFront className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-[var(--ink-primary)]">
                      Special / Pakyaw
                    </div>
                    <div className="text-[11px] text-[var(--ink-secondary)]">
                      Chartered ride · Negotiate before boarding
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
          </>
        )}
      </div>

      {/* Primary Actions */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={!fareResult}
          onClick={() => setBreakdownOpen(true)}
          className="tap-target inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-inner)] text-xs font-semibold transition disabled:opacity-35"
          style={{
            background: 'var(--accent-primary)',
            color: 'var(--accent-primary-ink)',
          }}
        >
          <ReceiptText className="h-4 w-4" />
          See breakdown
        </button>
        <button
          type="button"
          disabled={!fareResult}
          onClick={handleCopyQuote}
          className="tap-target inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] disabled:opacity-35"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" />
              Quote copied
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy fare quote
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
              <span className="truncate">{lm.name.split(' (')[0].split(' /')[0]}</span>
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
          routeSource={routeSource}
          fuelConfig={fuelConfig}
          selectedBracketId={selectedBracketId}
          mobileSheetExpanded={mobileSheetExpanded}
          onMapSelectPoint={onMapSelectPoint}
          onPinModeChange={onPinModeChange}
          onOutOfBoundsAttempt={onOutOfBoundsAttempt}
          onUseMyLocation={onUseMyLocation}
        />
      </div>

      {/* MOBILE BOOKING-APP BOTTOM SHEET (< 1024px) */}
      <section
        aria-label="Mobile Tricycle Fare Booking Sheet"
        className="booking-sheet-shadow fixed inset-x-0 z-[500] flex flex-col rounded-t-[24px] border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)] lg:hidden"
        style={{
          bottom: 'calc(61px + var(--safe-b))',
          maxHeight: mobileSheetExpanded
            ? 'calc(100dvh - 138px - var(--safe-b))'
            : '292px',
          transitionProperty: 'max-height',
          transitionDuration: '260ms',
          transitionTimingFunction: 'var(--ease-out)',
        }}
      >
        {/* Drag Handle + Header Bar */}
        <div
          onTouchStart={handleHandleTouchStart}
          onTouchEnd={handleHandleTouchEnd}
          className="shrink-0 px-4 pt-2.5 pb-2"
        >
          <button
            type="button"
            onClick={() => setMobileSheetExpanded((v) => !v)}
            aria-expanded={mobileSheetExpanded}
            aria-label={mobileSheetExpanded ? 'Collapse fare calculator' : 'Expand fare options'}
            className="mx-auto mb-2 flex w-full flex-col items-center focus:outline-none"
          >
            <span className="h-1 w-10 rounded-full bg-[var(--border-hairline)]" />
          </button>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              {isRouting ? (
                <div className="text-sm font-extrabold text-[var(--ink-primary)]">
                  Calculating route…
                </div>
              ) : fareResult ? (
                <div className="flex items-baseline gap-2">
                  <span className="matrix-num text-xl font-extrabold tracking-tight text-[var(--ink-primary)]">
                    {tripType === 'shared'
                      ? formatPhp(fareResult.totalSharedPhp)
                      : `₱${fareResult.specialEstimateMinPhp}–₱${fareResult.specialEstimateMaxPhp}`}
                  </span>
                  <span className="truncate text-[11px] font-semibold text-[var(--ink-secondary)]">
                    {tripType === 'shared' ? 'Shared' : 'Special'} ·{' '}
                    {fareResult.rawDistanceKm.toFixed(1)} km ({fareResult.billableKm} km billed)
                  </span>
                </div>
              ) : (
                <div className="flex items-baseline gap-2">
                  <h2 className="text-[15px] font-extrabold tracking-tight text-[var(--ink-primary)]">
                    Where are you headed?
                  </h2>
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {hasAnyPoint && (
                <button
                  type="button"
                  onClick={onClearRoute}
                  className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileSheetExpanded((v) => !v)}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 text-[11px] font-semibold text-[var(--ink-primary)]"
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

        {/* Scrollable Sheet Content */}
        <div
          className={`thin-scroll flex-1 space-y-3 px-4 pb-3.5 ${
            mobileSheetExpanded ? 'overflow-y-auto overscroll-contain' : 'overflow-hidden'
          }`}
        >
          {/* Booking-Style Connected Pick-up & Drop-off Input Box */}
          <div className="relative rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/65 p-2.5">
            <div className="flex items-stretch gap-2.5">
              {/* Vertical A -> B Track Indicator */}
              <div className="flex flex-col items-center py-3" aria-hidden="true">
                <span
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold"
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
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold"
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

              {/* Pick-up & Drop-off Selectors */}
              <div className="min-w-0 flex-1 space-y-2 pr-8">
                <div className="flex items-center gap-1">
                  <select
                    aria-label="Mobile Pick-up"
                    value={selectedOriginId}
                    onChange={(e) => {
                      const found = PPC_LANDMARKS.find((l) => l.id === e.target.value) ?? null;
                      onSelectLandmark('pickup', found);
                    }}
                    className="h-[42px] min-w-0 flex-1 truncate rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px] leading-tight font-semibold text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  >
                    <option value="">Pick-up point…</option>
                    {selectedOriginId === '__custom__' && pickup && (
                      <option value="__custom__">{pickup.label}</option>
                    )}
                    {PPC_LANDMARKS.map((lm) => (
                      <option key={lm.id} value={lm.id}>
                        {lm.name} ({lm.barangay})
                      </option>
                    ))}
                  </select>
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
                  <select
                    aria-label="Mobile Drop-off"
                    value={selectedDestId}
                    onChange={(e) => {
                      const found = PPC_LANDMARKS.find((l) => l.id === e.target.value) ?? null;
                      onSelectLandmark('dropoff', found);
                    }}
                    className="h-[42px] min-w-0 flex-1 truncate rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px] leading-tight font-semibold text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  >
                    <option value="">Drop-off point…</option>
                    {selectedDestId === '__custom__' && dropoff && (
                      <option value="__custom__">{dropoff.label}</option>
                    )}
                    {PPC_LANDMARKS.map((lm) => (
                      <option key={lm.id} value={lm.id}>
                        {lm.name} ({lm.barangay})
                      </option>
                    ))}
                  </select>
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
              className="absolute top-1/2 right-2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-xs disabled:opacity-35"
            >
              <ArrowUpDown
                className="h-3.5 w-3.5 transition-transform duration-200"
                style={{ transform: swapSpin ? 'rotate(180deg)' : 'rotate(0deg)' }}
              />
            </button>
          </div>

          {/* Peek Footer Strip (when collapsed) */}
          {!mobileSheetExpanded && (
            <>
              {fareResult ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBreakdownOpen(true)}
                    className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold"
                    style={{
                      background: 'var(--accent-primary)',
                      color: 'var(--accent-primary-ink)',
                    }}
                  >
                    <ReceiptText className="h-3.5 w-3.5" />
                    See breakdown
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileSheetExpanded(true)}
                    className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    Pax, Discount &amp; Special
                  </button>
                </div>
              ) : (
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {quickLandmarks.map((lm) => (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() => onSelectLandmark(activePinMode, lm)}
                      className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 text-[11px] font-semibold text-[var(--ink-primary)] active:scale-95"
                    >
                      <MapPin className="h-3 w-3 shrink-0 text-[var(--ink-secondary)]" />
                      <span>{lm.name.split(' (')[0].split(' /')[0]}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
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
                Puerto Princesa City tricycle rates under Ord. 1185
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

          {/* Pick-up & Drop-off Inputs */}
          <div className="relative space-y-2.5">
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label
                  htmlFor="pickup-select"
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
                  <span>Pick-up</span>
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

              <select
                id="pickup-select"
                aria-label="Pick-up"
                value={selectedOriginId}
                onChange={(e) => {
                  const found = PPC_LANDMARKS.find((l) => l.id === e.target.value) ?? null;
                  onSelectLandmark('pickup', found);
                }}
                className="ppc-select w-full rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-[13px] font-semibold text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                <option value="">Select pick-up point…</option>
                {selectedOriginId === '__custom__' && pickup && (
                  <option value="__custom__">{pickup.label}</option>
                )}
                {PPC_LANDMARKS.map((lm) => (
                  <option key={lm.id} value={lm.id}>
                    {lm.name} ({lm.barangay})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleSwap}
              disabled={!hasAnyPoint}
              aria-label="Swap pick-up and drop-off"
              title="Swap pick-up and drop-off"
              className="absolute top-[54px] right-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-sm transition hover:border-[var(--accent-primary)] disabled:opacity-35"
            >
              <ArrowUpDown
                className="h-3.5 w-3.5 transition-transform duration-200"
                style={{ transform: swapSpin ? 'rotate(180deg)' : 'rotate(0deg)' }}
              />
            </button>

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label
                  htmlFor="dropoff-select"
                  className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  {dropoff && (
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border-2 border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[10px] font-bold text-[var(--ink-primary)]">
                      B
                    </span>
                  )}
                  <span>Drop-off</span>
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

              <select
                id="dropoff-select"
                aria-label="Drop-off"
                value={selectedDestId}
                onChange={(e) => {
                  const found = PPC_LANDMARKS.find((l) => l.id === e.target.value) ?? null;
                  onSelectLandmark('dropoff', found);
                }}
                className="ppc-select w-full rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-[13px] font-semibold text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                <option value="">Select drop-off point…</option>
                {selectedDestId === '__custom__' && dropoff && (
                  <option value="__custom__">{dropoff.label}</option>
                )}
                {PPC_LANDMARKS.map((lm) => (
                  <option key={lm.id} value={lm.id}>
                    {lm.name} ({lm.barangay})
                  </option>
                ))}
              </select>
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
      />
    </div>
  );
}
