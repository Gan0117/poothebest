import type { Session } from '@supabase/supabase-js';
import { getEffectiveFoodPrice, FOOD_STATUSES } from '../data/foodStatuses';
import {
  CHECKIN_REWARDS_RM,
  DAILY_QUESTS,
  EMPTY_DAILY_QUEST_PROGRESS,
  getMalaysiaDateStr,
  getNormalizedDailyQuestProgress,
  getPreviousDateStr,
  MILESTONES,
} from '../data/rewards';
import { getFoodById, VEGGIE_FOOD_IDS } from '../data/shops';
import {
  canGoToToilet,
  computeFlushEarnings,
  computeSellAppraisedEarnings,
  getEffectiveFullness,
  getFullnessPenalty,
  getMaxFullness,
  hasEatenCongeeToday,
  isHealthyStool,
  isPoorStool,
} from '../engine/nutrition';
import { getPassiveEffectByCode } from '../data/stoolEffects';
import {
  getCosmeticItem,
  normalizeOwnedCosmetics,
} from '../data/wardrobeCatalog';
import { supabase } from '../lib/supabase';
import type {
  AvatarConfig,
  BristolType,
  ConsumedFood,
  DailyQuestProgress,
  FoodStatusId,
  Gender,
  Language,
  MealSlot,
  MinigameResult,
  PassiveEffectCode,
  PlayerProfile,
  RankedStoolDetail,
  RankingEntry,
  StoolColorVariant,
  StoolRecord,
} from '../types/game';

const GUEST_STORAGE_KEY = 'poothebest_guest_state';
const OAUTH_PREFS_STORAGE_KEY = 'poothebest_pending_oauth_prefs';
const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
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

interface GuestState {
  profile: PlayerProfile;
  records: StoolRecord[];
  activeRanking: RankingEntry | null;
}

interface ProfileRow {
  id: string;
  username: string;
  gender: Gender;
  avatar_config: Partial<AvatarConfig> | null;
  language: Language;
  money: number | string;
  current_day: number;
  daily_meals?: ConsumedFood[] | null;
  poor_stool_streak?: number | null;
  healthy_stool_streak?: number | null;
  checkin_streak?: number | null;
  last_checkin_date?: string | null;
  best_health_score?: number | null;
  total_appraisals?: number | null;
  total_veggies_eaten?: number | null;
  claimed_milestones?: string[] | null;
  daily_quest_date?: string | null;
  daily_quest_progress?: Partial<DailyQuestProgress> | null;
  bag_capacity?: number;
  owned_cosmetics?: string[] | null;
  onboarding_completed: boolean;
  debuff_af1_max_fullness: boolean;
  debuff_af2_constipation: boolean;
}

interface StoolRecordRow {
  id: string;
  user_id: string;
  day_number: number;
  bristol_type: number;
  color_variant: StoolColorVariant;
  health_score: number;
  minigame_stats: MinigameResult;
  meals_summary: ConsumedFood[];
  af1_triggered: boolean;
  af2_triggered: boolean;
  action_taken: 'flushed' | 'appraised' | 'stored' | 'sold';
  in_bag?: boolean;
  flush_earnings: number | string;
  appraisal_fee: number | string;
  critique_en: string;
  critique_zh: string;
  passive_effect_code: PassiveEffectCode;
  passive_effect_value: number | string;
  created_at: string;
}

interface RankingRow {
  user_id: string;
  stool_record_id: string;
  username: string;
  stool_name: string;
  bristol_type: number;
  color_variant: StoolColorVariant;
  health_score: number;
  passive_effect_code: PassiveEffectCode;
  passive_effect_value: number | string;
  passive_effect_label_en: string;
  passive_effect_label_zh: string;
  updated_at: string;
  rank?: number;
}

interface LeaderboardRpcResponse {
  entries: RankingRow[];
  callerRank: number | null;
  totalRanked: number;
  rankBonusPct: number;
}

export interface RankedStoolDetailRow {
  userId: string;
  username: string;
  gender: Gender;
  avatarConfig?: Partial<AvatarConfig> | null;
  ownerCurrentDay: number | string;
  rank: number | string;
  totalRanked: number | string;
  stoolRecordId: string;
  stoolDayNumber: number | string;
  stoolName: string;
  bristolType: number | string;
  colorVariant: StoolColorVariant;
  healthScore: number | string;
  minigameStats?: MinigameResult | null;
  mealsSummary?: ConsumedFood[] | null;
  af1Triggered?: boolean;
  af2Triggered?: boolean;
  critiqueEn?: string | null;
  critiqueZh?: string | null;
  passiveEffectCode: PassiveEffectCode;
  passiveEffectValue: number | string;
  passiveEffectLabelEn?: string | null;
  passiveEffectLabelZh?: string | null;
  updatedAt: string;
}

export function mapRankedStoolDetail(raw: RankedStoolDetailRow): RankedStoolDetail {
  return {
    userId: raw.userId,
    username: raw.username,
    gender: raw.gender === 'female' ? 'female' : 'male',
    avatarConfig: normalizeAvatarConfig(raw.avatarConfig),
    ownerCurrentDay: Number(raw.ownerCurrentDay ?? 1),
    rank: Number(raw.rank ?? 1),
    totalRanked: Number(raw.totalRanked ?? 1),
    stoolRecordId: raw.stoolRecordId,
    stoolDayNumber: Number(raw.stoolDayNumber ?? 1),
    stoolName: raw.stoolName,
    bristolType: Number(raw.bristolType) as BristolType,
    colorVariant: raw.colorVariant,
    healthScore: Number(raw.healthScore ?? 0),
    minigameStats: raw.minigameStats ?? null,
    mealsSummary: Array.isArray(raw.mealsSummary) ? raw.mealsSummary : [],
    af1Triggered: Boolean(raw.af1Triggered),
    af2Triggered: Boolean(raw.af2Triggered),
    critiqueEn: raw.critiqueEn ?? '',
    critiqueZh: raw.critiqueZh ?? '',
    passiveEffectCode: raw.passiveEffectCode,
    passiveEffectValue: Number(raw.passiveEffectValue ?? 0),
    passiveEffectLabelEn: raw.passiveEffectLabelEn ?? '',
    passiveEffectLabelZh: raw.passiveEffectLabelZh ?? '',
    updatedAt: raw.updatedAt,
  };
}

interface CompleteDayRpcResponse {
  record: StoolRecordRow;
  profile: ProfileRow;
}

export interface AuthResult {
  profile: PlayerProfile | null;
  needsEmailConfirmation: boolean;
  isLocalGuest: boolean;
}

export interface ProfileUpdates {
  username?: string;
  gender?: Gender;
  avatarConfig?: AvatarConfig;
  language?: Language;
  onboardingCompleted?: boolean;
}

export interface CompleteDayStoolPayload {
  dayNumber: number;
  bristolType: BristolType;
  colorVariant: StoolColorVariant;
  healthScore: number;
  minigameStats: MinigameResult;
  mealsSummary: ConsumedFood[];
  af1Triggered: boolean;
  af2Triggered: boolean;
  actionTaken: 'flushed' | 'appraised' | 'stored' | 'sold';
  storeInBag?: boolean;
  flushEarnings: number;
  appraisalFee: number;
  critiqueEn: string;
  critiqueZh: string;
  passiveEffectCode: PassiveEffectCode;
  passiveEffectValue: number;
}

