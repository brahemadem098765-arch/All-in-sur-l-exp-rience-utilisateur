import { useState } from 'react';
import { Award } from 'lucide-react';
import { useMuseumStore } from '@/store/useMuseumStore';
import {
  playBaccaratRound,
  type BaccaratBetSide,
  type BaccaratRoundResult,
} from '@/lib/baccaratEngine';
import { serverPlayEndpoint, syncServerBalance, type AuthUserProfile } from '@/lib/casinoApi';
import { PlayingCardView } from '@/components/PlayingCardView';
import { LunaChipSvg, WaxSealIcon } from '@/components/ArcanumIcons';
import { BreakNudgeBanner } from '@/pages/SalonFortunesPage';
import { playSfx } from '@/lib/sfx';

export function BaccaratPage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const lunas = useMuseumStore((s) => s.lunas);
  const spendLunas = useMuseumStore((s) => s.spendLunas);
  const earnLunas = useMuseumStore((s) => s.earnLunas);
  const ensureSafetyFloor = useMuseumStore((s) => s.ensureSafetyFloor);
  const recordCasinoRound = useMuseumStore((s) => s.recordCasinoRound);
  const emitGameEvent = useMuseumStore((s) => s.emitGameEvent);
  const announce = useMuseumStore((s) => s.announce);
  const lang = a11y.language;

  const [side, setSide] = useState<BaccaratBetSide>('player');
  const [stake, setStake] = useState<number>(10);
  const [round, setRound] = useState<BaccaratRoundResult | null>(null);
  const [history, setHistory] = useState<Array<{ winner: BaccaratBetSide; net: number }>>([]);

  const handleDeal = async () => {
    if (lunas < stake) {
      ensureSafetyFloor();
      return;
    }

    const serverRes = await serverPlayEndpoint<{
      result: BaccaratRoundResult;
      user: AuthUserProfile;
    }>('/api/casino/play/baccarat', { side, stake });

    let result: BaccaratRoundResult;
    if (serverRes) {
      result = serverRes.result;
      syncServerBalance(serverRes.user);
    } else {
      if (!spendLunas(stake, `Baccarat (${side})`)) return;
      result = playBaccaratRound(side, stake);
      if (result.payout > 0) {
        earnLunas(result.payout, `Baccarat (${result.winner})`);
      }
    }

    const net = result.payout - stake;
    recordCasinoRound(net);
    setRound(result);
    setHistory((prev) => [{ winner: result.winner, net }, ...prev].slice(0, 10));

    if (net > 0) {
      playSfx('jackpot', a11y.soundEnabled);
      emitGameEvent('win');
      announce(lang === 'fr' ? `Baccarat : +${result.payout} Lunas !` : `Baccarat: +${result.payout} Lunas!`);
    } else {
      playSfx('flip', a11y.soundEnabled);
      emitGameEvent('lose');
      announce(
        lang === 'fr'
          ? `Score Joueur ${result.playerScore} contre Banquier ${result.bankerScore}.`
          : `Player ${result.playerScore} vs Banker ${result.bankerScore}.`
      );
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '960px', margin: '0 auto' }}>
      <header className="velvet-banner">
        <p className="badge" style={{ marginBottom: '0.45rem', borderColor: 'var(--brass-trim)' }}>
          <Award size={14} aria-hidden="true" /> Punto Banco 2046
        </p>
        <h1 className="ink-reveal" style={{ marginBottom: '0.25rem' }}>
          Baccarat Arcane
        </h1>
        <p style={{ margin: 0, color: '#f3e7d0', fontSize: '0.92rem' }}>
          {lang === 'fr'
            ? 'Pariez sur Joueur (×2), Banquier (×1,95) ou Égalité (×9). Jetons virtuels uniquement.'
            : 'Bet Player (×2), Banker (×1.95), or Tie (×9). Virtual Lunas only.'}
        </p>
      </header>

      <BreakNudgeBanner />

      <section className="felt-table" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {([
              { id: 'player', fr: 'Joueur ×2', en: 'Player ×2' },
              { id: 'banker', fr: 'Banquier ×1.95', en: 'Banker ×1.95' },
              { id: 'tie', fr: 'Égalité ×9', en: 'Tie ×9' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`btn ${side === opt.id ? 'btn-primary' : ''}`}
                aria-pressed={side === opt.id}
                onClick={() => setSide(opt.id)}
                style={{ minHeight: '44px' }}
              >
                {opt[lang]}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {([5, 10, 50, 100] as const).map((v) => (
              <button key={v} type="button" className={`btn ${stake === v ? 'btn-primary' : ''}`} onClick={() => setStake(v)} style={{ minHeight: '44px' }}>
                <LunaChipSvg value={v} size={18} /> {v}
              </button>
            ))}
          </div>

          <button type="button" className="btn btn-gold" onClick={() => void handleDeal()} style={{ minHeight: '44px' }}>
            <WaxSealIcon size={18} />
            {lang === 'fr' ? `DISTRIBUER (${stake} L)` : `DEAL (${stake} L)`}
          </button>
        </div>

        {round && (
          <div className="grid-2">
            <div className="parchment-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <strong>
                {lang === 'fr' ? 'Joueur' : 'Player'} — {round.playerScore}
              </strong>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                {round.playerHand.map((c, i) => (
                  <PlayingCardView key={i} card={c} index={i} />
                ))}
              </div>
            </div>

            <div className="parchment-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <strong>
                {lang === 'fr' ? 'Banquier' : 'Banker'} — {round.bankerScore}
              </strong>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                {round.bankerHand.map((c, i) => (
                  <PlayingCardView key={i} card={c} index={i} />
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="parchment-card" aria-live="polite" style={{ textAlign: 'center' }}>
          {round ? (
            <strong>
              {lang === 'fr' ? 'Gagnant' : 'Winner'}: {round.winner.toUpperCase()} ·{' '}
              {round.payout > 0
                ? `+${round.payout} Lunas ✨`
                : lang === 'fr'
                  ? 'Perdu cette manche.'
                  : 'House wins this round.'}
            </strong>
          ) : (
            <span>
              {lang === 'fr' ? 'Solde :' : 'Balance:'} <strong>{lunas} Lunas</strong>
            </span>
          )}
        </div>

        {history.length > 0 && (
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {history.map((h, i) => (
              <span key={i} className="badge">
                {h.winner.toUpperCase()} ({h.net >= 0 ? `+${h.net}` : h.net})
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
