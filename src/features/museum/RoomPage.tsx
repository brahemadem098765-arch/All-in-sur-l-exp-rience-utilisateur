import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Dice5, KeyRound, Lock, Search, Unlock } from 'lucide-react';
import roomsData from '@content/rooms.json';
import exhibitsData from '@content/exhibits.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import { ExhibitSvg } from '@/components/SvgArt';
import { RARITY_LABELS } from '@/features/a11y/i18n';
import { playSfx } from '@/lib/sfx';
import type { Exhibit, Rarity } from '@/types';

const exhibits = exhibitsData as Exhibit[];

function RoomAtmosphereScene({
  roomId,
  lang,
  onHiddenLibraryDoor,
}: {
  roomId: string;
  lang: 'fr' | 'en';
  onHiddenLibraryDoor: () => void;
}) {
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);

  if (roomId === 'potions') {
    return (
      <div aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.85rem', padding: '0.75rem', borderRadius: '0.75rem', background: 'rgba(13, 43, 29, 0.55)', border: '1px solid #4ade80' }}>
        <svg width="56" height="56" viewBox="0 0 64 64">
          <path d="M16 26 H48 C50 42 42 54 32 54 C22 54 14 42 16 26 Z" fill="#1e293b" stroke="#4ade80" strokeWidth="2.5" />
          <ellipse cx="32" cy="26" rx="16" ry="4" fill="#22c55e" fillOpacity="0.6" />
          <circle cx="28" cy="18" r="3" fill="#86efac" />
          <circle cx="37" cy="14" r="2.5" fill="#fde047" />
        </svg>
        <span style={{ fontSize: '0.92rem', color: '#d1fae5' }}>
          {lang === 'fr'
            ? 'Brume d’algues bioluminescentes et chaudrons régénératifs en activité.'
            : 'Bioluminescent algae mist and regenerative cauldrons simmering softly.'}
        </span>
      </div>
    );
  }

  if (roomId === 'stars') {
    const pts = [
      { x: 30, y: 38 },
      { x: 95, y: 20 },
      { x: 170, y: 42 },
      { x: 245, y: 18 },
      { x: 315, y: 36 },
    ];
    return (
      <div style={{ marginTop: '0.85rem', padding: '0.75rem', borderRadius: '0.75rem', background: 'rgba(12, 29, 61, 0.65)', border: '1px solid #60a5fa' }}>
        <svg width="100%" height="58" viewBox="0 0 360 58" role="img" aria-label={lang === 'fr' ? 'Constellation interactive de la Tour des Étoiles' : 'Interactive Tower of Stars constellation'}>
          {pts.slice(0, -1).map((p, idx) => (
            <line
              key={idx}
              x1={p.x}
              y1={p.y}
              x2={pts[idx + 1].x}
              y2={pts[idx + 1].y}
              stroke={hoveredStar !== null ? '#fde047' : '#60a5fa'}
              strokeWidth={hoveredStar !== null ? '2.5' : '1.4'}
              strokeDasharray="4 3"
            />
          ))}
          {pts.map((p, idx) => (
            <circle
              key={idx}
              cx={p.x}
              cy={p.y}
              r={hoveredStar === idx ? 7 : 4.5}
              fill="#fde047"
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoveredStar(idx)}
              onMouseLeave={() => setHoveredStar(null)}
            />
          ))}
        </svg>
      </div>
    );
  }

  if (roomId === 'voyage') {
    return (
      <div aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.85rem', padding: '0.75rem', borderRadius: '0.75rem', background: 'rgba(67, 36, 12, 0.55)', border: '1px solid #f59e0b' }}>
        <svg width="64" height="44" viewBox="0 0 72 48">
          <rect x="10" y="18" width="46" height="18" rx="6" fill="#78350f" stroke="#fbbf24" strokeWidth="2" />
          <circle cx="22" cy="38" r="5" fill="#fbbf24" />
          <circle cx="44" cy="38" r="5" fill="#fbbf24" />
          <circle cx="52" cy="10" r="4" fill="#e2e8f0" opacity="0.6" />
          <circle cx="60" cy="6" r="5" fill="#e2e8f0" opacity="0.4" />
        </svg>
        <span style={{ fontSize: '0.92rem', color: '#fef3c7' }}>
          {lang === 'fr'
            ? 'Quai 9¾ de 2046 : vapeur solaire et voies magnétiques silencieuses.'
            : '2046 Platform Arch: solar steam wisps and whisper-quiet maglev tracks.'}
        </span>
      </div>
    );
  }

  if (roomId === 'library') {
    return (
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.85rem', padding: '0.75rem', borderRadius: '0.75rem', background: 'rgba(46, 16, 72, 0.55)', border: '1px solid #c084fc' }}>
        <span style={{ fontSize: '0.92rem', color: '#f3e8ff' }}>
          {lang === 'fr'
            ? 'Grimoires murmurants et poussière d’étoiles entre les rayonnages…'
            : 'Whispering spellbooks and starlight dust drifting between the shelves…'}
        </span>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onHiddenLibraryDoor}
          title={lang === 'fr' ? 'Examiner le rayonnage dissimulé' : 'Inspect concealed bookshelf'}
          style={{ borderStyle: 'dashed', fontSize: '0.84rem' }}
        >
          <KeyRound size={15} aria-hidden="true" />
          {lang === 'fr' ? 'Rayon secret' : 'Hidden shelf'}
        </button>
      </div>
    );
  }

  return null;
}

