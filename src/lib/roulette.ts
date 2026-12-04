import type { Exhibit, OracleProfile, WingId } from '@/types';

export type RouletteColor = 'emerald' | 'sapphire' | 'amber' | 'amethyst';
export type RouletteBetKind = 'wing' | 'color' | 'parity' | 'pocket';

export interface RoulettePocket {
  pocketNumber: number; // 1..12
  wing: WingId;
  color: RouletteColor;
  exhibitId: string;
  year: number;
  parity: 'odd' | 'even';
  label: { fr: string; en: string };
  weight: number;
  probability: number;
}

export interface RouletteBet {
  kind: RouletteBetKind;
  target: string; // WingId | RouletteColor | 'odd'|'even' | String(pocketNumber)
  stake: number;
}

const WING_META: Record<WingId, { color: RouletteColor; hex: string; tag: string }> = {
  potions: { color: 'emerald', hex: '#15803d', tag: 'ecology' },
  stars: { color: 'sapphire', hex: '#1d4ed8', tag: 'space' },
  voyage: { color: 'amber', hex: '#b45309', tag: 'mobility' },
  library: { color: 'amethyst', hex: '#6d28d9', tag: 'knowledge' },
};

export const COLOR_HEX: Record<RouletteColor, string> = {
  emerald: '#15803d',
  sapphire: '#1d4ed8',
  amber: '#b45309',
  amethyst: '#6d28d9',
};

export function buildRoulettePockets(
  oracle: OracleProfile | null,
  visitedExhibits: string[],
  exhibits: Exhibit[]
): RoulettePocket[] {
  const wings: WingId[] = ['potions', 'stars', 'voyage', 'library'];
  const raw: Array<Omit<RoulettePocket, 'probability'>> = [];
  let pocketNumber = 1;

  for (let round = 0; round < 3; round++) {
    for (const wing of wings) {
      const pool = exhibits.filter((e) => e.room === wing && !e.unlockCostLunas);
      const ex = pool[round % pool.length];
      if (!ex) continue;

      const meta = WING_META[wing];
      const interestBoost = oracle?.interests.includes(meta.tag as never) ? 1.7 : 1.0;
      const routeBoost = oracle?.recommended_route.includes(ex.id) ? 1.4 : 1.0;
      const novelty = visitedExhibits.includes(ex.id) ? 0.6 : 1.25;
      const weight = Number((10 * interestBoost * routeBoost * novelty).toFixed(2));

      raw.push({
        pocketNumber,
        wing,
        color: meta.color,
        exhibitId: ex.id,
        year: ex.year,
        parity: ex.year % 2 === 0 ? 'even' : 'odd',
        label: ex.title,
        weight,
      });
      pocketNumber += 1;
    }
  }

  const total = raw.reduce((acc, p) => acc + p.weight, 0);
  return raw.map((p) => ({
    ...p,
    probability: total > 0 ? p.weight / total : 1 / raw.length,
  }));
}

export function drawRoulettePocket(
  pockets: RoulettePocket[],
  rng: () => number = Math.random
): { index: number; pocket: RoulettePocket } {
  const total = pockets.reduce((acc, p) => acc + p.weight, 0);
  let cursor = rng() * total;
  for (let i = 0; i < pockets.length; i++) {
    cursor -= pockets[i].weight;
    if (cursor <= 0) return { index: i, pocket: pockets[i] };
  }
  return { index: pockets.length - 1, pocket: pockets[pockets.length - 1] };
}

export function getBetMultiplier(kind: RouletteBetKind): number {
  if (kind === 'pocket') return 8;
  if (kind === 'wing' || kind === 'color') return 3;
  return 2; // parity
}

export function evaluateRouletteBet(
  bet: RouletteBet,
  winning: RoulettePocket
): { won: boolean; payout: number } {
  let won = false;
  if (bet.kind === 'wing') won = winning.wing === bet.target;
  else if (bet.kind === 'color') won = winning.color === bet.target;
  else if (bet.kind === 'parity') won = winning.parity === bet.target;
  else if (bet.kind === 'pocket') won = String(winning.pocketNumber) === bet.target;

  return {
    won,
    payout: won ? bet.stake * getBetMultiplier(bet.kind) : 0,
  };
}
