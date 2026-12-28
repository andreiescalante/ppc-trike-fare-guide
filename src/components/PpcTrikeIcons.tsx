interface PpcTrikeIconProps {
  className?: string;
}

/**
 * Commuter Clarity — Shared Ride (Group of commuters)
 */
export function PpcTrikeSharedIcon({ className = 'h-4 w-4' }: PpcTrikeIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="3.5" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a3.5 3.5 0 0 1 0 6.75" />
    </svg>
  );
}

/**
 * Commuter Clarity — Private / Chartered Ride (Clean Solo Passenger, no extra +/star badge)
 */
export function PpcTrikePrivateIcon({ className = 'h-4 w-4' }: PpcTrikeIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="3.5" />
    </svg>
  );
}
