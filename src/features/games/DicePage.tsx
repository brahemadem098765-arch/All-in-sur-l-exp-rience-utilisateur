import { lazy, Suspense, useState } from 'react';
import { Dices, Zap } from 'lucide-react';
import { useMuseumStore } from '@/store/useMuseumStore';
import {
  evaluateDiceBet,
  getDiceOddsAndMultiplier,
  rollTwoDice,
  type DiceBetMode,
} from '@/lib/diceEngine';
import { serverPlayEndpoint, syncServerBalance, type AuthUserProfile } from '@/lib/casinoApi';
import { isWebGLAvailable } from '@/lib/webglSupport';
import { LunaChipSvg, WaxSealIcon } from '@/components/ArcanumIcons';
import { BreakNudgeBanner } from '@/pages/SalonFortunesPage';
import { playSfx } from '@/lib/sfx';

const Dice3D = lazy(() => import('@/features/casino3d/Dice3D'));

export function DicePage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const lunas = useMuseumStore((s) => s.lunas);
  const spendLunas = useMuseumStore((s) => s.spendLunas);
  const earnLunas = useMuseumStore((s) => s.earnLunas);
  const ensureSafetyFloor = useMuseumStore((s) => s.ensureSafetyFloor);
  const recordCasinoRound = useMuseumStore((s) => s.recordCasinoRound);
  const emitGameEvent = useMuseumStore((s) => s.emitGameEvent);
  const announce = useMuseumStore((s) => s.announce);
  const lang = a11y.language;
  const use3D = a11y.magicEffects && !a11y.reducedMotion && isWebGLAvailable();

  const [mode, setMode] = useState<DiceBetMode>('over');
  const [target, setTarget] = useState<number>(7);
  const [stake, setStake] = useState<number>(10);
  const [rolling, setRolling] = useState(false);
  const [roll, setRoll] = useState<{ d1: number; d2: number; sum: number }>({ d1: 3, d2: 4, sum: 7 });
  const [outcome, setOutcome] = useState<{ won: boolean; payout: number; sum: number } | null>(null);
  const [history, setHistory] = useState<Array<{ sum: number; won: boolean; net: number }>>([]);

  const { probability, multiplier } = getDiceOddsAndMultiplier(mode, target);

  const handleRoll = async (instant: boolean) => {
    if (rolling) return;
    if (lunas < stake) {
      ensureSafetyFloor();
      return;
    }

    setRolling(true);
    emitGameEvent('spin');
    playSfx('spin', a11y.soundEnabled);

    const serverRes = await serverPlayEndpoint<{
      roll: { d1: number; d2: number; sum: number };
      evalRes: { won: boolean; payout: number; multiplier: number };
      user: AuthUserProfile;
    }>('/api/casino/play/dice', { mode, target, stake });

    let nextRoll: { d1: number; d2: number; sum: number };
    let nextEval: { won: boolean; payout: number };

    if (serverRes) {
      nextRoll = serverRes.roll;
      nextEval = serverRes.evalRes;
    } else {
      if (!spendLunas(stake, 'Dés 3D')) {
        setRolling(false);
        return;
      }
      nextRoll = rollTwoDice();
      nextEval = evaluateDiceBet({ mode, target, stake, sum: nextRoll.sum });
    }

    const finalize = () => {
      setRoll(nextRoll);
      setRolling(false);
      setOutcome({ won: nextEval.won, payout: nextEval.payout, sum: nextRoll.sum });

      if (serverRes) {
        syncServerBalance(serverRes.user);
      } else if (nextEval.won) {
        earnLunas(nextEval.payout, `Dés (${nextRoll.d1}+${nextRoll.d2})`);
      }

      const net = nextEval.payout - stake;
      recordCasinoRound(net);
      setHistory((prev) => [{ sum: nextRoll.sum, won: nextEval.won, net }, ...prev].slice(0, 10));

      if (nextEval.won) {
        playSfx('jackpot', a11y.soundEnabled);
        emitGameEvent('win');
        announce(lang === 'fr' ? `Total ${nextRoll.sum} ! Gain +${nextEval.payout} Lunas` : `Sum ${nextRoll.sum}! Won +${nextEval.payout} Lunas`);
      } else {
        playSfx('flip', a11y.soundEnabled);
        emitGameEvent('lose');
        announce(lang === 'fr' ? `Total ${nextRoll.sum}.` : `Rolled ${nextRoll.sum}.`);
      }
    };

    if (instant || a11y.reducedMotion || !a11y.magicEffects) {
      finalize();
    } else {
      window.setTimeout(finalize, 900);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '940px', margin: '0 auto' }}>
      <header className="velvet-banner">
        <p className="badge" style={{ marginBottom: '0.45rem', borderColor: 'var(--brass-trim)' }}>
          <Dices size={14} aria-hidden="true" /> {lang === 'fr' ? 'Dés Quantiques 3D' : '3D Quantum Dice'}
        </p>
        <h1 className="ink-reveal" style={{ marginBottom: '0.25rem' }}>
          {lang === 'fr' ? 'Dés 3D de l’Observatoire' : 'Observatory 3D Dice'}
        </h1>
        <p style={{ margin: 0, color: '#f3e7d0', fontSize: '0.92rem' }}>
          {lang === 'fr'
            ? 'Pariez Plus, Moins ou Somme Exacte (2–12). Jetons virtuels uniquement.'
            : 'Bet Over, Under, or Exact Sum (2–12). Virtual Lunas only.'}
        </p>
      </header>

      <BreakNudgeBanner />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section className="felt-table" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.9rem' }}>
          {use3D ? (
            <Suspense fallback={<div style={{ height: '240px', display: 'grid', placeItems: 'center' }}>🎲 3D…</div>}>
              <Dice3D d1={roll.d1} d2={roll.d2} rolling={rolling} />
            </Suspense>
          ) : (
            <div style={{ display: 'flex', gap: '1rem', padding: '1.5rem 0' }}>
              {[roll.d1, roll.d2].map((val, idx) => (
                <div
                  key={idx}
                  style={{
                    width: '82px',
                    height: '82px',
                    borderRadius: '14px',
                    background: '#151c32',
                    border: '2px solid var(--nx-gold)',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '2.2rem',
                    fontWeight: 900,
                    color: '#fde047',
                  }}
                >
                  {val}
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="btn btn-gold" disabled={rolling} onClick={() => void handleRoll(false)} style={{ minHeight: '44px' }}>
              <WaxSealIcon size={18} />
              {rolling ? '…' : lang === 'fr' ? `LANCER (${stake} L)` : `ROLL (${stake} L)`}
            </button>
            <button type="button" className="btn" disabled={rolling} onClick={() => void handleRoll(true)} style={{ minHeight: '44px' }}>
              <Zap size={16} aria-hidden="true" />
              {lang === 'fr' ? 'Instant' : 'Instant'}
            </button>
          </div>
        </section>

        <section className="felt-table" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {([
              { m: 'over', fr: 'Plus (>)', en: 'Over (>)' },
              { m: 'under', fr: 'Moins (<)', en: 'Under (<)' },
              { m: 'exact', fr: 'Exact (=)', en: 'Exact (=)' },
            ] as const).map((item) => (
              <button
                key={item.m}
                type="button"
                className={`btn ${mode === item.m ? 'btn-primary' : ''}`}
                aria-pressed={mode === item.m}
                onClick={() => {
                  setMode(item.m);
                  if (item.m === 'over' && target >= 12) setTarget(10);
                  if (item.m === 'under' && target <= 2) setTarget(4);
                }}
                style={{ minHeight: '44px' }}
              >
                {item[lang]}
              </button>
            ))}
          </div>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <span>
              {lang === 'fr' ? 'Cible' : 'Target'}: <strong>{target}</strong> ·{' '}
              {(probability * 100).toFixed(1)}% · <strong>×{multiplier}</strong>
            </span>
            <input
              type="range"
              min={mode === 'under' ? 3 : 2}
              max={mode === 'over' ? 11 : 12}
              value={target}
              onChange={(e) => setTarget(Number(e.target.value))}
            />
          </label>

          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {([5, 10, 50, 100] as const).map((v) => (
              <button key={v} type="button" className={`btn ${stake === v ? 'btn-primary' : ''}`} onClick={() => setStake(v)} style={{ minHeight: '44px' }}>
                <LunaChipSvg value={v} size={18} /> {v}
              </button>
            ))}
          </div>

          {outcome && (
            <div className="parchment-card" aria-live="polite" style={{ textAlign: 'center' }}>
              <strong>
                {roll.d1} + {roll.d2} = {outcome.sum} ·{' '}
                {outcome.won
                  ? lang === 'fr'
                    ? `Gagné +${outcome.payout} Lunas ✨`
                    : `Won +${outcome.payout} Lunas ✨`
                  : lang === 'fr'
                    ? 'Perdu cette manche.'
                    : 'Missed this roll.'}
              </strong>
            </div>
          )}

          {history.length > 0 && (
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              {history.map((h, i) => (
                <span key={i} className="badge">
                  Σ={h.sum} ({h.net >= 0 ? `+${h.net}` : h.net})
                </span>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
