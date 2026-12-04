export type SlotSymbolId = 'WILD' | 'SCATTER' | 'REACTOR' | 'OWL' | 'STAR' | 'CRYSTAL' | 'LUNA';

export interface SlotSymbolMeta {
  id: SlotSymbolId;
  emoji: string;
  label: { fr: string; en: string };
  payout3: number;
  payout4: number;
  payout5: number;
  weight: number;
}

export const SLOT_SYMBOLS: Record<SlotSymbolId, SlotSymbolMeta> = {
  WILD: {
    id: 'WILD',
    emoji: '🌟',
    label: { fr: 'Wild Étoile', en: 'Star Wild' },
    payout3: 10,
    payout4: 25,
    payout5: 80,
    weight: 4,
  },
  SCATTER: {
    id: 'SCATTER',
    emoji: '🔮',
    label: { fr: 'Scatter Oracle', en: 'Oracle Scatter' },
    payout3: 5,
    payout4: 15,
    payout5: 40,
    weight: 5,
  },
  REACTOR: {
    id: 'REACTOR',
    emoji: '⚡',
    label: { fr: 'Réacteur', en: 'Reactor' },
    payout3: 6,
    payout4: 16,
    payout5: 45,
    weight: 7,
  },
  OWL: {
    id: 'OWL',
    emoji: '🦉',
    label: { fr: 'Lumi', en: 'Lumi' },
    payout3: 4,
    payout4: 10,
    payout5: 25,
    weight: 10,
  },
  STAR: {
    id: 'STAR',
    emoji: '🚀',
    label: { fr: 'Fusée 2046', en: 'Starship' },
    payout3: 3,
    payout4: 8,
    payout5: 18,
    weight: 12,
  },
  CRYSTAL: {
    id: 'CRYSTAL',
    emoji: '💎',
    label: { fr: 'Cristal', en: 'Crystal' },
    payout3: 2,
    payout4: 6,
    payout5: 14,
    weight: 14,
  },
  LUNA: {
    id: 'LUNA',
    emoji: '🪙',
    label: { fr: 'Luna', en: 'Luna' },
    payout3: 2,
    payout4: 5,
    payout5: 10,
    weight: 18,
  },
};

const SYMBOL_LIST = Object.values(SLOT_SYMBOLS);
const TOTAL_WEIGHT = SYMBOL_LIST.reduce((s, x) => s + x.weight, 0);

// 5 Paylines across 5 reels x 3 rows
export const SLOT_PAYLINES: number[][] = [
  [1, 1, 1, 1, 1], // Middle
  [0, 0, 0, 0, 0], // Top
  [2, 2, 2, 2, 2], // Bottom
  [0, 1, 2, 1, 0], // V shape
  [2, 1, 0, 1, 2], // Inverted V
];

function pickSymbol(rng: () => number): SlotSymbolId {
  let r = rng() * TOTAL_WEIGHT;
  for (const sym of SYMBOL_LIST) {
    r -= sym.weight;
    if (r <= 0) return sym.id;
  }
  return 'LUNA';
}

export interface SlotSpinResult {
  grid: SlotSymbolId[][]; // 5 reels x 3 rows
  winningLines: number[];
  scatterCount: number;
  multiplier: number;
  payout: number;
  isJackpot: boolean;
}

export function spinSlots(stake: number, rng: () => number = Math.random): SlotSpinResult {
  const grid: SlotSymbolId[][] = Array.from({ length: 5 }, () => [
    pickSymbol(rng),
    pickSymbol(rng),
    pickSymbol(rng),
  ]);

  let totalMultiplier = 0;
  const winningLines: number[] = [];

  SLOT_PAYLINES.forEach((line, lineIdx) => {
    const syms = line.map((row, reel) => grid[reel][row]);
    const target = syms.find((s) => s !== 'WILD' && s !== 'SCATTER') || syms[0];
    if (target === 'SCATTER') return;

    let matchCount = 0;
    for (const s of syms) {
      if (s === target || s === 'WILD') matchCount += 1;
      else break;
    }

    if (matchCount >= 3) {
      winningLines.push(lineIdx);
      const meta = SLOT_SYMBOLS[target];
      totalMultiplier +=
        matchCount === 5 ? meta.payout5 : matchCount === 4 ? meta.payout4 : meta.payout3;
    }
  });

  const scatterCount = grid.flat().filter((s) => s === 'SCATTER').length;
  if (scatterCount >= 3) {
    const sm = SLOT_SYMBOLS.SCATTER;
    totalMultiplier +=
      scatterCount >= 5 ? sm.payout5 : scatterCount === 4 ? sm.payout4 : sm.payout3;
  }

  const payout = Math.round((stake / 5) * totalMultiplier);
  return {
    grid,
    winningLines,
    scatterCount,
    multiplier: totalMultiplier,
    payout,
    isJackpot: totalMultiplier >= 30,
  };
}
