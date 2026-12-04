import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Coins, Compass, Sparkles } from 'lucide-react';
import exhibitsData from '@content/exhibits.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import { playSfx } from '@/lib/sfx';
import type { Exhibit } from '@/types';

const exhibits = exhibitsData as Exhibit[];

export function NotFound404Page() {
  const a11y = useMuseumStore((s) => s.a11y);
  const claimEasterEgg = useMuseumStore((s) => s.claimEasterEgg);
  const announce = useMuseumStore((s) => s.announce);
  const navigate = useNavigate();
  const lang = a11y.language;
  const allowMotion = a11y.magicEffects && !a11y.reducedMotion;

  const [result, setResult] = useState<string | null>(null);

  const handleCoinToss = () => {
    playSfx('coin', a11y.soundEnabled);
    if (Math.random() < 0.5) {
      const claimed = claimEasterEgg('404-coin-toss', 5);
      const msg = lang === 'fr' ? (claimed ? 'Pile ! +5 Lunas.' : 'Pile !') : claimed ? 'Heads! +5 Lunas.' : 'Heads!';
      setResult(msg);
      announce(msg);
    } else {
      const unlocked = exhibits.filter((e) => !e.unlockCostLunas);
      const pick = unlocked[Math.floor(Math.random() * unlocked.length)];
      const msg = lang === 'fr' ? 'Face ! Téléportation…' : 'Tails! Warping…';
      setResult(msg);
      announce(msg);
      window.setTimeout(() => navigate(`/objet/${pick.id}`), a11y.reducedMotion ? 80 : 600);
    }
  };

  return (
    <section
      className="glass-card"
      style={{
        maxWidth: '640px',
        margin: '1.5rem auto',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.15rem',
        alignItems: 'center',
        borderColor: 'rgba(0, 217, 255, 0.45)',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.65), 0 0 32px rgba(112, 64, 232, 0.25)',
      }}
    >
      {/* Futuristic 2046 × Magic Astral Portal Visual */}
      <div
        aria-hidden="true"
        style={{
          position: 'relative',
          width: '210px',
          height: '210px',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <motion.svg
          viewBox="0 0 220 220"
          animate={allowMotion ? { rotate: 360 } : undefined}
          transition={allowMotion ? { duration: 18, repeat: Infinity, ease: 'linear' } : undefined}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        >
          <defs>
            <radialGradient id="portalNebula404" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(0, 217, 255, 0.45)" />
              <stop offset="55%" stopColor="rgba(112, 64, 232, 0.35)" />
              <stop offset="100%" stopColor="rgba(9, 13, 28, 0)" />
            </radialGradient>
          </defs>
          <circle cx="110" cy="110" r="98" fill="url(#portalNebula404)" />
          <circle cx="110" cy="110" r="94" fill="none" stroke="#00d9ff" strokeWidth="2" strokeDasharray="10 7" />
          <circle cx="110" cy="110" r="76" fill="none" stroke="#d6a84f" strokeWidth="2.5" strokeDasharray="4 6" />
          <polygon
            points="110,18 192,158 28,158"
            fill="none"
            stroke="rgba(196, 181, 253, 0.55)"
            strokeWidth="1.5"
          />
          <polygon
            points="110,202 28,62 192,62"
            fill="none"
            stroke="rgba(214, 168, 79, 0.45)"
            strokeWidth="1.5"
          />
        </motion.svg>

        <motion.div
          animate={allowMotion ? { y: [-4, 4, -4] } : undefined}
          transition={allowMotion ? { duration: 3.4, repeat: Infinity, ease: 'easeInOut' } : undefined}
          className="font-tech hero-gold-title"
          style={{
            position: 'relative',
            fontSize: '3.2rem',
            fontWeight: 900,
            letterSpacing: '0.08em',
          }}
        >
          404
        </motion.div>
      </div>

      <h1 className="ink-reveal" style={{ margin: 0, fontSize: 'clamp(1.5rem, 3vw, 2rem)' }}>
        {lang === 'fr' ? 'Faille Temporelle 404' : '404 Chrono-Rift'}
      </h1>

      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '1rem' }}>
        {lang === 'fr'
          ? 'Portail magique vers 2046 actif.'
          : 'Magic portal to 2046 active.'}
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.7rem', justifyContent: 'center' }}>
        <button type="button" className="btn btn-magical" onClick={handleCoinToss}>
          <Coins size={17} aria-hidden="true" />
          {lang === 'fr' ? 'Pile ou Face' : 'Coin Toss'}
        </button>
        <Link to="/casino" className="btn btn-cyber">
          <Sparkles size={17} aria-hidden="true" />
          Casino
        </Link>
        <Link to="/" className="btn btn-gold">
          <Compass size={17} aria-hidden="true" />
          {lang === 'fr' ? 'Accueil' : 'Home'}
        </Link>
      </div>

      {result && (
        <p role="status" className="badge badge-cyan">
          {result}
        </p>
      )}
    </section>
  );
}
