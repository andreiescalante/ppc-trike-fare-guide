import { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Compass,
  FileText,
  Moon,
  ShieldAlert,
  Sun,
  WifiOff,
} from 'lucide-react';
import {
  DEFAULT_FUEL_CONFIG,
  type FuelConfig,
  type GasBracketId,
} from './data/ordinance1185';
import { isWithinPpcBounds, type LatLngPoint } from './data/ppcBounds';
import type { Landmark } from './data/ppcTransitGraph';
import {
  calculateOrdinance1185Fare,
  type RiderCategory,
  type TripType,
} from './lib/fareCalculator';
import { fetchPpcRoute, type RouteResult } from './lib/routingService';
import {
  getImmediateFriendlyLabel,
  reverseGeocodePpcPoint,
} from './lib/geocodingService';
import {
  applyMetaColorScheme,
  getEffectiveScheme,
  getStoredScheme,
  toggleColorScheme,
  type ResolvedScheme,
} from './lib/theme';
import { BrandLogo } from './components/BrandLogo';
import { FareCalculatorView } from './components/FareCalculatorView';
import { type SelectedPoint } from './components/PpcMap';
import { ReportView } from './components/ReportView';
import { RoutesAndCommuteView } from './components/RoutesAndCommuteView';
import { SplashScreen } from './components/SplashScreen';
import { TariffView } from './components/TariffView';

type AppTab = 'fare' | 'routes' | 'tariff' | 'report';

const NAV_ITEMS: readonly { id: AppTab; label: string; icon: typeof Calculator }[] = [
  { id: 'fare', label: 'Fare', icon: Calculator },
  { id: 'routes', label: 'Routes', icon: Compass },
  { id: 'tariff', label: 'Tariff', icon: FileText },
  { id: 'report', label: 'Report', icon: ShieldAlert },
] as const;

