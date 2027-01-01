import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ChevronLeft, Dices } from 'lucide-react';
import {
  getAudioPrefs,
  playAf1Alarm,
  playAppraiseCutscene,
  playAppraiseVerdict,
  playCoins,
  playCongee,
  playContainerSeal,
  playError,
  playFlush,
  playOrderFood,
  playPoopCutscene,
  playRevealPop,
  playShopSwitch,
  playUiTap,
  playWardrobeBuy,
  playWardrobeEquip,
  setBgmEnabled,
  setBgmScene,
  setSfxEnabled,
} from './audio/soundEngine';
import { AuthScreen } from './components/AuthScreen';
import { AvatarModal } from './components/AvatarModal';
import { BagModal } from './components/BagModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { OnboardingModal } from './components/OnboardingModal';
import { RewardsModal } from './components/RewardsModal';
import { ShopStreetPanel } from './components/ShopStreetPanel';
import { StoolRevealPanel } from './components/StoolRevealPanel';
import { ToiletMinigame } from './components/ToiletMinigame';
import { TopHud } from './components/TopHud';
import { I18N } from './data/i18n';
import { FREE_PLAIN_CONGEE } from './data/shops';
import { getPassiveEffectByCode } from './data/stoolEffects';
import { pickStoolCritique, resolveStoolArchetype } from './data/stoolStatuses';
import {
  aggregateNutrition,
  canGoToToilet,
  checkAf1Triggered,
  computeFlushEarnings,
  computeSellAppraisedEarnings,
  computeStoolMetrics,
  evaluateDailyStool,
  getAppraisalFee,
  getEffectiveFullness,
  getFullnessPenalty,
  getMaxFullness,
  hasEatenCongeeToday,
  OVER_EAT_BASE_THRESHOLD,
  type FullnessPenaltyResult,
} from './engine/nutrition';
import { StageCanvas, type SceneMode } from './scene/StageCanvas';
import {
  appraiseBagStool,
  buyCosmetics,
  buyFood,
  claimDailyCheckin,
  claimDailyQuest,
  claimMilestone,
  completeDayStool,
  equipRankedStool,
  extractOAuthErrorFromUrl,
  flushBagStool,
  getActiveRankedStool,
  getBagStools,
  getLeaderboardWithRank,
  loadProfile,
  removeStoolFromBag,
  saveProfile,
  saveStoolToBag,
  sellAppraisedStool,
  signOut,
  subscribeAuthState,
  upgradeBagCapacity,
} from './services/gameApi';
import type {
  AvatarConfig,
  ConsumedFood,
  FoodItem,
  FoodStatusId,
  Gender,
  Language,
  MinigameResult,
  PlayerProfile,
  RankingEntry,
  ShopId,
  StoolEvaluation,
  StoolPassiveEffect,
  StoolRecord,
} from './types/game';

type GamePhase = 'auth' | 'day' | 'wardrobe' | 'af1_alert' | 'toilet_intro' | 'toilet' | 'reveal';

const RANDOM_HAIR_STYLES: AvatarConfig['hairStyle'][] = ['short', 'bob', 'curly', 'bun'];
const RANDOM_HAIR_COLORS = ['#2B1B12', '#5B3A29', '#8D5524', '#C68B59', '#1E1E24', '#A83232'];
const RANDOM_TOP_STYLES: NonNullable<AvatarConfig['topStyle']>[] = [
  'tshirt',
  'apron',
  'hoodie',
  'batik',
  'baju_kurung',
  'jacket',
];
const RANDOM_TOP_COLORS = ['#00B894', '#FF5A36', '#6C5CE7', '#FFB800', '#3B82F6', '#1F2438', '#E0528A'];
const RANDOM_BOTTOM_STYLES: NonNullable<AvatarConfig['bottomStyle']>[] = [
  'shorts',
  'skirt',
  'pants',
  'sarong',
];
const RANDOM_BOTTOM_COLORS = ['#181C2E', '#3A4F7A', '#4E6B50', '#6E5A4F', '#8B2635', '#B56B45'];
const RANDOM_ACCESSORIES: AvatarConfig['accessory'][] = [
  'none',
  'cap',
  'glasses',
  'tudung',
  'sunglasses',
  'songkok',
  'headphones',
  'crown',
];
const RANDOM_GEARS: NonNullable<AvatarConfig['gear']>[] = ['none', 'scarf', 'crossbody', 'backpack'];
const RANDOM_SHOES: NonNullable<AvatarConfig['shoeStyle']>[] = ['sneakers', 'sandals', 'boots'];
const RANDOM_SHOE_COLORS = ['#3A2416', '#1F2438', '#FF5A36', '#00B894', '#FFB800', '#F7F9FC'];

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

const DEFAULT_AVATAR: AvatarConfig = {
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
};

const NO_FULLNESS_PENALTY: FullnessPenaltyResult = {
  kind: 'none',
  amountRm: 0,
  fullness: 0,
  threshold: 100,
};

function buildEvaluationFromRecord(
  record: StoolRecord,
  rankBonusPct: number,
  activeEffect: StoolPassiveEffect | null,
  poorStoolStreak: number,
): StoolEvaluation {
  const metrics = computeStoolMetrics(
    aggregateNutrition(record.mealsSummary),
    record.bristolType,
  );
  const archetype = resolveStoolArchetype({
    bristolType: record.bristolType,
    colorVariant: record.colorVariant,
    healthScore: record.healthScore,
    af1Triggered: record.af1Triggered,
    af2Triggered: record.af2Triggered,
    hemorrhoidCount: record.minigameStats?.hemorrhoidCount,
    hemorrhoidTriggered: record.minigameStats?.hemorrhoidTriggered,
    mealsSummary: record.mealsSummary,
    metrics,
  });
  const fallbackCritique = pickStoolCritique(
    archetype.id,
    record.dayNumber * 97 + record.healthScore * 7 + record.bristolType * 19,
    metrics,
  );
  const passiveEffect = getPassiveEffectByCode(record.passiveEffectCode);
  return {
    bristolType: record.bristolType,
    colorVariant: record.colorVariant,
    healthScore: record.healthScore,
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
    critiqueEn: record.critiqueEn || fallbackCritique.en,
    critiqueZh: record.critiqueZh || fallbackCritique.zh,
    af1Triggered: record.af1Triggered,
    af2Triggered: record.af2Triggered,
    flushBaseEarnings: computeFlushEarnings(
      record.bristolType,
      record.healthScore,
      rankBonusPct,
      activeEffect,
      poorStoolStreak,
    ),
    appraisalFee: record.appraisalFee || getAppraisalFee(activeEffect),
    passiveEffect,
    hasSteam: record.colorVariant === 'red' || record.bristolType >= 6,
    hasFlies:
      record.bristolType === 1 ||
      record.bristolType >= 6 ||
      record.af1Triggered ||
      record.healthScore < 35,
    hasSparkles: record.bristolType === 4 && record.healthScore >= 85,
  };
}

