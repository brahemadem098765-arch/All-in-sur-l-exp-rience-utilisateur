import { Volume2, VolumeX } from 'lucide-react';
import { ExhibitSvg } from '@/components/SvgArt';

export function MovingPortraitFrame({
  svgKey,
  alt,
  inventor,
  quote,
  speaking,
  ttsSupported,
  onToggleTts,
  listenLabel,
  stopLabel,
}: {
  svgKey: string;
  alt: string;
  inventor: string;
  quote: string;
  speaking: boolean;
  ttsSupported: boolean;
  onToggleTts: () => void;
  listenLabel: string;
  stopLabel: string;
}) {
  return (
    <div
      className="parchment-card"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '1.1rem',
        alignItems: 'center',
        borderWidth: '3px',
      }}
    >
      <div
        className="moving-portrait"
        style={{
          padding: '0.5rem',
          borderRadius: '0.9rem',
          border: '3px solid var(--brass-trim)',
          background: 'linear-gradient(145deg, #2b1d10, #12182c)',
          boxShadow: 'inset 0 0 14px rgba(232,190,99,0.28)',
        }}
      >
        <ExhibitSvg svgKey={svgKey} alt={alt} size={118} />
      </div>

      <div style={{ flex: '1 1 240px', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
        <span className="badge" style={{ alignSelf: 'flex-start', borderColor: 'var(--brass-trim)' }}>
          ✦ {inventor}
        </span>
        <blockquote
          className="font-editorial"
          style={{
            margin: 0,
            fontSize: '1.15rem',
            fontStyle: 'italic',
            color: 'var(--accent-gold-strong)',
          }}
        >
          “{quote}”
        </blockquote>
        <div>
          <button
            type="button"
            className={`btn ${speaking ? 'btn-primary' : ''}`}
            onClick={onToggleTts}
            disabled={!ttsSupported}
          >
            {speaking ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
            {speaking ? stopLabel : listenLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export type CuratorTell = 'neutral' | 'sweating' | 'brow-raised' | 'monocle-flash';

export function CuratorPokerAvatar({
  tell,
  label,
}: {
  tell: CuratorTell;
  label: string;
}) {
  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem' }}>
      <svg width="96" height="96" viewBox="0 0 96 96" role="img" aria-label={label}>
        <circle cx="48" cy="48" r="44" fill="#1b1428" stroke="#d4a64a" strokeWidth="3" />
        {/* Top Hat */}
        <rect x="28" y="10" width="40" height="18" rx="4" fill="#0b1020" stroke="#e8be63" strokeWidth="1.8" />
        <line x1="20" y1="28" x2="76" y2="28" stroke="#e8be63" strokeWidth="3" strokeLinecap="round" />
        {/* Face */}
        <circle cx="48" cy="52" r="20" fill="#f1d2b6" />
        {/* Eyes */}
        <circle cx="40" cy="48" r="3" fill="#17130e" />
        <circle cx="56" cy="48" r="3" fill="#17130e" />
        {/* Monocle */}
        <circle
          cx="56"
          cy="48"
          r="7"
          fill={tell === 'monocle-flash' ? '#fde047' : 'none'}
          fillOpacity={tell === 'monocle-flash' ? 0.45 : 0}
          stroke="#d4a64a"
          strokeWidth="2"
        />
        {/* Eyebrows */}
        <path
          d={tell === 'brow-raised' ? 'M34 40 Q40 35 45 41' : 'M34 42 Q40 40 45 42'}
          stroke="#17130e"
          strokeWidth="2.2"
          fill="none"
        />
        <path
          d={tell === 'brow-raised' ? 'M50 37 Q56 32 62 39' : 'M50 42 Q56 40 62 42'}
          stroke="#17130e"
          strokeWidth="2.2"
          fill="none"
        />
        {/* Smile / Smirk */}
        <path
          d={tell === 'sweating' ? 'M41 62 Q48 59 55 62' : 'M40 60 Q48 66 56 60'}
          stroke="#7c2d12"
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
        />
        {/* Sweat bead */}
        {tell === 'sweating' && (
          <path d="M68 42 C71 46 71 50 68 51 C65 50 65 46 68 42 Z" fill="#60a5fa" />
        )}
      </svg>
    </div>
  );
}
