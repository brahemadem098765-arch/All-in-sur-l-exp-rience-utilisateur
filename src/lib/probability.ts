import type {
  Exhibit,
  InventorCard,
  Language,
  OracleProfile,
  Rarity,
  WingId,
} from '@/types';

export interface WheelSegment {
  id: string;
  kind: 'exhibit' | 'lunas' | 'card' | 'booster' | 'ephemeral';
  label: { fr: string; en: string };
  targetId?: string;
  room?: WingId;
  color: string;
  baseWeight: number;
  interestBoost: number;
  routeBoost: number;
  noveltyFactor: number;
  finalWeight: number;
  probability: number;
  approxOneIn: number;
}

const WING_ORDER: WingId[] = ['potions', 'stars', 'voyage', 'library'];

const WING_COLORS: Record<WingId, string> = {
  potions: '#15803d',
  stars: '#1d4ed8',
  voyage: '#b45309',
  library: '#6d28d9',
};

const WING_TAGS: Record<WingId, string> = {
  potions: 'ecology',
  stars: 'space',
  voyage: 'mobility',
  library: 'knowledge',
};

export function buildWheelSegments(
  oracle: OracleProfile | null,
  visitedExhibits: string[],
  exhibits: Exhibit[]
): WheelSegment[] {
  const raw: Array<Omit<WheelSegment, 'probability' | 'approxOneIn'>> = [];

  for (const wing of WING_ORDER) {
    const candidates = exhibits.filter((e) => e.room === wing && !e.unlockCostLunas);
    const unvisited = candidates.filter((e) => !visitedExhibits.includes(e.id));
    const routeMatch = candidates.find(
      (e) => oracle?.recommended_route.includes(e.id) && !visitedExhibits.includes(e.id)
    );
    const chosen = routeMatch || unvisited[0] || candidates[0];
    if (!chosen) continue;

    const baseWeight = 10;
    const matchesInterest = oracle?.interests.includes(WING_TAGS[wing] as never) ? 1 : 0;
    const matchesRoute = oracle?.recommended_route.includes(chosen.id) ? 1 : 0;
    const isUnvisited = !visitedExhibits.includes(chosen.id);

    const interestBoost = matchesInterest ? 1.8 : 1.0;
    const routeBoost = matchesRoute ? 1.5 : 1.0;
    const noveltyFactor = isUnvisited ? 1.3 : 0.5;
    const finalWeight = Number((baseWeight * interestBoost * routeBoost * noveltyFactor).toFixed(2));

    raw.push({
      id: `seg-${wing}`,
      kind: 'exhibit',
      label: chosen.title,
      targetId: chosen.id,
      room: wing,
      color: WING_COLORS[wing],
      baseWeight,
      interestBoost,
      routeBoost,
      noveltyFactor,
      finalWeight,
    });
  }

  raw.push(
    {
      id: 'seg-lunas',
      kind: 'lunas',
      label: { fr: '+20 Lunas bonus', en: '+20 Bonus Lunas' },
      color: '#a16207',
      baseWeight: 8,
      interestBoost: 1,
      routeBoost: 1,
      noveltyFactor: 1,
      finalWeight: 8,
    },
    {
      id: 'seg-card',
      kind: 'card',
      label: { fr: 'Carte Mystère', en: 'Mystery Card' },
      color: '#0f766e',
      baseWeight: 8,
      interestBoost: 1,
      routeBoost: 1,
      noveltyFactor: 1,
      finalWeight: 8,
    },
    {
      id: 'seg-ephemeral',
      kind: 'ephemeral',
      label: { fr: 'Salle des Éphémères', en: 'Room of Ephemera' },
      color: '#7e22ce',
      baseWeight: 6,
      interestBoost: 1,
      routeBoost: 1,
      noveltyFactor: 1,
      finalWeight: 6,
    },
    {
      id: 'seg-booster',
      kind: 'booster',
      label: { fr: 'Booster Standard offert', en: 'Free Standard Booster' },
      color: '#be123c',
      baseWeight: 6,
      interestBoost: 1,
      routeBoost: 1,
      noveltyFactor: 1,
      finalWeight: 6,
    }
  );

  const totalWeight = raw.reduce((acc, s) => acc + s.finalWeight, 0);

  return raw.map((seg) => {
    const probability = totalWeight > 0 ? seg.finalWeight / totalWeight : 1 / raw.length;
    return {
      ...seg,
      probability,
      approxOneIn: probability > 0 ? Math.max(1, Math.round(1 / probability)) : raw.length,
    };
  });
}

