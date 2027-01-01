import { useMemo, useState } from 'react';
import {
  Archive,
  Award,
  Droplets,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  getBlindRevealDescription,
  getBristolInfo,
  I18N,
} from '../data/i18n';
import { getPassiveEffectByCode } from '../data/stoolEffects';
import { resolveStoolArchetype } from '../data/stoolStatuses';
import {
  aggregateNutrition,
  BAG_SLOT_COST_RM,
  computeStoolMetrics,
  getScoreTier,
} from '../engine/nutrition';
import { getStoolThumbnail } from '../scene/renderStoolThumbnail';
import type {
  BristolType,
  Language,
  RankingEntry,
  StoolColorVariant,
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

function StoolModelIcon({
  bristolType,
  colorVariant,
  hasSteam,
  hasFlies,
  hasSparkles,
}: {
  bristolType: BristolType;
  colorVariant: StoolColorVariant;
  hasSteam: boolean;
  hasFlies: boolean;
  hasSparkles: boolean;
}) {
  const thumb = useMemo(
    () =>
      getStoolThumbnail({
        bristolType,
        colorVariant,
        hasSteam,
        hasFlies,
        hasSparkles,
      }),
    [bristolType, colorVariant, hasSteam, hasFlies, hasSparkles],
  );

  if (thumb) {
    return (
      <div className="bag-icon-badge bag-icon-badge--3d" aria-hidden="true">
        <img src={thumb} alt="" className="bag-stool-thumb" />
      </div>
    );
  }

  return (
    <div
      className="bag-icon-badge"
      style={{ background: COLOR_HEX[colorVariant] ?? '#7A4B2A' }}
      aria-hidden="true"
    >
      <span>#{bristolType}</span>
    </div>
  );
}

interface BagModalProps {
  lang: Language;
  bagStools: StoolRecord[];
  bagCapacity: number;
  money: number;
  appraisalFee: number;
  currentRanked: RankingEntry | null;
  busyId: string | null;
  upgrading: boolean;
  onUpgradeCapacity: () => Promise<void>;
  onFlushStored: (record: StoolRecord) => Promise<void>;
  onAppraiseStored: (record: StoolRecord) => Promise<void>;
  onEquipAppraised: (record: StoolRecord) => Promise<void>;
  onDiscard: (record: StoolRecord) => Promise<void>;
  onClose: () => void;
}

export function BagModal({
  lang,
  bagStools,
  bagCapacity,
  money,
  appraisalFee,
  currentRanked,
  busyId,
  upgrading,
  onUpgradeCapacity,
  onFlushStored,
  onAppraiseStored,
  onEquipAppraised,
  onDiscard,
  onClose,
}: BagModalProps) {
  const t = I18N[lang];
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const used = bagStools.length;
  const isMaxed = bagCapacity >= 50;
  const canUpgrade = !isMaxed && money >= BAG_SLOT_COST_RM && !upgrading;

  const runAction = async (fn: () => Promise<void>, successMsg?: string) => {
    setError(null);
    setNotice(null);
    try {
      await fn();
      if (successMsg) setNotice(successMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  return (
    <div
      className="modal-backdrop modal-backdrop--sheet"
      role="dialog"
      aria-modal="true"
      aria-label={t.bag.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card stack-sm" style={{ maxHeight: '88%' }}>
        <div className="sheet-grab-bar" style={{ padding: '0 0 6px' }} aria-hidden="true">
          <span className="sheet-grab-pill" />
        </div>

        <div className="row-between">
          <div className="row-center" style={{ gap: 8, minWidth: 0 }}>
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: 11,
                background: 'var(--keladi-soft)',
                color: 'var(--keladi-dark)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Archive size={18} />
            </span>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ margin: 0, fontSize: '1.08rem', lineHeight: 1.15 }}>{t.bag.title}</h2>
              <p className="muted" style={{ margin: '1px 0 0', fontSize: '0.72rem' }}>
                {t.bag.subtitle}
              </p>
            </div>
          </div>
          <div className="row-center" style={{ gap: 6, flexShrink: 0 }}>
            <span
              className={`pill tabular ${used >= bagCapacity ? 'pill--cili' : 'pill--ink'}`}
              style={{ fontSize: '0.72rem' }}
            >
              {used} / {bagCapacity}
            </span>
            <button type="button" className="icon-btn" onClick={onClose} aria-label={t.close}>
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Capacity Upgrade Bar */}
        <div
          className="bento-card bento-card--soft row-between"
          style={{ padding: '9px 11px', gap: 8, alignItems: 'center' }}
        >
          <div style={{ minWidth: 0 }}>
            <div className="font-display tabular" style={{ fontWeight: 800, fontSize: '0.82rem' }}>
              {lang === 'zh' ? `当前容量 ${bagCapacity} 格` : `Capacity: ${bagCapacity} slots`}
            </div>
            <div className="muted tabular" style={{ fontSize: '0.7rem' }}>
              {isMaxed
                ? t.bag.maxedBadge
                : money < BAG_SLOT_COST_RM
                  ? t.bag.needMoneyHint
                  : `RM ${money.toFixed(2)}`}
            </div>
          </div>
          <button
            type="button"
            className="pop-btn pop-btn--durian pop-btn--sm pop-btn--pill tabular"
            style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
            disabled={!canUpgrade}
            onClick={() =>
              void runAction(
                onUpgradeCapacity,
                lang === 'zh'
                  ? `扩容成功！现在可存 ${bagCapacity + 1} 个。`
                  : `Expanded to ${bagCapacity + 1} slots!`,
              )
            }
          >
            {upgrading ? <span className="spinner" /> : <Plus size={14} />}
            <span>{isMaxed ? t.bag.maxedBadge : t.bag.upgradeBtn}</span>
          </button>
        </div>

        {notice && <div className="inline-alert inline-alert--success">{notice}</div>}
        {error && <div className="inline-alert inline-alert--error">{error}</div>}

        {/* Stored Stools Collection */}
        {bagStools.length === 0 ? (
          <div
            className="bento-card bento-card--soft"
            style={{ textAlign: 'center', padding: '26px 14px' }}
          >
            <div style={{ fontSize: '2.1rem', lineHeight: 1, marginBottom: 8 }}>🫙</div>
            <div className="muted" style={{ fontSize: '0.82rem', lineHeight: 1.4 }}>
              {t.bag.emptyState}
            </div>
          </div>
        ) : (
          <div className="stack-xs" style={{ paddingBottom: 4 }}>
            {bagStools.map((record) => {
              const isBusy = busyId === record.id;
              const isAppraised = record.actionTaken === 'appraised';
              const isEquipped = currentRanked?.stoolRecordId === record.id;
              const hasFlies =
                record.bristolType === 1 ||
                record.bristolType >= 6 ||
                record.af1Triggered ||
                record.healthScore < 35;
              const hasSteam = record.colorVariant === 'red' || record.bristolType >= 6;
              const hasSparkles = record.bristolType === 4 && record.healthScore >= 85;
              const blindSeed =
                record.dayNumber * 31 +
                record.healthScore * 11 +
                record.bristolType * 7 +
                (record.id.charCodeAt(record.id.length - 1) || 0);
              const blindDesc = getBlindRevealDescription(
                record.bristolType,
                record.colorVariant,
                hasSteam,
                hasFlies,
                blindSeed,
              );
              const bristol = getBristolInfo(record.bristolType);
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
              const critiqueText = lang === 'zh' ? record.critiqueZh : record.critiqueEn;

              return (
                <div key={record.id} className="bag-card stack-xs">
                  <div className="row-between" style={{ alignItems: 'flex-start', gap: 10 }}>
                    <StoolModelIcon
                      bristolType={record.bristolType}
                      colorVariant={record.colorVariant}
                      hasSteam={hasSteam}
                      hasFlies={hasFlies}
                      hasSparkles={hasSparkles}
                    />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="row-center" style={{ flexWrap: 'wrap', gap: 5 }}>
                        <span className="pill pill--ink tabular" style={{ fontSize: '0.62rem' }}>
                          {lang === 'zh' ? `第 ${record.dayNumber} 天` : `DAY ${record.dayNumber}`}
                        </span>
                        <span
                          className={`pill ${isAppraised ? 'pill--keladi-solid' : 'pill--durian-solid'}`}
                          style={{ fontSize: '0.62rem' }}
                        >
                          {isAppraised ? t.bag.appraisedBadge : t.bag.unappraisedBadge}
                        </span>
                        {isAppraised && (
                          <>
                            <span
                              className="pill"
                              style={{
                                fontSize: '0.62rem',
                                background: archetype.badgeColor,
                                color: '#fff',
                                border: 'none',
                              }}
                            >
                              {archetype.emoji}{' '}
                              {lang === 'zh' ? archetype.badgeZh : archetype.badgeEn}
                            </span>
                            <span className="pill tabular" style={{ fontSize: '0.62rem' }}>
                              #{record.bristolType} • {record.healthScore}{lang === 'zh' ? '分' : ' PTS'}
                            </span>
                            <span
                              className="pill"
                              style={{
                                fontSize: '0.58rem',
                                background: getScoreTier(record.healthScore).color,
                                color: '#fff',
                                border: 'none',
                              }}
                            >
                              {lang === 'zh'
                                ? getScoreTier(record.healthScore).labelZh
                                : getScoreTier(record.healthScore).labelEn}
                            </span>
                          </>
                        )}
                      </div>

                      {isAppraised ? (
                        <>
                          <div
                            className="font-display"
                            style={{ fontWeight: 800, fontSize: '0.92rem', marginTop: 4 }}
                          >
                            {lang === 'zh' ? archetype.nameZh : archetype.nameEn}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--ink-soft)', marginTop: 2 }}>
                            {lang === 'zh' ? bristol.tierZh : bristol.tierEn} • ✨{' '}
                            {lang === 'zh' ? effect.labelZh : effect.labelEn}
                          </div>
                          <div
                            className="row-center tabular"
                            style={{ flexWrap: 'wrap', gap: 4, marginTop: 4, fontSize: '0.64rem', fontWeight: 700, color: 'var(--ink-soft)' }}
                          >
                            <span className="pill" style={{ padding: '1px 6px' }}>🥬{metrics.fiberIndex}%</span>
                            <span className="pill" style={{ padding: '1px 6px' }}>🥩{metrics.proteinDensity}%</span>
                            <span className="pill" style={{ padding: '1px 6px' }}>💧{metrics.hydrationLevel}%</span>
                            <span className="pill" style={{ padding: '1px 6px' }}>🪨{metrics.hardness}</span>
                          </div>
                          {critiqueText && (
                            <p
                              style={{
                                margin: '5px 0 0',
                                fontSize: '0.72rem',
                                lineHeight: 1.38,
                                fontStyle: 'italic',
                                color: 'var(--ink-soft)',
                              }}
                            >
                              “{critiqueText}”
                            </p>
                          )}
                        </>
                      ) : (
                        <p
                          style={{
                            margin: '5px 0 0',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            lineHeight: 1.35,
                            color: 'var(--ink)',
                          }}
                        >
                          “{lang === 'zh' ? blindDesc.zh : blindDesc.en}”
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Card Actions */}
                  {isAppraised ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 6 }}>
                      <button
                        type="button"
                        className={`pop-btn pop-btn--sm ${isEquipped ? 'pop-btn--surface' : 'pop-btn--keladi'}`}
                        disabled={isBusy || isEquipped}
                        onClick={() =>
                          void runAction(
                            () => onEquipAppraised(record),
                            lang === 'zh' ? '已挂上榜并激活被动！' : 'Equipped & buff active!',
                          )
                        }
                      >
                        <Award size={14} />
                        <span>{isEquipped ? t.bag.onThroneBadge : t.bag.equipBtn}</span>
                      </button>
                      <button
                        type="button"
                        className="pop-btn pop-btn--sm pop-btn--surface"
                        disabled={isBusy}
                        onClick={() => void runAction(() => onDiscard(record))}
                        aria-label={t.bag.discardBtn}
                        title={t.bag.discardBtn}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      <button
                        type="button"
                        className="pop-btn pop-btn--sm pop-btn--pandan"
                        disabled={isBusy}
                        onClick={() => void runAction(() => onFlushStored(record))}
                      >
                        {isBusy ? <span className="spinner" /> : <Droplets size={14} />}
                        <span>{t.reveal.flushMysteryAmount}</span>
                      </button>
                      <button
                        type="button"
                        className="pop-btn pop-btn--sm pop-btn--keladi tabular"
                        disabled={isBusy || money < appraisalFee}
                        onClick={() => void runAction(() => onAppraiseStored(record))}
                      >
                        {isBusy ? <span className="spinner" /> : <Sparkles size={14} />}
                        <span>-RM {appraisalFee.toFixed(0)}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
