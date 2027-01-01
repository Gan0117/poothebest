import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CHECKIN_REWARDS_RM,
  getClaimableRewardCount,
  getMalaysiaDateStr,
  getPreviousDateStr,
} from '../../data/rewards';
import {
  buyFood,
  claimDailyCheckin,
  claimDailyQuest,
  claimMilestone,
  completeDayStool,
  signInAsGuest,
} from '../gameApi';

const mockStorage = () => {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
};

describe('retention rewards (check-in, daily quests, milestones)', () => {
  beforeEach(() => {
    vi.stubGlobal('window', {
      localStorage: mockStorage(),
      sessionStorage: mockStorage(),
      location: { origin: 'http://localhost:5173', pathname: '/', search: '', hash: '' },
    });
  });

  it('claims daily check-in once per MYT day and escalates streak from yesterday', async () => {
    const { profile } = await signInAsGuest(
      'Reward Boss',
      'male',
      {
        hairStyle: 'short',
        hairColor: '#2B1B12',
        topColor: '#38B75D',
        bottomColor: '#3A4F7A',
        accessory: 'none',
      },
      'zh',
    );
    expect(profile).not.toBeNull();
    expect(getClaimableRewardCount(profile!)).toBe(1);

    const first = await claimDailyCheckin();
    expect(first.rewardRm).toBe(CHECKIN_REWARDS_RM[0]);
    expect(first.profile.checkinStreak).toBe(1);
    expect(first.profile.money).toBe(36);

    await expect(claimDailyCheckin()).rejects.toThrow(/Already checked in/);

    // Simulate yesterday's check-in so today escalates to Day 2 reward
    const raw = JSON.parse(window.localStorage.getItem('poothebest_guest_state')!);
    raw.profile.lastCheckinDate = getPreviousDateStr(getMalaysiaDateStr());
    raw.profile.checkinStreak = 1;
    window.localStorage.setItem('poothebest_guest_state', JSON.stringify(raw));

    const second = await claimDailyCheckin();
    expect(second.daySlot).toBe(2);
    expect(second.rewardRm).toBe(CHECKIN_REWARDS_RM[1]);
    expect(second.profile.checkinStreak).toBe(2);
  });

  it('tracks daily quest progress & milestones after completing a balanced day', async () => {
    await signInAsGuest(
      'Veggie Champ',
      'female',
      {
        hairStyle: 'bob',
        hairColor: '#2B1B12',
        topColor: '#00B894',
        bottomColor: '#3A4F7A',
        accessory: 'none',
      },
      'en',
    );

    await buyFood('cf_garlic_broccoli', 'fresh', 'lunch');
    await buyFood('cr_oyster_kailan', 'fresh', 'lunch');
    const fed = await buyFood('cr_watercress_soup', 'fresh', 'dinner');

    const settled = await completeDayStool({
      dayNumber: 1,
      bristolType: 4,
      colorVariant: 'green',
      healthScore: 122,
      minigameStats: {
        underSec: 0.4,
        perfectSec: 5.2,
        overSec: 0.4,
        hemorrhoidCount: 0,
        hemorrhoidTriggered: false,
        finalPerfectZoneWidth: 0.16,
      },
      mealsSummary: fed.dailyMeals,
      af1Triggered: false,
      af2Triggered: false,
      actionTaken: 'appraised',
      flushEarnings: 0,
      appraisalFee: 12,
      critiqueEn: 'Awesome!',
      critiqueZh: '太强了！',
      passiveEffectCode: 'health_plus_5',
      passiveEffectValue: 5,
    });

    expect(settled.profile.healthyStoolStreak).toBe(1);
    expect(settled.profile.bestHealthScore).toBe(122);
    expect(settled.profile.totalAppraisals).toBe(1);
    expect(settled.profile.totalVeggiesEaten).toBe(3);

    const qVeggie = await claimDailyQuest('eat_2_veggies');
    expect(qVeggie.rewardRm).toBe(6);
    await expect(claimDailyQuest('eat_2_veggies')).rejects.toThrow(/already claimed/i);

    const qTour = await claimDailyQuest('tour_2_shops');
    expect(qTour.rewardRm).toBe(7);

    const qPush = await claimDailyQuest('steady_push');
    expect(qPush.rewardRm).toBe(8);

    const mAppraise = await claimMilestone('first_appraise');
    expect(mAppraise.rewardRm).toBe(10);
    const mScore = await claimMilestone('score_110');
    expect(mScore.rewardRm).toBe(15);
    await expect(claimMilestone('score_110')).rejects.toThrow(/already claimed/i);
  });
});