export interface CompleteDayStoolResult {
  record: StoolRecord;
  profile: PlayerProfile;
}

export interface EquipRankedStoolPayload {
  stoolRecordId: string;
  stoolName: string;
  passiveEffectLabelEn: string;
  passiveEffectLabelZh: string;
}

export interface LeaderboardResponse {
  entries: RankingEntry[];
  callerRank: number | null;
  totalRanked: number;
  rankBonusPct: number;
}

function normalizeAvatarConfig(raw: Partial<AvatarConfig> | null | undefined): AvatarConfig {
  return { ...DEFAULT_AVATAR_CONFIG, ...(raw ?? {}) };
}

function roundRm(value: number): number {
  return Math.round(value * 100) / 100;
}

function mapProfileRow(row: ProfileRow, isGuest: boolean): PlayerProfile {
  const avatarConfig = normalizeAvatarConfig(row.avatar_config);
  return {
    id: row.id,
    isGuest,
    username: row.username,
    gender: row.gender,
    avatarConfig,
    language: row.language,
    money: Number(row.money),
    currentDay: Number(row.current_day),
    dailyMeals: Array.isArray(row.daily_meals) ? row.daily_meals : [],
    poorStoolStreak: Number(row.poor_stool_streak ?? 0),
    healthyStoolStreak: Number(row.healthy_stool_streak ?? 0),
    checkinStreak: Number(row.checkin_streak ?? 0),
    lastCheckinDate: row.last_checkin_date ?? null,
    bestHealthScore: Number(row.best_health_score ?? 0),
    totalAppraisals: Number(row.total_appraisals ?? 0),
    totalVeggiesEaten: Number(row.total_veggies_eaten ?? 0),
    claimedMilestones: Array.isArray(row.claimed_milestones) ? row.claimed_milestones : [],
    dailyQuestDate: row.daily_quest_date ?? null,
    dailyQuestProgress: {
      veggiesToday: Number(row.daily_quest_progress?.veggiesToday ?? 0),
      shopsToday: Number(row.daily_quest_progress?.shopsToday ?? 0),
      flawlessPushToday: Number(row.daily_quest_progress?.flawlessPushToday ?? 0),
      claimedIds: Array.isArray(row.daily_quest_progress?.claimedIds)
        ? row.daily_quest_progress.claimedIds
        : [],
    },
    bagCapacity: Number(row.bag_capacity ?? 5),
    ownedCosmetics: normalizeOwnedCosmetics(row.owned_cosmetics, avatarConfig, row.gender),
    onboardingCompleted: Boolean(row.onboarding_completed),
    debuffAf1MaxFullness: Boolean(row.debuff_af1_max_fullness),
    debuffAf2Constipation: Boolean(row.debuff_af2_constipation),
  };
}

function mapStoolRecordRow(row: StoolRecordRow): StoolRecord {
  return {
    id: row.id,
    userId: row.user_id,
    dayNumber: Number(row.day_number),
    bristolType: Number(row.bristol_type) as BristolType,
    colorVariant: row.color_variant,
    healthScore: Number(row.health_score),
    minigameStats: row.minigame_stats,
    mealsSummary: Array.isArray(row.meals_summary) ? row.meals_summary : [],
    af1Triggered: Boolean(row.af1_triggered),
    af2Triggered: Boolean(row.af2_triggered),
    actionTaken: row.action_taken,
    inBag: Boolean(row.in_bag),
    flushEarnings: Number(row.flush_earnings),
    appraisalFee: Number(row.appraisal_fee),
    critiqueEn: row.critique_en ?? '',
    critiqueZh: row.critique_zh ?? '',
    passiveEffectCode: row.passive_effect_code,
    passiveEffectValue: Number(row.passive_effect_value),
    createdAt: row.created_at,
  };
}

function mapRankingRow(row: RankingRow): RankingEntry {
  return {
    userId: row.user_id,
    stoolRecordId: row.stool_record_id,
    username: row.username,
    stoolName: row.stool_name,
    bristolType: Number(row.bristol_type) as BristolType,
    colorVariant: row.color_variant,
    healthScore: Number(row.health_score),
    passiveEffectCode: row.passive_effect_code,
    passiveEffectValue: Number(row.passive_effect_value),
    passiveEffectLabelEn: row.passive_effect_label_en ?? '',
    passiveEffectLabelZh: row.passive_effect_label_zh ?? '',
    updatedAt: row.updated_at,
    rank: row.rank !== undefined ? Number(row.rank) : undefined,
  };
}

function getStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function readGuestState(): GuestState | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuestState;
    if (!parsed?.profile) return null;
    return {
      profile: {
        ...parsed.profile,
        dailyMeals: Array.isArray(parsed.profile.dailyMeals) ? parsed.profile.dailyMeals : [],
        poorStoolStreak: Number(parsed.profile.poorStoolStreak ?? 0),
        healthyStoolStreak: Number(parsed.profile.healthyStoolStreak ?? 0),
        checkinStreak: Number(parsed.profile.checkinStreak ?? 0),
        lastCheckinDate: parsed.profile.lastCheckinDate ?? null,
        bestHealthScore: Number(parsed.profile.bestHealthScore ?? 0),
        totalAppraisals: Number(parsed.profile.totalAppraisals ?? 0),
        totalVeggiesEaten: Number(parsed.profile.totalVeggiesEaten ?? 0),
        claimedMilestones: Array.isArray(parsed.profile.claimedMilestones)
          ? parsed.profile.claimedMilestones
          : [],
        dailyQuestDate: parsed.profile.dailyQuestDate ?? null,
        dailyQuestProgress: parsed.profile.dailyQuestProgress
          ? {
              veggiesToday: Number(parsed.profile.dailyQuestProgress.veggiesToday ?? 0),
              shopsToday: Number(parsed.profile.dailyQuestProgress.shopsToday ?? 0),
              flawlessPushToday: Number(parsed.profile.dailyQuestProgress.flawlessPushToday ?? 0),
              claimedIds: Array.isArray(parsed.profile.dailyQuestProgress.claimedIds)
                ? parsed.profile.dailyQuestProgress.claimedIds
                : [],
            }
          : { ...EMPTY_DAILY_QUEST_PROGRESS },
        bagCapacity: Number(parsed.profile.bagCapacity ?? 5),
        ownedCosmetics: normalizeOwnedCosmetics(
          parsed.profile.ownedCosmetics,
          parsed.profile.avatarConfig,
          parsed.profile.gender,
        ),
      },
      records: Array.isArray(parsed.records)
        ? parsed.records.map((r) => ({ ...r, inBag: Boolean(r.inBag) }))
        : [],
      activeRanking: parsed.activeRanking ?? null,
    };
  } catch {
    return null;
  }
}

function writeGuestState(state: GuestState): void {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(GUEST_STORAGE_KEY, JSON.stringify(state));
}

