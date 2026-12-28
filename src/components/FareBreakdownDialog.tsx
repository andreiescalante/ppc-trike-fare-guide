import { useEffect, useRef } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { ORDINANCE_1185 } from '../data/ordinance1185';
import {
  formatPhp,
  type FareCalculationResult,
  type RiderCategory,
  type TripType,
} from '../lib/fareCalculator';
import type { HighwayAdvisory } from '../lib/highwayRules';
import type { AppLanguage } from '../lib/theme';

interface FareBreakdownDialogProps {
  open: boolean;
  onClose: () => void;
  fareResult: FareCalculationResult | null;
  pickupLabel: string;
  dropoffLabel: string;
  riderCategory: RiderCategory;
  tripType: TripType;
  passengers: number;
  routeSource: 'osrm' | 'offline-estimate' | null;
  highwayAdvisory?: HighwayAdvisory | null;
  isSideRoadDetour?: boolean;
  language: AppLanguage;
}

let cachedDisplayTransitionSupport: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (cachedDisplayTransitionSupport !== undefined) return cachedDisplayTransitionSupport;
  if (
    typeof window === 'undefined' ||
    !window.CSS?.supports?.('transition-behavior', 'allow-discrete') ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === 'block';
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.CSS?.supports?.('overlay', 'auto')) &&
    canTransitionDisplay()
  );
}

