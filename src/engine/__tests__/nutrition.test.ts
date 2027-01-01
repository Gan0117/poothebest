import { describe, expect, it } from 'vitest';
import { FOOD_STATUSES, getEffectiveFoodPrice, rollShopMenuStatuses } from '../../data/foodStatuses';
import {
  BLIND_COLOR_DESCRIPTORS,
  BLIND_FX_ENDINGS,
  BLIND_SHAPE_DESCRIPTIONS,
  getBlindRevealDescription,
  getBristolInfo,
  I18N,
} from '../../data/i18n';
import { FOODS, FREE_PLAIN_CONGEE, SHOPS, getFoodById, getFoodsByShop } from '../../data/shops';
import { getPassiveEffectByCode, PASSIVE_EFFECTS, rollStoolPassiveEffect } from '../../data/stoolEffects';
import {
  pickStoolCritique,
  resolveStoolArchetype,
  STOOL_ARCHETYPES,
  STOOL_CRITIQUES,
} from '../../data/stoolStatuses';
import {
  DEFAULT_OWNED_COSMETICS,
  getTotalCosmeticCost,
  getUnownedCosmeticsForConfig,
  normalizeOwnedCosmetics,
  WARDROBE_CATALOG,
} from '../../data/wardrobeCatalog';
import type { BristolType, ConsumedFood, MinigameResult, StoolArchetypeId, StoolColorVariant } from '../../types/game';
import {
  AF1_MAX_FULLNESS,
  APPRAISER_BUYBACK_PRICE_RM,
  BAG_SLOT_COST_RM,
  BASE_APPRAISAL_FEE,
  BASE_MAX_FULLNESS,
  OVER_EAT_BASE_THRESHOLD,
  OVER_EAT_PENALTY_RM,
  STARTING_BAG_CAPACITY,
  STARTING_MONEY,
  UNDER_EAT_PENALTY_RM,
  UNDER_EAT_THRESHOLD,
  aggregateNutrition,
  canGoToToilet,
  checkAf1Triggered,
  checkAf2LowFiber,
  computeSellAppraisedEarnings,
  getFullnessPenalty,
  computeFlushEarnings,
  computeStoolMetrics,
  evaluateDailyStool,
  getAppraisalFee,
  getEffectiveFullness,
  getMaxFullness,
  getMinToiletFullness,
  getPoorStreakPenaltyPct,
  getScoreTier,
  hasEatenCongeeToday,
  isHealthyStool,
  isPoorStool,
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
    expect(FOODS.length).toBeGreaterThanOrEqual(52);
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

    expect(healthEval.healthScore).toBe(baseEval.healthScore + 5);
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
  });

  it('supports uncapped >100 scoring with diversity/veggie combos, repeat penalty, and healthy streak', () => {
    const tourMeals = [
      eat('cr_roasted_chicken_rice', 'fresh', 'breakfast'),
      eat('mamak_rojak_buah', 'fresh', 'lunch'),
      eat('sm_roasted_seaweed', 'fresh', 'lunch'),
      eat('jp_matcha', 'fresh', 'dinner'),
    ];
    const baseTour = evaluateDailyStool({
      consumedFoods: tourMeals,
      minigameResult: {
        underSec: 0.2,
        perfectSec: 5.6,
        overSec: 0.2,
        hemorrhoidCount: 0,
        hemorrhoidTriggered: false,
        finalPerfectZoneWidth: 0.16,
      },
      prevAf2Debuff: false,
      healthyStoolStreak: 0,
      dayNumber: 3,
      seed: 77,
    });
    expect(baseTour.bristolType).toBe(4);
    expect(baseTour.healthScore).toBeGreaterThan(100);
    expect(baseTour.scoreBreakdown?.some((c) => c.id === 'tour')).toBe(true);
    expect(baseTour.scoreBreakdown?.some((c) => c.id === 'plate')).toBe(true);
    expect(baseTour.scoreBreakdown?.some((c) => c.id === 'veggie')).toBe(true);

    // Healthy streak pushes score well past 150+ with no ceiling
    const streakTour = evaluateDailyStool({
      consumedFoods: tourMeals,
      minigameResult: {
        underSec: 0.2,
        perfectSec: 5.6,
        overSec: 0.2,
        hemorrhoidCount: 0,
        hemorrhoidTriggered: false,
        finalPerfectZoneWidth: 0.16,
      },
      prevAf2Debuff: false,
      healthyStoolStreak: 5,
      dayNumber: 8,
      seed: 77,
    });
    expect(streakTour.healthScore).toBe(baseTour.healthScore + 25);
    expect(getScoreTier(streakTour.healthScore).code).toMatch(/SS|SSS|MYTHIC/);
    expect(isHealthyStool(baseTour.bristolType, baseTour.healthScore, baseTour.af1Triggered, baseTour.af2Triggered)).toBe(true);

    // Repeat-dish penalty applies when ordering the exact same item twice
    const dupEval = evaluateDailyStool({
      consumedFoods: [eat('cf_white_rice'), eat('cf_white_rice')],
      minigameResult: PERFECT_RUN,
      prevAf2Debuff: false,
      dayNumber: 1,
      seed: 12,
    });
    expect(dupEval.scoreBreakdown?.some((c) => c.id === 'repeat' && c.delta === -8)).toBe(true);
  });

  it('keeps blind descriptions unique', () => {
    const allShapes = Object.values(BLIND_SHAPE_DESCRIPTIONS).flat();
    const allColors = Object.values(BLIND_COLOR_DESCRIPTORS).flat();
    const allFx = Object.values(BLIND_FX_ENDINGS).flat();
    expect(allShapes.length).toBeGreaterThanOrEqual(15);
    expect(allColors.length).toBeGreaterThanOrEqual(15);
    expect(allFx.length).toBeGreaterThanOrEqual(15);
    expect(new Set(allShapes.map((x) => x.en)).size).toBe(allShapes.length);
    expect(new Set(allShapes.map((x) => x.zh)).size).toBe(allShapes.length);
    expect(new Set(allColors.map((x) => x.en)).size).toBe(allColors.length);
    expect(new Set(allColors.map((x) => x.zh)).size).toBe(allColors.length);
    expect(new Set(allFx.map((x) => x.en)).size).toBe(allFx.length);
    expect(new Set(allFx.map((x) => x.zh)).size).toBe(allFx.length);

    // Blind reveal one-liner never leaks digits, Bristol numbers, or grade/tier terms across all seeds.
    const types: BristolType[] = [1, 2, 3, 4, 5, 6, 7];
    const colors: StoolColorVariant[] = ['brown', 'green', 'yellow', 'pale', 'red', 'dark'];
    for (const t of types) {
      for (const c of colors) {
        for (let seed = 0; seed < 5; seed++) {
          const desc = getBlindRevealDescription(t, c, t >= 6, t === 1, seed);
          expect(desc.en).not.toMatch(/\d/);
          expect(desc.zh).not.toMatch(/\d/);
          expect(desc.en.toLowerCase()).not.toMatch(/bristol|poor|suboptimal|good|gold standard|critical|score/);
          expect(desc.zh).not.toMatch(/布里斯托|偏弱|一般|良好|黄金巅峰|危急|健康分|级/);
          expect(desc.en).not.toMatch(/\bAF[12]\b/i);
          expect(desc.zh).not.toContain('第几天');
        }
      }
    }

    // Consecutive seeds rotate across distinct descriptions.
    const d0 = getBlindRevealDescription(4, 'brown', false, false, 0);
    const d1 = getBlindRevealDescription(4, 'brown', false, false, 1);
    const d2 = getBlindRevealDescription(4, 'brown', false, false, 2);
    expect(d0.zh).not.toBe(d1.zh);
    expect(d1.zh).not.toBe(d2.zh);
    expect(d0.en).not.toBe(d1.en);
    expect(d1.en).not.toBe(d2.en);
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

describe('stool status archetypes & appraiser critiques', () => {
  it('defines 20 archetypes (>=15) and 40 unique critiques (>=30) with at least 2 per archetype', () => {
    const archetypeIds = Object.keys(STOOL_ARCHETYPES) as StoolArchetypeId[];
    expect(archetypeIds.length).toBe(20);
    expect(archetypeIds.length).toBeGreaterThanOrEqual(15);

    expect(STOOL_CRITIQUES.length).toBe(40);
    expect(STOOL_CRITIQUES.length).toBeGreaterThanOrEqual(30);

    const uniqueEn = new Set(STOOL_CRITIQUES.map((c) => c.en));
    const uniqueZh = new Set(STOOL_CRITIQUES.map((c) => c.zh));
    const uniqueIds = new Set(STOOL_CRITIQUES.map((c) => c.id));
    expect(uniqueEn.size).toBe(STOOL_CRITIQUES.length);
    expect(uniqueZh.size).toBe(STOOL_CRITIQUES.length);
    expect(uniqueIds.size).toBe(STOOL_CRITIQUES.length);

    for (const id of archetypeIds) {
      const count = STOOL_CRITIQUES.filter((c) => c.archetypeId === id).length;
      expect(count).toBeGreaterThanOrEqual(2);
    }
  });

  it('respects database string length limits and player-facing copy hygiene', () => {
    for (const archetype of Object.values(STOOL_ARCHETYPES)) {
      expect(archetype.nameEn.length).toBeLessThanOrEqual(60);
      expect(archetype.nameZh.length).toBeLessThanOrEqual(60);
      const strings = [
        archetype.badgeEn,
        archetype.badgeZh,
        archetype.nameEn,
        archetype.nameZh,
        archetype.taglineEn,
        archetype.taglineZh,
      ];
      for (const s of strings) {
        expect(s).not.toMatch(/\bAF[12]\b/i);
        expect(s).not.toContain('第几天');
        expect(s.toLowerCase()).not.toContain('bosskira');
        expect(s.toLowerCase()).not.toContain('zykco');
      }
    }

    for (const critique of STOOL_CRITIQUES) {
      expect(critique.en.length).toBeLessThanOrEqual(500);
      expect(critique.zh.length).toBeLessThanOrEqual(500);
      for (const s of [critique.en, critique.zh]) {
        expect(s).not.toMatch(/\bAF[12]\b/i);
        expect(s).not.toContain('第几天');
        expect(s.toLowerCase()).not.toContain('bosskira');
        expect(s.toLowerCase()).not.toContain('zykco');
      }
    }
  });

  it('reaches all 20 distinct stool archetypes across representative inputs', () => {
    const cases: Array<[StoolArchetypeId, Parameters<typeof resolveStoolArchetype>[0]]> = [
      ['golden_imperial', { bristolType: 4, colorVariant: 'brown', healthScore: 90, af1Triggered: false, af2Triggered: false }],
      ['velvet_classic', { bristolType: 4, colorVariant: 'brown', healthScore: 76, af1Triggered: false, af2Triggered: false }],
      ['matcha_zen', { bristolType: 3, colorVariant: 'green', healthScore: 72, af1Triggered: false, af2Triggered: false }],
      ['kangkong_tornado', { bristolType: 6, colorVariant: 'green', healthScore: 30, af1Triggered: true, af2Triggered: false }],
      ['boba_ammo', { bristolType: 1, colorVariant: 'brown', healthScore: 18, af1Triggered: false, af2Triggered: true }],
      ['chili_boba', { bristolType: 1, colorVariant: 'red', healthScore: 12, af1Triggered: false, af2Triggered: true, hemorrhoidTriggered: true }],
      ['dino_fossil', { bristolType: 2, colorVariant: 'brown', healthScore: 32, af1Triggered: false, af2Triggered: true }],
      ['desert_baguette', { bristolType: 3, colorVariant: 'brown', healthScore: 58, af1Triggered: false, af2Triggered: false }],
      ['buttery_slip', { bristolType: 5, colorVariant: 'yellow', healthScore: 46, af1Triggered: false, af2Triggered: false }],
      ['grease_avalanche', { bristolType: 6, colorVariant: 'yellow', healthScore: 22, af1Triggered: true, af2Triggered: false }],
      ['mochi_squad', { bristolType: 5, colorVariant: 'brown', healthScore: 54, af1Triggered: false, af2Triggered: false }],
      ['ghost_latte', { bristolType: 3, colorVariant: 'pale', healthScore: 48, af1Triggered: false, af2Triggered: false }],
      ['midnight_jazz', { bristolType: 3, colorVariant: 'dark', healthScore: 50, af1Triggered: false, af2Triggered: false }],
      ['cili_inferno', { bristolType: 5, colorVariant: 'red', healthScore: 40, af1Triggered: false, af2Triggered: false }],
      ['sambal_tsunami', { bristolType: 7, colorVariant: 'red', healthScore: 8, af1Triggered: true, af2Triggered: false }],
      ['bargain_chaos', { bristolType: 6, colorVariant: 'brown', healthScore: 18, af1Triggered: true, af2Triggered: false, mealsSummary: [eat('sm_cup_noodles', 'near_expiry')] }],
      ['congee_halo', { bristolType: 3, colorVariant: 'brown', healthScore: 55, af1Triggered: false, af2Triggered: true, mealsSummary: [eat('free_plain_congee')] }],
      ['hemorrhoid_warrior', { bristolType: 4, colorVariant: 'brown', healthScore: 55, af1Triggered: false, af2Triggered: false, hemorrhoidCount: 2, hemorrhoidTriggered: true }],
      ['protein_brick', { bristolType: 2, colorVariant: 'brown', healthScore: 34, af1Triggered: false, af2Triggered: true, metrics: { fiberIndex: 20, proteinDensity: 90, hydrationLevel: 30, oiliness: 40, spiciness: 10, hardness: 88 } }],
      ['fiber_monument', { bristolType: 3, colorVariant: 'green', healthScore: 76, af1Triggered: false, af2Triggered: false, metrics: { fiberIndex: 92, proteinDensity: 35, hydrationLevel: 72, oiliness: 18, spiciness: 10, hardness: 60 } }],
    ];

    const seen = new Set<StoolArchetypeId>();
    for (const [expected, input] of cases) {
      const result = resolveStoolArchetype(input);
      expect(result.id).toBe(expected);
      seen.add(result.id);
    }
    expect(seen.size).toBe(20);
  });

  it('gives every food distinct protein and quantifies meat firmness vs veggie fiber', () => {
    for (const food of [...FOODS, FREE_PLAIN_CONGEE]) {
      expect(Number.isFinite(food.nutrition.protein)).toBe(true);
      expect(food.nutrition.protein).toBeGreaterThanOrEqual(0);
    }

    const meatHeavy = evaluateDailyStool({
      consumedFoods: [eat('mamak_ayam_tandoori'), eat('cr_siew_yoke_rice'), eat('cf_fried_chicken')],
      minigameResult: PERFECT_RUN,
      prevAf2Debuff: false,
      dayNumber: 1,
      seed: 7,
    });
    const veggieHydrated = evaluateDailyStool({
      consumedFoods: [eat('cf_kangkong'), eat('w_caesar_salad'), eat('sm_mineral_water')],
      minigameResult: PERFECT_RUN,
      prevAf2Debuff: false,
      dayNumber: 1,
      seed: 7,
    });

    expect(meatHeavy.metrics.proteinDensity).toBeGreaterThan(75);
    expect(veggieHydrated.metrics.fiberIndex).toBeGreaterThan(80);
    expect(meatHeavy.metrics.hardness).toBeGreaterThan(veggieHydrated.metrics.hardness);
    expect(meatHeavy.critiqueZh).toContain('蛋白');
    expect(veggieHydrated.critiqueZh).toContain('纤维');

    const brickCheck = computeStoolMetrics(
      aggregateNutrition([eat('mamak_ayam_tandoori'), eat('cr_siew_yoke_rice'), eat('cf_fried_chicken')]),
      2,
    );
    expect(brickCheck.hardness).toBeGreaterThanOrEqual(80);
  });

  it('picks critiques deterministically and cycles across variants for consecutive seeds', () => {
    const a1 = pickStoolCritique('golden_imperial', 10);
    const a2 = pickStoolCritique('golden_imperial', 10);
    const b = pickStoolCritique('golden_imperial', 11);
    expect(a1).toEqual(a2);
    expect(a1.id).not.toBe(b.id);
    expect(a1.archetypeId).toBe('golden_imperial');
    expect(b.archetypeId).toBe('golden_imperial');
  });

  it('enforces >=30% minimum toilet fullness and progressive poor-stool streak penalty', () => {
    expect(getMinToiletFullness(100)).toBe(30);
    expect(canGoToToilet(29, 100)).toBe(false);
    expect(canGoToToilet(30, 100)).toBe(true);
    expect(getMinToiletFullness(70)).toBe(21);
    expect(canGoToToilet(20, 70)).toBe(false);
    expect(canGoToToilet(21, 70)).toBe(true);
    // Free plain congee (+35) always unlocks toilet even with Roomy Belly +10 (max 110 -> need 33).
    expect(canGoToToilet(35, 110)).toBe(true);

    expect(isPoorStool(1, 30)).toBe(true);
    expect(isPoorStool(6, 20)).toBe(true);
    expect(isPoorStool(3, 49)).toBe(true);
    expect(isPoorStool(3, 50)).toBe(false);
    expect(isPoorStool(4, 90)).toBe(false);

    expect(getPoorStreakPenaltyPct(0)).toBe(0);
    expect(getPoorStreakPenaltyPct(1)).toBe(20);
    expect(getPoorStreakPenaltyPct(2)).toBe(35);
    expect(getPoorStreakPenaltyPct(3)).toBe(50);
    expect(getPoorStreakPenaltyPct(4)).toBe(65);
    expect(getPoorStreakPenaltyPct(5)).toBe(75);
    expect(getPoorStreakPenaltyPct(10)).toBe(75);

    // Poor stools shrink progressively; healthy Type 4 stools receive zero penalty.
    const s0 = computeFlushEarnings(1, 20, 0, null, 0);
    const s1 = computeFlushEarnings(1, 20, 0, null, 1);
    const s2 = computeFlushEarnings(1, 20, 0, null, 2);
    const s3 = computeFlushEarnings(1, 20, 0, null, 3);
    const s5 = computeFlushEarnings(1, 20, 0, null, 5);
    expect(s1).toBeLessThan(s0);
    expect(s2).toBeLessThan(s1);
    expect(s3).toBeLessThan(s2);
    expect(s5).toBeLessThan(s3);

    expect(computeFlushEarnings(4, 85, 0, null, 5)).toBe(computeFlushEarnings(4, 85, 0, null, 0));
  });

  it('computes appraiser buyback at flat RM 5 and validates wardrobe catalog helpers', () => {
    expect(APPRAISER_BUYBACK_PRICE_RM).toBe(5);
    expect(computeSellAppraisedEarnings()).toBe(5);

    // 25 unique catalog items (6 tops, 4 bottoms, 8 acc, 4 gear, 3 shoes)
    expect(WARDROBE_CATALOG.length).toBe(25);
    expect(new Set(WARDROBE_CATALOG.map((i) => i.id)).size).toBe(25);

    // Grandfathers currently equipped legacy items into owned list
    const owned = normalizeOwnedCosmetics(
      undefined,
      {
        hairStyle: 'short',
        hairColor: '#2B1B12',
        topStyle: 'batik',
        topColor: '#00B894',
        bottomStyle: 'sarong',
        bottomColor: '#3A4F7A',
        accessory: 'songkok',
        gear: 'none',
        shoeStyle: 'sandals',
        shoeColor: '#3A2416',
      },
      'male',
    );
    expect(owned).toContain('top:batik');
    expect(owned).toContain('bottom:sarong');
    expect(owned).toContain('acc:songkok');
    expect(owned).toContain('shoe:sandals');
    for (const defId of DEFAULT_OWNED_COSMETICS) {
      expect(owned).toContain(defId);
    }

    // Detects unowned items & computes exact RM total
    const unowned = getUnownedCosmeticsForConfig(
      {
        hairStyle: 'short',
        hairColor: '#2B1B12',
        topStyle: 'hoodie',
        topColor: '#00B894',
        bottomStyle: 'shorts',
        bottomColor: '#3A4F7A',
        accessory: 'cap',
        gear: 'scarf',
        shoeStyle: 'sneakers',
        shoeColor: '#3A2416',
      },
      'male',
      DEFAULT_OWNED_COSMETICS,
    );
    expect(unowned.map((i) => i.id).sort()).toEqual(['acc:cap', 'gear:scarf', 'top:hoodie']);
    expect(getTotalCosmeticCost(unowned)).toBe(18 + 10 + 15);
  });

  it('computes overeat (-RM10) and undereat (-RM6) fullness penalties with AF1 and Roomy Belly handling', () => {
    expect(UNDER_EAT_THRESHOLD).toBe(50);
    expect(UNDER_EAT_PENALTY_RM).toBe(6);
    expect(OVER_EAT_BASE_THRESHOLD).toBe(100);
    expect(OVER_EAT_PENALTY_RM).toBe(10);

    // Normal day (maxFullness = 100)
    expect(getFullnessPenalty(35, 100, false)).toEqual({
      kind: 'undereat',
      amountRm: 6,
      fullness: 35,
      threshold: 50,
    });
    expect(getFullnessPenalty(49, 100, false).kind).toBe('undereat');
    expect(getFullnessPenalty(50, 100, false).kind).toBe('none');
    expect(getFullnessPenalty(100, 100, false).kind).toBe('none');
    expect(getFullnessPenalty(101, 100, false)).toEqual({
      kind: 'overeat',
      amountRm: 10,
      fullness: 101,
      threshold: 100,
    });

    // AF1 emergency exempts undereat snack penalty
    expect(getFullnessPenalty(20, 100, true).kind).toBe('none');

    // Roomy Belly +10 raises overeat ceiling to 110
    expect(getFullnessPenalty(105, 110, false).kind).toBe('none');
    expect(getFullnessPenalty(111, 110, false)).toEqual({
      kind: 'overeat',
      amountRm: 10,
      fullness: 111,
      threshold: 110,
    });
  });
});
