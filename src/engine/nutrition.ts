import type {
  BristolType,
  ConsumedFood,
  MinigameResult,
  NutritionProfile,
  StoolColorVariant,
  StoolEvaluation,
  StoolMetrics,
  StoolPassiveEffect,
} from '../types/game';
import { FOOD_STATUSES } from '../data/foodStatuses';
import { getFoodById } from '../data/shops';
import { rollStoolPassiveEffect } from '../data/stoolEffects';
import { pickStoolCritique, resolveStoolArchetype } from '../data/stoolStatuses';
import { TOTAL_DURATION_SEC } from './toiletGauge';

export const BASE_MAX_FULLNESS = 100;
export const AF1_MAX_FULLNESS = 70;
export const MIN_TOILET_FULLNESS_RATIO = 0.3;
export const UNDER_EAT_THRESHOLD = 50;
export const UNDER_EAT_PENALTY_RM = 6;
export const OVER_EAT_BASE_THRESHOLD = 100;
export const OVER_EAT_PENALTY_RM = 10;
export const BASE_APPRAISAL_FEE = 12;
export const APPRAISER_BUYBACK_PRICE_RM = 5;
export const STARTING_MONEY = 30;
export const MAX_CONGEE_PER_DAY = 1;
export const STARTING_BAG_CAPACITY = 5;
export const BAG_SLOT_COST_RM = 10;

const MIN_DAILY_FIBER = 28;

export function getMinToiletFullness(maxFullness: number): number {
  return Math.ceil(maxFullness * MIN_TOILET_FULLNESS_RATIO);
}

export function canGoToToilet(fullness: number, maxFullness: number): boolean {
  return fullness >= getMinToiletFullness(maxFullness);
}

export function isPoorStool(bristolType: BristolType, healthScore: number): boolean {
  return bristolType <= 2 || bristolType >= 6 || healthScore < 50;
}

export interface FullnessPenaltyResult {
  kind: 'none' | 'overeat' | 'undereat';
  amountRm: number;
  fullness: number;
  threshold: number;
}

export function getFullnessPenalty(
  fullness: number,
  maxFullness: number,
  af1Triggered = false,
): FullnessPenaltyResult {
  const overThreshold = Math.max(OVER_EAT_BASE_THRESHOLD, maxFullness);
  if (fullness > overThreshold) {
    return { kind: 'overeat', amountRm: OVER_EAT_PENALTY_RM, fullness, threshold: overThreshold };
  }
  if (!af1Triggered && fullness < UNDER_EAT_THRESHOLD) {
    return { kind: 'undereat', amountRm: UNDER_EAT_PENALTY_RM, fullness, threshold: UNDER_EAT_THRESHOLD };
  }
  return { kind: 'none', amountRm: 0, fullness, threshold: overThreshold };
}

export function getPoorStreakPenaltyPct(streak: number): number {
  if (streak <= 0) return 0;
  if (streak === 1) return 20;
  if (streak === 2) return 35;
  if (streak === 3) return 50;
  if (streak === 4) return 65;
  return 75;
}

export function hasEatenCongeeToday(consumedFoods: ConsumedFood[]): boolean {
  return (
    consumedFoods.filter((item) => item.foodId === 'free_plain_congee').length >=
    MAX_CONGEE_PER_DAY
  );
}

const GREEN_FOOD_IDS = new Set([
  'cf_kangkong',
  'jp_matcha',
  'jp_edamame_miso',
  'w_caesar_salad',
  'cr_bean_sprouts',
]);

const DARK_FOOD_IDS = new Set([
  'mamak_milo_ais',
  'sm_chocolate_biscuits',
  'sm_soft_drink',
  'mamak_teh_tarik',
]);

const PALE_FOOD_IDS = new Set([
  'sm_milk',
  'w_carbonara',
  'w_mushroom_soup',
]);

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function getMaxFullness(
  debuffAf1: boolean,
  activeEffect?: StoolPassiveEffect | null,
): number {
  const base = debuffAf1 ? AF1_MAX_FULLNESS : BASE_MAX_FULLNESS;
  const bonus = activeEffect?.code === 'max_fullness_plus_10' ? activeEffect.value : 0;
  return base + bonus;
}

export function getAppraisalFee(activeEffect?: StoolPassiveEffect | null): number {
  if (activeEffect?.code === 'appraisal_discount_15pct') {
    return round2(BASE_APPRAISAL_FEE * (1 - activeEffect.value / 100));
  }
  return BASE_APPRAISAL_FEE;
}

