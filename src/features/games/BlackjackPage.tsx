import { useState } from 'react';
import { RotateCcw, Spade } from 'lucide-react';
import { useMuseumStore } from '@/store/useMuseumStore';
import {
  canSplitHand,
  createShuffledShoe,
  evaluateBjHand,
  resolveBjHand,
  shouldDealerDraw,
  type BjOutcome,
  type PlayingCard,
} from '@/lib/blackjackFull';
import { getAuthToken, serverPlayEndpoint, syncServerBalance, type AuthUserProfile } from '@/lib/casinoApi';
import { PlayingCardView } from '@/components/PlayingCardView';
import { LunaChipSvg } from '@/components/ArcanumIcons';
import { playSfx } from '@/lib/sfx';

export function BlackjackPage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const lunas = useMuseumStore((s) => s.lunas);
  const spendLunas = useMuseumStore((s) => s.spendLunas);
  const earnLunas = useMuseumStore((s) => s.earnLunas);
  const ensureSafetyFloor = useMuseumStore((s) => s.ensureSafetyFloor);
  const recordCasinoRound = useMuseumStore((s) => s.recordCasinoRound);
  const emitGameEvent = useMuseumStore((s) => s.emitGameEvent);
  const announce = useMuseumStore((s) => s.announce);
  const lang = a11y.language;

  const [stake, setStake] = useState(10);
  const [shoe, setShoe] = useState<PlayingCard[]>(() => createShuffledShoe(4));
  const [hands, setHands] = useState<PlayingCard[][]>([]);
  const [stakes, setStakes] = useState<number[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [dealerHand, setDealerHand] = useState<PlayingCard[]>([]);
  const [phase, setPhase] = useState<'idle' | 'playing' | 'done'>('idle');
  const [outcomes, setOutcomes] = useState<Array<{ outcome: BjOutcome; payout: number }>>([]);
  const [history, setHistory] = useState<string[]>([]);

  const settleLocal = (
    curHands: PlayingCard[][],
    curStakes: number[],
    curDealer: PlayingCard[],
    curShoe: PlayingCard[]
  ) => {
    const nextDealer = [...curDealer];
    const nextShoe = [...curShoe];
    while (shouldDealerDraw(nextDealer)) {
      if (nextShoe.length === 0) nextShoe.push(...createShuffledShoe(4));
      nextDealer.push(nextShoe.pop()!);
    }
    const res = curHands.map((h, i) =>
      resolveBjHand(h, nextDealer, curStakes[i], curHands.length > 1)
    );
    const totalPayout = res.reduce((a, r) => a + r.payout, 0);
    const totalStake = curStakes.reduce((a, b) => a + b, 0);
    if (totalPayout > 0) earnLunas(totalPayout, 'Blackjack');

    const won = totalPayout > totalStake;
    recordCasinoRound(totalPayout - totalStake);
    emitGameEvent(res.some((r) => r.outcome === 'blackjack') ? 'jackpot' : won ? 'win' : 'lose');
    playSfx(won ? 'jackpot' : 'flip', a11y.soundEnabled);

    setDealerHand(nextDealer);
    setShoe(nextShoe);
    setOutcomes(res);
    setPhase('done');
    const summary = res.map((r) => r.outcome.toUpperCase()).join(' / ');
    setHistory((h) => [`${summary} (+${totalPayout} L)`, ...h].slice(0, 8));
    announce(`Blackjack: ${summary}, +${totalPayout} Lunas`);
  };

  const handleDeal = async () => {
    if (lunas < 5) ensureSafetyFloor();
    if (lunas < stake) return;
    playSfx('shuffle', a11y.soundEnabled);

    if (getAuthToken()) {
      const serverRes = await serverPlayEndpoint<{
        hands: PlayingCard[][];
        stakes: number[];
        activeHandIndex: number;
        dealerHand: PlayingCard[];
        finished: boolean;
        outcomes?: Array<{ outcome: BjOutcome; payout: number }>;
        user: AuthUserProfile;
      }>('/api/casino/play/blackjack', { action: 'deal', stake });

      if (serverRes) {
        syncServerBalance(serverRes.user);
        setHands(serverRes.hands);
        setStakes(serverRes.stakes);
        setActiveIdx(serverRes.activeHandIndex);
        setDealerHand(serverRes.dealerHand);
        setPhase(serverRes.finished ? 'done' : 'playing');
        setOutcomes(serverRes.outcomes || []);
        return;
      }
    }

    if (!spendLunas(stake, 'Blackjack')) return;
    const nextShoe = shoe.length < 20 ? createShuffledShoe(4) : [...shoe];
    const pHand = [nextShoe.pop()!, nextShoe.pop()!];
    const dHand = [nextShoe.pop()!, nextShoe.pop()!];
    setShoe(nextShoe);
    setHands([pHand]);
    setStakes([stake]);
    setActiveIdx(0);
    setDealerHand(dHand);
    setOutcomes([]);

    if (evaluateBjHand(pHand).isBlackjack || evaluateBjHand(dHand).isBlackjack) {
      settleLocal([pHand], [stake], dHand, nextShoe);
    } else {
      setPhase('playing');
    }
  };

  const handleAction = async (action: 'hit' | 'stand' | 'double' | 'split') => {
    if (phase !== 'playing') return;
    playSfx('flip', a11y.soundEnabled);

    if (getAuthToken()) {
      const serverRes = await serverPlayEndpoint<{
        hands: PlayingCard[][];
        stakes: number[];
        activeHandIndex: number;
        dealerHand: PlayingCard[];
        finished: boolean;
        outcomes?: Array<{ outcome: BjOutcome; payout: number }>;
        user: AuthUserProfile;
      }>('/api/casino/play/blackjack', { action });

      if (serverRes) {
        syncServerBalance(serverRes.user);
        setHands(serverRes.hands);
        setStakes(serverRes.stakes);
        setActiveIdx(serverRes.activeHandIndex);
        setDealerHand(serverRes.dealerHand);
        if (serverRes.finished) {
          setPhase('done');
          setOutcomes(serverRes.outcomes || []);
        }
        return;
      }
    }

    const nextShoe = [...shoe];
    const nextHands = hands.map((h) => [...h]);
    const nextStakes = [...stakes];
    const cur = nextHands[activeIdx];

    if (action === 'hit') {
      cur.push(nextShoe.pop()!);
      if (evaluateBjHand(cur).bust) {
        if (activeIdx < nextHands.length - 1) {
          setActiveIdx(activeIdx + 1);
          setHands(nextHands);
          setShoe(nextShoe);
        } else {
          setHands(nextHands);
          settleLocal(nextHands, nextStakes, dealerHand, nextShoe);
        }
        return;
      }
      setHands(nextHands);
      setShoe(nextShoe);
    } else if (action === 'stand') {
      if (activeIdx < nextHands.length - 1) {
        setActiveIdx(activeIdx + 1);
      } else {
        settleLocal(nextHands, nextStakes, dealerHand, nextShoe);
      }
    } else if (action === 'double') {
      const extra = nextStakes[activeIdx];
      if (cur.length !== 2 || !spendLunas(extra, 'Blackjack Double')) return;
      nextStakes[activeIdx] += extra;
      cur.push(nextShoe.pop()!);
      setStakes(nextStakes);
      setHands(nextHands);
      if (activeIdx < nextHands.length - 1) {
        setActiveIdx(activeIdx + 1);
        setShoe(nextShoe);
      } else {
        settleLocal(nextHands, nextStakes, dealerHand, nextShoe);
      }
    } else if (action === 'split') {
      const extra = nextStakes[activeIdx];
      if (nextHands.length !== 1 || !canSplitHand(cur) || !spendLunas(extra, 'Blackjack Split')) return;
      const splitCard = cur.pop()!;
      const h2 = [splitCard, nextShoe.pop()!];
      cur.push(nextShoe.pop()!);
      setHands([cur, h2]);
      setStakes([extra, extra]);
      setShoe(nextShoe);
    }
  };

  const currentHand = hands[activeIdx] || [];
  const dealerEval = dealerHand.length > 0 ? evaluateBjHand(phase === 'done' ? dealerHand : [dealerHand[0]]) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '900px', margin: '0 auto' }}>
      <header className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Spade size={24} aria-hidden="true" /> Blackjack 2046
          </h1>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {lang === 'fr' ? 'Objectif 21 · Hit, Stand, Double Down & Split' : 'Aim for 21 · Hit, Stand, Double Down & Split'}
          </p>
        </div>
        <span className="lunas-pill font-tech" data-magic="coin">{lunas} L</span>
      </header>

      <section className="felt-table" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Dealer Zone */}
        {dealerHand.length > 0 && (
          <div>
            <h2 style={{ fontSize: '1rem', color: '#fde047', marginBottom: '0.5rem' }}>
              {lang === 'fr' ? 'Croupier' : 'Dealer'} ({dealerEval?.total ?? 0})
            </h2>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              {dealerHand.map((c, idx) => (
                <PlayingCardView key={idx} card={c} hidden={phase === 'playing' && idx === 1} index={idx} />
              ))}
            </div>
          </div>
        )}

        {/* Player Hands */}
        {hands.map((hand, idx) => {
          const ev = evaluateBjHand(hand);
          return (
            <div
              key={idx}
              style={{
                padding: '0.85rem',
                borderRadius: '0.85rem',
                border: idx === activeIdx && phase === 'playing' ? '2px solid #00d9ff' : '1px solid rgba(255,255,255,0.18)',
                background: 'rgba(9,13,28,0.45)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <strong>
                  {lang === 'fr' ? `Votre Main ${hands.length > 1 ? idx + 1 : ''}` : `Your Hand ${hands.length > 1 ? idx + 1 : ''}`} — {ev.total}
                  {ev.isBlackjack ? ' (BLACKJACK!)' : ev.bust ? ' (BUST)' : ''}
                </strong>
                <span className="badge badge-gold">{stakes[idx]} L</span>
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                {hand.map((c, cIdx) => (
                  <PlayingCardView key={cIdx} card={c} index={cIdx} />
                ))}
              </div>
              {outcomes[idx] && (
                <p role="status" className="badge badge-cyan" style={{ marginTop: '0.6rem' }}>
                  {outcomes[idx].outcome.toUpperCase()} · +{outcomes[idx].payout} L
                </p>
              )}
            </div>
          );
        })}

        {/* Betting & Action Controls */}
        {phase !== 'playing' ? (
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {([5, 10, 50] as const).map((v) => (
              <button key={v} type="button" className={`btn ${stake === v ? 'btn-gold' : ''}`} data-magic="coin" disabled={lunas < v} onClick={() => setStake(v)}>
                <LunaChipSvg value={v} size={22} /> {v} L
              </button>
            ))}
            <button type="button" className="btn btn-magical" data-magic="button" onClick={() => void handleDeal()}>
              <RotateCcw size={16} aria-hidden="true" />
              {phase === 'idle' ? (lang === 'fr' ? 'Distribuer' : 'Deal') : lang === 'fr' ? 'Nouvelle Donne' : 'New Round'}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-gold" data-magic="button" onClick={() => void handleAction('hit')}>
              Hit
            </button>
            <button type="button" className="btn btn-cyber" data-magic="button" onClick={() => void handleAction('stand')}>
              Stand
            </button>
            <button
              type="button"
              className="btn btn-magical"
              disabled={currentHand.length !== 2 || lunas < stakes[activeIdx]}
              onClick={() => void handleAction('double')}
            >
              Double Down
            </button>
            <button
              type="button"
              className="btn"
              disabled={hands.length !== 1 || !canSplitHand(currentHand) || lunas < stakes[activeIdx]}
              onClick={() => void handleAction('split')}
            >
              Split
            </button>
          </div>
        )}
      </section>

      {history.length > 0 && (
        <section className="glass-card">
          <h2 style={{ fontSize: '1.05rem', marginBottom: '0.5rem' }}>
            {lang === 'fr' ? 'Historique' : 'Game History'}
          </h2>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {history.map((h, i) => (
              <span key={i} className="badge">{h}</span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
