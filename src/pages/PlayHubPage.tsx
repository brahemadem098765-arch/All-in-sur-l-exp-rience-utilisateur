import { Link } from 'react-router-dom';
import { Award, Dice5, Dices, Layers, ShieldAlert, Spade, Sparkles, User } from 'lucide-react';
import { useMuseumStore } from '@/store/useMuseumStore';

export function PlayHubPage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const lunas = useMuseumStore((s) => s.lunas);
  const updateA11y = useMuseumStore((s) => s.updateA11y);
  const lang = a11y.language;
  const isExpert = a11y.gameMode === 'expert';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <h1 style={{ margin: 0, fontSize: '1.6rem' }}>
          {lang === 'fr' ? 'Choisis un jeu' : 'Pick a game'}
        </h1>

        <button
          type="button"
          className={`btn ${isExpert ? 'btn-primary' : ''}`}
          aria-pressed={isExpert}
          onClick={() => updateA11y({ gameMode: isExpert ? 'easy' : 'expert' })}
        >
          {isExpert
            ? lang === 'fr'
              ? 'Mode Expert'
              : 'Expert Mode'
            : lang === 'fr'
              ? 'Mode Facile'
              : 'Easy Mode'}
        </button>
      </header>

      <div className="grid-3">
        <Link to="/roue" className="felt-table" style={{ textDecoration: 'none', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.6rem' }}>
          <Dice5 size={34} color="#fde047" aria-hidden="true" />
          <strong style={{ fontSize: '1.2rem' }}>{lang === 'fr' ? 'Roulette' : 'Roulette'}</strong>
        </Link>

        <Link to="/cartes" className="felt-table" style={{ textDecoration: 'none', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.6rem' }}>
          <Layers size={34} color="#fde047" aria-hidden="true" />
          <strong style={{ fontSize: '1.2rem' }}>{lang === 'fr' ? 'Boosters' : 'Card Packs'}</strong>
        </Link>

        <Link to="/bluff" className="felt-table" style={{ textDecoration: 'none', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.6rem' }}>
          <ShieldAlert size={34} color="#fde047" aria-hidden="true" />
          <strong style={{ fontSize: '1.2rem' }}>{lang === 'fr' ? 'Bluff' : 'Bluff'}</strong>
        </Link>
      </div>

      {isExpert && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            {lang === 'fr' ? `Plus de jeux · ${lunas} Lunas` : `More games · ${lunas} Lunas`}
          </h2>
          <div className="grid-3">
            <Link to="/casino" className="btn btn-gold">
              <Sparkles size={17} aria-hidden="true" /> {lang === 'fr' ? 'Casino 3D NEXUS' : '3D NEXUS Casino'}
            </Link>
            <Link to="/blackjack" className="btn">
              <Spade size={17} aria-hidden="true" /> Blackjack
            </Link>
            <Link to="/sorts" className="btn">
              <Sparkles size={17} aria-hidden="true" /> {lang === 'fr' ? 'Machine à Sous 5×3' : '5×3 Slots'}
            </Link>
            <Link to="/poker" className="btn">
              <Layers size={17} aria-hidden="true" /> Texas Hold’em Poker
            </Link>
            <Link to="/dice" className="btn">
              <Dices size={17} aria-hidden="true" /> {lang === 'fr' ? 'Dés 3D' : '3D Dice'}
            </Link>
            <Link to="/baccarat" className="btn">
              <Award size={17} aria-hidden="true" /> Baccarat
            </Link>
            <Link to="/profil" className="btn">
              <User size={17} aria-hidden="true" /> {lang === 'fr' ? 'Profil & Classement' : 'Profile & Ranks'}
            </Link>
            <Link to="/ephemeres" className="btn">
              <Sparkles size={17} aria-hidden="true" /> {lang === 'fr' ? 'Éphémères IA' : 'AI Ephemera'}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
