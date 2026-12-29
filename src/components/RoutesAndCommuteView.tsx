import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  Bus,
  Compass,
  Footprints,
  MapPin,
  Navigation,
  Search,
  Signpost,
} from 'lucide-react';
import type { GasBracketId } from '../data/ordinance1185';
import { haversineDistanceKm } from '../data/ppcBounds';
import {
  findLandmarkById,
  type Landmark,
} from '../data/ppcTransitGraph';
import { planPpcCommute, type CommuteLeg } from '../lib/commuteRouter';
import {
  calculateOrdinance1185Fare,
  formatPhp,
  type RiderCategory,
} from '../lib/fareCalculator';
import type { AppLanguage } from '../lib/theme';
import { PlaceSearchInput } from './PlaceSearchInput';
import { ProjectCredits } from './ProjectCredits';

interface RoutesAndCommuteViewProps {
  bracketId: GasBracketId;
  riderCategory: RiderCategory;
  language: AppLanguage;
  initialOriginId?: string;
  initialDestinationId?: string;
  onLanguageChange: (lang: AppLanguage) => void;
  onRiderCategoryChange: (cat: RiderCategory) => void;
  onOpenRouteInCalculator: (
    origin: Landmark,
    destination: Landmark,
    preferDetour?: boolean
  ) => void;
}

type RouteCategory = 'all' | 'libis' | 'downtown' | 'airport' | 'malls' | 'suburban';

interface PopularRouteItem {
  id: string;
  fromId: string;
  toId: string;
  category: Exclude<RouteCategory, 'all'>;
  tagEn: string;
  tagTaglish: string;
}

const POPULAR_ROUTES: readonly PopularRouteItem[] = [
  { id: 'r1', fromId: 'rizal-ave-mendoza', toId: 'libis-interior', category: 'libis', tagEn: 'Multicab + Local Trike', tagTaglish: 'Multicab + Libis TODA' },
  { id: 'r2', fromId: 'malvar-sm', toId: 'libis-interior', category: 'libis', tagEn: 'Malvar → Libis Corner', tagTaglish: 'Malvar → Kanto ng Libis' },
  { id: 'r3', fromId: 'pps-airport', toId: 'rizal-ave-mendoza', category: 'airport', tagEn: 'Airport', tagTaglish: 'Airport' },
  { id: 'r4', fromId: 'pps-airport', toId: 'robinsons-palawan', category: 'airport', tagEn: 'Airport → Mall', tagTaglish: 'Airport → Mall' },
  { id: 'r5', fromId: 'old-market', toId: 'malvar-sm', category: 'downtown', tagEn: 'Downtown', tagTaglish: 'Downtown' },
  { id: 'r6', fromId: 'rizal-ave-mendoza', toId: 'baywalk', category: 'downtown', tagEn: 'Downtown · Port', tagTaglish: 'Downtown · Port' },
  { id: 'r7', fromId: 'malvar-sm', toId: 'psu-main', category: 'malls', tagEn: 'Malls & Schools', tagTaglish: 'Malls & Schools' },
  { id: 'r8', fromId: 'robinsons-palawan', toId: 'san-jose-new-market', category: 'malls', tagEn: 'Mall → Terminal', tagTaglish: 'Mall → Terminal' },
  { id: 'r9', fromId: 'san-jose-new-market', toId: 'bakers-hill', category: 'suburban', tagEn: 'Sta. Monica Stand', tagTaglish: 'Sta. Monica TODA' },
  { id: 'r10', fromId: 'rizal-ave-mendoza', toId: 'city-hall', category: 'suburban', tagEn: 'City Hall / CTFRB', tagTaglish: 'City Hall / CTFRB' },
  { id: 'r11', fromId: 'rizal-ave-mendoza', toId: 'balayong-park', category: 'suburban', tagEn: 'Balayong Park', tagTaglish: 'Balayong Park' },
  { id: 'r12', fromId: 'tiniguiban-proper', toId: 'wpu-ppc', category: 'malls', tagEn: 'Campus Route', tagTaglish: 'Campus Route' },
] as const;

const FILTER_CHIPS: readonly { id: RouteCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'libis', label: 'San Pedro & Libis' },
  { id: 'downtown', label: 'Downtown' },
  { id: 'airport', label: 'Airport & Port' },
  { id: 'malls', label: 'Malls & Schools' },
  { id: 'suburban', label: 'Suburban' },
] as const;

