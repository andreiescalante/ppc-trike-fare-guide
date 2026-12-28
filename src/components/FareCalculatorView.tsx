import { useState } from 'react';
import {
  ArrowUpDown,
  CarFront,
  Check,
  Copy,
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

  return (
    <div className="relative flex flex-col lg:h-dvh lg:w-full lg:overflow-hidden">
      {/* Map Layer */}
      <div className="h-[310px] w-full shrink-0 lg:absolute lg:inset-0 lg:h-full">
        <PpcMap
          pickup={pickup}
          dropoff={dropoff}
          activePinMode={activePinMode}
          routeCoordinates={routeCoordinates}
          routeSource={routeSource}
          fuelConfig={fuelConfig}
          selectedBracketId={selectedBracketId}
          onMapSelectPoint={onMapSelectPoint}
          onPinModeChange={onPinModeChange}
          onOutOfBoundsAttempt={onOutOfBoundsAttempt}
          onUseMyLocation={onUseMyLocation}
        />
      </div>

      {/* Floating Monochrome Fare Calculator Card */}
      <aside
        aria-label="Tricycle Fare Calculator"
        className="relative z-20 mx-auto w-full max-w-xl px-4 pt-4 pb-28 lg:pointer-events-auto lg:mx-0 lg:mt-[82px] lg:ml-4 lg:max-h-[calc(100dvh-98px)] lg:w-[412px] lg:overflow-y-auto lg:p-0 lg:pb-0 thin-scroll"
      >
        <div className="surface-float space-y-3.5 p-4 sm:p-5">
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

          {/* Pick-up & Drop-off Inputs (No raw coordinates; per-point Replace & Delete controls) */}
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
                      onClick={() => onReplacePoint('pickup')}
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
                className="ppc-select w-full rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 pr-10 text-[13px] font-semibold text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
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
                      onClick={() => onReplacePoint('dropoff')}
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
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <div className="flex items-center justify-between rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1.5 sm:col-span-5">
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

            <div className="flex items-center gap-1.5 rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 sm:col-span-7">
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

          {/* Fare Output (Empty Prompt until both Pick-up & Drop-off are chosen) */}
          <div className="space-y-2" aria-live="polite">
            {isRouting ? (
              <div className="rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] py-7 text-center text-xs font-semibold text-[var(--ink-secondary)]">
                Calculating Puerto Princesa road route…
              </div>
            ) : !fareResult ? (
              <div className="rounded-[14px] border border-dashed border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-4 py-6 text-center">
                <p className="text-xs font-bold text-[var(--ink-primary)]">
                  Choose a Pick-up and Drop-off
                </p>
                <p className="mt-1 text-[11px] text-[var(--ink-secondary)]">
                  Select from the dropdowns, tap a quick landmark below, or tap anywhere on the
                  Puerto Princesa map.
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
          {/* Compact Mobile DOE Fuel Transparency Note (Desktop shows full card on upper-right of map) */}
          <div className="rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-[11px] text-[var(--ink-secondary)] sm:hidden">
            <div className="flex items-center justify-between gap-2 font-semibold text-[var(--ink-primary)]">
              <span>
                DOE PPC Fuel: ₱{fuelConfig.doeObserved.gasolineMinPhp.toFixed(2)}–₱
                {fuelConfig.doeObserved.gasolineMaxPhp.toFixed(2)}/L
              </span>
              <a
                href={fuelConfig.doeObserved.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                Source
              </a>
            </div>
            <p className="mt-0.5 text-[10px]">
              Updated weekly (not daily) following Tuesday Philippine oil adjustments.
            </p>
          </div>

          <ProjectCredits compact />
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
