import type {
  BristolType,
  PassiveEffectCode,
  StoolColorVariant,
  StoolPassiveEffect,
} from '../types/game';

export const PASSIVE_EFFECTS: Record<PassiveEffectCode, StoolPassiveEffect> = {
  health_plus_3: {
    code: 'health_plus_3',
    value: 3,
    rarity: 'common',
    labelEn: 'Stool Health +3',
    labelZh: '大便健康度 +3',
    descEn: 'Adds +3 to every future daily stool health score while ranked.',
    descZh: '上榜期间，每日大便健康度额外 +3。',
  },
  health_plus_5: {
    code: 'health_plus_5',
    value: 5,
    rarity: 'legendary',
    labelEn: 'Golden Gut +5',
    labelZh: '黄金肠道 +5',
    descEn: 'Adds +5 to every future daily stool health score while ranked.',
    descZh: '上榜期间，每日大便健康度额外 +5。',
  },
  flush_bonus_5pct: {
    code: 'flush_bonus_5pct',
    value: 5,
    rarity: 'common',
    labelEn: 'Flush Bonus +5%',
    labelZh: '冲水收益 +5%',
    descEn: 'Boosts RM earned whenever you flush a stool by 5%.',
    descZh: '冲掉大便时额外多赚 5% 零用钱。',
  },
  flush_bonus_8pct: {
    code: 'flush_bonus_8pct',
    value: 8,
    rarity: 'rare',
    labelEn: 'Flush Bonus +8%',
    labelZh: '冲水收益 +8%',
    descEn: 'Boosts RM earned whenever you flush a stool by 8%.',
    descZh: '冲掉大便时额外多赚 8% 零用钱。',
  },
  perfect_zone_plus_6pct: {
    code: 'perfect_zone_plus_6pct',
    value: 6,
    rarity: 'rare',
    labelEn: 'Steady Push +6%',
    labelZh: '稳推区域 +6%',
    descEn: 'Widens the green Perfect Zone in the 10s toilet minigame by 6%.',
    descZh: '拉屎小游戏的最佳绿区加宽 6%。',
  },
  appraisal_discount_15pct: {
    code: 'appraisal_discount_15pct',
    value: 15,
    rarity: 'rare',
    labelEn: 'VIP Appraiser -15%',
    labelZh: '鉴定费 -15%',
    descEn: 'The Poo Appraiser gives you a 15% loyalty discount on fees.',
    descZh: '大便鉴定师给你老顾客八五折鉴定费。',
  },
  af1_shield: {
    code: 'af1_shield',
    value: 1,
    rarity: 'rare',
    labelEn: 'Gut Shield (AF1)',
    labelZh: '铁胃护盾',
    descEn: 'Lowers stomach upset (AF1) risk from risky or spicy dishes.',
    descZh: '降低临期或爆辣食物引发拉肚子的风险。',
  },
  fiber_boost_10pct: {
    code: 'fiber_boost_10pct',
    value: 10,
    rarity: 'common',
    labelEn: 'Fiber Boost +10%',
    labelZh: '纤维加成 +10%',
    descEn: 'Squeezes 10% more daily fiber out of everything you eat.',
    descZh: '每日摄入的食物纤维效果额外 +10%。',
  },
  max_fullness_plus_10: {
    code: 'max_fullness_plus_10',
    value: 10,
    rarity: 'common',
    labelEn: 'Roomy Belly +10',
    labelZh: '胃口扩容 +10',
    descEn: 'Increases your daily max fullness cap by 10.',
    descZh: '每日饱腹度上限额外 +10。',
  },
};

export function getPassiveEffectByCode(code: PassiveEffectCode): StoolPassiveEffect {
  return { ...PASSIVE_EFFECTS[code] };
}

function createRng(seed: number): () => number {
  let s = (Math.floor(seed) || 1337) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rollStoolPassiveEffect(
  bristolType: BristolType,
  healthScore: number,
  colorVariant: StoolColorVariant,
  seed: number,
): StoolPassiveEffect {
  const rng = createRng(
    seed ^ (bristolType * 977) ^ (Math.round(healthScore) * 31) ^ colorVariant.charCodeAt(0),
  );

  const weights: Record<PassiveEffectCode, number> = {
    health_plus_3: 20,
    flush_bonus_5pct: 20,
    fiber_boost_10pct: 18,
    max_fullness_plus_10: 18,
    flush_bonus_8pct: 8,
    perfect_zone_plus_6pct: 8,
    appraisal_discount_15pct: 8,
    af1_shield: 8,
    health_plus_5: 2,
  };

  if (bristolType === 4 && healthScore >= 85) {
    weights.health_plus_5 += 24;
    weights.flush_bonus_8pct += 16;
    weights.perfect_zone_plus_6pct += 12;
    weights.appraisal_discount_15pct += 10;
  } else if (healthScore >= 70) {
    weights.health_plus_5 += 8;
    weights.flush_bonus_8pct += 10;
    weights.perfect_zone_plus_6pct += 8;
    weights.appraisal_discount_15pct += 8;
  } else if (healthScore < 40) {
    weights.health_plus_5 = 1;
    weights.af1_shield += 10;
    weights.fiber_boost_10pct += 12;
  }

  if (colorVariant === 'green') {
    weights.fiber_boost_10pct += 18;
    weights.af1_shield += 10;
  } else if (colorVariant === 'red') {
    weights.af1_shield += 20;
    weights.appraisal_discount_15pct += 10;
  } else if (colorVariant === 'dark') {
    weights.appraisal_discount_15pct += 14;
    weights.af1_shield += 10;
  } else if (colorVariant === 'yellow' || colorVariant === 'pale') {
    weights.max_fullness_plus_10 += 14;
    weights.flush_bonus_5pct += 10;
  }

  const entries = Object.entries(weights) as Array<[PassiveEffectCode, number]>;
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [code, w] of entries) {
    roll -= w;
    if (roll <= 0) return getPassiveEffectByCode(code);
  }
  return getPassiveEffectByCode('health_plus_3');
}
