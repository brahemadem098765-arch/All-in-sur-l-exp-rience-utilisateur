import type { Exhibit, HouseId, OracleProfile, RoomId, WingId } from '@/types';

export type DestinySegmentKind =
  | 'room'
  | 'exhibit'
  | 'bonus_lunas'
  | 'booster'
  | 'quiz'
  | 'mystery';

export type EraBucket = '2006-2020' | '2021-2035' | '2036-2046';

export interface DestinySegment {
  id: string;
  kind: DestinySegmentKind;
  label: { fr: string; en: string };
  shortLabel: { fr: string; en: string };
  icon: string;
  colorName: 'emerald' | 'sapphire' | 'amber' | 'amethyst' | 'gold' | 'cyan';
  colorHex: string;
  room?: RoomId;
  exhibitId?: string;
  era?: EraBucket;
  bonusLunas: number;
  weight: number;
  probability: number;
  startAngle: number;
  endAngle: number;
  sweepAngle: number;
}

export type DestinyBetKind = 'room' | 'color' | 'era';

export interface DestinyBet {
  kind: DestinyBetKind;
  target: string;
  stake: number;
}

const HOUSE_PALETTES: Record<
  HouseId,
  { accent: string; highlight: string; mystery: string }
> = {
  etheria: { accent: '#16a34a', highlight: '#4ade80', mystery: '#0f766e' },
  forgelume: { accent: '#d97706', highlight: '#fbbf24', mystery: '#9a3412' },
  sideralis: { accent: '#0284c7', highlight: '#00d9ff', mystery: '#3b82f6' },
  chronovale: { accent: '#7c3aed', highlight: '#c084fc', mystery: '#4c1d95' },
};

const ROOM_COLORS: Record<WingId, { name: DestinySegment['colorName']; hex: string; icon: string; tag: string }> = {
  potions: { name: 'emerald', hex: '#15803d', icon: '🌿', tag: 'ecology' },
  stars: { name: 'sapphire', hex: '#1d4ed8', icon: '🚀', tag: 'space' },
  voyage: { name: 'amber', hex: '#b45309', icon: '🚲', tag: 'mobility' },
  library: { name: 'amethyst', hex: '#6d28d9', icon: '📚', tag: 'knowledge' },
};

export function yearToEra(year: number): EraBucket {
  if (year <= 2020) return '2006-2020';
  if (year <= 2035) return '2021-2035';
  return '2036-2046';
}

