import { lazy, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, Dices, Dice5, Layers, ShieldAlert, Spade, Sparkles, User } from 'lucide-react';
import { useMuseumStore } from '@/store/useMuseumStore';
import { isWebGLAvailable } from '@/lib/webglSupport';
import { ChipStackSvg, WaxSealIcon } from '@/components/ArcanumIcons';

const CasinoHall3D = lazy(() => import('@/features/casino3d/CasinoHall3D'));

export function BreakNudgeBanner() {
  const a11y = useMuseumStore((s) => s.a11y);
  const roundsPlayed = useMuseumStore((s) => s.roundsPlayed);
  const lastBreakNudgeAt = useMuseumStore((s) => s.lastBreakNudgeAt);
  const dismissBreakNudge = useMuseumStore((s) => s.dismissBreakNudge);
  const lang = a11y.language;

  if (roundsPlayed === 0 || roundsPlayed - lastBreakNudgeAt < 8) return null;

  return (
    <aside role="note" className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', borderColor: 'var(--accent-teal)' }}>
      <div>
        <strong>☕ {lang === 'fr' ? 'Pause bienveillante :' : 'Friendly pause:'}</strong>{' '}
        {lang === 'fr' ? `${roundsPlayed} manches jouées !` : `${roundsPlayed} rounds played!`}
      </div>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <Link to="/visiter" className="btn btn-primary">{lang === 'fr' ? 'Visiter' : 'Visit'}</Link>
        <button type="button" className="btn" onClick={dismissBreakNudge}>{lang === 'fr' ? 'Continuer' : 'Continue'}</button>
      </div>
    </aside>
  );
}

export function SalonFortunesPage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const lunas = useMuseumStore((s) => s.lunas);
  const roundsPlayed = useMuseumStore((s) => s.roundsPlayed);
  const navigate = useNavigate();
  const lang = a11y.language;
  const use3D = a11y.magicEffects && !a11y.reducedMotion && isWebGLAvailable();

  const tables = [
    { to: '/blackjack', label: 'Blackjack', color: '#d6a84f', pos: [-3.4, 0, -0.5] as [number, number, number] },
    { to: '/roue', label: 'Roulette 0-36', color: '#00d9ff', pos: [-1.2, 0, 1.2] as [number, number, number] },
    { to: '/sorts', label: 'Slots 5x3', color: '#7040e8', pos: [1.2, 0, 1.2] as [number, number, number] },
    { to: '/poker', label: 'Texas Holdem', color: '#4ade80', pos: [3.4, 0, -0.5] as [number, number, number] },
    { to: '/dice', label: 'Dice 3D', color: '#fbbf24', pos: [-2.2, 0, -2.8] as [number, number, number] },
    { to: '/baccarat', label: 'Baccarat', color: '#f472b6', pos: [2.2, 0, -2.8] as [number, number, number] },
  ];

  const cardsList = [
    { to: '/blackjack', icon: <Spade size={22} />, title: 'Blackjack', desc: { fr: 'Hit, Stand, Double, Split', en: 'Hit, Stand, Double, Split' } },
    { to: '/roue', icon: <Dice5 size={22} />, title: lang === 'fr' ? 'Roulette Européenne' : 'European Roulette', desc: { fr: 'Roue 3D 0–36 & mises complètes', en: '3D 0–36 wheel & full bets' } },
    { to: '/sorts', icon: <Sparkles size={22} />, title: lang === 'fr' ? 'Machines à Sous 5×3' : '5×3 Slots', desc: { fr: '5 lignes, Wilds, Scatters & Auto-Spin', en: '5 paylines, Wilds, Scatters & Auto-Spin' } },
    { to: '/poker', icon: <Layers size={22} />, title: 'Texas Hold’em Poker', desc: { fr: '4 joueurs avec 3 stratégies IA', en: '4 players with 3 AI strategies' } },
    { to: '/dice', icon: <Dices size={22} />, title: lang === 'fr' ? 'Dés 3D' : '3D Dice', desc: { fr: 'Plus / Moins / Somme exacte', en: 'Over / Under / Exact sum' } },
    { to: '/baccarat', icon: <Award size={22} />, title: 'Baccarat', desc: { fr: 'Joueur, Banquier & Égalité', en: 'Player, Banker & Tie' } },
    { to: '/bluff', icon: <ShieldAlert size={22} />, title: lang === 'fr' ? 'Bluff IA' : 'AI Bluff', desc: { fr: 'Esprit critique du Conservateur', en: 'Curator critical thinking' } },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <header className="velvet-banner" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
        <div>
          <p className="badge badge-gold" style={{ marginBottom: '0.4rem' }}>
            ✦ {lang === 'fr' ? 'Casino 3D · Jetons Virtuels Uniquement' : '3D Casino · Virtual Credits Only'}
          </p>
          <h1 className="ink-reveal" style={{ marginBottom: '0.25rem' }}>
            {lang === 'fr' ? 'Nexus 2046 — Salon des Fortunes' : 'Nexus 2046 — Salon of Fortunes'}
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="lunas-pill font-tech" data-magic="coin">
            <ChipStackSvg balance={lunas} size={26} /> {lunas} L ({roundsPlayed})
          </span>
          <Link to="/profil" className="btn btn-cyber" data-magic="button">
            <User size={16} aria-hidden="true" />
            {lang === 'fr' ? 'Profil & Classement' : 'Profile & Leaderboard'}
          </Link>
        </div>
      </header>

      <BreakNudgeBanner />

      {/* Interactive 3D R3F Casino Hall */}
      {use3D && (
        <section aria-label={lang === 'fr' ? 'Salle de casino 3D interactive' : 'Interactive 3D casino hall'}>
          <Suspense fallback={<div className="glass-card" style={{ height: '360px', display: 'grid', placeItems: 'center' }}>Loading 3D Hall…</div>}>
            <CasinoHall3D tables={tables} onNavigate={(to) => navigate(to)} />
          </Suspense>
        </section>
      )}

      <section aria-labelledby="casino-games-heading">
        <h2 id="casino-games-heading" style={{ marginBottom: '0.9rem' }}>
          {lang === 'fr' ? 'Tables & Machines Jouables' : 'Playable Tables & Machines'}
        </h2>
        <div className="grid-3">
          {cardsList.map((g) => (
            <article key={g.to} className="glass-card tilt-card" data-magic="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--nx-gold)' }}>
                {g.icon} {g.title}
              </h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)', flex: 1 }}>{g.desc[lang]}</p>
              <Link to={g.to} className="btn btn-magical" data-magic="button">
                <WaxSealIcon size={16} />
                {lang === 'fr' ? 'Jouer' : 'Play'}
              </Link>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
