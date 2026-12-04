import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import exhibitsData from '@content/exhibits.json';
import { useMuseumStore } from '@/store/useMuseumStore';
import { fetchBluffChallenge } from '@/lib/llmClient';
import { computeBluffPayout } from '@/lib/economy';
import { CuratorPokerAvatar, type CuratorTell } from '@/components/Portraits';
import { GhostTutorial, type GhostStep } from '@/components/GhostTutorial';
import { playSfx } from '@/lib/sfx';
import type { BluffChallenge, Exhibit } from '@/types';

const exhibits = exhibitsData as Exhibit[];

const BLUFF_TUTORIAL: [GhostStep, GhostStep, GhostStep] = [
  { targetLabel: { fr: '3 phrases', en: '3 claims' }, hint: { fr: 'Lis les 3 phrases.', en: 'Read 3 claims.' } },
  { targetLabel: { fr: 'Bluff', en: 'Bluff' }, hint: { fr: 'Tape la fausse !', en: 'Tap the false one!' } },
  { targetLabel: { fr: 'Lunas', en: 'Lunas' }, hint: { fr: 'Gagne +10 Lunas.', en: 'Win +10 Lunas.' } },
];

export function BluffPage() {
  const [searchParams] = useSearchParams();
  const initialExhibitId = searchParams.get('exhibit');

  const a11y = useMuseumStore((s) => s.a11y);
  const lunas = useMuseumStore((s) => s.lunas);
  const bluffScore = useMuseumStore((s) => s.bluffScore);
  const recordBluffResult = useMuseumStore((s) => s.recordBluffResult);
  const ensureSafetyFloor = useMuseumStore((s) => s.ensureSafetyFloor);
  const recordCasinoRound = useMuseumStore((s) => s.recordCasinoRound);
  const emitGameEvent = useMuseumStore((s) => s.emitGameEvent);
  const updateA11y = useMuseumStore((s) => s.updateA11y);
  const announce = useMuseumStore((s) => s.announce);
  const lang = a11y.language;
  const isExpert = a11y.gameMode === 'expert';

  const unlockedPool = exhibits.filter((e) => !e.unlockCostLunas);
  const [exhibitId, setExhibitId] = useState<string>(
    unlockedPool.find((e) => e.id === initialExhibitId)?.id || unlockedPool[0].id
  );
  const [betMode, setBetMode] = useState(false);
  const [stake, setStake] = useState(5);
  const [roundSeed, setRoundSeed] = useState(1);
  const [challenge, setChallenge] = useState<BluffChallenge | null>(null);
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const difficulty: 1 | 2 | 3 = bluffScore >= 6 ? 3 : bluffScore >= 3 ? 2 : 1;
  const currentExhibit = unlockedPool.find((e) => e.id === exhibitId) || unlockedPool[0];

  useEffect(() => {
    if (lunas < 5) ensureSafetyFloor();
  }, [lunas, ensureSafetyFloor]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setPickedIdx(null);
    void fetchBluffChallenge({
      exhibitId: currentExhibit.id,
      exhibitTitle: currentExhibit.title[lang],
      exhibitSummary: currentExhibit.summary.standard[lang],
      difficulty,
      language: lang,
      seed: `${roundSeed}`,
    }).then((res) => {
      if (!active) return;
      setChallenge(res);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [currentExhibit, roundSeed, lang, difficulty]);

  const tell: CuratorTell = !challenge
    ? 'neutral'
    : challenge.bluffIndex === 0
      ? 'brow-raised'
      : challenge.bluffIndex === 1
        ? 'sweating'
        : 'monocle-flash';

  const handlePick = (idx: number) => {
    if (!challenge || pickedIdx !== null) return;
    setPickedIdx(idx);
    const won = idx === challenge.bluffIndex;
    const activeStake = betMode || isExpert ? Math.min(stake, Math.max(5, lunas)) : 0;
    const payout = activeStake > 0 ? computeBluffPayout(activeStake, won, difficulty) : won ? 10 : 0;

    if (activeStake > 0) {
      recordBluffResult(won, activeStake, payout);
      recordCasinoRound(won ? payout - activeStake : -activeStake);
    } else if (won) {
      recordBluffResult(true, 0, 10);
      recordCasinoRound(10);
    } else {
      recordCasinoRound(0);
    }

    emitGameEvent(won ? 'win' : 'lose');
    playSfx(won ? 'jackpot' : 'flip', a11y.soundEnabled);
    announce(
      won
        ? lang === 'fr'
          ? `Bravo ! +${payout} Lunas`
          : `Bravo! +${payout} Lunas`
        : lang === 'fr'
          ? `La fausse était #${challenge.bluffIndex + 1}`
          : `False one was #${challenge.bluffIndex + 1}`
    );
  };

  const handleNext = () => {
    const pick = unlockedPool[Math.floor(Math.random() * unlockedPool.length)];
    setExhibitId(pick.id);
    setRoundSeed((s) => s + 1);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem', maxWidth: '780px', margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
        <h1 style={{ margin: 0, fontSize: '1.6rem' }}>
          {lang === 'fr' ? 'Lequel est faux ?' : 'Which is false?'}
        </h1>
        <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
          <GhostTutorial gameId="bluff" steps={BLUFF_TUTORIAL} />
          <button
            type="button"
            className={`btn ${betMode || isExpert ? 'btn-primary' : ''}`}
            aria-pressed={betMode || isExpert}
            onClick={() => {
              if (isExpert) updateA11y({ gameMode: 'easy' });
              else setBetMode((b) => !b);
            }}
          >
            {lang === 'fr' ? 'Miser' : 'Wager'}
          </button>
        </div>
      </header>

      {(betMode || isExpert) && (
        <section className="felt-table" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <CuratorPokerAvatar tell={tell} label="Curator" />
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              {[5, 10, 20].map((v) => (
                <button key={v} type="button" className={`btn ${stake === v ? 'btn-primary' : ''}`} disabled={pickedIdx !== null || lunas < v} onClick={() => setStake(v)}>
                  {v} L
                </button>
              ))}
            </div>
          </div>

          <select
            aria-label={lang === 'fr' ? 'Choisir une œuvre' : 'Pick exhibit'}
            value={exhibitId}
            onChange={(e) => setExhibitId(e.target.value)}
            style={{ minHeight: '44px', padding: '0.4rem', borderRadius: '0.5rem', background: '#0b1020', color: '#fff' }}
          >
            {unlockedPool.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.shortTitle?.[lang] || ex.title[lang]}
              </option>
            ))}
          </select>
        </section>
      )}

      <section className="felt-table" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <p style={{ margin: 0, fontWeight: 700, color: '#fde047' }}>
          {currentExhibit.shortTitle?.[lang] || currentExhibit.title[lang]} ({currentExhibit.year})
        </p>

        {loading || !challenge ? (
          <p style={{ margin: 0 }}>…</p>
        ) : (
          <div role="radiogroup" aria-label={lang === 'fr' ? 'Trois affirmations' : 'Three claims'} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {challenge.statements.map((stmt, idx) => {
              const done = pickedIdx !== null;
              const isBluff = idx === challenge.bluffIndex;
              const isChosen = idx === pickedIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={isChosen}
                  disabled={done}
                  onClick={() => handlePick(idx)}
                  className="btn"
                  style={{
                    justifyContent: 'space-between',
                    textAlign: 'left',
                    minHeight: '54px',
                    borderColor: done
                      ? isBluff
                        ? '#4ade80'
                        : isChosen
                          ? '#f87171'
                          : 'var(--border-subtle)'
                      : 'var(--brass-trim)',
                    background: 'rgba(11, 16, 33, 0.78)',
                  }}
                >
                  <span>{stmt}</span>
                  {done && isBluff && <CheckCircle2 size={18} color="#4ade80" aria-hidden="true" />}
                  {done && isChosen && !isBluff && <XCircle size={18} color="#f87171" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}

        {pickedIdx !== null && challenge && (
          <div className="parchment-card" aria-live="polite" style={{ color: 'var(--text-primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
            <strong>
              {pickedIdx === challenge.bluffIndex
                ? lang === 'fr'
                  ? 'Bravo ! Bluff trouvé ✨'
                  : 'Nice! Bluff spotted ✨'
                : lang === 'fr'
                  ? `C’était la #${challenge.bluffIndex + 1} !`
                  : `It was #${challenge.bluffIndex + 1}!`}
            </strong>
            <button type="button" className="btn btn-primary" onClick={handleNext}>
              <RefreshCw size={15} aria-hidden="true" />
              {lang === 'fr' ? 'Rejouer' : 'Play again'}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