function clearGuestState(): void {
  const storage = getStorage();
  if (!storage) return;
  storage.removeItem(GUEST_STORAGE_KEY);
}

interface PendingOAuthPrefs {
  gender: Gender;
  avatarConfig: AvatarConfig;
  language: Language;
}

function getSessionStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

function savePendingOAuthPrefs(prefs: PendingOAuthPrefs): void {
  const storage = getSessionStorage();
  if (!storage) return;
  try {
    storage.setItem(OAUTH_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

function consumePendingOAuthPrefs(): Partial<PendingOAuthPrefs> | null {
  const storage = getSessionStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(OAUTH_PREFS_STORAGE_KEY);
    if (!raw) return null;
    storage.removeItem(OAUTH_PREFS_STORAGE_KEY);
    return JSON.parse(raw) as Partial<PendingOAuthPrefs>;
  } catch {
    return null;
  }
}

export function getOAuthRedirectUrl(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${window.location.pathname}`;
}

export function extractOAuthErrorFromUrl(
  search = typeof window !== 'undefined' ? window.location.search : '',
  hash = typeof window !== 'undefined' ? window.location.hash : '',
): string | null {
  const searchParams = new URLSearchParams(search);
  const hashClean = hash.startsWith('#') ? hash.slice(1) : hash;
  const hashParams = new URLSearchParams(hashClean);
  const raw =
    searchParams.get('error_description') ||
    hashParams.get('error_description') ||
    searchParams.get('error') ||
    hashParams.get('error');
  if (!raw) return null;
  try {
    return decodeURIComponent(raw.replace(/\+/g, ' '));
  } catch {
    return raw;
  }
}

export function extractOAuthDefaults(
  meta: Record<string, unknown> | undefined,
  email: string | undefined,
  pendingPrefs?: Partial<PendingOAuthPrefs> | null,
): {
  username: string;
  gender: Gender;
  avatarConfig: AvatarConfig;
  language: Language;
} {
  const safeMeta = meta ?? {};
  const candidateName = [safeMeta.username, safeMeta.full_name, safeMeta.name].find(
    (v): v is string => typeof v === 'string' && v.trim().length > 0,
  );
  const emailFallback = email?.split('@')[0]?.trim();
  const username = (candidateName?.trim() || emailFallback || 'Player').slice(0, 40);

  const gender: Gender =
    safeMeta.gender === 'female' || safeMeta.gender === 'male'
      ? safeMeta.gender
      : pendingPrefs?.gender === 'female'
        ? 'female'
        : 'male';

  const language: Language =
    safeMeta.language === 'zh' || safeMeta.language === 'en'
      ? safeMeta.language
      : pendingPrefs?.language === 'zh'
        ? 'zh'
        : 'en';

  const rawAvatar =
    safeMeta.avatar_config && typeof safeMeta.avatar_config === 'object'
      ? (safeMeta.avatar_config as Partial<AvatarConfig>)
      : pendingPrefs?.avatarConfig;

  return {
    username,
    gender,
    avatarConfig: normalizeAvatarConfig(rawAvatar),
    language,
  };
}

function makeLocalId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${randomPart}`;
}

function metadataToDefaults(session: Session): {
  username: string;
  gender: Gender;
  avatarConfig: AvatarConfig;
  language: Language;
} {
  const pendingPrefs = consumePendingOAuthPrefs();
  return extractOAuthDefaults(
    session.user.user_metadata as Record<string, unknown> | undefined,
    session.user.email,
    pendingPrefs,
  );
}

async function ensureRemoteProfile(
  username: string,
  gender: Gender,
  avatarConfig: AvatarConfig,
  language: Language,
  isGuest: boolean,
): Promise<PlayerProfile> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.rpc('ensure_profile', {
    p_username: username.trim() || 'Player',
    p_gender: gender,
    p_avatar_config: avatarConfig,
    p_language: language,
  });
  if (error) throw new Error(error.message);
  return mapProfileRow(data as ProfileRow, isGuest);
}

export async function getCurrentSession(): Promise<Session | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) return null;
  return data.session;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  username: string,
  gender: Gender,
  avatarConfig: AvatarConfig,
  language: Language,
): Promise<AuthResult> {
  if (!supabase) {
    throw new Error('Supabase is not configured. Please use Guest mode.');
  }
  const cleanUsername = username.trim() || 'Player';
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        username: cleanUsername,
        gender,
        avatar_config: avatarConfig,
        language,
      },
    },
  });
  if (error) throw new Error(error.message);
  if (!data.session) {
    return { profile: null, needsEmailConfirmation: true, isLocalGuest: false };
  }
  clearGuestState();
  const profile = await ensureRemoteProfile(cleanUsername, gender, avatarConfig, language, false);
  return { profile, needsEmailConfirmation: false, isLocalGuest: false };
}

export async function signInWithEmail(email: string, password: string): Promise<PlayerProfile> {
  if (!supabase) {
    throw new Error('Supabase is not configured. Please use Guest mode.');
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw new Error(error.message);
  if (!data.session) throw new Error('Unable to establish session.');
  clearGuestState();
  const defaults = metadataToDefaults(data.session);
  return ensureRemoteProfile(
    defaults.username,
    defaults.gender,
    defaults.avatarConfig,
    defaults.language,
    false,
  );
}

export async function signInWithGoogle(
  gender: Gender,
  avatarConfig: AvatarConfig,
  language: Language,
): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured. Please use Guest mode.');
  }
  savePendingOAuthPrefs({ gender, avatarConfig, language });
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: getOAuthRedirectUrl(),
      queryParams: {
        prompt: 'select_account',
      },
    },
  });
  if (error) {
    const msg = error.message || 'Google sign-in failed.';
    if (/provider is not enabled|unsupported provider/i.test(msg)) {
      throw new Error(
        'Google provider is not enabled yet. Enable Google OAuth in Supabase Dashboard -> Authentication -> Providers.',
      );
    }
    throw new Error(msg);
  }
}

export function subscribeAuthState(
  onSignedIn: (session: Session) => void,
  onSignedOut?: () => void,
): () => void {
  if (!supabase) return () => {};
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' && session) {
      onSignedIn(session);
    } else if (event === 'SIGNED_OUT') {
      onSignedOut?.();
    }
  });
  return () => {
    subscription.unsubscribe();
  };
}

