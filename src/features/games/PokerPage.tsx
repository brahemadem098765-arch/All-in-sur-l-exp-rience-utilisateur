import { useState } from 'react';
import { Layers, Trophy } from 'lucide-react';
import { useMuseumStore } from '@/store/useMuseumStore';
import { createShuffledShoe, type PlayingCard } from '@/lib/blackjackFull';
import {
  compareEvaluatedHands,
  decideAiPokerAction,
  evaluateBestSeven,
  type AiStrategy,
} from '@/lib/texasHoldem';
import { PlayingCardView } from '@/components/PlayingCardView';
import { BreakNudgeBanner } from '@/pages/SalonFortunesPage';
import { playSfx } from '@/lib/sfx';

type Street = 'idle' | 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';

interface PokerSeat {
  id: string;
  name: string;
  isHuman: boolean;
  strategy?: AiStrategy;
  hole: PlayingCard[];
  chips: number;
  bet: number;
  folded: boolean;
  lastAction?: string;
}

export function PokerPage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const lunas = useMuseumStore((s) => s.lunas);
  const spendLunas = useMuseumStore((s) => s.spendLunas);
  const earnLunas = useMuseumStore((s) => s.earnLunas);
  const ensureSafetyFloor = useMuseumStore((s) => s.ensureSafetyFloor);
  const recordCasinoRound = useMuseumStore((s) => s.recordCasinoRound);
  const emitGameEvent = useMuseumStore((s) => s.emitGameEvent);
  const announce = useMuseumStore((s) => s.announce);
  const lang = a11y.language;

  const [buyIn] = useState(10);
  const [deck, setDeck] = useState<PlayingCard[]>([]);
  const [street, setStreet] = useState<Street>('idle');
  const [community, setCommunity] = useState<PlayingCard[]>([]);
  const [seats, setSeats] = useState<PokerSeat[]>([]);
  const [pot, setPot] = useState(0);
  const [currentBet, setCurrentBet] = useState(0);
  const [banner, setBanner] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<{ summary: string; net: number }>>([]);

  const startHand = () => {
    if (lunas < buyIn) {
      ensureSafetyFloor();
      return;
    }
    if (!spendLunas(buyIn, 'Texas Hold’em Ante')) return;

    const shoe = createShuffledShoe(1);
    const deal = (): PlayingCard => shoe.pop()!;
    const initialSeats: PokerSeat[] = [
      { id: 'you', name: lang === 'fr' ? 'Vous' : 'You', isHuman: true, hole: [deal(), deal()], chips: lunas - buyIn, bet: buyIn, folded: false },
      { id: 'aria', name: 'Aria (Tight)', isHuman: false, strategy: 'tight', hole: [deal(), deal()], chips: 250, bet: buyIn, folded: false },
      { id: 'orion', name: 'Orion (Balanced)', isHuman: false, strategy: 'balanced', hole: [deal(), deal()], chips: 250, bet: buyIn, folded: false },
      { id: 'nyx', name: 'Nyx (Aggro)', isHuman: false, strategy: 'aggressive', hole: [deal(), deal()], chips: 250, bet: buyIn, folded: false },
    ];
    setDeck(shoe);
    setSeats(initialSeats);
    setCommunity([]);
    setPot(buyIn * 4);
    setCurrentBet(buyIn);
    setStreet('preflop');
    setBanner(null);
    playSfx('flip', a11y.soundEnabled);
    announce(lang === 'fr' ? 'Nouvelle main de Texas Hold’em distribuée.' : 'New Texas Hold’em hand dealt.');
  };

  const resolveShowdown = (finalSeats: PokerSeat[], board: PlayingCard[], totalPot: number) => {
    const contenders = finalSeats.filter((s) => !s.folded);
    if (contenders.length === 1) {
      const winner = contenders[0];
      let net = -buyIn;
      if (winner.isHuman) {
        earnLunas(totalPot, 'Poker Pot (Fold)');
        net = totalPot - buyIn;
        playSfx('jackpot', a11y.soundEnabled);
        emitGameEvent('win');
      } else {
        playSfx('flip', a11y.soundEnabled);
        emitGameEvent('lose');
      }
      const msg = `${winner.name} ${lang === 'fr' ? 'remporte' : 'wins'} ${totalPot} Lunas`;
      setBanner(msg);
      recordCasinoRound(net);
      setHistory((prev) => [{ summary: msg, net }, ...prev].slice(0, 8));
      setStreet('showdown');
      return;
    }

    const fullBoard = [...board];
    const shoe = [...deck];
    while (fullBoard.length < 5 && shoe.length > 0) {
      fullBoard.push(shoe.pop()!);
    }
    setCommunity(fullBoard);

    const scored = contenders.map((s) => ({
      seat: s,
      eval: evaluateBestSeven([...s.hole, ...fullBoard]),
    }));
    scored.sort((a, b) => compareEvaluatedHands(b.eval, a.eval));
    const top = scored[0];
    const winners = scored.filter((x) => compareEvaluatedHands(x.eval, top.eval) === 0);
    const humanWon = winners.some((w) => w.seat.isHuman);
    const share = Math.floor(totalPot / winners.length);

    if (humanWon) {
      earnLunas(share, `Poker (${top.eval.name[lang]})`);
      playSfx('jackpot', a11y.soundEnabled);
      emitGameEvent('win');
    } else {
      playSfx('flip', a11y.soundEnabled);
      emitGameEvent('lose');
    }

    const humanSeat = finalSeats.find((s) => s.isHuman)!;
    const net = humanWon ? share - humanSeat.bet : -humanSeat.bet;
    recordCasinoRound(net);

    const msg = `${winners.map((w) => w.seat.name).join(' & ')} — ${top.eval.name[lang]} (${totalPot} Lunas)`;
    setBanner(msg);
    setHistory((prev) => [{ summary: msg, net }, ...prev].slice(0, 8));
    setStreet('showdown');
    announce(msg);
  };

  const handlePlayerAction = (action: 'fold' | 'check' | 'call' | 'raise') => {
    if (street === 'idle' || street === 'showdown') return;
    const shoe = [...deck];
    let nextSeats = seats.map((s) => ({ ...s }));
    let nextPot = pot;
    let nextCurrentBet = currentBet;
    const human = nextSeats[0];

    if (action === 'fold') {
      human.folded = true;
      human.lastAction = lang === 'fr' ? 'Couché' : 'Fold';
      resolveShowdown(nextSeats, community, nextPot);
      return;
    }

    const toCallHuman = Math.max(0, nextCurrentBet - human.bet);
    if (action === 'call' && toCallHuman > 0) {
      if (lunas < toCallHuman) {
        ensureSafetyFloor();
        return;
      }
      spendLunas(toCallHuman, 'Poker Call');
      human.bet += toCallHuman;
      nextPot += toCallHuman;
      human.lastAction = `${lang === 'fr' ? 'Suit' : 'Call'} ${toCallHuman}`;
    } else if (action === 'raise') {
      const add = toCallHuman + 10;
      if (lunas < add) {
        ensureSafetyFloor();
        return;
      }
      spendLunas(add, 'Poker Raise');
      human.bet += add;
      nextPot += add;
      nextCurrentBet = human.bet;
      human.lastAction = `${lang === 'fr' ? 'Relance' : 'Raise'} +10`;
    } else {
      human.lastAction = 'Check';
    }

    // AI opponents act
    for (let i = 1; i < nextSeats.length; i++) {
      const ai = nextSeats[i];
      if (ai.folded) continue;
      const aiToCall = Math.max(0, nextCurrentBet - ai.bet);
      const decision = decideAiPokerAction({
        strategy: ai.strategy || 'balanced',
        holeCards: ai.hole,
        community,
        toCall: aiToCall,
        aiChips: ai.chips,
      });

      if (decision.action === 'fold') {
        ai.folded = true;
        ai.lastAction = lang === 'fr' ? 'Couché' : 'Fold';
      } else if (decision.action === 'raise') {
        const pay = Math.min(ai.chips, aiToCall + decision.raiseBy);
        ai.chips -= pay;
        ai.bet += pay;
        nextPot += pay;
        if (ai.bet > nextCurrentBet) nextCurrentBet = ai.bet;
        ai.lastAction = `${lang === 'fr' ? 'Relance' : 'Raise'} +${decision.raiseBy}`;
      } else if (decision.action === 'call' && aiToCall > 0) {
        const pay = Math.min(ai.chips, aiToCall);
        ai.chips -= pay;
        ai.bet += pay;
        nextPot += pay;
        ai.lastAction = `${lang === 'fr' ? 'Suit' : 'Call'} ${pay}`;
      } else {
        ai.lastAction = 'Check';
      }
    }

    playSfx('flip', a11y.soundEnabled);
    setSeats(nextSeats);
    setPot(nextPot);
    setCurrentBet(nextCurrentBet);

    const active = nextSeats.filter((s) => !s.folded);
    if (active.length <= 1) {
      resolveShowdown(nextSeats, community, nextPot);
      return;
    }

    // Advance street
    if (street === 'preflop') {
      const flop = [shoe.pop()!, shoe.pop()!, shoe.pop()!];
      setDeck(shoe);
      setCommunity(flop);
      setStreet('flop');
    } else if (street === 'flop') {
      const turn = [...community, shoe.pop()!];
      setDeck(shoe);
      setCommunity(turn);
      setStreet('turn');
    } else if (street === 'turn') {
      const river = [...community, shoe.pop()!];
      setDeck(shoe);
      setCommunity(river);
      setStreet('river');
    } else {
      resolveShowdown(nextSeats, community, nextPot);
    }
  };

  const human = seats[0];
  const humanToCall = human ? Math.max(0, currentBet - human.bet) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '1040px', margin: '0 auto' }}>
      <header className="velvet-banner">
        <p className="badge" style={{ marginBottom: '0.45rem', borderColor: 'var(--brass-trim)' }}>
          <Layers size={14} aria-hidden="true" /> Texas Hold’em Poker
        </p>
        <h1 className="ink-reveal" style={{ marginBottom: '0.25rem' }}>
          {lang === 'fr' ? 'Table de Poker Texas Hold’em' : 'Texas Hold’em Poker Table'}
        </h1>
        <p style={{ margin: 0, color: '#f3e7d0', fontSize: '0.92rem' }}>
          {lang === 'fr'
            ? 'Affrontez 3 stratégies IA (Tight, Équilibrée, Agressive). Jetons virtuels uniquement.'
            : 'Face 3 AI strategies (Tight, Balanced, Aggressive). Virtual Lunas only.'}
        </p>
      </header>

      <BreakNudgeBanner />

      <section className="felt-table" style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <span className="badge" style={{ fontSize: '0.95rem', borderColor: 'var(--nx-gold)' }}>
            Pot : <strong>{pot} Lunas</strong> · {street.toUpperCase()}
          </span>
          {(street === 'idle' || street === 'showdown') && (
            <button type="button" className="btn btn-gold" onClick={startHand} style={{ minHeight: '44px' }}>
              {lang === 'fr' ? `Nouvelle Main (Ante ${buyIn} Lunas)` : `Deal Hand (Ante ${buyIn} Lunas)`}
            </button>
          )}
        </div>

        {/* AI Seats */}
        {seats.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.75rem' }}>
            {seats.slice(1).map((ai) => (
              <div
                key={ai.id}
                className="parchment-card"
                style={{ opacity: ai.folded ? 0.55 : 1, padding: '0.75rem' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.45rem' }}>
                  <strong>{ai.name}</strong>
                  <span className="badge">{ai.lastAction || `${ai.bet} L`}</span>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  {ai.hole.map((c, idx) => (
                    <PlayingCardView key={idx} card={c} hidden={street !== 'showdown' || ai.folded} index={idx} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Community Board */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem', padding: '0.75rem', background: 'rgba(9,13,28,0.55)', borderRadius: '12px' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {lang === 'fr' ? 'Cartes communes (Board)' : 'Community Cards'}
          </span>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center', minHeight: '98px', alignItems: 'center' }}>
            {community.length === 0 ? (
              <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                {lang === 'fr' ? 'En attente du Flop…' : 'Waiting for Flop…'}
              </span>
            ) : (
              community.map((c, i) => <PlayingCardView key={`${c.rank}-${c.suit}-${i}`} card={c} index={i} />)
            )}
          </div>
        </div>

        {/* Human Hand & Controls */}
        {human && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              {human.hole.map((c, i) => (
                <PlayingCardView key={i} card={c} index={i} />
              ))}
              {community.length >= 3 && (
                <span className="badge" style={{ marginLeft: '0.4rem' }}>
                  {evaluateBestSeven([...human.hole, ...community]).name[lang]}
                </span>
              )}
            </div>

            {street !== 'showdown' && street !== 'idle' && (
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {humanToCall === 0 ? (
                  <button type="button" className="btn btn-primary" onClick={() => handlePlayerAction('check')} style={{ minHeight: '44px' }}>
                    Check
                  </button>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={() => handlePlayerAction('call')} style={{ minHeight: '44px' }}>
                    {lang === 'fr' ? `Suivre (${humanToCall})` : `Call (${humanToCall})`}
                  </button>
                )}
                <button type="button" className="btn btn-gold" onClick={() => handlePlayerAction('raise')} style={{ minHeight: '44px' }}>
                  {lang === 'fr' ? `Relancer (+10)` : `Raise (+10)`}
                </button>
                <button type="button" className="btn" onClick={() => handlePlayerAction('fold')} style={{ minHeight: '44px' }}>
                  {lang === 'fr' ? 'Se coucher' : 'Fold'}
                </button>
              </div>
            )}
          </div>
        )}

        {banner && (
          <div className="parchment-card" aria-live="polite" style={{ textAlign: 'center' }}>
            <Trophy size={16} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />
            <strong>{banner}</strong>
          </div>
        )}

        {history.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.84rem' }}>
            {history.map((h, i) => (
              <div key={i} className="badge" style={{ justifyContent: 'space-between', width: '100%' }}>
                <span>{h.summary}</span>
                <strong>{h.net >= 0 ? `+${h.net}` : h.net} L</strong>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
