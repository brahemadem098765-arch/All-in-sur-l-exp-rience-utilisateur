export type Suit = '♠' | '♥' | '♦' | '♣';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface PlayingCard {
  suit: Suit;
  rank: Rank;
  color: 'red' | 'black';
}

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export function createShuffledShoe(decks = 4, rng: () => number = Math.random): PlayingCard[] {
  const shoe: PlayingCard[] = [];
  for (let d = 0; d < decks; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        shoe.push({
          suit,
          rank,
          color: suit === '♥' || suit === '♦' ? 'red' : 'black',
        });
      }
    }
  }
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
  return shoe;
}

export function cardPointValue(rank: Rank): number {
  if (rank === 'A') return 11;
  if (rank === 'K' || rank === 'Q' || rank === 'J') return 10;
  return Number(rank);
}

export function evaluateBjHand(hand: PlayingCard[]): {
  total: number;
  soft: boolean;
  bust: boolean;
  isBlackjack: boolean;
} {
  let total = 0;
  let aces = 0;
  for (const c of hand) {
    if (c.rank === 'A') {
      aces += 1;
      total += 11;
    } else {
      total += cardPointValue(c.rank);
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return {
    total,
    soft: aces > 0,
    bust: total > 21,
    isBlackjack: hand.length === 2 && total === 21,
  };
}

export function canSplitHand(hand: PlayingCard[]): boolean {
  return hand.length === 2 && cardPointValue(hand[0].rank) === cardPointValue(hand[1].rank);
}

export function shouldDealerDraw(dealerHand: PlayingCard[]): boolean {
  return evaluateBjHand(dealerHand).total < 17;
}

export type BjOutcome = 'blackjack' | 'win' | 'lose' | 'push' | 'bust';

export function resolveBjHand(
  playerHand: PlayingCard[],
  dealerHand: PlayingCard[],
  stake: number,
  isSplitHand = false
): { outcome: BjOutcome; payout: number } {
  const p = evaluateBjHand(playerHand);
  const d = evaluateBjHand(dealerHand);

  if (p.bust) return { outcome: 'bust', payout: 0 };
  if (!isSplitHand && p.isBlackjack && !d.isBlackjack) {
    return { outcome: 'blackjack', payout: Math.round(stake * 2.5) };
  }
  if (d.isBlackjack && (!p.isBlackjack || isSplitHand)) {
    return { outcome: 'lose', payout: 0 };
  }
  if (d.bust || p.total > d.total) {
    return { outcome: 'win', payout: stake * 2 };
  }
  if (p.total === d.total) {
    return { outcome: 'push', payout: stake };
  }
  return { outcome: 'lose', payout: 0 };
}