export async function signInAsGuest(
  username: string,
  gender: Gender,
  avatarConfig: AvatarConfig,
  language: Language,
): Promise<AuthResult> {
  const cleanUsername = username.trim() || 'Guest Lah';

  if (supabase) {
    try {
      const { data, error } = await supabase.auth.signInAnonymously({
        options: {
          data: {
            username: cleanUsername,
            gender,
            avatar_config: avatarConfig,
            language,
            is_guest: true,
          },
        },
      });
      if (!error && data.session) {
        clearGuestState();
        const profile = await ensureRemoteProfile(
          cleanUsername,
          gender,
          avatarConfig,
          language,
          true,
        );
        return { profile, needsEmailConfirmation: false, isLocalGuest: false };
      }
    } catch {
      // Anonymous auth disabled or unreachable; fall through to local Guest mode.
    }
  }

  // shortcut: local Guest profile persists in localStorage and cannot submit to the global leaderboard until the player signs up.
  const existing = readGuestState();
  const profile: PlayerProfile = existing
    ? {
        ...existing.profile,
        username: cleanUsername,
        gender,
        avatarConfig: normalizeAvatarConfig(avatarConfig),
        language,
        isGuest: true,
      }
    : {
        id: makeLocalId('guest'),
        isGuest: true,
        username: cleanUsername,
        gender,
        avatarConfig: normalizeAvatarConfig(avatarConfig),
        language,
        money: 30,
        currentDay: 1,
        dailyMeals: [],
        poorStoolStreak: 0,
        healthyStoolStreak: 0,
        checkinStreak: 0,
        lastCheckinDate: null,
        bestHealthScore: 0,
        totalAppraisals: 0,
        totalVeggiesEaten: 0,
        claimedMilestones: [],
        dailyQuestDate: null,
        dailyQuestProgress: { ...EMPTY_DAILY_QUEST_PROGRESS },
        bagCapacity: 5,
        ownedCosmetics: normalizeOwnedCosmetics(null, avatarConfig, gender),
        onboardingCompleted: false,
        debuffAf1MaxFullness: false,
        debuffAf2Constipation: false,
      };
  writeGuestState({
    profile,
    records: existing?.records ?? [],
    activeRanking: existing?.activeRanking ?? null,
  });
  return { profile, needsEmailConfirmation: false, isLocalGuest: true };
}

export async function signOut(): Promise<void> {
  clearGuestState();
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function loadProfile(userId?: string): Promise<PlayerProfile | null> {
  const session = await getCurrentSession();
  if (supabase && session) {
    const targetId = userId ?? session.user.id;
    const isSelf = targetId === session.user.id;
    if (isSelf && !session.user.is_anonymous) {
      clearGuestState();
    }
    let { data, error } = await supabase
      .from('profiles')
      .select(
        'id, username, gender, avatar_config, language, money, current_day, daily_meals, poor_stool_streak, healthy_stool_streak, checkin_streak, last_checkin_date, best_health_score, total_appraisals, total_veggies_eaten, claimed_milestones, daily_quest_date, daily_quest_progress, bag_capacity, owned_cosmetics, onboarding_completed, debuff_af1_max_fullness, debuff_af2_constipation',
      )
      .eq('id', targetId)
      .maybeSingle();

    if (error && (error.code === '42703' || /owned_cosmetics/i.test(error.message))) {
      const fallback = await supabase
        .from('profiles')
        .select(
          'id, username, gender, avatar_config, language, money, current_day, daily_meals, poor_stool_streak, bag_capacity, onboarding_completed, debuff_af1_max_fullness, debuff_af2_constipation',
        )
        .eq('id', targetId)
        .maybeSingle();
      data = fallback.data as typeof data;
      error = fallback.error;
    }

    if (error) throw new Error(error.message);
    if (data) {
      return mapProfileRow(data as ProfileRow, Boolean(isSelf && session.user.is_anonymous));
    }
    if (isSelf) {
      const defaults = metadataToDefaults(session);
      return ensureRemoteProfile(
        defaults.username,
        defaults.gender,
        defaults.avatarConfig,
        defaults.language,
        Boolean(session.user.is_anonymous),
      );
    }
    return null;
  }

  const guest = readGuestState();
  if (!guest) return null;
  if (userId && guest.profile.id !== userId) return null;
  return guest.profile;
}

export async function saveProfile(updates: ProfileUpdates): Promise<PlayerProfile> {
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase.rpc('update_player_profile', {
      p_username: updates.username ?? null,
      p_gender: updates.gender ?? null,
      p_avatar_config: updates.avatarConfig ?? null,
      p_language: updates.language ?? null,
      p_onboarding_completed: updates.onboardingCompleted ?? null,
    });
    if (error) throw new Error(error.message);
    return mapProfileRow(data as ProfileRow, Boolean(session.user.is_anonymous));
  }

  const guest = readGuestState();
  if (!guest) throw new Error('No active player profile found.');
  const cleanUsername = updates.username !== undefined ? updates.username.trim() : undefined;
  if (cleanUsername !== undefined && cleanUsername.length === 0) {
    throw new Error('Username cannot be empty.');
  }
  const updatedProfile: PlayerProfile = {
    ...guest.profile,
    username: cleanUsername ?? guest.profile.username,
    gender: updates.gender ?? guest.profile.gender,
    avatarConfig: updates.avatarConfig
      ? normalizeAvatarConfig(updates.avatarConfig)
      : guest.profile.avatarConfig,
    language: updates.language ?? guest.profile.language,
    onboardingCompleted: updates.onboardingCompleted ?? guest.profile.onboardingCompleted,
  };
  const updatedRanking =
    guest.activeRanking && cleanUsername
      ? { ...guest.activeRanking, username: cleanUsername }
      : guest.activeRanking;
  writeGuestState({ ...guest, profile: updatedProfile, activeRanking: updatedRanking });
  return updatedProfile;
}

export async function buyFood(
  foodId: string,
  statusId: FoodStatusId | null,
  mealSlot: MealSlot,
): Promise<PlayerProfile> {
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase.rpc('buy_food', {
      p_food_id: foodId,
      p_status_id: statusId,
      p_meal_slot: mealSlot,
    });
    if (error) throw new Error(error.message);
    return mapProfileRow(data as ProfileRow, Boolean(session.user.is_anonymous));
  }

  const guest = readGuestState();
  if (!guest) throw new Error('No active player profile found.');
  const food = getFoodById(foodId);
  if (!food) throw new Error('Unknown food item.');

  const safeStatus: FoodStatusId | null = food.id === 'free_plain_congee' ? null : statusId;
  if (safeStatus) {
    if (!FOOD_STATUSES[safeStatus]) throw new Error('Invalid food status.');
    if (
      (food.category === 'drink' || food.id === 'sm_chocolate_biscuits') &&
      (safeStatus === 'extra_spicy' || safeStatus === 'extra_oily')
    ) {
      throw new Error('Invalid status modifier for this food item.');
    }
  }

  const currentMeals = guest.profile.dailyMeals ?? [];
  if (food.id === 'free_plain_congee' && hasEatenCongeeToday(currentMeals)) {
    throw new Error('Max 1 free plain congee per day.');
  }

  const activeEffect = guest.activeRanking
    ? getPassiveEffectByCode(guest.activeRanking.passiveEffectCode)
    : null;
  const maxFullness = getMaxFullness(guest.profile.debuffAf1MaxFullness, activeEffect);
  if (getEffectiveFullness(currentMeals) >= maxFullness) {
    throw new Error('Stomach is already full.');
  }

  const pricePaid = getEffectiveFoodPrice(food, safeStatus);
  if (guest.profile.money < pricePaid) {
    throw new Error('Insufficient funds.');
  }

  const entry: ConsumedFood = {
    foodId: food.id,
    shopId: food.shopId,
    statusId: safeStatus,
    pricePaid,
    mealSlot,
  };
  const updatedProfile: PlayerProfile = {
    ...guest.profile,
    money: roundRm(guest.profile.money - pricePaid),
    dailyMeals: [...currentMeals, entry],
  };
  writeGuestState({ ...guest, profile: updatedProfile });
  return updatedProfile;
}

