import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Volume2, VolumeX } from 'lucide-react';
import exhibitsData from '@content/exhibits.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import { ExhibitSvg } from '@/components/SvgArt';
import { OwlIcon } from '@/components/ArcanumIcons';
import { EnchantedMap } from '@/components/EnchantedMap';
import { ICON_TAG_LABELS } from '@/features/a11y/i18n';
import { getNextBestStep } from '@/lib/nextStep';
import { fetchSimpleExplain } from '@/lib/llmClient';
import { isTtsSupported, speakText, stopSpeaking } from '@/lib/tts';
import { playSfx } from '@/lib/sfx';
import type { Exhibit, ExhibitIconTag } from '@/types';

const exhibits = exhibitsData as Exhibit[];
const TAGS: Array<'all' | ExhibitIconTag> = ['all', 'space', 'nature', 'energy', 'ai', 'mobility', 'water'];

export function VisitPage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const oracle = useMuseumStore((s) => s.oracle);
  const visitedExhibits = useMuseumStore((s) => s.visitedExhibits);
  const unlockedCards = useMuseumStore((s) => s.unlockedCards);
  const lunas = useMuseumStore((s) => s.lunas);
  const roundsPlayed = useMuseumStore((s) => s.roundsPlayed);
  const markExhibitVisited = useMuseumStore((s) => s.markExhibitVisited);
  const showOwlToast = useMuseumStore((s) => s.showOwlToast);
  const lang = a11y.language;

  const [tagFilter, setTagFilter] = useState<'all' | ExhibitIconTag>('all');
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [simpleCache, setSimpleCache] = useState<Record<string, string>>({});
  const [showMap, setShowMap] = useState(false);

  const nextStep = getNextBestStep({
    oracle,
    visitedCount: visitedExhibits.length,
    cardsCount: unlockedCards.length,
    lunas,
    roundsPlayed,
  });

  const filtered = exhibits
    .filter((ex) => !ex.unlockCostLunas)
    .filter((ex) => tagFilter === 'all' || ex.iconTag === tagFilter);

  const handleFlip = (ex: Exhibit) => {
    const isFlipped = flippedIds.includes(ex.id);
    if (isFlipped) {
      setFlippedIds((prev) => prev.filter((id) => id !== ex.id));
      return;
    }
    setFlippedIds((prev) => [...prev, ex.id]);
    playSfx('flip', a11y.soundEnabled);
    const earned = markExhibitVisited(ex.id, ex.room);
    if (earned) {
      showOwlToast(lang === 'fr' ? '+10 Lunas !' : '+10 Lunas!');
    }
  };

  const handleSpeak = (ex: Exhibit) => {
    if (speakingId === ex.id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    const text = `${ex.shortTitle?.[lang] || ex.title[lang]}. ${simpleCache[ex.id] || ex.whyAwesome?.[lang] || ex.summary.falc[lang]}`;
    if (speakText(text, lang, () => setSpeakingId(null))) {
      setSpeakingId(ex.id);
    }
  };

  const handleSimpleExplain = async (ex: Exhibit) => {
    const res = await fetchSimpleExplain({
      exhibitId: ex.id,
      title: ex.shortTitle?.[lang] || ex.title[lang],
      rawText: ex.summary.standard[lang],
      readingLevel: a11y.readingLevel,
      language: lang,
    });
    setSimpleCache((prev) => ({ ...prev, [ex.id]: res.simpleText }));
  };

  // Visual progress candles (max 10 lit indicators)
  const litCandles = Math.min(10, Math.ceil((visitedExhibits.length / exhibits.length) * 10));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Owl Mascot Single Hint + Next Step */}
      <section className="parchment-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <OwlIcon size={34} />
          <div>
            <h1 style={{ margin: 0, fontSize: '1.35rem' }}>
              {lang === 'fr' ? 'Touche une carte !' : 'Tap any card!'}
            </h1>
            <div aria-label={`${visitedExhibits.length} / ${exhibits.length}`} style={{ fontSize: '0.95rem', marginTop: '0.15rem' }}>
              {'🕯️'.repeat(litCandles)}{'☆'.repeat(10 - litCandles)} ({visitedExhibits.length}/{exhibits.length})
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link to={nextStep.to} className="btn btn-primary">
            <Sparkles size={16} aria-hidden="true" />
            {nextStep.label[lang]}
          </Link>
          <button
            type="button"
            className="btn btn-ghost"
            aria-expanded={showMap}
            onClick={() => setShowMap((v) => !v)}
          >
            {lang === 'fr' ? 'Carte' : 'Map'}
          </button>
        </div>
      </section>

      {showMap && <EnchantedMap />}

      {/* Tag Icon Filters */}
      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }} role="group" aria-label={lang === 'fr' ? 'Thèmes' : 'Topics'}>
        {TAGS.map((tag) => (
          <button
            key={tag}
            type="button"
            className={`btn ${tagFilter === tag ? 'btn-primary' : ''}`}
            aria-pressed={tagFilter === tag}
            onClick={() => setTagFilter(tag)}
          >
            {tag === 'all' ? (lang === 'fr' ? '✨ Tout' : '✨ All') : ICON_TAG_LABELS[tag][lang]}
          </button>
        ))}
      </div>

      {/* Flip-Card Exhibit Deck */}
      <div className="grid-3">
        {filtered.map((ex) => {
          const flipped = flippedIds.includes(ex.id);
          const visited = visitedExhibits.includes(ex.id);
          const shortTitle = ex.shortTitle?.[lang] || ex.title[lang];
          const whyAwesome = simpleCache[ex.id] || ex.whyAwesome?.[lang] || ex.summary.falc[lang];
          const tagLabel = ex.iconTag ? ICON_TAG_LABELS[ex.iconTag][lang] : '✨';

          if (!flipped) {
            return (
              <article key={ex.id} className="glass-card tilt-card" data-magic="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '0.65rem' }}>
                <button
                  type="button"
                  data-magic="card"
                  onClick={() => handleFlip(ex)}
                  aria-expanded={false}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.65rem',
                    width: '100%',
                    padding: '0.25rem',
                  }}
                >
                  <ExhibitSvg svgKey={ex.svgKey} alt={ex.altText[lang]} size={108} />
                  <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{shortTitle}</h2>
                  <span className="badge" style={{ borderColor: visited ? 'var(--accent-teal)' : undefined }}>
                    {ex.year} {visited ? '✓' : ''}
                  </span>
                </button>
              </article>
            );
          }

          return (
            <article key={ex.id} className="parchment-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', borderColor: 'var(--accent-gold)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                <span className="badge">{tagLabel}</span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => handleFlip(ex)}
                  aria-expanded={true}
                  style={{ minHeight: '44px', padding: '0.25rem 0.65rem' }}
                >
                  ↺
                </button>
              </div>

              <p style={{ margin: 0, fontWeight: 600, fontSize: '1rem', flex: 1 }}>
                {whyAwesome}
              </p>

              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => handleSpeak(ex)}
                  disabled={!isTtsSupported()}
                  aria-label={lang === 'fr' ? 'Écouter' : 'Listen'}
                >
                  {speakingId === ex.id ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
                  🔊
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => void handleSimpleExplain(ex)}
                >
                  {lang === 'fr' ? 'Explique-moi' : 'Simplify'}
                </button>
                <Link to={`/objet/${ex.id}`} className="btn btn-primary" style={{ flex: 1 }}>
                  {lang === 'fr' ? 'En savoir plus' : 'Learn more'}
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