function LegModeIcon({ mode }: { mode: CommuteLeg['mode'] }) {
  if (mode === 'walk') return <Footprints className="h-3.5 w-3.5 shrink-0" />;
  if (mode === 'trike') return <Navigation className="h-3.5 w-3.5 shrink-0" />;
  return <Bus className="h-3.5 w-3.5 shrink-0" />;
}

export function RoutesAndCommuteView({
  bracketId,
  riderCategory,
  language,
  initialOriginId = '',
  initialDestinationId = '',
  onLanguageChange,
  onRiderCategoryChange,
  onOpenRouteInCalculator,
}: RoutesAndCommuteViewProps) {
  const isTaglish = language === 'taglish';

  // Start empty unless pre-filled from a Fare Highway Advisory handoff
  const [originId, setOriginId] = useState<string>(initialOriginId);
  const [destinationId, setDestinationId] = useState<string>(initialDestinationId);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<RouteCategory>('all');

  const originLandmark = originId ? findLandmarkById(originId) : undefined;
  const destinationLandmark = destinationId ? findLandmarkById(destinationId) : undefined;

  const formatLandmarkLabel = (lm?: Landmark) => {
    if (!lm) return '';
    if (!isTaglish && lm.id === 'kanto-libis') return 'Libis Shell Gas Station (Main Road Corner)';
    return lm.name;
  };

  const commuteResult = useMemo(() => {
    if (!originId || !destinationId) return null;
    return planPpcCommute({
      originId,
      destinationId,
      bracketId,
      riderCategory,
      language,
    });
  }, [originId, destinationId, bracketId, riderCategory, language]);

  const filteredPopularRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return POPULAR_ROUTES.map((item) => {
      const from = findLandmarkById(item.fromId);
      const to = findLandmarkById(item.toId);
      if (!from || !to) return null;
      const distKm = Math.max(0.5, Number((haversineDistanceKm(from, to) * 1.28).toFixed(2)));
      const fare = calculateOrdinance1185Fare({
        distanceKm: distKm,
        bracketId,
        riderCategory,
      });
      return { item, from, to, distKm, fare };
    })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
      .filter(({ item, from, to }) => {
        if (activeFilter !== 'all' && item.category !== activeFilter) return false;
        if (!q) return true;
        return (
          from.name.toLowerCase().includes(q) ||
          from.barangay.toLowerCase().includes(q) ||
          from.aliases.some((a) => a.toLowerCase().includes(q)) ||
          to.name.toLowerCase().includes(q) ||
          to.barangay.toLowerCase().includes(q) ||
          to.aliases.some((a) => a.toLowerCase().includes(q)) ||
          item.tagEn.toLowerCase().includes(q) ||
          item.tagTaglish.toLowerCase().includes(q)
        );
      });
  }, [searchQuery, activeFilter, bracketId, riderCategory]);

  const handleSwap = () => {
    if (!originId && !destinationId) return;
    setOriginId(destinationId);
    setDestinationId(originId);
  };

  return (
    <div className="mx-auto max-w-[1160px] space-y-5 px-3.5 pt-3.5 pb-24 sm:px-4 lg:pb-12">
      {/* Top 2-Column Split: Paano Pumunta / How to Get There Picker + Visual Journey Cards */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        <div className="surface-card space-y-3.5 lg:col-span-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="section-heading">
                {isTaglish ? 'Paano Pumunta?' : 'How to Get There'}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                {isTaglish ? (
                  <>
                    Multicab / jeepney corridors + babaan sa <em>kanto</em> · TODA trike
                  </>
                ) : (
                  'Multicab / jeepney corridors + main-road transfers · local tricycle stands'
                )}
              </p>
            </div>
            <div
              className="surface-inner flex shrink-0 gap-1 p-0.5 text-xs font-semibold"
              role="group"
              aria-label="Instruction language"
            >
              <button
                type="button"
                onClick={() => onLanguageChange('english')}
                className="min-h-[32px] rounded-lg px-2.5 transition"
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
                className="min-h-[32px] rounded-lg px-2.5 transition"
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

          {/* Searchable Pick-up & Drop-off Inputs */}
          <div className="space-y-2">
            <div>
              <span className="mb-1 flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
                {originId && (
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
              </span>
              <PlaceSearchInput
                ariaLabel="Route Pick-up"
                valueLabel={formatLandmarkLabel(originLandmark)}
                placeholder={
                  isTaglish
                    ? 'Maghanap ng sakayan (hal. Rizal Ave, SM)…'
                    : 'Search pick-up landmark (e.g. Airport, SM)…'
                }
                language={language}
                onlineSearch={false}
                onSelectPlace={(p) => {
                  if (p.landmarkId) setOriginId(p.landmarkId);
                }}
                onClear={() => setOriginId('')}
              />
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleSwap}
                disabled={!originId && !destinationId}
                aria-label="Swap pick-up and drop-off"
                className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 text-[11px] font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] disabled:opacity-35"
              >
                <ArrowUpDown className="h-3 w-3" />
                <span>{isTaglish ? 'Pagpalitin' : 'Swap'}</span>
              </button>
            </div>

            <div>
              <span className="mb-1 flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
                {destinationId && (
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border-2 border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[10px] font-bold text-[var(--ink-primary)]">
                    B
                  </span>
                )}
                <span>{isTaglish ? 'Babaan (Drop-off)' : 'Drop-off'}</span>
              </span>
              <PlaceSearchInput
                ariaLabel="Route Drop-off"
                valueLabel={formatLandmarkLabel(destinationLandmark)}
                placeholder={
                  isTaglish
                    ? 'Maghanap ng pupuntahan (hal. Libis, Robinsons)…'
                    : 'Search destination (e.g. Libis, Robinsons)…'
                }
                language={language}
                onlineSearch={false}
                onSelectPlace={(p) => {
                  if (p.landmarkId) setDestinationId(p.landmarkId);
                }}
                onClear={() => setDestinationId('')}
              />
            </div>
          </div>

          <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-xs font-semibold text-[var(--ink-primary)]">
            <input
              type="checkbox"
              checked={riderCategory === 'discounted'}
              onChange={(e) =>
                onRiderCategoryChange(e.target.checked ? 'discounted' : 'regular')
              }
              className="h-4 w-4 accent-[var(--accent-primary)]"
            />
            {isTaglish
              ? 'Gamitin ang 20% Student / Senior / PWD discount'
              : 'Apply 20% Student / Senior / PWD discount'}
          </label>

          {commuteResult && (
            <button
              type="button"
              onClick={() =>
                onOpenRouteInCalculator(commuteResult.origin, commuteResult.destination, false)
              }
              className="tap-target flex w-full items-center justify-center gap-2 rounded-[var(--radius-inner)] text-xs font-semibold transition"
              style={{
                background: 'var(--accent-primary)',
                color: 'var(--accent-primary-ink)',
              }}
            >
              <span>{isTaglish ? 'Tingnan sa Mapa' : 'Inspect Route on Map'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Right Panel: Empty State until User Inputs Pick-up & Drop-off */}
        <div className="space-y-3.5 lg:col-span-8">
          {!commuteResult ? (
            <div className="surface-card flex min-h-[260px] flex-col items-center justify-center px-6 py-12 text-center">
              <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
                <Compass className="h-5 w-5" />
              </span>
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                {originId && destinationId && originId === destinationId
                  ? isTaglish
                    ? 'Dapat magkaiba ang Sakayan at Babaan'
                    : 'Pick-up and Drop-off must be different'
                  : isTaglish
                    ? 'Pumili ng Sakayan at Babaan'
                    : 'Enter a Pick-up and Drop-off'}
              </h3>
              <p className="mt-1 max-w-md text-xs text-[var(--ink-secondary)]">
                {isTaglish ? (
                  <>
                    Piliin kung saan ka sasakay at pupunta para makita ang step-by-step na multicab,
                    babaan sa <em>kanto</em>, at TODA tricycle fare—o pumili ng ruta sa ibaba.
                  </>
                ) : (
                  'Search where you are starting and where you are headed to view step-by-step multicab corridors, main-road transfer corners, and local tricycle fares—or pick any popular route below.'
                )}
              </p>
            </div>
          ) : (
            commuteResult.plans.map((plan) => {
              const totalKm = plan.legs.reduce((sum, l) => sum + (l.distanceKm ?? 0), 0);
              const desktopLegs = plan.legs;
              const hasWalkLeg = plan.legs.some((l) => l.mode === 'walk');
              const originShort = formatLandmarkLabel(commuteResult.origin)
                .split(' /')[0]
                .split(' (')[0];
              const destShort = formatLandmarkLabel(commuteResult.destination)
                .split(' /')[0]
                .split(' (')[0];

              return (
                <article key={plan.id} className="surface-card space-y-3.5 overflow-hidden">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <span
                        className="badge-pill inline-block px-2.5 py-0.5 text-[10px]"
                        style={
                          plan.id === 'budget'
                            ? {
                                background: 'var(--accent-primary)',
                                color: 'var(--accent-primary-ink)',
                              }
                            : {
                                background: 'var(--accent-primary-soft)',
                                color: 'var(--ink-primary)',
                                border: '1px solid var(--border-hairline)',
                              }
                        }
                      >
                        {plan.badge}
                      </span>
                      <h3 className="text-base font-extrabold tracking-tight text-[var(--ink-primary)]">
                        {plan.label}
                      </h3>
                      <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {plan.summaryText}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="matrix-num whitespace-nowrap text-xl font-extrabold text-[var(--ink-primary)]">
                        {formatPhp(plan.totalFarePhp)}
                      </div>
                      <span className="mt-0.5 inline-block whitespace-nowrap rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)]">
                        ~{plan.estimatedMinutes} min
                      </span>
                      {totalKm > 0 && (
                        <div className="matrix-num mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                          {totalKm.toFixed(1)} km total
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Prominent Route Signboard Callout (So Commuters Don't Board the Wrong Cab) */}
                  {plan.signboardToLookFor && (
                    <div className="rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
                      <div className="flex items-start gap-2">
                        <Signpost className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-primary)]" />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                              {isTaglish ? 'Hanapin sa Signboard:' : 'Look for Signboard:'}
                            </span>
                            <span
                              className="rounded-md px-2 py-0.5 text-xs font-extrabold tracking-tight"
                              style={{
                                background: 'var(--accent-primary)',
                                color: 'var(--accent-primary-ink)',
                              }}
                            >
                              {plan.signboardToLookFor}
                            </span>
                          </div>
                          {plan.signboardWarning && (
                            <p className="text-[11px] leading-snug text-[var(--ink-secondary)]">
                              {plan.signboardWarning}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Subtle Red-Tinted National Highway Disclaimer for Direct Tricycle */}
                  {plan.highwayDisclaimer && (
                    <div
                      role="note"
                      className="flex items-start gap-2 rounded-[var(--radius-inner)] border p-3 text-xs leading-snug"
                      style={{
                        background: 'var(--alert-bg)',
                        borderColor: 'var(--alert-border)',
                        color: 'var(--alert-ink)',
                      }}
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{plan.highwayDisclaimer}</span>
                    </div>
                  )}

                  {/* MOBILE VERTICAL TRANSIT STEPPER (< 640px) — Zero Horizontal Swiping! */}
                  <ol className="space-y-0 sm:hidden" aria-label="Trip steps">
                    {/* Origin A */}
                    <li className="flex items-start gap-2.5 pb-2.5">
                      <div className="flex flex-col items-center self-stretch">
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                          style={{
                            background: 'var(--accent-primary)',
                            color: 'var(--accent-primary-ink)',
                          }}
                        >
                          A
                        </span>
                        <span className="mt-1 w-0.5 flex-1 bg-[var(--border-hairline)]" />
                      </div>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <div className="text-xs font-extrabold text-[var(--ink-primary)]">
                          {formatLandmarkLabel(commuteResult.origin)}
                        </div>
                      </div>
                    </li>

                    {/* Legs */}
                    {plan.legs.map((leg, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 pb-2.5">
                        <div className="flex flex-col items-center self-stretch">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
                            <LegModeIcon mode={leg.mode} />
                          </span>
                          <span className="mt-1 w-0.5 flex-1 border-l border-dashed border-[var(--border-hairline)]" />
                        </div>
                        <div className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-3 py-2">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-bold leading-snug text-[var(--ink-primary)]">
                              {leg.title}
                            </span>
                            <span className="matrix-num shrink-0 text-xs font-extrabold text-[var(--ink-primary)]">
                              {leg.farePhp > 0 ? formatPhp(leg.farePhp) : isTaglish ? 'Lakad' : 'Walk'}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-[var(--ink-secondary)]">
                            {leg.detail}
                          </p>
                        </div>
                      </li>
                    ))}

                    {/* Destination B */}
                    <li className="flex items-start gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[11px] font-bold text-[var(--ink-primary)]">
                        B
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <div className="text-xs font-extrabold text-[var(--ink-primary)]">
                          {formatLandmarkLabel(commuteResult.destination)}
                        </div>
                      </div>
                    </li>
                  </ol>

                  {/* DESKTOP HORIZONTAL TRANSIT TIMELINE (>= 640px) */}
                  <div className="hidden pt-1 pb-1 sm:block">
                    <div className="flex items-start justify-between gap-3">
                      {/* Node A */}
                      <div className="flex w-28 shrink-0 flex-col items-start gap-1">
                        <span
                          className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold"
                          style={{
                            background: 'var(--accent-primary)',
                            color: 'var(--accent-primary-ink)',
                          }}
                        >
                          A
                        </span>
                        <span className="line-clamp-2 text-[11px] leading-tight font-bold text-[var(--ink-primary)]">
                          {originShort}
                        </span>
                      </div>

                      {/* Legs on Horizontal Timeline (includes Walk, Multicab, and Trike legs) */}
                      {desktopLegs.map((leg, i) => (
                        <div key={i} className="flex min-w-0 flex-1 items-start gap-2.5">
                          <div className="flex min-w-0 flex-1 flex-col items-center pt-1">
                            <div className="mb-1 flex max-w-full items-center gap-1 text-[11px] font-semibold text-[var(--ink-secondary)]">
                              <LegModeIcon mode={leg.mode} />
                              <span className="truncate">{leg.title}</span>
                            </div>
                            <div
                              className={
                                leg.mode === 'walk' || (leg.mode === 'trike' && desktopLegs.length > 1)
                                  ? 'h-1 w-full rounded-full border-t-2 border-dashed border-[var(--ink-secondary)]'
                                  : 'h-1 w-full rounded-full'
                              }
                              style={
                                leg.mode === 'walk' || (leg.mode === 'trike' && desktopLegs.length > 1)
                                  ? undefined
                                  : { background: 'var(--accent-primary)' }
                              }
                            />
                            <span className="matrix-num mt-1 text-[11px] text-[var(--ink-secondary)]">
                              {leg.farePhp > 0 ? formatPhp(leg.farePhp) : isTaglish ? 'Lakad' : 'Walk'}
                            </span>
                          </div>

                          {i < desktopLegs.length - 1 && (
                            <div className="flex w-14 shrink-0 flex-col items-center gap-1 text-center">
                              <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--accent-primary)] bg-[var(--bg-elevated)]">
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ background: 'var(--accent-primary)' }}
                                />
                              </span>
                              <span className="text-[11px] leading-tight font-bold text-[var(--ink-primary)]">
                                {isTaglish ? 'Lipat' : 'Transfer'}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}

                      {/* Node B */}
                      <div className="flex w-28 shrink-0 flex-col items-end gap-1 text-right">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[11px] font-bold text-[var(--ink-primary)]">
                          B
                        </span>
                        <span className="line-clamp-2 text-[11px] leading-tight font-bold text-[var(--ink-primary)]">
                          {destShort}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Pick-up / Drop-off Main-Road Access Notes + Action Footer */}
                  <div className="flex flex-col gap-3 border-t border-[var(--border-hairline)] pt-3 sm:flex-row sm:items-end sm:justify-between">
                    <div className="space-y-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {!hasWalkLeg && plan.pickupAccessTip && (
                        <div className="text-[var(--ink-primary)]">{plan.pickupAccessTip}</div>
                      )}
                      {!hasWalkLeg && plan.dropoffAccessTip && (
                        <div className="text-[var(--ink-primary)]">{plan.dropoffAccessTip}</div>
                      )}
                      {/* Desktop step details (mobile already shows them inline per step) */}
                      <div className="hidden space-y-0.5 sm:block">
                        {plan.legs.map((leg, i) => (
                          <div key={i}>{leg.detail}</div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onOpenRouteInCalculator(
                          commuteResult.origin,
                          commuteResult.destination,
                          Boolean(plan.preferDetourOnMap)
                        )
                      }
                      className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition"
                      style={{
                        background: 'var(--accent-primary)',
                        color: 'var(--accent-primary-ink)',
                      }}
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      {plan.preferDetourOnMap
                        ? isTaglish
                          ? 'Tingnan ang side-road detour'
                          : 'View side-road detour'
                        : isTaglish
                          ? 'Buksan sa mapa'
                          : 'Open on map'}
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* Popular PPC Routes — Compact 2-Column Monochrome Directory */}
      <section className="surface-card space-y-4" aria-label="Popular Puerto Princesa Routes">
        <div>
          <h2 className="section-heading">
            {isTaglish ? 'Mga Sikat na Ruta sa PPC' : 'Popular PPC Routes'}
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            {isTaglish
              ? 'Pindutin ang kahit anong ruta para makita ang gabay sa biyahe sa itaas o sukatin sa mapa.'
              : 'Tap any route to load its step-by-step commute instructions above or measure on the map.'}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="flex flex-1 items-center gap-2 rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3">
            <Search className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isTaglish
                  ? 'Maghanap ng barangay o landmark (Libis, Airport, Robinsons, PSU…)'
                  : 'Search district or landmark (Libis, Airport, Robinsons, PSU…)'
              }
              aria-label="Search popular PPC routes"
              className="tap-target w-full bg-transparent text-xs font-medium text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)] focus:outline-none"
            />
          </div>

          <div
            className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5"
            role="tablist"
            aria-label="Route zones"
          >
            {FILTER_CHIPS.map((chip) => {
              const active = chip.id === activeFilter;
              return (
                <button
                  key={chip.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFilter(chip.id)}
                  className="min-h-[38px] shrink-0 rounded-[var(--radius-pill)] px-3.5 text-xs font-semibold transition"
                  style={
                    active
                      ? {
                          background: 'var(--accent-primary)',
                          color: 'var(--accent-primary-ink)',
                        }
                      : {
                          background: 'var(--bg-elevated)',
                          color: 'var(--ink-primary)',
                          border: '1px solid var(--border-hairline)',
                        }
                  }
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-x-6 md:grid-cols-2">
          {filteredPopularRoutes.map(({ item, from, to, distKm, fare }) => {
            const tag = isTaglish ? item.tagTaglish : item.tagEn;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setOriginId(from.id);
                  setDestinationId(to.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex min-h-[64px] w-full items-start justify-between gap-3 border-b border-[var(--border-hairline)] py-3 text-left transition hover:bg-[var(--bg-subtle)]/70 sm:items-center sm:px-2"
              >
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <span
                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--ink-primary)]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] leading-snug font-bold text-[var(--ink-primary)]">
                      {formatLandmarkLabel(from).split(' (')[0]} →{' '}
                      {formatLandmarkLabel(to).split(' (')[0]}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-[var(--ink-secondary)]">
                      <span>
                        {from.barangay} to {to.barangay} ·{' '}
                        <span className="matrix-num text-[11px]">{distKm} km</span> ({fare.billableKm}{' '}
                        km billed)
                      </span>
                      <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.2 text-[10px] font-bold uppercase tracking-wide text-[var(--ink-secondary)] sm:hidden">
                        {tag}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5 pt-0.5 sm:pt-0">
                  <span className="hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--ink-secondary)] sm:inline-block">
                    {tag}
                  </span>
                  <span className="matrix-num text-sm font-extrabold text-[var(--ink-primary)]">
                    {formatPhp(fare.activePerPassengerPhp)}
                  </span>
                </div>
              </button>
            );
          })}

          {filteredPopularRoutes.length === 0 && (
            <div className="col-span-full py-8 text-center text-sm text-[var(--ink-secondary)]">
              {isTaglish
                ? `Walang rutang tugma sa “${searchQuery}”.`
                : `No saved routes matched “${searchQuery}”.`}
            </div>
          )}
        </div>
      </section>

      <ProjectCredits />
    </div>
  );
}