export async function spendMoney(amount: number): Promise<number> {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error('Spend amount must be non-negative.');
  }
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase.rpc('spend_money', {
      p_amount: roundRm(amount),
    });
    if (error) throw new Error(error.message);
    return Number(data);
  }

  const guest = readGuestState();
  if (!guest) throw new Error('No active player profile found.');
  const cost = roundRm(amount);
  if (guest.profile.money < cost) {
    throw new Error('Insufficient funds.');
  }
  const newBalance = roundRm(guest.profile.money - cost);
  writeGuestState({ ...guest, profile: { ...guest.profile, money: newBalance } });
  return newBalance;
}

export async function completeDayStool(
  payload: CompleteDayStoolPayload,
): Promise<CompleteDayStoolResult> {
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase.rpc('complete_day_stool', {
      p_day_number: payload.dayNumber,
      p_bristol_type: payload.bristolType,
      p_color_variant: payload.colorVariant,
      p_health_score: Math.round(payload.healthScore),
      p_minigame_stats: payload.minigameStats,
      p_meals_summary: payload.mealsSummary,
      p_af1_triggered: payload.af1Triggered,
      p_af2_triggered: payload.af2Triggered,
      p_action_taken: payload.actionTaken,
      p_flush_earnings: roundRm(payload.flushEarnings),
      p_appraisal_fee: roundRm(payload.appraisalFee),
      p_critique_en: payload.critiqueEn,
      p_critique_zh: payload.critiqueZh,
      p_passive_effect_code: payload.passiveEffectCode,
      p_passive_effect_value: payload.passiveEffectValue,
      p_store_in_bag: Boolean(payload.storeInBag),
    });
    if (error) throw new Error(error.message);
    const parsed = data as CompleteDayRpcResponse;
    return {
      record: mapStoolRecordRow(parsed.record),
      profile: mapProfileRow(parsed.profile, Boolean(session.user.is_anonymous)),
    };
  }

  const guest = readGuestState();
  if (!guest) throw new Error('No active player profile found.');
  const activeEffect = guest.activeRanking
    ? getPassiveEffectByCode(guest.activeRanking.passiveEffectCode)
    : null;
  const maxFull = getMaxFullness(guest.profile.debuffAf1MaxFullness, activeEffect);
  const curFull = getEffectiveFullness(guest.profile.dailyMeals ?? []);
  if (!payload.af1Triggered && !canGoToToilet(curFull, maxFull)) {
    throw new Error('Need at least 30% fullness to use the toilet.');
  }

  const safeScore = Math.round(payload.healthScore);
  const flushEarnings =
    payload.actionTaken === 'flushed'
      ? computeFlushEarnings(
          payload.bristolType,
          safeScore,
          0,
          activeEffect,
          guest.profile.poorStoolStreak,
        )
      : 0;
  const appraisalFee =
    payload.actionTaken === 'appraised' ? roundRm(Math.max(0, payload.appraisalFee)) : 0;
  const inBag =
    payload.actionTaken === 'stored' ||
    (payload.actionTaken === 'appraised' && Boolean(payload.storeInBag));

  if (inBag) {
    const used = guest.records.filter((r) => r.inBag).length;
    if (used >= guest.profile.bagCapacity) {
      throw new Error('Container is full.');
    }
  }

  const fullnessPenalty = getFullnessPenalty(curFull, maxFull, payload.af1Triggered);
  let nextMoney = guest.profile.money;
  if (payload.actionTaken === 'flushed') {
    nextMoney = roundRm(nextMoney + flushEarnings);
  } else if (payload.actionTaken === 'appraised') {
    if (nextMoney < appraisalFee) {
      throw new Error('Insufficient funds for appraisal.');
    }
    nextMoney = roundRm(nextMoney - appraisalFee);
  }
  if (fullnessPenalty.amountRm > 0) {
    nextMoney = Math.max(0, roundRm(nextMoney - fullnessPenalty.amountRm));
  }

  const record: StoolRecord = {
    id: makeLocalId('stool'),
    userId: guest.profile.id,
    dayNumber: guest.profile.currentDay,
    bristolType: payload.bristolType,
    colorVariant: payload.colorVariant,
    healthScore: safeScore,
    minigameStats: payload.minigameStats,
    mealsSummary: payload.mealsSummary,
    af1Triggered: payload.af1Triggered,
    af2Triggered: payload.af2Triggered,
    actionTaken: payload.actionTaken,
    inBag,
    flushEarnings,
    appraisalFee,
    critiqueEn: payload.critiqueEn,
    critiqueZh: payload.critiqueZh,
    passiveEffectCode: payload.passiveEffectCode,
    passiveEffectValue: payload.passiveEffectValue,
    createdAt: new Date().toISOString(),
  };
  const nextStreak = isPoorStool(payload.bristolType, safeScore)
    ? Math.min(99, guest.profile.poorStoolStreak + 1)
    : 0;
  const nextHealthyStreak = isHealthyStool(
    payload.bristolType,
    safeScore,
    payload.af1Triggered,
    payload.af2Triggered,
  )
    ? (guest.profile.healthyStoolStreak ?? 0) + 1
    : 0;
  const todayStr = getMalaysiaDateStr();
  const prevQp = getNormalizedDailyQuestProgress(guest.profile, todayStr);
  const veggieSet = new Set<string>();
  const shopSet = new Set<string>();
  for (const m of payload.mealsSummary) {
    if (VEGGIE_FOOD_IDS.has(m.foodId)) veggieSet.add(m.foodId);
    if (m.shopId !== 'fallback') shopSet.add(m.shopId);
  }
  const veggiesRun = veggieSet.size;
  const shopsRun = shopSet.size;
  const flawlessRun =
    payload.minigameStats.perfectSec >= 3.5 && payload.minigameStats.hemorrhoidCount === 0 ? 1 : 0;
  const nextQp: DailyQuestProgress = {
    veggiesToday: Math.max(prevQp.veggiesToday, veggiesRun),
    shopsToday: Math.max(prevQp.shopsToday, shopsRun),
    flawlessPushToday: Math.max(prevQp.flawlessPushToday, flawlessRun),
    claimedIds: prevQp.claimedIds,
  };
  const updatedProfile: PlayerProfile = {
    ...guest.profile,
    money: nextMoney,
    currentDay: guest.profile.currentDay + 1,
    dailyMeals: [],
    poorStoolStreak: nextStreak,
    healthyStoolStreak: nextHealthyStreak,
    bestHealthScore: Math.max(guest.profile.bestHealthScore ?? 0, safeScore),
    totalAppraisals:
      (guest.profile.totalAppraisals ?? 0) + (payload.actionTaken === 'appraised' ? 1 : 0),
    totalVeggiesEaten: (guest.profile.totalVeggiesEaten ?? 0) + veggiesRun,
    dailyQuestDate: todayStr,
    dailyQuestProgress: nextQp,
    debuffAf1MaxFullness: payload.af1Triggered,
    debuffAf2Constipation: payload.af2Triggered,
  };
  writeGuestState({
    ...guest,
    profile: updatedProfile,
    records: [record, ...guest.records],
  });
  return { record, profile: updatedProfile };
}

