import { useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  ShieldAlert,
  Ticket,
} from 'lucide-react';
import {
  ORDINANCE_1129_OVERCHARGING,
  type FuelConfig,
} from '../data/ordinance1185';
import { formatPhp } from '../lib/fareCalculator';
import type { AppLanguage } from '../lib/theme';
import { ProjectCredits } from './ProjectCredits';

interface ReportViewProps {
  fuelConfig: FuelConfig;
  language: AppLanguage;
  lastRouteSummary: string;
  lastLegalFarePhp: number | null;
}

const CITY_HALL_GMAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=Puerto+Princesa+City+New+Green+City+Hall,+Santa+Monica,+Puerto+Princesa,+Palawan';

const TAGLISH_VIOLATIONS = [
  'Pagsingil ng mas mataas na pasahe kaysa sa itinakda ng City Ordinance No. 1185.',
  'Pagtangging ibigay ang mandatory 20% discount para sa Senior Citizens, PWDs, at mga Estudyante.',
  'Sapilitang pagpapabayad ng "special / pakyaw" kahit hindi naman arkila o hindi napagkasunduan bago sumakay.',
  'Hindi pagpapaskil ng opisyal na taripa ng pasahe (Fare Matrix) sa loob ng tricycle.',
];

export function ReportView({
  fuelConfig,
  language,
  lastRouteSummary,
  lastLegalFarePhp,
}: ReportViewProps) {
  const isTaglish = language === 'taglish';
  const [bodyNumber, setBodyNumber] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [chargedPhp, setChargedPhp] = useState('');
  const [routeText, setRouteText] = useState(lastRouteSummary);
  const [copiedReport, setCopiedReport] = useState(false);

  const parsedCharged = Number.parseFloat(chargedPhp);
  const overchargeDelta =
    Number.isFinite(parsedCharged) && lastLegalFarePhp !== null
      ? Number((parsedCharged - lastLegalFarePhp).toFixed(2))
      : null;

  const handleCopyReport = async () => {
    const timestamp = new Date().toLocaleString('en-PH');
    const legalLine =
      lastLegalFarePhp !== null
        ? `Estimated Legal Fare (Ord. 1185): ${formatPhp(lastLegalFarePhp)}`
        : 'Estimated Legal Fare: Refer to City Ordinance No. 1185';
    const overchargeLine =
      overchargeDelta !== null && overchargeDelta > 0
        ? `Overcharge Amount: +${formatPhp(overchargeDelta)}`
        : null;

    const reportText = [
      'PPC Tricycle Overcharging Report (Section 3, City Ordinance No. 1129)',
      `Date & Time: ${timestamp}`,
      `Body / MTOP No.: ${bodyNumber.trim() || '[Not noted]'}`,
      `Plate No.: ${plateNumber.trim() || '[Not noted]'}`,
      `Route: ${routeText.trim() || '[Route details]'}`,
      `Fare Charged: ${chargedPhp.trim() ? `₱${chargedPhp.trim()}` : '[Amount charged]'}`,
      legalLine,
      ...(overchargeLine ? [overchargeLine] : []),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(reportText);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2400);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="mx-auto max-w-[1160px] space-y-5 px-3.5 pt-3.5 pb-24 sm:px-4 lg:pb-12">
      {/* Top Banner + Horizontal 1-2-3 Stepper (Pure Monochrome) */}
      <section className="surface-card flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:p-6">
        <div className="flex items-start gap-3.5 lg:max-w-sm">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <div>
            <span className="badge-pill inline-block border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[10px] text-[var(--ink-primary)]">
              Section 3 · City Ordinance No. 1129
            </span>
            <h2 className="section-heading mt-1.5">
              {isTaglish
                ? 'Gabay Laban sa Overcharging at Karapatan ng Pasahero'
                : 'Overcharging Guide & Passenger Rights'}
            </h2>
          </div>
        </div>

        <ol className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-3 lg:max-w-2xl">
          <li className="relative flex items-start gap-3 sm:flex-col sm:items-center sm:text-center">
            <span
              className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-extrabold"
              style={{
                borderColor: 'var(--accent-primary)',
                background: 'var(--bg-elevated)',
                color: 'var(--ink-primary)',
              }}
            >
              1
            </span>
            <div className="hidden sm:block absolute top-[18px] left-[calc(50%+24px)] right-[calc(-50%+24px)] border-t border-dashed border-[var(--border-hairline)]" />
            <div>
              <div className="text-xs font-bold text-[var(--ink-primary)]">
                {isTaglish ? 'Itala ang body at plate number' : 'Note body & plate number'}
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                {isTaglish
                  ? 'Tingnan ang nakapintang MTOP/body number sa gilid o bubong at plaka sa likod.'
                  : 'Check painted MTOP/body number on side or roof & rear plate.'}
              </p>
            </div>
          </li>

          <li className="relative flex items-start gap-3 sm:flex-col sm:items-center sm:text-center">
            <span className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-sm font-bold text-[var(--ink-secondary)]">
              2
            </span>
            <div className="hidden sm:block absolute top-[18px] left-[calc(50%+24px)] right-[calc(-50%+24px)] border-t border-dashed border-[var(--border-hairline)]" />
            <div>
              <div className="text-xs font-bold text-[var(--ink-primary)]">
                {isTaglish ? 'I-record ang ruta at singil' : 'Record route & fare charged'}
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                {isTaglish
                  ? 'Itala ang sakayan, babaan, oras ng biyahe, at halagang hiningi ng driver.'
                  : 'Note pick-up, drop-off, time of ride, and amount requested.'}
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3 sm:flex-col sm:items-center sm:text-center">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-sm font-bold text-[var(--ink-secondary)]">
              3
            </span>
            <div>
              <div className="text-xs font-bold text-[var(--ink-primary)]">
                {isTaglish ? 'Isumite sa CTFRB / City Hall' : 'Submit to CTFRB / City Hall'}
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                {isTaglish
                  ? 'Ipaabot ang detalye sa City Hall o CTFRB Traffic desk.'
                  : 'Submit noted details to City Hall or CTFRB Traffic desk.'}
              </p>
            </div>
          </li>
        </ol>
      </section>

      {/* Bottom 2-Column Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left: Prohibition to Overcharging + Stepped Monochrome Penalty Bars */}
        <section className="surface-card space-y-4 lg:col-span-6 lg:p-6">
          <div>
            <h3 className="text-base font-extrabold text-[var(--ink-primary)]">
              {isTaglish
                ? 'Pagbabawal sa Overcharging (Sec. 3, Ord. 1129)'
                : ORDINANCE_1129_OVERCHARGING.heading}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              {isTaglish
                ? 'Alinman sa mga sumusunod ay maituturing na overcharging at paglabag sa Section 3 ng City Ordinance No. 1129:'
                : 'Any of the following acts constitute overcharging and a violation under Section 3 of City Ordinance No. 1129:'}
            </p>
          </div>

          <ul className="space-y-2.5 text-xs text-[var(--ink-primary)]">
            {(isTaglish ? TAGLISH_VIOLATIONS : ORDINANCE_1129_OVERCHARGING.violations).map(
              (v, i) => (
                <li key={i} className="flex gap-2.5 leading-relaxed">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-secondary)]" />
                  <span>{v}</span>
                </li>
              )
            )}
          </ul>

          {/* Stepped Escalating Monochrome Penalty Bar Chart */}
          <div className="space-y-2 pt-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              {isTaglish
                ? 'Mga Multa sa Overcharging (Sec. 3, Ord. 1129)'
                : 'Penalties for Overcharging (Sec. 3, Ord. 1129)'}
            </div>
            <div className="grid grid-cols-3 items-end gap-1.5">
              <div
                className="flex min-h-[76px] flex-col justify-center rounded-t-xl rounded-b-md px-2.5 py-3 text-center"
                style={{
                  background: 'var(--penalty-1-bg)',
                  color: 'var(--penalty-1-ink)',
                }}
              >
                <div className="text-[10px] font-bold uppercase tracking-wide opacity-90">
                  {isTaglish ? 'Unang Paglabag' : 'First Offense'}
                </div>
                <div className="matrix-num mt-0.5 text-base font-extrabold">₱1,000.00</div>
              </div>

              <div
                className="flex min-h-[96px] flex-col justify-center rounded-t-xl rounded-b-md px-2.5 py-3 text-center"
                style={{
                  background: 'var(--penalty-2-bg)',
                  color: 'var(--penalty-2-ink)',
                }}
              >
                <div className="text-[10px] font-bold uppercase tracking-wide opacity-90">
                  {isTaglish ? 'Ikalawang Paglabag' : 'Second Offense'}
                </div>
                <div className="matrix-num mt-0.5 text-base font-extrabold">₱2,000.00</div>
              </div>

              <div
                className="flex min-h-[120px] flex-col justify-center rounded-t-xl rounded-b-md px-2 py-3 text-center"
                style={{
                  background: 'var(--penalty-3-bg)',
                  color: 'var(--penalty-3-ink)',
                }}
              >
                <div className="text-[10px] font-bold uppercase tracking-wide opacity-90">
                  {isTaglish ? 'Ikatlong Paglabag' : 'Third Offense'}
                </div>
                <div className="matrix-num mt-0.5 text-base font-extrabold">₱5,000.00</div>
                <span className="mt-1.5 inline-block rounded-full border border-current/25 px-2 py-0.5 text-[10px] font-semibold opacity-90">
                  {isTaglish ? 'Banta sa Prangkisa' : 'Franchise Risk'}
                </span>
              </div>
            </div>
          </div>

          <p className="surface-inner p-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
            {fuelConfig.ctfrbNotice}
          </p>

          {/* City Hall / CTFRB Traffic Desk Google Maps Location Card */}
          <div className="flex flex-col gap-3 rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <span
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                style={{
                  background: 'var(--accent-primary)',
                  color: 'var(--accent-primary-ink)',
                }}
              >
                <Building2 className="h-4 w-4" />
              </span>
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-[var(--ink-primary)]">
                  City Hall / CTFRB Traffic Desk
                </div>
                <p className="text-[11px] leading-snug text-[var(--ink-secondary)]">
                  New Green City Hall, Brgy. Santa Monica, Puerto Princesa City, Palawan
                </p>
              </div>
            </div>

            <a
              href={CITY_HALL_GMAPS_URL}
              target="_blank"
              rel="noreferrer"
              className="tap-target inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span>Google Maps</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          </div>
        </section>

        {/* Right: Ticket-Notched Monochrome Fare Report Slip */}
        <section className="surface-card !p-0 relative overflow-hidden lg:col-span-6">
          <div className="h-1.5 w-full" style={{ background: 'var(--accent-primary)' }} />

          <div className="p-5 pb-4 sm:px-6">
            <div className="flex items-center gap-2">
              <Ticket className="h-4 w-4 text-[var(--ink-primary)]" />
              <h3 className="text-base font-extrabold text-[var(--ink-primary)]">
                {isTaglish ? 'Slip ng Reklamo sa Pasahe' : 'Fare Report Slip'}
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              {isTaglish
                ? 'Ilagay ang body at plate number ng tricycle para makagawa ng handang kopyahin na reklamo.'
                : 'Enter the tricycle body and plate number to prepare a copy-ready complaint note.'}
            </p>
          </div>

          <div className="relative flex items-center">
            <span
              className="-ml-3 h-6 w-6 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              aria-hidden="true"
            />
            <div className="flex-1 border-t-2 border-dashed border-[var(--border-hairline)]" />
            <span
              className="-mr-3 h-6 w-6 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              aria-hidden="true"
            />
          </div>

          <div className="space-y-3.5 p-5 pt-4 sm:px-6 sm:pb-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                  Body / MTOP Number
                </span>
                <input
                  type="text"
                  value={bodyNumber}
                  onChange={(e) => setBodyNumber(e.target.value.toUpperCase())}
                  placeholder={isTaglish ? 'hal. 1428' : 'e.g. 1428'}
                  className="plate-num tap-target w-full rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-[var(--ink-primary)] placeholder:text-sm placeholder:font-normal placeholder:text-[var(--ink-secondary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                  Plate Number
                </span>
                <input
                  type="text"
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                  placeholder={isTaglish ? 'hal. 402-ABC' : 'e.g. 402-ABC'}
                  className="plate-num tap-target w-full rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-[var(--ink-primary)] placeholder:text-sm placeholder:font-normal placeholder:text-[var(--ink-secondary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                {isTaglish ? 'Rutang Dinaanan' : 'Route Taken'}
              </span>
              <input
                type="text"
                value={routeText}
                onChange={(e) => setRouteText(e.target.value)}
                placeholder={isTaglish ? 'Sakayan → Babaan' : 'Pick-up → Drop-off'}
                className="tap-target w-full rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm font-medium text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 items-end gap-2.5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                  {isTaglish ? 'Hininging Pasahe (₱)' : 'Fare Charged (₱)'}
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  value={chargedPhp}
                  onChange={(e) => setChargedPhp(e.target.value)}
                  placeholder={isTaglish ? 'hal. 50' : 'e.g. 50'}
                  className="matrix-num tap-target w-full rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-base text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </label>

              {lastLegalFarePhp !== null && (
                <div className="flex min-h-[44px] items-center justify-center rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-center text-xs font-bold text-[var(--ink-primary)]">
                  {overchargeDelta !== null && overchargeDelta > 0 ? (
                    <span className="matrix-num text-xs">
                      Legal: {formatPhp(lastLegalFarePhp)} · +{formatPhp(overchargeDelta)}{' '}
                      {isTaglish ? 'sobra' : 'overcharged'}
                    </span>
                  ) : (
                    <span className="matrix-num text-xs">
                      {isTaglish ? 'Legal na Pasahe' : 'Legal Fare'} (Ord. 1185):{' '}
                      {formatPhp(lastLegalFarePhp)}
                    </span>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopyReport}
              className="mt-1 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--radius-inner)] text-sm font-semibold transition"
              style={{
                background: 'var(--accent-primary)',
                color: 'var(--accent-primary-ink)',
              }}
            >
              {copiedReport ? (
                <>
                  <Check className="h-4 w-4" />
                  {isTaglish ? 'Nakopya na ang detalye ng reklamo' : 'Report summary copied'}
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  {isTaglish ? 'Kopyahin ang detalye ng reklamo' : 'Copy report details'}
                </>
              )}
            </button>
          </div>
        </section>
      </div>

      <ProjectCredits />
    </div>
  );
}
