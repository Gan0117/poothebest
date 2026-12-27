import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buyFood,
  completeDayStool,
  equipRankedStool,
  getRankedStoolDetail,
  mapRankedStoolDetail,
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

describe('ranked stool detail mapping & guest fallback', () => {
  beforeEach(() => {
    vi.stubGlobal('window', {
      localStorage: mockStorage(),
      sessionStorage: mockStorage(),
      location: { origin: 'http://localhost:5173', pathname: '/', search: '', hash: '' },
    });
  });

  it('normalizes legacy partial avatarConfig, numeric strings, and missing mealsSummary', () => {
    const mapped = mapRankedStoolDetail({
      userId: '11111111-1111-1111-1111-111111111111',
      username: 'Boss Kopi',
      gender: 'female',
      avatarConfig: {
        hairStyle: 'bun',
        topColor: '#FF5A36',
      },
      ownerCurrentDay: '9',
      rank: '2',
      totalRanked: '12',
      stoolRecordId: '22222222-2222-2222-2222-222222222222',
      stoolDayNumber: '7',
      stoolName: 'Golden Smooth Snake',
      bristolType: '4',
      colorVariant: 'brown',
      healthScore: '92',
      minigameStats: null,
      mealsSummary: null,
      af1Triggered: false,
      af2Triggered: false,
      critiqueEn: 'Museum piece!',
      critiqueZh: '博物馆级杰作！',
      passiveEffectCode: 'health_plus_5',
      passiveEffectValue: '5',
      passiveEffectLabelEn: 'Health +5',
      passiveEffectLabelZh: '健康度 +5',
      updatedAt: '2026-12-27T10:00:00Z',
    });

    expect(mapped.ownerCurrentDay).toBe(9);
    expect(mapped.rank).toBe(2);
    expect(mapped.totalRanked).toBe(12);
    expect(mapped.stoolDayNumber).toBe(7);
    expect(mapped.bristolType).toBe(4);
    expect(mapped.healthScore).toBe(92);
    expect(mapped.passiveEffectValue).toBe(5);
    expect(mapped.mealsSummary).toEqual([]);
    expect(mapped.minigameStats).toBeNull();
    expect(mapped.avatarConfig.hairStyle).toBe('bun');
    expect(mapped.avatarConfig.topStyle).toBe('tshirt');
    expect(mapped.avatarConfig.bottomStyle).toBe('shorts');
    expect(mapped.avatarConfig.shoeStyle).toBe('sneakers');
    expect(mapped.avatarConfig.gear).toBe('none');
  });

  it('returns guest ranked detail with outfit and days, and null for unknown guest id', async () => {
    const { profile } = await signInAsGuest(
      'Detail Tester',
      'male',
      {
        hairStyle: 'curly',
        hairColor: '#5B3A29',
        topStyle: 'batik',
        topColor: '#6C5CE7',
        bottomStyle: 'sarong',
        bottomColor: '#3A4F7A',
        accessory: 'songkok',
        gear: 'crossbody',
        shoeStyle: 'sandals',
        shoeColor: '#1F2438',
      },
      'zh',
    );
    expect(profile).not.toBeNull();
    if (!profile) return;

    // Buy a meal so completeDayStool passes the 30% fullness check cleanly
    const fedProfile = await buyFood('cr_roasted_chicken_rice', 'fresh', 'lunch');
    expect(fedProfile.dailyMeals).toHaveLength(1);

    const completed = await completeDayStool({
      dayNumber: 1,
      bristolType: 4,
      colorVariant: 'brown',
      healthScore: 88,
      minigameStats: {
        underSec: 1.0,
        perfectSec: 4.5,
        overSec: 0.5,
        hemorrhoidCount: 0,
        hemorrhoidTriggered: false,
        finalPerfectZoneWidth: 0.16,
      },
      mealsSummary: fedProfile.dailyMeals,
      af1Triggered: false,
      af2Triggered: false,
      actionTaken: 'appraised',
      flushEarnings: 0,
      appraisalFee: 12,
      critiqueEn: 'Silky perfection!',
      critiqueZh: '丝滑巅峰！',
      passiveEffectCode: 'health_plus_5',
      passiveEffectValue: 5,
    });

    await equipRankedStool({
      stoolRecordId: completed.record.id,
      stoolName: 'Golden Smooth Snake',
      passiveEffectLabelEn: 'Health +5',
      passiveEffectLabelZh: '健康度 +5',
    });

    const detail = await getRankedStoolDetail(profile.id);
    expect(detail).not.toBeNull();
    expect(detail?.username).toBe('Detail Tester');
    expect(detail?.ownerCurrentDay).toBe(2);
    expect(detail?.stoolDayNumber).toBe(1);
    expect(detail?.avatarConfig.topStyle).toBe('batik');
    expect(detail?.avatarConfig.accessory).toBe('songkok');
    expect(detail?.critiqueZh).toBe('丝滑巅峰！');
    expect(detail?.mealsSummary).toHaveLength(1);

    const missing = await getRankedStoolDetail('guest-nonexistent-id');
    expect(missing).toBeNull();
  });
});
