import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Pause, Play, Sparkles, Zap } from 'lucide-react';
import { useMuseumStore } from '@/store/useMuseumStore';
import {
  SLOT_PAYLINES,
  SLOT_SYMBOLS,
  spinSlots,
  type SlotSpinResult,
  type SlotSymbolId,
} from '@/lib/slotsEngine';
import { serverPlayEndpoint, syncServerBalance, type AuthUserProfile } from '@/lib/casinoApi';
import { LunaChipSvg, WaxSealIcon } from '@/components/ArcanumIcons';
import { BreakNudgeBanner } from '@/pages/SalonFortunesPage';
import { playSfx } from '@/lib/sfx';

const INITIAL_GRID: SlotSymbolId[][] = [
  ['STAR', 'WILD', 'LUNA'],
  ['OWL', 'REACTOR', 'CRYSTAL'],
  ['SCATTER', 'STAR', 'OWL'],
  ['CRYSTAL', 'WILD', 'LUNA'],
  ['LUNA', 'REACTOR', 'SCATTER'],
];

export function SlotMachinePage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const lunas = useMuseumStore((s) => s.lunas);
  const spendLunas = useMuseumStore((s) => s.spendLunas);
  const earnLunas = useMuseumStore((s) => s.earnLunas);
  const ensureSafetyFloor = useMuseumStore((s) => s.ensureSafetyFloor);
  const recordCasinoRound = useMuseumStore((s) => s.recordCasinoRound);
  const emitGameEvent = useMuseumStore((s) => s.emitGameEvent);
  const announce = useMuseumStore((s) => s.announce);
  const lang = a11y.language;
  const allowMotion = a11y.magicEffects && !a11y.reducedMotion;

  const [stake, setStake] = useState<number>(10);
  const [grid, setGrid] = useState<SlotSymbolId[][]>(INITIAL_GRID);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<SlotSpinResult | null>(null);
  const [autoSpinsLeft, setAutoSpinsLeft] = useState(0);
  const [history, setHistory] = useState<Array<{ payout: number; stake: number; isJackpot: boolean }>>([]);
  const autoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
    };
  }, []);

  const runSpin = async (instant: boolean) => {
    if (spinning) return;
    if (lunas < stake) {
      ensureSafetyFloor();
      setAutoSpinsLeft(0);
      return;
    }

    setSpinning(true);
    emitGameEvent('spin');
    playSfx('lever', a11y.soundEnabled);

    const serverRes = await serverPlayEndpoint<{
      result: SlotSpinResult;
      user: AuthUserProfile;
    }>('/api/casino/play/slots', { stake });

    let spinOutcome: SlotSpinResult;
    if (serverRes) {
      spinOutcome = serverRes.result;
    } else {
      if (!spendLunas(stake, 'Machine à Sous 5×3')) {
        setSpinning(false);
        return;
      }
      spinOutcome = spinSlots(stake);
    }

    const finalize = () => {
      setGrid(spinOutcome.grid);
      setResult(spinOutcome);
      setSpinning(false);

      if (serverRes) {
        syncServerBalance(serverRes.user);
      } else if (spinOutcome.payout > 0) {
        earnLunas(spinOutcome.payout, spinOutcome.isJackpot ? 'JACKPOT 5×3' : 'Gain Slots 5×3');
      }

      const net = spinOutcome.payout - stake;
      recordCasinoRound(net);
      setHistory((prev) => [{ payout: spinOutcome.payout, stake, isJackpot: spinOutcome.isJackpot }, ...prev].slice(0, 10));

      if (spinOutcome.isJackpot) {
        playSfx('jackpot', a11y.soundEnabled);
        emitGameEvent('jackpot');
        announce(lang === 'fr' ? `JACKPOT ! +${spinOutcome.payout} Lunas !` : `JACKPOT! +${spinOutcome.payout} Lunas!`);
      } else if (spinOutcome.payout > 0) {
        playSfx('jackpot', a11y.soundEnabled);
        emitGameEvent('win');
        announce(lang === 'fr' ? `Gagné +${spinOutcome.payout} Lunas !` : `Won +${spinOutcome.payout} Lunas!`);
      } else {
        playSfx('flip', a11y.soundEnabled);
        emitGameEvent('lose');
        announce(lang === 'fr' ? 'Aucune ligne gagnante.' : 'No winning line.');
      }
    };

    if (instant || !allowMotion) {
      finalize();
    } else {
      window.setTimeout(finalize, 650);
    }
  };

  useEffect(() => {
    if (autoSpinsLeft > 0 && !spinning) {
      autoTimerRef.current = window.setTimeout(() => {
        setAutoSpinsLeft((n) => Math.max(0, n - 1));
        void runSpin(false);
      }, 950);
    }
    return () => {
      if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
    };
  });

  const isCellWinning = (reelIdx: number, rowIdx: number): boolean => {
    if (!result) return false;
    if (result.scatterCount >= 3 && grid[reelIdx][rowIdx] === 'SCATTER') return true;
    return result.winningLines.some((lineIdx) => SLOT_PAYLINES[lineIdx][reelIdx] === rowIdx);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '960px', margin: '0 auto' }}>
      <header className="velvet-banner">
        <p className="badge" style={{ marginBottom: '0.45rem', borderColor: 'var(--brass-trim)' }}>
          <Sparkles size={14} aria-hidden="true" />{' '}
          {lang === 'fr' ? 'Machines à Sous 5×3 · 5 Lignes & Wilds' : '5×3 Slot Machine · 5 Paylines & Wilds'}
        </p>
        <h1 className="ink-reveal" style={{ marginBottom: '0.25rem' }}>
          {lang === 'fr' ? 'La Machine à Sorts 2046' : 'Arcane Slot Machine 2046'}
        </h1>
        <p style={{ margin: 0, color: '#f3e7d0', fontSize: '0.92rem' }}>
          {lang === 'fr'
            ? '🌟 Wild remplace tout sauf 🔮 Scatter (3+ Scatters paient partout). Jetons virtuels sans valeur réelle.'
            : '🌟 Wild substitutes all except 🔮 Scatter (3+ Scatters pay anywhere). Virtual chips only.'}
        </p>
      </header>

      <BreakNudgeBanner />

      <section className="felt-table" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
        {/* 5x3 Reel Matrix */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
            gap: '0.55rem',
            width: '100%',
            padding: '0.75rem',
            background: 'rgba(9, 13, 28, 0.72)',
            borderRadius: '14px',
            border: result?.isJackpot ? '2px solid #fde047' : '1px solid var(--brass-trim)',
          }}
          role="region"
          aria-label={lang === 'fr' ? 'Grille 5 rouleaux par 3 rangées' : '5 by 3 slot grid'}
        >
          {grid.map((col, reelIdx) => (
            <div key={reelIdx} style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {col.map((symId, rowIdx) => {
                const sym = SLOT_SYMBOLS[symId];
                const winning = isCellWinning(reelIdx, rowIdx);
                return (
                  <motion.div
                    key={`${reelIdx}-${rowIdx}`}
                    animate={
                      spinning && allowMotion
                        ? { y: [0, -10, 6, 0], opacity: [1, 0.55, 1] }
                        : winning && allowMotion
                          ? { scale: [1, 1.08, 1] }
                          : { y: 0, scale: 1, opacity: 1 }
                    }
                    transition={{ duration: 0.35, delay: reelIdx * 0.05 }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0.65rem 0.25rem',
                      borderRadius: '10px',
                      background: winning ? 'rgba(214, 168, 79, 0.28)' : 'rgba(21, 28, 50, 0.85)',
                      border: winning ? '2px solid #fde047' : '1px solid rgba(146, 155, 181, 0.28)',
                      minHeight: '78px',
                    }}
                  >
                    <span style={{ fontSize: '1.9rem', lineHeight: 1 }} aria-hidden="true">
                      {sym.emoji}
                    </span>
                    <span style={{ fontSize: '0.72rem', color: winning ? '#fde047' : '#e2e8f0', fontWeight: 700, marginTop: '0.25rem', textAlign: 'center' }}>
                      {sym.label[lang]}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Stake + Controls */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
          {([5, 10, 50, 100] as const).map((val) => (
            <button
              key={val}
              type="button"
              className={`btn ${stake === val ? 'btn-primary' : ''}`}
              aria-pressed={stake === val}
              disabled={spinning}
              onClick={() => setStake(val)}
              style={{ minHeight: '44px' }}
            >
              <LunaChipSvg value={val} size={18} /> {val}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-gold"
            data-magic="coin"
            disabled={spinning}
            onClick={() => void runSpin(false)}
            style={{ fontSize: '1.05rem', paddingInline: '1.5rem', minHeight: '48px' }}
          >
            <WaxSealIcon size={18} />
            {spinning ? '…' : lang === 'fr' ? `LANCER (${stake})` : `SPIN (${stake})`}
          </button>

          <button
            type="button"
            className="btn"
            disabled={spinning}
            onClick={() => void runSpin(true)}
            style={{ minHeight: '48px' }}
          >
            <Zap size={16} aria-hidden="true" />
            {lang === 'fr' ? 'Instant' : 'Instant'}
          </button>

          {autoSpinsLeft > 0 ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setAutoSpinsLeft(0)}
              style={{ minHeight: '48px' }}
            >
              <Pause size={16} aria-hidden="true" />
              {lang === 'fr' ? `Stop Auto (${autoSpinsLeft})` : `Stop Auto (${autoSpinsLeft})`}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn"
                disabled={spinning}
                onClick={() => {
                  setAutoSpinsLeft(4);
                  void runSpin(false);
                }}
                style={{ minHeight: '48px' }}
              >
                <Play size={15} aria-hidden="true" /> Auto ×5
              </button>
              <button
                type="button"
                className="btn"
                disabled={spinning}
                onClick={() => {
                  setAutoSpinsLeft(9);
                  void runSpin(false);
                }}
                style={{ minHeight: '48px' }}
              >
                <Play size={15} aria-hidden="true" /> Auto ×10
              </button>
            </>
          )}
        </div>

        <div className="parchment-card" aria-live="polite" style={{ width: '100%', textAlign: 'center' }}>
          {result ? (
            <strong>
              {result.isJackpot
                ? lang === 'fr'
                  ? `🏆 JACKPOT ! ×${result.multiplier} → +${result.payout} Lunas !`
                  : `🏆 JACKPOT! ×${result.multiplier} → +${result.payout} Lunas!`
                : result.payout > 0
                  ? lang === 'fr'
                    ? `✨ ${result.winningLines.length} ligne(s) gagnante(s) · +${result.payout} Lunas !`
                    : `✨ ${result.winningLines.length} winning line(s) · +${result.payout} Lunas!`
                  : lang === 'fr'
                    ? 'Pas de combinaison cette fois.'
                    : 'No winning payline this spin.'}
            </strong>
          ) : (
            <span>
              {lang === 'fr'
                ? 'Solde actuel : '
                : 'Current balance: '}
              <strong>{lunas} Lunas</strong>
            </span>
          )}
        </div>

        {history.length > 0 && (
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {history.map((h, i) => {
              const net = h.payout - h.stake;
              return (
                <span key={i} className="badge" style={{ borderColor: h.isJackpot ? '#fde047' : undefined }}>
                  {h.isJackpot ? '🏆 ' : ''}
                  {net >= 0 ? `+${net}` : net} L
                </span>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
