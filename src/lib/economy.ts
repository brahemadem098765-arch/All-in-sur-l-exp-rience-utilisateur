import type { Rarity } from '@/types';

export const LUNAS_RULES = {
  INITIAL_POUCH: 25,
  ORACLE_COMPLETE: 30,
  EXHIBIT_DISCOVER: 10,
  QUIZ_CORRECT: 15,
  EPHEMERAL_INSPECT: 15,
  WHEEL_EXTRA_SPIN_COST: 10,
  STANDARD_BOOSTER_COST: 25,
  ARCANUM_BOOSTER_COST: 55,
  VAULT_EXHIBIT_COST: 30,
  EASTER_EGG_BONUS: 20,
  SET_COMPLETION_JACKPOT: 40,
  SAFETY_FLOOR_GRANT: 5,
} as const;

export const DUPLICATE_REFUND: Record<Rarity, number> = {
  common: 3,
  rare: 8,
  epic: 15,
  legendary: 30,
};

export const COSMETIC_CATALOG = [
  {
    id: 'midnight-gold' as const,
    type: 'theme' as const,
    cost: 0,
    label: { fr: 'Nuit Dorée (Défaut)', en: 'Midnight Gold (Default)' },
  },
  {
    id: 'parchment-ink' as const,
    type: 'theme' as const,
    cost: 20,
    label: { fr: 'Ambre du Grimoire', en: 'Grimoire Amber' },
  },
  {
    id: 'nebula-slate' as const,
    type: 'theme' as const,
    cost: 25,
    label: { fr: 'Nébuleuse Astrale', en: 'Astral Nebula' },
  },
];

export const AVATAR_CATALOG = [
  {
    id: 'owl-scribe' as const,
    cost: 0,
    label: { fr: 'Chouette Scribe', en: 'Scribe Owl' },
  },
  {
    id: 'chrono-compass' as const,
    cost: 20,
    label: { fr: 'Boussole Dorée', en: 'Golden Compass' },
  },
  {
    id: 'star-alchemist' as const,
    cost: 30,
    label: { fr: 'Alchimiste Stellaire', en: 'Star Alchemist' },
  },
  {
    id: 'lumen-weaver' as const,
    cost: 35,
    label: { fr: 'Tisserand de Lumière', en: 'Lumen Weaver' },
  },
];

export function canAfford(balance: number, cost: number): boolean {
  return cost >= 0 && balance >= cost;
}

export function applyEarn(balance: number, amount: number): number {
  if (amount <= 0) return balance;
  return balance + amount;
}

export function applySpend(
  balance: number,
  cost: number
): { ok: boolean; nextBalance: number } {
  if (cost < 0 || balance < cost) {
    return { ok: false, nextBalance: balance };
  }
  const after = balance - cost;
  return { ok: true, nextBalance: after };
}

export function computeBluffPayout(
  stake: number,
  won: boolean,
  difficulty: 1 | 2 | 3
): number {
  if (!won) return 0;
  const multiplier = difficulty === 3 ? 2 : difficulty === 2 ? 1.8 : 1.5;
  return Math.round(stake * multiplier);
}
