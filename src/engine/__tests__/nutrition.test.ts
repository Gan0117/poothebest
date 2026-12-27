import { describe, expect, it } from 'vitest';
import { FOOD_STATUSES, getEffectiveFoodPrice, rollShopMenuStatuses } from '../../data/foodStatuses';
import { getBlindRevealDescription, getBristolInfo, I18N } from '../../data/i18n';
import { FOODS, FREE_PLAIN_CONGEE, SHOPS, getFoodById, getFoodsByShop } from '../../data/shops';
import { getPassiveEffectByCode, PASSIVE_EFFECTS, rollStoolPassiveEffect } from '../../data/stoolEffects';
import type { BristolType, ConsumedFood, MinigameResult, StoolColorVariant } from '../../types/game';
import {
  AF1_MAX_FULLNESS,
  BAG_SLOT_COST_RM,
  BASE_APPRAISAL_FEE,
  BASE_MAX_FULLNESS,
  STARTING_BAG_CAPACITY,
  STARTING_MONEY,
  aggregateNutrition,
  checkAf1Triggered,
  checkAf2LowFiber,
  computeFlushEarnings,
  evaluateDailyStool,
  getAppraisalFee,
  getEffectiveFullness,
  getMaxFullness,
  hasEatenCongeeToday,
} from '../nutrition';

const PERFECT_RUN: MinigameResult = {
  underSec: 0.6,
  perfectSec: 4.8,
  overSec: 0.6,
  hemorrhoidCount: 0,
  hemorrhoidTriggered: false,
  finalPerfectZoneWidth: 0.16,
};

const UNDER_RUN: MinigameResult = {
  underSec: 4.8,
  perfectSec: 1.2,
  overSec: 0,
  hemorrhoidCount: 0,
  hemorrhoidTriggered: false,
  finalPerfectZoneWidth: 0.16,
};

const HEMORRHOID_RUN: MinigameResult = {
  underSec: 0.6,
  perfectSec: 1.8,
  overSec: 3.6,
  hemorrhoidCount: 2,
  hemorrhoidTriggered: true,
  finalPerfectZoneWidth: 0.1,
};

function eat(foodId: string, statusId: ConsumedFood['statusId'] = null, mealSlot: ConsumedFood['mealSlot'] = 'lunch'): ConsumedFood {
  const food = getFoodById(foodId);
  if (!food) throw new Error(`Unknown food: ${foodId}`);
  return {
    foodId: food.id,
    shopId: food.shopId,
    statusId,
    pricePaid: getEffectiveFoodPrice(food, statusId),
    mealSlot,
  };
}

describe('shops & food catalog invariants', () => {
  it('has 6 shops each with at least 5 authentic items', () => {
    expect(SHOPS).toHaveLength(6);
    for (const shop of SHOPS) {
      expect(getFoodsByShop(shop.id).length).toBeGreaterThanOrEqual(5);
    }
    expect(FOODS.length).toBeGreaterThanOrEqual(38);
  });

  it('never leaks raw health scores or digits inside any food ingredient descriptions', () => {
    const allFoods = [...FOODS, FREE_PLAIN_CONGEE];
    for (const food of allFoods) {
      expect(food.ingredientsEn).not.toMatch(/\d/);
      expect(food.ingredientsZh).not.toMatch(/\d/);
      expect(food.ingredientsEn.toLowerCase()).not.toMatch(/health score|fiber score|hygiene score/);
    }
  });

  it('keeps FREE_PLAIN_CONGEE at RM 0.00 regardless of status multiplier', () => {
    expect(FREE_PLAIN_CONGEE.priceRm).toBe(0);
    expect(FREE_PLAIN_CONGEE.shopId).toBe('fallback');
    expect(getEffectiveFoodPrice(FREE_PLAIN_CONGEE, 'boss_special')).toBe(0);
    expect(getEffectiveFoodPrice(FREE_PLAIN_CONGEE, 'near_expiry')).toBe(0);
    expect(getFoodById('free_plain_congee')?.id).toBe('free_plain_congee');
  });

  it('applies food status pricing and deterministic daily rolls', () => {
    const rice = getFoodById('cr_roasted_chicken_rice')!;
    expect(getEffectiveFoodPrice(rice, 'near_expiry')).toBe(4.25);
    expect(getEffectiveFoodPrice(rice, 'overnight')).toBe(6.8);
    expect(Object.keys(FOOD_STATUSES)).toHaveLength(6);

    const rollA = rollShopMenuStatuses('mamak', 1, 42);
    const rollB = rollShopMenuStatuses('mamak', 1, 42);
    const rollC = rollShopMenuStatuses('mamak', 2, 42);
    expect(rollA).toEqual(rollB);
    expect(rollA).not.toEqual(rollC);
  });
});

