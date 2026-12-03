import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import roomsData from '@content/rooms.json';
import exhibitsData from '@content/exhibits.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import { HOUSE_LABELS, RARITY_LABELS } from '@/features/a11y/i18n';
import type { Exhibit } from '@/types';

const exhibits = exhibitsData as Exhibit[];

export function HomePage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const oracle = useMuseumStore((s) => s.oracle);
  const visitedExhibits = useMuseumStore((s) => s.visitedExhibits);
  const lang = a11y.language;
  const [search, setSearch] = useState('');

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return exhibits
      .filter(
        (ex) =>
          ex.title[lang].toLowerCase().includes(q) ||
          ex.inventor.toLowerCase().includes(q) ||
          String(ex.year).includes(q) ||
          ex.summary[a11y.readingLevel][lang].toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [search, lang, a11y.readingLevel]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      <section className="card" style={{ borderColor: 'var(--border-strong)', position: 'relative', overflow: 'hidden' }}>
        <div
          aria-hidden="true"
          className="candle-glow"
          style={{
            position: 'absolute',
            top: '1rem',
            right: '1.25rem',
            width: '18px',
            height: '28px',
            borderRadius: '999px',
            background: 'radial-gradient(circle, #fde047 0%, rgba(232,190,99,0.2) 60%, transparent 100%)',
          }}
        />
        <p className="badge" style={{ marginBottom: '0.75rem' }}>
          ✦ {lang === 'fr' ? 'Chronique 2006 → 2046' : 'Chronicle 2006 → 2046'}
        </p>
        <h1 style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.7rem)', marginBottom: '0.75rem' }}>
          {lang === 'fr'
            ? 'Arcanum 2046 — Le Musée des Possibles'
            : 'Arcanum 2046 — The Museum of Possibilities'}
        </h1>
        <p style={{ maxWidth: '68ch', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
          {lang === 'fr'
            ? 'Voyageurs venus de 2046, nous avons rassemblé les merveilles humaines qui ont transformé la science en magie bienveillante. Commencez par consulter Le Chapeau Oracle pour adapter la visite à votre rythme et vos sens.'
            : 'Time-travelers back from 2046, we gathered the human breakthroughs that turned science into compassionate magic. Begin with the Oracle Hat to tailor your route and accessibility settings.'}
        </p>

        {oracle?.completed && (
          <div
            className="card"
            style={{
              background: 'var(--bg-surface-elevated)',
              marginBottom: '1.15rem',
              borderColor: HOUSE_LABELS[oracle.house].color,
            }}
          >
            <strong>
              {HOUSE_LABELS[oracle.house].crest} {oracle.houseTitle[lang]}
            </strong>
            <p style={{ margin: '0.35rem 0 0', color: 'var(--text-secondary)' }}>
              “{oracle.motto[lang]}”
            </p>
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <Link to="/oracle" className="btn btn-primary">
            {lang === 'fr' ? 'Consulter le Chapeau Oracle' : 'Consult the Oracle Hat'}
          </Link>
          <Link to="/visite-guidee" className="btn">
            {lang === 'fr' ? 'Lancer la visite guidée' : 'Start Guided Tour'}
          </Link>
          <Link to="/roue" className="btn">
            {lang === 'fr' ? 'Tourner la Roue du Destin' : 'Spin the Wheel of Destiny'}
          </Link>
        </div>
      </section>

      {/* Global Search Across All 35 Exhibits */}
      <section className="card" aria-labelledby="global-search-heading">
        <h2 id="global-search-heading" style={{ fontSize: '1.15rem', marginBottom: '0.65rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <Search size={18} aria-hidden="true" />
          {lang === 'fr' ? 'Rechercher dans tout le musée (2006–2046)' : 'Search the entire museum (2006–2046)'}
        </h2>
        <label htmlFor="global-museum-search" className="sr-only">
          {lang === 'fr' ? 'Mot-clé, année ou inventeur' : 'Keyword, year or inventor'}
        </label>
        <input
          id="global-museum-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={
            lang === 'fr'
              ? 'Ex : algues, 2035, lune, braille, fusion…'
              : 'Ex: algae, 2035, moon, braille, fusion…'
          }
          style={{
            width: '100%',
            minHeight: '44px',
            padding: '0.55rem 0.85rem',
            borderRadius: '0.6rem',
            background: 'var(--bg-surface-elevated)',
            border: '1.5px solid var(--border-subtle)',
          }}
        />
        {search.trim() && (
          <div style={{ marginTop: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {searchResults.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                {lang === 'fr' ? 'Aucun artefact trouvé.' : 'No artifacts found.'}
              </p>
            ) : (
              searchResults.map((ex) => (
                <Link
                  key={ex.id}
                  to={`/objet/${ex.id}`}
                  className="btn"
                  style={{ justifyContent: 'space-between', width: '100%' }}
                >
                  <span>
                    <strong>{ex.year}</strong> — {ex.title[lang]}
                  </span>
                  <span className={`badge rarity-${ex.rarity}`}>
                    {RARITY_LABELS[ex.rarity][lang]}
                  </span>
                </Link>
              ))
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="wings-heading">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
          <h2 id="wings-heading" style={{ margin: 0 }}>
            {lang === 'fr' ? 'Ailes du Musée' : 'Museum Wings'}
          </h2>
          <span className="badge">
            {visitedExhibits.length} / {exhibits.length}{' '}
            {lang === 'fr' ? 'œuvres découvertes' : 'exhibits discovered'}
          </span>
        </div>

        <div className="grid-2">
          {roomsData.map((room) => {
            const count = exhibits.filter((e) => e.room === room.id).length;
            const visitedCount = exhibits.filter(
              (e) => e.room === room.id && visitedExhibits.includes(e.id)
            ).length;
            return (
              <article
                key={room.id}
                className="card"
                style={{ borderTop: `4px solid ${room.accentColor}`, display: 'flex', flexDirection: 'column', gap: '0.65rem' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <h3 style={{ margin: 0 }}>{room.name[lang]}</h3>
                  <span className="badge">
                    {visitedCount}/{count}
                  </span>
                </div>
                <p style={{ margin: 0, fontWeight: 600, color: 'var(--accent-gold-strong)' }}>
                  {room.subtitle[lang]}
                </p>
                <p style={{ margin: 0, color: 'var(--text-secondary)', flex: 1 }}>
                  {room.description[lang]}
                </p>
                <div>
                  <Link to={`/salle/${room.id}`} className="btn">
                    {lang === 'fr' ? 'Explorer la salle' : 'Explore wing'}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
