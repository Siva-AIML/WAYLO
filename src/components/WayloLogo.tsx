import React, { useId } from 'react';

interface WayloLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  subtitle?: string;
}

export const WayloLogo: React.FC<WayloLogoProps> = ({
  size = 'sm',
  showWordmark = true,
  subtitle,
}) => {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `waylo-bg-${uid}`;
  const routeGradId = `waylo-route-${uid}`;
  const roseGradId = `waylo-rose-${uid}`;

  const boxClass =
    size === 'lg'
      ? 'w-14 h-14'
      : size === 'md'
      ? 'w-11 h-11'
      : 'w-9 h-9';

  const wordClass =
    size === 'lg'
      ? 'text-2xl tracking-[0.12em]'
      : size === 'md'
      ? 'text-xl tracking-[0.1em]'
      : 'text-lg tracking-[0.1em]';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${boxClass} shrink-0`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bgGradId} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#080C14" />
            <stop offset="100%" stopColor="#000000" />
          </linearGradient>
          <linearGradient id={routeGradId} x1="12" y1="18" x2="50" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="55%" stopColor="#007BA7" />
            <stop offset="100%" stopColor="#0EA5E9" />
          </linearGradient>
          <linearGradient id={roseGradId} x1="36" y1="12" x2="54" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF70A6" />
            <stop offset="100%" stopColor="#FF2E7E" />
          </linearGradient>
        </defs>

        {/* Jet Black rounded squircle emblem */}
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          fill={`url(#${bgGradId})`}
          stroke="#1B2538"
          strokeWidth="2"
        />

        {/* Subtle cerulean horizon arc */}
        <path
          d="M14 48C23 44 41 44 50 48"
          stroke="#007BA7"
          strokeOpacity="0.45"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Aesthetic geometric W transit ribbon */}
        <path
          d="M14 21L21.5 41.5C22.2 43.4 24.8 43.4 25.6 41.6L31.4 28.4C32.1 26.8 34.4 26.8 35.1 28.4L40.4 40.6C41.2 42.4 43.8 42.3 44.5 40.4L49.5 25"
          stroke={`url(#${routeGradId})`}
          strokeWidth="5.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Origin node in crisp sky-cerulean */}
        <circle cx="14" cy="21" r="3.4" fill="#38BDF8" stroke="#000000" strokeWidth="1.5" />

        {/* Neon Rose destination beacon */}
        <circle cx="50" cy="21" r="7.5" fill="#FF2E7E" fillOpacity="0.22" />
        <circle cx="50" cy="21" r="4.6" fill={`url(#${roseGradId})`} stroke="#000000" strokeWidth="1.6" />
      </svg>

      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className={`font-display font-bold uppercase ${wordClass} text-slate-950 dark:text-white`}>
            WAY<span className="text-[#007BA7] dark:text-[#38BDF8]">L</span>
            <span className="text-[#C81259] dark:text-[#FF2E7E]">O</span>
          </span>
          {subtitle && (
            <span className="text-xs font-sans font-normal tracking-normal text-slate-600 dark:text-slate-400 mt-1">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