export function getEffectiveFullness(consumedFoods: ConsumedFood[]): number {
  let total = 0;
  for (const item of consumedFoods) {
    const food = getFoodById(item.foodId);
    if (!food) continue;
    const statusDelta = item.statusId ? FOOD_STATUSES[item.statusId].fullnessDelta : 0;
    total += Math.max(1, food.fullness + statusDelta);
  }
  return total;
}

function computeNutritionWithMinHygiene(
  consumedFoods: ConsumedFood[],
  activeEffect?: StoolPassiveEffect | null,
): { profile: NutritionProfile; minItemHygiene: number } {
  if (consumedFoods.length === 0) {
    return {
      profile: {
        fiber: 0,
        protein: 0,
        hydration: 0,
        fat: 0,
        spice: 0,
        hygiene: 80,
        processed: 0,
      },
      minItemHygiene: 80,
    };
  }

  let fiber = 0;
  let protein = 0;
  let hydration = 0;
  let fat = 0;
  let spice = 0;
  let processed = 0;
  let hygieneSum = 0;
  let minItemHygiene = 100;
  let count = 0;

  for (const item of consumedFoods) {
    const food = getFoodById(item.foodId);
    if (!food) continue;
    const delta = item.statusId ? FOOD_STATUSES[item.statusId].nutritionDelta : null;
    fiber += Math.max(0, food.nutrition.fiber + (delta?.fiber ?? 0));
    protein += Math.max(0, food.nutrition.protein + (delta?.protein ?? 0));
    hydration += Math.max(0, food.nutrition.hydration + (delta?.hydration ?? 0));
    fat += Math.max(0, food.nutrition.fat + (delta?.fat ?? 0));
    spice += Math.max(0, food.nutrition.spice + (delta?.spice ?? 0));
    processed += Math.max(0, food.nutrition.processed + (delta?.processed ?? 0));

    const itemHygiene = clamp(food.nutrition.hygiene + (delta?.hygiene ?? 0), 0, 100);
    hygieneSum += itemHygiene;
    minItemHygiene = Math.min(minItemHygiene, itemHygiene);
    count += 1;
  }

  if (count === 0) {
    return {
      profile: { fiber: 0, protein: 0, hydration: 0, fat: 0, spice: 0, hygiene: 80, processed: 0 },
      minItemHygiene: 80,
    };
  }

  if (activeEffect?.code === 'fiber_boost_10pct') {
    fiber = Math.round(fiber * (1 + activeEffect.value / 100) * 10) / 10;
  }

  return {
    profile: {
      fiber,
      protein,
      hydration,
      fat,
      spice,
      hygiene: Math.round(hygieneSum / count),
      processed,
    },
    minItemHygiene,
  };
}

export function aggregateNutrition(
  consumedFoods: ConsumedFood[],
  activeEffect?: StoolPassiveEffect | null,
): NutritionProfile {
  return computeNutritionWithMinHygiene(consumedFoods, activeEffect).profile;
}

export function checkAf1Triggered(
  consumedFoods: ConsumedFood[],
  activeEffect?: StoolPassiveEffect | null,
): boolean {
  if (consumedFoods.length === 0) return false;
  const { profile, minItemHygiene } = computeNutritionWithMinHygiene(consumedFoods, activeEffect);
  const shielded = activeEffect?.code === 'af1_shield';

  const avgHygieneFloor = shielded ? 38 : 50;
  const singleHygieneFloor = shielded ? 12 : 24;
  const spiceBombLimit = shielded ? 120 : 95;
  const comboSpiceLimit = shielded ? 95 : 75;
  const comboFatLimit = shielded ? 85 : 65;

  if (profile.hygiene < avgHygieneFloor) return true;
  if (minItemHygiene <= singleHygieneFloor) return true;
  if (profile.spice >= spiceBombLimit) return true;
  if (profile.spice >= comboSpiceLimit && profile.fat >= comboFatLimit) return true;
  return false;
}

export function checkAf2LowFiber(
  consumedFoods: ConsumedFood[],
  activeEffect?: StoolPassiveEffect | null,
): boolean {
  if (consumedFoods.length === 0) return true;
  const profile = aggregateNutrition(consumedFoods, activeEffect);
  return profile.fiber < MIN_DAILY_FIBER;
}

