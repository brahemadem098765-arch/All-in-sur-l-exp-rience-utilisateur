import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles, Wand2 } from 'lucide-react';
import exhibitsData from '@content/exhibits.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import { fetchOracleProfile } from '@/lib/llmClient';
import { HOUSE_LABELS, UI_TEXT } from '@/features/a11y/i18n';
import { LUNAS_RULES } from '@/lib/economy';
import type { Exhibit, InterestTag, TonePreference } from '@/types';
import type { OracleInput } from '../../../server/schemas';

const exhibits = exhibitsData as Exhibit[];

type AnswersState = OracleInput['answers'];

export function OraclePage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const oracle = useMuseumStore((s) => s.oracle);
  const setOracleProfile = useMuseumStore((s) => s.setOracleProfile);
  const announce = useMuseumStore((s) => s.announce);
  const lang = a11y.language;
  const t = UI_TEXT[lang];

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [answers, setAnswers] = useState<AnswersState>({
    interest: 'ecology',
    comfort: 'standard',
    duration: 'balanced',
    a11yNeed: 'none',
    tone: 'poetic',
  });

  const questions = [
    {
      key: 'interest' as const,
      title: {
        fr: '1/5 — Quelle aile attire d’abord votre curiosité ?',
        en: '1/5 — Which wing calls to your curiosity first?',
      },
      options: [
        { value: 'ecology' as InterestTag, fr: 'Énergie vivante, nature et santé (Potions)', en: 'Living energy, nature & health (Potions)' },
        { value: 'space' as InterestTag, fr: 'Étoiles, Lune et horizons lointains (Tour des Étoiles)', en: 'Stars, Moon & distant worlds (Tower of Stars)' },
        { value: 'mobility' as InterestTag, fr: 'Voyages doux et villes accessibles (Galerie du Voyage)', en: 'Gentle travel & accessible cities (Voyage)' },
        { value: 'knowledge' as InterestTag, fr: 'IA frugale, langues et savoirs communs (Bibliothèque)', en: 'Frugal AI, languages & commons (Library)' },
      ],
    },
    {
      key: 'comfort' as const,
      title: {
        fr: '2/5 — Quel confort de lecture préférez-vous ?',
        en: '2/5 — What reading comfort suits you best?',
      },
      options: [
        { value: 'standard' as const, fr: 'Récit détaillé et poétique (Standard)', en: 'Detailed, poetic storytelling (Standard)' },
        { value: 'simple' as const, fr: 'Ludique et imagé (Enfant / Découverte)', en: 'Playful and vivid (Child / Discovery)' },
        { value: 'extra-clear' as const, fr: 'Phrases très courtes et directes (FALC)', en: 'Very short, direct sentences (Easy-Read)' },
      ],
    },
    {
      key: 'duration' as const,
      title: {
        fr: '3/5 — Combien de temps souhaitez-vous voyager ?',
        en: '3/5 — How long would you like to explore?',
      },
      options: [
        { value: 'quick' as const, fr: 'Aperçu éclair (3 œuvres clés)', en: 'Quick glimpse (3 key exhibits)' },
        { value: 'balanced' as const, fr: 'Parcours équilibré (5 œuvres)', en: 'Balanced tour (5 exhibits)' },
        { value: 'deep' as const, fr: 'Grande expédition (6 œuvres)', en: 'Deep expedition (6 exhibits)' },
      ],
    },
    {
      key: 'a11yNeed' as const,
      title: {
        fr: '4/5 — Un réglage d’accessibilité automatique ?',
        en: '4/5 — Any automatic accessibility preset?',
      },
      options: [
        { value: 'none' as const, fr: 'Réglages actuels parfaits', en: 'Current settings are great' },
        { value: 'dyslexia-large' as const, fr: 'Police adaptée dyslexie + texte agrandi + interligne large', en: 'Dyslexia font + larger text + wide spacing' },
        { value: 'high-contrast' as const, fr: 'Contraste maximal (AAA)', en: 'Maximum High Contrast (AAA)' },
        { value: 'calm-motion' as const, fr: 'Aucune animation (mouvement réduit)', en: 'Zero animations (reduced motion)' },
      ],
    },
    {
      key: 'tone' as const,
      title: {
        fr: '5/5 — Quelle ambiance vous inspire le plus ?',
        en: '5/5 — Which atmosphere inspires you most?',
      },
      options: [
        { value: 'poetic' as TonePreference, fr: 'Onirique et merveilleux', en: 'Dreamlike and wondrous' },
        { value: 'playful' as TonePreference, fr: 'Malicieux et joueur', en: 'Playful and witty' },
        { value: 'scientific' as TonePreference, fr: 'Précis et curieux', en: 'Precise and inquisitive' },
      ],
    },
  ];

  const currentQ = questions[step];

  const handleSubmit = async () => {
    setLoading(true);
    announce(t.loadingMessages[0]);
    const wasCompleted = Boolean(oracle?.completed);
    try {
      const profile = await fetchOracleProfile({ answers, language: lang });
      setOracleProfile(profile);
      announce(
        lang === 'fr'
          ? `Le Chapeau Oracle vous accueille dans ${profile.houseTitle.fr}${wasCompleted ? '' : `. +${LUNAS_RULES.ORACLE_COMPLETE} Lunas reçus.`}`
          : `The Oracle Hat welcomes you to ${profile.houseTitle.en}${wasCompleted ? '' : `. +${LUNAS_RULES.ORACLE_COMPLETE} Lunas earned.`}`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '820px', margin: '0 auto' }}>
      <header className="card">
        <p className="badge" style={{ marginBottom: '0.5rem' }}>
          <Wand2 size={14} aria-hidden="true" />{' '}
          {lang === 'fr' ? 'Cœur IA · Personnalisation Accessible' : 'AI Core · Accessible Personalization'}
        </p>
        <h1 style={{ marginBottom: '0.4rem' }}>
          {lang === 'fr' ? 'Le Chapeau Oracle' : 'The Oracle Hat'}
        </h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
          {lang === 'fr'
            ? 'Répondez à 5 questions : l’Oracle ajuste automatiquement le niveau de lecture, le confort visuel et votre itinéraire personnalisé (+30 Lunas à la première consultation).'
            : 'Answer 5 questions: the Oracle automatically tailors reading level, visual comfort, and your personal route (+30 Lunas on first completion).'}
        </p>
      </header>

      {/* Questionnaire Stepper */}
      <section className="card" aria-labelledby="oracle-q-title">
        <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          {questions.map((q, idx) => (
            <button
              key={q.key}
              type="button"
              className={`btn ${idx === step ? 'btn-primary' : ''}`}
              aria-current={idx === step ? 'step' : undefined}
              onClick={() => setStep(idx)}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        <h2 id="oracle-q-title" style={{ fontSize: '1.25rem', marginBottom: '0.9rem' }}>
          {currentQ.title[lang]}
        </h2>

        <div role="radiogroup" aria-labelledby="oracle-q-title" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {currentQ.options.map((opt) => {
            const checked = answers[currentQ.key] === opt.value;
            return (
              <label
                key={opt.value}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  minHeight: '48px',
                  padding: '0.65rem 0.9rem',
                  borderRadius: '0.65rem',
                  border: checked ? '2px solid var(--accent-gold)' : '1px solid var(--border-subtle)',
                  background: 'var(--bg-surface-elevated)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="radio"
                  name={`oracle-${currentQ.key}`}
                  checked={checked}
                  onChange={() =>
                    setAnswers((prev) => ({ ...prev, [currentQ.key]: opt.value }))
                  }
                />
                <span>{opt[lang]}</span>
              </label>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.25rem' }}>
          <button
            type="button"
            className="btn"
            disabled={step === 0}
            onClick={() => setStep((s) => s - 1)}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            {lang === 'fr' ? 'Précédent' : 'Previous'}
          </button>

          {step < questions.length - 1 ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setStep((s) => s + 1)}
            >
              {lang === 'fr' ? 'Question suivante' : 'Next question'}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              disabled={loading}
              onClick={handleSubmit}
            >
              <Sparkles size={16} aria-hidden="true" />
              {loading
                ? t.loadingMessages[0]
                : lang === 'fr'
                  ? 'Révéler mon profil d’Apprenti'
                  : 'Reveal my Apprentice Profile'}
            </button>
          )}
        </div>
      </section>

      {/* Oracle Result Card */}
      {oracle?.completed && (
        <section
          className="card"
          aria-live="polite"
          style={{ borderColor: HOUSE_LABELS[oracle.house].color }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <span className="badge" style={{ borderColor: HOUSE_LABELS[oracle.house].color }}>
              <CheckCircle2 size={14} aria-hidden="true" />{' '}
              {oracle.source === 'llm' ? 'IA Claude' : lang === 'fr' ? 'Oracle Hors-Ligne' : 'Offline Oracle'}
            </span>
            <span className="badge">
              {lang === 'fr' ? `Niveau : ${oracle.reading_level.toUpperCase()}` : `Level: ${oracle.reading_level.toUpperCase()}`}
            </span>
          </div>

          <h2 style={{ color: HOUSE_LABELS[oracle.house].color, marginBottom: '0.35rem' }}>
            {HOUSE_LABELS[oracle.house].crest} {oracle.houseTitle[lang]}
          </h2>
          <p style={{ fontStyle: 'italic', marginBottom: '1rem' }}>“{oracle.motto[lang]}”</p>

          <h3 style={{ fontSize: '1.05rem', marginBottom: '0.5rem' }}>
            {lang === 'fr' ? 'Itinéraire recommandé pour vous :' : 'Recommended route for you:'}
          </h3>
          <ol style={{ margin: '0 0 1.25rem 1.25rem', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            {oracle.recommended_route.map((id) => {
              const ex = exhibits.find((e) => e.id === id);
              if (!ex) return null;
              return (
                <li key={id}>
                  <Link to={`/objet/${id}`}>
                    {ex.year} — {ex.title[lang]}
                  </Link>
                </li>
              );
            })}
          </ol>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <Link to="/visite-guidee" className="btn btn-primary">
              {lang === 'fr' ? 'Démarrer cette visite guidée' : 'Start this guided tour'}
            </Link>
            <Link to="/roue" className="btn">
              {lang === 'fr' ? 'Voir mes probabilités sur la Roue' : 'See my Wheel odds'}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
