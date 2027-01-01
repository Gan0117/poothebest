import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, Sparkles, Trophy, UserCheck, X } from 'lucide-react';
import { playUiTap } from '../audio/soundEngine';
import { getBristolInfo, I18N } from '../data/i18n';
import { getPassiveEffectByCode } from '../data/stoolEffects';
import { resolveStoolArchetype } from '../data/stoolStatuses';
import { aggregateNutrition, computeStoolMetrics, getScoreTier } from '../engine/nutrition';
import { getAvatarThumbnail, getStoolThumbnail } from '../scene/renderStoolThumbnail';
import {
  getLeaderboardWithRank,
  getRankedStoolDetail,
  subscribeToRankings,
} from '../services/gameApi';
import type {
  Language,
  RankedStoolDetail,
  RankingEntry,
  StoolColorVariant,
  StoolPassiveEffect,
} from '../types/game';

const COLOR_HEX: Record<StoolColorVariant, string> = {
  brown: '#7A4B2A',
  green: '#4B7A3F',
  yellow: '#CFA032',
  pale: '#D6C7A9',
  red: '#B83A2E',
  dark: '#2F2420',
};

const HAIR_STYLE_LABELS: Record<'short' | 'bob' | 'curly' | 'bun', { en: string; zh: string }> = {
  short: { en: 'Short', zh: '清爽短发' },
  bob: { en: 'Bob', zh: '波波头' },
  curly: { en: 'Curly', zh: '蓬松卷发' },
  bun: { en: 'Bun', zh: '丸子头' },
};

interface LeaderboardModalProps {
  lang: Language;
  currentUserId: string;
  isGuest: boolean;
  activeEffect: StoolPassiveEffect | null;
  onRankBonusLoaded: (pct: number) => void;
  onOpenUpgrade: () => void;
  onClose: () => void;
}

