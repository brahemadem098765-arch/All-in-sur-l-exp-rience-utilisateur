import { motion } from 'framer-motion';
import type { PlayingCard } from '@/lib/blackjackFull';
import { useMuseumStore } from '@/store/useMuseumStore';

export function PlayingCardView({
  card,
  hidden = false,
  index = 0,
}: {
  card?: PlayingCard;
  hidden?: boolean;
  index?: number;
}) {
  const reducedMotion = useMuseumStore((s) => s.a11y.reducedMotion);

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: -12, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.22, delay: reducedMotion ? 0 : index * 0.06 }}
      data-magic="card"
      style={{
        width: '68px',
        height: '96px',
        borderRadius: '0.6rem',
        border: '2px solid var(--nx-gold)',
        background: hidden
          ? 'repeating-linear-gradient(135deg, #1b1136, #1b1136 8px, #2b1a54 8px, #2b1a54 16px)'
          : '#fffdf7',
        color: hidden ? '#f5f3ff' : card?.color === 'red' ? '#b91c1c' : '#111827',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '0.35rem 0.45rem',
        fontWeight: 800,
        boxShadow: '0 8px 18px rgba(0,0,0,0.45)',
        flexShrink: 0,
      }}
      aria-label={hidden || !card ? 'Hidden card' : `${card.rank} of ${card.suit}`}
    >
      {hidden || !card ? (
        <div style={{ margin: 'auto', fontSize: '1.3rem', color: 'var(--nx-gold)' }}>✦</div>
      ) : (
        <>
          <span style={{ fontSize: '0.9rem', lineHeight: 1 }}>
            {card.rank}
            {card.suit}
          </span>
          <span style={{ fontSize: '1.45rem', textAlign: 'center', lineHeight: 1 }}>{card.suit}</span>
          <span style={{ fontSize: '0.9rem', lineHeight: 1, alignSelf: 'flex-end', transform: 'rotate(180deg)' }}>
            {card.rank}
            {card.suit}
          </span>
        </>
      )}
    </motion.div>
  );
}
