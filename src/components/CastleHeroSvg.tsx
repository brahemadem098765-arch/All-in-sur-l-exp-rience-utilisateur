export function CastleHeroSvg() {
  return (
    <svg
      viewBox="0 0 900 180"
      aria-hidden="true"
      preserveAspectRatio="xMidYMax slice"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        opacity: 0.28,
        pointerEvents: 'none',
      }}
    >
      <defs>
        <linearGradient id="castleGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e2b4d" />
          <stop offset="100%" stopColor="#090e1d" />
        </linearGradient>
      </defs>
      {/* Distant ridges */}
      <path d="M0 180 L0 120 L120 95 L250 128 L420 88 L590 124 L760 92 L900 118 L900 180 Z" fill="#0d152a" />
      {/* Castle silhouettes */}
      <path
        d="M60 180 V95 L80 65 L100 95 V180 M150 180 V80 L175 40 L200 80 V180 M240 180 V105 H350 V70 L375 30 L400 70 V105 H500 V55 L525 20 L550 55 V110 H660 V75 L685 45 L710 75 V180 M760 180 V98 L782 68 L804 98 V180 Z"
        fill="url(#castleGrad)"
      />
      {/* Lit academy windows */}
      <circle cx="175" cy="95" r="4" fill="#fde047" />
      <circle cx="375" cy="82" r="4.5" fill="#fde047" />
      <circle cx="525" cy="74" r="5" fill="#fde047" />
      <circle cx="685" cy="94" r="4" fill="#60a5fa" />
      <rect x="280" y="128" width="8" height="14" rx="4" fill="#fbbf24" />
      <rect x="430" y="124" width="8" height="14" rx="4" fill="#fbbf24" />
      <rect x="600" y="128" width="8" height="14" rx="4" fill="#4ade80" />
    </svg>
  );
}
