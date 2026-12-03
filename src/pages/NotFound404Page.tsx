import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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

  const [flipping, setFlipping] = useState(false);
  const [result, setResult] = useState<{ side: 'pile' | 'face'; message: string } | null>(null);

  const handleCoinToss = () => {
    if (flipping) return;
    setFlipping(true);
    playSfx('coin', a11y.soundEnabled);

    const resolve = () => {
      setFlipping(false);
      const isHeads = Math.random() < 0.5;
      if (isHeads) {
        const claimed = claimEasterEgg('404-coin-toss', 5);
        const msg =
          lang === 'fr'
            ? claimed
              ? 'Pile ! La pièce d’Arcanum vous offre +5 Lunas de consolation.'
              : 'Pile ! La pièce scintille doucement dans votre main.'
            : claimed
              ? 'Heads! The Arcanum coin grants you +5 consolation Lunas.'
              : 'Heads! The coin shimmers gently in your hand.';
        setResult({ side: 'pile', message: msg });
        announce(msg);
      } else {
        const unlocked = exhibits.filter((e) => !e.unlockCostLunas);
        const pick = unlocked[Math.floor(Math.random() * unlocked.length)];
        const msg =
          lang === 'fr'
            ? `Face ! Un passage secret s’ouvre vers « ${pick.title.fr} »…`
            : `Tails! A secret passage opens toward "${pick.title.en}"…`;
        setResult({ side: 'face', message: msg });
        announce(msg);
        window.setTimeout(() => navigate(`/objet/${pick.id}`), a11y.reducedMotion ? 100 : 900);
      }
    };

    if (a11y.reducedMotion) {
      resolve();
    } else {
      window.setTimeout(resolve, 650);
    }
  };

  return (
    <section className="card" style={{ maxWidth: '680px', margin: '1rem auto', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
      <p className="badge" style={{ borderColor: 'var(--accent-gold)' }}>404 · Arcanum 2046</p>
      <h1 style={{ margin: 0 }}>
        {lang === 'fr'
          ? 'Cette salle est fermée… ou jamais construite'
          : 'This room is closed… or never built'}
      </h1>
      <p style={{ color: 'var(--text-secondary)', maxWidth: '52ch', margin: 0 }}>
        {lang === 'fr'
          ? 'Même les architectes de 2046 égarent parfois un couloir temporel. Lancez la pièce d’Arcanum (Pile ou Face) pour tenter votre chance !'
          : 'Even 2046 architects misplace a temporal corridor now and then. Toss the Arcanum coin (Heads or Tails) to test your luck!'}
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'center' }}>
        <button type="button" className="btn btn-primary" onClick={handleCoinToss} disabled={flipping}>
          <Coins size={18} aria-hidden="true" />
          {flipping
            ? lang === 'fr'
              ? 'La pièce tourne…'
              : 'Flipping…'
            : lang === 'fr'
              ? 'Lancer la pièce (Pile ou Face)'
              : 'Toss Coin (Heads or Tails)'}
        </button>
        <Link to="/" className="btn">
          <Compass size={17} aria-hidden="true" />
          {lang === 'fr' ? 'Retour au Grand Hall' : 'Return to Grand Hall'}
        </Link>
      </div>

      {result && (
        <p role="status" className="badge" style={{ padding: '0.6rem 1rem', fontSize: '0.95rem', borderColor: 'var(--accent-gold)' }}>
          <Sparkles size={15} aria-hidden="true" /> {result.message}
        </p>
      )}
    </section>
  );
}
