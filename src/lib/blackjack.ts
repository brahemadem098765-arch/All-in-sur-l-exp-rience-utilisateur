export const CHRONO_TARGET = 100;

export function getCardChronoValue(year: number): number {
  const delta = Math.max(1, year - 2000);
  // 2006 pioneer acts as Chrono-Ace (16 or 6)
  return year === 2006 ? 16 : delta;
}

export function scoreChronoHand(years: number[]): { total: number; bust: boolean; softAceUsed: boolean } {
  let total = 0;
  let aces = 0;
  for (const y of years) {
    if (y === 2006) {
      aces += 1;
      total += 16;
    } else {
      total += Math.max(1, y - 2000);
    }
  }
  let softAceUsed = false;
  while (total > CHRONO_TARGET && aces > 0) {
    total -= 10; // downgrade 16 -> 6
    aces -= 1;
    softAceUsed = true;
  }
  return {
    total,
    bust: total > CHRONO_TARGET,
    softAceUsed,
  };
}

export function dealerShouldHit(dealerTotal: number): boolean {
  return dealerTotal < 78;
}

export function resolveChronoBlackjack(
  playerTotal: number,
  dealerTotal: number
): 'win' | 'lose' | 'push' | 'bust' {
  if (playerTotal > CHRONO_TARGET) return 'bust';
  if (dealerTotal > CHRONO_TARGET) return 'win';
  if (playerTotal > dealerTotal) return 'win';
  if (playerTotal < dealerTotal) return 'lose';
  return 'push';
}