export async function equipRankedStool(payload: EquipRankedStoolPayload): Promise<RankingEntry> {
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase.rpc('equip_ranked_stool', {
      p_stool_record_id: payload.stoolRecordId,
      p_stool_name: payload.stoolName.trim() || 'Appraised Stool',
      p_passive_effect_label_en: payload.passiveEffectLabelEn,
      p_passive_effect_label_zh: payload.passiveEffectLabelZh,
    });
    if (error) throw new Error(error.message);
    return mapRankingRow(data as RankingRow);
  }

  // shortcut: local Guest mode stores active stool passive locally; online ranking requires an authenticated Supabase account.
  const guest = readGuestState();
  if (!guest) throw new Error('No active player profile found.');
  const record = guest.records.find((r) => r.id === payload.stoolRecordId);
  if (!record) throw new Error('Stool record not found.');
  if (record.actionTaken !== 'appraised') {
    throw new Error('Only appraised stools can be equipped.');
  }
  const entry: RankingEntry = {
    userId: guest.profile.id,
    stoolRecordId: record.id,
    username: guest.profile.username,
    stoolName: payload.stoolName.trim() || 'Appraised Stool',
    bristolType: record.bristolType,
    colorVariant: record.colorVariant,
    healthScore: record.healthScore,
    passiveEffectCode: record.passiveEffectCode,
    passiveEffectValue: record.passiveEffectValue,
    passiveEffectLabelEn: payload.passiveEffectLabelEn,
    passiveEffectLabelZh: payload.passiveEffectLabelZh,
    updatedAt: new Date().toISOString(),
  };
  writeGuestState({ ...guest, activeRanking: entry });
  return entry;
}

export async function getLeaderboardWithRank(limit = 50): Promise<LeaderboardResponse> {
  if (!supabase) {
    return { entries: [], callerRank: null, totalRanked: 0, rankBonusPct: 0 };
  }
  try {
    const { data, error } = await supabase.rpc('get_leaderboard_with_rank', {
      p_limit: limit,
    });
    if (error) throw new Error(error.message);
    const parsed = data as LeaderboardRpcResponse;
    return {
      entries: Array.isArray(parsed.entries) ? parsed.entries.map(mapRankingRow) : [],
      callerRank: parsed.callerRank ?? null,
      totalRanked: Number(parsed.totalRanked ?? 0),
      rankBonusPct: Number(parsed.rankBonusPct ?? 0),
    };
  } catch {
    return { entries: [], callerRank: null, totalRanked: 0, rankBonusPct: 0 };
  }
}

export async function getRankedStoolDetail(userId: string): Promise<RankedStoolDetail | null> {
  if (userId.startsWith('guest-') || !supabase) {
    const guest = readGuestState();
    if (!guest || guest.profile.id !== userId || !guest.activeRanking) return null;
    const ranked = guest.activeRanking;
    const record = guest.records.find((r) => r.id === ranked.stoolRecordId);
    return {
      userId: guest.profile.id,
      username: ranked.username,
      gender: guest.profile.gender,
      avatarConfig: normalizeAvatarConfig(guest.profile.avatarConfig),
      ownerCurrentDay: guest.profile.currentDay,
      rank: ranked.rank ?? 1,
      totalRanked: 1,
      stoolRecordId: ranked.stoolRecordId,
      stoolDayNumber: record?.dayNumber ?? guest.profile.currentDay,
      stoolName: ranked.stoolName,
      bristolType: ranked.bristolType,
      colorVariant: ranked.colorVariant,
      healthScore: ranked.healthScore,
      minigameStats: record?.minigameStats ?? null,
      mealsSummary: Array.isArray(record?.mealsSummary) ? record.mealsSummary : [],
      af1Triggered: Boolean(record?.af1Triggered),
      af2Triggered: Boolean(record?.af2Triggered),
      critiqueEn: record?.critiqueEn ?? '',
      critiqueZh: record?.critiqueZh ?? '',
      passiveEffectCode: ranked.passiveEffectCode,
      passiveEffectValue: ranked.passiveEffectValue,
      passiveEffectLabelEn: ranked.passiveEffectLabelEn,
      passiveEffectLabelZh: ranked.passiveEffectLabelZh,
      updatedAt: ranked.updatedAt,
    };
  }

  const { data, error } = await supabase.rpc('get_ranked_stool_detail', {
    p_user_id: userId,
  });
  if (error) throw new Error(error.message);
  if (!data) return null;
  return mapRankedStoolDetail(data as RankedStoolDetailRow);
}

export async function getActiveRankedStool(userId?: string): Promise<RankingEntry | null> {
  const session = await getCurrentSession();
  if (supabase && (userId && !userId.startsWith('guest-'))) {
    const { data, error } = await supabase
      .from('rankings')
      .select(
        'user_id, stool_record_id, username, stool_name, bristol_type, color_variant, health_score, passive_effect_code, passive_effect_value, passive_effect_label_en, passive_effect_label_zh, updated_at',
      )
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapRankingRow(data as RankingRow) : null;
  }

  if (supabase && session && !userId) {
    const { data, error } = await supabase
      .from('rankings')
      .select(
        'user_id, stool_record_id, username, stool_name, bristol_type, color_variant, health_score, passive_effect_code, passive_effect_value, passive_effect_label_en, passive_effect_label_zh, updated_at',
      )
      .eq('user_id', session.user.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapRankingRow(data as RankingRow) : null;
  }

  const guest = readGuestState();
  if (!guest) return null;
  if (userId && guest.profile.id !== userId) return null;
  return guest.activeRanking;
}

export async function getStoolHistory(limit = 20): Promise<StoolRecord[]> {
  const safeLimit = Math.max(1, Math.min(limit, 100));
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase
      .from('stool_records')
      .select(
        'id, user_id, day_number, bristol_type, color_variant, health_score, minigame_stats, meals_summary, af1_triggered, af2_triggered, action_taken, in_bag, flush_earnings, appraisal_fee, critique_en, critique_zh, passive_effect_code, passive_effect_value, created_at',
      )
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })
      .limit(safeLimit);
    if (error) throw new Error(error.message);
    return (data as StoolRecordRow[]).map(mapStoolRecordRow);
  }

  const guest = readGuestState();
  return guest ? guest.records.slice(0, safeLimit) : [];
}

export async function getBagStools(): Promise<StoolRecord[]> {
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase
      .from('stool_records')
      .select(
        'id, user_id, day_number, bristol_type, color_variant, health_score, minigame_stats, meals_summary, af1_triggered, af2_triggered, action_taken, in_bag, flush_earnings, appraisal_fee, critique_en, critique_zh, passive_effect_code, passive_effect_value, created_at',
      )
      .eq('user_id', session.user.id)
      .eq('in_bag', true)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data as StoolRecordRow[]).map(mapStoolRecordRow);
  }

  const guest = readGuestState();
  return guest ? guest.records.filter((r) => r.inBag) : [];
}

