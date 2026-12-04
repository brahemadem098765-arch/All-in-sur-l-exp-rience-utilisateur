interface IconProps {
  size?: number;
  className?: string;
}

export function WandIcon({ size = 20, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M4 20L15 9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M16 4V7M16 11V14M12 8H15M19 8H22" stroke="#FDE047" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16" cy="8" r="1.5" fill="#FDE047" />
    </svg>
  );
}

export function OwlIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
      <path d="M6 10C6 6.5 9.5 4 14 4C18.5 4 22 6.5 22 10V18C22 21.5 18.5 24 14 24C9.5 24 6 21.5 6 18V10Z" fill="#1E293B" stroke="#E8BE63" strokeWidth="1.8" />
      <circle cx="10.5" cy="12" r="2.6" fill="#FDE047" />
      <circle cx="17.5" cy="12" r="2.6" fill="#FDE047" />
      <circle cx="10.5" cy="12" r="1" fill="#0B1124" />
      <circle cx="17.5" cy="12" r="1" fill="#0B1124" />
      <polygon points="14,14 12,17 16,17" fill="#F59E0B" />
      <path d="M7 6L10 8M21 6L18 8" stroke="#E8BE63" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function PotionBottleIcon({ size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M9 3H15M10 3V7L5.5 15.5C4.8 17 5.9 19 7.6 19H16.4C18.1 19 19.2 17 18.5 15.5L14 7V3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M7.5 14H16.5" stroke="#4ADE80" strokeWidth="2" />
    </svg>
  );
}

export function HourglassIcon({ size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 3H18M6 21H18M8 3V7L12 12L8 17V21M16 3V7L12 12L16 17V21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function QuillIcon({ size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M20 4C13 4 7 10 5 19L10 14M20 4C18 11 14 15 9 16L5 19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function KeyIcon({ size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="8" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 12H21M18 12V15M21 12V15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function ScrollIcon({ size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 4H17C18.7 4 20 5.3 20 7V17C20 18.7 18.7 20 17 20H7C5.3 20 4 18.7 4 17V6C4 4.9 4.9 4 6 4Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 9H16M8 13H14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function StarMapIcon({ size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 2" />
      <circle cx="8" cy="10" r="1.5" fill="#FDE047" />
      <circle cx="15" cy="8" r="1.5" fill="#60A5FA" />
      <circle cx="14" cy="15" r="1.5" fill="#FDE047" />
      <path d="M8 10L15 8L14 15" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function WaxSealIcon({ size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#881337" stroke="#FDE047" strokeWidth="1.6" />
      <polygon points="12,6 13.7,10.3 18,12 13.7,13.7 12,18 10.3,13.7 6,12 10.3,10.3" fill="#FDE047" />
    </svg>
  );
}

const CHIP_PALETTE: Record<1 | 5 | 10 | 50 | 100, { rim: string; core: string; label: string }> = {
  1: { rim: '#cbd5e1', core: '#334155', label: '1' },
  5: { rim: '#f87171', core: '#7f1d1d', label: '5' },
  10: { rim: '#60a5fa', core: '#1e3a8a', label: '10' },
  50: { rim: '#4ade80', core: '#14532d', label: '50' },
  100: { rim: '#fde047', core: '#78350f', label: '100' },
};

export function LunaChipSvg({
  value = 10,
  size = 34,
}: {
  value?: 1 | 5 | 10 | 50 | 100;
  size?: number;
}) {
  const pal = CHIP_PALETTE[value];
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill={pal.core} stroke={pal.rim} strokeWidth="3.5" strokeDasharray="6 4" />
      <circle cx="20" cy="20" r="12" fill="none" stroke={pal.rim} strokeWidth="1.2" />
      <text x="20" y="23" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="800">
        {pal.label}
      </text>
    </svg>
  );
}

export function ChipStackSvg({ balance, size = 38 }: { balance: number; size?: number }) {
  const denom: 1 | 5 | 10 | 50 | 100 =
    balance >= 100 ? 100 : balance >= 50 ? 50 : balance >= 10 ? 10 : balance >= 5 ? 5 : 1;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', position: 'relative', width: size, height: size }}>
      <span style={{ position: 'absolute', left: 0, top: 2 }}>
        <LunaChipSvg value={denom} size={size - 4} />
      </span>
      <span style={{ position: 'absolute', left: 5, top: -2 }}>
        <LunaChipSvg value={denom} size={size - 4} />
      </span>
    </span>
  );
}
