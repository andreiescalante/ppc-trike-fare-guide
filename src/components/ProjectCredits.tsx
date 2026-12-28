import { ExternalLink, HeartHandshake } from 'lucide-react';

interface ProjectCreditsProps {
  compact?: boolean;
}

export function ProjectCredits({ compact = false }: ProjectCreditsProps) {
  if (compact) {
    return (
      <div className="border-t border-[var(--border-hairline)] pt-2.5 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
        Voluntary community project by{' '}
        <a
          href="https://www.facebook.com/ca.escalante2003"
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-[var(--ink-primary)] underline decoration-[var(--border-hairline)] underline-offset-2 hover:decoration-current"
        >
          Christopher Andrei Escalante
        </a>{' '}
        to help PPC commuters avoid overpricing.
      </div>
    );
  }

  return (
    <footer className="surface-card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
          <HeartHandshake className="h-4 w-4" />
        </span>
        <div className="space-y-0.5 text-xs">
          <div className="font-bold text-[var(--ink-primary)]">
            Independent Voluntary Community Project
          </div>
          <p className="text-[var(--ink-secondary)]">
            Created by <strong className="text-[var(--ink-primary)]">Christopher Andrei Escalante</strong> to
            help Puerto Princesa locals and visitors verify official tricycle fares and avoid
            overcharging. Open-source contributions welcome.
          </p>
        </div>
      </div>

      <a
        href="https://www.facebook.com/ca.escalante2003"
        target="_blank"
        rel="noreferrer"
        className="tap-target inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-inner)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
      >
        <span>Facebook</span>
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </footer>
  );
}