export function drawWeightedSegment(
  segments: WheelSegment[],
  rng: () => number = Math.random
): { index: number; segment: WheelSegment } {
  const total = segments.reduce((acc, s) => acc + s.finalWeight, 0);
  let target = rng() * total;
  for (let i = 0; i < segments.length; i++) {
    target -= segments[i].finalWeight;
    if (target <= 0) {
      return { index: i, segment: segments[i] };
    }
  }
  return { index: segments.length - 1, segment: segments[segments.length - 1] };
}

export type BoosterTier = 'standard' | 'arcanum';

export const BOOSTER_ODDS: Record<BoosterTier, Record<Rarity, number>> = {
  standard: {
    common: 0.62,
    rare: 0.26,
    epic: 0.09,
    legendary: 0.03,
  },
  arcanum: {
    common: 0.45,
    rare: 0.35,
    epic: 0.15,
    legendary: 0.05,
  },
};

export const DUPLICATE_REFUND_TABLE: Record<Rarity, number> = {
  common: 3,
  rare: 8,
  epic: 15,
  legendary: 30,
};

function rollRarity(
  odds: Record<Rarity, number>,
  minRarity: Rarity | null,
  rng: () => number
): Rarity {
  const roll = rng();
  let r: Rarity = 'common';
  let acc = 0;
  for (const key of ['legendary', 'epic', 'rare', 'common'] as Rarity[]) {
    acc += odds[key];
    if (roll <= acc) {
      r = key;
      break;
    }
  }
  if (minRarity === 'rare' && r === 'common') return 'rare';
  if (minRarity === 'epic' && (r === 'common' || r === 'rare')) return 'epic';
  return r;
}

export interface BoosterOpenResult {
  drawnCards: InventorCard[];
  newCardIds: string[];
  duplicateCardIds: string[];
  refundLunas: number;
  hitEpicOrBetter: boolean;
}

export function openBoosterPack(
  tier: BoosterTier,
  cardsPool: InventorCard[],
  ownedIds: string[],
  boostersSinceEpic: number,
  rng: () => number = Math.random
): BoosterOpenResult {
  const eligible = cardsPool.filter((c) => !c.secretOnly);
  const count = tier === 'standard' ? 3 : 5;
  const odds = BOOSTER_ODDS[tier];
  const pityTriggered = boostersSinceEpic >= 4; // 5th pack guarantees Epic+

  const drawnCards: InventorCard[] = [];
  for (let i = 0; i < count; i++) {
    const isLast = i === count - 1;
    const minRarity: Rarity | null =
      isLast && pityTriggered
        ? 'epic'
        : isLast && tier === 'arcanum'
          ? 'rare'
          : null;

    const rarity = rollRarity(odds, minRarity, rng);
    const byRarity = eligible.filter((c) => c.rarity === rarity);
    const pool = byRarity.length > 0 ? byRarity : eligible;
    const picked = pool[Math.floor(rng() * pool.length) % pool.length];
    drawnCards.push(picked);
  }

  const seenOwned = new Set(ownedIds);
  const newCardIds: string[] = [];
  const duplicateCardIds: string[] = [];
  let refundLunas = 0;

  for (const card of drawnCards) {
    if (seenOwned.has(card.id)) {
      duplicateCardIds.push(card.id);
      refundLunas += DUPLICATE_REFUND_TABLE[card.rarity];
    } else {
      seenOwned.add(card.id);
      newCardIds.push(card.id);
    }
  }

  const hitEpicOrBetter = drawnCards.some(
    (c) => c.rarity === 'epic' || c.rarity === 'legendary'
  );

  return {
    drawnCards,
    newCardIds,
    duplicateCardIds,
    refundLunas,
    hitEpicOrBetter,
  };
}

export function formatOddsFraction(prob: number, lang: Language): string {
  const oneIn = Math.max(1, Math.round(1 / Math.max(prob, 0.001)));
  return lang === 'fr' ? `~1 chance sur ${oneIn}` : `~1 in ${oneIn}`;
}
