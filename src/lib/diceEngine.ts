export type DiceBetMode = 'over' | 'under' | 'exact';

export function rollTwoDice(rng: () => number = Math.random): { d1: number; d2: number; sum: number } {
  const d1 = Math.floor(rng() * 6) + 1;
  const d2 = Math.floor(rng() * 6) + 1;
  return { d1, d2, sum: d1 + d2 };
}

export function getDiceOddsAndMultiplier(mode: DiceBetMode, target: number): {
  probability: number;
  multiplier: number;
} {
  let ways = 0;
  for (let a = 1; a <= 6; a++) {
    for (let b = 1; b <= 6; b++) {
      const s = a + b;
      if (mode === 'over' && s > target) ways++;
      if (mode === 'under' && s < target) ways++;
      if (mode === 'exact' && s === target) ways++;
    }
  }
  const prob = Math.max(1 / 36, ways / 36);
  const multiplier = Number((0.97 / prob).toFixed(2));
  return { probability: prob, multiplier };
}

export function evaluateDiceBet(params: {
  mode: DiceBetMode;
  target: number;
  stake: number;
  sum: number;
}): { won: boolean; payout: number; multiplier: number } {
  const { multiplier } = getDiceOddsAndMultiplier(params.mode, params.target);
  const won =
    (params.mode === 'over' && params.sum > params.target) ||
    (params.mode === 'under' && params.sum < params.target) ||
    (params.mode === 'exact' && params.sum === params.target);
  return {
    won,
    multiplier,
    payout: won ? Math.round(params.stake * multiplier) : 0,
  };
}
