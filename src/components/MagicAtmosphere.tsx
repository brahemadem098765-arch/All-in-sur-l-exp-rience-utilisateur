import { useMuseumStore } from '@/store/useMuseumStore';

const CANDLE_POSITIONS = [
  { left: '6%', top: '16%', delay: '0s' },
  { left: '16%', top: '28%', delay: '0.9s' },
  { left: '84%', top: '16%', delay: '1.4s' },
  { left: '92%', top: '32%', delay: '0.4s' },
  { left: '11%', top: '70%', delay: '1.8s' },
  { left: '89%', top: '72%', delay: '2.1s' },
];

export function MagicAtmosphere() {
  const a11y = useMuseumStore((s) => s.a11y);
  const enabled = a11y.magicEffects && !a11y.reducedMotion && a11y.contrast !== 'high';

  if (!enabled) return null;

  return (
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1 }}>
      {CANDLE_POSITIONS.map((c, idx) => (
        <div
          key={idx}
          className="candle-glow"
          style={{
            position: 'absolute',
            left: c.left,
            top: c.top,
            animationDelay: c.delay,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div
            className="candle-flame"
            style={{
              width: '10px',
              height: '14px',
              borderRadius: '50% 50% 45% 45%',
              background: 'radial-gradient(circle, #fff7c2 10%, #fbbf24 55%, transparent 100%)',
              boxShadow: '0 0 14px rgba(251, 191, 36, 0.75)',
            }}
          />
          <div
            style={{
              width: '6px',
              height: '15px',
              borderRadius: '2px',
              background: 'linear-gradient(180deg, #f3e8cf 0%, #c8b68e 100%)',
              opacity: 0.72,
            }}
          />
        </div>
      ))}
    </div>
  );
}
