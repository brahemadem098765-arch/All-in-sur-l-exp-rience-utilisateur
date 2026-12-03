import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles, Volume2, VolumeX, Wand2 } from 'lucide-react';
import exhibitsData from '@content/exhibits.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import { ExhibitSvg } from '@/components/SvgArt';
import { HOUSE_LABELS, RARITY_LABELS, UI_TEXT } from '@/features/a11y/i18n';
import { isTtsSupported, speakText, stopSpeaking } from '@/lib/tts';
import type { Exhibit } from '@/types';

const exhibits = exhibitsData as Exhibit[];
const DEFAULT_ROUTE = ['hall-01', 'potions-03', 'stars-05', 'voyage-04', 'library-07'];

export function GuidedTourPage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const oracle = useMuseumStore((s) => s.oracle);
  const visitedExhibits = useMuseumStore((s) => s.visitedExhibits);
  const markExhibitVisited = useMuseumStore((s) => s.markExhibitVisited);
  const announce = useMuseumStore((s) => s.announce);
  const lang = a11y.language;
  const t = UI_TEXT[lang];

  const routeIds = oracle?.recommended_route?.length
    ? oracle.recommended_route
    : DEFAULT_ROUTE;

  const stops = routeIds
    .map((id) => exhibits.find((e) => e.id === id))
    .filter((e): e is Exhibit => Boolean(e));

  const [step, setStep] = useState(0);
  const [speaking, setSpeaking] = useState(false);

  const current = stops[step] || exhibits[0];
  const isVisited = visitedExhibits.includes(current.id);

  const handleStepChange = (nextStep: number) => {
    stopSpeaking();
    setSpeaking(false);
    setStep(nextStep);
  };

  const handleToggleTts = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const text = `${current.title[lang]}. ${current.summary[a11y.readingLevel][lang]}`;
    if (speakText(text, lang, () => setSpeaking(false))) {
      setSpeaking(true);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <header className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <p className="badge" style={{ marginBottom: '0.4rem' }}>
              <Sparkles size={14} aria-hidden="true" />{' '}
              {oracle?.completed
                ? HOUSE_LABELS[oracle.house][lang]
                : lang === 'fr'
                  ? 'Parcours Essentiel 2006→2046'
                  : 'Essential Route 2006→2046'}
            </p>
            <h1 style={{ marginBottom: '0.35rem' }}>
              {lang === 'fr' ? 'Visite Guidée Personnalisée' : 'Personalized Guided Tour'}
            </h1>
          </div>
          <Link to="/oracle" className="btn">
            <Wand2 size={16} aria-hidden="true" />
            {oracle?.completed
              ? lang === 'fr'
                ? 'Refaire le Chapeau Oracle'
                : 'Retake Oracle Hat'
              : lang === 'fr'
                ? 'Personnaliser avec l’Oracle'
                : 'Personalize with Oracle'}
          </Link>
        </div>

        {/* Stepper Progress */}
        <nav aria-label={lang === 'fr' ? 'Étapes de la visite' : 'Tour steps'} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem' }}>
          {stops.map((stop, idx) => {
            const done = visitedExhibits.includes(stop.id);
            return (
              <button
                key={stop.id}
                type="button"
                className={`btn ${idx === step ? 'btn-primary' : ''}`}
                aria-current={idx === step ? 'step' : undefined}
                onClick={() => handleStepChange(idx)}
              >
                {done ? <CheckCircle2 size={15} aria-hidden="true" /> : null}
                <span>
                  {idx + 1}. {stop.year}
                </span>
              </button>
            );
          })}
        </nav>
      </header>

      <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'center' }}>
          <ExhibitSvg svgKey={current.svgKey} alt={current.altText[lang]} size={120} />
          <div style={{ flex: '1 1 260px' }}>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
              <span className="badge">
                {lang === 'fr' ? `Étape ${step + 1} / ${stops.length}` : `Stop ${step + 1} / ${stops.length}`}
              </span>
              <span className={`badge rarity-${current.rarity}`}>{RARITY_LABELS[current.rarity][lang]}</span>
            </div>
            <h2 style={{ marginBottom: '0.25rem' }}>{current.title[lang]}</h2>
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>
              {current.year} — {current.inventor}
            </p>
          </div>
          <button
            type="button"
            className="btn"
            onClick={handleToggleTts}
            disabled={!isTtsSupported()}
          >
            {speaking ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
            {speaking ? t.stopListening : t.listen}
          </button>
        </div>

        <p style={{ fontSize: '1.08rem', margin: 0 }}>
          {current.summary[a11y.readingLevel][lang]}
        </p>
        <p style={{ margin: 0, color: 'var(--accent-gold-strong)', fontStyle: 'italic' }}>
          ✦ {current.magicParallel[lang]}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.75rem', marginTop: '0.5rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn"
              disabled={step === 0}
              onClick={() => handleStepChange(step - 1)}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {lang === 'fr' ? 'Précédent' : 'Previous'}
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const earned = markExhibitVisited(current.id, current.room);
                if (earned) {
                  announce(
                    lang === 'fr'
                      ? `${current.title.fr} validée (+10 Lunas)`
                      : `${current.title.en} validated (+10 Lunas)`
                  );
                }
                if (step < stops.length - 1) {
                  handleStepChange(step + 1);
                }
              }}
            >
              {isVisited
                ? step < stops.length - 1
                  ? lang === 'fr'
                    ? 'Étape suivante'
                    : 'Next stop'
                  : lang === 'fr'
                    ? 'Visite terminée ✓'
                    : 'Tour complete ✓'
                : lang === 'fr'
                  ? 'Valider (+10 Lunas) & Suivant'
                  : 'Complete (+10 Lunas) & Next'}
              {step < stops.length - 1 && <ArrowRight size={16} aria-hidden="true" />}
            </button>
          </div>

          <Link to={`/objet/${current.id}`} className="btn">
            {lang === 'fr' ? 'Ouvrir fiche complète & quiz' : 'Open full exhibit & quiz'}
          </Link>
        </div>
      </article>
    </div>
  );
}
