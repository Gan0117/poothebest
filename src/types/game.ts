export type Language = 'en' | 'zh';
export type Gender = 'male' | 'female';
export type MealSlot = 'breakfast' | 'lunch' | 'dinner';

export type ShopId =
  | 'mamak'
  | 'chicken_rice'
  | 'chap_fan'
  | 'speedmart'
  | 'western'
  | 'japanese';

export type FoodStatusId =
  | 'fresh'
  | 'extra_spicy'
  | 'extra_oily'
  | 'near_expiry'
  | 'boss_special'
  | 'overnight';

export type BristolType = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type StoolColorVariant = 'brown' | 'green' | 'yellow' | 'pale' | 'red' | 'dark';

export type StoolArchetypeId =
  | 'golden_imperial'
  | 'velvet_classic'
  | 'matcha_zen'
  | 'kangkong_tornado'
  | 'boba_ammo'
  | 'chili_boba'
  | 'dino_fossil'
  | 'desert_baguette'
  | 'buttery_slip'
  | 'grease_avalanche'
  | 'mochi_squad'
  | 'ghost_latte'
  | 'midnight_jazz'
  | 'cili_inferno'
  | 'sambal_tsunami'
  | 'bargain_chaos'
  | 'congee_halo'
  | 'hemorrhoid_warrior'
  | 'protein_brick'
  | 'fiber_monument';

export type PassiveEffectCode =
  | 'health_plus_3'
  | 'health_plus_5'
  | 'flush_bonus_5pct'
  | 'flush_bonus_8pct'
  | 'perfect_zone_plus_6pct'
  | 'appraisal_discount_15pct'
  | 'af1_shield'
  | 'fiber_boost_10pct'
  | 'max_fullness_plus_10';

export type AvatarTopStyle = 'tshirt' | 'hoodie' | 'batik' | 'baju_kurung' | 'jacket' | 'apron';
export type AvatarBottomStyle = 'shorts' | 'pants' | 'skirt' | 'sarong';
export type AvatarAccessory =
  | 'none'
  | 'cap'
  | 'glasses'
  | 'sunglasses'
  | 'tudung'
  | 'songkok'
  | 'headphones'
  | 'crown';
export type AvatarGear = 'none' | 'backpack' | 'crossbody' | 'scarf';
export type AvatarShoeStyle = 'sneakers' | 'sandals' | 'boots';

export interface AvatarConfig {
  hairStyle: 'short' | 'bob' | 'curly' | 'bun';
  hairColor: string;
  topStyle?: AvatarTopStyle;
  topColor: string;
  bottomStyle?: AvatarBottomStyle;
  bottomColor: string;
  accessory: AvatarAccessory;
  gear?: AvatarGear;
  shoeStyle?: AvatarShoeStyle;
  shoeColor?: string;
}

export interface NutritionProfile {
  fiber: number;
  protein: number;
  hydration: number;
  fat: number;
  spice: number;
  hygiene: number;
  processed: number;
}

export interface StoolMetrics {
  fiberIndex: number;
  proteinDensity: number;
  hydrationLevel: number;
  oiliness: number;
  spiciness: number;
  hardness: number;
}

export interface FoodItem {
  id: string;
  shopId: ShopId | 'fallback';
  nameEn: string;
  nameZh: string;
  priceRm: number;
  fullness: number;
  ingredientsEn: string;
  ingredientsZh: string;
  category: 'main' | 'side' | 'drink' | 'snack';
  /** Hidden from player-facing cards; used exclusively by nutrition engine. */
  nutrition: NutritionProfile;
}

export interface ConsumedFood {
  foodId: string;
  shopId: ShopId | 'fallback';
  statusId: FoodStatusId | null;
  pricePaid: number;
  mealSlot: MealSlot;
}

export interface MinigameResult {
  underSec: number;
  perfectSec: number;
  overSec: number;
  hemorrhoidCount: number;
  hemorrhoidTriggered: boolean;
  finalPerfectZoneWidth: number;
}

