import type { HouseId } from '@/types';

export function HouseCrestSvg({
  house,
  size = 56,
}: {
  house: HouseId;
  size?: number;
}) {
  const palette: Record<HouseId, { bg: string; border: string; accent: string }> = {
    etheria: { bg: '#0d2b1d', border: '#4ade80', accent: '#bbf7d0' },
    forgelume: { bg: '#2f1907', border: '#f59e0b', accent: '#fde68a' },
    sideralis: { bg: '#0c1d3d', border: '#60a5fa', accent: '#bfdbfe' },
    chronovale: { bg: '#25113d', border: '#c084fc', accent: '#e9d5ff' },
  };
  const p = palette[house];

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path
        d="M12 10 H52 V34 C52 47 32 56 32 56 C32 56 12 47 12 34 Z"
        fill={p.bg}
        stroke={p.border}
        strokeWidth="2.8"
      />
      <path
        d="M16 14 H48 V33 C48 43 32 51 32 51 C32 51 16 43 16 33 Z"
        fill="none"
        stroke="#e8be63"
        strokeWidth="1"
        opacity="0.7"
      />
      {house === 'etheria' && (
        <path
          d="M32 19 C39 24 41 34 32 42 C23 34 25 24 32 19 Z M32 23 V42"
          fill={p.border}
          fillOpacity="0.35"
          stroke={p.accent}
          strokeWidth="2"
        />
      )}
      {house === 'forgelume' && (
        <>
          <circle cx="32" cy="31" r="9" fill="none" stroke={p.border} strokeWidth="3" strokeDasharray="4 3" />
          <circle cx="32" cy="31" r="4" fill={p.accent} />
        </>
      )}
      {house === 'sideralis' && (
        <polygon
          points="32,17 35.5,27.5 46,31 35.5,34.5 32,45 28.5,34.5 18,31 28.5,27.5"
          fill={p.accent}
        />
      )}
      {house === 'chronovale' && (
        <path
          d="M22 21 H42 L32 32 L42 43 H22 L32 32 Z"
          fill={p.border}
          fillOpacity="0.35"
          stroke={p.accent}
          strokeWidth="2"
        />
      )}
    </svg>
  );
}
