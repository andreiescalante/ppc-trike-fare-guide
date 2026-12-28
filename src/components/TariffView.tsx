import { useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  Fuel,
  Percent,
} from 'lucide-react';
import {
  GAS_BRACKETS,
  ORDINANCE_1185,
  getGasBracketById,
  type FuelConfig,
  type GasBracketId,
} from '../data/ordinance1185';
import { calculateOrdinance1185Fare } from '../lib/fareCalculator';
import type { AppLanguage } from '../lib/theme';
import { PpcTrikePrivateIcon, PpcTrikeSharedIcon } from './PpcTrikeIcons';
import { ProjectCredits } from './ProjectCredits';

interface TariffViewProps {
  fuelConfig: FuelConfig;
  selectedBracketId: GasBracketId;
  language: AppLanguage;
  onSelectBracket: (id: GasBracketId) => void;
}

const DISTANCES = Array.from({ length: ORDINANCE_1185.officialMaxKm }, (_, i) => i + 1);

export function TariffView({
  fuelConfig,
  selectedBracketId,
  language,
  onSelectBracket,
}: TariffViewProps) {
  const activeBracket = getGasBracketById(selectedBracketId);
  const isTaglish = language === 'taglish';
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const faqItems = isTaglish
    ? [
        {
          q: 'Paano nagbabago ang pasahe ayon sa presyo ng gasolina (Ord. 1185)?',
          a: 'Ayon sa City Ordinance No. 1185, awtomatikong nagbabago ang minimum na pasahe ng tricycle sa Puerto Princesa depende sa presyo ng gasolina kada litro. Sa bawat ₱10.00 na pagtaas o pagbaba ng gasolina, nagbabago ng ₱2.00 ang minimum fare para sa unang 2 km, habang nananatiling +₱2.00 kada dagdag na kilometro.',
        },
        {
          q: 'Paano binibilang ang butal na kilometro at 20% discount?',
          a: 'Ang distansya sa kalsada ay ni-round sa pinakamalapit na buong kilometro (minimum 1 km). Kapag may sentimo sa 20% discount ng Senior, PWD, o Student (hal. ₱11.20), ipinapakita ang eksaktong legal na halaga at gabay sa sukli.',
        },
        {
          q: 'Tips para sa Airport, terminal, at mga looban na TODA',
          a: 'Sa Puerto Princesa International Airport, kung lalakad palabas sa main highway ay makakasakay ka ng regular shared (pasakay) fare imbes na special/pakyaw sa loob ng terminal. Para sa mga looban na barangay (gaya ng Libis o Baker’s Hill), mas tipid sumakay ng multicab hanggang kanto at lumipat sa lokal na TODA.',
        },
        {
          q: 'Saang mga kalsada bawal at pwede dumaan ang tricycle (Highway Ban)?',
          a: 'Alinsunod sa DILG MC 2020-036 at City Ordinance No. 1043 (Tricycle Route Plan), bawal bumiyahe nang tuloy-tuloy ang tricycle sa National Highway (Puerto Princesa North Road at urban South Road mula San Pedro hanggang Robinsons, San Jose, at Tiniguiban), maliban sa mga itinalagang tawiran. Pwede ang tricycle sa Malvar Street, mga itinalagang bahagi ng Rizal Avenue, at mga loobang/secondary barangay roads. Para sa mahahabang biyahe sa highway, sumakay ng multicab o jeepney (₱13–₱15).',
        },
      ]
    : [
        {
          q: 'How fuel-bracket adjustments work under City Ordinance No. 1185',
          a: 'Under City Ordinance No. 1185, Puerto Princesa City tricycle fares automatically adjust based on prevailing gasoline prices per liter, subject to the mandatory 20% discount for Senior Citizens, Persons with Disabilities (PWDs), and Students. Every ₱10.00 gasoline bracket step raises or lowers the first 2 km minimum fare by ₱2.00, while every succeeding kilometer remains +₱2.00.',
        },
        {
          q: 'How fractional kilometers and centavo discounts are handled',
          a: 'Road distance is rounded to the nearest whole kilometer (minimum 1 km), matching Puerto Princesa’s community fare calculator. When a 20% discount produces centavos (e.g. ₱11.20), the app displays both the exact legal amount and a practical cash-change hint.',
        },
        {
          q: 'Airport, bus terminal, and neighborhood tricycle tips',
          a: 'At Puerto Princesa International Airport, walking outside the terminal gate to the main highway gives you access to regular shared-ride fares instead of private chartered terminal rates. For interior side-road neighborhoods (such as Libis or Baker’s Hill), taking a multicab to the nearest main-road corner and transferring to a local neighborhood tricycle stand usually avoids private charter charges.',
        },
        {
          q: 'Which roads allow tricycles vs. National Highway restrictions?',
          a: 'Under DILG Memorandum Circular No. 2020-036 and Puerto Princesa City Ordinance No. 1043 (Tricycle Route Plan), tricycles are prohibited from continuously cruising along the National Highway (Puerto Princesa North Road and urban South Road corridors past San Pedro, Robinsons, San Jose, and Tiniguiban), except for short crossings at designated intersections. Tricycles are permitted on Malvar Street, designated city-proper stretches of Rizal Avenue, and inner secondary neighborhood roads. For long highway stretches, ride a multicab or jeepney (~₱13–₱15) or expect a tricycle to reroute via secondary roads.',
        },
      ];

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
            {ORDINANCE_1185.title} — {isTaglish ? 'Opisyal na Taripa' : 'Official Tariff'}
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] sm:text-sm">
            {fuelConfig.doeObserved.city}{' '}
            {isTaglish ? 'presyo ng gasolina' : 'observed gasoline'} (
            {fuelConfig.doeObserved.period ?? fuelConfig.effectiveDate}):{' '}
            <strong className="matrix-num text-[var(--ink-primary)]">
              ₱{fuelConfig.doeObserved.gasolineMinPhp.toFixed(2)} – ₱
              {fuelConfig.doeObserved.gasolineMaxPhp.toFixed(2)} / L
            </strong>
            {fuelConfig.doeObserved.commonPricePhp && (
              <>
                {' '}
                · {isTaglish ? 'Karaniwang presyo' : 'Common price'}:{' '}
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
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
            <PpcTrikeSharedIcon className="h-[18px] w-[18px]" />
          </span>
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              {isTaglish ? 'Regular na Pasakay (Shared)' : 'Shared Regular Fare'}
            </div>
            <p className="text-sm font-bold text-[var(--ink-primary)]">
              <span className="matrix-num">₱{activeBracket.minFarePhp}.00</span>{' '}
              {isTaglish ? 'unang 2 km,' : 'first 2 km,'}{' '}
              <span className="matrix-num">+₱2.00</span>{' '}
              {isTaglish ? 'bawat dagdag na km' : 'per succeeding km'}
            </p>
            <p className="text-xs text-[var(--ink-secondary)]">
              {isTaglish
                ? 'Awtomatikong nagbabago ng ₱2.00 ang minimum fare sa bawat ₱10.00 paggalaw ng gasolina.'
                : 'Minimum fare adjusts automatically by ₱2.00 for every ₱10.00 shift in gasoline price.'}
            </p>
          </div>
        </div>

        <div className="flex gap-3 p-4 sm:p-5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
            <Percent className="h-4 w-4" />
          </span>
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              {isTaglish ? 'Mandatory na 20% Discount' : 'Mandatory 20% Discount'}
            </div>
            <p className="text-sm font-bold text-[var(--ink-primary)]">
              {isTaglish
                ? 'Estudyante, Senior Citizen, at PWD na may valid ID'
                : 'Student, Senior Citizen, PWD with valid ID'}
            </p>
            <p className="text-xs text-[var(--ink-secondary)]">
              {isTaglish
                ? 'Sakop ang lahat ng regular na pasahe. Ipakita ang valid ID sa driver.'
                : 'Applies to Senior Citizens, PWDs, and Students on all regular fares. Carry valid ID.'}
            </p>
          </div>
        </div>

        <div className="flex gap-3 p-4 sm:p-5">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
            <PpcTrikePrivateIcon className="h-[18px] w-[18px]" />
          </span>
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              {isTaglish ? 'Special / Pakyaw na Biyahe' : 'Private / Chartered Trips'}
            </div>
            <p className="text-sm font-bold text-[var(--ink-primary)]">
              {isTaglish
                ? 'Pinag-uusapan muna bago sumakay'
                : 'Negotiated separately — confirm before boarding'}
            </p>
            <p className="text-xs text-[var(--ink-secondary)]">
              {isTaglish
                ? 'Ang pag-arkila ng buong tricycle ay hiwalay sa regular shared fare.'
                : 'Chartering the entire tricycle is negotiated separately from shared per-seat rates.'}
            </p>
          </div>
        </div>
      </section>

      {/* Official Fare Matrix (1 km – 20 km) Table */}
      <section className="surface-card !p-0 overflow-hidden" aria-labelledby="ord-1185-table-title">
        <div className="border-b border-[var(--border-hairline)] px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="ord-1185-table-title" className="text-base font-bold text-[var(--ink-primary)]">
              {isTaglish ? 'Opisyal na Fare Matrix (1 km – 20 km)' : 'Official Fare Matrix (1 km – 20 km)'}
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)] sm:hidden">
              Swipe table ↔
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            {isTaglish
              ? 'Pindutin ang kahit anong gas bracket header para i-preview sa calculator. ★ ang aktibong bracket.'
              : 'Tap any gasoline bracket column header to preview it in the calculator. ★ marks the currently active bracket.'}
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

      {/* Auto-Collapsible Single-Open FAQ Accordion */}
      <section
        className="surface-card !p-0 divide-y divide-[var(--border-hairline)] overflow-hidden"
        aria-label="Ordinance details and commuter FAQs"
      >
        {faqItems.map((item, idx) => {
          const isOpen = openFaqIndex === idx;
          return (
            <div key={idx} className="px-4 sm:px-5">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenFaqIndex((prev) => (prev === idx ? null : idx))}
                className="flex min-h-[52px] w-full items-center justify-between gap-3 py-3 text-left text-sm font-bold text-[var(--ink-primary)] focus:outline-none"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-[var(--ink-secondary)] transition-transform duration-200"
                  style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
                />
              </button>
              {isOpen && (
                <p className="pb-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {item.a}
                </p>
              )}
            </div>
          );
        })}
      </section>

      <ProjectCredits />
    </div>
  );
}
