import { useEffect, useState } from 'react';
import { AlertTriangle, Archive, Award, Coins, Droplets, Sparkles, UserCheck } from 'lucide-react';
import { getBlindRevealDescription, getBristolInfo, I18N } from '../data/i18n';
import { getPoorStreakPenaltyPct, getScoreTier, isPoorStool, type FullnessPenaltyResult } from '../engine/nutrition';
import type {
  Language,
  MinigameResult,
  RankingEntry,
  StoolColorVariant,
  StoolEvaluation,
  StoolPassiveEffect,
  StoolRecord,
} from '../types/game';

const REVEAL_CUTSCENE_MS = 1800;

const COLOR_HEX: Record<StoolColorVariant, string> = {
  brown: '#7A4B2A',
  green: '#4B7A3F',
  yellow: '#CFA032',
  pale: '#D6C7A9',
  red: '#B83A2E',
  dark: '#2F2420',
};

interface StoolRevealPanelProps {
  lang: Language;
  evaluation: StoolEvaluation;
  minigameResult: MinigameResult;
  money: number;
  isGuest: boolean;
  rankBonusPct: number;
  poorStoolStreak: number;
  fromBag?: boolean;
  fullnessPenalty: FullnessPenaltyResult;
  activeEffect: StoolPassiveEffect | null;
  currentRanked: RankingEntry | null;
  bagCount: number;
  bagCapacity: number;
  decision: 'pending' | 'flushed' | 'appraised' | 'stored';
  savedRecord: StoolRecord | null;
  sellAppraisedAmount: number;
  busy: boolean;
  error: string | null;
  onFlush: () => void;
  onAppraise: () => void;
  onStoreInBag: () => void;
  onSaveAppraisedToBag: () => void;
  onEquipRanked: () => void;
  onSellToAppraiser: () => void;
  onNextDay: () => void;
  onOpenUpgrade: () => void;
}

