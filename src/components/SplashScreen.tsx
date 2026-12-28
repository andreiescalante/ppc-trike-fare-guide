import { useEffect, useState } from 'react';
import { Pointer } from 'lucide-react';

interface SplashScreenProps {
  onDismiss: () => void;
}

/**
 * Approved real Puerto Princesa City main arterial highway geometry (projected 1:1 from OSM):
 * 1. Puerto Princesa South Road -> Tiniguiban -> San Pedro -> Puerto Princesa North Road
 * 2. Irawan-Tagburos Northern Bypass Road
 * 3. San Pedro -> Junction 1 -> Rizal/Airport Spine
 * 4. Malvar Street & Rizal Avenue Downtown Loop
 */
const PPC_PRIMARY_TRUNK =
  'M 149 681.7 L 148.5 670.2 L 148.2 658.9 L 145.4 640.7 L 143.5 630.2 L 136.6 620.6 L 124.4 594.6 L 118 581.1 L 117.7 563.1 L 117.2 537 L 116.9 526.8 L 128.3 492.3 L 133.9 475 L 138.5 461.3 L 142.6 440.9 L 146.5 425.3 L 156.2 400.9 L 178.4 375.8 L 185.7 366 L 195.6 355.2 L 200.3 347.5 L 212 349.4 L 225.2 352 L 237.9 362.5 L 253 374.3 L 268.8 376.5 L 287.8 377.4 L 312.4 376.8 L 328.4 370 L 346.4 361.6 L 354.7 358.5 L 369.3 357.9 L 380.1 362.2 L 395.9 372.9 L 405.6 379.2 L 409.8 387.1 L 413.2 400.1 L 415.5 421 L 416.9 430.7 L 420.8 440.1 L 422.2 445 L 420.6 459.8 L 422.9 478.2 L 424.7 496.4 L 425.7 506.8 L 431.8 514.7 L 442.8 522.9 L 454.8 529.7 L 466.1 535.6 L 468.3 527.8 L 469.1 509.1 L 470.6 486.1 L 472 461.2 L 473.4 439.4 L 475.1 411.8 L 475.8 388.5 L 476.3 364.3 L 477.5 343.2 L 474.5 333.2 L 468 317.2 L 461.7 301.8 L 455.6 287 L 453.5 265.1 L 451.9 245.5 L 448.6 232.2 L 439.4 212.8 L 430.9 195.5 L 421.9 177.1 L 415.5 163.8 L 410 152.8 L 415.8 127.3 L 420.7 110.6 L 425.9 92.3 L 422.3 71.4';

const PPC_IRAWAN_BYPASS =
  'M 412.6 158 L 408 157.5 L 396.4 168.5 L 388.1 179.3 L 376.2 188 L 362.5 191.5 L 355.3 197.5 L 350.8 198.3 L 341.2 195.1 L 326.3 196.7 L 306 199.1 L 291.5 206.4 L 278.7 212.2 L 268 219.3 L 264.2 227.1 L 261.8 243.5 L 260.3 259.9 L 256.2 269.3 L 249.2 282.4 L 240.5 295 L 229.8 306.3 L 218.8 317.6 L 213.3 323.5 L 213.5 335.7 L 215.4 349.9';

const PPC_SAN_PEDRO_SPINE =
  'M 467.8 537.1 L 467.1 553.7 L 469.4 569.7 L 467.8 579.7 L 470 593.5 L 470.5 613 L 466.6 623.1 L 460.4 633.4 L 455 642.5 L 448.9 657.4';

const PPC_MALVAR_ST =
  'M 377.4 644.3 L 391.1 644.9 L 410 645.6 L 418 644.2 L 425.6 639.7 L 435 631.7 L 445.6 621.4 L 454.7 612.2 L 466.4 600.4 L 469.7 596.9';

const PPC_RIZAL_AVE =
  'M 448.9 657.4 L 434.3 656.6 L 414 655.5 L 395.5 654.5 L 376.9 653.6';

/**
 * Opening Splash Choreography:
 * 1. Exact Puerto Princesa City arterial highway network draws rapidly across the canvas.
 * 2. Camera zooms in and settles out as the roads recede behind the centerpiece.
 * 3. "ppc trike. — Fare & Route Guide" lockup reveals cleanly with a smooth pure fade-out on tap.
 */
