import { useState } from 'react';
import { CalendarCheck, Check, Gift, Sparkles, Trophy, X } from 'lucide-react';
import { playCoins, playUiTap } from '../audio/soundEngine';
import {
  canClaimCheckin,
  CHECKIN_REWARDS_RM,
  DAILY_QUESTS,
  getMalaysiaDateStr,
  getNextCheckinDay,
  getNormalizedDailyQuestProgress,
  MILESTONES,
} from '../data/rewards';
import { I18N } from '../data/i18n';
import type { Language, PlayerProfile } from '../types/game';

interface RewardsModalProps {
  lang: Language;
  profile: PlayerProfile;
  onClaimCheckin: () => Promise<void>;
  onClaimQuest: (questId: string) => Promise<void>;
  onClaimMilestone: (milestoneId: string) => Promise<void>;
  onClose: () => void;
}

export function RewardsModal({
  lang,
  profile,
  onClaimCheckin,
  onClaimQuest,
  onClaimMilestone,
  onClose,
}: RewardsModalProps) {
  const t = I18N[lang];
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const todayStr = getMalaysiaDateStr();
  const canCheckin = canClaimCheckin(profile, todayStr);
  const nextDaySlot = getNextCheckinDay(profile, todayStr);
  const questProgress = getNormalizedDailyQuestProgress(profile, todayStr);
  const claimedMilestones = Array.isArray(profile.claimedMilestones)
    ? profile.claimedMilestones
    : [];

  const handleAction = async (key: string, fn: () => Promise<void>) => {
    if (busyKey) return;
    playUiTap();
    setBusyKey(key);
    setError(null);
    try {
      await fn();
      playCoins();
    } catch (err) {
      setError(err instanceof Error ? err.message : lang === 'zh' ? '领取失败，请重试。' : 'Failed to claim.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div
      className="modal-backdrop modal-backdrop--sheet"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'zh' ? '签到与奖励' : 'Rewards & Check-In'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-card--sheet modal-card--leaderboard">
        <div className="lb-sheet-header">
          <div className="modal-sheet-handle" aria-hidden="true">
            <span className="sheet-grab-pill" />
          </div>
          <div className="row-between">
            <div className="row-center">
              <Gift size={19} style={{ color: 'var(--coral)' }} />
              <h2 style={{ margin: 0, fontSize: '1.06rem' }}>
                {lang === 'zh' ? '签到与奖励中心' : 'Rewards & Check-In'}
              </h2>
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label={t.close}>
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="lb-sheet-body stack-sm">
          {error && (
            <div className="inline-alert inline-alert--error" style={{ fontSize: '0.78rem' }}>
              {error}
            </div>
          )}

          {/* 7-Day Daily Check-In */}
          <section className="bento-card bento-card--durian stack-xs" style={{ padding: 12 }}>
            <div className="row-between">
              <div className="row-center">
                <CalendarCheck size={16} style={{ color: 'var(--durian-ink)' }} />
                <strong className="font-display" style={{ fontSize: '0.92rem' }}>
                  {lang === 'zh' ? '每日签到（连续 7 天）' : '7-Day Daily Check-In'}
                </strong>
              </div>
              <span className="pill pill--ink tabular" style={{ fontSize: '0.66rem' }}>
                {lang === 'zh'
                  ? `连续 ${profile.checkinStreak} 天`
                  : `${profile.checkinStreak}d Streak`}
              </span>
            </div>

            <div className="checkin-grid">
              {CHECKIN_REWARDS_RM.map((rm, idx) => {
                const dayNum = idx + 1;
                const isClaimed =
                  (!canCheckin && dayNum <= nextDaySlot) ||
                  (canCheckin && dayNum < nextDaySlot);
                const isToday = canCheckin && dayNum === nextDaySlot;
                return (
                  <div
                    key={dayNum}
                    className={`checkin-slot ${isClaimed ? 'checkin-slot--done' : ''} ${
                      isToday ? 'checkin-slot--today' : ''
                    } ${dayNum === 7 ? 'checkin-slot--jackpot' : ''}`}
                  >
                    <span className="checkin-slot__day">
                      {lang === 'zh' ? `第${dayNum}天` : `D${dayNum}`}
                    </span>
                    <strong className="checkin-slot__rm tabular">
                      {isClaimed ? <Check size={13} /> : `RM${rm}`}
                    </strong>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              className="pop-btn pop-btn--coral pop-btn--sm pop-btn--block"
              disabled={!canCheckin || busyKey !== null}
              onClick={() => void handleAction('checkin', onClaimCheckin)}
            >
              {busyKey === 'checkin' ? (
                <span className="spinner" />
              ) : canCheckin ? (
                lang === 'zh'
                  ? `立即签到领 +RM ${CHECKIN_REWARDS_RM[nextDaySlot - 1]}`
                  : `Check In • +RM ${CHECKIN_REWARDS_RM[nextDaySlot - 1]}`
              ) : lang === 'zh' ? (
                '今日已签到 ✓ 明天再来'
              ) : (
                'Checked In Today ✓'
              )}
            </button>
          </section>

          {/* Daily Quests */}
          <section className="bento-card stack-xs" style={{ padding: 12 }}>
            <div className="row-between">
              <div className="row-center">
                <Sparkles size={15} style={{ color: 'var(--pandan-dark)' }} />
                <strong className="font-display" style={{ fontSize: '0.9rem' }}>
                  {lang === 'zh' ? '每日小任务' : 'Daily Quests'}
                </strong>
              </div>
              <span className="muted" style={{ fontSize: '0.68rem', fontWeight: 700 }}>
                {lang === 'zh' ? '每日 00:00 重置 (MYT)' : 'Resets 00:00 MYT'}
              </span>
            </div>

            <div className="stack-xs">
              {DAILY_QUESTS.map((q) => {
                const cur = Math.min(q.target, q.getProgress(questProgress));
                const claimed = questProgress.claimedIds.includes(q.id);
                const ready = !claimed && cur >= q.target;
                const pct = Math.round((cur / q.target) * 100);
                return (
                  <div key={q.id} className="reward-row">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="row-between" style={{ gap: 6 }}>
                        <strong style={{ fontSize: '0.8rem' }}>
                          {q.emoji} {lang === 'zh' ? q.titleZh : q.titleEn}
                        </strong>
                        <span className="muted tabular" style={{ fontSize: '0.7rem', fontWeight: 700 }}>
                          {cur}/{q.target}
                        </span>
                      </div>
                      <div className="reward-bar">
                        <div
                          className="reward-bar__fill"
                          style={{
                            width: `${pct}%`,
                            background: claimed ? 'var(--pandan)' : ready ? 'var(--coral)' : 'var(--keladi)',
                          }}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`pop-btn pop-btn--sm pop-btn--pill ${
                        claimed ? '' : ready ? 'pop-btn--pandan' : ''
                      }`}
                      style={{ flexShrink: 0, minWidth: 74, fontSize: '0.7rem' }}
                      disabled={!ready || busyKey !== null}
                      onClick={() => void handleAction(`q:${q.id}`, () => onClaimQuest(q.id))}
                    >
                      {busyKey === `q:${q.id}` ? (
                        <span className="spinner" />
                      ) : claimed ? (
                        lang === 'zh' ? '已领取' : 'Done'
                      ) : (
                        `+RM ${q.rewardRm}`
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Lifetime Milestones */}
          <section className="bento-card stack-xs" style={{ padding: 12 }}>
            <div className="row-between">
              <div className="row-center">
                <Trophy size={15} style={{ color: 'var(--durian-dark)' }} />
                <strong className="font-display" style={{ fontSize: '0.9rem' }}>
                  {lang === 'zh' ? '生涯成就里程碑' : 'Career Milestones'}
                </strong>
              </div>
              <span className="pill pill--durian tabular" style={{ fontSize: '0.64rem' }}>
                {claimedMilestones.length}/{MILESTONES.length}
              </span>
            </div>

            <div className="stack-xs">
              {MILESTONES.map((m) => {
                const rawCur = m.getProgress(profile);
                const cur = Math.min(m.target, rawCur);
                const claimed = claimedMilestones.includes(m.id);
                const ready = !claimed && rawCur >= m.target;
                const pct = Math.min(100, Math.round((cur / m.target) * 100));
                return (
                  <div key={m.id} className="reward-row">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="row-between" style={{ gap: 6 }}>
                        <strong style={{ fontSize: '0.8rem' }}>
                          {m.emoji} {lang === 'zh' ? m.titleZh : m.titleEn}
                        </strong>
                        <span className="muted tabular" style={{ fontSize: '0.7rem', fontWeight: 700 }}>
                          {cur}/{m.target}
                        </span>
                      </div>
                      <div className="reward-bar">
                        <div
                          className="reward-bar__fill"
                          style={{
                            width: `${pct}%`,
                            background: claimed ? 'var(--pandan)' : ready ? 'var(--durian)' : 'var(--sky)',
                          }}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`pop-btn pop-btn--sm pop-btn--pill ${
                        claimed ? '' : ready ? 'pop-btn--durian' : ''
                      }`}
                      style={{ flexShrink: 0, minWidth: 74, fontSize: '0.7rem' }}
                      disabled={!ready || busyKey !== null}
                      onClick={() => void handleAction(`m:${m.id}`, () => onClaimMilestone(m.id))}
                    >
                      {busyKey === `m:${m.id}` ? (
                        <span className="spinner" />
                      ) : claimed ? (
                        lang === 'zh' ? '已领取' : 'Done'
                      ) : (
                        `+RM ${m.rewardRm}`
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