function RankedDossierView({
  lang,
  detail,
  currentUserId,
}: {
  lang: Language;
  detail: RankedStoolDetail;
  currentUserId: string;
}) {
  const t = I18N[lang];
  const isSelf = detail.userId === currentUserId;
  const medal =
    detail.rank === 1 ? '🥇' : detail.rank === 2 ? '🥈' : detail.rank === 3 ? '🥉' : `#${detail.rank}`;

  const bristol = getBristolInfo(detail.bristolType);
  const passiveDef = getPassiveEffectByCode(detail.passiveEffectCode);
  const hasMeals = detail.mealsSummary.length > 0;
  const metrics = useMemo(() => {
    const profile = aggregateNutrition(detail.mealsSummary, passiveDef);
    return computeStoolMetrics(profile, detail.bristolType);
  }, [detail.mealsSummary, detail.bristolType, passiveDef]);

  const archetype = useMemo(
    () =>
      resolveStoolArchetype({
        bristolType: detail.bristolType,
        colorVariant: detail.colorVariant,
        healthScore: detail.healthScore,
        af1Triggered: detail.af1Triggered,
        af2Triggered: detail.af2Triggered,
        hemorrhoidCount: detail.minigameStats?.hemorrhoidCount ?? 0,
        hemorrhoidTriggered: Boolean(detail.minigameStats?.hemorrhoidTriggered),
        mealsSummary: detail.mealsSummary,
        metrics,
      }),
    [detail, metrics],
  );

  const avatarThumb = useMemo(
    () => getAvatarThumbnail(detail.gender, detail.avatarConfig),
    [detail.gender, detail.avatarConfig],
  );

  const hasSparkles = detail.bristolType === 4 && detail.healthScore >= 85;
  const hasSteam = detail.colorVariant === 'red' || detail.bristolType >= 6;
  const hasFlies =
    detail.bristolType === 1 ||
    detail.bristolType >= 6 ||
    detail.af1Triggered ||
    detail.healthScore < 35;

  const stoolThumb = useMemo(
    () =>
      getStoolThumbnail({
        bristolType: detail.bristolType,
        colorVariant: detail.colorVariant,
        hasSteam,
        hasFlies,
        hasSparkles,
      }),
    [detail.bristolType, detail.colorVariant, hasSteam, hasFlies, hasSparkles],
  );

  const cfg = detail.avatarConfig;
  const topStyle = cfg.topStyle ?? 'tshirt';
  const bottomStyle = cfg.bottomStyle ?? (detail.gender === 'female' ? 'skirt' : 'shorts');
  const accessory = cfg.accessory ?? 'none';
  const gear = cfg.gear ?? 'none';
  const shoeStyle = cfg.shoeStyle ?? 'sneakers';
  const shoeColor = cfg.shoeColor ?? '#3A2416';
  const hairLabel = HAIR_STYLE_LABELS[cfg.hairStyle] ?? HAIR_STYLE_LABELS.short;

  const outfitChips: Array<{ label: string; value: string; color?: string }> = [
    { label: t.avatar.tabTop, value: t.avatar.topStyles[topStyle] ?? topStyle, color: cfg.topColor },
    { label: t.avatar.tabBottom, value: t.avatar.bottomStyles[bottomStyle] ?? bottomStyle, color: cfg.bottomColor },
    ...(accessory !== 'none'
      ? [{ label: t.avatar.tabAcc, value: t.avatar.accessories[accessory] ?? accessory }]
      : []),
    ...(gear !== 'none'
      ? [{ label: t.avatar.gearLabel, value: t.avatar.gears[gear] ?? gear }]
      : []),
    { label: t.avatar.tabShoe, value: t.avatar.shoeStyles[shoeStyle] ?? shoeStyle, color: shoeColor },
    {
      label: t.avatar.hairStyle,
      value: lang === 'zh' ? hairLabel.zh : hairLabel.en,
      color: cfg.hairColor,
    },
  ];

  const stats = detail.minigameStats;
  const totalSec = stats ? Math.max(0.1, stats.underSec + stats.perfectSec + stats.overSec) : 0;
  const critiqueText = lang === 'zh' ? detail.critiqueZh || detail.critiqueEn : detail.critiqueEn || detail.critiqueZh;

  const dayText = (n: number) => (lang === 'zh' ? `第 ${n} 天` : `Day ${n}`);

  return (
    <div className="stack-sm">
      {/* Owner & Outfit Showcase */}
      <div className="bento-card lb-detail-card stack-xs">
        <div className="row-between">
          <span className="pill" style={{ fontSize: '0.64rem', background: 'var(--canvas-soft)' }}>
            {t.leaderboard.ownerSection}
          </span>
          <span className="pill pill--durian-solid tabular" style={{ fontSize: '0.68rem' }}>
            {medal} #{detail.rank} / {detail.totalRanked}
          </span>
        </div>

        <div className="lb-owner-top">
          <div className="lb-avatar-box" aria-hidden="true">
            {avatarThumb ? (
              <img src={avatarThumb} alt="" className="lb-avatar-img" />
            ) : (
              <span style={{ fontSize: '2.2rem' }}>
                {detail.gender === 'female' ? '👩' : '👨'}
              </span>
            )}
          </div>
          <div className="stack-xs" style={{ minWidth: 0, flex: 1, gap: 5 }}>
            <div className="row-center" style={{ flexWrap: 'wrap', gap: 5 }}>
              <strong
                className="font-display"
                style={{ fontSize: '1.08rem', lineHeight: 1.15, wordBreak: 'break-word' }}
              >
                {detail.username}
              </strong>
              {isSelf && (
                <span className="pill pill--coral-solid" style={{ fontSize: '0.58rem', padding: '1px 6px' }}>
                  {t.leaderboard.youBadge}
                </span>
              )}
            </div>

            <div className="row-center" style={{ flexWrap: 'wrap', gap: 5 }}>
              <span className="pill" style={{ fontSize: '0.64rem' }}>
                {detail.gender === 'female' ? t.avatar.female : t.avatar.male}
              </span>
              <span className="pill pill--ink tabular" style={{ fontSize: '0.64rem' }}>
                {t.leaderboard.ownerDay}: {dayText(detail.ownerCurrentDay)}
              </span>
              <span className="pill pill--pandan tabular" style={{ fontSize: '0.64rem' }}>
                {t.leaderboard.producedDay}: {dayText(detail.stoolDayNumber)}
              </span>
            </div>
          </div>
        </div>

        <div className="stack-xs" style={{ gap: 4, paddingTop: 4 }}>
          <div style={{ fontSize: '0.66rem', fontWeight: 700, color: 'var(--ink-soft)' }}>
            {t.leaderboard.outfitLabel}
          </div>
          <div className="lb-outfit-chips">
            {outfitChips.map((chip) => (
              <span key={`${chip.label}-${chip.value}`} className="lb-outfit-chip">
                {chip.color && (
                  <span
                    className="color-dot"
                    style={{ backgroundColor: chip.color, width: 9, height: 9 }}
                  />
                )}
                <span className="muted" style={{ fontWeight: 600 }}>
                  {chip.label}:
                </span>
                <span style={{ fontWeight: 800 }}>{chip.value}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Ranked Stool Status Showcase */}
      <div className="bento-card lb-detail-card stack-xs">
        <div className="row-between">
          <span className="pill" style={{ fontSize: '0.64rem', background: 'var(--canvas-soft)' }}>
            {t.leaderboard.specimenSection}
          </span>
          <div className="row-center" style={{ gap: 4 }}>
            <span
              className="pill"
              style={{
                fontSize: '0.62rem',
                background: getScoreTier(detail.healthScore).color,
                color: '#fff',
                border: 'none',
              }}
            >
              {lang === 'zh'
                ? getScoreTier(detail.healthScore).labelZh
                : getScoreTier(detail.healthScore).labelEn}
            </span>
            <span className="pill pill--ink tabular" style={{ fontSize: '0.68rem' }}>
              {t.reveal.healthScore} {detail.healthScore}{lang === 'zh' ? '分' : ' PTS'}
            </span>
          </div>
        </div>

        <div className="lb-stool-top">
          <div className="lb-stool-box" aria-hidden="true">
            {stoolThumb ? (
              <img src={stoolThumb} alt="" className="lb-stool-img" />
            ) : (
              <span style={{ fontSize: '1.8rem' }}>💩</span>
            )}
          </div>
          <div className="stack-xs" style={{ minWidth: 0, flex: 1, gap: 4 }}>
            <div className="row-center" style={{ flexWrap: 'wrap', gap: 4 }}>
              <span
                className="pill"
                style={{
                  background: archetype.badgeColor,
                  color: '#fff',
                  border: 'none',
                  fontSize: '0.64rem',
                }}
              >
                {archetype.emoji} {lang === 'zh' ? archetype.badgeZh : archetype.badgeEn}
              </span>
              <span className="pill tabular" style={{ fontSize: '0.62rem' }}>
                <span
                  className="color-dot"
                  style={{ backgroundColor: COLOR_HEX[detail.colorVariant] }}
                />
                #{detail.bristolType} {lang === 'zh' ? bristol.tierZh : bristol.tierEn}
              </span>
            </div>
            <h3 style={{ margin: 0, fontSize: '1rem', lineHeight: 1.2 }}>
              {detail.stoolName}
            </h3>
            <p className="muted" style={{ margin: 0, fontSize: '0.73rem', lineHeight: 1.32 }}>
              {lang === 'zh' ? archetype.taglineZh : archetype.taglineEn}
            </p>
          </div>
        </div>

        {/* Passive Buff */}
        <div
          className="row-center"
          style={{
            padding: '7px 10px',
            borderRadius: 12,
            background: 'var(--keladi-soft)',
            border: '1.5px solid rgba(108, 92, 231, 0.28)',
            gap: 7,
          }}
        >
          <Sparkles size={14} style={{ color: 'var(--keladi-dark)', flexShrink: 0 }} />
          <div style={{ minWidth: 0, fontSize: '0.74rem', lineHeight: 1.3 }}>
            <strong style={{ color: 'var(--keladi-dark)' }}>
              {lang === 'zh' ? detail.passiveEffectLabelZh : detail.passiveEffectLabelEn}
            </strong>
            {passiveDef && (
              <span className="muted">
                {' '}
                — {lang === 'zh' ? passiveDef.descZh : passiveDef.descEn}
              </span>
            )}
          </div>
        </div>

        {/* 6 Quantized Lab Metrics */}
        {hasMeals && (
          <div className="stack-xs" style={{ gap: 4, paddingTop: 2 }}>
            <div style={{ fontSize: '0.66rem', fontWeight: 700, color: 'var(--ink-soft)' }}>
              {t.leaderboard.metricsLabel}
            </div>
            <div className="metrics-grid tabular" aria-label={t.leaderboard.metricsLabel}>
              {[
                { icon: '🥬', label: lang === 'zh' ? '纤维' : 'Fiber', value: metrics.fiberIndex, unit: '%', color: '#00B894' },
                { icon: '🥩', label: lang === 'zh' ? '蛋白' : 'Protein', value: metrics.proteinDensity, unit: '%', color: '#C05621' },
                { icon: '💧', label: lang === 'zh' ? '水分' : 'Water', value: metrics.hydrationLevel, unit: '%', color: '#3B82F6' },
                { icon: '🧈', label: lang === 'zh' ? '油脂' : 'Oil', value: metrics.oiliness, unit: '%', color: '#D97706' },
                { icon: '🌶️', label: lang === 'zh' ? '辣度' : 'Spice', value: metrics.spiciness, unit: '%', color: '#E11D48' },
                { icon: '🪨', label: lang === 'zh' ? '硬度' : 'Hardness', value: metrics.hardness, unit: '', color: '#475569' },
              ].map((m) => (
                <div key={m.label} className="metric-chip">
                  <div
                    className="row-between"
                    style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--ink-soft)' }}
                  >
                    <span>
                      {m.icon} {m.label}
                    </span>
                    <span style={{ color: 'var(--ink)' }}>
                      {m.value}
                      {m.unit}
                    </span>
                  </div>
                  <div className="metric-chip__bar">
                    <div
                      className="metric-chip__fill"
                      style={{ width: `${m.value}%`, backgroundColor: m.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Push Timing Distribution */}
        {stats && totalSec > 0 && (
          <div className="stack-xs" style={{ gap: 4, paddingTop: 2 }}>
            <div className="passport-bar" aria-label="Push distribution">
              {stats.underSec > 0 && (
                <div style={{ width: `${(stats.underSec / totalSec) * 100}%`, background: '#64748b' }} />
              )}
              {stats.perfectSec > 0 && (
                <div style={{ width: `${(stats.perfectSec / totalSec) * 100}%`, background: 'var(--pandan)' }} />
              )}
              {stats.overSec > 0 && (
                <div style={{ width: `${(stats.overSec / totalSec) * 100}%`, background: 'var(--cili)' }} />
              )}
            </div>
            <div
              className="row-between tabular"
              style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--ink-soft)' }}
            >
              <span>
                {lang === 'zh' ? '偏轻' : 'Under'} {stats.underSec.toFixed(1)}s
              </span>
              <span style={{ color: 'var(--pandan-dark)' }}>
                {lang === 'zh' ? '最佳' : 'Perfect'} {stats.perfectSec.toFixed(1)}s
              </span>
              <span style={{ color: 'var(--cili-dark)' }}>
                {lang === 'zh' ? '过猛' : 'Over'} {stats.overSec.toFixed(1)}s
                {stats.hemorrhoidCount > 0 ? ` · 💢${stats.hemorrhoidCount}×` : ''}
              </span>
            </div>
          </div>
        )}

        {/* Appraiser Critique */}
        {critiqueText && (
          <div className="lb-critique-box">
            <div style={{ fontSize: '0.64rem', fontWeight: 800, color: 'var(--durian-ink)', marginBottom: 3 }}>
              🧐 {t.leaderboard.critiqueLabel}
            </div>
            <p style={{ margin: 0, fontSize: '0.77rem', lineHeight: 1.4, color: 'var(--ink)' }}>
              “{critiqueText}”
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function LeaderboardModal({
  lang,
  currentUserId,
  isGuest,
  activeEffect,
  onRankBonusLoaded,
  onOpenUpgrade,
  onClose,
}: LeaderboardModalProps) {
  const t = I18N[lang];
  const [entries, setEntries] = useState<RankingEntry[]>([]);
  const [callerRank, setCallerRank] = useState<number | null>(null);
  const [totalRanked, setTotalRanked] = useState(0);
  const [rankBonusPct, setRankBonusPct] = useState(0);
  const [loading, setLoading] = useState(true);

  const [selectedEntry, setSelectedEntry] = useState<RankingEntry | null>(null);
  const [detail, setDetail] = useState<RankedStoolDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const detailReqIdRef = useRef(0);

  const fetchBoard = useCallback(async () => {
    const res = await getLeaderboardWithRank(50);
    setEntries(res.entries);
    setCallerRank(res.callerRank);
    setTotalRanked(res.totalRanked);
    setRankBonusPct(res.rankBonusPct);
    onRankBonusLoaded(res.rankBonusPct);
    setLoading(false);
  }, [onRankBonusLoaded]);

  useEffect(() => {
    void fetchBoard();
    const unsubscribe = subscribeToRankings(() => {
      void fetchBoard();
    });
    return () => unsubscribe();
  }, [fetchBoard]);

  const handleSelectEntry = useCallback(
    async (entry: RankingEntry) => {
      playUiTap();
      const reqId = ++detailReqIdRef.current;
      setSelectedEntry(entry);
      setDetail(null);
      setDetailError(null);
      setDetailLoading(true);
      try {
        const res = await getRankedStoolDetail(entry.userId);
        if (detailReqIdRef.current !== reqId) return;
        if (!res) {
          setDetailError(t.leaderboard.notFound);
        } else {
          setDetail(res);
        }
      } catch {
        if (detailReqIdRef.current !== reqId) return;
        setDetailError(t.leaderboard.loadError);
      } finally {
        if (detailReqIdRef.current === reqId) {
          setDetailLoading(false);
        }
      }
    },
    [t.leaderboard.loadError, t.leaderboard.notFound],
  );

  const handleBackToBoard = useCallback(() => {
    playUiTap();
    detailReqIdRef.current += 1;
    setSelectedEntry(null);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(false);
  }, []);

  const topThree = entries.slice(0, 3);
  const restEntries = entries.length >= 2 ? entries.slice(3) : entries;
  const podiumOrder =
    topThree.length === 3
      ? [
          { entry: topThree[1], rank: topThree[1].rank ?? 2, slot: 2 },
          { entry: topThree[0], rank: topThree[0].rank ?? 1, slot: 1 },
          { entry: topThree[2], rank: topThree[2].rank ?? 3, slot: 3 },
        ]
      : topThree.map((entry, idx) => ({
          entry,
          rank: entry.rank ?? idx + 1,
          slot: idx + 1,
        }));

  const medal = (rank: number) => (rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`);
  const callerEntry = entries.find((e) => e.userId === currentUserId) ?? null;

  return (
    <div
      className="modal-backdrop modal-backdrop--sheet"
      role="dialog"
      aria-modal="true"
      aria-label={selectedEntry ? t.leaderboard.detailTitle : t.leaderboard.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-card--sheet modal-card--leaderboard">
        <div className="lb-sheet-header">
          <div className="modal-sheet-handle" aria-hidden="true">
            <span className="sheet-grab-pill" />
          </div>

          {selectedEntry ? (
            <div className="row-between">
              <button
                type="button"
                className="pop-btn pop-btn--sm pop-btn--pill"
                onClick={handleBackToBoard}
                style={{ padding: '6px 12px', gap: 5 }}
              >
                <ArrowLeft size={15} />
                {t.leaderboard.backToBoard}
              </button>
              <h2 style={{ margin: 0, fontSize: '1.02rem' }}>{t.leaderboard.detailTitle}</h2>
              <button type="button" className="icon-btn" onClick={onClose} aria-label={t.close}>
                <X size={16} />
              </button>
            </div>
          ) : (
            <div className="row-between">
              <div className="row-center">
                <Trophy size={19} style={{ color: 'var(--durian-dark)' }} />
                <h2 style={{ margin: 0, fontSize: '1.08rem' }}>{t.leaderboard.title}</h2>
              </div>
              <div className="row-center">
                <span className="pill pill--pandan" style={{ fontSize: '0.66rem' }}>
                  <span className="live-dot" />
                  {t.leaderboard.liveBadge}
                </span>
                <button type="button" className="icon-btn" onClick={onClose} aria-label={t.close}>
                  <X size={16} />
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="lb-sheet-body stack-sm">
          {selectedEntry ? (
            detailLoading ? (
              <div className="row-center" style={{ justifyContent: 'center', padding: 32 }}>
                <span className="spinner" />
                <span className="font-display">{t.loading}</span>
              </div>
            ) : detailError ? (
              <div className="bento-card bento-card--soft stack-sm" style={{ textAlign: 'center', padding: 20 }}>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
                  {detailError}
                </p>
                <div className="row-center" style={{ justifyContent: 'center' }}>
                  <button
                    type="button"
                    className="pop-btn pop-btn--sm pop-btn--pill"
                    onClick={() => void handleSelectEntry(selectedEntry)}
                  >
                    {lang === 'zh' ? '重试' : 'Retry'}
                  </button>
                </div>
              </div>
            ) : detail ? (
              <RankedDossierView
                lang={lang}
                detail={detail}
                currentUserId={currentUserId}
              />
            ) : null
          ) : (
            <>
              {/* Caller Summary + Bonus Tier Pills */}
              {callerRank !== null && callerEntry ? (
                <button
                  type="button"
                  className="bento-card bento-card--durian lb-self-card--btn stack-xs"
                  style={{ padding: '10px 12px' }}
                  onClick={() => void handleSelectEntry(callerEntry)}
                  aria-label={`${callerEntry.username} #${callerRank} ${t.leaderboard.inspectBtn}`}
                >
                  <div className="row-between">
                    <div>
                      <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--durian-ink)' }}>
                        {lang === 'zh' ? '你的目前排名' : 'Your Throne Rank'}
                      </div>
                      <div className="font-display tabular" style={{ fontSize: '1.2rem', fontWeight: 800 }}>
                        {`#${callerRank} / ${totalRanked}`}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3 }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--durian-ink)' }}>
                        {t.leaderboard.rankBonusLabel}
                      </div>
                      <div className="row-center" style={{ gap: 5 }}>
                        <span className="pill pill--pandan-solid tabular">
                          {rankBonusPct > 0 ? `+${rankBonusPct}% RM` : '0%'}
                        </span>
                        <span className="lb-inspect-pill" style={{ marginTop: 0 }}>
                          {t.leaderboard.inspectBtn}
                          <ChevronRight size={12} aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="row-center" style={{ flexWrap: 'wrap', gap: 5 }}>
                    <span className="pill" style={{ fontSize: '0.64rem', background: '#fff' }}>
                      {lang === 'zh' ? '前 50% +5%' : 'Top 50% +5%'}
                    </span>
                    <span className="pill" style={{ fontSize: '0.64rem', background: '#fff' }}>
                      {lang === 'zh' ? '前 20% +10%' : 'Top 20% +10%'}
                    </span>
                    <span className="pill" style={{ fontSize: '0.64rem', background: '#fff' }}>
                      {lang === 'zh' ? '前 10% +15%' : 'Top 10% +15%'}
                    </span>
                  </div>

                  {activeEffect && (
                    <div
                      className="row-center"
                      style={{
                        marginTop: 2,
                        paddingTop: 6,
                        borderTop: '1.5px dashed rgba(158, 107, 0, 0.28)',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                      }}
                    >
                      <Sparkles size={13} style={{ color: 'var(--keladi-dark)' }} />
                      <span>
                        {t.hud.activeBuff}: {lang === 'zh' ? activeEffect.labelZh : activeEffect.labelEn}
                      </span>
                    </div>
                  )}
                </button>
              ) : (
                <div className="bento-card bento-card--durian stack-xs" style={{ padding: '10px 12px' }}>
                  <div className="row-between">
                    <div>
                      <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--durian-ink)' }}>
                        {lang === 'zh' ? '你的目前排名' : 'Your Throne Rank'}
                      </div>
                      <div className="font-display tabular" style={{ fontSize: '1.2rem', fontWeight: 800 }}>
                        {callerRank
                          ? `#${callerRank} / ${totalRanked}`
                          : lang === 'zh'
                            ? '未上榜'
                            : 'Unranked'}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--durian-ink)' }}>
                        {t.leaderboard.rankBonusLabel}
                      </div>
                      <span className="pill pill--pandan-solid tabular">
                        {rankBonusPct > 0 ? `+${rankBonusPct}% RM` : '0%'}
                      </span>
                    </div>
                  </div>

                  <div className="row-center" style={{ flexWrap: 'wrap', gap: 5 }}>
                    <span className="pill" style={{ fontSize: '0.64rem', background: '#fff' }}>
                      {lang === 'zh' ? '前 50% +5%' : 'Top 50% +5%'}
                    </span>
                    <span className="pill" style={{ fontSize: '0.64rem', background: '#fff' }}>
                      {lang === 'zh' ? '前 20% +10%' : 'Top 20% +10%'}
                    </span>
                    <span className="pill" style={{ fontSize: '0.64rem', background: '#fff' }}>
                      {lang === 'zh' ? '前 10% +15%' : 'Top 10% +15%'}
                    </span>
                  </div>

                  {activeEffect && (
                    <div
                      className="row-center"
                      style={{
                        marginTop: 2,
                        paddingTop: 6,
                        borderTop: '1.5px dashed rgba(158, 107, 0, 0.28)',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                      }}
                    >
                      <Sparkles size={13} style={{ color: 'var(--keladi-dark)' }} />
                      <span>
                        {t.hud.activeBuff}: {lang === 'zh' ? activeEffect.labelZh : activeEffect.labelEn}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {isGuest && (
                <div className="inline-alert inline-alert--warn" style={{ alignItems: 'center' }}>
                  <UserCheck size={16} style={{ flexShrink: 0 }} />
                  <span style={{ flex: 1, fontSize: '0.74rem' }}>
                    {lang === 'zh' ? '注册正式账号即可参赛上榜！' : 'Sign up to compete on the global throne!'}
                  </span>
                  <button
                    type="button"
                    className="pop-btn pop-btn--pandan pop-btn--sm pop-btn--pill"
                    onClick={() => {
                      onClose();
                      onOpenUpgrade();
                    }}
                  >
                    {t.auth.upgradeBtn}
                  </button>
                </div>
              )}

              {loading ? (
                <div className="row-center" style={{ justifyContent: 'center', padding: 24 }}>
                  <span className="spinner" />
                  <span className="font-display">{t.loading}</span>
                </div>
              ) : entries.length === 0 ? (
                <div className="bento-card bento-card--soft" style={{ textAlign: 'center', padding: 20 }}>
                  <div style={{ fontSize: '1.9rem' }}>👑</div>
                  <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.84rem' }}>
                    {t.leaderboard.emptyState}
                  </p>
                </div>
              ) : (
                <div className="stack-sm">
                  <div
                    className="muted"
                    style={{ fontSize: '0.7rem', fontWeight: 700, textAlign: 'center' }}
                  >
                    {t.leaderboard.tapHint}
                  </div>

                  {/* Top-3 Podium Strip */}
                  {entries.length >= 2 && (
                    <div
                      className="podium-grid"
                      style={{
                        gridTemplateColumns:
                          topThree.length === 2 ? 'repeat(2, 1fr)' : '1fr 1.12fr 1fr',
                      }}
                    >
                      {podiumOrder.map(({ entry, rank, slot }) => {
                        const isSelf = entry.userId === currentUserId;
                        return (
                          <button
                            key={entry.userId}
                            type="button"
                            className={`podium-slot podium-slot--btn podium-slot--${slot} ${isSelf ? 'podium-slot--self' : ''}`}
                            onClick={() => void handleSelectEntry(entry)}
                            aria-label={`${entry.username} #${rank} ${entry.healthScore}`}
                          >
                            <div style={{ fontSize: slot === 1 ? '1.45rem' : '1.2rem', lineHeight: 1 }}>
                              {medal(rank)}
                            </div>
                            <div
                              className="font-display"
                              style={{
                                fontSize: '0.78rem',
                                fontWeight: 800,
                                maxWidth: '100%',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {entry.username}
                            </div>
                            {isSelf && (
                              <span className="pill pill--coral-solid" style={{ fontSize: '0.56rem', padding: '1px 5px' }}>
                                {t.leaderboard.youBadge}
                              </span>
                            )}
                            <div
                              className="font-display tabular"
                              style={{
                                fontSize: slot === 1 ? '1.25rem' : '1.05rem',
                                fontWeight: 800,
                                color: slot === 1 ? 'var(--durian-ink)' : 'var(--ink)',
                              }}
                            >
                              {entry.healthScore}
                            </div>
                            <span
                              className="pill pill--keladi"
                              style={{
                                fontSize: '0.58rem',
                                padding: '1px 5px',
                                maxWidth: '100%',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              #{entry.bristolType}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Ranked Rows */}
                  {restEntries.length > 0 && (
                    <div className="lb-table">
                      {restEntries.map((entry, idx) => {
                        const rank = entry.rank ?? (entries.length >= 2 ? idx + 4 : idx + 1);
                        const isSelf = entry.userId === currentUserId;
                        return (
                          <button
                            key={entry.userId}
                            type="button"
                            className={`lb-row lb-row--btn ${isSelf ? 'lb-row--self' : ''}`}
                            onClick={() => void handleSelectEntry(entry)}
                            aria-label={`${entry.username} #${rank} ${entry.stoolName} ${entry.healthScore}`}
                          >
                            <div
                              className="font-display tabular"
                              style={{ fontWeight: 800, fontSize: '0.84rem', textAlign: 'center', color: 'var(--ink-soft)' }}
                            >
                              {medal(rank)}
                            </div>
                            <div style={{ minWidth: 0, textAlign: 'left' }}>
                              <div className="row-center" style={{ gap: 5 }}>
                                <strong
                                  className="font-display"
                                  style={{
                                    fontSize: '0.86rem',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {entry.username}
                                </strong>
                                {isSelf && (
                                  <span
                                    className="pill pill--coral-solid"
                                    style={{ fontSize: '0.58rem', padding: '1px 6px' }}
                                  >
                                    {t.leaderboard.youBadge}
                                  </span>
                                )}
                              </div>
                              <div
                                style={{
                                  fontSize: '0.7rem',
                                  color: 'var(--ink-soft)',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                #{entry.bristolType} {entry.stoolName}
                              </div>
                              <span
                                className="pill pill--keladi"
                                style={{ fontSize: '0.6rem', padding: '1px 6px', marginTop: 3 }}
                              >
                                {lang === 'zh' ? entry.passiveEffectLabelZh : entry.passiveEffectLabelEn}
                              </span>
                            </div>
                            <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                              <div
                                className="font-display tabular"
                                style={{ fontWeight: 800, fontSize: '1.05rem', lineHeight: 1.1 }}
                              >
                                {entry.healthScore}
                              </div>
                              <span className="lb-inspect-pill">
                                {t.leaderboard.inspectBtn}
                                <ChevronRight size={12} aria-hidden="true" />
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
