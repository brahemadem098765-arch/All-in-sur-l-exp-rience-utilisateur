import { createShuffledShoe, type PlayingCard } from './blackjackFull';

export type BaccaratBetSide = 'player' | 'banker' | 'tie';

export function baccaratCardValue(card: PlayingCard): number {
  if (card.rank === 'A') return 1;
  if (card.rank === '10' || card.rank === 'J' || card.rank === 'Q' || card.rank === 'K') return 0;
  return Number(card.rank);
}

export function scoreBaccaratHand(hand: PlayingCard[]): number {
  return hand.reduce((sum, c) => sum + baccaratCardValue(c), 0) % 10;
}

export interface BaccaratRoundResult {
  playerHand: PlayingCard[];
  bankerHand: PlayingCard[];
  playerScore: number;
  bankerScore: number;
  winner: BaccaratBetSide;
  payout: number;
}

export function playBaccaratRound(
  betSide: BaccaratBetSide,
  stake: number,
  rng: () => number = Math.random
): BaccaratRoundResult {
  const shoe = createShuffledShoe(4, rng);
  const playerHand: PlayingCard[] = [shoe.pop()!, shoe.pop()!];
  const bankerHand: PlayingCard[] = [shoe.pop()!, shoe.pop()!];

  let pScore = scoreBaccaratHand(playerHand);
  let bScore = scoreBaccaratHand(bankerHand);

  const natural = pScore >= 8 || bScore >= 8;

  if (!natural) {
    let playerThirdVal: number | null = null;
    if (pScore <= 5) {
      const third = shoe.pop()!;
      playerHand.push(third);
      playerThirdVal = baccaratCardValue(third);
      pScore = scoreBaccaratHand(playerHand);
    }

    if (playerThirdVal === null) {
      if (bScore <= 5) {
        bankerHand.push(shoe.pop()!);
      }
    } else {
      const draws =
        bScore <= 2 ||
        (bScore === 3 && playerThirdVal !== 8) ||
        (bScore === 4 && playerThirdVal >= 2 && playerThirdVal <= 7) ||
        (bScore === 5 && playerThirdVal >= 4 && playerThirdVal <= 7) ||
        (bScore === 6 && (playerThirdVal === 6 || playerThirdVal === 7));
      if (draws) {
        bankerHand.push(shoe.pop()!);
      }
    }
    bScore = scoreBaccaratHand(bankerHand);
  }

  const winner: BaccaratBetSide =
    pScore > bScore ? 'player' : bScore > pScore ? 'banker' : 'tie';

  let payout = 0;
  if (winner === betSide) {
    if (betSide === 'player') payout = stake * 2;
    else if (betSide === 'banker') payout = Math.round(stake * 1.95);
    else payout = stake * 9;
  } else if (winner === 'tie' && betSide !== 'tie') {
    payout = stake; // Push on tie for Player/Banker bets
  }

  return {
    playerHand,
    bankerHand,
    playerScore: pScore,
    bankerScore: bScore,
    winner,
    payout,
  };
}