export function SplashScreen({ onDismiss }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);

  const handleContinue = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onDismiss();
    }, 360);
  };

  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        handleContinue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Tap anywhere to continue to PPC Trike Fare & Route Guide"
      onClick={handleContinue}
      className="fixed inset-0 z-[1200] flex h-dvh w-screen cursor-pointer flex-col items-center justify-between overflow-hidden overscroll-none touch-none bg-[var(--bg-canvas)] px-6 pt-[calc(28px+var(--safe-t))] pb-[calc(30px+var(--safe-b))] text-[var(--ink-primary)] select-none"
      style={{
        opacity: exiting ? 0 : 1,
        pointerEvents: exiting ? 'none' : 'auto',
        transitionProperty: 'opacity',
        transitionDuration: '360ms',
        transitionTimingFunction: 'var(--ease-out)',
      }}
    >
      {/* Background Real Puerto Princesa Highway Network (Zooms In -> Settles Out Behind Brand) */}
      <div
        className="splash-track-stage pointer-events-none absolute inset-0 flex items-center justify-center p-4"
        aria-hidden="true"
      >
        <svg viewBox="90 80 500 620" fill="none" className="h-[88%] max-h-[680px] w-auto max-w-full">
          <defs>
            <pattern id="splash-ppc-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.06"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect x="90" y="80" width="500" height="620" fill="url(#splash-ppc-grid)" />

          {/* Primary Trunk: South Road -> Tiniguiban -> San Pedro -> North Road */}
          <path
            id="ppc-fast-track"
            d={PPC_PRIMARY_TRUNK}
            stroke="var(--ink-primary)"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="splash-track-path"
          />

          {/* Northern Loop: Irawan–Tagburos Bypass */}
          <path
            d={PPC_IRAWAN_BYPASS}
            stroke="var(--ink-primary)"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="splash-track-subpath"
          />

          {/* San Pedro -> Junction 1 -> Airport / Rizal Connector */}
          <path
            d={PPC_SAN_PEDRO_SPINE}
            stroke="var(--ink-primary)"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="splash-track-subpath"
          />

          {/* Malvar St & Rizal Ave Downtown Loop */}
          <path
            d={PPC_MALVAR_ST}
            stroke="var(--ink-primary)"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="splash-track-subpath"
          />
          <path
            d={PPC_RIZAL_AVE}
            stroke="var(--ink-primary)"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="splash-track-subpath"
          />

          {/* High-speed tracer dot running along the real PPC arterial highway */}
          <circle r="5.5" fill="var(--ink-primary)">
            <animateMotion dur="1.05s" begin="0.08s" fill="freeze">
              <mpath href="#ppc-fast-track" />
            </animateMotion>
          </circle>

          {/* Geo-Projected Puerto Princesa District Labels */}
          <g fill="currentColor" fontSize="11.5" fontWeight="700" opacity="0.45">
            <circle cx="412.6" cy="158" r="4.5" />
            <text x="424" y="161" textAnchor="start">Tagburos</text>

            <circle cx="215.4" cy="349.9" r="4.5" />
            <text x="196" y="346" textAnchor="end">Irawan</text>

            <circle cx="312.4" cy="376.8" r="4" />
            <text x="312" y="362" textAnchor="middle">Sicsican</text>

            <circle cx="415.5" cy="421" r="4.5" />
            <text x="400" y="425" textAnchor="end">Santa Monica</text>

            <circle cx="425.7" cy="506.8" r="4" />
            <text x="412" y="512" textAnchor="end">Tiniguiban</text>

            <circle cx="472" cy="461.2" r="4.5" />
            <text x="484" y="465" textAnchor="start">San Manuel</text>

            <circle cx="468.3" cy="553.7" r="4.5" />
            <text x="480" y="558" textAnchor="start">San Pedro</text>

            <circle cx="377" cy="649" r="4.5" />
            <text x="364" y="653" textAnchor="end">Baywalk</text>

            <circle cx="448.9" cy="657.4" r="4.5" />
            <text x="462" y="661" textAnchor="start">Rizal / Airport</text>
          </g>
        </svg>
      </div>

      {/* Top Location Tag — Bold Black & Noticeable */}
      <div className="splash-subtext relative z-10 text-xs font-extrabold uppercase tracking-[0.2em] text-[var(--ink-primary)] sm:text-[13px]">
        PUERTO PRINCESA, PALAWAN
      </div>

      {/* Centerpiece Zoom-In / Zoom-Out Brand Lockup with subtle radial legibility halo */}
      <div
        className="splash-brand-lockup relative z-10 flex flex-col items-center rounded-3xl px-6 py-5 text-center"
        style={{
          background:
            'radial-gradient(ellipse at center, var(--bg-canvas) 52%, transparent 100%)',
        }}
      >
        <svg
          width="68"
          height="68"
          viewBox="0 0 64 64"
          fill="none"
          className="mb-4 rounded-[20px] shadow-md"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="18" fill="var(--accent-primary)" />
          <path
            d="M22 47V22C22 18.7 24.7 16 28 16H36C42.1 16 47 20.9 47 27C47 33.1 42.1 38 36 38H32"
            stroke="var(--accent-primary-ink)"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="splash-mark-path"
          />
          <circle cx="22" cy="47" r="6" fill="var(--accent-primary-ink)" />
          <circle cx="22" cy="47" r="2.4" fill="var(--accent-primary)" />
          <circle
            cx="34"
            cy="38"
            r="6.2"
            fill="var(--accent-primary)"
            stroke="var(--accent-primary-ink)"
            strokeWidth="3"
          />
        </svg>

        <h1
          className="text-4xl font-extrabold tracking-tight lowercase sm:text-5xl"
          style={{ fontVariationSettings: '"ROND" 60' }}
        >
          <span>ppc trike</span>
          <span className="text-[var(--ink-secondary)]">.</span>
        </h1>

        <p className="mt-2 text-xs font-bold uppercase tracking-[0.22em] text-[var(--ink-secondary)] sm:text-sm">
          Fare &amp; Route Guide
        </p>

        <p className="splash-subtext mt-4 max-w-xs text-xs leading-relaxed text-[var(--ink-secondary)]">
          Official tricycle fare guide under City Ordinance No. 1185 &amp; local commute assistant.
        </p>

        <p className="splash-subtext mt-3 text-[11px] font-medium text-[var(--ink-secondary)]">
          Voluntary community project by{' '}
          <span className="font-bold text-[var(--ink-primary)]">
            Christopher Andrei Escalante
          </span>
        </p>
      </div>

      {/* Bottom "Tap anywhere to continue" with Tap Icon on the Left */}
      <div className="splash-tap-hint relative z-10 flex items-center gap-2.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-5 py-2.5 text-sm font-semibold text-[var(--ink-primary)] shadow-sm">
        <Pointer className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Tap anywhere to continue</span>
      </div>
    </div>
  );
}