describe('nutrition & Bristol stool engine', () => {
  it('evaluates balanced meals into Bristol Type 4 with sparkles', () => {
    const meals = [
      eat('cr_roasted_chicken_rice', 'fresh', 'breakfast'),
      eat('cr_bean_sprouts', 'fresh', 'lunch'),
      eat('sm_mineral_water', null, 'lunch'),
      eat('sm_banana', null, 'dinner'),
    ];
    const evalRes = evaluateDailyStool({
      consumedFoods: meals,
      minigameResult: PERFECT_RUN,
      prevAf2Debuff: false,
      dayNumber: 1,
      seed: 101,
    });
    expect(evalRes.bristolType).toBe(4);
    expect(evalRes.af1Triggered).toBe(false);
    expect(evalRes.af2Triggered).toBe(false);
    expect(evalRes.healthScore).toBeGreaterThanOrEqual(82);
    expect(evalRes.hasSparkles).toBe(true);
    expect(evalRes.flushBaseEarnings).toBeGreaterThan(20);
  });

  it('produces low-fiber constipation (Type 1–2 + AF2) on processed snack diet and empty day', () => {
    const snackDiet = [
      eat('sm_potato_chips', null, 'breakfast'),
      eat('sm_chocolate_biscuits', null, 'lunch'),
      eat('sm_soft_drink', null, 'dinner'),
    ];
    const snackRes = evaluateDailyStool({
      consumedFoods: snackDiet,
      minigameResult: UNDER_RUN,
      prevAf2Debuff: false,
      dayNumber: 2,
      seed: 202,
    });
    expect(snackRes.af2Triggered).toBe(true);
    expect(snackRes.bristolType).toBeLessThanOrEqual(2);
    expect(snackRes.hasFlies).toBe(true);

    const emptyRes = evaluateDailyStool({
      consumedFoods: [],
      minigameResult: PERFECT_RUN,
      prevAf2Debuff: false,
      dayNumber: 3,
      seed: 303,
    });
    expect(emptyRes.af2Triggered).toBe(true);
    expect(emptyRes.af1Triggered).toBe(false);
    expect(emptyRes.bristolType).toBeLessThanOrEqual(2);
  });

  it('triggers AF1 and Type 6–7 on near-expiry or heavy oily+spicy binge', () => {
    const spoiled = [eat('sm_cup_noodles', 'near_expiry', 'lunch')];
    expect(checkAf1Triggered(spoiled)).toBe(true);
    const spoiledRes = evaluateDailyStool({
      consumedFoods: spoiled,
      minigameResult: PERFECT_RUN,
      prevAf2Debuff: false,
      dayNumber: 4,
      seed: 404,
    });
    expect(spoiledRes.af1Triggered).toBe(true);
    expect(spoiledRes.bristolType).toBeGreaterThanOrEqual(6);

    const oilySpicyBinge = [
      eat('mamak_nasi_kandar', 'extra_spicy', 'lunch'),
      eat('mamak_mi_goreng', 'extra_oily', 'dinner'),
      eat('cf_fried_chicken', 'extra_spicy', 'dinner'),
    ];
    const bingeRes = evaluateDailyStool({
      consumedFoods: oilySpicyBinge,
      minigameResult: PERFECT_RUN,
      prevAf2Debuff: false,
      dayNumber: 5,
      seed: 505,
    });
    expect(bingeRes.af1Triggered).toBe(true);
    expect(bingeRes.bristolType).toBeGreaterThanOrEqual(6);
    expect(bingeRes.hasSteam).toBe(true);
  });

  it('maps leafy greens to green, oily meals to yellow, and spicy/hemorrhoid to red', () => {
    const greenRes = evaluateDailyStool({
      consumedFoods: [eat('cf_kangkong'), eat('jp_matcha'), eat('cf_white_rice')],
      minigameResult: PERFECT_RUN,
      prevAf2Debuff: false,
      dayNumber: 1,
      seed: 11,
    });
    expect(greenRes.colorVariant).toBe('green');

    const yellowRes = evaluateDailyStool({
      consumedFoods: [eat('w_fish_and_chips', 'extra_oily'), eat('w_carbonara')],
      minigameResult: PERFECT_RUN,
      prevAf2Debuff: false,
      dayNumber: 1,
      seed: 22,
    });
    expect(yellowRes.colorVariant).toBe('yellow');

    const redRes = evaluateDailyStool({
      consumedFoods: [eat('cr_roasted_chicken_rice'), eat('cr_bean_sprouts')],
      minigameResult: HEMORRHOID_RUN,
      prevAf2Debuff: false,
      dayNumber: 1,
      seed: 33,
    });
    expect(redRes.colorVariant).toBe('red');
    expect(redRes.hasSteam).toBe(true);
  });

  it('keeps economy constants and all passive effect modifiers exact', () => {
    expect(STARTING_MONEY).toBe(30);
    expect(STARTING_BAG_CAPACITY).toBe(5);
    expect(BAG_SLOT_COST_RM).toBe(10);
    expect(computeFlushEarnings(4, 80, 10, null)).toBeGreaterThan(
      computeFlushEarnings(4, 80, 0, null),
    );
    expect(BASE_MAX_FULLNESS).toBe(100);
    expect(AF1_MAX_FULLNESS).toBe(70);
    expect(BASE_APPRAISAL_FEE).toBe(12);

    const maxFullBuff = getPassiveEffectByCode('max_fullness_plus_10');
    expect(getMaxFullness(false, null)).toBe(100);
    expect(getMaxFullness(true, null)).toBe(70);
    expect(getMaxFullness(false, maxFullBuff)).toBe(110);
    expect(getMaxFullness(true, maxFullBuff)).toBe(80);

    const discountBuff = getPassiveEffectByCode('appraisal_discount_15pct');
    expect(getAppraisalFee(null)).toBe(12);
    expect(getAppraisalFee(discountBuff)).toBe(10.2);

    const fiberBuff = getPassiveEffectByCode('fiber_boost_10pct');
    // jp_edamame_miso (20) + jp_matcha (6) = 26 (<28 AF2 true); with +10% buff = 28.6 (AF2 false)
    const borderlineFiber = [eat('jp_edamame_miso'), eat('jp_matcha')];
    expect(aggregateNutrition(borderlineFiber, null).fiber).toBe(26);
    expect(checkAf2LowFiber(borderlineFiber, null)).toBe(true);
    expect(aggregateNutrition(borderlineFiber, fiberBuff).fiber).toBe(28.6);
    expect(checkAf2LowFiber(borderlineFiber, fiberBuff)).toBe(false);

    const shieldBuff = getPassiveEffectByCode('af1_shield');
    // sm_cup_noodles hygiene 66 + overnight (-22) = 44 -> triggers AF1 without shield (<50), safe with shield (>=38)
    const overnightNoodles = [eat('sm_cup_noodles', 'overnight')];
    expect(checkAf1Triggered(overnightNoodles, null)).toBe(true);
    expect(checkAf1Triggered(overnightNoodles, shieldBuff)).toBe(false);

    const healthBuff = getPassiveEffectByCode('health_plus_5');
    const flushBuff = getPassiveEffectByCode('flush_bonus_8pct');
    const baseMeals = [eat('cr_roasted_chicken_rice'), eat('cr_herbal_tea')];
    const baseEval = evaluateDailyStool({
      consumedFoods: baseMeals,
      minigameResult: UNDER_RUN,
      prevAf2Debuff: false,
      rankBonusPct: 0,
      dayNumber: 1,
      seed: 99,
    });
    const healthEval = evaluateDailyStool({
      consumedFoods: baseMeals,
      minigameResult: UNDER_RUN,
      prevAf2Debuff: false,
      activeEffect: healthBuff,
      rankBonusPct: 0,
      dayNumber: 1,
      seed: 99,
    });
    const flushEval = evaluateDailyStool({
      consumedFoods: baseMeals,
      minigameResult: UNDER_RUN,
      prevAf2Debuff: false,
      activeEffect: flushBuff,
      rankBonusPct: 10,
      dayNumber: 1,
      seed: 99,
    });

    expect(healthEval.healthScore).toBe(Math.min(100, baseEval.healthScore + 5));
    expect(flushEval.flushBaseEarnings).toBeGreaterThan(baseEval.flushBaseEarnings);
    expect(getEffectiveFullness([eat('mamak_roti_canai', 'extra_oily')])).toBe(38);
  });

  it('enforces max 1 free plain congee per day, stricter Type 4 gating, and blind reveal copy', () => {
    expect(hasEatenCongeeToday([])).toBe(false);
    expect(hasEatenCongeeToday([eat('free_plain_congee')])).toBe(true);

    // Casual light meal or lone congee must NOT reach Type 4 or score >= 75.
    const loneCongee = evaluateDailyStool({
      consumedFoods: [eat('free_plain_congee', null, 'breakfast')],
      minigameResult: PERFECT_RUN,
      prevAf2Debuff: false,
      dayNumber: 1,
      seed: 1,
    });
    expect(loneCongee.bristolType).not.toBe(4);
    expect(loneCongee.healthScore).toBeLessThan(75);

    const casualMamak = evaluateDailyStool({
      consumedFoods: [eat('mamak_roti_canai', null, 'breakfast'), eat('mamak_milo_ais', null, 'lunch')],
      minigameResult: PERFECT_RUN,
      prevAf2Debuff: false,
      dayNumber: 1,
      seed: 2,
    });
    expect(casualMamak.bristolType).not.toBe(4);
    expect(casualMamak.healthScore).toBeLessThan(75);

    // Blind reveal one-liner never leaks digits, Bristol numbers, or grade/tier terms.
    const types: BristolType[] = [1, 2, 3, 4, 5, 6, 7];
    const colors: StoolColorVariant[] = ['brown', 'green', 'yellow', 'pale', 'red', 'dark'];
    for (const t of types) {
      for (const c of colors) {
        const desc = getBlindRevealDescription(t, c, t >= 6, t === 1);
        expect(desc.en).not.toMatch(/\d/);
        expect(desc.zh).not.toMatch(/\d/);
        expect(desc.en.toLowerCase()).not.toMatch(/bristol|poor|suboptimal|good|gold standard|critical|score/);
        expect(desc.zh).not.toMatch(/布里斯托|偏弱|一般|良好|黄金巅峰|危急|健康分|级/);
      }
    }
  });

  it('never leaks internal AF1/AF2 requirement codes or awkward day phrasing in player copy', () => {
    const collectStrings = (value: unknown, acc: string[] = []): string[] => {
      if (typeof value === 'string') {
        acc.push(value);
      } else if (Array.isArray(value)) {
        for (const item of value) collectStrings(item, acc);
      } else if (value && typeof value === 'object') {
        for (const v of Object.values(value)) collectStrings(v, acc);
      }
      return acc;
    };

    const allCopy = [
      ...collectStrings(I18N.en),
      ...collectStrings(I18N.zh),
      ...collectStrings(PASSIVE_EFFECTS),
      ...([1, 2, 3, 4, 5, 6, 7] as BristolType[]).flatMap((t) => collectStrings(getBristolInfo(t))),
    ];

    for (const line of allCopy) {
      expect(line).not.toMatch(/\bAF[12]\b/i);
      expect(line).not.toContain('第几天');
    }
  });

  it('produces deterministic passive effect rolls and valid Bristol metadata', () => {
    const p1 = rollStoolPassiveEffect(4, 92, 'brown', 777);
    const p2 = rollStoolPassiveEffect(4, 92, 'brown', 777);
    expect(p1).toEqual(p2);
    expect(getBristolInfo(4).tierEn).toBe('Gold Standard');
  });
});
