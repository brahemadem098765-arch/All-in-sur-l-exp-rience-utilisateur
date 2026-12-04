import type { A11ySettings } from '@/types';

interface SvgArtProps {
  svgKey: string;
  alt: string;
  size?: number;
}

export function ExhibitSvg({ svgKey, alt, size = 120 }: SvgArtProps) {
  const renderMotif = () => {
    switch (svgKey) {
      case 'astrolabe':
      case 'compass':
        return (
          <>
            <circle cx="60" cy="60" r="42" stroke="#E8BE63" strokeWidth="2.5" strokeDasharray="6 4" />
            <circle cx="60" cy="60" r="28" stroke="#60A5FA" strokeWidth="2" />
            <polygon points="60,16 68,52 104,60 68,68 60,104 52,68 16,60 52,52" fill="#E8BE63" fillOpacity="0.85" />
            <circle cx="60" cy="60" r="6" fill="#0B1124" stroke="#E8BE63" strokeWidth="2" />
          </>
        );
      case 'tuning-fork':
      case 'sign-weaver':
        return (
          <>
            <path d="M44 26 V64 C44 76 76 76 76 64 V26" stroke="#E8BE63" strokeWidth="4" strokeLinecap="round" fill="none" />
            <line x1="60" y1="74" x2="60" y2="100" stroke="#E8BE63" strokeWidth="4" strokeLinecap="round" />
            <circle cx="32" cy="44" r="4" fill="#60A5FA" />
            <circle cx="88" cy="44" r="4" fill="#60A5FA" />
            <path d="M24 34 Q18 46 24 58 M96 34 Q102 46 96 58" stroke="#4ADE80" strokeWidth="2.5" fill="none" />
          </>
        );
      case 'helix':
      case 'dna-capsule':
        return (
          <>
            <path d="M38 22 C82 38, 38 62, 82 78 C58 92, 42 96, 38 100" stroke="#4ADE80" strokeWidth="3.5" fill="none" />
            <path d="M82 22 C38 38, 82 62, 38 78 C62 92, 78 96, 82 100" stroke="#E8BE63" strokeWidth="3.5" fill="none" />
            <line x1="45" y1="36" x2="75" y2="36" stroke="#93C5FD" strokeWidth="2" />
            <line x1="45" y1="60" x2="75" y2="60" stroke="#93C5FD" strokeWidth="2" />
            <line x1="45" y1="84" x2="75" y2="84" stroke="#93C5FD" strokeWidth="2" />
          </>
        );
      case 'phial':
      case 'algae-lamp':
      case 'mycelium':
      case 'coral':
        return (
          <>
            <path d="M50 20 H70 V38 L88 78 C91 86 85 96 76 96 H44 C35 96 29 86 32 78 L50 38 Z" fill="#4ADE80" fillOpacity="0.22" stroke="#4ADE80" strokeWidth="3" />
            <circle cx="52" cy="76" r="5" fill="#E8BE63" />
            <circle cx="67" cy="68" r="4" fill="#E8BE63" />
            <circle cx="60" cy="84" r="3" fill="#60A5FA" />
            <rect x="46" y="14" width="28" height="6" rx="3" fill="#E8BE63" />
          </>
        );
      case 'fusion-ring':
      case 'gravity-waves':
      case 'agora-ring':
        return (
          <>
            <ellipse cx="60" cy="60" rx="42" ry="22" stroke="#E8BE63" strokeWidth="3" fill="none" />
            <ellipse cx="60" cy="60" rx="42" ry="22" stroke="#C084FC" strokeWidth="2.5" fill="none" transform="rotate(60 60 60)" />
            <ellipse cx="60" cy="60" rx="42" ry="22" stroke="#60A5FA" strokeWidth="2.5" fill="none" transform="rotate(-60 60 60)" />
            <circle cx="60" cy="60" r="8" fill="#FDE047" />
          </>
        );
      case 'hex-mirror':
      case 'exo-map':
      case 'sky-network':
        return (
          <>
            <polygon points="60,18 82,30 82,54 60,66 38,54 38,30" fill="#E8BE63" fillOpacity="0.3" stroke="#E8BE63" strokeWidth="2.5" />
            <polygon points="38,54 60,66 60,90 38,102 16,90 16,66" fill="#60A5FA" fillOpacity="0.25" stroke="#E8BE63" strokeWidth="2" />
            <polygon points="82,54 104,66 104,90 82,102 60,90 60,66" fill="#60A5FA" fillOpacity="0.25" stroke="#E8BE63" strokeWidth="2" />
          </>
        );
      case 'solar-sail':
      case 'orbital-sweeper':
      case 'lunar-dome':
      case 'bio-dome':
        return (
          <>
            <polygon points="60,14 100,60 60,106 20,60" fill="#60A5FA" fillOpacity="0.2" stroke="#E8BE63" strokeWidth="2.5" />
            <line x1="60" y1="14" x2="60" y2="106" stroke="#E8BE63" strokeWidth="1.5" />
            <line x1="20" y1="60" x2="100" y2="60" stroke="#E8BE63" strokeWidth="1.5" />
            <circle cx="60" cy="60" r="9" fill="#E8BE63" />
          </>
        );
      case 'solar-cargo':
      case 'airship':
      case 'night-train':
      case 'wind-ship':
      case 'hydrofoil':
        return (
          <>
            <path d="M18 68 C24 44, 96 44, 102 68 C96 80, 24 80, 18 68 Z" fill="#F59E0B" fillOpacity="0.24" stroke="#E8BE63" strokeWidth="3" />
            <path d="M40 52 L60 22 L80 52" stroke="#60A5FA" strokeWidth="2.5" fill="none" />
            <line x1="18" y1="88" x2="102" y2="88" stroke="#4ADE80" strokeWidth="2.5" strokeDasharray="8 5" />
          </>
        );
      default:
        return (
          <>
            <rect x="24" y="24" width="72" height="72" rx="14" fill="#C084FC" fillOpacity="0.18" stroke="#E8BE63" strokeWidth="2.5" />
            <path d="M40 46 H80 M40 60 H72 M40 74 H64" stroke="#E8BE63" strokeWidth="3" strokeLinecap="round" />
            <circle cx="82" cy="76" r="8" fill="#4ADE80" />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={alt}
      style={{
        flexShrink: 0,
        borderRadius: '20px',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
      }}
    >
      <rect width="120" height="120" rx="20" fill="rgba(12, 18, 38, 0.36)" stroke="var(--border-subtle)" strokeWidth="2" />
      {renderMotif()}
    </svg>
  );
}

export function ApprenticeAvatarSvg({
  avatarId,
  size = 36,
}: {
  avatarId: A11ySettings['avatarId'];
  size?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#172140" stroke="#E8BE63" strokeWidth="2" />
      {avatarId === 'owl-scribe' && (
        <>
          <circle cx="17" cy="21" r="4" fill="#FDE047" />
          <circle cx="31" cy="21" r="4" fill="#FDE047" />
          <polygon points="24,25 21,30 27,30" fill="#E8BE63" />
        </>
      )}
      {avatarId === 'chrono-compass' && (
        <polygon points="24,8 28,20 40,24 28,28 24,40 20,28 8,24 20,20" fill="#60A5FA" />
      )}
      {avatarId === 'star-alchemist' && (
        <path d="M20 12 H28 V20 L35 34 H13 L20 20 Z" fill="#4ADE80" />
      )}
      {avatarId === 'lumen-weaver' && (
        <circle cx="24" cy="24" r="10" fill="none" stroke="#C084FC" strokeWidth="4" />
      )}
    </svg>
  );
}
