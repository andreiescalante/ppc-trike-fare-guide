import {
  CarFront,
  ChevronDown,
  ExternalLink,
  Fuel,
  Percent,
  ShieldCheck,
} from 'lucide-react';
import {
  GAS_BRACKETS,
  ORDINANCE_1185,
  getGasBracketById,
  type FuelConfig,
  type GasBracketId,
} from '../data/ordinance1185';
import { calculateOrdinance1185Fare } from '../lib/fareCalculator';
import { ProjectCredits } from './ProjectCredits';

interface TariffViewProps {
  fuelConfig: FuelConfig;
  selectedBracketId: GasBracketId;
  onSelectBracket: (id: GasBracketId) => void;
}

const DISTANCES = Array.from({ length: ORDINANCE_1185.officialMaxKm }, (_, i) => i + 1);

export function TariffView({
  fuelConfig,
  selectedBracketId,
  onSelectBracket,
}: TariffViewProps) {
  const activeBracket = getGasBracketById(selectedBracketId);

  return (
    <div className="mx-auto max-w-[1160px] space-y-5 px-3.5 pt-3.5 pb-24 sm:px-4 lg:pb-12">
      {/* Official Monochrome Document Header */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="badge-pill inline-flex items-center gap-1.5 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[var(--ink-primary)]">
            <Fuel className="h-3.5 w-3.5" />
            DOE Region IV-B Fuel Monitor
          </span>
          <h2 className="text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-[26px]">
            {ORDINANCE_1185.title} — Official Tariff
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] sm:text-sm">
            {fuelConfig.doeObserved.city} observed gasoline ({fuelConfig.doeObserved.period ?? fuelConfig.effectiveDate}):{' '}
            <strong className="matrix-num text-[var(--ink-primary)]">
              ₱{fuelConfig.doeObserved.gasolineMinPhp.toFixed(2)} – ₱
              {fuelConfig.doeObserved.gasolineMaxPhp.toFixed(2)} / L
            </strong>
            {fuelConfig.doeObserved.commonPricePhp && (
              <>
                {' '}
                · Common price:{' '}
                <strong className="matrix-num text-[var(--ink-primary)]">
                  ₱{fuelConfig.doeObserved.commonPricePhp.toFixed(2)}/L
                </strong>
              </>
            )}
          </p>
        </div>

        <a
          href={fuelConfig.doeObserved.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="tap-target inline-flex items-center gap-1.5 rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 text-xs font-semibold text-[var(--ink-primary)] shadow-xs transition hover:border-[var(--accent-primary)]"
        >
          Open DOE South Luzon
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </section>

      {/* Unified 3-Column Official Summary Strip */}
      <section
        className="surface-card !p-0 grid grid-cols-1 divide-y divide-[var(--border-hairline)] md:grid-cols-3 md:divide-x md:divide-y-0"
        aria-label="Fare rules summary"
      >
        <div className="flex gap-3 p-4 sm:p-5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              Shared Regular Fare
            </div>
            <p className="text-sm font-bold text-[var(--ink-primary)]">
              <span className="matrix-num">₱{activeBracket.minFarePhp}.00</span> first 2 km,{' '}
              <span className="matrix-num">+₱2.00</span> per succeeding km
            </p>
            <p className="text-xs text-[var(--ink-secondary)]">
              Minimum fare adjusts automatically by ₱2.00 for every ₱10.00 shift in gasoline price.
            </p>
          </div>
        </div>

        <div className="flex gap-3 p-4 sm:p-5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
            <Percent className="h-4 w-4" />
          </span>
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              Mandatory 20% Discount
            </div>
            <p className="text-sm font-bold text-[var(--ink-primary)]">
              Student, Senior Citizen, PWD with valid ID
            </p>
            <p className="text-xs text-[var(--ink-secondary)]">
              Applies to Senior Citizens, PWDs, and Students on all regular fares. Carry valid ID.
            </p>
          </div>
        </div>

        <div className="flex gap-3 p-4 sm:p-5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
            <CarFront className="h-4 w-4" />
          </span>
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              Special / Pakyaw Trips
            </div>
            <p className="text-sm font-bold text-[var(--ink-primary)]">
              Negotiated separately — confirm before boarding
            </p>
            <p className="text-xs text-[var(--ink-secondary)]">
              Chartering the entire tricycle is negotiated separately from shared rates.
            </p>
          </div>
        </div>
      </section>

      {/* Official Fare Matrix (1 km – 20 km) Table */}
      <section className="surface-card !p-0 overflow-hidden" aria-labelledby="ord-1185-table-title">
        <div className="border-b border-[var(--border-hairline)] px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="ord-1185-table-title" className="text-base font-bold text-[var(--ink-primary)]">
              Official Fare Matrix (1 km – 20 km)
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)] sm:hidden">
              Swipe table ↔
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Tap any gasoline bracket column header to preview it in the calculator. ★ marks the
            currently active bracket.
          </p>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="ord-1185-table-title"
          className="tariff-table-wrapper"
        >
          <table className="tariff-table text-center">
            <caption className="sr-only">
              Puerto Princesa City Ordinance No. 1185 official tricycle fare matrix from 1 to 20
              kilometers across gasoline price brackets
            </caption>
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 z-[3] border-r border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-3 text-xs font-bold uppercase text-[var(--ink-secondary)] sm:px-4"
                >
                  KM
                </th>
                {GAS_BRACKETS.map((b) => {
                  const isSelected = b.id === selectedBracketId;
                  const isActive = b.id === fuelConfig.activeBracketId;
                  return (
                    <th
                      key={b.id}
                      scope="col"
                      className="border-b border-[var(--border-hairline)] p-0"
                      style={{
                        background: isSelected ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                        color: isSelected ? 'var(--accent-primary-ink)' : 'var(--ink-primary)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectBracket(b.id)}
                        className="tap-target flex w-full flex-col items-center justify-center px-3 py-2.5 text-xs font-bold transition"
                      >
                        <span>{b.shortLabel}</span>
                        <span className="matrix-num text-[10px] opacity-90">
                          Min ₱{b.minFarePhp} {isActive ? '★ Active' : ''}
                        </span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {DISTANCES.map((km) => (
                <tr key={km}>
                  <th
                    scope="row"
                    className="matrix-num border-r border-b border-[var(--border-hairline)] px-3.5 py-2.5 text-[var(--ink-primary)] sm:px-4"
                  >
                    {km}
                  </th>
                  {GAS_BRACKETS.map((b) => {
                    const fare = calculateOrdinance1185Fare({
                      distanceKm: km,
                      bracketId: b.id,
                    });
                    const isSelected = b.id === selectedBracketId;
                    return (
                      <td
                        key={b.id}
                        className="matrix-num border-b border-[var(--border-hairline)] px-3 py-2.5"
                        style={{
                          background: isSelected
                            ? 'var(--accent-primary-soft)'
                            : 'var(--bg-elevated)',
                          color: 'var(--ink-primary)',
                          fontWeight: isSelected ? 800 : 500,
                        }}
                      >
                        ₱{fare.regularPerPassengerPhp.toFixed(2)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Unified Official Notes & FAQ Accordion Panel */}
      <section
        className="surface-card !p-0 divide-y divide-[var(--border-hairline)] overflow-hidden"
        aria-label="Ordinance details and commuter FAQs"
      >
        <details className="group px-5 py-1">
          <summary className="flex min-h-[50px] cursor-pointer list-none items-center justify-between gap-2 text-sm font-bold text-[var(--ink-primary)]">
            <span>How fuel-bracket adjustments work under City Ordinance No. 1185</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-[var(--ink-secondary)] transition group-open:rotate-180" />
          </summary>
          <p className="pb-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
            “The following shall be fixed fares for motorcycle [tricycle] in the City of Puerto
            Princesa. The minimum fare shall be automatically adjusted based on the prevailing price
            of gasoline, subject to the mandatory twenty percent (20%) discount laws for senior
            citizen, person with disability and student.” Every ₱10.00 bracket step raises or lowers
            the first 2 km minimum fare by ₱2.00, while every succeeding kilometer remains +₱2.00.
          </p>
        </details>

        <details className="group px-5 py-1">
          <summary className="flex min-h-[50px] cursor-pointer list-none items-center justify-between gap-2 text-sm font-bold text-[var(--ink-primary)]">
            <span>How fractional kilometers and centavo discounts are handled</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-[var(--ink-secondary)] transition group-open:rotate-180" />
          </summary>
          <p className="pb-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Road distance is rounded to the nearest whole kilometer (minimum 1 km), matching Puerto
            Princesa’s community fare calculator. When a 20% discount produces centavos (e.g.
            ₱11.20), the app displays both the exact legal amount and a practical cash-change hint.
          </p>
        </details>

        <details className="group px-5 py-1">
          <summary className="flex min-h-[50px] cursor-pointer list-none items-center justify-between gap-2 text-sm font-bold text-[var(--ink-primary)]">
            <span>Airport, terminal, and interior TODA tips</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-[var(--ink-secondary)] transition group-open:rotate-180" />
          </summary>
          <p className="pb-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
            At Puerto Princesa International Airport, walking outside the gate to the main highway
            gives access to regular shared fares instead of chartered terminal rates. For interior
            barangay roads (such as Libis or Baker’s Hill), taking a multicab to the nearest{' '}
            <em>kanto</em> and transferring to the local TODA usually avoids special-trip charges.
          </p>
        </details>
      </section>

      <ProjectCredits />
    </div>
  );
}
