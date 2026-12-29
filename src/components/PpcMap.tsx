import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  ChevronDown,
  Crosshair,
  ExternalLink,
  Fuel,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  getGasBracketById,
  type FuelConfig,
  type GasBracketId,
} from '../data/ordinance1185';
import {
  PPC_CENTER,
  PPC_CITY_BOUNDS,
  PPC_MAP_ZOOM,
  isWithinPpcBounds,
  type LatLngPoint,
} from '../data/ppcBounds';
import { PPC_LANDMARKS } from '../data/ppcTransitGraph';

export interface SelectedPoint extends LatLngPoint {
  label: string;
}

interface PpcMapProps {
  pickup: SelectedPoint | null;
  dropoff: SelectedPoint | null;
  activePinMode: 'pickup' | 'dropoff';
  routeCoordinates: [number, number][];
  restrictedSegments?: [number, number][][];
  showingDetour?: boolean;
  routeSource: 'osrm' | 'offline-estimate' | null;
  fuelConfig: FuelConfig;
  selectedBracketId: GasBracketId;
  mobileSheetExpanded?: boolean;
  hasFareResult?: boolean;
  hasHighwayStrip?: boolean;
  onMapSelectPoint: (point: LatLngPoint) => void;
  onPinModeChange: (mode: 'pickup' | 'dropoff') => void;
  onOutOfBoundsAttempt: () => void;
  onUseMyLocation: () => void;
}

