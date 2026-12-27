import type { FoodItem, FoodStatusId, NutritionProfile, ShopId } from '../types/game';
import { getFoodsByShop } from './shops';

export interface FoodStatusMeta {
  id: FoodStatusId;
  labelEn: string;
  labelZh: string;
  flavorEn: string;
  flavorZh: string;
  badgeColor: string;
  priceMultiplier: number;
  fullnessDelta: number;
  nutritionDelta: NutritionProfile;
}

export const FOOD_STATUSES: Record<FoodStatusId, FoodStatusMeta> = {
  fresh: {
    id: 'fresh',
    labelEn: 'Fresh',
    labelZh: '新鲜出炉',
    flavorEn: 'Straight from the kitchen — piping hot and gentle on the gut.',
    flavorZh: '刚出炉热腾腾，干净又安心。',
    badgeColor: '#2E8B57',
    priceMultiplier: 1.0,
    fullnessDelta: 0,
    nutritionDelta: { fiber: 2, protein: 0, hydration: 3, fat: 0, spice: 0, hygiene: 15, processed: -5 },
  },
  extra_spicy: {
    id: 'extra_spicy',
    labelEn: 'Extra Spicy',
    labelZh: '加辣 Pedas',
    flavorEn: 'Fiery cili padi kick — shiok going in, thrilling later.',
    flavorZh: '加满小辣椒，入口超爽，回头要小心。',
    badgeColor: '#D93B2B',
    priceMultiplier: 1.05,
    fullnessDelta: 2,
    nutritionDelta: { fiber: 0, protein: 0, hydration: -4, fat: 5, spice: 35, hygiene: -5, processed: 0 },
  },
  extra_oily: {
    id: 'extra_oily',
    labelEn: 'Extra Oily',
    labelZh: '浮油重口味',
    flavorEn: 'Rich glossy sheen that fills you up fast — grease alert!',
    flavorZh: '油光闪闪超重口，饱得快也油得多。',
    badgeColor: '#D69A1C',
    priceMultiplier: 1.0,
    fullnessDelta: 10,
    nutritionDelta: { fiber: 0, protein: 0, hydration: -3, fat: 28, spice: 0, hygiene: -6, processed: 8 },
  },
  near_expiry: {
    id: 'near_expiry',
    labelEn: 'Near-Expiry 50% Off',
    labelZh: '临期特价',
    flavorEn: 'Half-price bargain for brave wallets — tummy gamble!',
    flavorZh: '半价捡漏真刺激，肠胃准备接受挑战！',
    badgeColor: '#7B3F9E',
    priceMultiplier: 0.5,
    fullnessDelta: 0,
    nutritionDelta: { fiber: -2, protein: -2, hydration: -2, fat: 5, spice: 0, hygiene: -42, processed: 18 },
  },
  boss_special: {
    id: 'boss_special',
    labelEn: "Boss's Special",
    labelZh: '老板推荐',
    flavorEn: 'Secret extra garnish from towkay — extra veggies & care.',
    flavorZh: '老板私心加料，多一点青菜多一点真心。',
    badgeColor: '#E68A2E',
    priceMultiplier: 1.1,
    fullnessDelta: 5,
    nutritionDelta: { fiber: 10, protein: 4, hydration: 6, fat: 0, spice: 3, hygiene: 10, processed: -4 },
  },
  overnight: {
    id: 'overnight',
    labelEn: 'Overnight / Cold',
    labelZh: '隔夜冷掉',
    flavorEn: 'Slightly cheaper leftover batch — a classic kopitiam gamble.',
    flavorZh: '放了一夜微凉打折，经典茶室赌一把。',
    badgeColor: '#5B6B7A',
    priceMultiplier: 0.8,
    fullnessDelta: -2,
    nutritionDelta: { fiber: -1, protein: 0, hydration: -5, fat: 4, spice: 0, hygiene: -22, processed: 12 },
  },
};

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SHOP_STATUS_WEIGHTS: Record<ShopId, Array<[FoodStatusId | null, number]>> = {
  mamak: [
    [null, 30],
    ['fresh', 18],
    ['extra_spicy', 20],
    ['extra_oily', 16],
    ['boss_special', 8],
    ['overnight', 6],
    ['near_expiry', 2],
  ],
  chicken_rice: [
    [null, 34],
    ['fresh', 24],
    ['extra_oily', 14],
    ['boss_special', 12],
    ['extra_spicy', 4],
    ['overnight', 8],
    ['near_expiry', 4],
  ],
  chap_fan: [
    [null, 32],
    ['fresh', 16],
    ['extra_oily', 16],
    ['extra_spicy', 10],
    ['boss_special', 10],
    ['overnight', 12],
    ['near_expiry', 4],
  ],
  speedmart: [
    [null, 30],
    ['fresh', 10],
    ['near_expiry', 24],
    ['overnight', 14],
    ['extra_spicy', 8],
    ['extra_oily', 6],
    ['boss_special', 8],
  ],
  western: [
    [null, 36],
    ['fresh', 22],
    ['extra_oily', 16],
    ['boss_special', 12],
    ['extra_spicy', 6],
    ['overnight', 4],
    ['near_expiry', 4],
  ],
  japanese: [
    [null, 38],
    ['fresh', 26],
    ['boss_special', 14],
    ['near_expiry', 8],
    ['extra_spicy', 4],
    ['extra_oily', 4],
    ['overnight', 6],
  ],
};

function pickWeighted(
  weights: Array<[FoodStatusId | null, number]>,
  rand: () => number,
): FoodStatusId | null {
  const total = weights.reduce((acc, [, w]) => acc + w, 0);
  let roll = rand() * total;
  for (const [status, w] of weights) {
    roll -= w;
    if (roll <= 0) return status;
  }
  return weights[0][0];
}

export function rollShopMenuStatuses(
  shopId: ShopId,
  dayNumber: number,
  seed = 0,
): Record<string, FoodStatusId | null> {
  const rng = createRng(hashSeed(`${shopId}:${dayNumber}:${seed}`));
  const weights = SHOP_STATUS_WEIGHTS[shopId];
  const result: Record<string, FoodStatusId | null> = {};

  for (const food of getFoodsByShop(shopId)) {
    // Plain drinks and sweet snacks shouldn't roll nonsensical spicy/oily modifiers.
    const eligibleWeights =
      food.category === 'drink' || food.id === 'sm_chocolate_biscuits'
        ? weights.filter(([status]) => status !== 'extra_spicy' && status !== 'extra_oily')
        : weights;
    result[food.id] = pickWeighted(eligibleWeights, rng);
  }
  return result;
}

export function getEffectiveFoodPrice(food: FoodItem, statusId: FoodStatusId | null): number {
  if (food.priceRm <= 0) return 0;
  const multiplier = statusId ? FOOD_STATUSES[statusId].priceMultiplier : 1;
  return Math.round(food.priceRm * multiplier * 100) / 100;
}
