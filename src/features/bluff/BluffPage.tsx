import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Coins, RefreshCw, ShieldAlert, XCircle } from 'lucide-react';
import exhibitsData from '@content/exhibits.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import { fetchBluffChallenge } from '@/lib/llmClient';
import { computeBluffPayout, LUNAS_RULES } from '@/lib/economy';
import { playSfx } from '@/lib/sfx';
import type { BluffChallenge, Exhibit } from '@/types';

const exhibits = exhibitsData as Exhibit[];

export function BluffPage() {
  const [searchParams] = useSearchParams();
  const initialExhibitId = searchParams.get('exhibit');

  const a11y = useMuseumStore((s) => s.a11y);
  const lunas = useMuseumStore((s) => s.lunas);
  const bluffScore = useMuseumStore((s) => s.bluffScore);
  const bluffStreak = useMuseumStore((s) => s.bluffStreak);
  const recordBluffResult = useMuseumStore((s) => s.recordBluffResult);
  const ensureSafetyFloor = useMuseumStore((s) => s.ensureSafetyFloor);
  const announce = useMuseumStore((s) => s.announce);
  const lang = a11y.language;

  const unlockedPool = exhibits.filter((e) => !e.unlockCostLunas);
  const [exhibitId, setExhibitId] = useState<string>(
    unlockedPool.find((e) => e.id === initialExhibitId)?.id || unlockedPool[0].id
  );
  const [stake, setStake] = useState<number>(5);
  const [roundSeed, setRoundSeed] = useState<number>(1);
  const [challenge, setChallenge] = useState<BluffChallenge | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(false);

  const difficulty: 1 | 2 | 3 = bluffScore >= 6 ? 3 : bluffScore >= 3 ? 2 : 1;
  const currentExhibit = unlockedPool.find((e) => e.id === exhibitId) || unlockedPool[0];

  useEffect(() => {
    if (lunas < 5) {
      ensureSafetyFloor();
    }
  }, [lunas, ensureSafetyFloor]);

  const loadRound = async (targetExhibit: Exhibit, seedNum: number) => {
    setLoading(true);
    setSelectedIdx(null);
    setRevealed(false);
    try {
      const res = await fetchBluffChallenge({
        exhibitId: targetExhibit.id,
        exhibitTitle: targetExhibit.title[lang],
        exhibitSummary: targetExhibit.summary.standard[lang],
        difficulty,
        language: lang,
        seed: `${seedNum}`,
      });
      setChallenge(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRound(currentExhibit, roundSeed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exhibitId, roundSeed, lang]);

  const effectiveStake = Math.min(stake, Math.max(5, lunas));

  const handleSubmit = () => {
    if (!challenge || selectedIdx === null || revealed) return;
    const won = selectedIdx === challenge.bluffIndex;
    const payout = computeBluffPayout(effectiveStake, won, difficulty);
    recordBluffResult(won, effectiveStake, payout);
    setRevealed(true);
    playSfx(won ? 'coin' : 'flip', a11y.soundEnabled);
    announce(
      won
        ? lang === 'fr'
          ? `Bravo ! Bluff démasqué, vous remportez ${payout} Lunas.`
          : `Well done! Bluff spotted, you win ${payout} Lunas.`
        : lang === 'fr'
          ? `Manqué ! Le bluff était l’affirmation ${challenge.bluffIndex + 1}.`
          : `Missed! Statement ${challenge.bluffIndex + 1} was the bluff.`
    );
  };

  const handleNextExhibit = () => {
    const pick = unlockedPool[Math.floor(Math.random() * unlockedPool.length)];
    setExhibitId(pick.id);
    setRoundSeed((s) => s + 1);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '860px', margin: '0 auto' }}>
      <header className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <div>
            <p className="badge" style={{ marginBottom: '0.45rem' }}>
              <ShieldAlert size={14} aria-hidden="true" />{' '}
              {lang === 'fr' ? 'Esprit Critique & Pari Virtuel' : 'Critical Thinking & Virtual Wager'}
            </p>
            <h1 style={{ marginBottom: '0.3rem' }}>
              {lang === 'fr' ? 'Le Bluff du Conservateur' : "The Curator's Bluff"}
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
              {lang === 'fr'
                ? 'Le Conservateur IA énonce 3 faits sur une œuvre — un seul est faux. Repérez le bluff et misez vos Lunas.'
                : 'The AI Curator states 3 claims about an exhibit — one is false. Spot the bluff and wager virtual Lunas.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <span className="badge">
              {lang === 'fr' ? `Difficulté ${difficulty}/3` : `Difficulty ${difficulty}/3`}
            </span>
            <span className="badge">
              {lang === 'fr' ? `Série : ${bluffStreak}` : `Streak: ${bluffStreak}`}
            </span>
          </div>
        </div>
      </header>

      {/* Exhibit Selector & Stake */}
      <section className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ flex: '1 1 240px' }}>
          <label htmlFor="bluff-exhibit-select" style={{ display: 'block', fontWeight: 700, marginBottom: '0.35rem' }}>
            {lang === 'fr' ? 'Œuvre examinée :' : 'Exhibit under review:'}
          </label>
          <select
            id="bluff-exhibit-select"
            value={exhibitId}
            onChange={(e) => setExhibitId(e.target.value)}
            style={{
              width: '100%',
              minHeight: '44px',
              padding: '0.5rem',
              borderRadius: '0.5rem',
              background: 'var(--bg-surface-elevated)',
              border: '1.5px solid var(--border-subtle)',
            }}
          >
            {unlockedPool.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.year} — {ex.title[lang]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span style={{ display: 'block', fontWeight: 700, marginBottom: '0.35rem' }}>
            {lang === 'fr' ? 'Mise (Lunas) :' : 'Wager (Lunas):'}
          </span>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            {[5, 10, 20].map((val) => (
              <button
                key={val}
                type="button"
                className={`btn ${stake === val ? 'btn-primary' : ''}`}
                aria-pressed={stake === val}
                disabled={revealed || (lunas < val && val > 5)}
                onClick={() => setStake(val)}
              >
                <Coins size={14} aria-hidden="true" /> {val}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3 Statements */}
      <section className="card" aria-labelledby="bluff-statements-heading">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
          <h2 id="bluff-statements-heading" style={{ fontSize: '1.2rem', margin: 0 }}>
            {currentExhibit.title[lang]} ({currentExhibit.year})
          </h2>
          <Link to={`/objet/${currentExhibit.id}`} className="btn btn-ghost">
            {lang === 'fr' ? 'Relire la fiche' : 'Read exhibit'}
          </Link>
        </div>

        {loading || !challenge ? (
          <p>{lang === 'fr' ? 'Le Conservateur prépare ses affirmations…' : 'The Curator is preparing claims…'}</p>
        ) : (
          <>
            <div role="radiogroup" aria-labelledby="bluff-statements-heading" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1.1rem' }}>
              {challenge.statements.map((stmt, idx) => {
                const isSelected = selectedIdx === idx;
                const isBluff = idx === challenge.bluffIndex;
                return (
                  <label
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      minHeight: '52px',
                      padding: '0.75rem 0.95rem',
                      borderRadius: '0.65rem',
                      border: revealed
                        ? isBluff
                          ? '2px solid var(--accent-teal)'
                          : isSelected
                            ? '2px solid var(--accent-danger)'
                            : '1px solid var(--border-subtle)'
                        : isSelected
                          ? '2px solid var(--accent-gold)'
                          : '1px solid var(--border-subtle)',
                      background: 'var(--bg-surface-elevated)',
                      cursor: revealed ? 'default' : 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      name="bluff-choice"
                      disabled={revealed}
                      checked={isSelected}
                      onChange={() => setSelectedIdx(idx)}
                    />
                    <span style={{ flex: 1 }}>
                      <strong>#{idx + 1}</strong> — {stmt}
                    </span>
                    {revealed && isBluff && (
                      <span className="badge" style={{ color: 'var(--accent-teal)', borderColor: 'var(--accent-teal)' }}>
                        <CheckCircle2 size={14} aria-hidden="true" /> BLUFF
                      </span>
                    )}
                    {revealed && isSelected && !isBluff && (
                      <span className="badge" style={{ color: 'var(--accent-danger)', borderColor: 'var(--accent-danger)' }}>
                        <XCircle size={14} aria-hidden="true" /> {lang === 'fr' ? 'Vrai' : 'True'}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>

            {!revealed ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={selectedIdx === null}
                onClick={handleSubmit}
              >
                {lang === 'fr'
                  ? `Démasquer le bluff (Miser ${effectiveStake} Lunas)`
                  : `Call the Bluff (Wager ${effectiveStake} Lunas)`}
              </button>
            ) : (
              <div className="card" style={{ background: 'var(--bg-surface-elevated)' }} aria-live="polite">
                <p style={{ margin: '0 0 0.5rem', fontWeight: 700 }}>
                  {selectedIdx === challenge.bluffIndex
                    ? lang === 'fr'
                      ? `✓ Gagné ! +${computeBluffPayout(effectiveStake, true, difficulty)} Lunas (mise incluse).`
                      : `✓ Won! +${computeBluffPayout(effectiveStake, true, difficulty)} Lunas (including stake).`
                    : lang === 'fr'
                      ? `✕ Perdu (-${effectiveStake} Lunas). En cas de bourse vide, +${LUNAS_RULES.SAFETY_FLOOR_GRANT} Lunas solidaires sont offerts.`
                      : `✕ Missed (-${effectiveStake} Lunas). Empty pouches receive +${LUNAS_RULES.SAFETY_FLOOR_GRANT} solidarity Lunas.`}
                </p>
                <p style={{ margin: '0 0 0.45rem' }}>{challenge.explanation}</p>
                <p style={{ margin: '0 0 0.9rem', color: 'var(--accent-gold-strong)', fontStyle: 'italic' }}>
                  ✦ {challenge.criticalThinkingTip}
                </p>
                <button type="button" className="btn btn-primary" onClick={handleNextExhibit}>
                  <RefreshCw size={16} aria-hidden="true" />
                  {lang === 'fr' ? 'Nouvelle manche (autre œuvre)' : 'Next round (another exhibit)'}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