export async function upgradeBagCapacity(): Promise<PlayerProfile> {
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase.rpc('upgrade_bag_capacity');
    if (error) throw new Error(error.message);
    return mapProfileRow(data as ProfileRow, Boolean(session.user.is_anonymous));
  }

  const guest = readGuestState();
  if (!guest) throw new Error('No active player profile found.');
  if (guest.profile.bagCapacity >= 50) {
    throw new Error('Container capacity already maxed.');
  }
  if (guest.profile.money < 10) {
    throw new Error('Insufficient funds.');
  }
  const updatedProfile: PlayerProfile = {
    ...guest.profile,
    money: roundRm(guest.profile.money - 10),
    bagCapacity: guest.profile.bagCapacity + 1,
  };
  writeGuestState({ ...guest, profile: updatedProfile });
  return updatedProfile;
}

export async function saveStoolToBag(stoolRecordId: string): Promise<StoolRecord> {
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase.rpc('save_stool_to_bag', {
      p_stool_record_id: stoolRecordId,
    });
    if (error) throw new Error(error.message);
    return mapStoolRecordRow(data as StoolRecordRow);
  }

  const guest = readGuestState();
  if (!guest) throw new Error('No active player profile found.');
  const target = guest.records.find((r) => r.id === stoolRecordId);
  if (!target) throw new Error('Stool record not found.');
  if (target.actionTaken !== 'appraised') {
    throw new Error('Only appraised stools can be saved to container.');
  }
  if (target.inBag) return target;
  const used = guest.records.filter((r) => r.inBag).length;
  if (used >= guest.profile.bagCapacity) {
    throw new Error('Container is full.');
  }
  const updatedRecord: StoolRecord = { ...target, inBag: true };
  writeGuestState({
    ...guest,
    records: guest.records.map((r) => (r.id === stoolRecordId ? updatedRecord : r)),
  });
  return updatedRecord;
}

export async function removeStoolFromBag(stoolRecordId: string): Promise<StoolRecord> {
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase.rpc('remove_stool_from_bag', {
      p_stool_record_id: stoolRecordId,
    });
    if (error) throw new Error(error.message);
    return mapStoolRecordRow(data as StoolRecordRow);
  }

  const guest = readGuestState();
  if (!guest) throw new Error('No active player profile found.');
  const target = guest.records.find((r) => r.id === stoolRecordId);
  if (!target) throw new Error('Stool record not found.');
  const updatedRecord: StoolRecord = { ...target, inBag: false };
  writeGuestState({
    ...guest,
    records: guest.records.map((r) => (r.id === stoolRecordId ? updatedRecord : r)),
  });
  return updatedRecord;
}

export async function flushBagStool(
  stoolRecordId: string,
  flushEarnings: number,
): Promise<CompleteDayStoolResult> {
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase.rpc('flush_bag_stool', {
      p_stool_record_id: stoolRecordId,
      p_flush_earnings: roundRm(flushEarnings),
    });
    if (error) throw new Error(error.message);
    const parsed = data as CompleteDayRpcResponse;
    return {
      record: mapStoolRecordRow(parsed.record),
      profile: mapProfileRow(parsed.profile, Boolean(session.user.is_anonymous)),
    };
  }

  const guest = readGuestState();
  if (!guest) throw new Error('No active player profile found.');
  const target = guest.records.find((r) => r.id === stoolRecordId);
  if (!target || !target.inBag || target.actionTaken !== 'stored') {
    throw new Error('Only unappraised stored stools can be flushed.');
  }
  const activeEffect = guest.activeRanking
    ? getPassiveEffectByCode(guest.activeRanking.passiveEffectCode)
    : null;
  const earnings = computeFlushEarnings(
    target.bristolType,
    target.healthScore,
    0,
    activeEffect,
    guest.profile.poorStoolStreak,
  );
  const updatedRecord: StoolRecord = {
    ...target,
    inBag: false,
    actionTaken: 'flushed',
    flushEarnings: earnings,
    appraisalFee: 0,
  };
  const updatedProfile: PlayerProfile = {
    ...guest.profile,
    money: roundRm(guest.profile.money + earnings),
  };
  writeGuestState({
    ...guest,
    profile: updatedProfile,
    records: guest.records.map((r) => (r.id === stoolRecordId ? updatedRecord : r)),
  });
  return { record: updatedRecord, profile: updatedProfile };
}

export async function buyCosmetics(itemIds: string[]): Promise<PlayerProfile> {
  const uniqueIds = Array.from(new Set(itemIds.map((id) => id.trim()).filter(Boolean)));
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase.rpc('buy_cosmetics', {
      p_item_ids: uniqueIds,
    });
    if (error) throw new Error(error.message);
    return mapProfileRow(data as ProfileRow, Boolean(session.user.is_anonymous));
  }

  const guest = readGuestState();
  if (!guest) throw new Error('No active player profile found.');
  const ownedSet = new Set(
    normalizeOwnedCosmetics(
      guest.profile.ownedCosmetics,
      guest.profile.avatarConfig,
      guest.profile.gender,
    ),
  );

  let totalCost = 0;
  const toAdd: string[] = [];
  for (const id of uniqueIds) {
    const item = getCosmeticItem(id);
    if (!item) throw new Error(`Unknown cosmetic item: ${id}`);
    if (!ownedSet.has(id)) {
      totalCost += item.priceRm;
      toAdd.push(id);
    }
  }

  if (toAdd.length === 0) return guest.profile;
  totalCost = roundRm(totalCost);
  if (guest.profile.money < totalCost) {
    throw new Error('Insufficient funds for cosmetics.');
  }

  for (const id of toAdd) ownedSet.add(id);
  const updatedProfile: PlayerProfile = {
    ...guest.profile,
    money: roundRm(guest.profile.money - totalCost),
    ownedCosmetics: Array.from(ownedSet),
  };
  writeGuestState({ ...guest, profile: updatedProfile });
  return updatedProfile;
}

export async function sellAppraisedStool(
  stoolRecordId: string,
): Promise<CompleteDayStoolResult> {
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase.rpc('sell_appraised_stool', {
      p_stool_record_id: stoolRecordId,
    });
    if (error) throw new Error(error.message);
    const parsed = data as CompleteDayRpcResponse;
    return {
      record: mapStoolRecordRow(parsed.record),
      profile: mapProfileRow(parsed.profile, Boolean(session.user.is_anonymous)),
    };
  }

  const guest = readGuestState();
  if (!guest) throw new Error('No active player profile found.');
  const target = guest.records.find((r) => r.id === stoolRecordId);
  if (!target) throw new Error('Stool record not found.');
  if (target.actionTaken !== 'appraised') {
    throw new Error('Only appraised stools can be sold to the Appraiser.');
  }
  if (target.inBag) {
    throw new Error('Remove from container before selling.');
  }
  if (guest.activeRanking?.stoolRecordId === stoolRecordId) {
    throw new Error('Cannot sell the currently ranked stool.');
  }

  const sellEarnings = computeSellAppraisedEarnings();

  const updatedRecord: StoolRecord = {
    ...target,
    actionTaken: 'sold',
    flushEarnings: sellEarnings,
    inBag: false,
  };
  const updatedProfile: PlayerProfile = {
    ...guest.profile,
    money: roundRm(guest.profile.money + sellEarnings),
  };
  writeGuestState({
    ...guest,
    profile: updatedProfile,
    records: guest.records.map((r) => (r.id === stoolRecordId ? updatedRecord : r)),
  });
  return { record: updatedRecord, profile: updatedProfile };
}