export function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<AppTab>('fare');
  const [fuelConfig, setFuelConfig] = useState<FuelConfig>(DEFAULT_FUEL_CONFIG);
  const [selectedBracketId, setSelectedBracketId] = useState<GasBracketId>(
    DEFAULT_FUEL_CONFIG.activeBracketId
  );

  const [scheme, setScheme] = useState<ResolvedScheme>(() => getEffectiveScheme());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  // Start empty with NO initial pins or route so the user begins cleanly
  const [pickup, setPickup] = useState<SelectedPoint | null>(null);
  const [dropoff, setDropoff] = useState<SelectedPoint | null>(null);
  const [activePinMode, setActivePinMode] = useState<'pickup' | 'dropoff'>('pickup');

  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);
  const [isRouting, setIsRouting] = useState(false);
  const [riderCategory, setRiderCategory] = useState<RiderCategory>('regular');
  const [tripType, setTripType] = useState<TripType>('shared');
  const [passengers, setPassengers] = useState(1);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        applyMetaColorScheme(getStoredScheme() ?? 'light');
        setScheme(getEffectiveScheme());
      }
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    fetch('/data/fuel-config.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: FuelConfig | null) => {
        if (data?.activeBracketId) {
          setFuelConfig(data);
          setSelectedBracketId(data.activeBracketId);
        }
      })
      .catch(() => {
        // Offline fallback uses DEFAULT_FUEL_CONFIG
      });
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3500);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    if (!pickup || !dropoff) {
      setRouteResult(null);
      setIsRouting(false);
      return;
    }

    const controller = new AbortController();
    setIsRouting(true);

    fetchPpcRoute(pickup, dropoff, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setRouteResult(res);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof Error && err.name === 'AbortError') return;
        setToastMessage('Both pins must stay inside Puerto Princesa City’s main service area.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsRouting(false);
        }
      });

    return () => controller.abort();
  }, [pickup, dropoff]);

  const fareResult = useMemo(() => {
    if (!routeResult) return null;
    return calculateOrdinance1185Fare({
      distanceKm: routeResult.distanceKm,
      bracketId: selectedBracketId,
      riderCategory,
      tripType,
      passengers,
    });
  }, [routeResult, selectedBracketId, riderCategory, tripType, passengers]);

  const handleToggleScheme = () => {
    setScheme(toggleColorScheme());
  };

  const handleSelectLandmark = (kind: 'pickup' | 'dropoff', lm: Landmark | null) => {
    if (!lm) {
      if (kind === 'pickup') setPickup(null);
      else setDropoff(null);
      return;
    }
    const pt: SelectedPoint = { lat: lm.lat, lng: lm.lng, label: lm.name };
    if (kind === 'pickup') {
      setPickup(pt);
      if (!dropoff) setActivePinMode('dropoff');
    } else {
      setDropoff(pt);
    }
  };

  const handleSwapRoute = () => {
    setPickup(dropoff);
    setDropoff(pickup);
  };

  const handleClearRoute = () => {
    setPickup(null);
    setDropoff(null);
    setActivePinMode('pickup');
  };

  const handleClearSinglePoint = (kind: 'pickup' | 'dropoff') => {
    if (kind === 'pickup') {
      setPickup(null);
      setActivePinMode('pickup');
    } else {
      setDropoff(null);
      setActivePinMode('dropoff');
    }
  };

  const handleStartReplacePoint = (kind: 'pickup' | 'dropoff') => {
    setActivePinMode(kind);
    setToastMessage(
      kind === 'pickup'
        ? 'Tap anywhere on the PPC map to replace Pick-up (A).'
        : 'Tap anywhere on the PPC map to replace Drop-off (B).'
    );
  };

  const handleMapSelectPoint = (pt: LatLngPoint) => {
    const targetKind = activePinMode;
    const { label: initialLabel, isExactLandmark } = getImmediateFriendlyLabel(pt);

    if (targetKind === 'pickup') {
      setPickup({ ...pt, label: initialLabel });
      if (!dropoff) setActivePinMode('dropoff');
    } else {
      setDropoff({ ...pt, label: initialLabel });
    }

    if (!isExactLandmark) {
      void reverseGeocodePpcPoint(pt).then((streetLabel) => {
        if (targetKind === 'pickup') {
          setPickup((curr) =>
            curr && curr.lat === pt.lat && curr.lng === pt.lng
              ? { ...curr, label: streetLabel }
              : curr
          );
        } else {
          setDropoff((curr) =>
            curr && curr.lat === pt.lat && curr.lng === pt.lng
              ? { ...curr, label: streetLabel }
              : curr
          );
        }
      });
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setToastMessage('Geolocation is not available in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const pt = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (!isWithinPpcBounds(pt)) {
          setToastMessage('Your GPS location is outside Puerto Princesa City’s main trike area.');
          return;
        }
        setPickup({ ...pt, label: 'My Current Location (PPC)' });
        setActivePinMode('dropoff');
      },
      () => {
        setToastMessage('Unable to access GPS. Tap directly on the PPC map instead.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleTabChange = (tab: AppTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenRouteInCalculator = (origin: Landmark, destination: Landmark) => {
    setPickup({ lat: origin.lat, lng: origin.lng, label: origin.name });
    setDropoff({ lat: destination.lat, lng: destination.lng, label: destination.name });
    setActivePinMode('dropoff');
    handleTabChange('fare');
  };

  const isMapHeroDesktop = activeTab === 'fare';

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {showSplash && <SplashScreen onDismiss={() => setShowSplash(false)} />}

      {/* Floating Monochrome Navigation Bar */}
      <header
        className={
          isMapHeroDesktop
            ? 'sticky top-0 z-30 px-3 pt-[calc(10px+var(--safe-t))] pb-2 lg:fixed lg:top-4 lg:left-4 lg:z-30 lg:p-0'
            : 'sticky top-0 z-30 px-3 pt-[calc(10px+var(--safe-t))] pb-2 sm:px-4'
        }
      >
        <div
          className={`glass-chrome flex items-center justify-between gap-2 rounded-2xl px-3 py-1.5 sm:gap-3 sm:px-4 ${
            isMapHeroDesktop
              ? 'mx-auto max-w-[1160px] lg:mx-0 lg:w-[760px]'
              : 'mx-auto max-w-[1160px]'
          }`}
        >
          <BrandLogo onClick={() => handleTabChange('fare')} />

          {/* Desktop Navigation (>= 1024px) */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition"
                  style={
                    active
                      ? {
                          background: 'var(--accent-primary)',
                          color: 'var(--accent-primary-ink)',
                        }
                      : { color: 'var(--ink-primary)' }
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Status Pill + Theme Toggle (Pure Monochrome) */}
          <div className="flex shrink-0 items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--border-hairline)] px-2.5 py-1 text-[11px] font-semibold"
              style={{
                background: 'var(--accent-primary-soft)',
                color: 'var(--ink-primary)',
              }}
            >
              {isOnline ? (
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: 'var(--ink-primary)' }}
                  aria-hidden="true"
                />
              ) : (
                <WifiOff className="h-3 w-3" />
              )}
              {isOnline ? 'Offline Ready' : 'Offline Mode'}
            </span>

            <button
              type="button"
              onClick={handleToggleScheme}
              aria-label={scheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={scheme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
            >
              {scheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Non-intrusive Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-20 left-1/2 z-[1000] w-[92%] max-w-md -translate-x-1/2 rounded-full px-4 py-2.5 text-center text-xs font-semibold shadow-lg"
          style={{
            background: 'var(--accent-primary)',
            color: 'var(--accent-primary-ink)',
          }}
        >
          {toastMessage}
        </div>
      )}

      {/* Active Screen */}
      <main>
        {activeTab === 'fare' && (
          <FareCalculatorView
            pickup={pickup}
            dropoff={dropoff}
            activePinMode={activePinMode}
            routeCoordinates={routeResult?.coordinates ?? []}
            routeSource={routeResult?.source ?? null}
            durationMin={routeResult?.durationMin ?? null}
            isRouting={isRouting}
            fareResult={fareResult}
            riderCategory={riderCategory}
            tripType={tripType}
            passengers={passengers}
            selectedBracketId={selectedBracketId}
            fuelConfig={fuelConfig}
            onSelectLandmark={handleSelectLandmark}
            onSwapRoute={handleSwapRoute}
            onClearRoute={handleClearRoute}
            onClearPoint={handleClearSinglePoint}
            onReplacePoint={handleStartReplacePoint}
            onMapSelectPoint={handleMapSelectPoint}
            onPinModeChange={setActivePinMode}
            onOutOfBoundsAttempt={() =>
              setToastMessage('Outside Puerto Princesa City’s main trike service area.')
            }
            onUseMyLocation={handleUseMyLocation}
            onRiderCategoryChange={setRiderCategory}
            onTripTypeChange={setTripType}
            onPassengersChange={setPassengers}
            onBracketChange={setSelectedBracketId}
            onOpenTariff={() => handleTabChange('tariff')}
          />
        )}

        {activeTab === 'routes' && (
          <RoutesAndCommuteView
            bracketId={selectedBracketId}
            riderCategory={riderCategory}
            onRiderCategoryChange={setRiderCategory}
            onOpenRouteInCalculator={handleOpenRouteInCalculator}
          />
        )}

        {activeTab === 'tariff' && (
          <TariffView
            fuelConfig={fuelConfig}
            selectedBracketId={selectedBracketId}
            onSelectBracket={setSelectedBracketId}
          />
        )}

        {activeTab === 'report' && (
          <ReportView
            fuelConfig={fuelConfig}
            lastRouteSummary={
              pickup && dropoff ? `${pickup.label} → ${dropoff.label}` : ''
            }
            lastLegalFarePhp={fareResult?.activePerPassengerPhp ?? null}
          />
        )}
      </main>

      {/* Mobile Floating Bottom Dock (< 1024px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-3 left-3 z-40 mx-auto max-w-md lg:hidden"
        style={{ bottom: 'calc(12px + var(--safe-b))' }}
      >
        <div className="glass-chrome grid grid-cols-4 gap-1 rounded-2xl p-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className="tap-target flex flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-semibold transition"
                style={
                  active
                    ? {
                        background: 'var(--accent-primary)',
                        color: 'var(--accent-primary-ink)',
                      }
                    : { color: 'var(--ink-primary)' }
                }
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;
