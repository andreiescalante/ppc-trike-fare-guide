interface PpcTrikeIconProps {
  className?: string;
}

/**
 * Custom Puerto Princesa City (Palawan) Full-Canopy Tricycle — Shared Ride Icon.
 * Features the signature PPC wide wrap-around curved panoramic windshield covering both
 * sidecar & motorcycle, twin outer headlights, sidecar wheel + exposed front moto fork,
 * and shared passenger silhouettes inside the panoramic cab.
 */
export function PpcTrikeSharedIcon({ className = 'h-5 w-5' }: PpcTrikeIconProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Signature PPC full-width curved canopy roof & upper cowl */}
      <path
        d="M5 10.5C5.6 6.8 8.8 5 14 5C19.2 5 22.4 6.8 23 10.5L23.5 14.5C23.6 15.6 22.8 16.5 21.7 16.5H6.3C5.2 16.5 4.4 15.6 4.5 14.5L5 10.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Wide curved panoramic windshield */}
      <path
        d="M7.2 12.2L7.7 9.4C8.1 7.9 10.4 7.2 14 7.2C17.6 7.2 19.9 7.9 20.3 9.4L20.8 12.2H7.2Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Shared passengers inside the panoramic PPC cab */}
      <circle cx="10.7" cy="10.1" r="1.15" fill="currentColor" />
      <circle cx="14.2" cy="9.9" r="1.15" fill="currentColor" />
      <circle cx="17.6" cy="10.1" r="1.15" fill="currentColor" />
      {/* Iconic PPC front grille bar + twin outer headlights */}
      <circle cx="7.4" cy="14.4" r="1.05" fill="currentColor" />
      <path d="M10 14.4H18" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="20.6" cy="14.4" r="1.05" fill="currentColor" />
      {/* Left enclosed sidecar lower apron */}
      <path
        d="M6.2 16.5V19.6C6.2 20.4 6.8 21 7.6 21H12.8C13.6 21 14.2 20.4 14.2 19.6V16.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Sidecar rear wheel (left) */}
      <rect x="4.5" y="18.2" width="2.4" height="5.2" rx="1.2" fill="currentColor" />
      {/* Exposed motorcycle front fork & spoked wheel (right) */}
      <path
        d="M19.5 16.5V19.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <rect x="18.1" y="18.2" width="2.8" height="5.6" rx="1.4" fill="currentColor" />
    </svg>
  );
}

/**
 * Custom Puerto Princesa City (Palawan) Full-Canopy Tricycle — Private / Chartered Icon.
 * Features the signature PPC full-canopy tricycle profile/front with a clean private
 * chartered emblem on the upper canopy.
 */
export function PpcTrikePrivateIcon({ className = 'h-5 w-5' }: PpcTrikeIconProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Signature PPC full-width curved canopy roof & cowl */}
      <path
        d="M4.5 11.2C5.1 7.6 8.2 5.8 13.2 5.8C18.2 5.8 21.3 7.6 21.9 11.2L22.3 15C22.4 16 21.6 16.8 20.6 16.8H5.8C4.8 16.8 4 16 4.1 15L4.5 11.2Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Wide panoramic windshield with center divider (classic PPC trike look) */}
      <path
        d="M6.7 12.6L7.2 9.9C7.6 8.5 9.8 7.8 13.2 7.8C16.6 7.8 18.8 8.5 19.2 9.9L19.7 12.6H6.7Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M13.2 7.9V12.5" stroke="currentColor" strokeWidth="1.2" />
      {/* Front grille & twin outer headlights */}
      <circle cx="6.8" cy="14.7" r="1.05" fill="currentColor" />
      <path d="M9.4 14.7H17" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="19.6" cy="14.7" r="1.05" fill="currentColor" />
      {/* Left sidecar lower body */}
      <path
        d="M5.8 16.8V19.8C5.8 20.5 6.4 21.1 7.1 21.1H12C12.7 21.1 13.3 20.5 13.3 19.8V16.8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Sidecar wheel (left) & motorcycle wheel (right) */}
      <rect x="4" y="18.4" width="2.4" height="5" rx="1.2" fill="currentColor" />
      <path
        d="M18.4 16.8V19.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <rect x="17" y="18.4" width="2.8" height="5.4" rx="1.4" fill="currentColor" />
      {/* Subtle Private / Charter star badge top-right */}
      <path
        d="M23.5 3.5L24.2 5.3L26 6L24.2 6.7L23.5 8.5L22.8 6.7L21 6L22.8 5.3L23.5 3.5Z"
        fill="currentColor"
      />
    </svg>
  );
}