export async function appraiseBagStool(
  stoolRecordId: string,
  appraisalFee: number,
): Promise<CompleteDayStoolResult> {
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase.rpc('appraise_bag_stool', {
      p_stool_record_id: stoolRecordId,
      p_appraisal_fee: roundRm(appraisalFee),
    });
    if (error) throw new Error(error.message);
    const parsed = data as CompleteDayRpcResponse;
    return {
      record: mapStoolRecordRow(parsed.record),
      profile: mapProfileRow(parsed.profile, Boolean(session.user.is_anonymous)),
    };
  }

  const guest = readGuestState();
  if (!guest) throw new Error('No active player profile found.');
  const target = guest.records.find((r) => r.id === stoolRecordId);
  if (!target || !target.inBag || target.actionTaken !== 'stored') {
    throw new Error('Only unappraised stored stools can be appraised.');
  }
  const fee = roundRm(Math.max(0, appraisalFee));
  if (guest.profile.money < fee) {
    throw new Error('Insufficient funds for appraisal.');
  }
  const updatedRecord: StoolRecord = {
    ...target,
    actionTaken: 'appraised',
    appraisalFee: fee,
    flushEarnings: 0,
  };
  const updatedProfile: PlayerProfile = {
    ...guest.profile,
    money: roundRm(guest.profile.money - fee),
    totalAppraisals: (guest.profile.totalAppraisals ?? 0) + 1,
  };
  writeGuestState({
    ...guest,
    profile: updatedProfile,
    records: guest.records.map((r) => (r.id === stoolRecordId ? updatedRecord : r)),
  });
  return { record: updatedRecord, profile: updatedProfile };
}

export interface ClaimRewardResult {
  rewardRm: number;
  daySlot?: number;
  profile: PlayerProfile;
}

export async function claimDailyCheckin(): Promise<ClaimRewardResult> {
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase.rpc('claim_daily_checkin');
    if (error) throw new Error(error.message);
    const parsed = data as { rewardRm: number; daySlot: number; profile: ProfileRow };
    return {
      rewardRm: Number(parsed.rewardRm),
      daySlot: Number(parsed.daySlot),
      profile: mapProfileRow(parsed.profile, Boolean(session.user.is_anonymous)),
    };
  }

  const guest = readGuestState();
  if (!guest) throw new Error('No active player profile found.');
  const today = getMalaysiaDateStr();
  if (guest.profile.lastCheckinDate === today) {
    throw new Error('Already checked in today.');
  }
  const yesterday = getPreviousDateStr(today);
  const nextStreak =
    guest.profile.lastCheckinDate === yesterday ? (guest.profile.checkinStreak ?? 0) + 1 : 1;
  const daySlot = ((nextStreak - 1) % 7) + 1;
  const rewardRm = CHECKIN_REWARDS_RM[daySlot - 1];
  const updatedProfile: PlayerProfile = {
    ...guest.profile,
    money: roundRm(guest.profile.money + rewardRm),
    checkinStreak: nextStreak,
    lastCheckinDate: today,
  };
  writeGuestState({ ...guest, profile: updatedProfile });
  return { rewardRm, daySlot, profile: updatedProfile };
}

export async function claimDailyQuest(questId: string): Promise<ClaimRewardResult> {
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase.rpc('claim_daily_quest', { p_quest_id: questId });
    if (error) throw new Error(error.message);
    const parsed = data as { rewardRm: number; profile: ProfileRow };
    return {
      rewardRm: Number(parsed.rewardRm),
      profile: mapProfileRow(parsed.profile, Boolean(session.user.is_anonymous)),
    };
  }

  const guest = readGuestState();
  if (!guest) throw new Error('No active player profile found.');
  const today = getMalaysiaDateStr();
  const qp = getNormalizedDailyQuestProgress(guest.profile, today);
  const quest = DAILY_QUESTS.find((q) => q.id === questId);
  if (!quest) throw new Error('Unknown quest id.');
  if (qp.claimedIds.includes(questId)) throw new Error('Quest already claimed today.');
  if (quest.getProgress(qp) < quest.target) throw new Error('Quest not completed yet.');

  const updatedProfile: PlayerProfile = {
    ...guest.profile,
    money: roundRm(guest.profile.money + quest.rewardRm),
    dailyQuestDate: today,
    dailyQuestProgress: { ...qp, claimedIds: [...qp.claimedIds, questId] },
  };
  writeGuestState({ ...guest, profile: updatedProfile });
  return { rewardRm: quest.rewardRm, profile: updatedProfile };
}

export async function claimMilestone(milestoneId: string): Promise<ClaimRewardResult> {
  const session = await getCurrentSession();
  if (supabase && session) {
    const { data, error } = await supabase.rpc('claim_milestone', { p_milestone_id: milestoneId });
    if (error) throw new Error(error.message);
    const parsed = data as { rewardRm: number; profile: ProfileRow };
    return {
      rewardRm: Number(parsed.rewardRm),
      profile: mapProfileRow(parsed.profile, Boolean(session.user.is_anonymous)),
    };
  }

  const guest = readGuestState();
  if (!guest) throw new Error('No active player profile found.');
  const claimed = Array.isArray(guest.profile.claimedMilestones)
    ? guest.profile.claimedMilestones
    : [];
  if (claimed.includes(milestoneId)) throw new Error('Milestone already claimed.');
  const milestone = MILESTONES.find((m) => m.id === milestoneId);
  if (!milestone) throw new Error('Unknown milestone id.');
  if (milestone.getProgress(guest.profile) < milestone.target) {
    throw new Error('Milestone not unlocked yet.');
  }

  const updatedProfile: PlayerProfile = {
    ...guest.profile,
    money: roundRm(guest.profile.money + milestone.rewardRm),
    claimedMilestones: [...claimed, milestoneId],
  };
  writeGuestState({ ...guest, profile: updatedProfile });
  return { rewardRm: milestone.rewardRm, profile: updatedProfile };
}

export function subscribeToRankings(onChange: () => void): () => void {
  if (!supabase) return () => {};
  const client = supabase;
  let unsubscribed = false;
  try {
    const channel = client
      .channel(`rankings-live-${Math.random().toString(36).slice(2, 10)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rankings' },
        () => {
          if (!unsubscribed) onChange();
        },
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          // Graceful degradation: UI keeps using standard fetch if WebSocket fails.
        }
      });

    return () => {
      if (unsubscribed) return;
      unsubscribed = true;
      void client.removeChannel(channel).catch(() => {});
    };
  } catch {
    return () => {};
  }
}
