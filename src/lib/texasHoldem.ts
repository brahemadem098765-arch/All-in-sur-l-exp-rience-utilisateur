import type { PlayingCard, Rank } from './blackjackFull';

const RANK_VALUES: Record<Rank, number> = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8,
  '9': 9, '10': 10, J: 11, Q: 12, K: 13, A: 14,
};

export interface EvaluatedHand {
  category: number; // 8=StraightFlush .. 0=HighCard
  tiebreakers: number[];
  name: { fr: string; en: string };
}

function compareScores(a: EvaluatedHand, b: EvaluatedHand): number {
  if (a.category !== b.category) return a.category - b.category;
  for (let i = 0; i < Math.max(a.tiebreakers.length, b.tiebreakers.length); i++) {
    const diff = (a.tiebreakers[i] || 0) - (b.tiebreakers[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function evaluateFive(five: PlayingCard[]): EvaluatedHand {
  const vals = five.map((c) => RANK_VALUES[c.rank]).sort((a, b) => b - a);
  const suits = five.map((c) => c.suit);
  const isFlush = suits.every((s) => s === suits[0]);

  const counts = new Map<number, number>();
  vals.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
  const groups = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  const unique = Array.from(new Set(vals)).sort((a, b) => b - a);
  let straightHigh = 0;
  if (unique.length === 5) {
    if (unique[0] - unique[4] === 4) {
      straightHigh = unique[0];
    } else if (unique[0] === 14 && unique[1] === 5 && unique[4] === 2) {
      straightHigh = 5; // Wheel A-2-3-4-5
    }
  }

  if (isFlush && straightHigh > 0) {
    return {
      category: 8,
      tiebreakers: [straightHigh],
      name:
        straightHigh === 14
          ? { fr: 'Quinte Flush Royale', en: 'Royal Flush' }
          : { fr: 'Quinte Flush', en: 'Straight Flush' },
    };
  }
  if (groups[0][1] === 4) {
    return {
      category: 7,
      tiebreakers: [groups[0][0], groups[1][0]],
      name: { fr: 'Carré', en: 'Four of a Kind' },
    };
  }
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return {
      category: 6,
      tiebreakers: [groups[0][0], groups[1][0]],
      name: { fr: 'Full', en: 'Full House' },
    };
  }
  if (isFlush) {
    return {
      category: 5,
      tiebreakers: vals,
      name: { fr: 'Couleur', en: 'Flush' },
    };
  }
  if (straightHigh > 0) {
    return {
      category: 4,
      tiebreakers: [straightHigh],
      name: { fr: 'Suite', en: 'Straight' },
    };
  }
  if (groups[0][1] === 3) {
    return {
      category: 3,
      tiebreakers: [groups[0][0], groups[1][0], groups[2][0]],
      name: { fr: 'Brelan', en: 'Three of a Kind' },
    };
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    return {
      category: 2,
      tiebreakers: [groups[0][0], groups[1][0], groups[2][0]],
      name: { fr: 'Double Paire', en: 'Two Pair' },
    };
  }
  if (groups[0][1] === 2) {
    return {
      category: 1,
      tiebreakers: [groups[0][0], groups[1][0], groups[2][0], groups[3][0]],
      name: { fr: 'Paire', en: 'One Pair' },
    };
  }
  return {
    category: 0,
    tiebreakers: vals,
    name: { fr: 'Carte Haute', en: 'High Card' },
  };
}

export function evaluateBestSeven(cards: PlayingCard[]): EvaluatedHand {
  if (cards.length < 5) {
    throw new Error('Need at least 5 cards to evaluate Texas Holdem hand');
  }
  let best: EvaluatedHand | null = null;
  const n = cards.length;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const ev = evaluateFive([cards[a], cards[b], cards[c], cards[d], cards[e]]);
            if (!best || compareScores(ev, best) > 0) best = ev;
          }
        }
      }
    }
  }
  return best!;
}

export function compareEvaluatedHands(a: EvaluatedHand, b: EvaluatedHand): number {
  return compareScores(a, b);
}

export type AiStrategy = 'tight' | 'aggressive' | 'balanced';

export function decideAiPokerAction(params: {
  strategy: AiStrategy;
  holeCards: PlayingCard[];
  community: PlayingCard[];
  toCall: number;
  aiChips: number;
  rng?: () => number;
}): { action: 'fold' | 'check' | 'call' | 'raise'; raiseBy: number } {
  const rng = params.rng || Math.random;
  const all = [...params.holeCards, ...params.community];
  let strength =
    (RANK_VALUES[params.holeCards[0].rank] + RANK_VALUES[params.holeCards[1].rank]) / 28;
  if (params.holeCards[0].rank === params.holeCards[1].rank) strength += 0.28;
  if (all.length >= 5) {
    strength = Math.max(strength, evaluateBestSeven(all).category / 6);
  }

  const aggBias = params.strategy === 'aggressive' ? 0.18 : params.strategy === 'tight' ? -0.14 : 0;
  const score = strength + aggBias + (rng() - 0.5) * 0.12;

  if (params.toCall === 0) {
    if (score > 0.72 && params.aiChips >= 10) return { action: 'raise', raiseBy: 10 };
    return { action: 'check', raiseBy: 0 };
  }
  if (score < 0.34 && params.toCall > 5) {
    return { action: 'fold', raiseBy: 0 };
  }
  if (score > 0.8 && params.aiChips >= params.toCall + 10) {
    return { action: 'raise', raiseBy: 10 };
  }
  return { action: 'call', raiseBy: 0 };
}
