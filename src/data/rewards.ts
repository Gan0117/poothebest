import type { DailyQuestProgress, PlayerProfile } from '../types/game';

export const CHECKIN_REWARDS_RM: readonly number[] = [6, 8, 12, 15, 18, 22, 35];

export interface DailyQuestDef {
  id: 'eat_2_veggies' | 'tour_2_shops' | 'steady_push';
  emoji: string;
  titleEn: string;
  titleZh: string;
  target: number;
  rewardRm: number;
  getProgress: (p: DailyQuestProgress) => number;
}

export const DAILY_QUESTS: readonly DailyQuestDef[] = [
  {
    id: 'eat_2_veggies',
    emoji: '🥬',
    titleEn: 'Eat 2 veggie/fiber dishes in a run',
    titleZh: '单日吃满 2 道蔬果高纤菜',
    target: 2,
    rewardRm: 6,
    getProgress: (p) => p.veggiesToday,
  },
  {
    id: 'tour_2_shops',
    emoji: '🏪',
    titleEn: 'Dine across 2+ different shops',
    titleZh: '单日逛 2 家以上不同食肆',
    target: 2,
    rewardRm: 7,
    getProgress: (p) => p.shopsToday,
  },
  {
    id: 'steady_push',
    emoji: '🎯',
    titleEn: 'Steady push (≥ 3.5s Perfect, 0 pain)',
    titleZh: '稳推达标（最佳区 ≥ 3.5秒且 0 痛）',
    target: 1,
    rewardRm: 8,
    getProgress: (p) => p.flawlessPushToday,
  },
];

export interface MilestoneDef {
  id:
    | 'first_appraise'
    | 'score_110'
    | 'score_150'
    | 'score_200'
    | 'day_7'
    | 'veggie_lover_10';
  emoji: string;
  titleEn: string;
  titleZh: string;
  target: number;
  rewardRm: number;
  getProgress: (profile: PlayerProfile) => number;
}

export const MILESTONES: readonly MilestoneDef[] = [
  {
    id: 'first_appraise',
    emoji: '🧐',
    titleEn: 'First Official Appraisal',
    titleZh: '完成首次大便鉴定',
    target: 1,
    rewardRm: 10,
    getProgress: (p) => p.totalAppraisals,
  },
  {
    id: 'score_110',
    emoji: '⭐',
    titleEn: 'Break 110 PTS (Rank S)',
    titleZh: '突破 110 分（S 级）',
    target: 110,
    rewardRm: 15,
    getProgress: (p) => p.bestHealthScore,
  },
  {
    id: 'score_150',
    emoji: '🌟',
    titleEn: 'Break 150 PTS (Rank SS)',
    titleZh: '突破 150 分（SS 级）',
    target: 150,
    rewardRm: 25,
    getProgress: (p) => p.bestHealthScore,
  },
  {
    id: 'score_200',
    emoji: '👑',
    titleEn: 'Break 200 PTS (Legend Gut)',
    titleZh: '突破 200 分（传说肠胃）',
    target: 200,
    rewardRm: 40,
    getProgress: (p) => p.bestHealthScore,
  },
  {
    id: 'day_7',
    emoji: '📅',
    titleEn: 'Reach Day 7',
    titleZh: '坚持玩到第 7 天',
    target: 7,
    rewardRm: 15,
    getProgress: (p) => p.currentDay,
  },
  {
    id: 'veggie_lover_10',
    emoji: '🥦',
    titleEn: 'Eat 10 Veggie Dishes Total',
    titleZh: '累计吃满 10 道蔬果菜',
    target: 10,
    rewardRm: 18,
    getProgress: (p) => p.totalVeggiesEaten,
  },
];

export const EMPTY_DAILY_QUEST_PROGRESS: DailyQuestProgress = {
  veggiesToday: 0,
  shopsToday: 0,
  flawlessPushToday: 0,
  claimedIds: [],
};

export function getMalaysiaDateStr(now: Date = new Date()): string {
  // Malaysia is permanently UTC+8 (no DST).
  const myt = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  return myt.toISOString().slice(0, 10);
}

export function getPreviousDateStr(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().slice(0, 10);
}

export function canClaimCheckin(
  profile: PlayerProfile,
  todayStr = getMalaysiaDateStr(),
): boolean {
  return profile.lastCheckinDate !== todayStr;
}

export function getNextCheckinDay(
  profile: PlayerProfile,
  todayStr = getMalaysiaDateStr(),
): number {
  const yesterday = getPreviousDateStr(todayStr);
  if (profile.lastCheckinDate === todayStr) {
    return ((Math.max(1, profile.checkinStreak) - 1) % 7) + 1;
  }
  if (profile.lastCheckinDate === yesterday) {
    return (Math.max(0, profile.checkinStreak) % 7) + 1;
  }
  return 1;
}

export function getNormalizedDailyQuestProgress(
  profile: PlayerProfile,
  todayStr = getMalaysiaDateStr(),
): DailyQuestProgress {
  if (profile.dailyQuestDate !== todayStr || !profile.dailyQuestProgress) {
    return { veggiesToday: 0, shopsToday: 0, flawlessPushToday: 0, claimedIds: [] };
  }
  const p = profile.dailyQuestProgress;
  return {
    veggiesToday: Math.max(0, Number(p.veggiesToday ?? 0)),
    shopsToday: Math.max(0, Number(p.shopsToday ?? 0)),
    flawlessPushToday: Math.max(0, Number(p.flawlessPushToday ?? 0)),
    claimedIds: Array.isArray(p.claimedIds) ? p.claimedIds : [],
  };
}

export function getClaimableRewardCount(
  profile: PlayerProfile,
  todayStr = getMalaysiaDateStr(),
): number {
  let count = 0;
  if (canClaimCheckin(profile, todayStr)) count += 1;
  const qp = getNormalizedDailyQuestProgress(profile, todayStr);
  for (const q of DAILY_QUESTS) {
    if (!qp.claimedIds.includes(q.id) && q.getProgress(qp) >= q.target) {
      count += 1;
    }
  }
  const claimedM = Array.isArray(profile.claimedMilestones) ? profile.claimedMilestones : [];
  for (const m of MILESTONES) {
    if (!claimedM.includes(m.id) && m.getProgress(profile) >= m.target) {
      count += 1;
    }
  }
  return count;
}
