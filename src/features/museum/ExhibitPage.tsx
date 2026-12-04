import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  Layers,
  Lock,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import exhibitsData from '@content/exhibits.json';
import cardsData from '@content/cards.json';
import roomsData from '@content/rooms.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import { MovingPortraitFrame } from '@/components/Portraits';
import { WaxSealIcon } from '@/components/ArcanumIcons';
import { RARITY_LABELS, UI_TEXT, tLevel } from '@/features/a11y/i18n';
import { isTtsSupported, speakText, stopSpeaking } from '@/lib/tts';
import { LUNAS_RULES } from '@/lib/economy';
import type { Exhibit, InventorCard, ReadingLevel } from '@/types';

const exhibits = exhibitsData as Exhibit[];
const cards = cardsData as InventorCard[];

export function ExhibitPage() {
  const { exhibitId } = useParams<{ exhibitId: string }>();
  const a11y = useMuseumStore((s) => s.a11y);
  const updateA11y = useMuseumStore((s) => s.updateA11y);
  const visitedExhibits = useMuseumStore((s) => s.visitedExhibits);
  const solvedQuizzes = useMuseumStore((s) => s.solvedQuizzes);
  const unlockedVaultExhibits = useMuseumStore((s) => s.unlockedVaultExhibits);
  const unlockedCards = useMuseumStore((s) => s.unlockedCards);
  const lunas = useMuseumStore((s) => s.lunas);
  const markExhibitVisited = useMuseumStore((s) => s.markExhibitVisited);
  const markQuizSolved = useMuseumStore((s) => s.markQuizSolved);
  const unlockVaultExhibit = useMuseumStore((s) => s.unlockVaultExhibit);
  const announce = useMuseumStore((s) => s.announce);

  const lang = a11y.language;
  const t = UI_TEXT[lang];

  const [speaking, setSpeaking] = useState(false);
  const [expandedMore, setExpandedMore] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<'correct' | 'wrong' | null>(null);

  const exhibit = exhibits.find((e) => e.id === exhibitId);
  const isLocked =
    Boolean(exhibit?.unlockCostLunas) &&
    !unlockedVaultExhibits.includes(exhibit?.id || '');

  // Reset local quiz/audio state when exhibit changes
  useEffect(() => {
    setSelectedOption(null);
    setQuizFeedback(null);
    stopSpeaking();
    setSpeaking(false);
    return () => stopSpeaking();
  }, [exhibitId]);

  // Award discovery Lunas once per unlocked exhibit
  useEffect(() => {
    if (!exhibit || isLocked) return;
    const timer = window.setTimeout(() => {
      const earned = markExhibitVisited(exhibit.id, exhibit.room);
      if (earned) {
        announce(
          lang === 'fr'
            ? `Œuvre étudiée : +${LUNAS_RULES.EXHIBIT_DISCOVER} Lunas reçus.`
            : `Exhibit studied: +${LUNAS_RULES.EXHIBIT_DISCOVER} Lunas earned.`
        );
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [exhibit, isLocked, markExhibitVisited, announce, lang]);

  if (!exhibit) {
    return (
      <section className="card">
        <h1>{lang === 'fr' ? 'Œuvre introuvable' : 'Exhibit not found'}</h1>
        <Link to="/" className="btn btn-primary">
          {lang === 'fr' ? 'Retour au Grand Hall' : 'Back to Grand Hall'}
        </Link>
      </section>
    );
  }

  const room = roomsData.find((r) => r.id === exhibit.room);
  const roomList = exhibits.filter((e) => e.room === exhibit.room);
  const idxInRoom = roomList.findIndex((e) => e.id === exhibit.id);
  const prevEx = idxInRoom > 0 ? roomList[idxInRoom - 1] : null;
  const nextEx = idxInRoom >= 0 && idxInRoom < roomList.length - 1 ? roomList[idxInRoom + 1] : null;
  const linkedCard = cards.find((c) => c.exhibitId === exhibit.id);
  const cardOwned = linkedCard ? unlockedCards.includes(linkedCard.id) : false;
  const isVisited = visitedExhibits.includes(exhibit.id);
  const isQuizSolved = solvedQuizzes.includes(exhibit.id);

  if (isLocked && exhibit.unlockCostLunas) {
    return (
      <section className="card" style={{ maxWidth: '640px', margin: '0 auto' }}>
        <h1>{exhibit.title[lang]}</h1>
        <p>
          {lang === 'fr'
            ? `Cette pièce rare du Coffre d'Arcanum nécessite ${exhibit.unlockCostLunas} Lunas virtuels pour être ouverte.`
            : `This rare Arcanum Vault piece requires ${exhibit.unlockCostLunas} virtual Lunas to unlock.`}
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={lunas < exhibit.unlockCostLunas}
            onClick={() => unlockVaultExhibit(exhibit.id, exhibit.unlockCostLunas!)}
          >
            <Lock size={16} aria-hidden="true" />
            {lang === 'fr'
              ? `Débloquer (${exhibit.unlockCostLunas} Lunas)`
              : `Unlock (${exhibit.unlockCostLunas} Lunas)`}
          </button>
          <Link to={`/salle/${exhibit.room}`} className="btn">
            {lang === 'fr' ? 'Retour à la salle' : 'Back to wing'}
          </Link>
        </div>
      </section>
    );
  }

  const handleToggleTts = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const text = `${exhibit.title[lang]}. ${exhibit.audioText[lang]} ${exhibit.summary[a11y.readingLevel][lang]}`;
    const ok = speakText(text, lang, () => setSpeaking(false));
    if (ok) {
      setSpeaking(true);
    } else {
      announce(t.ttsUnsupported);
    }
  };

  const handleQuizSubmit = () => {
    if (selectedOption === null) return;
    if (selectedOption === exhibit.quiz.correctIndex) {
      setQuizFeedback('correct');
      const rewarded = markQuizSolved(exhibit.id);
      announce(
        rewarded
          ? lang === 'fr'
            ? `Bonne réponse ! +${LUNAS_RULES.QUIZ_CORRECT} Lunas gagnés.`
            : `Correct answer! +${LUNAS_RULES.QUIZ_CORRECT} Lunas earned.`
          : lang === 'fr'
            ? 'Bonne réponse !'
            : 'Correct answer!'
      );
    } else {
      setQuizFeedback('wrong');
      announce(lang === 'fr' ? 'Pas tout à fait, essayez encore.' : 'Not quite, try again.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Breadcrumb */}
      <nav aria-label={lang === 'fr' ? 'Fil d’Ariane' : 'Breadcrumb'} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <Link to="/" className="btn btn-ghost">
          {t.navHall}
        </Link>
        {room && (
          <Link to={`/salle/${room.id}`} className="btn btn-ghost">
            {room.name[lang]}
          </Link>
        )}
      </nav>

      {/* Main Exhibit Card */}
      <article className="parchment-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.6rem' }}>
            <span className="badge">{exhibit.year}</span>
            <span className={`badge rarity-${exhibit.rarity}`}>{RARITY_LABELS[exhibit.rarity][lang]}</span>
            <span className="badge">
              {lang === 'fr' ? 'Fiction 2006–2046' : 'Speculative Fiction'}
            </span>
            {isVisited && (
              <span className="badge" style={{ borderColor: 'var(--accent-teal)', color: 'var(--accent-teal)' }}>
                <CheckCircle2 size={14} aria-hidden="true" /> +{LUNAS_RULES.EXHIBIT_DISCOVER} Lunas
              </span>
            )}
          </div>
          <h1 className="ink-reveal" style={{ marginBottom: '0.5rem' }}>{exhibit.title[lang]}</h1>
        </div>

        {/* Moving Portrait of the Invention / Collective */}
        <MovingPortraitFrame
          svgKey={exhibit.svgKey}
          alt={exhibit.altText[lang]}
          inventor={exhibit.inventor}
          quote={exhibit.magicParallel[lang]}
          speaking={speaking}
          ttsSupported={isTtsSupported()}
          onToggleTts={handleToggleTts}
          listenLabel={t.listen}
          stopLabel={t.stopListening}
        />

        {/* Reading Level Switcher */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.75rem',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0.85rem',
            borderRadius: '0.75rem',
            background: 'var(--bg-surface-elevated)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }} role="group" aria-label={t.a11yReadingLevel}>
            <span style={{ fontWeight: 700, marginRight: '0.35rem' }}>{t.a11yReadingLevel}:</span>
            {(['standard', 'child', 'falc'] as ReadingLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                className={`btn ${a11y.readingLevel === lvl ? 'btn-primary' : ''}`}
                aria-pressed={a11y.readingLevel === lvl}
                onClick={() => updateA11y({ readingLevel: lvl })}
              >
                {tLevel(lvl, lang)}
              </button>
            ))}
          </div>
        </div>

        {/* Summary: Short Card by default, Progressive Disclosure via "En savoir plus" */}
        <section aria-labelledby="exhibit-summary-heading">
          <h2 id="exhibit-summary-heading" style={{ fontSize: '1.2rem' }}>
            {lang === 'fr' ? 'Pourquoi c’est génial' : 'Why it matters'}
          </h2>
          <p style={{ fontSize: '1.12rem', fontWeight: 600, maxWidth: '64ch' }}>
            {exhibit.whyAwesome?.[lang] || exhibit.summary.falc[lang]}
          </p>

          <button
            type="button"
            className="btn"
            aria-expanded={expandedMore}
            onClick={() => setExpandedMore((v) => !v)}
          >
            {expandedMore
              ? lang === 'fr'
                ? 'Réduire'
                : 'Show less'
              : lang === 'fr'
                ? 'En savoir plus'
                : 'Learn more'}
          </button>

          {expandedMore && (
            <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <p style={{ fontSize: '1.05rem', maxWidth: '70ch', margin: 0 }}>
                {exhibit.summary[a11y.readingLevel][lang]}
              </p>

              <div className="grid-2">
                <div className="card" style={{ background: 'var(--bg-surface-elevated)' }}>
                  <h3 style={{ fontSize: '1rem', color: 'var(--accent-gold-strong)' }}>
                    <Sparkles size={16} aria-hidden="true" />{' '}
                    {lang === 'fr' ? 'Parallèle d’Arcanum' : 'Academy Magic Parallel'}
                  </h3>
                  <p style={{ margin: 0 }}>{exhibit.magicParallel[lang]}</p>
                </div>

                <div className="card" style={{ background: 'var(--bg-surface-elevated)' }}>
                  <h3 style={{ fontSize: '1rem', color: 'var(--accent-teal)' }}>
                    {lang === 'fr' ? 'Impact vers 2046' : 'Impact by 2046'}
                  </h3>
                  <p style={{ margin: 0 }}>{exhibit.impact[lang]}</p>
                </div>
              </div>
            </div>
          )}
        </section>
      </article>

      {/* Interactive Mini-Quiz (+15 Lunas) */}
      <section className="card" aria-labelledby="quiz-heading">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h2 id="quiz-heading" style={{ fontSize: '1.25rem' }}>
            {lang === 'fr' ? 'Énigme de l’Archiviste' : "Archivist's Quick Riddle"}
          </h2>
          <span className="badge">
            <Coins size={14} aria-hidden="true" />
            {isQuizSolved
              ? lang === 'fr'
                ? 'Récompense obtenue'
                : 'Reward claimed'
              : `+${LUNAS_RULES.QUIZ_CORRECT} Lunas`}
          </span>
        </div>

        <p style={{ fontWeight: 600 }}>{exhibit.quiz.question[lang]}</p>

        <div role="radiogroup" aria-labelledby="quiz-heading" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '0.9rem' }}>
          {exhibit.quiz.options.map((opt, idx) => (
            <label
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                minHeight: '44px',
                padding: '0.55rem 0.85rem',
                borderRadius: '0.6rem',
                border:
                  selectedOption === idx
                    ? '2px solid var(--accent-gold)'
                    : '1px solid var(--border-subtle)',
                background: 'var(--bg-surface-elevated)',
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name={`quiz-${exhibit.id}`}
                checked={selectedOption === idx}
                onChange={() => setSelectedOption(idx)}
              />
              <span>{opt[lang]}</span>
            </label>
          ))}
        </div>

        <button
          type="button"
          className="btn btn-wax"
          onClick={handleQuizSubmit}
          disabled={selectedOption === null}
        >
          <WaxSealIcon size={18} />
          {lang === 'fr' ? 'Sceller ma réponse' : 'Seal my answer'}
        </button>

        {quizFeedback === 'correct' && (
          <p role="status" style={{ marginTop: '0.85rem', color: 'var(--accent-teal)', fontWeight: 700 }}>
            ✓ {exhibit.quiz.explanation[lang]}
          </p>
        )}
        {quizFeedback === 'wrong' && (
          <p role="status" style={{ marginTop: '0.85rem', color: 'var(--accent-amber)', fontWeight: 700 }}>
            ✕ {lang === 'fr' ? 'Indice : relisez le récit ci-dessus et réessayez.' : 'Hint: re-read the story above and try again.'}
          </p>
        )}
      </section>

      {/* Woven Casino Hooks: Linked Card & Contextual Bluff */}
      <section className="grid-2" aria-label={lang === 'fr' ? 'Activités liées' : 'Related activities'}>
        {linkedCard && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Layers size={18} aria-hidden="true" />
              {lang === 'fr' ? 'Carte des Inventeurs liée' : 'Linked Inventor Card'}
            </h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
              {linkedCard.title[lang]} —{' '}
              <strong>
                {cardOwned
                  ? lang === 'fr'
                    ? 'Déjà dans votre album !'
                    : 'Already in your album!'
                  : lang === 'fr'
                    ? 'À collectionner dans les Boosters'
                    : 'Collectible inside Boosters'}
              </strong>
            </p>
            <div>
              <Link to="/cartes" className="btn">
                {lang === 'fr' ? 'Voir l’Album & Boosters' : 'Open Album & Boosters'}
              </Link>
            </div>
          </div>
        )}

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <ShieldAlert size={18} aria-hidden="true" />
            {lang === 'fr' ? 'Défier le Conservateur' : 'Challenge the Curator'}
          </h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            {lang === 'fr'
              ? 'Démêlez le vrai du faux sur cette invention et misez vos Lunas.'
              : 'Spot the false claim about this invention and wager your Lunas.'}
          </p>
          <div>
            <Link to={`/bluff?exhibit=${exhibit.id}`} className="btn">
              {lang === 'fr' ? 'Jouer au Bluff sur cette œuvre' : 'Play Bluff on this exhibit'}
            </Link>
          </div>
        </div>
      </section>

      {/* Previous / Next Exhibit Navigation */}
      <nav aria-label={lang === 'fr' ? 'Navigation entre œuvres' : 'Exhibit navigation'} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        {prevEx ? (
          <Link to={`/objet/${prevEx.id}`} className="btn">
            <ArrowLeft size={16} aria-hidden="true" /> {prevEx.title[lang]}
          </Link>
        ) : (
          <span />
        )}
        {nextEx && (
          <Link to={`/objet/${nextEx.id}`} className="btn btn-primary">
            {nextEx.title[lang]} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        )}
      </nav>
    </div>
  );
}
