interface BrandLogoProps {
  onClick?: () => void;
}

/**
 * PPC Trike Guide — Monochrome "Kanto Turn (A -> B)" Mark & Wordmark
 */
export function BrandLogo({ onClick }: BrandLogoProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex shrink-0 items-center gap-2.5 rounded-xl pr-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
      aria-label="ppc trike. — Go to Fare Calculator"
    >
      <svg
        width="34"
        height="34"
        viewBox="0 0 64 64"
        fill="none"
        className="shrink-0 transition-transform duration-150 group-active:scale-95"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill="var(--accent-primary)" />
        <path
          d="M22 47V22C22 18.7 24.7 16 28 16H36C42.1 16 47 20.9 47 27C47 33.1 42.1 38 36 38H32"
          stroke="var(--accent-primary-ink)"
          strokeWidth="7.5"
          strokeLinecap="round"
          strokeLinejoin="round"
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

      <div className="min-w-0 leading-tight">
        <div
          className="flex items-baseline gap-1.5 whitespace-nowrap text-[15px] font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-base"
          style={{ fontVariationSettings: '"ROND" 60' }}
        >
          <span className="lowercase">
            ppc trike<span className="text-[var(--ink-secondary)]">.</span>
          </span>
          <span className="text-[11px] font-bold tracking-tight text-[var(--ink-secondary)] sm:hidden">
            Fare Guide
          </span>
        </div>
        <p className="hidden truncate text-[11px] font-medium text-[var(--ink-secondary)] sm:block">
          Fare Guide · Puerto Princesa · Ord. 1185
        </p>
      </div>
    </button>
  );
}