function createPinIcon(kind: 'pickup' | 'dropoff'): L.DivIcon {
  if (kind === 'pickup') {
    return L.divIcon({
      className: 'ppc-pin-marker',
      iconSize: [34, 42],
      iconAnchor: [17, 40],
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;">
          <div style="width:30px;height:30px;border-radius:9999px;background:#111111;color:#FFFFFF;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;border:2.5px solid #FFFFFF;box-shadow:0 4px 12px rgba(0,0,0,0.34);">
            A
          </div>
          <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:9px solid #111111;margin-top:-2px;"></div>
        </div>
      `,
    });
  }
  return L.divIcon({
    className: 'ppc-pin-marker',
    iconSize: [34, 42],
    iconAnchor: [17, 40],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;">
        <div style="width:30px;height:30px;border-radius:9999px;background:#FFFFFF;color:#111111;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;border:3px solid #111111;box-shadow:0 4px 12px rgba(0,0,0,0.28);">
          B
        </div>
        <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:9px solid #111111;margin-top:-2px;"></div>
      </div>
    `,
  });
}

function shortPinLabel(label: string): string {
  return label.length > 34 ? `${label.slice(0, 32)}…` : label;
}

export function PpcMap({
  pickup,
  dropoff,
  activePinMode,
  routeCoordinates,
  restrictedSegments = [],
  showingDetour = false,
  routeSource,
  fuelConfig,
  selectedBracketId,
  mobileSheetExpanded = false,
  hasFareResult = false,
  hasHighwayStrip = false,
  onMapSelectPoint,
  onPinModeChange,
  onOutOfBoundsAttempt,
  onUseMyLocation,
}: PpcMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pickupMarkerRef = useRef<L.Marker | null>(null);
  const dropoffMarkerRef = useRef<L.Marker | null>(null);
  const routeCasingRef = useRef<L.Polyline | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const restrictedLinesRef = useRef<L.Polyline[]>([]);

  const [mobileFuelOpen, setMobileFuelOpen] = useState(false);
  const [isTilesLoading, setIsTilesLoading] = useState(true);

  const onSelectRef = useRef(onMapSelectPoint);
  const onOobRef = useRef(onOutOfBoundsAttempt);
  onSelectRef.current = onMapSelectPoint;
  onOobRef.current = onOutOfBoundsAttempt;

  const activeBracket = getGasBracketById(selectedBracketId);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const bounds = L.latLngBounds(
      [PPC_CITY_BOUNDS.south, PPC_CITY_BOUNDS.west],
      [PPC_CITY_BOUNDS.north, PPC_CITY_BOUNDS.east]
    );

    const isMobile = window.innerWidth < 1024;
    const map = L.map(containerRef.current, {
      center: [PPC_CENTER.lat, PPC_CENTER.lng],
      zoom: PPC_MAP_ZOOM.default,
      minZoom: PPC_MAP_ZOOM.min,
      maxZoom: PPC_MAP_ZOOM.max,
      maxBounds: bounds,
      maxBoundsViscosity: 1.0,
      zoomControl: false,
      preferCanvas: true,
    });

    // Single-host OSM tile endpoint with generous tile buffer for smooth mobile panning
    const tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: PPC_MAP_ZOOM.max,
      keepBuffer: 4,
      updateWhenZooming: false,
      updateWhenIdle: false,
    }).addTo(map);

    tileLayer.on('loading', () => setIsTilesLoading(true));
    tileLayer.on('load', () => setIsTilesLoading(false));
    tileLayer.on('tileerror', () => setIsTilesLoading(false));

    PPC_LANDMARKS.forEach((lm) => {
      L.circleMarker([lm.lat, lm.lng], {
        radius: isMobile ? 3 : 4,
        color: '#FFFFFF',
        weight: isMobile ? 1.25 : 1.5,
        fillColor: '#111111',
        fillOpacity: isMobile ? 0.58 : 0.78,
      })
        .bindTooltip(lm.name, { direction: 'top', offset: [0, -6] })
        .on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          onSelectRef.current({ lat: lm.lat, lng: lm.lng });
        })
        .addTo(map);
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      const point = { lat: e.latlng.lat, lng: e.latlng.lng };
      if (!isWithinPpcBounds(point)) {
        onOobRef.current();
        return;
      }
      onSelectRef.current(point);
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      if (!mapRef.current) return;
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.stop();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync Pick-up marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    pickupMarkerRef.current?.remove();
    pickupMarkerRef.current = null;
    if (pickup) {
      const showPermanent = window.innerWidth >= 640;
      pickupMarkerRef.current = L.marker([pickup.lat, pickup.lng], {
        icon: createPinIcon('pickup'),
      })
        .bindTooltip(`Pick-up · ${shortPinLabel(pickup.label)}`, {
          permanent: showPermanent,
          direction: 'top',
          offset: [0, -38],
          className: 'ppc-pin-tooltip',
        })
        .addTo(map);
    }
  }, [pickup]);

  // Sync Drop-off marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    dropoffMarkerRef.current?.remove();
    dropoffMarkerRef.current = null;
    if (dropoff) {
      const showPermanent = window.innerWidth >= 640;
      dropoffMarkerRef.current = L.marker([dropoff.lat, dropoff.lng], {
        icon: createPinIcon('dropoff'),
      })
        .bindTooltip(`Drop-off · ${shortPinLabel(dropoff.label)}`, {
          permanent: showPermanent,
          direction: 'top',
          offset: [0, -38],
          className: 'ppc-pin-tooltip',
        })
        .addTo(map);
    }
  }, [dropoff]);

  // Sync road-following route polyline (with crisp white halo casing) + red dashed overlay for National Highways
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    routeCasingRef.current?.remove();
    routeCasingRef.current = null;
    routeLineRef.current?.remove();
    routeLineRef.current = null;
    restrictedLinesRef.current.forEach((line) => line.remove());
    restrictedLinesRef.current = [];

    if (routeCoordinates.length >= 2) {
      const isOffline = routeSource === 'offline-estimate';
      if (!isOffline) {
        routeCasingRef.current = L.polyline(routeCoordinates, {
          color: '#FFFFFF',
          weight: 8.5,
          opacity: 0.92,
          lineJoin: 'round',
          lineCap: 'round',
        }).addTo(map);
      }

      routeLineRef.current = L.polyline(routeCoordinates, {
        color: isOffline ? '#525252' : '#111111',
        weight: isOffline ? 3.5 : 5,
        opacity: 0.95,
        dashArray: isOffline ? '8 8' : undefined,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(map);

      if (!isOffline && restrictedSegments.length > 0) {
        restrictedLinesRef.current = restrictedSegments
          .filter((seg) => seg.length >= 2)
          .map((seg) =>
            L.polyline(seg, {
              color: '#EF4444',
              weight: 3,
              opacity: 0.92,
              dashArray: '7 7',
              lineJoin: 'round',
              lineCap: 'round',
            }).addTo(map)
          );
      }

      map.invalidateSize({ animate: false });
      const isDesktop = window.innerWidth >= 1024;
      map.fitBounds(routeLineRef.current.getBounds(), {
        paddingTopLeft: isDesktop ? [450, 110] : [36, 134],
        paddingBottomRight: isDesktop ? [320, 68] : [56, hasHighwayStrip ? 310 : 250],
        maxZoom: 15,
        animate: false,
      });
    }
  }, [routeCoordinates, restrictedSegments, routeSource, hasHighwayStrip]);

  const handleRecenter = () => {
    mapRef.current?.setView([PPC_CENTER.lat, PPC_CENTER.lng], PPC_MAP_ZOOM.default, {
      animate: true,
    });
  };

  return (
    <div className="relative isolate h-full w-full overflow-hidden bg-[var(--bg-subtle)]">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Puerto Princesa City Main Zone Map"
      />

      {/* Subtle Map Tile Loading Pill (auto-hides as soon as tiles finish) */}
      {isTilesLoading && !mobileSheetExpanded && (
        <div className="pointer-events-none absolute top-[118px] left-1/2 z-[410] -translate-x-1/2 lg:top-6">
          <span className="glass-chrome inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-[var(--ink-primary)]">
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            <span>Loading map…</span>
          </span>
        </div>
      )}

      {/* Mobile Top Map Bar (< 1024px): Pin Mode Pill (Left) + PPC Fuel Monitor Pill/Card (Right) */}
      <div
        className={`pointer-events-none absolute right-3 left-3 z-[400] flex flex-col gap-2 transition-opacity duration-200 lg:hidden ${
          mobileSheetExpanded ? 'opacity-0' : 'opacity-100'
        }`}
        style={{ top: 'calc(70px + var(--safe-t))' }}
      >
        <div className={`flex items-center justify-between gap-2 ${mobileSheetExpanded ? 'pointer-events-none' : ''}`}>
          <div
            className={`glass-chrome flex items-center gap-0.5 rounded-[var(--radius-pill)] p-0.5 ${
              mobileSheetExpanded ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
            role="group"
            aria-label="Map tap pin mode"
          >
            <button
              type="button"
              onClick={() => onPinModeChange('pickup')}
              className="min-h-[32px] rounded-[var(--radius-pill)] px-2.5 text-[11px] font-semibold transition"
              style={
                activePinMode === 'pickup'
                  ? {
                      background: 'var(--accent-primary)',
                      color: 'var(--accent-primary-ink)',
                    }
                  : { color: 'var(--ink-primary)' }
              }
            >
              Pin A
            </button>
            <button
              type="button"
              onClick={() => onPinModeChange('dropoff')}
              className="min-h-[32px] rounded-[var(--radius-pill)] px-2.5 text-[11px] font-semibold transition"
              style={
                activePinMode === 'dropoff'
                  ? {
                      background: 'var(--accent-primary)',
                      color: 'var(--accent-primary-ink)',
                    }
                  : { color: 'var(--ink-primary)' }
              }
            >
              Pin B
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileFuelOpen((v) => !v)}
            aria-expanded={mobileFuelOpen}
            aria-label="Toggle PPC Fuel Monitor details"
            className={`glass-chrome inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-pill)] px-3 text-[11px] font-bold text-[var(--ink-primary)] transition active:scale-[0.98] ${
              mobileSheetExpanded ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            <Fuel className="h-3.5 w-3.5 shrink-0" />
            <span className="matrix-num text-[11px]">
              ₱{fuelConfig.doeObserved.gasolineMinPhp.toFixed(0)}–
              {fuelConfig.doeObserved.gasolineMaxPhp.toFixed(0)}/L
            </span>
            <span className="rounded-full bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--ink-primary)]">
              Min ₱{activeBracket.minFarePhp}
            </span>
            <ChevronDown
              className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)] transition-transform duration-150"
              style={{ transform: mobileFuelOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
            />
          </button>
        </div>

        {/* Expandable Mobile PPC Fuel Monitor Card */}
        {mobileFuelOpen && !mobileSheetExpanded && (
          <div className="glass-chrome pointer-events-auto ml-auto w-full max-w-[310px] rounded-2xl p-3 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-primary)]">
                <Fuel className="h-3.5 w-3.5" />
                PPC Fuel Monitor
              </span>
              <button
                type="button"
                onClick={() => setMobileFuelOpen(false)}
                aria-label="Close fuel monitor"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="matrix-num text-sm font-extrabold text-[var(--ink-primary)]">
                ₱{fuelConfig.doeObserved.gasolineMinPhp.toFixed(2)} – ₱
                {fuelConfig.doeObserved.gasolineMaxPhp.toFixed(2)}/L
              </span>
              {fuelConfig.doeObserved.commonPricePhp && (
                <span className="matrix-num text-[11px] text-[var(--ink-secondary)]">
                  Common ₱{fuelConfig.doeObserved.commonPricePhp.toFixed(2)}
                </span>
              )}
            </div>

            <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--ink-secondary)]">
              <span>RON 91 · {fuelConfig.doeObserved.period ?? fuelConfig.effectiveDate}</span>
              <a
                href={fuelConfig.doeObserved.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 font-semibold text-[var(--ink-primary)] underline decoration-[var(--border-hairline)] underline-offset-2"
              >
                DOE IV-B
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>

            <p className="mt-2 border-t border-[var(--border-hairline)] pt-1.5 text-[10px] leading-snug text-[var(--ink-secondary)]">
              Not updated daily — Philippine fuel prices adjust weekly every Tuesday (6 AM) via DOE
              OIMB Region IV-B monitoring.
            </p>
          </div>
        )}
      </div>

      {/* Desktop Upper-Right Stack (>= 1024px): Pin Mode Toggle + Full PPC Fuel Monitor Card */}
      <div className="hidden lg:flex absolute top-4 right-4 z-[400] flex-col items-end gap-2">
        <div
          className="glass-chrome flex items-center gap-1 rounded-[var(--radius-pill)] p-1"
          role="group"
          aria-label="Map tap pin mode"
        >
          <button
            type="button"
            onClick={() => onPinModeChange('pickup')}
            className="min-h-[34px] rounded-[var(--radius-pill)] px-3 text-xs font-semibold transition"
            style={
              activePinMode === 'pickup'
                ? {
                    background: 'var(--accent-primary)',
                    color: 'var(--accent-primary-ink)',
                  }
                : { color: 'var(--ink-primary)' }
            }
          >
            Pin Pick-up
          </button>
          <button
            type="button"
            onClick={() => onPinModeChange('dropoff')}
            className="min-h-[34px] rounded-[var(--radius-pill)] px-3 text-xs font-semibold transition"
            style={
              activePinMode === 'dropoff'
                ? {
                    background: 'var(--accent-primary)',
                    color: 'var(--accent-primary-ink)',
                  }
                : { color: 'var(--ink-primary)' }
            }
          >
            Pin Drop-off
          </button>
        </div>

        <div className="glass-chrome w-[280px] rounded-2xl p-3 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-primary)]">
              <Fuel className="h-3.5 w-3.5" />
              PPC Fuel Monitor
            </span>
            <span className="matrix-num rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-bold text-[var(--ink-primary)]">
              Min ₱{activeBracket.minFarePhp}
            </span>
          </div>

          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="matrix-num text-sm font-extrabold text-[var(--ink-primary)]">
              ₱{fuelConfig.doeObserved.gasolineMinPhp.toFixed(2)} – ₱
              {fuelConfig.doeObserved.gasolineMaxPhp.toFixed(2)}/L
            </span>
            {fuelConfig.doeObserved.commonPricePhp && (
              <span className="matrix-num text-[11px] text-[var(--ink-secondary)]">
                Common ₱{fuelConfig.doeObserved.commonPricePhp.toFixed(2)}
              </span>
            )}
          </div>

          <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--ink-secondary)]">
            <span>RON 91 · {fuelConfig.doeObserved.period ?? fuelConfig.effectiveDate}</span>
            <a
              href={fuelConfig.doeObserved.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 font-semibold text-[var(--ink-primary)] underline decoration-[var(--border-hairline)] underline-offset-2 hover:decoration-current"
            >
              DOE IV-B
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>

          <p className="mt-2 border-t border-[var(--border-hairline)] pt-1.5 text-[10px] leading-snug text-[var(--ink-secondary)]">
            Not updated daily — Philippine fuel prices adjust weekly every Tuesday (6 AM) via DOE
            OIMB Region IV-B monitoring.
          </p>
        </div>
      </div>

      {/* Map Zoom / GPS / Recenter Controls */}
      <div
        className={`absolute right-3 z-[400] flex flex-col gap-2 transition-all duration-200 lg:right-4 lg:bottom-9 lg:opacity-100 lg:pointer-events-auto ${
          hasHighwayStrip
            ? 'bottom-[322px]'
            : hasFareResult
              ? 'bottom-[282px]'
              : 'bottom-[232px]'
        } ${
          mobileSheetExpanded ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <div className="glass-chrome flex flex-col overflow-hidden rounded-xl">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            aria-label="Zoom in"
            className="flex h-9 w-9 items-center justify-center border-b border-[var(--border-hairline)] text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)] lg:h-10 lg:w-10"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            aria-label="Zoom out"
            className="flex h-9 w-9 items-center justify-center text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)] lg:h-10 lg:w-10"
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onUseMyLocation}
          title="Use GPS location"
          aria-label="Use GPS location"
          className="glass-chrome flex h-9 w-9 items-center justify-center rounded-xl text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)] lg:h-10 lg:w-10"
        >
          <Crosshair className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handleRecenter}
          title="Recenter to PPC City Proper"
          aria-label="Recenter to PPC City Proper"
          className="glass-chrome flex h-9 w-9 items-center justify-center rounded-xl text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)] lg:h-10 lg:w-10"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {routeSource === 'offline-estimate' && !mobileSheetExpanded && (
        <div
          className={`pointer-events-none absolute left-3 z-[400] lg:bottom-3 lg:left-[430px] ${
            hasHighwayStrip
              ? 'bottom-[324px]'
              : hasFareResult
                ? 'bottom-[284px]'
                : 'bottom-[234px]'
          }`}
        >
          <span className="glass-chrome inline-block rounded-[var(--radius-pill)] px-3 py-1 text-[11px] font-semibold text-[var(--ink-primary)]">
            No connection · Straight-line estimate
          </span>
        </div>
      )}

      {routeSource === 'osrm' && (restrictedSegments.length > 0 || showingDetour) && !mobileSheetExpanded && (
        <div
          className={`pointer-events-none absolute left-3 z-[400] lg:bottom-3 lg:left-[440px] ${
            hasHighwayStrip
              ? 'bottom-[324px]'
              : hasFareResult
                ? 'bottom-[284px]'
                : 'bottom-[234px]'
          }`}
        >
          {showingDetour ? (
            <span
              className="glass-chrome inline-flex items-center gap-2 rounded-[var(--radius-pill)] border px-3 py-1 text-[11px] font-bold"
              style={{
                borderColor: 'var(--alert-border)',
                color: 'var(--alert-ink)',
              }}
            >
              <span>Likely side-road trike detour (est.)</span>
            </span>
          ) : (
            <span
              className="glass-chrome inline-flex items-center gap-2 rounded-[var(--radius-pill)] border px-3 py-1 text-[11px] font-bold"
              style={{
                borderColor: 'var(--alert-border)',
                color: 'var(--alert-ink)',
              }}
            >
              <span className="inline-flex h-2 w-6 items-center overflow-hidden rounded-full bg-[#111111] px-0.5">
                <span className="h-[2px] w-full border-t-2 border-dashed border-red-500" />
              </span>
              <span>National Hwy · Jeep / Multicab</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
