import { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { useMuseumStore } from '@/store/useMuseumStore';

export interface GhostStep {
  targetLabel: { fr: string; en: string };
  hint: { fr: string; en: string };
}

export function GhostTutorial({
  gameId,
  steps,
}: {
  gameId: string;
  steps: [GhostStep, GhostStep, GhostStep];
}) {
  const a11y = useMuseumStore((s) => s.a11y);
  const seenTutorials = useMuseumStore((s) => s.seenTutorials);
  const markTutorialSeen = useMuseumStore((s) => s.markTutorialSeen);
  const resetTutorial = useMuseumStore((s) => s.resetTutorial);
  const lang = a11y.language;

  const [stepIdx, setStepIdx] = useState(0);
  const isSeen = seenTutorials.includes(gameId);

  if (isSeen) {
    return (
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => {
          setStepIdx(0);
          resetTutorial(gameId);
        }}
        aria-label={lang === 'fr' ? 'Aide tutoriel' : 'Replay tutorial'}
        title={lang === 'fr' ? 'Tutoriel' : 'Tutorial'}
      >
        <HelpCircle size={18} aria-hidden="true" />
      </button>
    );
  }

  const current = steps[stepIdx];

  return (
    <aside
      className="parchment-card ghost-highlight"
      aria-live="polite"
      aria-label={lang === 'fr' ? 'Tutoriel rapide' : 'Quick tutorial'}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.6rem',
        padding: '0.75rem 1rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <span aria-hidden="true" style={{ fontSize: '1.35rem' }}>
          👆
        </span>
        <div>
          <strong style={{ fontSize: '0.92rem' }}>
            {stepIdx + 1}/3 · {current.targetLabel[lang]}
          </strong>
          <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            {current.hint[lang]}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.4rem' }}>
        {stepIdx < 2 ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setStepIdx((s) => s + 1)}
          >
            {lang === 'fr' ? 'Suivant' : 'Next'}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => markTutorialSeen(gameId)}
          >
            OK
          </button>
        )}
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => markTutorialSeen(gameId)}
          aria-label={lang === 'fr' ? 'Passer' : 'Skip'}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
