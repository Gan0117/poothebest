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

  return (
    <div
      className="modal-backdrop modal-backdrop--sheet"
      role="dialog"
      aria-modal="true"
      aria-label={t.leaderboard.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-card--sheet stack-sm">
        <div className="modal-sheet-handle" aria-hidden="true">
          <span className="sheet-grab-pill" />
        </div>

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

        {/* Caller Summary + Bonus Tier Pills */}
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
                    <div
                      key={entry.userId}
                      className={`podium-slot podium-slot--${slot} ${isSelf ? 'podium-slot--self' : ''}`}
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
                    </div>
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
                    <div key={entry.userId} className={`lb-row ${isSelf ? 'lb-row--self' : ''}`}>
                      <div
                        className="font-display tabular"
                        style={{ fontWeight: 800, fontSize: '0.84rem', textAlign: 'center', color: 'var(--ink-soft)' }}
                      >
                        {medal(rank)}
                      </div>
                      <div style={{ minWidth: 0 }}>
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
                      <div
                        className="font-display tabular"
                        style={{ textAlign: 'right', fontWeight: 800, fontSize: '1.02rem' }}
                      >
                        {entry.healthScore}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