function reconcileEvaluationWithServer(
  baseEval: StoolEvaluation,
  record: StoolRecord,
): StoolEvaluation {
  const metrics = computeStoolMetrics(
    aggregateNutrition(record.mealsSummary),
    record.bristolType,
  );
  const archetype = resolveStoolArchetype({
    bristolType: record.bristolType,
    colorVariant: record.colorVariant,
    healthScore: record.healthScore,
    af1Triggered: record.af1Triggered,
    af2Triggered: record.af2Triggered,
    hemorrhoidCount: record.minigameStats?.hemorrhoidCount,
    hemorrhoidTriggered: record.minigameStats?.hemorrhoidTriggered,
    mealsSummary: record.mealsSummary,
    metrics,
  });
  const passiveEffect = getPassiveEffectByCode(record.passiveEffectCode);
  return {
    ...baseEval,
    bristolType: record.bristolType,
    colorVariant: record.colorVariant,
    healthScore: record.healthScore,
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
    af1Triggered: record.af1Triggered,
    af2Triggered: record.af2Triggered,
    flushBaseEarnings:
      record.actionTaken === 'flushed' ? record.flushEarnings : baseEval.flushBaseEarnings,
    appraisalFee:
      record.actionTaken === 'appraised' ? record.appraisalFee : baseEval.appraisalFee,
    passiveEffect,
    hasSparkles: record.bristolType === 4 && record.healthScore >= 85,
    hasSteam: record.colorVariant === 'red' || record.bristolType >= 6,
    hasFlies:
      record.bristolType === 1 ||
      record.bristolType >= 6 ||
      record.af1Triggered ||
      record.healthScore < 35,
  };
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [phase, setPhase] = useState<GamePhase>('auth');
  const [lang, setLang] = useState<Language>('en');
  const [profile, setProfile] = useState<PlayerProfile | null>(null);

  // Auth preview avatar state
  const [authGender, setAuthGender] = useState<Gender>('male');
  const [authUrlError, setAuthUrlError] = useState<string | null>(null);
  const [avatarConfig] = useState<AvatarConfig>(DEFAULT_AVATAR);
  const profileRef = useRef<PlayerProfile | null>(null);
  const authHydratingRef = useRef(false);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  // Day loop state
  const [isNight, setIsNight] = useState(false);
  const [bgmEnabled, setBgmEnabledState] = useState(() => getAudioPrefs().bgmEnabled);
  const [sfxEnabled, setSfxEnabledState] = useState(() => getAudioPrefs().sfxEnabled);
  const [activeShopId, setActiveShopId] = useState<ShopId | null>(null);
  const [transitionDir, setTransitionDir] = useState<-1 | 1>(1);
  const [consumedFoods, setConsumedFoods] = useState<ConsumedFood[]>([]);
  const [buyingFood, setBuyingFood] = useState(false);

  // Ranked / passive buff state
  const [activeRankedStool, setActiveRankedStool] = useState<RankingEntry | null>(null);
  const [rankBonusPct, setRankBonusPct] = useState(0);

  // Minigame telemetry & reveal state
  const [strainIntensity, setStrainIntensity] = useState(0);
  const [hemorrhoidFlash, setHemorrhoidFlash] = useState(false);
  const [minigameResult, setMinigameResult] = useState<MinigameResult | null>(null);
  const [evaluation, setEvaluation] = useState<StoolEvaluation | null>(null);
  const [revealDecision, setRevealDecision] = useState<
    'pending' | 'flushed' | 'appraised' | 'stored'
  >('pending');
  const [revealStartStreak, setRevealStartStreak] = useState(0);
  const [savedRecord, setSavedRecord] = useState<StoolRecord | null>(null);
  const [revealBusy, setRevealBusy] = useState(false);
  const [appraisalIntro, setAppraisalIntro] = useState(false);
  const [revealFromBag, setRevealFromBag] = useState(false);
  const [revealError, setRevealError] = useState<string | null>(null);

  // Super Mega Container (bag) state
  const [bagStools, setBagStools] = useState<StoolRecord[]>([]);
  const [showBagModal, setShowBagModal] = useState(false);
  const [bagBusyId, setBagBusyId] = useState<string | null>(null);
  const [bagUpgrading, setBagUpgrading] = useState(false);

  // Modals & full-page wardrobe preview
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showRewardsModal, setShowRewardsModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeGender, setUpgradeGender] = useState<Gender>('male');
  const [previewGender, setPreviewGender] = useState<Gender>('male');
  const [previewAvatar, setPreviewAvatar] = useState<AvatarConfig>(DEFAULT_AVATAR);
  const [wardrobeYaw, setWardrobeYaw] = useState(0);
  const wardrobeDragRef = useRef<{ startX: number; startYaw: number; active: boolean }>({
    startX: 0,
    startYaw: 0,
    active: false,
  });

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const activeEffect: StoolPassiveEffect | null = useMemo(() => {
    if (!activeRankedStool) return null;
    return getPassiveEffectByCode(activeRankedStool.passiveEffectCode);
  }, [activeRankedStool]);

  const fullness = useMemo(() => getEffectiveFullness(consumedFoods), [consumedFoods]);
  const maxFullness = useMemo(
    () => getMaxFullness(Boolean(profile?.debuffAf1MaxFullness), activeEffect),
    [profile?.debuffAf1MaxFullness, activeEffect],
  );

  const hydrateRanking = useCallback(async (userId: string) => {
    try {
      const [ranked, lb, bag] = await Promise.all([
        getActiveRankedStool(userId),
        getLeaderboardWithRank(50),
        getBagStools(),
      ]);
      setActiveRankedStool(ranked);
      setRankBonusPct(lb.rankBonusPct);
      setBagStools(bag);
    } catch {
      // Non-fatal: continue playing if leaderboard lookup fails offline
    }
  }, []);

  // Load existing session on mount (handles PKCE OAuth redirect return & errors)
  useEffect(() => {
    let active = true;
    const oauthErr = extractOAuthErrorFromUrl();
    if (oauthErr) {
      setAuthUrlError(oauthErr);
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    (async () => {
      try {
        const hadCodeParam = new URLSearchParams(window.location.search).has('code');
        const existing = await loadProfile();
        if (hadCodeParam) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        if (!active) return;
        if (existing) {
          const restoredMeals = existing.dailyMeals ?? [];
          setProfile(existing);
          setLang(existing.language);
          setPreviewGender(existing.gender);
          setPreviewAvatar(existing.avatarConfig);
          setConsumedFoods(restoredMeals);
          setShowOnboarding(!existing.onboardingCompleted);
          setPhase(
            restoredMeals.length > 0 && checkAf1Triggered(restoredMeals) ? 'af1_alert' : 'day',
          );
          void hydrateRanking(existing.id);
        } else {
          setPhase('auth');
        }
      } catch {
        if (active) setPhase('auth');
      } finally {
        if (active) setBooting(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [hydrateRanking]);

  // Escape closes active overlay modals or leaves wardrobe
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showLeaderboard) setShowLeaderboard(false);
      else if (showBagModal) setShowBagModal(false);
      else if (showUpgradeModal) setShowUpgradeModal(false);
      else if (phase === 'wardrobe' && profile) {
        setPreviewGender(profile.gender);
        setPreviewAvatar(profile.avatarConfig);
        setPhase('day');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showLeaderboard, showBagModal, showUpgradeModal, phase, profile]);

  // Sync dynamic BGM track seamlessly across 1.5s intros & active gameplay scenes
  useEffect(() => {
    if (phase === 'auth') {
      setBgmScene('none');
    } else if (phase === 'toilet_intro' || phase === 'toilet') {
      setBgmScene('toilet');
    } else if (appraisalIntro || (phase === 'reveal' && revealDecision === 'appraised')) {
      setBgmScene('appraise');
    } else if (phase === 'reveal') {
      setBgmScene('night');
    } else if (phase === 'wardrobe') {
      setBgmScene('day');
    } else if (phase === 'day') {
      setBgmScene(isNight ? 'night' : 'day');
    } else {
      setBgmScene('none');
    }
  }, [phase, isNight, revealDecision, appraisalIntro]);

  const handleToggleBgm = useCallback(() => {
    setBgmEnabledState((prev) => {
      const next = !prev;
      setBgmEnabled(next);
      playUiTap();
      return next;
    });
  }, []);

  const handleToggleSfx = useCallback(() => {
    setSfxEnabledState((prev) => {
      const next = !prev;
      setSfxEnabled(next);
      if (next) playUiTap();
      return next;
    });
  }, []);

  // 1.5s Pooping Time cutscene transitions smoothly into toilet minigame
  useEffect(() => {
    if (phase !== 'toilet_intro') return;
    const timer = window.setTimeout(() => {
      setPhase('toilet');
    }, 1500);
    return () => {
      window.clearTimeout(timer);
    };
  }, [phase]);

  const t = I18N[lang];

  const handleAuthenticated = useCallback(
    (nextProfile: PlayerProfile) => {
      const restoredMeals = nextProfile.dailyMeals ?? [];
      setAuthUrlError(null);
      setProfile(nextProfile);
      setLang(nextProfile.language);
      setPreviewGender(nextProfile.gender);
      setPreviewAvatar(nextProfile.avatarConfig);
      setShowUpgradeModal(false);
      setShowOnboarding(!nextProfile.onboardingCompleted);
      setActiveShopId(null);
      setConsumedFoods(restoredMeals);
      setIsNight(false);
      setMinigameResult(null);
      setEvaluation(null);
      setSavedRecord(null);
      setRevealDecision('pending');
      setRevealError(null);
      setPhase(
        restoredMeals.length > 0 && checkAf1Triggered(restoredMeals) ? 'af1_alert' : 'day',
      );
      void hydrateRanking(nextProfile.id);
    },
    [hydrateRanking],
  );

  // Hydrate profile when Supabase Auth transitions to SIGNED_IN (e.g. OAuth callback)
  useEffect(() => {
    return subscribeAuthState((session) => {
      const current = profileRef.current;
      if (current && current.id === session.user.id && !current.isGuest) return;
      if (authHydratingRef.current) return;
      authHydratingRef.current = true;
      void loadProfile(session.user.id)
        .then((loaded) => {
          if (loaded) handleAuthenticated(loaded);
        })
        .catch(() => {
          // Leave current view intact if session hydration fails transiently
        })
        .finally(() => {
          authHydratingRef.current = false;
        });
    });
  }, [handleAuthenticated]);

  const handleToggleLang = useCallback(async () => {
    const nextLang: Language = lang === 'en' ? 'zh' : 'en';
    setLang(nextLang);
    if (profile) {
      try {
        const updated = await saveProfile({ language: nextLang });
        setProfile(updated);
      } catch {
        // Keep local language toggle responsive even if offline
      }
    }
  }, [lang, profile]);

  const handleCompleteOnboarding = useCallback(async () => {
    setShowOnboarding(false);
    if (!profile) return;
    try {
      const updated = await saveProfile({ onboardingCompleted: true });
      setProfile(updated);
    } catch {
      setProfile((prev) => (prev ? { ...prev, onboardingCompleted: true } : prev));
    }
  }, [profile]);

  const handleClaimCheckin = useCallback(async () => {
    const res = await claimDailyCheckin();
    setProfile(res.profile);
    showToast(
      lang === 'zh'
        ? `签到成功！入账 +RM ${res.rewardRm.toFixed(2)}`
        : `Checked in! +RM ${res.rewardRm.toFixed(2)}`,
    );
  }, [lang, showToast]);

  const handleClaimQuest = useCallback(
    async (questId: string) => {
      const res = await claimDailyQuest(questId);
      setProfile(res.profile);
      showToast(
        lang === 'zh'
          ? `任务奖励已领取！+RM ${res.rewardRm.toFixed(2)}`
          : `Quest claimed! +RM ${res.rewardRm.toFixed(2)}`,
      );
    },
    [lang, showToast],
  );

  const handleClaimMilestone = useCallback(
    async (milestoneId: string) => {
      const res = await claimMilestone(milestoneId);
      setProfile(res.profile);
      showToast(
        lang === 'zh'
          ? `成就奖励已领取！+RM ${res.rewardRm.toFixed(2)}`
          : `Milestone claimed! +RM ${res.rewardRm.toFixed(2)}`,
      );
    },
    [lang, showToast],
  );

  const handleOpenUpgrade = useCallback(() => {
    if (profile) setUpgradeGender(profile.gender);
    setShowUpgradeModal(true);
  }, [profile]);

  const handleOpenAvatar = useCallback(() => {
    if (!profile) return;
    setPreviewGender(profile.gender);
    setPreviewAvatar(profile.avatarConfig);
    setWardrobeYaw(0);
    setPhase('wardrobe');
  }, [profile]);

  const handleCloseWardrobe = useCallback(() => {
    if (profile) {
      setPreviewGender(profile.gender);
      setPreviewAvatar(profile.avatarConfig);
    }
    setPhase('day');
  }, [profile]);

  const handleRandomizeWardrobe = useCallback(() => {
    const nextGender: Gender = Math.random() > 0.5 ? 'female' : 'male';
    setPreviewGender(nextGender);
    setPreviewAvatar({
      hairStyle: pickRandom(RANDOM_HAIR_STYLES),
      hairColor: pickRandom(RANDOM_HAIR_COLORS),
      topStyle: pickRandom(RANDOM_TOP_STYLES),
      topColor: pickRandom(RANDOM_TOP_COLORS),
      bottomStyle: pickRandom(RANDOM_BOTTOM_STYLES),
      bottomColor: pickRandom(RANDOM_BOTTOM_COLORS),
      accessory: pickRandom(RANDOM_ACCESSORIES),
      gear: pickRandom(RANDOM_GEARS),
      shoeStyle: pickRandom(RANDOM_SHOES),
      shoeColor: pickRandom(RANDOM_SHOE_COLORS),
    });
  }, []);

  const handleSaveAvatar = useCallback(
    async (nextGender: Gender, nextConfig: AvatarConfig) => {
      const updated = await saveProfile({ gender: nextGender, avatarConfig: nextConfig });
      setProfile(updated);
      setPreviewGender(updated.gender);
      setPreviewAvatar(updated.avatarConfig);
      setPhase('day');
      playWardrobeEquip();
      showToast(lang === 'zh' ? '造型已保存！' : 'Fresh look saved!');
    },
    [lang, showToast],
  );

  const handleBuyAndSaveAvatar = useCallback(
    async (itemIds: string[], nextGender: Gender, nextConfig: AvatarConfig) => {
      const afterBuy = await buyCosmetics(itemIds);
      setProfile(afterBuy);
      const updated = await saveProfile({ gender: nextGender, avatarConfig: nextConfig });
      setProfile(updated);
      setPreviewGender(updated.gender);
      setPreviewAvatar(updated.avatarConfig);
      setPhase('day');
      playWardrobeBuy();
      showToast(lang === 'zh' ? '已购买并换上新穿搭！' : 'Bought & equipped new look!');
    },
    [lang, showToast],
  );

  const handleSignOut = useCallback(async () => {
    try {
      await signOut();
    } catch {
      // ignore error and clear local view
    }
    setProfile(null);
    setActiveRankedStool(null);
    setRankBonusPct(0);
    setBagStools([]);
    setConsumedFoods([]);
    setActiveShopId(null);
    setShowBagModal(false);
    setShowLeaderboard(false);
    setShowUpgradeModal(false);
    setShowOnboarding(false);
    setAppraisalIntro(false);
    setIsNight(false);
    setPhase('auth');
  }, []);

  const handleBuyFood = useCallback(
    async (food: FoodItem, statusId: FoodStatusId | null, pricePaid: number) => {
      if (!profile || buyingFood) return;
      if (fullness >= maxFullness) {
        showToast(t.shops.fullHint);
        return;
      }
      if (food.id === FREE_PLAIN_CONGEE.id && hasEatenCongeeToday(consumedFoods)) {
        showToast(t.shops.congeeLimitHit);
        return;
      }
      if (profile.money < pricePaid) {
        showToast(t.shops.brokeHint);
        return;
      }

      setBuyingFood(true);
      try {
        const updatedProfile = await buyFood(food.id, statusId, 'breakfast');
        const nextFoods = updatedProfile.dailyMeals;
        setProfile(updatedProfile);
        setConsumedFoods(nextFoods);

        if (checkAf1Triggered(nextFoods, activeEffect)) {
          setActiveShopId(null);
          playAf1Alarm();
          setPhase('af1_alert');
          return;
        }

        const nextFull = getEffectiveFullness(nextFoods);
        if (nextFull > Math.max(OVER_EAT_BASE_THRESHOLD, maxFullness)) {
          playError();
          showToast(
            lang === 'zh'
              ? '🏥 吃撑啦！闹肚子看医生，结算扣 -RM 10'
              : '🏥 Overate! Doctor visit on settlement: -RM 10',
          );
          return;
        }

        if (food.id === FREE_PLAIN_CONGEE.id) {
          playCongee();
        } else {
          playOrderFood();
        }
        showToast(`${t.shops.tapauDone} (${lang === 'zh' ? food.nameZh : food.nameEn})`);
      } catch (err) {
        playError();
        showToast(err instanceof Error ? err.message : t.shops.brokeHint);
      } finally {
        setBuyingFood(false);
      }
    },
    [
      profile,
      buyingFood,
      fullness,
      maxFullness,
      consumedFoods,
      activeEffect,
      lang,
      t.shops.fullHint,
      t.shops.congeeLimitHit,
      t.shops.brokeHint,
      t.shops.tapauDone,
      showToast,
    ],
  );

  const handleSelectShop = useCallback((shopId: ShopId | null, dir: -1 | 1 = 1) => {
    setTransitionDir(dir);
    setActiveShopId(shopId);
    playShopSwitch();
  }, []);

  const handleGoToilet = useCallback(
    (forceEmergency = false) => {
      if (!forceEmergency && !canGoToToilet(fullness, maxFullness)) {
        playError();
        showToast(t.shops.minFullnessHint);
        return;
      }
      setActiveShopId(null);
      setIsNight(true);
      setStrainIntensity(0);
      setHemorrhoidFlash(false);
      playPoopCutscene();
      setPhase('toilet_intro');
    },
    [fullness, maxFullness, showToast, t.shops.minFullnessHint],
  );

  const handleTelemetry = useCallback((strain: number, flash: boolean) => {
    setStrainIntensity(strain);
    setHemorrhoidFlash(flash);
  }, []);

  const handleToiletComplete = useCallback(
    (result: MinigameResult) => {
      if (!profile) return;
      const evalRes = evaluateDailyStool({
        consumedFoods,
        minigameResult: result,
        prevAf2Debuff: profile.debuffAf2Constipation,
        activeEffect,
        rankBonusPct,
        poorStoolStreak: profile.poorStoolStreak,
        healthyStoolStreak: profile.healthyStoolStreak,
        dayNumber: profile.currentDay,
      });
      setRevealStartStreak(profile.poorStoolStreak);
      setMinigameResult(result);
      setEvaluation(evalRes);
      setRevealDecision('pending');
      setSavedRecord(null);
      setRevealError(null);
      setStrainIntensity(0);
      setHemorrhoidFlash(false);
      playRevealPop();
      setPhase('reveal');
    },
    [profile, consumedFoods, activeEffect, rankBonusPct],
  );

  const handleFlush = useCallback(async () => {
    if (!profile || !evaluation || !minigameResult || revealBusy) return;
    setRevealBusy(true);
    setRevealError(null);
    try {
      const res = await completeDayStool({
        dayNumber: profile.currentDay,
        bristolType: evaluation.bristolType,
        colorVariant: evaluation.colorVariant,
        healthScore: evaluation.healthScore,
        minigameStats: minigameResult,
        mealsSummary: consumedFoods,
        af1Triggered: evaluation.af1Triggered,
        af2Triggered: evaluation.af2Triggered,
        actionTaken: 'flushed',
        flushEarnings: evaluation.flushBaseEarnings,
        appraisalFee: 0,
        critiqueEn: evaluation.critiqueEn,
        critiqueZh: evaluation.critiqueZh,
        passiveEffectCode: evaluation.passiveEffect.code,
        passiveEffectValue: evaluation.passiveEffect.value,
      });
      setProfile(res.profile);
      setSavedRecord(res.record);
      setEvaluation((prev) => (prev ? reconcileEvaluationWithServer(prev, res.record) : prev));
      playFlush();
      setRevealDecision('flushed');
    } catch (err) {
      setRevealError(err instanceof Error ? err.message : 'Failed to flush stool.');
    } finally {
      setRevealBusy(false);
    }
  }, [profile, evaluation, minigameResult, consumedFoods, revealBusy]);

  const handleAppraise = useCallback(async () => {
    if (!profile || !evaluation || !minigameResult || revealBusy) return;
    if (profile.money < evaluation.appraisalFee) {
      setRevealError(t.reveal.cannotAffordAppraise);
      return;
    }
    setRevealBusy(true);
    setRevealError(null);
    setAppraisalIntro(true);
    playAppraiseCutscene();
    try {
      const [res] = await Promise.all([
        completeDayStool({
          dayNumber: profile.currentDay,
          bristolType: evaluation.bristolType,
          colorVariant: evaluation.colorVariant,
          healthScore: evaluation.healthScore,
          minigameStats: minigameResult,
          mealsSummary: consumedFoods,
          af1Triggered: evaluation.af1Triggered,
          af2Triggered: evaluation.af2Triggered,
          actionTaken: 'appraised',
          flushEarnings: 0,
          appraisalFee: evaluation.appraisalFee,
          critiqueEn: evaluation.critiqueEn,
          critiqueZh: evaluation.critiqueZh,
          passiveEffectCode: evaluation.passiveEffect.code,
          passiveEffectValue: evaluation.passiveEffect.value,
        }),
        sleep(1500),
      ]);
      setProfile(res.profile);
      setSavedRecord(res.record);
      setEvaluation((prev) => (prev ? reconcileEvaluationWithServer(prev, res.record) : prev));
      playAppraiseVerdict(res.record.healthScore);
      setRevealDecision('appraised');
    } catch (err) {
      setRevealError(err instanceof Error ? err.message : 'Failed to appraise stool.');
    } finally {
      setAppraisalIntro(false);
      setRevealBusy(false);
    }
  }, [profile, evaluation, minigameResult, consumedFoods, revealBusy, t.reveal.cannotAffordAppraise]);

  const handleFinishReveal = useCallback(() => {
    if (!revealFromBag) {
      setConsumedFoods([]);
    }
    setActiveShopId(null);
    setIsNight(false);
    setMinigameResult(null);
    setEvaluation(null);
    setSavedRecord(null);
    setRevealDecision('pending');
    setAppraisalIntro(false);
    setRevealFromBag(false);
    setRevealError(null);
    setPhase('day');
  }, [revealFromBag]);

  const handleSellToAppraiser = useCallback(async () => {
    if (!savedRecord || revealBusy) return;
    if (savedRecord.inBag && !revealFromBag) return;
    setRevealBusy(true);
    setRevealError(null);
    try {
      if (revealFromBag && savedRecord.inBag) {
        await removeStoolFromBag(savedRecord.id);
        setBagStools((prev) => prev.filter((r) => r.id !== savedRecord.id));
      }
      const res = await sellAppraisedStool(savedRecord.id);
      setProfile(res.profile);
      playCoins();
      showToast(
        `${t.reveal.soldToast} +RM ${res.record.flushEarnings.toFixed(2)}`,
      );
      handleFinishReveal();
    } catch (err) {
      setRevealError(err instanceof Error ? err.message : 'Could not sell stool.');
    } finally {
      setRevealBusy(false);
    }
  }, [savedRecord, revealBusy, revealFromBag, t.reveal.soldToast, showToast, handleFinishReveal]);

  const handleEquipRanked = useCallback(async () => {
    if (!savedRecord || !evaluation || revealBusy) return;
    setRevealBusy(true);
    setRevealError(null);
    try {
      const entry = await equipRankedStool({
        stoolRecordId: savedRecord.id,
        stoolName: lang === 'zh' ? evaluation.stoolNameZh : evaluation.stoolNameEn,
        passiveEffectLabelEn: evaluation.passiveEffect.labelEn,
        passiveEffectLabelZh: evaluation.passiveEffect.labelZh,
      });
      setActiveRankedStool(entry);
      if (profile && !profile.isGuest) {
        void hydrateRanking(profile.id);
      }
      playWardrobeBuy();
      showToast(
        lang === 'zh' ? '已上榜并激活被动效果！' : 'Throne claimed & passive buff activated!',
      );
      handleFinishReveal();
    } catch (err) {
      setRevealError(err instanceof Error ? err.message : 'Could not place on ranking.');
    } finally {
      setRevealBusy(false);
    }
  }, [savedRecord, evaluation, revealBusy, lang, profile, hydrateRanking, showToast, handleFinishReveal]);

  const handleStoreInBag = useCallback(async () => {
    if (!profile || !evaluation || !minigameResult || revealBusy) return;
    if (bagStools.length >= profile.bagCapacity) {
      setRevealError(t.bag.fullHint);
      return;
    }
    setRevealBusy(true);
    setRevealError(null);
    try {
      const res = await completeDayStool({
        dayNumber: profile.currentDay,
        bristolType: evaluation.bristolType,
        colorVariant: evaluation.colorVariant,
        healthScore: evaluation.healthScore,
        minigameStats: minigameResult,
        mealsSummary: consumedFoods,
        af1Triggered: evaluation.af1Triggered,
        af2Triggered: evaluation.af2Triggered,
        actionTaken: 'stored',
        storeInBag: true,
        flushEarnings: 0,
        appraisalFee: 0,
        critiqueEn: evaluation.critiqueEn,
        critiqueZh: evaluation.critiqueZh,
        passiveEffectCode: evaluation.passiveEffect.code,
        passiveEffectValue: evaluation.passiveEffect.value,
      });
      setProfile(res.profile);
      setSavedRecord(res.record);
      setEvaluation((prev) => (prev ? reconcileEvaluationWithServer(prev, res.record) : prev));
      setBagStools((prev) => [res.record, ...prev.filter((r) => r.id !== res.record.id)]);
      setRevealDecision('stored');
      playContainerSeal();
      showToast(lang === 'zh' ? '已收进真空无敌保留罐！' : 'Sealed in Super Mega Container!');
    } catch (err) {
      setRevealError(err instanceof Error ? err.message : t.bag.fullHint);
    } finally {
      setRevealBusy(false);
    }
  }, [profile, evaluation, minigameResult, consumedFoods, revealBusy, bagStools.length, lang, t.bag.fullHint, showToast]);

  const handleSaveAppraisedToBag = useCallback(async () => {
    if (!profile || !savedRecord || revealBusy || savedRecord.inBag) return;
    if (bagStools.length >= profile.bagCapacity) {
      setRevealError(t.bag.fullHint);
      return;
    }
    setRevealBusy(true);
    setRevealError(null);
    try {
      const updated = await saveStoolToBag(savedRecord.id);
      setSavedRecord(updated);
      setBagStools((prev) => [updated, ...prev.filter((r) => r.id !== updated.id)]);
      playContainerSeal();
      showToast(lang === 'zh' ? '已收藏进真空无敌保留罐！' : 'Saved to Super Mega Container!');
    } catch (err) {
      setRevealError(err instanceof Error ? err.message : t.bag.fullHint);
    } finally {
      setRevealBusy(false);
    }
  }, [profile, savedRecord, revealBusy, bagStools.length, lang, t.bag.fullHint, showToast]);

  const handleUpgradeBagCapacity = useCallback(async () => {
    setBagUpgrading(true);
    try {
      const updated = await upgradeBagCapacity();
      setProfile(updated);
      playCoins();
    } finally {
      setBagUpgrading(false);
    }
  }, []);

  const handleFlushBagStool = useCallback(
    async (record: StoolRecord) => {
      setBagBusyId(record.id);
      try {
        const earnings = computeFlushEarnings(
          record.bristolType,
          record.healthScore,
          rankBonusPct,
          activeEffect,
          profile?.poorStoolStreak ?? 0,
        );
        const res = await flushBagStool(record.id, earnings);
        setProfile(res.profile);
        setBagStools((prev) => prev.filter((r) => r.id !== record.id));
        playFlush();
        showToast(
          lang === 'zh'
            ? `哗啦冲掉！入账 +RM ${res.record.flushEarnings.toFixed(2)}`
            : `Flushed from jar! +RM ${res.record.flushEarnings.toFixed(2)}`,
        );
      } finally {
        setBagBusyId(null);
      }
    },
    [profile?.poorStoolStreak, rankBonusPct, activeEffect, lang, showToast],
  );

  const handleAppraiseBagStool = useCallback(
    async (record: StoolRecord) => {
      if (!profile) return;
      const fee = getAppraisalFee(activeEffect);
      if (profile.money < fee) {
        playError();
        showToast(t.reveal.cannotAffordAppraise);
        return;
      }
      setBagBusyId(record.id);
      setShowBagModal(false);
      setEvaluation(
        buildEvaluationFromRecord(record, rankBonusPct, activeEffect, profile.poorStoolStreak),
      );
      setMinigameResult(record.minigameStats);
      setSavedRecord(record);
      setRevealFromBag(true);
      setRevealDecision('pending');
      setRevealError(null);
      setActiveShopId(null);
      setIsNight(true);
      setPhase('reveal');
      setAppraisalIntro(true);
      setRevealBusy(true);
      playAppraiseCutscene();

      try {
        const [res] = await Promise.all([
          appraiseBagStool(record.id, fee),
          sleep(1500),
        ]);
        setProfile(res.profile);
        setBagStools((prev) => prev.map((r) => (r.id === record.id ? res.record : r)));
        setSavedRecord(res.record);
        setEvaluation(
          buildEvaluationFromRecord(
            res.record,
            rankBonusPct,
            activeEffect,
            res.profile.poorStoolStreak,
          ),
        );
        setRevealDecision('appraised');
        playAppraiseVerdict(res.record.healthScore);
      } catch (err) {
        playError();
        setPhase('day');
        setIsNight(false);
        setRevealFromBag(false);
        setMinigameResult(null);
        setEvaluation(null);
        setSavedRecord(null);
        setShowBagModal(true);
        showToast(err instanceof Error ? err.message : t.reveal.cannotAffordAppraise);
        throw err;
      } finally {
        setAppraisalIntro(false);
        setRevealBusy(false);
        setBagBusyId(null);
      }
    },
    [profile, activeEffect, rankBonusPct, showToast, t.reveal.cannotAffordAppraise],
  );

  const handleEquipBagStool = useCallback(
    async (record: StoolRecord) => {
      setBagBusyId(record.id);
      try {
        const effect = getPassiveEffectByCode(record.passiveEffectCode);
        const metrics = computeStoolMetrics(
          aggregateNutrition(record.mealsSummary),
          record.bristolType,
        );
        const archetype = resolveStoolArchetype({
          bristolType: record.bristolType,
          colorVariant: record.colorVariant,
          healthScore: record.healthScore,
          af1Triggered: record.af1Triggered,
          af2Triggered: record.af2Triggered,
          hemorrhoidCount: record.minigameStats?.hemorrhoidCount,
          hemorrhoidTriggered: record.minigameStats?.hemorrhoidTriggered,
          mealsSummary: record.mealsSummary,
          metrics,
        });
        const entry = await equipRankedStool({
          stoolRecordId: record.id,
          stoolName: lang === 'zh' ? archetype.nameZh : archetype.nameEn,
          passiveEffectLabelEn: effect.labelEn,
          passiveEffectLabelZh: effect.labelZh,
        });
        setActiveRankedStool(entry);
        if (profile && !profile.isGuest) {
          void hydrateRanking(profile.id);
        }
        playWardrobeBuy();
        showToast(
          lang === 'zh' ? '已挂上榜并激活被动效果！' : 'Equipped & passive buff activated!',
        );
      } finally {
        setBagBusyId(null);
      }
    },
    [lang, profile, hydrateRanking, showToast],
  );

  const handleDiscardBagStool = useCallback(async (record: StoolRecord) => {
    setBagBusyId(record.id);
    try {
      await removeStoolFromBag(record.id);
      setBagStools((prev) => prev.filter((r) => r.id !== record.id));
    } finally {
      setBagBusyId(null);
    }
  }, []);

  // Compute 3D Stage mode
  const stageMode: SceneMode = useMemo(() => {
    if (phase === 'auth') return 'auth';
    if (phase === 'wardrobe') return 'wardrobe';
    if (phase === 'day') return activeShopId ? 'shop' : 'street';
    if (phase === 'af1_alert' || phase === 'toilet_intro' || phase === 'toilet') return 'toilet';
    if (phase === 'reveal') {
      return revealDecision === 'appraised' || appraisalIntro ? 'appraise' : 'reveal';
    }
    return 'street';
  }, [phase, activeShopId, revealDecision, appraisalIntro]);

  const effectiveIsNight =
    phase === 'toilet_intro' || phase === 'toilet' || phase === 'reveal' || phase === 'af1_alert'
      ? true
      : phase === 'wardrobe'
        ? false
        : isNight;
  const stageGender = phase === 'wardrobe' ? previewGender : profile?.gender ?? authGender;
  const stageAvatar = phase === 'wardrobe' ? previewAvatar : profile?.avatarConfig ?? avatarConfig;

  const isFullScreenDay = phase === 'day' && Boolean(profile) && !booting;
  const isWardrobe = phase === 'wardrobe' && Boolean(profile);
  const introCutscene =
    phase === 'toilet_intro' ? 'toilet' : appraisalIntro ? 'appraise' : null;

  return (
    <div className="app-viewport">
      <main className="app-shell">
        {/* 3D Stage Zone (Full-Screen during daytime exploration; Studio turntable in Wardrobe) */}
        <section
          className={`stage-zone ${isFullScreenDay ? 'stage-zone--fullscreen' : ''} ${
            isWardrobe ? 'stage-zone--wardrobe' : ''
          } ${effectiveIsNight ? 'stage-zone--night' : ''} ${
            hemorrhoidFlash ? 'stage-zone--pain' : ''
          }`}
          aria-label="PooTheBest 3D stage"
        >
          <StageCanvas
            mode={stageMode}
            isNight={effectiveIsNight}
            gender={stageGender}
            avatarConfig={stageAvatar}
            activeShopId={activeShopId}
            transitionDir={transitionDir}
            wardrobeYaw={wardrobeYaw}
            introCutscene={introCutscene}
            stoolEval={phase === 'reveal' ? evaluation : null}
            rankedStool={activeRankedStool}
            strainIntensity={phase === 'toilet' ? strainIntensity : 0}
            hemorrhoidFlash={hemorrhoidFlash}
          />

          {hemorrhoidFlash && <div className="stage-pain-vignette" aria-hidden="true" />}

          {/* Full-page Wardrobe Stage Header + 360° Drag Zone */}
          {isWardrobe && profile && (
            <>
              <div className="wardrobe-top-bar">
                <button
                  type="button"
                  className="wardrobe-back-btn"
                  onClick={handleCloseWardrobe}
                >
                  <ChevronLeft size={16} />
                  <span>{t.avatar.backBtn}</span>
                </button>
                <span className="wardrobe-money-pill tabular">
                  RM {profile.money.toFixed(2)}
                </span>
                <button
                  type="button"
                  className="wardrobe-back-btn"
                  onClick={handleRandomizeWardrobe}
                >
                  <Dices size={15} />
                  <span>{t.avatar.randomizeBtn}</span>
                </button>
              </div>
              <div
                className="wardrobe-drag-zone"
                aria-label={t.avatar.dragToRotate}
                onPointerDown={(e) => {
                  wardrobeDragRef.current = {
                    startX: e.clientX,
                    startYaw: wardrobeYaw,
                    active: true,
                  };
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore if unsupported
                  }
                }}
                onPointerMove={(e) => {
                  if (!wardrobeDragRef.current.active) return;
                  const dx = e.clientX - wardrobeDragRef.current.startX;
                  setWardrobeYaw(wardrobeDragRef.current.startYaw + dx * 0.012);
                }}
                onPointerUp={() => {
                  wardrobeDragRef.current.active = false;
                }}
                onPointerCancel={() => {
                  wardrobeDragRef.current.active = false;
                }}
              />
              <div className="wardrobe-rotate-hint">{t.avatar.dragToRotate}</div>
            </>
          )}

          {/* Minimal frosted EN | 中文 pill on Auth stage */}
          {phase === 'auth' && (
            <div className="auth-lang-float" role="group" aria-label="Language">
              <button
                type="button"
                className={`auth-lang-float__btn ${lang === 'en' ? 'auth-lang-float__btn--active' : ''}`}
                onClick={() => setLang('en')}
              >
                EN
              </button>
              <button
                type="button"
                className={`auth-lang-float__btn ${lang === 'zh' ? 'auth-lang-float__btn--active' : ''}`}
                onClick={() => setLang('zh')}
              >
                中文
              </button>
            </div>
          )}

          {/* Top panel bar ONLY displayed on main page */}
          {profile && phase === 'day' && (
            <TopHud
              profile={profile}
              lang={lang}
              isNight={effectiveIsNight}
              canToggleDayNight
              bagCount={bagStools.length}
              bagCapacity={profile.bagCapacity}
              activeEffect={activeEffect}
              bgmEnabled={bgmEnabled}
              sfxEnabled={sfxEnabled}
              onToggleBgm={handleToggleBgm}
              onToggleSfx={handleToggleSfx}
              onToggleLang={handleToggleLang}
              onToggleNight={() => setIsNight((prev) => !prev)}
              onOpenAvatar={handleOpenAvatar}
              onOpenBag={() => setShowBagModal(true)}
              onOpenLeaderboard={() => setShowLeaderboard(true)}
              onOpenRewards={() => setShowRewardsModal(true)}
              onSignOut={handleSignOut}
              onOpenUpgrade={handleOpenUpgrade}
            />
          )}

          {isFullScreenDay && profile && (
            <ShopStreetPanel
              lang={lang}
              currentDay={profile.currentDay}
              money={profile.money}
              fullness={fullness}
              maxFullness={maxFullness}
              activeShopId={activeShopId}
              consumedFoods={consumedFoods}
              buying={buyingFood}
              onSelectShop={handleSelectShop}
              onBuyFood={handleBuyFood}
              onGoToilet={() => handleGoToilet(false)}
            />
          )}
        </section>

        {/* Bottom Sheet (Auth, Wardrobe, Toilet Minigame, and Reveal/Appraisal phases) */}
        {!isFullScreenDay && (
          <section className={`panel-zone ${isWardrobe ? 'panel-zone--wardrobe' : ''}`}>
            <div className="sheet-grab-bar" aria-hidden="true">
              <span className="sheet-grab-pill" />
            </div>

            {isWardrobe && profile ? (
              <AvatarModal
                lang={lang}
                gender={previewGender}
                avatarConfig={previewAvatar}
                savedGender={profile.gender}
                savedAvatarConfig={profile.avatarConfig}
                ownedCosmetics={profile.ownedCosmetics}
                money={profile.money}
                onPreviewChange={(nextGender, nextConfig) => {
                  setPreviewGender(nextGender);
                  setPreviewAvatar(nextConfig);
                }}
                onSaveOwned={handleSaveAvatar}
                onBuyAndSave={handleBuyAndSaveAvatar}
              />
            ) : (
              <div className="panel-scroll">
                {booting ? (
                  <div
                    className="bento-card row-center"
                    style={{ justifyContent: 'center', padding: 28, marginTop: 12 }}
                  >
                    <span className="spinner" />
                    <strong className="font-display">{t.loading}</strong>
                  </div>
                ) : phase === 'auth' ? (
                  <AuthScreen
                    mode="full"
                    lang={lang}
                    gender={authGender}
                    avatarConfig={avatarConfig}
                    initialError={authUrlError}
                    onLangChange={setLang}
                    onGenderChange={setAuthGender}
                    onAuthenticated={handleAuthenticated}
                  />
                ) : phase === 'toilet' && profile ? (
                  <ToiletMinigame
                    lang={lang}
                    hasAf2Debuff={profile.debuffAf2Constipation}
                    activeEffect={activeEffect}
                    onTelemetry={handleTelemetry}
                    onComplete={handleToiletComplete}
                  />
                ) : phase === 'reveal' && profile && evaluation && minigameResult ? (
                  <StoolRevealPanel
                    lang={lang}
                    evaluation={evaluation}
                    minigameResult={minigameResult}
                    money={profile.money}
                    isGuest={profile.isGuest}
                    rankBonusPct={rankBonusPct}
                    poorStoolStreak={revealFromBag ? 0 : revealStartStreak}
                    fromBag={revealFromBag}
                    fullnessPenalty={
                      revealFromBag
                        ? NO_FULLNESS_PENALTY
                        : getFullnessPenalty(
                            getEffectiveFullness(consumedFoods),
                            maxFullness,
                            evaluation.af1Triggered,
                          )
                    }
                    activeEffect={activeEffect}
                    currentRanked={activeRankedStool}
                    bagCount={bagStools.length}
                    bagCapacity={profile.bagCapacity}
                    decision={revealDecision}
                    savedRecord={savedRecord}
                    sellAppraisedAmount={computeSellAppraisedEarnings()}
                    busy={revealBusy}
                    error={revealError}
                    onFlush={handleFlush}
                    onAppraise={handleAppraise}
                    onStoreInBag={handleStoreInBag}
                    onSaveAppraisedToBag={handleSaveAppraisedToBag}
                    onEquipRanked={handleEquipRanked}
                    onSellToAppraiser={handleSellToAppraiser}
                    onNextDay={handleFinishReveal}
                    onOpenUpgrade={handleOpenUpgrade}
                  />
                ) : null}
              </div>
            )}
          </section>
        )}

        {/* 1.5s Fancy Pooping Time Intro Cutscene */}
        {phase === 'toilet_intro' && (
          <div className="poop-cutscene-overlay" role="status" aria-live="assertive">
            <div className="poop-cutscene__rays" aria-hidden="true" />
            <div className="poop-cutscene__core">
              <span className="pill pill--ink" style={{ fontSize: '0.72rem' }}>
                {t.cutscene.poopBadge}
              </span>
              <div className="poop-cutscene__emoji" aria-hidden="true">
                🚽⚡🔥
              </div>
              <h2 className="poop-cutscene__title">{t.cutscene.poopTitle}</h2>
              <p className="poop-cutscene__sub">{t.cutscene.poopSub}</p>
              <div className="poop-cutscene__bar" aria-hidden="true">
                <div className="poop-cutscene__bar-fill" />
              </div>
              <strong style={{ fontSize: '0.8rem', letterSpacing: '0.06em' }}>
                {t.cutscene.poopReady}
              </strong>
            </div>
          </div>
        )}

        {/* 1.5s Theatrical Appraisal Intro Cutscene */}
        {appraisalIntro && (
          <div className="appraise-cutscene-overlay" role="status" aria-live="assertive">
            <div className="appraise-cutscene__spot" aria-hidden="true" />
            <span className="pill pill--durian-solid" style={{ fontSize: '0.7rem', zIndex: 2 }}>
              {t.cutscene.appraiseBadge}
            </span>
            <div className="appraise-cutscene__emblem" aria-hidden="true">
              🧐✨
            </div>
            <h2 className="appraise-cutscene__title">{t.cutscene.appraiseTitle}</h2>
            <p className="appraise-cutscene__sub">{t.cutscene.appraiseSub}</p>
            <div className="appraise-cutscene__bar" aria-hidden="true">
              <div className="appraise-cutscene__bar-fill" />
            </div>
          </div>
        )}

        {/* AF1 Emergency Alert Modal */}
        {phase === 'af1_alert' && (
          <div className="modal-backdrop" role="alertdialog" aria-modal="true">
            <div className="modal-card modal-card--danger stack-md" style={{ textAlign: 'center' }}>
              <div
                style={{
                  width: 66,
                  height: 66,
                  margin: '0 auto',
                  borderRadius: 20,
                  background: 'var(--cili-soft)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '2.1rem',
                }}
                aria-hidden="true"
              >
                🚨💩
              </div>
              <div className="stack-xs" style={{ alignItems: 'center' }}>
                <span className="pill pill--cili-solid">
                  <AlertTriangle size={12} /> {lang === 'zh' ? '肠胃紧急警报' : 'TUMMY EMERGENCY'}
                </span>
                <h2 style={{ margin: '2px 0 0', color: 'var(--cili-dark)', fontSize: '1.28rem' }}>
                  {t.alerts.af1Title}
                </h2>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-soft)', lineHeight: 1.45 }}>
                  {t.alerts.af1Body}
                </p>
              </div>
              <button
                type="button"
                className="pop-btn pop-btn--cili pop-btn--block"
                onClick={() => handleGoToilet(true)}
              >
                {lang === 'zh' ? '冲去厕所！' : 'Rush to Toilet!'}
              </button>
            </div>
          </div>
        )}

        {/* Onboarding Modal */}
        {showOnboarding && profile && (
          <OnboardingModal lang={lang} onComplete={handleCompleteOnboarding} />
        )}

        {/* Super Mega Container (Bag) Modal */}
        {showBagModal && profile && (
          <BagModal
            lang={lang}
            bagStools={bagStools}
            bagCapacity={profile.bagCapacity}
            money={profile.money}
            appraisalFee={getAppraisalFee(activeEffect)}
            currentRanked={activeRankedStool}
            busyId={bagBusyId}
            upgrading={bagUpgrading}
            onUpgradeCapacity={handleUpgradeBagCapacity}
            onFlushStored={handleFlushBagStool}
            onAppraiseStored={handleAppraiseBagStool}
            onEquipAppraised={handleEquipBagStool}
            onDiscard={handleDiscardBagStool}
            onClose={() => setShowBagModal(false)}
          />
        )}

        {/* Leaderboard Modal */}
        {showLeaderboard && profile && (
          <LeaderboardModal
            lang={lang}
            currentUserId={profile.id}
            isGuest={profile.isGuest}
            activeEffect={activeEffect}
            onRankBonusLoaded={setRankBonusPct}
            onOpenUpgrade={handleOpenUpgrade}
            onClose={() => setShowLeaderboard(false)}
          />
        )}

        {/* Rewards & Daily Check-In Modal */}
        {showRewardsModal && profile && (
          <RewardsModal
            lang={lang}
            profile={profile}
            onClaimCheckin={handleClaimCheckin}
            onClaimQuest={handleClaimQuest}
            onClaimMilestone={handleClaimMilestone}
            onClose={() => setShowRewardsModal(false)}
          />
        )}

        {/* Guest -> Sign Up Upgrade Modal */}
        {showUpgradeModal && profile && (
          <AuthScreen
            mode="upgrade"
            lang={lang}
            gender={upgradeGender}
            avatarConfig={profile.avatarConfig}
            initialUsername={profile.username}
            onLangChange={setLang}
            onGenderChange={setUpgradeGender}
            onAuthenticated={handleAuthenticated}
            onClose={() => setShowUpgradeModal(false)}
          />
        )}

        {/* Floating Toast */}
        {toast && (
          <div className="toast-pill" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </main>
    </div>
  );
}
