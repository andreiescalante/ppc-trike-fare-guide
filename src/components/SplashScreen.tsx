import { useEffect, useState } from 'react';
import { Pointer } from 'lucide-react';

interface SplashScreenProps {
  onDismiss: () => void;
}

/**
 * Exact real Puerto Princesa City arterial road loop projected from OpenStreetMap road geometry:
 * Baywalk -> Rizal Ave -> SM Malvar -> Junction 1 -> Kanto ng Libis -> Robinsons -> San Jose -> City Hall -> PSU -> Tiniguiban -> Rizal Ave
 */
const PPC_REAL_ROAD_LOOP =
  'M 272.2 445 L 288.2 442.5 L 285.4 432.6 L 287.8 415.9 L 327.1 417.6 L 380.7 420.4 L 380.8 417.1 L 381.4 377.3 L 375.5 371.6 L 421.8 324.6 L 447.6 329.7 L 495.3 324.5 L 503.9 343.1 L 503.2 349.7 L 497.9 349.6 L 494.3 366.8 L 470.6 365.9 L 465.9 365.8 L 472.6 356.8 L 472.5 348.4 L 503.2 349.7 L 503.8 342.4 L 493.8 324.5 L 489.4 305.3 L 505.2 297.6 L 510.2 294.8 L 512 266.7 L 525.7 264.6 L 527.3 252.4 L 525.1 241.2 L 527.8 240.9 L 522.8 219.9 L 520 220 L 520.3 196.3 L 517.2 184.1 L 519.4 173 L 517.3 166.4 L 509.3 167 L 499.3 167.8 L 500.1 170.9 L 479 174.1 L 481 147.2 L 496.7 99.4 L 493.4 78.1 L 487.3 78.5 L 486 61.3 L 487.3 78.5 L 427.3 81.2 L 426.4 94 L 345.8 80.6 L 336.6 55 L 330.1 55 L 313.7 55.1 L 312.6 72.4 L 325.1 113.1 L 319.9 126.3 L 314.7 128.4 L 308.9 132.2 L 317.3 132.3 L 327.6 108.3 L 343.6 107.1 L 352.1 183.8 L 378.8 206.8 L 367.3 218.9 L 364.9 221.6 L 378.8 206.8 L 418.8 229.5 L 417.4 254.2 L 421.3 280.1 L 418.7 297.2 L 422.2 318.1 L 422.9 354.4 L 396.2 400.8 L 388.6 421.1 L 327.1 417.6';

/**
 * Opening Splash Choreography:
 * 1. Real Puerto Princesa street-snapped road loop draws rapidly across the canvas.
 * 2. Camera zooms in and settles out as the track recedes behind the centerpiece.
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
      className="fixed inset-0 z-[1200] flex cursor-pointer flex-col items-center justify-between overflow-hidden bg-[var(--bg-canvas)] px-6 pt-[calc(28px+var(--safe-t))] pb-[calc(30px+var(--safe-b))] text-[var(--ink-primary)] select-none"
      style={{
        opacity: exiting ? 0 : 1,
        pointerEvents: exiting ? 'none' : 'auto',
        transitionProperty: 'opacity',
        transitionDuration: '360ms',
        transitionTimingFunction: 'var(--ease-out)',
      }}
    >
      {/* Background Real Puerto Princesa Road Loop (Zooms In -> Settles Out Behind Brand) */}
      <div
        className="splash-track-stage pointer-events-none absolute inset-0 flex items-center justify-center p-4"
        aria-hidden="true"
      >
        <svg viewBox="0 0 800 500" fill="none" className="h-full max-h-[640px] w-full max-w-[920px]">
          <defs>
            <pattern id="splash-ppc-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.06"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="800" height="500" fill="url(#splash-ppc-grid)" />

          {/* Real street-by-street Puerto Princesa City road geometry */}
          <path
            id="ppc-fast-track"
            d={PPC_REAL_ROAD_LOOP}
            stroke="var(--ink-primary)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="splash-track-path"
          />

          {/* Secondary Airport & Libis Interior Feeder Roads */}
          <path
            d="M 503.2 349.7 L 542 365 M 506.8 303 L 575 268"
            stroke="var(--ink-secondary)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="6 4"
            className="splash-track-subpath"
          />

          {/* High-speed tracer dot running along the real PPC road geometry */}
          <circle r="5.5" fill="var(--ink-primary)">
            <animateMotion dur="0.95s" begin="0.08s" fill="freeze">
              <mpath href="#ppc-fast-track" />
            </animateMotion>
          </circle>

          {/* Real Geo-Projected Puerto Princesa Corridor Labels */}
          <g fill="currentColor" fontSize="11.5" fontWeight="700" opacity="0.72">
            <circle cx="261" cy="448.4" r="4" />
            <text x="250" y="452" textAnchor="end">Baywalk</text>

            <circle cx="326.9" cy="421.9" r="4.5" />
            <text x="327" y="442" textAnchor="middle">Rizal Ave</text>

            <circle cx="470.7" cy="364.9" r="4.5" />
            <text x="466" y="384" textAnchor="middle">Junction 1</text>

            <circle cx="506.8" cy="303" r="5" />
            <text x="520" y="307" textAnchor="start">Kanto ng Libis</text>

            <circle cx="509.2" cy="166.5" r="4.5" />
            <text x="522" y="170" textAnchor="start">Robinsons</text>

            <circle cx="485.1" cy="61.2" r="4.5" />
            <text x="485" y="46" textAnchor="middle">San Jose</text>

            <circle cx="330.1" cy="53.2" r="4.5" />
            <text x="330" y="38" textAnchor="middle">City Hall</text>

            <circle cx="314.8" cy="128.7" r="4.5" />
            <text x="300" y="132" textAnchor="end">PSU</text>

            <circle cx="367" cy="218.7" r="4" />
            <text x="354" y="222" textAnchor="end">Tiniguiban</text>
          </g>
        </svg>
      </div>

      {/* Top Subtle Location Tag */}
      <div className="splash-subtext relative z-10 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-secondary)]">
        Puerto Princesa City · Palawan
      </div>

      {/* Centerpiece Zoom-In / Zoom-Out Brand Lockup */}
      <div className="splash-brand-lockup relative z-10 flex flex-col items-center text-center">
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
