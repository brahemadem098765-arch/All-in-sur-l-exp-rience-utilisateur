import { useState } from 'react';
import { Link } from 'react-router-dom';
import { List, Map as MapIcon } from 'lucide-react';
import roomsData from '@content/rooms.json';
import exhibitsData from '@content/exhibits.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import type { Exhibit } from '@/types';

const exhibits = exhibitsData as Exhibit[];

const MAP_NODES = [
  { id: 'grand-hall', to: '/', x: 260, y: 120, color: '#E8BE63', label: { fr: 'Grand Hall', en: 'Grand Hall' } },
  { id: 'potions', to: '/salle/potions', x: 95, y: 72, color: '#4ADE80', label: { fr: 'Labo Potions', en: 'Potions Lab' } },
  { id: 'stars', to: '/salle/stars', x: 425, y: 68, color: '#60A5FA', label: { fr: 'Tour des Étoiles', en: 'Star Tower' } },
  { id: 'voyage', to: '/salle/voyage', x: 105, y: 185, color: '#F59E0B', label: { fr: 'Galerie Voyage', en: 'Voyage Gallery' } },
  { id: 'library', to: '/salle/library', x: 425, y: 185, color: '#C084FC', label: { fr: 'Bibliothèque', en: 'Library' } },
  { id: 'ephemeres', to: '/ephemeres', x: 260, y: 34, color: '#F472B6', label: { fr: 'Éphémères', en: 'Ephemera' } },
  { id: 'casino', to: '/casino', x: 260, y: 210, color: '#34D399', label: { fr: 'Salon Fortunes', en: 'Salon of Fortunes' } },
];

export function EnchantedMap() {
  const a11y = useMuseumStore((s) => s.a11y);
  const visitedExhibits = useMuseumStore((s) => s.visitedExhibits);
  const lang = a11y.language;
  const [textMode, setTextMode] = useState(false);

  const visitedRooms = new Set(
    exhibits.filter((e) => visitedExhibits.includes(e.id)).map((e) => e.room)
  );

  return (
    <section className="parchment-card" aria-labelledby="enchanted-map-heading">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.85rem' }}>
        <div>
          <h2 id="enchanted-map-heading" style={{ margin: 0, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <MapIcon size={18} aria-hidden="true" />
            {lang === 'fr' ? 'Carte Enchantée du Musée' : 'Enchanted Museum Map'}
          </h2>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            {lang === 'fr'
              ? 'Les pas d’encre dorée révèlent les ailes déjà explorées. Navigation complète au clavier.'
              : 'Golden ink footsteps trace the wings you have explored. Full keyboard navigation.'}
          </p>
        </div>

        <button
          type="button"
          className="btn"
          aria-pressed={textMode}
          onClick={() => setTextMode((v) => !v)}
        >
          <List size={16} aria-hidden="true" />
          {textMode
            ? lang === 'fr'
              ? 'Voir la carte'
              : 'Show map'
            : lang === 'fr'
              ? 'Alternative textuelle'
              : 'Text list'}
        </button>
      </div>

      {!textMode ? (
        <div style={{ position: 'relative', width: '100%', maxWidth: '640px', margin: '0 auto' }}>
          <svg
            viewBox="0 0 520 245"
            role="img"
            aria-label={lang === 'fr' ? 'Plan interactif des salles du musée' : 'Interactive floorplan of museum rooms'}
            style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '0.75rem', background: 'rgba(11,16,33,0.45)', border: '1.5px solid var(--border-subtle)' }}
          >
            {/* Ink footstep dashed corridors */}
            {MAP_NODES.filter((n) => n.id !== 'grand-hall').map((n) => {
              const active = visitedRooms.has(n.id as never);
              return (
                <line
                  key={`path-${n.id}`}
                  x1="260"
                  y1="120"
                  x2={n.x}
                  y2={n.y}
                  stroke={active ? '#fde047' : '#94a3b8'}
                  strokeWidth={active ? '3' : '1.6'}
                  strokeDasharray="6 6"
                  opacity={active ? 0.95 : 0.45}
                />
              );
            })}
            {/* Decorative compass rose */}
            <circle cx="260" cy="120" r="32" fill="none" stroke="#e8be63" strokeDasharray="3 3" opacity="0.35" />
          </svg>

          {/* Accessible HTML link buttons overlaid cleanly at node coordinates */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', justifyContent: 'center', marginTop: '0.8rem' }}>
            {MAP_NODES.map((n) => {
              const roomVisited = visitedRooms.has(n.id as never);
              return (
                <Link
                  key={n.id}
                  to={n.to}
                  className="btn"
                  style={{
                    borderColor: roomVisited ? n.color : 'var(--border-subtle)',
                    fontSize: '0.88rem',
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '999px',
                      background: n.color,
                      display: 'inline-block',
                    }}
                  />
                  {n.label[lang]} {roomVisited ? '✓' : ''}
                </Link>
              );
            })}
          </div>
        </div>
      ) : (
        <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          {roomsData.map((r) => (
            <li key={r.id}>
              <Link to={r.id === 'grand-hall' ? '/' : `/salle/${r.id}`}>
                <strong>{r.name[lang]}</strong>
              </Link>{' '}
              — {r.subtitle[lang]}
            </li>
          ))}
          <li>
            <Link to="/ephemeres">
              <strong>{lang === 'fr' ? 'La Salle des Éphémères' : 'Room of Ephemera'}</strong>
            </Link>
          </li>
          <li>
            <Link to="/casino">
              <strong>{lang === 'fr' ? 'Salon des Fortunes (Jeux)' : 'Salon of Fortunes (Games)'}</strong>
            </Link>
          </li>
        </ul>
      )}
    </section>
  );
}