export function FareBreakdownDialog({
  open,
  onClose,
  fareResult,
  pickupLabel,
  dropoffLabel,
  riderCategory,
  tripType,
  passengers,
  routeSource,
  highwayAdvisory,
  isSideRoadDetour = false,
  language,
}: FareBreakdownDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const isTaglish = language === 'taglish';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && fareResult && !dialog.open) {
      dialog.removeAttribute('data-closing');
      dialog.showModal();
    } else if ((!open || !fareResult) && dialog.open) {
      dialog.close();
    }
  }, [open, fareResult]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const closeAnimated = async () => {
      if (!dialog.open) return;
      if (!supportsTopLayerExit()) {
        dialog.setAttribute('data-closing', '');
        const animations = dialog.getAnimations({ subtree: true });
        if (animations.length > 0) {
          await Promise.race([
            Promise.allSettled(animations.map((a) => a.finished)),
            new Promise((r) => setTimeout(r, 400)),
          ]);
        }
        if (!dialog.hasAttribute('data-closing')) return;
        dialog.removeAttribute('data-closing');
      }
      dialog.close();
    };

    const handleCancel = (e: Event) => {
      if (!supportsTopLayerExit()) {
        e.preventDefault();
        void closeAnimated();
      }
    };

    const handleClose = () => {
      dialog.removeAttribute('data-closing');
      onCloseRef.current();
    };

    const handleBackdropClick = (event: MouseEvent) => {
      if ('closedBy' in HTMLDialogElement.prototype) return;
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) {
        void closeAnimated();
      }
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('click', handleBackdropClick);
    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('click', handleBackdropClick);
    };
  }, []);

  const extraCharge = fareResult
    ? fareResult.extraKm * ORDINANCE_1185.perSucceedingKmPhp
    : 0;
  const discountSaved = fareResult
    ? Number(
        (fareResult.regularPerPassengerPhp - fareResult.discountedPerPassengerPhp).toFixed(2)
      )
    : 0;

  return (
    <dialog
      ref={dialogRef}
      id="breakdown-dialog"
      className="fare-dialog"
      aria-labelledby="breakdown-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {fareResult && (
        <>
          <div className="flex items-start justify-between gap-3">
            <div>
              <span
                className="badge-pill inline-flex items-center gap-1 border border-[var(--border-hairline)] px-2.5 py-0.5"
                style={{
                  background: 'var(--accent-primary-soft)',
                  color: 'var(--ink-primary)',
                }}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {ORDINANCE_1185.title}
              </span>
              <h2 id="breakdown-title" className="section-heading mt-1.5">
                {isTaglish ? 'Detalye ng Pasahe' : 'Fare Breakdown'}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => {
                dialogRef.current?.close();
                onClose();
              }}
              aria-label="Close breakdown"
              className="tap-target flex items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] transition hover:opacity-80"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-2 text-xs text-[var(--ink-secondary)]">
            {pickupLabel} → {dropoffLabel}
          </p>

          <dl className="mt-4 divide-y divide-[var(--border-hairline)] text-sm">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[var(--ink-secondary)]">
                {isTaglish ? 'Layo sa kalsada' : 'Road distance'}
              </dt>
              <dd className="matrix-num text-[var(--ink-primary)]">
                {fareResult.rawDistanceKm.toFixed(2)} km (
                {fareResult.rawDistanceMeters.toLocaleString()} m)
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[var(--ink-secondary)]">
                {isTaglish ? 'Billed km (nearest whole)' : 'Billable km (nearest whole)'}
              </dt>
              <dd className="matrix-num text-[var(--ink-primary)]">
                {fareResult.billableKm} km
                {routeSource === 'offline-estimate' && (
                  <span className="ml-1 text-xs font-normal text-[var(--ink-secondary)]">
                    (direct estimate)
                  </span>
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[var(--ink-secondary)]">
                {isTaglish
                  ? `Unang ${ORDINANCE_1185.baseDistanceKm} km (${fareResult.bracket.shortLabel}/L)`
                  : `Base fare (first ${ORDINANCE_1185.baseDistanceKm} km · ${fareResult.bracket.shortLabel}/L)`}
              </dt>
              <dd className="matrix-num text-[var(--ink-primary)]">
                {formatPhp(fareResult.bracket.minFarePhp)}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[var(--ink-secondary)]">
                {isTaglish
                  ? `Dagdag na distansya (${fareResult.extraKm} km × ₱${ORDINANCE_1185.perSucceedingKmPhp})`
                  : `Succeeding distance (${fareResult.extraKm} km × ₱${ORDINANCE_1185.perSucceedingKmPhp})`}
              </dt>
              <dd className="matrix-num text-[var(--ink-primary)]">{formatPhp(extraCharge)}</dd>
            </div>
            {riderCategory === 'discounted' && (
              <div className="flex items-center justify-between py-2.5">
                <dt className="font-semibold text-[var(--ink-primary)]">
                  20% Student / Senior / PWD discount
                </dt>
                <dd className="matrix-num text-[var(--ink-primary)]">
                  −{formatPhp(discountSaved)}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[var(--ink-secondary)]">
                {tripType === 'shared'
                  ? isTaglish
                    ? 'Bilang ng pasahero'
                    : 'Passenger count'
                  : isTaglish
                    ? 'Uri ng biyahe'
                    : 'Trip mode'}
              </dt>
              <dd className="matrix-num text-[var(--ink-primary)]">
                {tripType === 'shared'
                  ? `× ${passengers}`
                  : isTaglish
                    ? 'Special / Pakyaw'
                    : 'Private / Chartered'}
              </dd>
            </div>
            <div className="flex items-center justify-between pt-3 pb-1">
              <dt className="text-base font-bold text-[var(--ink-primary)]">
                {isTaglish ? 'Tinatayang total' : 'Estimated total'}
              </dt>
              <dd className="matrix-num text-lg font-extrabold text-[var(--ink-primary)]">
                {tripType === 'shared'
                  ? formatPhp(fareResult.totalSharedPhp)
                  : `₱${fareResult.specialEstimateMinPhp} – ₱${fareResult.specialEstimateMaxPhp}`}
              </dd>
            </div>
          </dl>

          {highwayAdvisory?.hasRestrictedHighway && (
            <p
              className="mt-3 rounded-[var(--radius-inner)] border px-3 py-2 text-xs leading-relaxed"
              style={{
                background: 'var(--alert-bg)',
                borderColor: 'var(--alert-border)',
                color: 'var(--alert-ink)',
              }}
            >
              <strong>
                {isSideRoadDetour
                  ? isTaglish
                    ? 'Paalala sa Side-Road Detour:'
                    : 'Side-Road Detour Disclaimer:'
                  : isTaglish
                    ? 'Paalala sa National Highway:'
                    : 'National Highway Notice:'}
              </strong>{' '}
              {isSideRoadDetour
                ? isTaglish
                  ? 'Hindi makakadaan ang tricycle sa National Highway kaya ito ay tinatayang inner-road detour. Maaaring ibang kalsada ang daanan ng driver at maaaring mas mataas sa regular na pasahe ang singilin.'
                  : 'Because tricycles cannot cruise the National Highway, this shows a likely inner-road detour. Drivers may take a different side road and may charge more than normal shared fares.'
                : isTaglish
                  ? `May ~${highwayAdvisory.restrictedDistanceKm} km sa ${highwayAdvisory.restrictedRoadNames.join(' / ')} kung saan bawal bumiyahe ang regular na tricycle (DILG MC 2020-036). Gumamit ng multicab/jeepney o inaasahang dadaan sa inner roads.`
                  : `~${highwayAdvisory.restrictedDistanceKm} km uses ${highwayAdvisory.restrictedRoadNames.join(' / ')}, where commuter tricycles are restricted (DILG MC 2020-036). Consider a multicab/jeepney or expect an inner-road detour.`}
            </p>
          )}

          {fareResult.cashHint && tripType === 'shared' && (
            <p className="surface-inner mt-3 px-3 py-2 text-xs text-[var(--ink-secondary)]">
              {fareResult.cashHint}
            </p>
          )}

          {tripType === 'special' && (
            <p className="surface-inner mt-3 px-3 py-2 text-xs text-[var(--ink-secondary)]">
              {isTaglish
                ? 'Ang special/pakyaw na biyahe ay napag-uusapan (~3–4× ng regular na pasahe). Magtanong muna bago sumakay.'
                : 'Private chartered trips are negotiated estimates (~3–4× regular shared seat fare). Always agree on the total before boarding.'}
            </p>
          )}

          <form method="dialog" className="mt-5">
            <button
              type="submit"
              autoFocus
              onClick={() => onClose()}
              className="tap-target w-full rounded-[var(--radius-inner)] font-semibold transition"
              style={{
                background: 'var(--accent-primary)',
                color: 'var(--accent-primary-ink)',
              }}
            >
              {isTaglish ? 'Isara' : 'Close'}
            </button>
          </form>
        </>
      )}
    </dialog>
  );
}
