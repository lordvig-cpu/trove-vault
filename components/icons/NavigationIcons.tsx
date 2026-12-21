import React from 'react';

/* ==========================================================================
   Navigation Header & Footer Icons (Theme, Audio/Media, Texture Filters)
   ========================================================================== */

/* Theme button icons, one per theme mode. Dark: an empty frame (it reads as unlit) */
export const ThemeDarkIcon = ({ className = '' }: { className?: string }) => (
  <svg
    className={`origin-center transition-transform duration-200 ease-out group-hover:scale-115 ${className}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <rect x="7" y="7" width="10" height="10" rx="1" strokeOpacity=".55" />
  </svg>
);

/* Default: a frame filled on one half */
export const ThemeDefaultIcon = ({ className = '' }: { className?: string }) => (
  <svg
    className={`origin-center transition-transform duration-200 ease-out group-hover:scale-115 ${className}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M12 5H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h5Z" fill="currentColor" stroke="none" />
    <path d="M12 5v14" />
  </svg>
);

/* Light: a filled frame */
export const ThemeLightIcon = ({ className = '' }: { className?: string }) => (
  <svg
    className={`origin-center transition-transform duration-200 ease-out group-hover:scale-115 ${className}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <rect x="7" y="7" width="10" height="10" rx="1" fill="currentColor" stroke="none" />
  </svg>
);

/* Animations State Icons */
export const AnimationsOnIcon = ({ className = '' }: { className?: string }) => (
  <svg 
    className={`origin-center transition-transform duration-200 ease-out group-hover:scale-115 ${className}`} 
    fill="currentColor" 
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <rect x="5" y="5" width="14" height="14" rx="2" />
  </svg>
);

export const AnimationsOffIcon = ({ className = '' }: { className?: string }) => (
  <svg 
    className={`origin-center transition-transform duration-200 ease-out group-hover:scale-115 ${className}`} 
    fill="currentColor" 
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <polygon points="6,4 20,12 6,20" />
  </svg>
);

/* Audio State Icons */
export const AudioOnIcon = ({ className = '' }: { className?: string }) => (
  <svg
    className={`origin-center transition-transform duration-200 ease-out group-hover:scale-115 ${className}`}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </svg>
);

export const AudioOffIcon = ({ className = '' }: { className?: string }) => (
  <svg
    className={`origin-center transition-transform duration-200 ease-out group-hover:scale-115 ${className}`}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="23" y1="9" x2="17" y2="15" />
    <line x1="17" y1="9" x2="23" y2="15" />
  </svg>
);

/* NavigationHeaderTextureFilter: Defines an SVG filter for header texture overlay */
export const NavigationBarTextureFilter = () => (
  <svg className="absolute w-0 h-0 pointer-events-none opacity-0 overflow-hidden" aria-hidden="true">
    <filter id="navigationBarTexture" x="0%" y="0%" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.04 1.8" numOctaves="5" stitchTiles="stitch" result="noise" />
      <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.85 0" in="noise" result="coloredNoise" />
      <feComposite operator="in" in="coloredNoise" in2="SourceGraphic" result="clippedNoise" />
      <feBlend mode="overlay" in="SourceGraphic" in2="clippedNoise" />
    </filter>
  </svg>
);


/* Dice Icon: randomizes the footer's theme seed colors */
export const DiceIcon = ({ className = '' }: { className?: string }) => (
  <svg
    className={`origin-center shrink-0 ${className}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
    <circle cx="8.5" cy="8.5" r="1" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="8.5" r="1" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="8.5" cy="15.5" r="1" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="15.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

/* Lock / Unlock Icons: pin a seed color so the dice skips it */
const lockProps = (className: string) => ({
  className: `origin-center shrink-0 ${className}`,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
});

export const LockIcon = ({ className = '' }: { className?: string }) => (
  <svg {...lockProps(className)}>
    <rect x="5" y="11" width="14" height="9.5" rx="2" />
    <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
  </svg>
);

export const UnlockIcon = ({ className = '' }: { className?: string }) => (
  <svg {...lockProps(className)}>
    <rect x="5" y="11" width="14" height="9.5" rx="2" />
    <path d="M8 11V7.5a4 4 0 0 1 7.5-1.9" />
  </svg>
);
