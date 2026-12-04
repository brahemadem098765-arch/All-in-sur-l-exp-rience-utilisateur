import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMuseumStore } from '@/store/useMuseumStore';
import { fetchOracleProfile } from '@/lib/llmClient';
import { HouseCrestSvg } from '@/components/HouseCrests';
import { WaxSealIcon } from '@/components/ArcanumIcons';
import { HOUSE_LABELS, UI_TEXT } from '@/features/a11y/i18n';
import { playSfx } from '@/lib/sfx';
import type { InterestTag } from '@/types';
import type { OracleInput } from '../../../server/schemas';

export function OraclePage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const oracle = useMuseumStore((s) => s.oracle);
  const setOracleProfile = useMuseumStore((s) => s.setOracleProfile);
  const updateA11y = useMuseumStore((s) => s.updateA11y);
  const showOwlToast = useMuseumStore((s) => s.showOwlToast);
  const navigate = useNavigate();
  const lang = a11y.language;
  const t = UI_TEXT[lang];

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [answers, setAnswers] = useState<OracleInput['answers']>({
    interest: 'space',
    comfort: 'standard',
    duration: 'balanced',
    a11yNeed: 'none',
    tone: 'poetic',
  });

  const questions = [
    {
      title: { fr: 'Tu aimes quoi ?', en: 'What do you like?' },
      choices: [
        { emoji: '🚀', label: { fr: 'Espace', en: 'Space' }, patch: { interest: 'space' as InterestTag } },
        { emoji: '🌱', label: { fr: 'Nature', en: 'Nature' }, patch: { interest: 'ecology' as InterestTag } },
        { emoji: '🤖', label: { fr: 'Robots', en: 'Robots' }, patch: { interest: 'knowledge' as InterestTag } },
      ],
    },
    {
      title: { fr: 'Comment tu lis ?', en: 'How do you read?' },
      choices: [
        { emoji: '🔊', label: { fr: 'J’écoute', en: 'Listen' }, patch: { comfort: 'simple' as const }, autoTts: true },
        { emoji: '📖', label: { fr: 'Je lis', en: 'Read' }, patch: { comfort: 'standard' as const }, autoTts: false },
        { emoji: '🖼️', label: { fr: 'J’observe', en: 'Visual' }, patch: { comfort: 'extra-clear' as const }, autoTts: false },
      ],
    },
    {
      title: { fr: 'Temps ?', en: 'Time?' },
      choices: [
        { emoji: '⏱️', label: { fr: '2 min', en: '2 min' }, patch: { duration: 'quick' as const } },
        { emoji: '⏱️', label: { fr: '5 min', en: '5 min' }, patch: { duration: 'balanced' as const } },
        { emoji: '⏱️', label: { fr: '10 min', en: '10 min' }, patch: { duration: 'deep' as const } },
      ],
    },
  ];

  const handleSelect = async (choice: {
    patch: Partial<OracleInput['answers']>;
    autoTts?: boolean;
  }) => {
    const nextAnswers = { ...answers, ...choice.patch };
    setAnswers(nextAnswers);
    if (choice.autoTts !== undefined) {
      updateA11y({ autoTts: choice.autoTts });
    }
    playSfx('flip', a11y.soundEnabled);

    if (step < questions.length - 1) {
      setStep((s) => s + 1);
      return;
    }

    setLoading(true);
    try {
      const profile = await fetchOracleProfile({ answers: nextAnswers, language: lang });
      setOracleProfile(profile);
      setShowResult(true);
      playSfx('jackpot', a11y.soundEnabled);
      showOwlToast(`${HOUSE_LABELS[profile.house][lang].split('(')[0].trim()} ✨`);
    } finally {
      setLoading(false);
    }
  };

  if (showResult && oracle) {
    const shortHouse = HOUSE_LABELS[oracle.house][lang].split('(')[0].trim();
    return (
      <section
        className="parchment-card"
        aria-live="polite"
        style={{
          maxWidth: '520px',
          margin: '1rem auto',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1rem',
        }}
      >
        <HouseCrestSvg house={oracle.house} size={76} />
        <h1 className="ink-reveal" style={{ margin: 0, fontSize: '1.65rem' }}>
          {shortHouse} ✨
        </h1>
        <p className="font-editorial" style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-secondary)' }}>
          {oracle.motto[lang]}
        </p>
        <button
          type="button"
          className="btn btn-wax"
          style={{ fontSize: '1.05rem', padding: '0.75rem 1.8rem' }}
          onClick={() => navigate('/visiter')}
        >
          <WaxSealIcon size={18} />
          {lang === 'fr' ? 'C’est parti !' : 'Let’s go!'}
        </button>
      </section>
    );
  }

  const currentQ = questions[step];

  return (
    <section
      className="parchment-card"
      style={{
        maxWidth: '680px',
        margin: '0.5rem auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.25rem',
        textAlign: 'center',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }} aria-hidden="true">
        {questions.map((_, i) => (
          <span
            key={i}
            style={{
              width: '12px',
              height: '12px',
              borderRadius: '999px',
              background: i <= step ? 'var(--accent-gold)' : 'var(--border-subtle)',
            }}
          />
        ))}
      </div>

      <h1 className="ink-reveal" style={{ margin: 0, fontSize: '1.75rem' }}>
        {loading ? t.loadingMessages[1] : currentQ.title[lang]}
      </h1>

      <div className="grid-3">
        {currentQ.choices.map((c) => (
          <button
            key={c.label.en}
            type="button"
            className="card"
            disabled={loading}
            onClick={() => void handleSelect(c)}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.65rem',
              minHeight: '140px',
              cursor: 'pointer',
              borderWidth: '2px',
              borderColor: 'var(--border-strong)',
            }}
          >
            <span aria-hidden="true" style={{ fontSize: '2.4rem', lineHeight: 1 }}>
              {c.emoji}
            </span>
            <strong style={{ fontSize: '1.15rem' }}>{c.label[lang]}</strong>
          </button>
        ))}
      </div>
    </section>
  );
}
