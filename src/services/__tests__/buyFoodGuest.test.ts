import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buyCosmetics,
  buyFood,
  completeDayStool,
  equipRankedStool,
  loadProfile,
  saveStoolToBag,
  sellAppraisedStool,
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

  it('supports purchasing wardrobe cosmetics and selling appraised stools at flat RM 5', async () => {
    const { profile } = await signInAsGuest('Fashion Boss', 'male', {
      hairStyle: 'short',
      hairColor: '#2B1B12',
      topStyle: 'tshirt',
      topColor: '#38B75D',
      bottomStyle: 'shorts',
      bottomColor: '#3A4F7A',
      accessory: 'none',
      gear: 'none',
      shoeStyle: 'sneakers',
      shoeColor: '#3A2416',
    }, 'en');
    expect(profile?.money).toBe(30);

    // Reject purchasing beyond wallet
    await expect(buyCosmetics(['acc:crown'])).rejects.toThrow(/Insufficient/i);

    // Buy sandals (RM 8) + cap (RM 10) = RM 18 -> RM 12 left
    const afterBuy = await buyCosmetics(['shoe:sandals', 'acc:cap']);
    expect(afterBuy.money).toBe(12);
    expect(afterBuy.ownedCosmetics).toContain('shoe:sandals');
    expect(afterBuy.ownedCosmetics).toContain('acc:cap');

    // Re-buying already-owned items charges RM 0
    const afterRebuy = await buyCosmetics(['shoe:sandals', 'acc:cap']);
    expect(afterRebuy.money).toBe(12);

    // Reload persists ownedCosmetics
    const reloaded = await loadProfile();
    expect(reloaded?.ownedCosmetics).toContain('shoe:sandals');
    expect(reloaded?.ownedCosmetics).toContain('acc:cap');

    // Appraise a stool (fee RM 12 -> RM 0 left), then sell to Appraiser for flat RM 5.00
    await buyFood('free_plain_congee', null, 'breakfast');
    const appraised = await completeDayStool({
      dayNumber: 1,
      bristolType: 4,
      colorVariant: 'brown',
      healthScore: 85,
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
      actionTaken: 'appraised',
      flushEarnings: 0,
      appraisalFee: 12,
      critiqueEn: '',
      critiqueZh: '',
      passiveEffectCode: 'health_plus_5',
      passiveEffectValue: 5,
    });
    expect(appraised.profile.money).toBe(0);

    const sold = await sellAppraisedStool(appraised.record.id);
    expect(sold.record.actionTaken).toBe('sold');
    expect(sold.record.flushEarnings).toBe(5);
    expect(sold.profile.money).toBe(5);

    // Cannot double-sell an already sold stool
    await expect(sellAppraisedStool(appraised.record.id)).rejects.toThrow(/appraised/i);

    // Cannot sell a stool saved in container or equipped on ranking
    await buyFood('free_plain_congee', null, 'breakfast');
    const inBagRec = await completeDayStool({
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
      actionTaken: 'appraised',
      flushEarnings: 0,
      appraisalFee: 0,
      critiqueEn: '',
      critiqueZh: '',
      passiveEffectCode: 'health_plus_3',
      passiveEffectValue: 3,
    });
    await saveStoolToBag(inBagRec.record.id);
    await expect(sellAppraisedStool(inBagRec.record.id)).rejects.toThrow(/container/i);

    await buyFood('free_plain_congee', null, 'breakfast');
    const rankedRec = await completeDayStool({
      dayNumber: 3,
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
      actionTaken: 'appraised',
      flushEarnings: 0,
      appraisalFee: 0,
      critiqueEn: '',
      critiqueZh: '',
      passiveEffectCode: 'health_plus_5',
      passiveEffectValue: 5,
    });
    await equipRankedStool({
      stoolRecordId: rankedRec.record.id,
      stoolName: 'Golden Classic',
      passiveEffectLabelEn: '+5 Health',
      passiveEffectLabelZh: '+5 健康',
    });
    await expect(sellAppraisedStool(rankedRec.record.id)).rejects.toThrow(/ranked/i);
  });

  it('applies -RM 6 undereat and -RM 10 overeat penalties on settlement and clamps wallet >= 0', async () => {
    await signInAsGuest('Penalty Boss', 'male', {
      hairStyle: 'short',
      hairColor: '#2B1B12',
      topStyle: 'tshirt',
      topColor: '#38B75D',
      bottomStyle: 'shorts',
      bottomColor: '#3A4F7A',
      accessory: 'none',
      gear: 'none',
      shoeStyle: 'sneakers',
      shoeColor: '#3A2416',
    }, 'en');

    // Day 1: Undereat (free congee = 35 < 50) -> -RM 6.00 on settlement
    await buyFood('free_plain_congee', null, 'breakfast');
    const under = await completeDayStool({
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
      flushEarnings: 0,
      appraisalFee: 0,
      critiqueEn: '',
      critiqueZh: '',
      passiveEffectCode: 'health_plus_3',
      passiveEffectValue: 3,
    });
    const expectedAfterUnder = Math.max(0, Math.round((30 + under.record.flushEarnings - 6) * 100) / 100);
    expect(under.profile.money).toBe(expectedAfterUnder);

    // Day 2: Overeat (44 + 35 + 24 = 103 > 100) -> -RM 10.00 doctor bill on settlement
    const m1 = await buyFood('cr_roasted_chicken_rice', 'fresh', 'breakfast');
    const m2 = await buyFood('free_plain_congee', null, 'lunch');
    const m3 = await buyFood('cf_white_rice', null, 'dinner');
    expect(m1.dailyMeals.length + m2.dailyMeals.length + m3.dailyMeals.length).toBeGreaterThan(0);
    const over = await completeDayStool({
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
      flushEarnings: 0,
      appraisalFee: 0,
      critiqueEn: '',
      critiqueZh: '',
      passiveEffectCode: 'health_plus_3',
      passiveEffectValue: 3,
    });
    const expectedAfterOver = Math.max(0, Math.round((m3.money + over.record.flushEarnings - 10) * 100) / 100);
    expect(over.profile.money).toBe(expectedAfterOver);

    // Day 3: Low wallet clamp (spend down, appraise, undereat -RM 6 -> never negative)
    await buyFood('free_plain_congee', null, 'breakfast');
    const clamped = await completeDayStool({
      dayNumber: 3,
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
      actionTaken: 'appraised',
      flushEarnings: 0,
      appraisalFee: over.profile.money,
      critiqueEn: '',
      critiqueZh: '',
      passiveEffectCode: 'health_plus_3',
      passiveEffectValue: 3,
    });
    expect(clamped.profile.money).toBe(0);
  });
});