function determineColorVariant(
  consumedFoods: ConsumedFood[],
  profile: NutritionProfile,
  hemorrhoidTriggered: boolean,
): StoolColorVariant {
  if (hemorrhoidTriggered || profile.spice >= 65) {
    return 'red';
  }

  let greenCount = 0;
  let darkCount = 0;
  let paleCount = 0;
  let overnightCount = 0;

  for (const item of consumedFoods) {
    if (GREEN_FOOD_IDS.has(item.foodId)) greenCount += 1;
    if (DARK_FOOD_IDS.has(item.foodId)) darkCount += 1;
    if (PALE_FOOD_IDS.has(item.foodId)) paleCount += 1;
    if (item.statusId === 'overnight') overnightCount += 1;
  }

  if (greenCount >= 2 || (greenCount >= 1 && profile.fat < 45 && profile.spice < 35)) {
    return 'green';
  }
  if (profile.fat >= 52) {
    return 'yellow';
  }
  if (darkCount >= 2 || (darkCount >= 1 && overnightCount >= 1) || overnightCount >= 2) {
    return 'dark';
  }
  if (paleCount >= 2 && profile.fiber < 28 && profile.spice < 20) {
    return 'pale';
  }
  return 'brown';
}

function computeBristolType(
  consumedFoods: ConsumedFood[],
  profile: NutritionProfile,
  minigameResult: MinigameResult,
  af1Triggered: boolean,
  prevAf2Debuff: boolean,
  totalFullness: number,
): BristolType {
  if (consumedFoods.length === 0) {
    return prevAf2Debuff ? 1 : 2;
  }

  let transit = 4.0;

  if (profile.fiber < 14) transit -= 1.7;
  else if (profile.fiber < MIN_DAILY_FIBER) transit -= 1.0;
  else if (profile.fiber > 58) transit += 0.45;

  // High protein with low fiber makes stools denser and firmer.
  if (profile.protein >= 55 && profile.fiber < MIN_DAILY_FIBER) transit -= 0.85;
  else if (profile.protein >= 40 && profile.fiber < 24) transit -= 0.45;

  if (profile.hydration < 24) transit -= 1.1;
  else if (profile.hydration < 42) transit -= 0.5;
  else if (profile.hydration > 90) transit += 0.25;

  if (profile.processed >= 50) transit -= 0.9;
  else if (profile.processed >= 30) transit -= 0.45;

  if (profile.fat >= 68) transit += 1.7;
  else if (profile.fat >= 46) transit += 1.0;
  else if (profile.fat >= 35) transit += 0.35;

  if (profile.spice >= 65) transit += 1.7;
  else if (profile.spice >= 38) transit += 0.95;
  else if (profile.spice >= 24) transit += 0.35;

  if (profile.hygiene < 70) transit += 0.45;
  if (totalFullness < 50) transit -= 0.8;

  if (prevAf2Debuff) transit -= 1.0;

  const totalSec =
    minigameResult.underSec + minigameResult.perfectSec + minigameResult.overSec ||
    TOTAL_DURATION_SEC;
  const underRatio = minigameResult.underSec / totalSec;
  const perfectRatio = minigameResult.perfectSec / totalSec;
  const overRatio = minigameResult.overSec / totalSec;

  if (underRatio >= 0.45) transit -= 1.0;
  else if (overRatio >= 0.4 && !af1Triggered) transit += 0.6;
  if (minigameResult.hemorrhoidCount >= 1 && !af1Triggered) transit += 0.35;

  if (perfectRatio >= 0.72 && !af1Triggered) {
    transit += (4.0 - transit) * 0.15;
  }

  if (af1Triggered) {
    const severe =
      profile.hygiene < 28 ||
      (profile.spice >= 80 && profile.fat >= 60) ||
      profile.spice >= 105;
    transit = Math.max(transit, severe ? 6.7 : 6.0);
  }

  const candidate = clamp(Math.round(transit), 1, 7) as BristolType;

  // Hard gate: Bristol Type 4 (Gold Standard) requires disciplined diet + steady push.
  if (candidate === 4) {
    const earnsGold =
      profile.fiber >= 28 &&
      profile.hydration >= 38 &&
      profile.fat <= 42 &&
      profile.spice <= 25 &&
      profile.processed <= 35 &&
      profile.hygiene >= 75 &&
      perfectRatio >= 0.55 &&
      !minigameResult.hemorrhoidTriggered &&
      !prevAf2Debuff &&
      !af1Triggered &&
      totalFullness >= 50;

    if (!earnsGold) {
      return profile.fiber < 28 ||
        profile.hydration < 38 ||
        totalFullness < 50 ||
        prevAf2Debuff ||
        underRatio > overRatio
        ? 3
        : 5;
    }
  }

  return candidate;
}

