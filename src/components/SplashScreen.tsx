import { useEffect, useState } from 'react';
import { Pointer } from 'lucide-react';

interface SplashScreenProps {
  onDismiss: () => void;
}

/**
 * Opening Splash Choreography:
 * 1. Fast monochrome Puerto Princesa City track route sprints across the canvas.
 * 2. Camera zooms in and settles out as the track recedes cleanly behind the centerpiece.
 * 3. "ppc trike. — Fare & Route Guide" lockup reveals cleanly with a bottom tap-to-continue cue.
 */
export function SplashScreen({ onDismiss }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);

  const handleContinue = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onDismiss();
    }, 240);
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
        transform: exiting ? 'scale(0.985)' : 'scale(1)',
        transitionProperty: 'opacity, transform',
        transitionDuration: '240ms',
        transitionTimingFunction: 'var(--ease-out)',
      }}
    >
      {/* Background Fast PPC Track Route (Zooms In -> Settles Out Behind Brand) */}
      <div
        className="splash-track-stage pointer-events-none absolute inset-0 flex items-center justify-center p-4"
        aria-hidden="true"
      >
        <svg viewBox="0 0 800 500" fill="none" className="h-full max-h-[620px] w-full max-w-[920px]">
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

          {/* Faint reference PPC peninsula silhouette */}
          <path
            d="M 40 385 Q 170 355 290 390 T 560 400 T 760 368"
            stroke="currentColor"
            strokeOpacity="0.14"
            strokeWidth="1.5"
            strokeDasharray="5 5"
          />

          {/* Fast PPC City Track Loop: Baywalk -> Rizal -> Malvar -> J1 -> Kanto ng Libis -> Robinsons -> San Jose -> PSU -> Rizal */}
          <path
            id="ppc-fast-track"
            d="M 96 346 L 204 332 L 326 322 L 424 278 L 534 244 L 664 202 L 584 144 L 542 74 L 382 118 L 288 188 L 204 332"
            stroke="var(--ink-primary)"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="splash-track-path"
          />

          {/* Secondary Airport & Tiniguiban Feeder Branch */}
          <path
            d="M 476 348 L 424 278 M 326 322 L 348 214 L 382 118"
            stroke="var(--ink-secondary)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="7 5"
            className="splash-track-subpath"
          />

          {/* High-speed tracer dot running the PPC track */}
          <circle r="6" fill="var(--ink-primary)">
            <animateMotion dur="0.9s" begin="0.08s" fill="freeze">
              <mpath href="#ppc-fast-track" />
            </animateMotion>
          </circle>

          {/* Subtle Corridor Milestone Labels */}
          <g fill="currentColor" fontSize="12" fontWeight="700" opacity="0.72">
            <circle cx="204" cy="332" r="5" />
            <text x="204" y="356" textAnchor="middle">Rizal Ave</text>

            <circle cx="424" cy="278" r="5" />
            <text x="438" y="294" textAnchor="start">Junction 1</text>

            <circle cx="534" cy="244" r="5.5" />
            <text x="548" y="258" textAnchor="start">Kanto ng Libis</text>

            <circle cx="584" cy="144" r="5" />
            <text x="602" y="148" textAnchor="start">Robinsons</text>

            <circle cx="542" cy="74" r="5" />
            <text x="542" y="56" textAnchor="middle">San Jose</text>

            <circle cx="382" cy="118" r="5" />
            <text x="366" y="114" textAnchor="end">PSU</text>
          </g>
        </svg>
      </div>

      {/* Top Subtle Coordinate Tag */}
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