export function normalizeDeg(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

/**
 * Pure, deterministic-ready weighted picker.
 * Always picks fairly proportional to `weights` using the injectable `rng`.
 */
export function weightedPick<T>(
  items: T[],
  weights: number[],
  rng: () => number = Math.random
): { index: number; item: T } {
  if (items.length === 0) {
    throw new Error('weightedPick requires at least one item');
  }
  const safeWeights = items.map((_, i) => Math.max(0, Number(weights[i]) || 0));
  const total = safeWeights.reduce((acc, w) => acc + w, 0);

  if (total <= 0) {
    const idx = Math.min(items.length - 1, Math.floor(Math.max(0, Math.min(0.999999, rng())) * items.length));
    return { index: idx, item: items[idx] };
  }

  const roll = Math.max(0, Math.min(0.999999999, rng())) * total;
  let cumulative = 0;
  for (let i = 0; i < items.length; i++) {
    cumulative += safeWeights[i];
    if (roll < cumulative) {
      return { index: i, item: items[i] };
    }
  }
  return { index: items.length - 1, item: items[items.length - 1] };
}

/**
 * Maps a clockwise wheel rotation angle (in degrees) to the exact segment under the top 12-o'clock pointer.
 */
export function angleToSegment(
  wheelAngleDeg: number,
  segments: DestinySegment[]
): DestinySegment {
  if (segments.length === 0) {
    throw new Error('angleToSegment requires at least one segment');
  }
  // When wheel rotates clockwise by theta, wheel-local angle at top (0 deg) is (360 - theta) % 360.
  const localDeg = normalizeDeg(360 - normalizeDeg(wheelAngleDeg));
  for (const seg of segments) {
    if (localDeg >= seg.startAngle && localDeg < seg.endAngle) {
      return seg;
    }
  }
  return segments[segments.length - 1];
}

/**
 * Computes a target clockwise angle ahead of `currentAngleDeg` that lands cleanly inside `segment`
 * with a randomized interior offset so it doesn't always stop dead-center.
 */
export function computeTargetStopAngle(
  segment: DestinySegment,
  currentAngleDeg: number,
  extraRotations = 6,
  rng: () => number = Math.random
): number {
  const margin = Math.min(3.5, segment.sweepAngle * 0.2);
  const usable = Math.max(0.5, segment.sweepAngle - margin * 2);
  const r = Math.max(0.05, Math.min(0.95, rng()));
  const localTarget = segment.startAngle + margin + r * usable;
  const desiredMod = normalizeDeg(360 - localTarget);

  const curMod = normalizeDeg(currentAngleDeg);
  let delta = desiredMod - curMod;
  if (delta <= 0) delta += 360;

  return currentAngleDeg + Math.max(2, Math.round(extraRotations)) * 360 + delta;
}

export function buildDestinySegments(params: {
  oracle: OracleProfile | null;
  visitedExhibits: string[];
  exhibits: Exhibit[];
  segmentCount?: number;
}): DestinySegment[] {
  const { oracle, visitedExhibits, exhibits } = params;
  const targetCount = Math.max(6, Math.min(12, params.segmentCount ?? 8));
  const housePalette = oracle?.house ? HOUSE_PALETTES[oracle.house] : HOUSE_PALETTES.chronovale;

  const wings: WingId[] = ['potions', 'stars', 'voyage', 'library'];
  const raw: Array<Omit<DestinySegment, 'probability' | 'startAngle' | 'endAngle' | 'sweepAngle'>> = [];

  // 1. 4 Dynamic Rooms weighted by Oracle profile & unvisited proportion
  for (const wing of wings) {
    const wingExhibits = exhibits.filter((e) => e.room === wing && !e.unlockCostLunas);
    const unseen = wingExhibits.filter((e) => !visitedExhibits.includes(e.id));
    const spotlight = unseen[0] || wingExhibits[0];
    const meta = ROOM_COLORS[wing];

    const interestBoost = oracle?.interests.includes(meta.tag as never) ? 1.55 : 1.0;
    const routeBoost = oracle?.recommended_route.some((id) => wingExhibits.some((e) => e.id === id)) ? 1.3 : 1.0;
    const unseenRatio = wingExhibits.length > 0 ? unseen.length / wingExhibits.length : 0.5;
    const noveltyMultiplier = 0.55 + unseenRatio * 0.95; // unseen rooms higher, visited lower
    const weight = Number((12 * interestBoost * routeBoost * noveltyMultiplier).toFixed(2));

    const roomShort: Record<WingId, { fr: string; en: string }> = {
      potions: { fr: 'Nature', en: 'Nature' },
      stars: { fr: 'Étoiles', en: 'Stars' },
      voyage: { fr: 'Voyage', en: 'Voyage' },
      library: { fr: 'Savoirs', en: 'Archive' },
    };

    raw.push({
      id: `room-${wing}`,
      kind: 'room',
      label: {
        fr: `Aile ${roomShort[wing].fr}`,
        en: `${roomShort[wing].en} Wing`,
      },
      shortLabel: roomShort[wing],
      icon: meta.icon,
      colorName: meta.name,
      colorHex: meta.hex,
      room: wing,
      exhibitId: spotlight?.id,
      era: spotlight ? yearToEra(spotlight.year) : '2021-2035',
      bonusLunas: 10,
      weight,
    });
  }

  // 2. Spotlight Unseen Exhibit
  const unseenAll = exhibits.filter((e) => !e.unlockCostLunas && !visitedExhibits.includes(e.id));
  const featured = unseenAll[0] || exhibits[0];
  if (featured) {
    raw.push({
      id: `exhibit-${featured.id}`,
      kind: 'exhibit',
      label: featured.shortTitle || featured.title,
      shortLabel: featured.shortTitle || featured.title,
      icon: '🔭',
      colorName: 'cyan',
      colorHex: '#0284c7',
      room: featured.room,
      exhibitId: featured.id,
      era: yearToEra(featured.year),
      bonusLunas: 15,
      weight: 11,
    });
  }

  // 3. Lunas Jackpot Bonus
  raw.push({
    id: 'bonus-lunas',
    kind: 'bonus_lunas',
    label: { fr: 'Pluie de +25 Lunas', en: '+25 Lunas Surge' },
    shortLabel: { fr: '+25 Lunas', en: '+25 Lunas' },
    icon: '🪙',
    colorName: 'gold',
    colorHex: '#ca8a04',
    era: '2036-2046',
    bonusLunas: 25,
    weight: 9,
  });

  // 4. Card Booster Segment (when count >= 7)
  if (targetCount >= 7) {
    raw.push({
      id: 'booster-drop',
      kind: 'booster',
      label: { fr: 'Coffre Booster +25 L', en: 'Booster Vault +25 L' },
      shortLabel: { fr: 'Booster', en: 'Booster' },
      icon: '🃏',
      colorName: 'cyan',
      colorHex: housePalette.accent,
      era: '2021-2035',
      bonusLunas: 25,
      weight: 8,
    });
  }

  // 5. Mini-Quiz Challenge (when count >= 8)
  if (targetCount >= 8) {
    const quizEx = unseenAll[1] || exhibits[2] || featured;
    raw.push({
      id: 'mini-quiz',
      kind: 'quiz',
      label: { fr: 'Défi Énigme (+20 L)', en: 'Riddle Quest (+20 L)' },
      shortLabel: { fr: 'Énigme', en: 'Quiz' },
      icon: '❓',
      colorName: 'amethyst',
      colorHex: '#7c3aed',
      room: quizEx?.room,
      exhibitId: quizEx?.id,
      era: quizEx ? yearToEra(quizEx.year) : '2006-2020',
      bonusLunas: 20,
      weight: 9,
    });
  }

  // 6. Mystery Star Segment (when count >= 9 or fills remainder up to 12)
  const extraPool: Array<Omit<DestinySegment, 'probability' | 'startAngle' | 'endAngle' | 'sweepAngle'>> = [
    {
      id: 'mystery-astral',
      kind: 'mystery',
      label: { fr: 'Mystère Astral', en: 'Astral Mystery' },
      shortLabel: { fr: 'Mystère', en: 'Mystery' },
      icon: '✨',
      colorName: 'amethyst',
      colorHex: housePalette.mystery,
      era: '2036-2046',
      bonusLunas: 30,
      weight: 6.5,
    },
    {
      id: 'bonus-mini',
      kind: 'bonus_lunas',
      label: { fr: 'Éclat +15 Lunas', en: '+15 Lunas Spark' },
      shortLabel: { fr: '+15 L', en: '+15 L' },
      icon: '⭐',
      colorName: 'gold',
      colorHex: '#a16207',
      era: '2006-2020',
      bonusLunas: 15,
      weight: 8.5,
    },
    {
      id: 'exhibit-chrono',
      kind: 'exhibit',
      label: (unseenAll[2] || exhibits[4]).shortTitle || (unseenAll[2] || exhibits[4]).title,
      shortLabel: (unseenAll[2] || exhibits[4]).shortTitle || (unseenAll[2] || exhibits[4]).title,
      icon: '🧭',
      colorName: 'emerald',
      colorHex: '#0f766e',
      room: (unseenAll[2] || exhibits[4]).room,
      exhibitId: (unseenAll[2] || exhibits[4]).id,
      era: yearToEra((unseenAll[2] || exhibits[4]).year),
      bonusLunas: 12,
      weight: 8,
    },
    {
      id: 'bonus-grand',
      kind: 'bonus_lunas',
      label: { fr: 'Trésor +40 Lunas', en: '+40 Lunas Vault' },
      shortLabel: { fr: '+40 L', en: '+40 L' },
      icon: '💎',
      colorName: 'gold',
      colorHex: '#b45309',
      era: '2036-2046',
      bonusLunas: 40,
      weight: 4.5,
    },
  ];

  let extraIdx = 0;
  while (raw.length < targetCount && extraIdx < extraPool.length) {
    raw.push(extraPool[extraIdx]);
    extraIdx += 1;
  }

  const totalWeight = raw.reduce((s, item) => s + item.weight, 0);
  let cursor = 0;
  return raw.map((item, idx) => {
    const probability = totalWeight > 0 ? item.weight / totalWeight : 1 / raw.length;
    const sweepAngle = probability * 360;
    const startAngle = cursor;
    const endAngle = idx === raw.length - 1 ? 360 : cursor + sweepAngle;
    cursor = endAngle;
    return {
      ...item,
      probability,
      startAngle,
      endAngle,
      sweepAngle: endAngle - startAngle,
    };
  });
}

export function getDestinyTargetProbability(
  bet: Pick<DestinyBet, 'kind' | 'target'>,
  segments: DestinySegment[]
): number {
  let prob = 0;
  for (const s of segments) {
    if (bet.kind === 'room' && s.room === bet.target) prob += s.probability;
    if (bet.kind === 'color' && s.colorName === bet.target) prob += s.probability;
    if (bet.kind === 'era' && s.era === bet.target) prob += s.probability;
  }
  return prob;
}

export function getDestinyMultiplierForProb(prob: number): number {
  if (prob <= 0.01) return 12;
  // Fair house-edge-adjusted multiplier (94% RTP cap 12x)
  return Math.max(1.4, Math.min(12, Number((0.94 / prob).toFixed(2))));
}

export function evaluateDestinyBet(
  bet: DestinyBet,
  winning: DestinySegment,
  segments: DestinySegment[]
): { won: boolean; payout: number; multiplier: number } {
  const prob = getDestinyTargetProbability(bet, segments);
  const multiplier = getDestinyMultiplierForProb(prob);
  const won =
    (bet.kind === 'room' && winning.room === bet.target) ||
    (bet.kind === 'color' && winning.colorName === bet.target) ||
    (bet.kind === 'era' && winning.era === bet.target);

  return {
    won,
    multiplier,
    payout: won ? Math.round(bet.stake * multiplier) : 0,
  };
}
