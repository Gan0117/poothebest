import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buyFood,
  completeDayStool,
  loadProfile,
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

describe('buyFood persistence & invariants (guest mode)', () => {
  beforeEach(() => {
    const ls = mockStorage();
    vi.stubGlobal('window', {
      localStorage: ls,
      sessionStorage: mockStorage(),
      location: { origin: 'http://localhost:5173', pathname: '/', search: '', hash: '' },
    });
  });

  it('persists dailyMeals across reload, enforces congee/drink/fullness rules, and clears on day completion', async () => {
    const { profile } = await signInAsGuest('Test Boss', 'male', {
      hairStyle: 'short',
      hairColor: '#2B1B12',
      topColor: '#38B75D',
      bottomColor: '#3A4F7A',
      accessory: 'none',
    }, 'en');
    expect(profile?.money).toBe(30);
    expect(profile?.dailyMeals).toEqual([]);

    // Buy roasted chicken rice (RM 8.50, fullness 44)
    const afterMeal1 = await buyFood('cr_roasted_chicken_rice', 'fresh', 'breakfast');
    expect(afterMeal1.money).toBe(21.5);
    expect(afterMeal1.dailyMeals).toHaveLength(1);

    // Simulated page reload reads persisted dailyMeals
    const reloaded = await loadProfile();
    expect(reloaded?.money).toBe(21.5);
    expect(reloaded?.dailyMeals).toHaveLength(1);
    expect(reloaded?.dailyMeals[0].foodId).toBe('cr_roasted_chicken_rice');

    // Reject nonsensical spicy status on drink
    await expect(buyFood('mamak_milo_ais', 'extra_spicy', 'lunch')).rejects.toThrow(/Invalid status/);

    // Enforce max 1 free plain congee per day
    await buyFood('free_plain_congee', null, 'lunch');
    await expect(buyFood('free_plain_congee', null, 'dinner')).rejects.toThrow(/congee/i);

    // Eat enough to hit fullness cap (44 + 35 + 24 = 103 >= 100), then next order rejects
    await buyFood('cf_white_rice', null, 'dinner');
    await expect(buyFood('sm_banana', null, 'dinner')).rejects.toThrow(/full/i);

    // Completing day clears dailyMeals and increments day
    const completed = await completeDayStool({
      dayNumber: 1,
      bristolType: 3,
      colorVariant: 'brown',
      healthScore: 60,
      minigameStats: {
        underSec: 1,
        perfectSec: 4,
        overSec: 1,
        hemorrhoidCount: 0,
        hemorrhoidTriggered: false,
        finalPerfectZoneWidth: 0.16,
      },
      mealsSummary: [],
      af1Triggered: false,
      af2Triggered: false,
      actionTaken: 'flushed',
      flushEarnings: 18,
      appraisalFee: 0,
      critiqueEn: '',
      critiqueZh: '',
      passiveEffectCode: 'health_plus_3',
      passiveEffectValue: 3,
    });
    expect(completed.profile.currentDay).toBe(2);
    expect(completed.profile.dailyMeals).toEqual([]);
    expect(completed.profile.poorStoolStreak).toBe(0);

    // Reject <30% fullness when not an AF1 emergency
    await expect(
      completeDayStool({
        dayNumber: 2,
        bristolType: 3,
        colorVariant: 'brown',
        healthScore: 60,
        minigameStats: {
          underSec: 1,
          perfectSec: 4,
          overSec: 1,
          hemorrhoidCount: 0,
          hemorrhoidTriggered: false,
          finalPerfectZoneWidth: 0.16,
        },
        mealsSummary: [],
        af1Triggered: false,
        af2Triggered: false,
        actionTaken: 'flushed',
        flushEarnings: 18,
        appraisalFee: 0,
        critiqueEn: '',
        critiqueZh: '',
        passiveEffectCode: 'health_plus_3',
        passiveEffectValue: 3,
      }),
    ).rejects.toThrow(/30%/);

    // Consecutive poor stools increment poorStoolStreak and reduce flush earnings progressively
    await buyFood('free_plain_congee', null, 'breakfast');
    const poor1 = await completeDayStool({
      dayNumber: 2,
      bristolType: 1,
      colorVariant: 'brown',
      healthScore: 20,
      minigameStats: {
        underSec: 4,
        perfectSec: 2,
        overSec: 0,
        hemorrhoidCount: 0,
        hemorrhoidTriggered: false,
        finalPerfectZoneWidth: 0.16,
      },
      mealsSummary: [],
      af1Triggered: false,
      af2Triggered: true,
      actionTaken: 'flushed',
      flushEarnings: 0,
      appraisalFee: 0,
      critiqueEn: '',
      critiqueZh: '',
      passiveEffectCode: 'health_plus_3',
      passiveEffectValue: 3,
    });
    expect(poor1.profile.poorStoolStreak).toBe(1);

    await buyFood('free_plain_congee', null, 'breakfast');
    const poor2 = await completeDayStool({
      dayNumber: 3,
      bristolType: 1,
      colorVariant: 'brown',
      healthScore: 20,
      minigameStats: {
        underSec: 4,
        perfectSec: 2,
        overSec: 0,
        hemorrhoidCount: 0,
        hemorrhoidTriggered: false,
        finalPerfectZoneWidth: 0.16,
      },
      mealsSummary: [],
      af1Triggered: false,
      af2Triggered: true,
      actionTaken: 'flushed',
      flushEarnings: 0,
      appraisalFee: 0,
      critiqueEn: '',
      critiqueZh: '',
      passiveEffectCode: 'health_plus_3',
      passiveEffectValue: 3,
    });
    expect(poor2.profile.poorStoolStreak).toBe(2);
    expect(poor2.record.flushEarnings).toBeLessThan(poor1.record.flushEarnings);

    // A healthy stool resets poorStoolStreak back to 0
    await buyFood('free_plain_congee', null, 'breakfast');
    const recovered = await completeDayStool({
      dayNumber: 4,
      bristolType: 4,
      colorVariant: 'brown',
      healthScore: 88,
      minigameStats: {
        underSec: 0.5,
        perfectSec: 5,
        overSec: 0.5,
        hemorrhoidCount: 0,
        hemorrhoidTriggered: false,
        finalPerfectZoneWidth: 0.16,
      },
      mealsSummary: [],
      af1Triggered: false,
      af2Triggered: false,
      actionTaken: 'flushed',
      flushEarnings: 0,
      appraisalFee: 0,
      critiqueEn: '',
      critiqueZh: '',
      passiveEffectCode: 'health_plus_5',
      passiveEffectValue: 5,
    });
    expect(recovered.profile.poorStoolStreak).toBe(0);
  });
});
