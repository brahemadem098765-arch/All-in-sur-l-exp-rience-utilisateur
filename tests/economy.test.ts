import { describe, expect, it } from 'vitest';
import {
  applyEarn,
  applySpend,
  canAfford,
  computeBluffPayout,
  DUPLICATE_REFUND,
  LUNAS_RULES,
} from '@/lib/economy';

describe('Lunas virtual token economy', () => {
  it('starts with an apprentice pouch and applies earn/spend safely', () => {
    let balance: number = LUNAS_RULES.INITIAL_POUCH;
    expect(balance).toBe(25);

    balance = applyEarn(balance, LUNAS_RULES.ORACLE_COMPLETE);
    expect(balance).toBe(55);

    expect(canAfford(balance, LUNAS_RULES.STANDARD_BOOSTER_COST)).toBe(true);
    const spent = applySpend(balance, LUNAS_RULES.STANDARD_BOOSTER_COST);
    expect(spent.ok).toBe(true);
    expect(spent.nextBalance).toBe(30);
  });

  it('prevents overspending or negative deductions', () => {
    expect(canAfford(10, 25)).toBe(false);
    const fail = applySpend(10, 25);
    expect(fail.ok).toBe(false);
    expect(fail.nextBalance).toBe(10);

    const neg = applySpend(10, -5);
    expect(neg.ok).toBe(false);
  });

  it('computes bluff payouts scaled by adaptive difficulty', () => {
    expect(computeBluffPayout(10, false, 3)).toBe(0);
    expect(computeBluffPayout(10, true, 1)).toBe(15);
    expect(computeBluffPayout(10, true, 2)).toBe(18);
    expect(computeBluffPayout(10, true, 3)).toBe(20);
  });

  it('defines increasing duplicate refunds by rarity', () => {
    expect(DUPLICATE_REFUND.common).toBeLessThan(DUPLICATE_REFUND.rare);
    expect(DUPLICATE_REFUND.rare).toBeLessThan(DUPLICATE_REFUND.epic);
    expect(DUPLICATE_REFUND.epic).toBeLessThan(DUPLICATE_REFUND.legendary);
  });
});
