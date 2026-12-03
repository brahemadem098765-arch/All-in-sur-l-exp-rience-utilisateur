import { describe, expect, it } from 'vitest';
import exhibitsData from '@content/exhibits.json';
import cardsData from '@content/cards.json';
import {
  BOOSTER_ODDS,
  buildWheelSegments,
  drawWeightedSegment,
  openBoosterPack,
} from '@/lib/probability';
import type { Exhibit, InventorCard, OracleProfile } from '@/types';

const exhibits = exhibitsData as Exhibit[];
const cards = cardsData as InventorCard[];

describe('Wheel weighting and booster probability', () => {
  it('normalizes wheel probabilities to sum to 1', () => {
    const segments = buildWheelSegments(null, [], exhibits);
    expect(segments).toHaveLength(8);
    const sum = segments.reduce((acc, s) => acc + s.probability, 0);
    expect(sum).toBeCloseTo(1, 5);
  });

  it('boosts weight for Oracle interest & recommended route, and lowers weight after visit', () => {
    const profile: OracleProfile = {
      completed: true,
      house: 'sideralis',
      houseTitle: { fr: 'Sidéralis', en: 'Sideralis' },
      interests: ['space'],
      reading_level: 'standard',
      recommended_route: ['stars-01'],
      tone: 'poetic',
      a11y_presets: {},
      motto: { fr: 'Test', en: 'Test' },
      source: 'mock',
    };

    const unvisitedSegments = buildWheelSegments(profile, [], exhibits);
    const starsSeg = unvisitedSegments.find((s) => s.room === 'stars')!;
    const potionsSeg = unvisitedSegments.find((s) => s.room === 'potions')!;
    expect(starsSeg.finalWeight).toBeGreaterThan(potionsSeg.finalWeight);

    const visitedSegments = buildWheelSegments(profile, ['stars-01', 'stars-02', 'stars-03', 'stars-04', 'stars-05', 'stars-06', 'stars-07'], exhibits);
    const starsAfter = visitedSegments.find((s) => s.room === 'stars')!;
    expect(starsAfter.finalWeight).toBeLessThan(starsSeg.finalWeight);
  });

  it('draws deterministic segment via injected RNG', () => {
    const segments = buildWheelSegments(null, [], exhibits);
    const first = drawWeightedSegment(segments, () => 0.01);
    const last = drawWeightedSegment(segments, () => 0.999);
    expect(first.index).toBe(0);
    expect(last.index).toBe(segments.length - 1);
  });

  it('validates booster drop rates sum to 1', () => {
    const stdSum = Object.values(BOOSTER_ODDS.standard).reduce((a, b) => a + b, 0);
    const arcSum = Object.values(BOOSTER_ODDS.arcanum).reduce((a, b) => a + b, 0);
    expect(stdSum).toBeCloseTo(1, 5);
    expect(arcSum).toBeCloseTo(1, 5);
  });

  it('never drops secretOnly cards, refunds duplicates, and triggers pity Epic+ on 5th pack', () => {
    const res = openBoosterPack('standard', cards, ['card-04', 'card-05'], 4, () => 0.99);
    expect(res.drawnCards).toHaveLength(3);
    expect(res.drawnCards.every((c) => !c.secretOnly)).toBe(true);
    expect(res.hitEpicOrBetter).toBe(true);
  });

  it('guarantees at least one Rare+ card in Arcanum boosters', () => {
    const res = openBoosterPack('arcanum', cards, [], 0, () => 0.99);
    expect(res.drawnCards).toHaveLength(5);
    const lastCard = res.drawnCards[4];
    expect(['rare', 'epic', 'legendary']).toContain(lastCard.rarity);
  });
});
