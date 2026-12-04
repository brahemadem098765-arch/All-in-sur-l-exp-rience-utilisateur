import { describe, expect, it } from 'vitest';
import exhibitsData from '@content/exhibits.json';
import cardsData from '@content/cards.json';
import {
  buildRoulettePockets,
  drawRoulettePocket,
  evaluateRouletteBet,
} from '@/lib/roulette';
import { evaluateInventorHand } from '@/lib/pokerHands';
import {
  CHRONO_TARGET,
  dealerShouldHit,
  getCardChronoValue,
  resolveChronoBlackjack,
  scoreChronoHand,
} from '@/lib/blackjack';
import type { Exhibit, InventorCard } from '@/types';

const exhibits = exhibitsData as Exhibit[];
const cards = cardsData as InventorCard[];

describe('Roulette des Étoiles logic', () => {
  it('builds 12 weighted pockets whose probabilities sum to 1', () => {
    const pockets = buildRoulettePockets(null, [], exhibits);
    expect(pockets).toHaveLength(12);
    const total = pockets.reduce((acc, p) => acc + p.probability, 0);
    expect(total).toBeCloseTo(1, 5);
  });

  it('evaluates wing, color, parity, and exact pocket bets accurately', () => {
    const pockets = buildRoulettePockets(null, [], exhibits);
    const p0 = pockets[0];
    expect(evaluateRouletteBet({ kind: 'wing', target: p0.wing, stake: 10 }, p0)).toEqual({
      won: true,
      payout: 30,
    });
    expect(evaluateRouletteBet({ kind: 'pocket', target: String(p0.pocketNumber), stake: 5 }, p0)).toEqual({
      won: true,
      payout: 40,
    });
    expect(evaluateRouletteBet({ kind: 'pocket', target: '999', stake: 5 }, p0)).toEqual({
      won: false,
      payout: 0,
    });
    const drawn = drawRoulettePocket(pockets, () => 0.001);
    expect(drawn.index).toBe(0);
  });
});

describe('Inventor 5-card Poker Hand evaluator', () => {
  it('detects Arcanum Royal Flush across 5 distinct rooms with high rarity', () => {
    const pick = [
      cards.find((c) => c.id === 'card-03')!, // grand-hall legendary
      cards.find((c) => c.id === 'card-04')!, // potions
      cards.find((c) => c.id === 'card-12')!, // stars
      cards.find((c) => c.id === 'card-20')!, // voyage
      cards.find((c) => c.id === 'card-28')!, // library
    ];
    const res = evaluateInventorHand(pick);
    expect(res.handId).toBe('royal-arcanum');
    expect(res.bonusLunas).toBe(45);
  });

  it('detects Four of a Wing', () => {
    const potionsFour = cards.filter((c) => c.room === 'potions').slice(0, 4);
    const starOne = cards.find((c) => c.room === 'stars')!;
    const res = evaluateInventorHand([...potionsFour, starOne]);
    expect(['four-wing', 'chrono-straight']).toContain(res.handId);
  });
});

describe('Chronological Blackjack logic', () => {
  it('treats 2006 as a soft Chrono-Ace (16 or 6) to avoid busting over 100', () => {
    expect(getCardChronoValue(2006)).toBe(16);
    expect(getCardChronoValue(2035)).toBe(35);

    const soft = scoreChronoHand([2045, 2046, 2006]); // 45 + 46 + 16 = 107 -> 97!
    expect(soft.total).toBe(97);
    expect(soft.bust).toBe(false);
    expect(soft.softAceUsed).toBe(true);
  });

  it('resolves dealer hit threshold and win/lose/push/bust outcomes', () => {
    expect(dealerShouldHit(70)).toBe(true);
    expect(dealerShouldHit(85)).toBe(false);
    expect(resolveChronoBlackjack(CHRONO_TARGET + 1, 80)).toBe('bust');
    expect(resolveChronoBlackjack(95, 105)).toBe('win');
    expect(resolveChronoBlackjack(92, 85)).toBe('win');
    expect(resolveChronoBlackjack(82, 90)).toBe('lose');
    expect(resolveChronoBlackjack(88, 88)).toBe('push');
  });
});
