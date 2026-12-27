import { AlertTriangle, Award, Coins, Droplets, Sparkles, UserCheck } from 'lucide-react';
import { getBristolInfo, I18N } from '../data/i18n';
import type {
  Language,
  MinigameResult,
  RankingEntry,
  StoolColorVariant,
  StoolEvaluation,
  StoolPassiveEffect,
  StoolRecord,
} from '../types/game';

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
  activeEffect: StoolPassiveEffect | null;
  currentRanked: RankingEntry | null;
  decision: 'pending' | 'flushed' | 'appraised';
  savedRecord: StoolRecord | null;
  busy: boolean;
  error: string | null;
  onFlush: () => void;
  onAppraise: () => void;
  onEquipRanked: () => void;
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
  activeEffect,
  currentRanked,
  decision,
  savedRecord,
  busy,
  error,
  onFlush,
  onAppraise,
  onEquipRanked,
  onNextDay,
  onOpenUpgrade,
}: StoolRevealPanelProps) {
  const t = I18N[lang];
  const bristol = getBristolInfo(evaluation.bristolType);
  const canAffordAppraise = money >= evaluation.appraisalFee;
  const hasFlushPassive =
    activeEffect?.code === 'flush_bonus_5pct' || activeEffect?.code === 'flush_bonus_8pct';
  const hasDiscountPassive = activeEffect?.code === 'appraisal_discount_15pct';
  const passive = evaluation.passiveEffect;

  const rarityClass =
    passive.rarity === 'legendary'
      ? 'pill--amber'
      : passive.rarity === 'rare'
        ? 'pill--purple'
        : 'pill--emerald';

  return (
    <div className="stack-sm">
      {/* Specimen Header Card */}
      <div className="toy-card stack-xs">
        <div className="row-between" style={{ alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            <div className="row-center" style={{ flexWrap: 'wrap', marginBottom: 4 }}>
              <span className="pill pill--amber">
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
            <h2 style={{ margin: 0, fontSize: '1.16rem', lineHeight: 1.2 }}>
              {lang === 'zh' ? evaluation.stoolNameZh : evaluation.stoolNameEn}
            </h2>
            <p className="muted" style={{ margin: '3px 0 0', fontSize: '0.79rem' }}>
              {lang === 'zh' ? bristol.descZh : bristol.descEn}
            </p>
          </div>
        </div>

        {/* Minigame breakdown */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 5,
            marginTop: 4,
          }}
        >
          <div className="toy-card toy-card--cream-dark" style={{ padding: '5px 4px', textAlign: 'center' }}>
            <div style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--espresso-muted)' }}>
              {lang === 'zh' ? '偏轻' : 'Under'}
            </div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>
              {minigameResult.underSec.toFixed(1)}s
            </div>
          </div>
          <div className="toy-card toy-card--emerald" style={{ padding: '5px 4px', textAlign: 'center' }}>
            <div style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--emerald)' }}>
              {lang === 'zh' ? '最佳' : 'Perfect'}
            </div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--emerald)' }}>
              {minigameResult.perfectSec.toFixed(1)}s
            </div>
          </div>
          <div className="toy-card toy-card--danger" style={{ padding: '5px 4px', textAlign: 'center' }}>
            <div style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--danger)' }}>
              {lang === 'zh' ? '过猛' : 'Over'}
            </div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--danger)' }}>
              {minigameResult.overSec.toFixed(1)}s
            </div>
          </div>
          <div className="toy-card toy-card--amber" style={{ padding: '5px 4px', textAlign: 'center' }}>
            <div style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--espresso-soft)' }}>
              {lang === 'zh' ? '痔疮痛' : 'Pain'}
            </div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>
              {minigameResult.hemorrhoidCount}×
            </div>
          </div>
        </div>
      </div>

      {/* Next-day AF1 / AF2 debuff notices */}
      {evaluation.af1Triggered && (
        <div className="inline-alert inline-alert--error">
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>{t.alerts.af1Title}</strong>
            <div>{t.alerts.af1Body}</div>
          </div>
        </div>
      )}
      {evaluation.af2Triggered && (
        <div className="inline-alert inline-alert--warn">
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>{t.alerts.af2Title}</strong>
            <div>{t.alerts.af2Body}</div>
          </div>
        </div>
      )}

      {error && <div className="inline-alert inline-alert--error">{error}</div>}

      {/* Strictly Exclusive Action Phase */}
      {decision === 'pending' && (
        <div className="stack-xs">
          <div
            style={{
              textAlign: 'center',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: 'var(--espresso-soft)',
            }}
          >
            {lang === 'zh' ? '⚠️ 二选一：冲掉 或 鉴定（不可兼得）' : '⚠️ Choose ONE: Flush OR Appraise'}
          </div>

          <button
            type="button"
            className="toy-btn toy-btn--primary toy-btn--block"
            disabled={busy}
            onClick={onFlush}
            style={{ minHeight: 54, flexDirection: 'column', gap: 2 }}
          >
            <span className="row-center">
              {busy ? <span className="spinner" /> : <Droplets size={18} />}
              <span>
                {t.reveal.flushBtn} (+RM {evaluation.flushBaseEarnings.toFixed(2)})
              </span>
            </span>
            <span style={{ fontSize: '0.7rem', opacity: 0.92, fontWeight: 600 }}>
              {t.reveal.flushHint}
              {rankBonusPct > 0 ? ` • Rank +${rankBonusPct}%` : ''}
              {hasFlushPassive && activeEffect ? ` • Buff +${activeEffect.value}%` : ''}
            </span>
          </button>

          <button
            type="button"
            className="toy-btn toy-btn--amber toy-btn--block"
            disabled={busy || !canAffordAppraise}
            onClick={onAppraise}
            style={{ minHeight: 54, flexDirection: 'column', gap: 2 }}
          >
            <span className="row-center">
              {busy ? <span className="spinner" /> : <Sparkles size={18} />}
              <span>
                {t.reveal.appraiseBtn} (-RM {evaluation.appraisalFee.toFixed(2)})
              </span>
            </span>
            <span style={{ fontSize: '0.7rem', opacity: 0.9, fontWeight: 600 }}>
              {hasDiscountPassive
                ? lang === 'zh'
                  ? 'VIP 鉴定师 -15% 已生效！'
                  : 'VIP Appraiser -15% discount applied!'
                : t.reveal.appraiserName}
            </span>
          </button>

          {!canAffordAppraise && (
            <div className="inline-alert inline-alert--warn" style={{ justifyContent: 'center' }}>
              <Coins size={16} />
              <span>{t.reveal.cannotAffordAppraise}</span>
            </div>
          )}
        </div>
      )}

      {/* Flushed Result Phase */}
      {decision === 'flushed' && (
        <div className="toy-card toy-card--emerald stack-sm" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2.2rem', lineHeight: 1 }}>💰🚿</div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--emerald)' }}>
              +RM {(savedRecord?.flushEarnings ?? evaluation.flushBaseEarnings).toFixed(2)}
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--espresso-soft)' }}>
              {lang === 'zh'
                ? '哗啦啦冲干净啦，零用钱稳稳入袋！'
                : 'Swirl & sparkle! Cash safely in your kopi wallet.'}
            </p>
          </div>
          <button type="button" className="toy-btn toy-btn--primary toy-btn--block" onClick={onNextDay}>
            {t.reveal.nextDayBtn}
          </button>
        </div>
      )}

      {/* Appraised Result Phase */}
      {decision === 'appraised' && (
        <div className="stack-sm">
          {/* Appraiser Score & Critique */}
          <div className="toy-card toy-card--amber stack-xs">
            <div className="row-between">
              <span className="pill pill--amber">🧐 {t.reveal.appraiserName}</span>
              <span style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--espresso)' }}>
                {evaluation.healthScore}
                <span style={{ fontSize: '0.8rem', color: 'var(--espresso-soft)' }}>/100</span>
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.45 }}>
              “{lang === 'zh' ? evaluation.critiqueZh : evaluation.critiqueEn}”
            </p>
          </div>

          {/* Rolled Passive Effect */}
          <div className="toy-card toy-card--purple stack-xs">
            <div className="row-between">
              <strong style={{ fontSize: '0.82rem', color: 'var(--purple)' }}>
                {t.reveal.passiveLabel}
              </strong>
              <span className={`pill ${rarityClass}`}>{passive.rarity.toUpperCase()}</span>
            </div>
            <div style={{ fontWeight: 700, fontSize: '1rem' }}>
              ✨ {lang === 'zh' ? passive.labelZh : passive.labelEn}
            </div>
            <div className="muted" style={{ fontSize: '0.79rem' }}>
              {lang === 'zh' ? passive.descZh : passive.descEn}
            </div>
          </div>

          {/* Place / Replace on Ranking Comparison */}
          <div className="toy-card stack-xs">
            <strong style={{ fontSize: '0.86rem' }}>
              <Award size={15} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              {t.reveal.replaceModalTitle}
            </strong>
            <span className="muted" style={{ fontSize: '0.75rem' }}>
              {t.reveal.replaceModalBody}
            </span>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
              <div className="toy-card toy-card--cream-dark" style={{ padding: 8 }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--espresso-muted)' }}>
                  {t.reveal.currentRankedLabel}
                </div>
                {currentRanked ? (
                  <>
                    <div style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: 2 }}>
                      {currentRanked.healthScore} pts
                    </div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 600 }}>
                      {lang === 'zh'
                        ? currentRanked.passiveEffectLabelZh
                        : currentRanked.passiveEffectLabelEn}
                    </div>
                  </>
                ) : (
                  <div className="muted" style={{ fontSize: '0.76rem', marginTop: 4 }}>
                    {t.hud.noBuff}
                  </div>
                )}
              </div>

              <div className="toy-card toy-card--emerald" style={{ padding: 8 }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--emerald)' }}>
                  {t.reveal.newStoolLabel}
                </div>
                <div style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: 2, color: 'var(--emerald)' }}>
                  {evaluation.healthScore} pts
                </div>
                <div style={{ fontSize: '0.72rem', fontWeight: 600 }}>
                  {lang === 'zh' ? passive.labelZh : passive.labelEn}
                </div>
              </div>
            </div>

            {isGuest && (
              <div className="inline-alert inline-alert--warn" style={{ alignItems: 'center' }}>
                <UserCheck size={16} style={{ flexShrink: 0 }} />
                <div style={{ flex: 1, fontSize: '0.74rem' }}>
                  {lang === 'zh'
                    ? '游客模式下被动效果仅本地生效，绑定账号才能登上全马实时榜！'
                    : 'In Guest mode this buff activates locally. Sign up to post on the global online leaderboard!'}
                </div>
                <button
                  type="button"
                  className="toy-btn toy-btn--amber toy-btn--sm"
                  style={{ minHeight: 28, fontSize: '0.7rem', padding: '2px 8px' }}
                  onClick={onOpenUpgrade}
                >
                  {t.auth.upgradeBtn}
                </button>
              </div>
            )}

            <button
              type="button"
              className="toy-btn toy-btn--primary toy-btn--block"
              disabled={busy}
              onClick={onEquipRanked}
            >
              {busy ? <span className="spinner" /> : <Award size={18} />}
              <span>
                {lang === 'zh' ? '放上榜并激活被动' : 'Place on Ranking & Activate'}
              </span>
            </button>

            <button
              type="button"
              className="toy-btn toy-btn--cream toy-btn--block"
              disabled={busy}
              onClick={onNextDay}
            >
              {lang === 'zh' ? '保留当前 & 迎接新一天' : 'Keep Current & Next Day'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
