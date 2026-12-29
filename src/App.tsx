import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Compass,
  Download,
  FileText,
  ShieldAlert,
  WifiOff,
} from 'lucide-react';
import {
  DEFAULT_FUEL_CONFIG,
  type FuelConfig,
  type GasBracketId,
} from './data/ordinance1185';
import {
  haversineDistanceKm,
  isWithinPpcBounds,
  type LatLngPoint,
} from './data/ppcBounds';
import { PPC_LANDMARKS, type Landmark } from './data/ppcTransitGraph';
import {
  calculateOrdinance1185Fare,
  type RiderCategory,
  type TripType,
} from './lib/fareCalculator';
import {
  fetchPpcRoute,
  snapPointToCommuterRoad,
  type RouteResult,
} from './lib/routingService';
import {
  getImmediateFriendlyLabel,
  reverseGeocodePpcPoint,
  type PlaceSearchResult,
} from './lib/geocodingService';
import {
  LANGUAGE_STORAGE_KEY,
  MAP_STYLE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  applyMapStyle,
  applyMetaColorScheme,
  getEffectiveLanguage,
  getEffectiveMapStyle,
  getEffectiveScheme,
  setAppLanguage,
  setColorScheme,
  setMapStyle,
  type AppLanguage,
  type MapStyle,
  type ResolvedScheme,
} from './lib/theme';
import { AppearanceMenu } from './components/AppearanceMenu';
import { BrandLogo } from './components/BrandLogo';
import { FareCalculatorView } from './components/FareCalculatorView';
import { InstallAppModal } from './components/InstallAppModal';
import { type SelectedPoint } from './components/PpcMap';
import { SplashScreen } from './components/SplashScreen';
import { usePwaInstall } from './lib/pwaInstall';

