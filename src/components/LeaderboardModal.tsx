import { useCallback, useEffect, useState } from 'react';
import { Sparkles, Trophy, UserCheck, X } from 'lucide-react';
import { I18N } from '../data/i18n';
import { getLeaderboardWithRank, subscribeToRankings } from '../services/gameApi';
import type { Language, RankingEntry, StoolPassiveEffect } from '../types/game';

interface LeaderboardModalProps {
  lang: Language;
  currentUserId: string;
  isGuest: boolean;
  activeEffect: StoolPassiveEffect | null;
  onRankBonusLoaded: (pct: number) => void;
  onOpenUpgrade: () => void;
  onClose: () => void;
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

  const rankMedal = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `#${rank}`;
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t.leaderboard.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card stack-sm">
        <div className="row-between">
          <div className="row-center">
            <Trophy size={20} style={{ color: 'var(--amber)' }} />
            <h2 style={{ margin: 0, fontSize: '1.08rem' }}>{t.leaderboard.title}</h2>
          </div>
          <div className="row-center">
            <span className="pill pill--emerald" style={{ fontSize: '0.68rem' }}>
              <span className="live-dot" />
              {t.leaderboard.liveBadge}
            </span>
            <button type="button" className="icon-btn" onClick={onClose} aria-label={t.close}>
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Caller Summary */}
        <div className="toy-card toy-card--amber stack-xs" style={{ padding: '10px 12px' }}>
          <div className="row-between">
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--espresso-soft)' }}>
                {lang === 'zh' ? '你的目前排名' : 'Your Throne Rank'}
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                {callerRank ? `#${callerRank} / ${totalRanked}` : lang === 'zh' ? '未上榜' : 'Unranked'}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--espresso-soft)' }}>
                {t.leaderboard.rankBonusLabel}
              </div>
              <span className="pill pill--emerald">
                {rankBonusPct > 0 ? `+${rankBonusPct}% RM` : '0%'}
              </span>
            </div>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--espresso-soft)' }}>
            {lang === 'zh'
              ? '前 10% +15% • 前 25% +10% • 前 50% +5%（冲水收益）'
              : 'Top 10% +15% • Top 25% +10% • Top 50% +5% Flush RM'}
          </div>
          {activeEffect && (
            <div
              className="row-center"
              style={{
                marginTop: 2,
                paddingTop: 6,
                borderTop: '1.5px dashed rgba(58,36,22,0.18)',
                fontSize: '0.78rem',
                fontWeight: 700,
              }}
            >
              <Sparkles size={14} style={{ color: 'var(--purple)' }} />
              <span>
                {t.hud.activeBuff}: {lang === 'zh' ? activeEffect.labelZh : activeEffect.labelEn}
              </span>
            </div>
          )}
        </div>

        {isGuest && (
          <div className="inline-alert inline-alert--warn" style={{ alignItems: 'center' }}>
            <UserCheck size={16} style={{ flexShrink: 0 }} />
            <span style={{ flex: 1, fontSize: '0.76rem' }}>
              {lang === 'zh' ? '注册正式账号即可参赛上榜！' : 'Sign up to compete on the global throne!'}
            </span>
            <button
              type="button"
              className="toy-btn toy-btn--primary toy-btn--sm"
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
            <span>{t.loading}</span>
          </div>
        ) : entries.length === 0 ? (
          <div className="toy-card toy-card--cream-dark" style={{ textAlign: 'center', padding: 20 }}>
            <div style={{ fontSize: '1.8rem' }}>👑</div>
            <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.86rem' }}>
              {t.leaderboard.emptyState}
            </p>
          </div>
        ) : (
          <div className="lb-table">
            {entries.map((entry, idx) => {
              const rank = entry.rank ?? idx + 1;
              const isSelf = entry.userId === currentUserId;
              return (
                <div
                  key={entry.userId}
                  className={`lb-row ${isSelf ? 'lb-row--self' : ''}`}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', textAlign: 'center' }}>
                    {rankMedal(rank)}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="row-center" style={{ gap: 5 }}>
                      <strong
                        style={{
                          fontSize: '0.88rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {entry.username}
                      </strong>
                      {isSelf && (
                        <span className="pill pill--amber" style={{ fontSize: '0.6rem', padding: '1px 6px' }}>
                          {t.leaderboard.youBadge}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: '0.72rem',
                        color: 'var(--espresso-soft)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      #{entry.bristolType} {entry.stoolName}
                    </div>
                    <span
                      className="pill pill--purple"
                      style={{ fontSize: '0.62rem', padding: '1px 6px', marginTop: 3 }}
                    >
                      {lang === 'zh' ? entry.passiveEffectLabelZh : entry.passiveEffectLabelEn}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right', fontWeight: 700, fontSize: '1.02rem' }}>
                    {entry.healthScore}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
