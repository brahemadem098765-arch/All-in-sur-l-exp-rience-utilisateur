import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Lock, Search, Dice5, Unlock } from 'lucide-react';
import roomsData from '@content/rooms.json';
import exhibitsData from '@content/exhibits.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import { ExhibitSvg } from '@/components/SvgArt';
import { RARITY_LABELS } from '@/features/a11y/i18n';
import type { Exhibit, Rarity } from '@/types';

const exhibits = exhibitsData as Exhibit[];

export function RoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const a11y = useMuseumStore((s) => s.a11y);
  const visitedExhibits = useMuseumStore((s) => s.visitedExhibits);
  const unlockedVaultExhibits = useMuseumStore((s) => s.unlockedVaultExhibits);
  const unlockVaultExhibit = useMuseumStore((s) => s.unlockVaultExhibit);
  const lunas = useMuseumStore((s) => s.lunas);
  const announce = useMuseumStore((s) => s.announce);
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
      <section className="card">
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <nav aria-label={lang === 'fr' ? 'Fil d’Ariane' : 'Breadcrumb'}>
        <Link to="/" className="btn btn-ghost">
          <ArrowLeft size={16} aria-hidden="true" />
          {lang === 'fr' ? 'Retour au Grand Hall' : 'Back to Grand Hall'}
        </Link>
      </nav>

      <header className="card" style={{ borderTop: `5px solid ${room.accentColor}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <p className="badge" style={{ marginBottom: '0.5rem' }}>
              {visitedInRoom} / {totalInRoom} {lang === 'fr' ? 'œuvres étudiées' : 'exhibits studied'}
            </p>
            <h1 style={{ marginBottom: '0.35rem' }}>{room.name[lang]}</h1>
            <p style={{ margin: 0, fontWeight: 600, color: 'var(--accent-gold-strong)' }}>
              {room.subtitle[lang]}
            </p>
          </div>
          <Link to="/roue" className="btn btn-primary">
            <Dice5 size={18} aria-hidden="true" />
            {lang === 'fr' ? 'Lancer la Roue du Destin' : 'Spin the Wheel of Destiny'}
          </Link>
        </div>
        <p style={{ marginTop: '0.85rem', marginBottom: 0, color: 'var(--text-secondary)', maxWidth: '72ch' }}>
          {room.description[lang]}
        </p>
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
              <article key={ex.id} className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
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
                        className="btn btn-primary"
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