const BRISTOL_HEALTH_BASE: Record<BristolType, number> = {
  1: 14,
  2: 30,
  3: 52,
  4: 64,
  5: 48,
  6: 22,
  7: 8,
};

const BRISTOL_FLUSH_BASE: Record<BristolType, number> = {
  1: 6,
  2: 10,
  3: 17,
  4: 22,
  5: 16,
  6: 8,
  7: 4,
};

const COLOR_HEALTH_DELTA: Record<StoolColorVariant, number> = {
  brown: 2,
  green: 1,
  yellow: -2,
  pale: -4,
  red: -5,
  dark: -3,
};

const BASE_HARDNESS_BY_BRISTOL: Record<BristolType, number> = {
  1: 94,
  2: 80,
  3: 66,
  4: 50,
  5: 34,
  6: 20,
  7: 8,
};

export function computeStoolMetrics(
  profile: NutritionProfile,
  bristolType: BristolType,
): StoolMetrics {
  const fiberIndex = clamp(Math.round((profile.fiber / 50) * 100), 0, 100);
  const proteinDensity = clamp(Math.round((profile.protein / 75) * 100), 0, 100);
  const hydrationLevel = clamp(Math.round((profile.hydration / 80) * 100), 0, 100);
  const oiliness = clamp(Math.round((profile.fat / 70) * 100), 0, 100);
  const spiciness = clamp(Math.round((profile.spice / 75) * 100), 0, 100);
  const baseHardness = BASE_HARDNESS_BY_BRISTOL[bristolType];
  const hardness = clamp(
    Math.round(
      baseHardness +
        (proteinDensity - 50) * 0.14 -
        (hydrationLevel - 50) * 0.1 -
        (fiberIndex - 50) * 0.06,
    ),
    4,
    100,
  );
  return {
    fiberIndex,
    proteinDensity,
    hydrationLevel,
    oiliness,
    spiciness,
    hardness,
  };
}

export interface EvaluateDailyStoolInput {
  consumedFoods: ConsumedFood[];
  minigameResult: MinigameResult;
  prevAf2Debuff: boolean;
  activeEffect?: StoolPassiveEffect | null;
  rankBonusPct?: number;
  poorStoolStreak?: number;
  dayNumber: number;
  seed?: number;
}

export function computeFlushEarnings(
  bristolType: BristolType,
  healthScore: number,
  rankBonusPct = 0,
  activeEffect?: StoolPassiveEffect | null,
  poorStoolStreak = 0,
): number {
  let earnings = BRISTOL_FLUSH_BASE[bristolType] * (0.75 + (healthScore / 100) * 0.55);
  if (rankBonusPct > 0) {
    earnings *= 1 + rankBonusPct / 100;
  }
  if (
    activeEffect?.code === 'flush_bonus_5pct' ||
    activeEffect?.code === 'flush_bonus_8pct'
  ) {
    earnings *= 1 + activeEffect.value / 100;
  }
  if (poorStoolStreak > 0 && isPoorStool(bristolType, healthScore)) {
    const penaltyPct = getPoorStreakPenaltyPct(poorStoolStreak);
    earnings *= 1 - penaltyPct / 100;
  }
  return round2(earnings);
}

export function computeSellAppraisedEarnings(): number {
  return APPRAISER_BUYBACK_PRICE_RM;
}

