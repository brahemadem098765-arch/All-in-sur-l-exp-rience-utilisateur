import { describe, expect, it } from 'vitest';
import {
  canSplitHand,
  createShuffledShoe,
  evaluateBjHand,
  resolveBjHand,
  shouldDealerDraw,
  type PlayingCard,
} from '@/lib/blackjackFull';
import {
  EUROPEAN_WHEEL_ORDER,
  evaluateEuroBet,
  getEuroMultiplier,
  getEuroPocketColor,
} from '@/lib/europeanRoulette';
import { spinSlots } from '@/lib/slotsEngine';
import {
  compareEvaluatedHands,
  decideAiPokerAction,
  evaluateBestSeven,
} from '@/lib/texasHoldem';
import { evaluateDiceBet, getDiceOddsAndMultiplier, rollTwoDice } from '@/lib/diceEngine';
import { playBaccaratRound, scoreBaccaratHand } from '@/lib/baccaratEngine';
import { hashPassword, signToken, verifyPassword, verifyToken } from '../server/auth';
import { computeLevelAndVip } from '../server/db';

const c = (rank: PlayingCard['rank'], suit: PlayingCard['suit'] = '♠'): PlayingCard => ({
  rank,
  suit,
  color: suit === '♥' || suit === '♦' ? 'red' : 'black',
});

describe('NEXUS 2046 Full Casino Engines', () => {
  it('Blackjack handles soft aces, blackjack, split, dealer 17 rule, and payouts', () => {
    const shoe = createShuffledShoe(4);
    expect(shoe.length).toBe(208);

    const bj = evaluateBjHand([c('A'), c('K')]);
    expect(bj.total).toBe(21);
    expect(bj.isBlackjack).toBe(true);

    const soft = evaluateBjHand([c('A'), c('6')]);
    expect(soft.total).toBe(17);
    expect(soft.soft).toBe(true);
    expect(shouldDealerDraw([c('A'), c('6')])).toBe(false);
    expect(shouldDealerDraw([c('10'), c('6')])).toBe(true);

    expect(canSplitHand([c('8', '♠'), c('8', '♥')])).toBe(true);
    expect(canSplitHand([c('8', '♠'), c('9', '♥')])).toBe(false);

    const resBj = resolveBjHand([c('A'), c('Q')], [c('10'), c('9')], 10);
    expect(resBj.outcome).toBe('blackjack');
    expect(resBj.payout).toBe(25);
  });

  it('European Roulette (0-36) computes accurate colors, multipliers, and bet payouts', () => {
    expect(EUROPEAN_WHEEL_ORDER).toHaveLength(37);
    expect(getEuroPocketColor(0)).toBe('green');
    expect(getEuroPocketColor(1)).toBe('red');
    expect(getEuroPocketColor(2)).toBe('black');
    expect(getEuroMultiplier('straight')).toBe(36);
    expect(getEuroMultiplier('dozen2')).toBe(3);

    expect(evaluateEuroBet({ type: 'straight', number: 17, stake: 10 }, 17).payout).toBe(360);
    expect(evaluateEuroBet({ type: 'red', stake: 10 }, 0).won).toBe(false);
    expect(evaluateEuroBet({ type: 'dozen2', stake: 10 }, 18).payout).toBe(30);
    expect(evaluateEuroBet({ type: 'col3', stake: 10 }, 36).payout).toBe(30);
  });

  it('5x3 Slot Machine generates valid grids and deterministic RNG jackpots', () => {
    const wildRun = spinSlots(10, () => 0.01); // Always hits WILD (first symbol)
    expect(wildRun.grid).toHaveLength(5);
    expect(wildRun.grid[0]).toHaveLength(3);
    expect(wildRun.isJackpot).toBe(true);
    expect(wildRun.payout).toBeGreaterThan(0);
  });

  it('Texas Holdem evaluates Royal Flush > Full House > High Card and AI decisions', () => {
    const royal = evaluateBestSeven([
      c('A', '♠'), c('K', '♠'), c('Q', '♠'), c('J', '♠'), c('10', '♠'), c('2', '♥'), c('7', '♦'),
    ]);
    const fullHouse = evaluateBestSeven([
      c('K', '♠'), c('K', '♥'), c('K', '♦'), c('9', '♣'), c('9', '♠'), c('3', '♥'), c('4', '♦'),
    ]);
    expect(royal.category).toBe(8);
    expect(fullHouse.category).toBe(6);
    expect(compareEvaluatedHands(royal, fullHouse)).toBeGreaterThan(0);

    const aiMove = decideAiPokerAction({
      strategy: 'aggressive',
      holeCards: [c('A', '♠'), c('A', '♥')],
      community: [],
      toCall: 0,
      aiChips: 200,
    });
    expect(['check', 'raise']).toContain(aiMove.action);
  });

  it('3D Dice engine computes fair odds, multipliers, and roll ranges', () => {
    const roll = rollTwoDice();
    expect(roll.d1).toBeGreaterThanOrEqual(1);
    expect(roll.d1).toBeLessThanOrEqual(6);
    expect(roll.sum).toBe(roll.d1 + roll.d2);

    const { probability, multiplier } = getDiceOddsAndMultiplier('exact', 7);
    expect(probability).toBeCloseTo(6 / 36, 4);
    expect(multiplier).toBeGreaterThan(5);
    expect(evaluateDiceBet({ mode: 'over', target: 6, stake: 10, sum: 9 }).won).toBe(true);
  });

  it('Baccarat scores modulo 10 and resolves complete rounds', () => {
    expect(scoreBaccaratHand([c('9'), c('6')])).toBe(5);
    expect(scoreBaccaratHand([c('K'), c('Q'), c('A')])).toBe(1);

    const round = playBaccaratRound('player', 10);
    expect(round.playerHand.length).toBeGreaterThanOrEqual(2);
    expect(round.bankerHand.length).toBeGreaterThanOrEqual(2);
    expect(['player', 'banker', 'tie']).toContain(round.winner);
  });

  it('Server auth hashing, JWT/HMAC tokens, and VIP progression behave reliably', () => {
    const { salt, hash } = hashPassword('arcane2046');
    expect(verifyPassword('arcane2046', salt, hash)).toBe(true);
    expect(verifyPassword('wrongpass', salt, hash)).toBe(false);

    const token = signToken('usr-42');
    expect(verifyToken(token)).toBe('usr-42');
    expect(verifyToken(`${token}tampered`)).toBeNull();

    expect(computeLevelAndVip(0).vipTier).toBe('Apprentice');
    expect(computeLevelAndVip(450).vipTier).toBe('Gold Oracle');
    expect(computeLevelAndVip(900).vipTier).toBe('Quantum VIP');
  });
});
