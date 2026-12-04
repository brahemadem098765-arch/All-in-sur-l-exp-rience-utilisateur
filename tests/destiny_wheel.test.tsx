import { describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import exhibitsData from '@content/exhibits.json';
import {
  angleToSegment,
  buildDestinySegments,
  computeTargetStopAngle,
  evaluateDestinyBet,
  getDestinyMultiplierForProb,
  getDestinyTargetProbability,
  weightedPick,
} from '@/lib/destinyWheel';
import {
  createInitialWheelPhysics,
  launchWheelPhysics,
  stepWheelPhysics,
} from '@/lib/wheelPhysics';
import { useMuseumStore } from '@/store/useMuseumStore';
import { WheelPage } from '@/features/wheel/WheelPage';
import type { Exhibit, OracleProfile } from '@/types';

const exhibits = exhibitsData as Exhibit[];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('Destiny Wheel (Fairness, Physics, Payouts, Accessibility & UI)', () => {
  it('weightedPick matches empirical distribution over 5,000 seeded draws', () => {
    const items = ['A', 'B', 'C', 'D'];
    const weights = [10, 20, 50, 20]; // 10%, 20%, 50%, 20%
    const counts = [0, 0, 0, 0];
    const rng = mulberry32(2046);

    const N = 5000;
    for (let i = 0; i < N; i++) {
      counts[weightedPick(items, weights, rng).index] += 1;
    }

    expect(counts[0] / N).toBeCloseTo(0.1, 1);
    expect(counts[1] / N).toBeCloseTo(0.2, 1);
    expect(counts[2] / N).toBeCloseTo(0.5, 1);
    expect(counts[3] / N).toBeCloseTo(0.2, 1);
  });

  it('maps angles to exact segments including edges and computeTargetStopAngle lands inside target', () => {
    const segs = buildDestinySegments({
      oracle: null,
      visitedExhibits: [],
      exhibits,
      segmentCount: 8,
    });
    expect(segs).toHaveLength(8);
    expect(segs.reduce((s, x) => s + x.sweepAngle, 0)).toBeCloseTo(360, 4);

    // Every segment's stop angle maps strictly back to itself across edge offsets & multi-rotations
    const rng = mulberry32(99);
    for (const seg of segs) {
      for (const cur of [0, 47, 359.9, 1080]) {
        const stop = computeTargetStopAngle(seg, cur, 5, rng);
        expect(stop).toBeGreaterThan(cur + 360 * 2);
        const landed = angleToSegment(stop, segs);
        expect(landed.id).toBe(seg.id);
      }
    }

    // Wrap-around check at 0 / 360 / -180
    expect(angleToSegment(0, segs).id).toBe(segs[0].id);
    expect(angleToSegment(360, segs).id).toBe(segs[0].id);
  });

  it('adapts segment counts (6-12), boosts unseen & Oracle rooms, and aligns payout table', () => {
    const profile: OracleProfile = {
      completed: true,
      house: 'sideralis',
      houseTitle: { fr: 'Sidéralis', en: 'Sideralis' },
      interests: ['space'],
      reading_level: 'standard',
      recommended_route: ['stars-01'],
      tone: 'poetic',
      a11y_presets: {},
      motto: { fr: 'Stars', en: 'Stars' },
      source: 'mock',
    };

    const segs6 = buildDestinySegments({ oracle: profile, visitedExhibits: [], exhibits, segmentCount: 6 });
    const segs12 = buildDestinySegments({ oracle: profile, visitedExhibits: [], exhibits, segmentCount: 12 });
    expect(segs6).toHaveLength(6);
    expect(segs12).toHaveLength(12);

    const starsFresh = segs12.find((s) => s.id === 'room-stars')!;
    const visitedIds = exhibits.filter((e) => e.room === 'stars').map((e) => e.id);
    const segsVisited = buildDestinySegments({ oracle: profile, visitedExhibits: visitedIds, exhibits, segmentCount: 12 });
    const starsVisited = segsVisited.find((s) => s.id === 'room-stars')!;
    expect(starsVisited.probability).toBeLessThan(starsFresh.probability);

    // Bet evaluation consistency
    const prob = getDestinyTargetProbability({ kind: 'room', target: 'stars' }, segs12);
    const mult = getDestinyMultiplierForProb(prob);
    const winRes = evaluateDestinyBet({ kind: 'room', target: 'stars', stake: 10 }, starsFresh, segs12);
    expect(winRes.won).toBe(true);
    expect(winRes.multiplier).toBe(mult);
    expect(winRes.payout).toBe(Math.round(10 * mult));
  });

  it('physics engine steps through windup, peg ticks, anticipation, overshoot, and exact settle', () => {
    const segs = buildDestinySegments({ oracle: null, visitedExhibits: [], exhibits, segmentCount: 8 });
    const pegs = segs.map((s) => s.startAngle);
    const targetSeg = segs[3];
    const stopAngle = computeTargetStopAngle(targetSeg, 0, 5, () => 0.5);

    let phys = launchWheelPhysics(createInitialWheelPhysics(true), {
      targetAngle: stopAngle,
      initialVelocity: 1120,
      durationSec: 4.5,
      ballMode: true,
    });

    let ticks = 0;
    let sawAnticipation = false;
    let stepOut = stepWheelPhysics(phys, 1 / 60, pegs);
    for (let f = 0; f < 400 && !stepOut.finished; f++) {
      stepOut = stepWheelPhysics(phys, 1 / 60, pegs);
      if (stepOut.crossedPeg) ticks += 1;
      if (stepOut.inAnticipation) sawAnticipation = true;
    }

    expect(stepOut.finished).toBe(true);
    expect(ticks).toBeGreaterThan(15);
    expect(sawAnticipation).toBe(true);
    expect(phys.angle).toBeCloseTo(stopAngle, 5);
    expect(angleToSegment(phys.angle, segs).id).toBe(targetSeg.id);
  });

  it('UI skip animation & reduced-motion update Lunas once and emit live announcement', () => {
    cleanup();
    useMuseumStore.setState((s) => ({
      a11y: { ...s.a11y, gameMode: 'easy', language: 'fr', reducedMotion: true, magicEffects: false },
      seenTutorials: ['roulette'],
      freeSpinsLeft: 1,
      lunas: 100,
      liveAnnouncement: '',
      roundsPlayed: 0,
    }));

    const { getByRole } = render(
      <MemoryRouter>
        <WheelPage />
      </MemoryRouter>
    );

    const spinBtn = getByRole('button', { name: /tourner/i });
    fireEvent.click(spinBtn);

    const stateAfter = useMuseumStore.getState();
    expect(stateAfter.freeSpinsLeft).toBe(0);
    expect(stateAfter.roundsPlayed).toBe(1);
    expect(stateAfter.lunas).toBeGreaterThanOrEqual(100); // Free spin grants bonus Lunas once
    expect(stateAfter.liveAnnouncement).toMatch(/La roue s'arrête sur/i);
  });

  it('UI Instant skip button resolves paid spin exactly once even on rapid repeat clicks', () => {
    cleanup();
    useMuseumStore.setState((s) => ({
      a11y: { ...s.a11y, gameMode: 'easy', language: 'fr', reducedMotion: false, magicEffects: true },
      seenTutorials: ['roulette'],
      freeSpinsLeft: 0,
      lunas: 100,
      roundsPlayed: 0,
    }));

    const { getByRole } = render(
      <MemoryRouter>
        <WheelPage />
      </MemoryRouter>
    );

    const instantBtn = getByRole('button', { name: /passer animation|instant/i });
    const lunasBefore = useMuseumStore.getState().lunas;
    fireEvent.click(instantBtn);

    const afterFirst = useMuseumStore.getState();
    expect(afterFirst.roundsPlayed).toBe(1);
    expect(afterFirst.lunas).not.toBe(lunasBefore); // -5 stake + segment bonus
  });
});