export function RoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const a11y = useMuseumStore((s) => s.a11y);
  const visitedExhibits = useMuseumStore((s) => s.visitedExhibits);
  const unlockedVaultExhibits = useMuseumStore((s) => s.unlockedVaultExhibits);
  const unlockVaultExhibit = useMuseumStore((s) => s.unlockVaultExhibit);
  const lunas = useMuseumStore((s) => s.lunas);
  const announce = useMuseumStore((s) => s.announce);
  const claimEasterEgg = useMuseumStore((s) => s.claimEasterEgg);
  const showOwlToast = useMuseumStore((s) => s.showOwlToast);
  const lang = a11y.language;

  const [query, setQuery] = useState('');
  const [rarityFilter, setRarityFilter] = useState<'all' | Rarity>('all');

  const room = roomsData.find((r) => r.id === roomId);

  const roomExhibits = useMemo(() => {
    if (!room) return [];
    const q = query.trim().toLowerCase();
    return exhibits.filter((ex) => {
      if (ex.room !== room.id) return false;
      if (rarityFilter !== 'all' && ex.rarity !== rarityFilter) return false;
      if (!q) return true;
      return (
        ex.title[lang].toLowerCase().includes(q) ||
        ex.inventor.toLowerCase().includes(q) ||
        String(ex.year).includes(q) ||
        ex.summary[a11y.readingLevel][lang].toLowerCase().includes(q)
      );
    });
  }, [room, query, rarityFilter, lang, a11y.readingLevel]);

  if (!room) {
    return (
      <section className="parchment-card">
        <h1>{lang === 'fr' ? 'Salle introuvable' : 'Wing not found'}</h1>
        <Link to="/" className="btn btn-primary">
          {lang === 'fr' ? 'Retour au Grand Hall' : 'Back to Grand Hall'}
        </Link>
      </section>
    );
  }

  const totalInRoom = exhibits.filter((e) => e.room === room.id).length;
  const visitedInRoom = exhibits.filter(
    (e) => e.room === room.id && visitedExhibits.includes(e.id)
  ).length;

  const handleLibrarySecret = () => {
    const claimed = claimEasterEgg('library-hidden-door', 25);
    playSfx('jackpot', a11y.soundEnabled);
    showOwlToast(
      lang === 'fr'
        ? claimed
          ? 'Un hibou vous apporte un message : Porte secrète de la Bibliothèque ouverte ! +25 Lunas.'
          : 'La porte secrète de la Bibliothèque vous salue déjà.'
        : claimed
          ? 'Owl Post: Hidden Library Door unlocked! +25 Lunas earned.'
          : 'The Hidden Library Door already recognizes you.'
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <nav aria-label={lang === 'fr' ? 'Fil d’Ariane' : 'Breadcrumb'}>
        <Link to="/" className="btn btn-ghost">
          <ArrowLeft size={16} aria-hidden="true" />
          {lang === 'fr' ? 'Retour au Grand Hall' : 'Back to Grand Hall'}
        </Link>
      </nav>

      <header className="parchment-card" style={{ borderTop: `5px solid ${room.accentColor}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <p className="badge" style={{ marginBottom: '0.5rem' }}>
              {visitedInRoom} / {totalInRoom} {lang === 'fr' ? 'œuvres étudiées' : 'exhibits studied'}
            </p>
            <h1 className="ink-reveal" style={{ marginBottom: '0.35rem' }}>{room.name[lang]}</h1>
            <p style={{ margin: 0, fontWeight: 600, color: 'var(--accent-gold-strong)' }}>
              {room.subtitle[lang]}
            </p>
          </div>
          <Link to="/roue" className="btn btn-wax">
            <Dice5 size={18} aria-hidden="true" />
            {lang === 'fr' ? 'Roulette des Étoiles' : 'Star Roulette'}
          </Link>
        </div>
        <p style={{ marginTop: '0.85rem', marginBottom: 0, color: 'var(--text-secondary)', maxWidth: '72ch' }}>
          {room.description[lang]}
        </p>

        <RoomAtmosphereScene
          roomId={room.id}
          lang={lang}
          onHiddenLibraryDoor={handleLibrarySecret}
        />
      </header>

      {/* Search & Filter Toolbar */}
      <section className="card" aria-label={lang === 'fr' ? 'Filtrer les œuvres' : 'Filter exhibits'}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center' }}>
          <div style={{ flex: '1 1 240px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <label htmlFor="room-search" className="sr-only">
              {lang === 'fr' ? 'Rechercher une œuvre dans cette salle' : 'Search exhibits in this wing'}
            </label>
            <Search size={18} aria-hidden="true" />
            <input
              id="room-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === 'fr'
                  ? 'Rechercher par titre, année, inventeur…'
                  : 'Search by title, year, inventor…'
              }
              style={{
                width: '100%',
                minHeight: '44px',
                padding: '0.5rem 0.75rem',
                borderRadius: '0.5rem',
                background: 'var(--bg-surface-elevated)',
                border: '1.5px solid var(--border-subtle)',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }} role="group" aria-label={lang === 'fr' ? 'Filtrer par rareté' : 'Filter by rarity'}>
            {(['all', 'common', 'rare', 'epic', 'legendary'] as const).map((r) => (
              <button
                key={r}
                type="button"
                className={`btn ${rarityFilter === r ? 'btn-primary' : ''}`}
                aria-pressed={rarityFilter === r}
                onClick={() => setRarityFilter(r)}
              >
                {r === 'all' ? (lang === 'fr' ? 'Toutes' : 'All') : RARITY_LABELS[r][lang]}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Exhibit Cards */}
      {roomExhibits.length === 0 ? (
        <p className="card">
          {lang === 'fr'
            ? 'Aucune œuvre ne correspond à votre recherche.'
            : 'No exhibits match your search.'}
        </p>
      ) : (
        <div className="grid-2">
          {roomExhibits.map((ex) => {
            const isVisited = visitedExhibits.includes(ex.id);
            const isLocked =
              Boolean(ex.unlockCostLunas) && !unlockedVaultExhibits.includes(ex.id);

            return (
              <article key={ex.id} className="parchment-card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                <ExhibitSvg svgKey={ex.svgKey} alt={ex.altText[lang]} size={96} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                    <span className="badge">{ex.year}</span>
                    <span className={`badge rarity-${ex.rarity}`}>
                      {RARITY_LABELS[ex.rarity][lang]}
                    </span>
                    {isVisited && (
                      <span className="badge" style={{ borderColor: 'var(--accent-teal)', color: 'var(--accent-teal)' }}>
                        <CheckCircle2 size={14} aria-hidden="true" />{' '}
                        {lang === 'fr' ? 'Étudiée' : 'Studied'}
                      </span>
                    )}
                  </div>

                  <h2 style={{ fontSize: '1.15rem', margin: 0 }}>{ex.title[lang]}</h2>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                    {ex.inventor}
                  </p>
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                    {ex.summary[a11y.readingLevel][lang]}
                  </p>

                  <div style={{ marginTop: '0.35rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {isLocked && ex.unlockCostLunas ? (
                      <button
                        type="button"
                        className="btn btn-wax"
                        disabled={lunas < ex.unlockCostLunas}
                        onClick={() => {
                          const ok = unlockVaultExhibit(ex.id, ex.unlockCostLunas!);
                          if (ok) {
                            announce(
                              lang === 'fr'
                                ? `${ex.title.fr} débloquée !`
                                : `${ex.title.en} unlocked!`
                            );
                          }
                        }}
                      >
                        <Lock size={16} aria-hidden="true" />
                        {lang === 'fr'
                          ? `Ouvrir le Coffre (${ex.unlockCostLunas} Lunas)`
                          : `Unlock Vault (${ex.unlockCostLunas} Lunas)`}
                      </button>
                    ) : (
                      <Link to={`/objet/${ex.id}`} className="btn">
                        {ex.unlockCostLunas ? <Unlock size={15} aria-hidden="true" /> : null}
                        {lang === 'fr' ? 'Observer l’œuvre' : 'Inspect exhibit'}
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