const RoutesAndCommuteView = lazy(() =>
  import('./components/RoutesAndCommuteView').then((m) => ({
    default: m.RoutesAndCommuteView,
  }))
);
const TariffView = lazy(() =>
  import('./components/TariffView').then((m) => ({ default: m.TariffView }))
);
const ReportView = lazy(() =>
  import('./components/ReportView').then((m) => ({ default: m.ReportView }))
);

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
  const [mapStyle, setMapStyleState] = useState<MapStyle>(() => getEffectiveMapStyle());
  const [language, setLanguageState] = useState<AppLanguage>(() => getEffectiveLanguage());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  // Start empty with NO initial pins or route so the user begins cleanly
  const [pickup, setPickup] = useState<SelectedPoint | null>(null);
  const [dropoff, setDropoff] = useState<SelectedPoint | null>(null);
  const [activePinMode, setActivePinMode] = useState<'pickup' | 'dropoff'>('pickup');

  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);
  const [useTrikeDetour, setUseTrikeDetour] = useState(false);
  const [isRouting, setIsRouting] = useState(false);
  const [riderCategory, setRiderCategory] = useState<RiderCategory>('regular');
  const [tripType, setTripType] = useState<TripType>('shared');
  const [passengers, setPassengers] = useState(1);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [routePrefill, setRoutePrefill] = useState<{
    originId: string;
    destinationId: string;
    key: number;
  }>({ originId: '', destinationId: '', key: 0 });
  const { isInstalled, isIos, triggerInstall } = usePwaInstall();

  const handleInstallClick = async () => {
    const result = await triggerInstall();
    if (result === 'manual') {
      setInstallModalOpen(true);
    } else if (result === 'accepted') {
      setToastMessage(
        language === 'taglish'
          ? 'Ina-install na ang ppc trike. sa iyong device!'
          : 'Installing ppc trike. on your device!'
      );
    }
  };

  useEffect(() => {
    applyMetaColorScheme(scheme);
    applyMapStyle(mapStyle);
  }, [scheme, mapStyle]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY) {
        const nextScheme = getEffectiveScheme();
        applyMetaColorScheme(nextScheme);
        setScheme(nextScheme);
      }
      if (e.key === MAP_STYLE_STORAGE_KEY) {
        const nextStyle = getEffectiveMapStyle();
        applyMapStyle(nextStyle);
        setMapStyleState(nextStyle);
      }
      if (e.key === LANGUAGE_STORAGE_KEY) {
        setLanguageState(getEffectiveLanguage());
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
  }, [pickup, dropoff, isOnline]);

  const activeDetour =
    useTrikeDetour && routeResult?.trikeDetour ? routeResult.trikeDetour : null;
  const activeDistanceKm = activeDetour
    ? activeDetour.distanceKm
    : (routeResult?.distanceKm ?? null);
  const activeDurationMin = activeDetour
    ? activeDetour.durationMin
    : (routeResult?.durationMin ?? null);
  const activeCoordinates = activeDetour
    ? activeDetour.coordinates
    : (routeResult?.coordinates ?? []);
  const activeHighwayAdvisory = activeDetour
    ? activeDetour.highwayAdvisory
    : (routeResult?.highwayAdvisory ?? null);

  const fareResult = useMemo(() => {
    if (activeDistanceKm === null) return null;
    return calculateOrdinance1185Fare({
      distanceKm: activeDistanceKm,
      bracketId: selectedBracketId,
      riderCategory,
      tripType,
      passengers,
    });
  }, [activeDistanceKm, selectedBracketId, riderCategory, tripType, passengers]);

  const handleSchemeChange = (next: ResolvedScheme) => {
    setScheme(setColorScheme(next));
  };

  const handleMapStyleChange = (next: MapStyle) => {
    setMapStyleState(setMapStyle(next));
  };

  const handleLanguageChange = (next: AppLanguage) => {
    setLanguageState(setAppLanguage(next));
  };

  const handleSelectLandmark = (kind: 'pickup' | 'dropoff', lm: Landmark | null) => {
    setUseTrikeDetour(false);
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

  const handleSelectPlace = (kind: 'pickup' | 'dropoff', place: PlaceSearchResult) => {
    setUseTrikeDetour(false);
    const initialPt: SelectedPoint = {
      lat: place.lat,
      lng: place.lng,
      label: place.label,
    };
    if (kind === 'pickup') {
      setPickup(initialPt);
      if (!dropoff) setActivePinMode('dropoff');
    } else {
      setDropoff(initialPt);
    }

    // For live online map POIs (which often return building centers), automatically snap
    // the pin onto the nearest named public commuter road / main entrance gate.
    if (place.source === 'osm') {
      void snapPointToCommuterRoad(place).then((snapped) => {
        if (snapped.lat === place.lat && snapped.lng === place.lng) return;
        if (kind === 'pickup') {
          setPickup((curr) =>
            curr && curr.lat === place.lat && curr.lng === place.lng
              ? { ...curr, lat: snapped.lat, lng: snapped.lng }
              : curr
          );
        } else {
          setDropoff((curr) =>
            curr && curr.lat === place.lat && curr.lng === place.lng
              ? { ...curr, lat: snapped.lat, lng: snapped.lng }
              : curr
          );
        }
      });
    }
  };

  const handleSwapRoute = () => {
    setPickup(dropoff);
    setDropoff(pickup);
  };

  const handleClearRoute = () => {
    setPickup(null);
    setDropoff(null);
    setUseTrikeDetour(false);
    setActivePinMode('pickup');
    setRoutePrefill((prev) => ({ originId: '', destinationId: '', key: prev.key + 1 }));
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
        ? language === 'taglish'
          ? 'Mag-tap sa mapa ng PPC para palitan ang Sakayan (A).'
          : 'Tap anywhere on the PPC map to replace Pick-up (A).'
        : language === 'taglish'
          ? 'Mag-tap sa mapa ng PPC para palitan ang Babaan (B).'
          : 'Tap anywhere on the PPC map to replace Drop-off (B).'
    );
  };

  const handleMapSelectPoint = (pt: LatLngPoint) => {
    setUseTrikeDetour(false);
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

  const findNearestLandmarkId = (point: SelectedPoint | null): string => {
    if (!point) return '';
    const exact = PPC_LANDMARKS.find((l) => l.name === point.label);
    if (exact) return exact.id;
    let bestId = '';
    let bestKm = Number.POSITIVE_INFINITY;
    for (const lm of PPC_LANDMARKS) {
      const d = haversineDistanceKm(point, lm);
      if (d < bestKm) {
        bestKm = d;
        bestId = lm.id;
      }
    }
    return bestId;
  };

  const handleTabChange = (tab: AppTab) => {
    if (tab === 'routes' && (pickup || dropoff)) {
      const oId = findNearestLandmarkId(pickup);
      const dId = findNearestLandmarkId(dropoff);
      setRoutePrefill((prev) => ({
        originId: oId,
        destinationId: dId && dId !== oId ? dId : '',
        key: prev.key + 1,
      }));
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenRouteInCalculator = (
    origin: Landmark,
    destination: Landmark,
    preferDetour = false
  ) => {
    setPickup({ lat: origin.lat, lng: origin.lng, label: origin.name });
    setDropoff({ lat: destination.lat, lng: destination.lng, label: destination.name });
    setUseTrikeDetour(preferDetour);
    setActivePinMode('dropoff');
    handleTabChange('fare');
  };

  const handleOpenJeepneyRoutesFromFare = () => {
    handleTabChange('routes');
  };

  const isFareScreen = activeTab === 'fare';

  return (
    <div
      className={
        isFareScreen
          ? 'h-dvh overflow-hidden bg-[var(--bg-canvas)] text-[var(--ink-primary)]'
          : 'min-h-dvh bg-[var(--bg-canvas)] text-[var(--ink-primary)]'
      }
    >
      {showSplash && <SplashScreen onDismiss={() => setShowSplash(false)} />}

      {/* Navigation Header — Floating over Map on Fare / Clean Solid Sticky on Content Tabs */}
      <header
        className={
          isFareScreen
            ? 'fixed top-0 right-0 left-0 z-[600] px-3 pt-[calc(10px+var(--safe-t))] lg:right-auto lg:top-4 lg:left-4 lg:p-0'
            : 'sticky top-0 z-[600] border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)]/96 pt-[var(--safe-t)] backdrop-blur-md lg:border-b-0 lg:bg-transparent lg:px-4 lg:pt-3 lg:pb-2 lg:backdrop-blur-none'
        }
      >
        <div
          className={
            isFareScreen
              ? 'glass-chrome mx-auto flex max-w-[1160px] items-center justify-between gap-2 rounded-2xl px-3 py-1.5 sm:gap-3 sm:px-4 lg:mx-0 lg:w-fit lg:min-w-[810px] lg:max-w-[calc(100vw-340px)]'
              : 'desktop-glass-chrome mx-auto flex max-w-[1160px] items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-4 lg:rounded-2xl lg:py-1.5'
          }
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

          {/* Offline Indicator (only when offline) + Install App + Display/Language/Map Settings */}
          <div className="flex shrink-0 items-center gap-1.5">
            {!isOnline && (
              <span
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[var(--border-hairline)] px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  background: 'var(--accent-primary-soft)',
                  color: 'var(--ink-primary)',
                }}
              >
                <WifiOff className="h-3 w-3" />
                Offline
              </span>
            )}

            {!isInstalled && (
              <button
                type="button"
                onClick={handleInstallClick}
                aria-label="Install app to Home Screen"
                title="Install app"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 text-[11px] font-bold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] active:scale-95"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                <span>Install</span>
              </button>
            )}

            <AppearanceMenu
              scheme={scheme}
              mapStyle={mapStyle}
              language={language}
              onSchemeChange={handleSchemeChange}
              onMapStyleChange={handleMapStyleChange}
              onLanguageChange={handleLanguageChange}
            />
          </div>
        </div>
      </header>

      {/* Non-intrusive Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-[72px] left-1/2 z-[1000] w-[90%] max-w-md -translate-x-1/2 rounded-full px-4 py-2.5 text-center text-xs font-semibold shadow-lg lg:top-20"
          style={{
            background: 'var(--accent-primary)',
            color: 'var(--accent-primary-ink)',
          }}
        >
          {toastMessage}
        </div>
      )}

      {/* Active Screen */}
      <main className={isFareScreen ? 'h-full w-full' : undefined}>
        {activeTab === 'fare' && (
          <FareCalculatorView
            pickup={pickup}
            dropoff={dropoff}
            activePinMode={activePinMode}
            routeCoordinates={activeCoordinates}
            highwayAdvisory={routeResult?.highwayAdvisory ?? null}
            activeHighwayAdvisory={activeHighwayAdvisory}
            trikeDetour={routeResult?.trikeDetour ?? null}
            useTrikeDetour={Boolean(activeDetour)}
            routeSource={routeResult?.source ?? null}
            durationMin={activeDurationMin}
            isRouting={isRouting}
            fareResult={fareResult}
            riderCategory={riderCategory}
            tripType={tripType}
            passengers={passengers}
            selectedBracketId={selectedBracketId}
            fuelConfig={fuelConfig}
            language={language}
            onToggleTrikeDetour={() => setUseTrikeDetour((v) => !v)}
            onSelectLandmark={handleSelectLandmark}
            onSelectPlace={handleSelectPlace}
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
            onOpenJeepneyRoutes={handleOpenJeepneyRoutesFromFare}
          />
        )}

        {activeTab !== 'fare' && (
          <Suspense
            fallback={
              <div className="mx-auto flex min-h-[40vh] max-w-[1160px] items-center justify-center px-4 text-xs font-semibold text-[var(--ink-secondary)]">
                Loading…
              </div>
            }
          >
            {activeTab === 'routes' && (
              <RoutesAndCommuteView
                key={routePrefill.key}
                bracketId={selectedBracketId}
                riderCategory={riderCategory}
                language={language}
                initialOriginId={routePrefill.originId}
                initialDestinationId={routePrefill.destinationId}
                onLanguageChange={handleLanguageChange}
                onRiderCategoryChange={setRiderCategory}
                onOpenRouteInCalculator={handleOpenRouteInCalculator}
              />
            )}

            {activeTab === 'tariff' && (
              <TariffView
                fuelConfig={fuelConfig}
                selectedBracketId={selectedBracketId}
                language={language}
                onSelectBracket={setSelectedBracketId}
              />
            )}

            {activeTab === 'report' && (
              <ReportView
                fuelConfig={fuelConfig}
                language={language}
                lastRouteSummary={
                  pickup && dropoff ? `${pickup.label} → ${dropoff.label}` : ''
                }
                lastLegalFarePhp={fareResult?.activePerPassengerPhp ?? null}
              />
            )}
          </Suspense>
        )}
      </main>

      {/* Clean Solid Mobile Docked Tab Bar (< 1024px) — Zero text bleed behind labels */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-[550] border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)]/98 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: 'var(--safe-b)' }}
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1 px-2 py-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-semibold transition"
                style={
                  active
                    ? {
                        background: 'var(--accent-primary)',
                        color: 'var(--accent-primary-ink)',
                      }
                    : { color: 'var(--ink-secondary)' }
                }
              >
                <Icon className="h-[18px] w-[18px]" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
      <InstallAppModal
        open={installModalOpen}
        isIos={isIos}
        language={language}
        onClose={() => setInstallModalOpen(false)}
      />
    </div>
  );
}

export default App;