export interface StoolPassiveEffect {
  code: PassiveEffectCode;
  value: number;
  rarity: 'common' | 'rare' | 'legendary';
  labelEn: string;
  labelZh: string;
  descEn: string;
  descZh: string;
}

export interface DailyQuestProgress {
  veggiesToday: number;
  shopsToday: number;
  flawlessPushToday: number;
  claimedIds: string[];
}

export interface ScoreBonusChip {
  id: string;
  emoji: string;
  labelEn: string;
  labelZh: string;
  delta: number;
}

export interface StoolEvaluation {
  bristolType: BristolType;
  colorVariant: StoolColorVariant;
  healthScore: number;
  scoreBreakdown?: ScoreBonusChip[];
  metrics: StoolMetrics;
  archetypeId: StoolArchetypeId;
  archetypeEmoji: string;
  archetypeBadgeColor: string;
  archetypeBadgeEn: string;
  archetypeBadgeZh: string;
  archetypeTaglineEn: string;
  archetypeTaglineZh: string;
  stoolNameEn: string;
  stoolNameZh: string;
  critiqueEn: string;
  critiqueZh: string;
  af1Triggered: boolean;
  af2Triggered: boolean;
  flushBaseEarnings: number;
  appraisalFee: number;
  passiveEffect: StoolPassiveEffect;
  hasSteam: boolean;
  hasFlies: boolean;
  hasSparkles: boolean;
}

export interface PlayerProfile {
  id: string;
  isGuest: boolean;
  username: string;
  gender: Gender;
  avatarConfig: AvatarConfig;
  language: Language;
  money: number;
  currentDay: number;
  dailyMeals: ConsumedFood[];
  poorStoolStreak: number;
  healthyStoolStreak: number;
  checkinStreak: number;
  lastCheckinDate: string | null;
  bestHealthScore: number;
  totalAppraisals: number;
  totalVeggiesEaten: number;
  claimedMilestones: string[];
  dailyQuestDate: string | null;
  dailyQuestProgress: DailyQuestProgress;
  bagCapacity: number;
  ownedCosmetics: string[];
  onboardingCompleted: boolean;
  debuffAf1MaxFullness: boolean;
  debuffAf2Constipation: boolean;
}

export interface RankingEntry {
  userId: string;
  stoolRecordId: string;
  username: string;
  stoolName: string;
  bristolType: BristolType;
  colorVariant: StoolColorVariant;
  healthScore: number;
  passiveEffectCode: PassiveEffectCode;
  passiveEffectValue: number;
  passiveEffectLabelEn: string;
  passiveEffectLabelZh: string;
  updatedAt: string;
  rank?: number;
}

export interface RankedStoolDetail {
  userId: string;
  username: string;
  gender: Gender;
  avatarConfig: AvatarConfig;
  ownerCurrentDay: number;
  rank: number;
  totalRanked: number;
  stoolRecordId: string;
  stoolDayNumber: number;
  stoolName: string;
  bristolType: BristolType;
  colorVariant: StoolColorVariant;
  healthScore: number;
  minigameStats: MinigameResult | null;
  mealsSummary: ConsumedFood[];
  af1Triggered: boolean;
  af2Triggered: boolean;
  critiqueEn: string;
  critiqueZh: string;
  passiveEffectCode: PassiveEffectCode;
  passiveEffectValue: number;
  passiveEffectLabelEn: string;
  passiveEffectLabelZh: string;
  updatedAt: string;
}

export interface StoolRecord {
  id: string;
  userId: string;
  dayNumber: number;
  bristolType: BristolType;
  colorVariant: StoolColorVariant;
  healthScore: number;
  minigameStats: MinigameResult;
  mealsSummary: ConsumedFood[];
  af1Triggered: boolean;
  af2Triggered: boolean;
  actionTaken: 'flushed' | 'appraised' | 'stored' | 'sold';
  inBag: boolean;
  flushEarnings: number;
  appraisalFee: number;
  critiqueEn: string;
  critiqueZh: string;
  passiveEffectCode: PassiveEffectCode;
  passiveEffectValue: number;
  createdAt: string;
}