export function evaluateDailyStool({
  consumedFoods,
  minigameResult,
  prevAf2Debuff,
  activeEffect = null,
  rankBonusPct = 0,
  poorStoolStreak = 0,
  dayNumber,
  seed,
}: EvaluateDailyStoolInput): StoolEvaluation {
  const { profile } = computeNutritionWithMinHygiene(consumedFoods, activeEffect);
  const totalFullness = getEffectiveFullness(consumedFoods);
  const af1Triggered = checkAf1Triggered(consumedFoods, activeEffect);
  const af2Triggered = checkAf2LowFiber(consumedFoods, activeEffect);

  const bristolType = computeBristolType(
    consumedFoods,
    profile,
    minigameResult,
    af1Triggered,
    prevAf2Debuff,
    totalFullness,
  );
  const colorVariant = determineColorVariant(
    consumedFoods,
    profile,
    minigameResult.hemorrhoidTriggered,
  );

  const totalSec =
    minigameResult.underSec + minigameResult.perfectSec + minigameResult.overSec ||
    TOTAL_DURATION_SEC;
  const underRatio = minigameResult.underSec / totalSec;
  const perfectRatio = minigameResult.perfectSec / totalSec;
  const overRatio = minigameResult.overSec / totalSec;

  let rawScore = BRISTOL_HEALTH_BASE[bristolType];
  rawScore += Math.round(perfectRatio * 18);
  rawScore -= Math.min(24, minigameResult.hemorrhoidCount * 8);
  if (underRatio >= 0.4) rawScore -= 6;
  if (overRatio >= 0.35) rawScore -= 5;
  rawScore += COLOR_HEALTH_DELTA[colorVariant];

  if (profile.hygiene >= 85) rawScore += 5;
  if (profile.hygiene < 68) rawScore -= 6;
  if (profile.fiber >= 30 && profile.fiber <= 55) rawScore += 5;
  if (profile.hydration >= 45) rawScore += 4;
  if (profile.protein >= 20 && profile.protein <= 60 && profile.fiber >= MIN_DAILY_FIBER && profile.hydration >= 38) {
    rawScore += 3;
  }
  if (profile.fat <= 30 && profile.spice <= 20 && profile.processed <= 25) rawScore += 4;
  if (profile.processed >= 45) rawScore -= 8;
  if (profile.fat >= 55) rawScore -= 7;
  if (totalFullness < 50) rawScore -= 10;
  if (af1Triggered) rawScore -= 14;
  if (prevAf2Debuff) rawScore -= 8;

  if (activeEffect?.code === 'health_plus_3' || activeEffect?.code === 'health_plus_5') {
    rawScore += activeEffect.value;
  }

  const healthScore = Math.round(clamp(rawScore, 0, 100));
  const metrics = computeStoolMetrics(profile, bristolType);

  const archetype = resolveStoolArchetype({
    bristolType,
    colorVariant,
    healthScore,
    af1Triggered,
    af2Triggered,
    hemorrhoidCount: minigameResult.hemorrhoidCount,
    hemorrhoidTriggered: minigameResult.hemorrhoidTriggered,
    mealsSummary: consumedFoods,
    metrics,
  });
  const critiqueSeed =
    seed ?? dayNumber * 97 + healthScore * 7 + bristolType * 19 + consumedFoods.length * 31;
  const critique = pickStoolCritique(archetype.id, critiqueSeed, metrics);

  const flushBaseEarnings = computeFlushEarnings(
    bristolType,
    healthScore,
    rankBonusPct,
    activeEffect,
    poorStoolStreak,
  );

  const appraisalFee = getAppraisalFee(activeEffect);
  const passiveSeed = seed ?? dayNumber * 7919 + healthScore * 13 + bristolType * 41;
  const passiveEffect = rollStoolPassiveEffect(
    bristolType,
    healthScore,
    colorVariant,
    passiveSeed,
  );

  const hasSparkles = bristolType === 4 && healthScore >= 85;
  const hasSteam = colorVariant === 'red' || profile.spice >= 45 || bristolType >= 6;
  const hasFlies = bristolType === 1 || bristolType >= 6 || af1Triggered || healthScore < 35;

  return {
    bristolType,
    colorVariant,
    healthScore,
    metrics,
    archetypeId: archetype.id,
    archetypeEmoji: archetype.emoji,
    archetypeBadgeColor: archetype.badgeColor,
    archetypeBadgeEn: archetype.badgeEn,
    archetypeBadgeZh: archetype.badgeZh,
    archetypeTaglineEn: archetype.taglineEn,
    archetypeTaglineZh: archetype.taglineZh,
    stoolNameEn: archetype.nameEn,
    stoolNameZh: archetype.nameZh,
    critiqueEn: critique.en,
    critiqueZh: critique.zh,
    af1Triggered,
    af2Triggered,
    flushBaseEarnings,
    appraisalFee,
    passiveEffect,
    hasSteam,
    hasFlies,
    hasSparkles,
  };
}