export function StoolRevealPanel({
  lang,
  evaluation,
  minigameResult,
  money,
  isGuest,
  rankBonusPct,
  poorStoolStreak,
  fromBag = false,
  fullnessPenalty,
  activeEffect,
  currentRanked,
  bagCount,
  bagCapacity,
  decision,
  savedRecord,
  sellAppraisedAmount,
  busy,
  error,
  onFlush,
  onAppraise,
  onStoreInBag,
  onSaveAppraisedToBag,
  onEquipRanked,
  onSellToAppraiser,
  onNextDay,
  onOpenUpgrade,
}: StoolRevealPanelProps) {
  const t = I18N[lang];
  const [introActive, setIntroActive] = useState(decision === 'pending');

  useEffect(() => {
    if (decision !== 'pending') {
      setIntroActive(false);
      return;
    }
    setIntroActive(true);
    const timer = window.setTimeout(() => {
      setIntroActive(false);
    }, REVEAL_CUTSCENE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [decision, minigameResult]);

  const bagFull = bagCount >= bagCapacity;
  const bristol = getBristolInfo(evaluation.bristolType);
  const blindSeed =
    Math.round(minigameResult.perfectSec * 100) +
    Math.round(minigameResult.underSec * 37) +
    Math.round(minigameResult.overSec * 19) +
    evaluation.healthScore * 13 +
    evaluation.bristolType * 7;
  const blindDesc = getBlindRevealDescription(
    evaluation.bristolType,
    evaluation.colorVariant,
    evaluation.hasSteam,
    evaluation.hasFlies,
    blindSeed,
  );
  const isAppraised = decision === 'appraised';
  const streakPenaltyPct = getPoorStreakPenaltyPct(poorStoolStreak);
  const tonightWasPoor = isPoorStool(evaluation.bristolType, evaluation.healthScore);
  const canAffordAppraise = money >= evaluation.appraisalFee;
  const hasFlushPassive =
    activeEffect?.code === 'flush_bonus_5pct' || activeEffect?.code === 'flush_bonus_8pct';
  const hasDiscountPassive = activeEffect?.code === 'appraisal_discount_15pct';
  const passive = evaluation.passiveEffect;

  const totalSec = Math.max(
    0.1,
    minigameResult.underSec + minigameResult.perfectSec + minigameResult.overSec,
  );
  const underPct = (minigameResult.underSec / totalSec) * 100;
  const perfectPct = (minigameResult.perfectSec / totalSec) * 100;
  const overPct = (minigameResult.overSec / totalSec) * 100;

  const rarityClass =
    passive.rarity === 'legendary'
      ? 'pill--durian-solid'
      : passive.rarity === 'rare'
        ? 'pill--keladi-solid'
        : 'pill--pandan-solid';

  if (introActive && decision === 'pending') {
    return (
      <div className="reveal-cutscene" role="status" aria-live="polite">
        <div className="reveal-cutscene__halo" aria-hidden="true">
          <span className="reveal-cutscene__emblem">💩✨</span>
        </div>
        <span className="pill pill--durian-solid" style={{ fontSize: '0.68rem' }}>
          {lang === 'zh' ? '新鲜出炉' : 'FRESH CREATION'}
        </span>
        <h2 className="reveal-cutscene__title">
          {lang === 'zh' ? '✨ 今日杰作登场！✨' : "✨ BEHOLD TONIGHT'S CREATION! ✨"}
        </h2>
        <p className="reveal-cutscene__desc">
          “{lang === 'zh' ? blindDesc.zh : blindDesc.en}”
        </p>
        <div className="reveal-cutscene__bar" aria-hidden="true">
          <div className="reveal-cutscene__bar-fill" />
        </div>
        <p className="reveal-cutscene__hint">
          {lang === 'zh'
            ? '正在摆上展示台，松开手指准备选择…'
            : 'Setting on the spotlight pedestal — release to choose…'}
        </p>
      </div>
    );
  }

  return (
    <div className="stack-sm reveal-controls-enter">
      {/* Lab Inspection Passport Card (Blind until Appraised!) */}
      <div className="bento-card stack-xs">
        <div className="row-between" style={{ alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            {isAppraised ? (
              <>
                <div className="row-center" style={{ flexWrap: 'wrap', marginBottom: 4 }}>
                  <span
                    className="pill"
                    style={{
                      background: evaluation.archetypeBadgeColor,
                      color: '#fff',
                      border: 'none',
                    }}
                  >
                    {evaluation.archetypeEmoji}{' '}
                    {lang === 'zh' ? evaluation.archetypeBadgeZh : evaluation.archetypeBadgeEn}
                  </span>
                  <span className="pill pill--ink tabular">
                    {t.reveal.bristolLabel} #{evaluation.bristolType}
                  </span>
                  <span className="pill">
                    <span
                      className="color-dot"
                      style={{ backgroundColor: COLOR_HEX[evaluation.colorVariant] }}
                    />
                    <span>{lang === 'zh' ? bristol.tierZh : bristol.tierEn}</span>
                  </span>
                </div>
                <h2 style={{ margin: 0, fontSize: '1.15rem', lineHeight: 1.2 }}>
                  {lang === 'zh' ? evaluation.stoolNameZh : evaluation.stoolNameEn}
                </h2>
                <p className="muted" style={{ margin: '3px 0 0', fontSize: '0.78rem', lineHeight: 1.35 }}>
                  {lang === 'zh' ? evaluation.archetypeTaglineZh : evaluation.archetypeTaglineEn}
                </p>
                {evaluation.metrics && (
                  <div className="metrics-grid tabular" aria-label={lang === 'zh' ? '成分检测报告' : 'Lab metrics'}>
                    {[
                      { icon: '🥬', label: lang === 'zh' ? '纤维' : 'Fiber', value: evaluation.metrics.fiberIndex, unit: '%', color: '#00B894' },
                      { icon: '🥩', label: lang === 'zh' ? '蛋白' : 'Protein', value: evaluation.metrics.proteinDensity, unit: '%', color: '#C05621' },
                      { icon: '💧', label: lang === 'zh' ? '水分' : 'Water', value: evaluation.metrics.hydrationLevel, unit: '%', color: '#3B82F6' },
                      { icon: '🧈', label: lang === 'zh' ? '油脂' : 'Oil', value: evaluation.metrics.oiliness, unit: '%', color: '#D97706' },
                      { icon: '🌶️', label: lang === 'zh' ? '辣度' : 'Spice', value: evaluation.metrics.spiciness, unit: '%', color: '#E11D48' },
                      { icon: '🪨', label: lang === 'zh' ? '硬度' : 'Hardness', value: evaluation.metrics.hardness, unit: '', color: '#475569' },
                    ].map((m) => (
                      <div key={m.label} className="metric-chip">
                        <div className="row-between" style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--ink-soft)' }}>
                          <span>{m.icon} {m.label}</span>
                          <span style={{ color: 'var(--ink)' }}>{m.value}{m.unit}</span>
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
                )}
              </>
            ) : (
              <>
                <div className="row-center" style={{ flexWrap: 'wrap', marginBottom: 4 }}>
                  <span className="pill pill--ink">
                    <span
                      className="color-dot"
                      style={{ backgroundColor: COLOR_HEX[evaluation.colorVariant] }}
                    />
                    <span>{t.reveal.mysteryTitle}</span>
                  </span>
                </div>
                <p
                  style={{
                    margin: '4px 0 0',
                    fontSize: '0.94rem',
                    fontWeight: 700,
                    lineHeight: 1.38,
                    color: 'var(--ink)',
                  }}
                >
                  “{lang === 'zh' ? blindDesc.zh : blindDesc.en}”
                </p>
                <p className="muted" style={{ margin: '4px 0 0', fontSize: '0.74rem', lineHeight: 1.3 }}>
                  {t.reveal.mysteryHint}
                </p>
              </>
            )}
          </div>
          <span
            className="pill pill--cili tabular"
            style={{ flexShrink: 0, fontSize: '0.68rem' }}
            title={lang === 'zh' ? '痔疮痛次数' : 'Hemorrhoid spikes'}
          >
            💢 {minigameResult.hemorrhoidCount}×
          </span>
        </div>

        {/* 3-Segment Proportional Bar */}
        <div className="passport-bar" aria-label="Push distribution">
          {underPct > 0 && (
            <div style={{ width: `${underPct}%`, background: '#64748b' }} />
          )}
          {perfectPct > 0 && (
            <div style={{ width: `${perfectPct}%`, background: 'var(--pandan)' }} />
          )}
          {overPct > 0 && (
            <div style={{ width: `${overPct}%`, background: 'var(--cili)' }} />
          )}
        </div>

        <div
          className="row-between tabular"
          style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--ink-soft)' }}
        >
          <span>
            {lang === 'zh' ? '偏轻' : 'Under'} {minigameResult.underSec.toFixed(1)}s
          </span>
          <span style={{ color: 'var(--pandan-dark)' }}>
            {lang === 'zh' ? '最佳' : 'Perfect'} {minigameResult.perfectSec.toFixed(1)}s
          </span>
          <span style={{ color: 'var(--cili-dark)' }}>
            {lang === 'zh' ? '过猛' : 'Over'} {minigameResult.overSec.toFixed(1)}s
          </span>
        </div>
      </div>

      {/* Next-day AF1 / AF2 debuff & fullness penalty notices */}
      {fullnessPenalty.kind !== 'none' && (
        <div
          className={`inline-alert ${
            fullnessPenalty.kind === 'overeat' ? 'inline-alert--error' : 'inline-alert--warn'
          }`}
        >
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>
              {fullnessPenalty.kind === 'overeat' ? t.alerts.overeatTitle : t.alerts.undereatTitle}
            </strong>
            <div>
              {fullnessPenalty.kind === 'overeat' ? t.alerts.overeatBody : t.alerts.undereatBody}
            </div>
          </div>
        </div>
      )}
      {!fromBag && evaluation.af1Triggered && (
        <div className="inline-alert inline-alert--error">
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>{t.alerts.af1Title}</strong>
            <div>{t.alerts.af1Body}</div>
          </div>
        </div>
      )}
      {!fromBag && evaluation.af2Triggered && (
        <div className="inline-alert inline-alert--warn">
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>{t.alerts.af2Title}</strong>
            <div>{t.alerts.af2Body}</div>
          </div>
        </div>
      )}

      {error && <div className="inline-alert inline-alert--error">{error}</div>}

      {/* Strictly Exclusive Action Phase: Side-by-Side Decision Deck */}
      {decision === 'pending' && (
        <div className="stack-xs">
          {poorStoolStreak > 0 && (
            <div className="inline-alert inline-alert--warn tabular" style={{ justifyContent: 'center' }}>
              <AlertTriangle size={14} style={{ flexShrink: 0 }} />
              <span>
                {lang === 'zh'
                  ? `连拉不好 ×${poorStoolStreak}：若今晚再拉不好，冲水收益 -${streakPenaltyPct}%`
                  : `Poor streak ×${poorStoolStreak}: -${streakPenaltyPct}% flush cash if tonight is poor`}
              </span>
            </div>
          )}
          <div
            style={{
              textAlign: 'center',
              fontSize: '0.72rem',
              fontWeight: 700,
              color: 'var(--ink-muted)',
              letterSpacing: '0.02em',
            }}
          >
            {lang === 'zh' ? '⚠️ 二选一：冲掉 或 鉴定（不可兼得）' : '⚠️ Choose ONE: Flush OR Appraise'}
          </div>

          <div className="decision-deck">
            <button
              type="button"
              className="decision-tile decision-tile--flush"
              disabled={busy}
              onClick={onFlush}
            >
              <div className="row-between" style={{ width: '100%' }}>
                {busy ? <span className="spinner" /> : <Droplets size={20} />}
                <span className="pill" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', fontSize: '0.62rem' }}>
                  CASH
                </span>
              </div>
              <div>
                <div className="font-display" style={{ fontSize: '0.92rem', fontWeight: 800 }}>
                  {t.reveal.flushBtn}
                </div>
                <div className="font-display tabular" style={{ fontSize: '1.1rem', fontWeight: 800 }}>
                  {t.reveal.flushMysteryAmount}
                </div>
                <div style={{ fontSize: '0.66rem', opacity: 0.9, marginTop: 2, lineHeight: 1.25 }}>
                  {t.reveal.flushHint}
                  {rankBonusPct > 0 ? ` • Rank +${rankBonusPct}%` : ''}
                  {hasFlushPassive && activeEffect ? ` • Buff +${activeEffect.value}%` : ''}
                </div>
              </div>
            </button>

            <button
              type="button"
              className="decision-tile decision-tile--appraise"
              disabled={busy || !canAffordAppraise}
              onClick={onAppraise}
            >
              <div className="row-between" style={{ width: '100%' }}>
                {busy ? <span className="spinner" /> : <Sparkles size={20} />}
                <span className="pill pill--durian-solid" style={{ fontSize: '0.6rem', padding: '1px 6px' }}>
                  MYSTERY
                </span>
              </div>
              <div>
                <div className="font-display" style={{ fontSize: '0.92rem', fontWeight: 800 }}>
                  {t.reveal.appraiseBtn}
                </div>
                <div className="font-display tabular" style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--durian)' }}>
                  -RM {evaluation.appraisalFee.toFixed(2)}
                </div>
                <div style={{ fontSize: '0.66rem', opacity: 0.9, marginTop: 2, lineHeight: 1.25 }}>
                  {hasDiscountPassive
                    ? lang === 'zh'
                      ? 'VIP -15% 已生效'
                      : 'VIP -15% applied'
                    : t.reveal.appraiserName}
                </div>
              </div>
            </button>
          </div>

          {!canAffordAppraise && (
            <div className="inline-alert inline-alert--warn" style={{ justifyContent: 'center' }}>
              <Coins size={15} />
              <span>{t.reveal.cannotAffordAppraise}</span>
            </div>
          )}

          <button
            type="button"
            className="pop-btn pop-btn--surface pop-btn--block tabular"
            disabled={busy || bagFull}
            onClick={onStoreInBag}
          >
            {busy ? <span className="spinner" /> : <Archive size={16} />}
            <span>
              {t.bag.storeBtn} ({bagCount}/{bagCapacity})
            </span>
          </button>
          {bagFull && (
            <div className="muted" style={{ textAlign: 'center', fontSize: '0.72rem' }}>
              {t.bag.fullHint}
            </div>
          )}
        </div>
      )}

      {/* Stored in Container Phase */}
      {decision === 'stored' && (
        <div className="bento-card bento-card--keladi stack-sm" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2.2rem', lineHeight: 1 }}>🫙✨</div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--keladi-dark)' }}>
              {t.bag.storedTitle}
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--ink-soft)', lineHeight: 1.4 }}>
              {t.bag.storedBody}
            </p>
          </div>
          <button
            type="button"
            className="pop-btn pop-btn--keladi pop-btn--block"
            onClick={onNextDay}
          >
            {t.reveal.nextDayBtn}
          </button>
        </div>
      )}

      {/* Flushed Result Phase */}
      {decision === 'flushed' && (
        <div className="bento-card bento-card--pandan stack-sm" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2.2rem', lineHeight: 1 }}>💰🚿</div>
          <div>
            <h3
              className="tabular"
              style={{ margin: 0, fontSize: '1.45rem', color: 'var(--pandan-dark)' }}
            >
              +RM {(savedRecord?.flushEarnings ?? evaluation.flushBaseEarnings).toFixed(2)}
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--ink-soft)' }}>
              {lang === 'zh'
                ? '哗啦啦冲干净啦，零用钱稳稳入袋！'
                : 'Swirl & sparkle! Cash safely in your kopi wallet.'}
            </p>
            {fullnessPenalty.amountRm > 0 && (
              <p
                className="tabular"
                style={{
                  margin: '5px 0 0',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: fullnessPenalty.kind === 'overeat' ? 'var(--cili-dark)' : 'var(--durian-ink)',
                }}
              >
                {fullnessPenalty.kind === 'overeat'
                  ? lang === 'zh'
                    ? `🏥 结算已扣看医生费用 -RM ${fullnessPenalty.amountRm.toFixed(2)}`
                    : `🏥 Doctor visit deducted on settlement: -RM ${fullnessPenalty.amountRm.toFixed(2)}`
                  : lang === 'zh'
                    ? `🍜 结算已扣偷吃宵夜费用 -RM ${fullnessPenalty.amountRm.toFixed(2)}`
                    : `🍜 Midnight snack deducted on settlement: -RM ${fullnessPenalty.amountRm.toFixed(2)}`}
              </p>
            )}
            {poorStoolStreak > 0 && (
              <p
                className="tabular"
                style={{
                  margin: '6px 0 0',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  color: tonightWasPoor ? 'var(--cili-dark)' : 'var(--pandan-dark)',
                }}
              >
                {tonightWasPoor
                  ? lang === 'zh'
                    ? `连拉不好 ×${poorStoolStreak} 生效，本次收益 -${streakPenaltyPct}%（养好肠胃可重置！）`
                    : `Poor streak ×${poorStoolStreak} applied (-${streakPenaltyPct}%). Eat healthy to reset!`
                  : lang === 'zh'
                    ? '🎉 健康达标！已重置「连拉不好」减益！'
                    : '🎉 Healthy log! Poor streak penalty cleared!'}
              </p>
            )}
          </div>
          <button
            type="button"
            className="pop-btn pop-btn--pandan pop-btn--block"
            onClick={onNextDay}
          >
            {t.reveal.nextDayBtn}
          </button>
        </div>
      )}

      {/* Appraised Result Phase */}
      {decision === 'appraised' && (
        <div className="stack-sm">
          {/* Keladi-Violet Verdict Card + Durian-Gold Score */}
          <div className="verdict-card">
            <div className="row-between">
              <span
                className="pill"
                style={{
                  background: 'rgba(255,255,255,0.14)',
                  color: '#fff',
                  borderColor: 'rgba(255,255,255,0.2)',
                }}
              >
                🧐 {t.reveal.appraiserName}
              </span>
              <div className="row-center" style={{ gap: 6 }}>
                <span
                  className="pill"
                  style={{
                    background: getScoreTier(evaluation.healthScore).color,
                    color: '#fff',
                    border: 'none',
                    fontSize: '0.68rem',
                    fontWeight: 800,
                  }}
                >
                  {lang === 'zh'
                    ? getScoreTier(evaluation.healthScore).labelZh
                    : getScoreTier(evaluation.healthScore).labelEn}
                </span>
                <span className="score-badge">
                  {evaluation.healthScore}
                  <span style={{ fontSize: '0.66rem', opacity: 0.78, marginLeft: 2 }}>
                    {lang === 'zh' ? '分' : 'PTS'}
                  </span>
                </span>
              </div>
            </div>
            <p
              style={{
                margin: 0,
                fontSize: '0.82rem',
                lineHeight: 1.45,
                fontStyle: 'italic',
                color: 'rgba(247,249,252,0.92)',
              }}
            >
              “{lang === 'zh' ? evaluation.critiqueZh : evaluation.critiqueEn}”
            </p>
            {evaluation.scoreBreakdown && evaluation.scoreBreakdown.length > 0 && (
              <div className="score-chips" aria-label={lang === 'zh' ? '评分加减明细' : 'Score breakdown'}>
                {evaluation.scoreBreakdown.map((chip) => (
                  <span
                    key={chip.id}
                    className={`score-chip ${chip.delta >= 0 ? 'score-chip--pos' : 'score-chip--neg'}`}
                  >
                    {chip.emoji} {lang === 'zh' ? chip.labelZh : chip.labelEn}{' '}
                    <strong>{chip.delta >= 0 ? `+${chip.delta}` : chip.delta}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Shimmering Collector Foil Buff Card */}
          <div
            className={`foil-card stack-xs ${
              passive.rarity === 'legendary' ? 'foil-card--legendary' : ''
            }`}
          >
            <div className="row-between">
              <strong
                className="font-display"
                style={{ fontSize: '0.78rem', color: 'var(--keladi-dark)' }}
              >
                {t.reveal.passiveLabel}
              </strong>
              <span className={`pill ${rarityClass}`}>{passive.rarity.toUpperCase()}</span>
            </div>
            <div className="font-display" style={{ fontWeight: 800, fontSize: '1.02rem' }}>
              ✨ {lang === 'zh' ? passive.labelZh : passive.labelEn}
            </div>
            <div className="muted" style={{ fontSize: '0.78rem', lineHeight: 1.35 }}>
              {lang === 'zh' ? passive.descZh : passive.descEn}
            </div>
          </div>

          {/* Side-by-Side Throne Slot Comparison */}
          <div className="bento-card stack-xs">
            <strong className="font-display" style={{ fontSize: '0.86rem' }}>
              <Award size={15} style={{ verticalAlign: 'middle', marginRight: 4, color: 'var(--durian-dark)' }} />
              {t.reveal.replaceModalTitle}
            </strong>
            <span className="muted" style={{ fontSize: '0.74rem' }}>
              {t.reveal.replaceModalBody}
            </span>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 3 }}>
              <div className="bento-card bento-card--soft" style={{ padding: 9 }}>
                <div style={{ fontSize: '0.66rem', fontWeight: 700, color: 'var(--ink-muted)' }}>
                  {t.reveal.currentRankedLabel}
                </div>
                {currentRanked ? (
                  <>
                    <div className="font-display tabular" style={{ fontWeight: 800, fontSize: '1.05rem', marginTop: 2 }}>
                      {currentRanked.healthScore} pts
                    </div>
                    <div style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--ink-soft)' }}>
                      {lang === 'zh'
                        ? currentRanked.passiveEffectLabelZh
                        : currentRanked.passiveEffectLabelEn}
                    </div>
                  </>
                ) : (
                  <div className="muted" style={{ fontSize: '0.74rem', marginTop: 4 }}>
                    {t.hud.noBuff}
                  </div>
                )}
              </div>

              <div className="bento-card bento-card--pandan" style={{ padding: 9 }}>
                <div style={{ fontSize: '0.66rem', fontWeight: 700, color: 'var(--pandan-dark)' }}>
                  {t.reveal.newStoolLabel}
                </div>
                <div
                  className="font-display tabular"
                  style={{ fontWeight: 800, fontSize: '1.05rem', marginTop: 2, color: 'var(--pandan-dark)' }}
                >
                  {evaluation.healthScore} pts
                </div>
                <div style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--ink)' }}>
                  {lang === 'zh' ? passive.labelZh : passive.labelEn}
                </div>
              </div>
            </div>

            {isGuest && (
              <div className="inline-alert inline-alert--warn" style={{ alignItems: 'center' }}>
                <UserCheck size={16} style={{ flexShrink: 0 }} />
                <div style={{ flex: 1, fontSize: '0.72rem' }}>
                  {lang === 'zh'
                    ? '游客模式下被动效果仅本地生效，绑定账号才能登上全马实时榜！'
                    : 'In Guest mode this buff activates locally. Sign up to post on the global online leaderboard!'}
                </div>
                <button
                  type="button"
                  className="pop-btn pop-btn--durian pop-btn--sm pop-btn--pill"
                  style={{ minHeight: 28, fontSize: '0.68rem', padding: '2px 9px' }}
                  onClick={onOpenUpgrade}
                >
                  {t.auth.upgradeBtn}
                </button>
              </div>
            )}

            <button
              type="button"
              className="pop-btn pop-btn--keladi pop-btn--block"
              disabled={busy}
              onClick={onEquipRanked}
            >
              {busy ? <span className="spinner" /> : <Award size={17} />}
              <span>
                {lang === 'zh' ? '放上榜并激活被动' : 'Place on Ranking & Activate'}
              </span>
            </button>

            <button
              type="button"
              className="pop-btn pop-btn--surface pop-btn--block tabular"
              disabled={busy || Boolean(savedRecord?.inBag) || bagFull}
              onClick={onSaveAppraisedToBag}
            >
              <Archive size={15} />
              <span>
                {savedRecord?.inBag
                  ? t.bag.savedBadge
                  : `${t.bag.saveAppraisedBtn} (${bagCount}/${bagCapacity})`}
              </span>
            </button>

            <button
              type="button"
              className="pop-btn pop-btn--durian pop-btn--block tabular"
              disabled={busy || (Boolean(savedRecord?.inBag) && !fromBag)}
              onClick={onSellToAppraiser}
            >
              <Coins size={16} />
              <span>
                {fromBag
                  ? lang === 'zh'
                    ? `移出罐子并卖给鉴定师 • +RM ${sellAppraisedAmount.toFixed(2)}`
                    : `Remove & Sell to Appraiser • +RM ${sellAppraisedAmount.toFixed(2)}`
                  : `${t.reveal.sellAppraisedBtn} • +RM ${sellAppraisedAmount.toFixed(2)}`}
              </span>
            </button>
            <div className="muted" style={{ textAlign: 'center', fontSize: '0.68rem', lineHeight: 1.3 }}>
              {t.reveal.sellAppraisedHint}
            </div>

            <button
              type="button"
              className="pop-btn pop-btn--ghost pop-btn--block"
              disabled={busy}
              onClick={onNextDay}
            >
              {fromBag
                ? lang === 'zh'
                  ? '回到家里'
                  : 'Return Home'
                : lang === 'zh'
                  ? '保留当前 & 迎接新一天'
                  : 'Keep Current & Next Day'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
