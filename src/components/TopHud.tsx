import { useEffect, useState } from 'react';
import {
  Archive,
  Gift,
  Globe,
  LogOut,
  Menu,
  Moon,
  Music,
  Shirt,
  Sparkles,
  Sun,
  Trophy,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { I18N } from '../data/i18n';
import { getClaimableRewardCount } from '../data/rewards';
import { getPoorStreakPenaltyPct } from '../engine/nutrition';
import type { Language, PlayerProfile, StoolPassiveEffect } from '../types/game';

interface TopHudProps {
  profile: PlayerProfile;
  lang: Language;
  isNight: boolean;
  canToggleDayNight: boolean;
  bagCount: number;
  bagCapacity: number;
  activeEffect: StoolPassiveEffect | null;
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  onToggleBgm: () => void;
  onToggleSfx: () => void;
  onToggleLang: () => void;
  onToggleNight: () => void;
  onOpenAvatar: () => void;
  onOpenBag: () => void;
  onOpenLeaderboard: () => void;
  onOpenRewards: () => void;
  onSignOut: () => void;
  onOpenUpgrade: () => void;
}

export function TopHud({
  profile,
  lang,
  isNight,
  canToggleDayNight,
  bagCount,
  bagCapacity,
  activeEffect,
  bgmEnabled,
  sfxEnabled,
  onToggleBgm,
  onToggleSfx,
  onToggleLang,
  onToggleNight,
  onOpenAvatar,
  onOpenBag,
  onOpenLeaderboard,
  onOpenRewards,
  onSignOut,
  onOpenUpgrade,
}: TopHudProps) {
  const t = I18N[lang];
  const [menuOpen, setMenuOpen] = useState(false);
  const [showBuffPopover, setShowBuffPopover] = useState(false);

  const streakPenaltyPct = getPoorStreakPenaltyPct(profile.poorStoolStreak);
  const claimableRewards = getClaimableRewardCount(profile);
  const hasDebuffs =
    profile.debuffAf1MaxFullness ||
    profile.debuffAf2Constipation ||
    profile.poorStoolStreak > 0;

  useEffect(() => {
    if (!menuOpen && !showBuffPopover) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setShowBuffPopover(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, showBuffPopover]);

  const runMenuAction = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  return (
    <header className={`top-hud-shell ${isNight ? 'top-hud-shell--night' : ''}`}>
      {/* Single Clean Top Panel Bar: Money (left) | Day (center) | Settings Menu (right) */}
      <div className={`top-bar ${isNight ? 'top-bar--night' : ''}`}>
        <div className="top-bar__money tabular" aria-label={t.hud.money}>
          RM {profile.money.toFixed(2)}
        </div>

        <div className="top-bar__day tabular">
          {lang === 'zh' ? `第 ${profile.currentDay} 天` : `Day ${profile.currentDay}`}
        </div>

        <div className="top-bar__right" style={{ gap: 6 }}>
          <button
            type="button"
            className="top-bar__menu-btn"
            onClick={() => {
              setMenuOpen(false);
              setShowBuffPopover(false);
              onOpenRewards();
            }}
            aria-label={lang === 'zh' ? '签到与奖励' : 'Rewards & Check-In'}
            title={lang === 'zh' ? '签到与奖励' : 'Rewards & Check-In'}
          >
            <Gift size={17} style={{ color: claimableRewards > 0 ? 'var(--coral)' : undefined }} />
            {claimableRewards > 0 && (
              <span className="top-bar__badge tabular" aria-hidden="true">
                {claimableRewards}
              </span>
            )}
          </button>
          <button
            type="button"
            className={`top-bar__menu-btn ${menuOpen ? 'top-bar__menu-btn--open' : ''}`}
            onClick={() => {
              setShowBuffPopover(false);
              setMenuOpen((prev) => !prev);
            }}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={t.hud.menu}
            title={t.hud.menu}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
            {!menuOpen && bagCount > 0 && <span className="top-bar__dot" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Slim Status Strip directly beneath top bar */}
      <div className="hud-status-strip">
        <button
          type="button"
          className={`hud-status-pill ${isNight ? 'hud-status-pill--night' : ''} ${
            activeEffect ? 'hud-status-pill--buff' : ''
          }`}
          onClick={() => {
            setMenuOpen(false);
            setShowBuffPopover((prev) => !prev);
          }}
          aria-expanded={showBuffPopover}
        >
          <Sparkles size={11} style={{ flexShrink: 0 }} />
          <span className="hud-status-pill__label">
            {activeEffect
              ? lang === 'zh'
                ? activeEffect.labelZh
                : activeEffect.labelEn
              : t.hud.noBuff}
          </span>
        </button>

        {profile.healthyStoolStreak > 0 && (
          <span
            className="hud-streak-chip tabular"
            title={
              lang === 'zh'
                ? `健康连胜 ×${profile.healthyStoolStreak}：评分额外加成中！`
                : `Healthy Streak ×${profile.healthyStoolStreak}: bonus PTS active!`
            }
          >
            🔥×{profile.healthyStoolStreak}
          </span>
        )}

        {hasDebuffs && (
          <>
            {profile.debuffAf1MaxFullness && (
              <button
                type="button"
                className="hud-debuff-chip hud-debuff-chip--af1"
                title={t.hud.debuffAf1}
                onClick={() => {
                  setMenuOpen(false);
                  setShowBuffPopover(true);
                }}
              >
                {lang === 'zh' ? '肠胃弱' : 'Tummy'}
              </button>
            )}
            {profile.debuffAf2Constipation && (
              <button
                type="button"
                className="hud-debuff-chip hud-debuff-chip--af2"
                title={t.hud.debuffAf2}
                onClick={() => {
                  setMenuOpen(false);
                  setShowBuffPopover(true);
                }}
              >
                {lang === 'zh' ? '便秘' : 'Constipated'}
              </button>
            )}
            {profile.poorStoolStreak > 0 && (
              <button
                type="button"
                className="hud-debuff-chip hud-debuff-chip--af1 tabular"
                title={
                  lang === 'zh'
                    ? `${t.hud.poorStreakLabel} ×${profile.poorStoolStreak}：继续拉不好冲水少赚 ${streakPenaltyPct}%`
                    : `${t.hud.poorStreakLabel} ×${profile.poorStoolStreak}: -${streakPenaltyPct}% flush cash if poor again`
                }
                onClick={() => {
                  setMenuOpen(false);
                  setShowBuffPopover(true);
                }}
              >
                📉×{profile.poorStoolStreak} -{streakPenaltyPct}%
              </button>
            )}
          </>
        )}
      </div>

      {/* Expandable Settings / Utility Dropdown */}
      {menuOpen && (
        <>
          <div
            className="settings-backdrop"
            aria-hidden="true"
            onClick={() => setMenuOpen(false)}
          />
          <nav className="settings-menu" role="menu" aria-label={t.hud.menu}>
            <button
              type="button"
              role="menuitem"
              className="settings-menu__item"
              onClick={() => runMenuAction(onToggleLang)}
            >
              <Globe size={16} />
              <span>{lang === 'en' ? '中文 / Chinese' : 'English / EN'}</span>
            </button>

            {canToggleDayNight && (
              <button
                type="button"
                role="menuitem"
                className="settings-menu__item"
                onClick={() => runMenuAction(onToggleNight)}
              >
                {isNight ? <Sun size={16} /> : <Moon size={16} />}
                <span>{isNight ? t.dayMode : t.nightMode}</span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              className="settings-menu__item"
              onClick={() => runMenuAction(onOpenAvatar)}
            >
              <Shirt size={16} />
              <span>{t.hud.avatar}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              className="settings-menu__item"
              onClick={() => runMenuAction(onOpenBag)}
            >
              <Archive size={16} />
              <span style={{ flex: 1, textAlign: 'left' }}>{t.bag.title}</span>
              <span className="pill pill--ink tabular" style={{ fontSize: '0.66rem', padding: '1px 7px' }}>
                {bagCount}/{bagCapacity}
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              className="settings-menu__item"
              onClick={() => runMenuAction(onOpenLeaderboard)}
            >
              <Trophy size={16} />
              <span>{t.hud.ranking}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              className="settings-menu__item"
              onClick={() => runMenuAction(onOpenRewards)}
            >
              <Gift size={16} />
              <span style={{ flex: 1, textAlign: 'left' }}>
                {lang === 'zh' ? '签到与奖励' : 'Rewards'}
              </span>
              {claimableRewards > 0 && (
                <span className="pill pill--coral-solid tabular" style={{ fontSize: '0.64rem', padding: '1px 7px' }}>
                  {claimableRewards}
                </span>
              )}
            </button>

            <div className="settings-menu__divider" aria-hidden="true" />

            <button
              type="button"
              role="menuitem"
              className="settings-menu__item"
              onClick={onToggleBgm}
            >
              <Music size={16} style={{ opacity: bgmEnabled ? 1 : 0.4 }} />
              <span>{bgmEnabled ? t.hud.musicOn : t.hud.musicOff}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              className="settings-menu__item"
              onClick={onToggleSfx}
            >
              {sfxEnabled ? <Volume2 size={16} /> : <VolumeX size={16} style={{ opacity: 0.45 }} />}
              <span>{sfxEnabled ? t.hud.sfxOn : t.hud.sfxOff}</span>
            </button>

            <div className="settings-menu__divider" aria-hidden="true" />

            {profile.isGuest ? (
              <button
                type="button"
                role="menuitem"
                className="settings-menu__item settings-menu__item--accent"
                onClick={() => runMenuAction(onOpenUpgrade)}
              >
                <UserCheck size={16} />
                <span>{t.auth.upgradeBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                role="menuitem"
                className="settings-menu__item settings-menu__item--danger"
                onClick={() => runMenuAction(onSignOut)}
              >
                <LogOut size={16} />
                <span>{t.auth.signOut}</span>
              </button>
            )}
          </nav>
        </>
      )}

      {/* Active Buff & Debuff Detail Popover */}
      {showBuffPopover && (
        <>
          <div
            className="settings-backdrop"
            aria-hidden="true"
            onClick={() => setShowBuffPopover(false)}
          />
          <div className="buff-popover" role="dialog" aria-label={t.hud.activeBuff}>
            <div className="row-between" style={{ marginBottom: 5 }}>
              <strong className="font-display" style={{ fontSize: '0.84rem' }}>
                {t.hud.activeBuff}
              </strong>
              <button
                type="button"
                className="icon-btn"
                style={{ minWidth: 26, height: 26 }}
                onClick={() => setShowBuffPopover(false)}
                aria-label={t.close}
              >
                <X size={13} />
              </button>
            </div>
            {activeEffect ? (
              <div className="stack-xs">
                <div className="row-center" style={{ flexWrap: 'wrap' }}>
                  <span className="pill pill--keladi-solid">{activeEffect.rarity.toUpperCase()}</span>
                  <strong style={{ fontSize: '0.84rem' }}>
                    {lang === 'zh' ? activeEffect.labelZh : activeEffect.labelEn}
                  </strong>
                </div>
                <span className="muted" style={{ fontSize: '0.76rem', lineHeight: 1.35 }}>
                  {lang === 'zh' ? activeEffect.descZh : activeEffect.descEn}
                </span>
              </div>
            ) : (
              <span className="muted" style={{ fontSize: '0.76rem', lineHeight: 1.35 }}>
                {lang === 'zh'
                  ? '找大便鉴定师评分并放上排行榜，即可激活被动效果！'
                  : 'Appraise a stool and equip it on your ranked throne to activate its passive buff!'}
              </span>
            )}
            {hasDebuffs && (
              <div
                className="stack-xs"
                style={{ marginTop: 8, paddingTop: 7, borderTop: '1.5px dashed var(--hairline-strong)' }}
              >
                {profile.debuffAf1MaxFullness && (
                  <span style={{ color: 'var(--cili-dark)', fontSize: '0.74rem', fontWeight: 700 }}>
                    ⚠️ {t.hud.debuffAf1}
                  </span>
                )}
                {profile.debuffAf2Constipation && (
                  <span style={{ color: 'var(--durian-ink)', fontSize: '0.74rem', fontWeight: 700 }}>
                    ⚠️ {t.hud.debuffAf2}
                  </span>
                )}
                {profile.poorStoolStreak > 0 && (
                  <span style={{ color: 'var(--cili-dark)', fontSize: '0.74rem', fontWeight: 700 }}>
                    📉{' '}
                    {lang === 'zh'
                      ? `连拉不好 ×${profile.poorStoolStreak}：若继续拉不好，冲水收益 -${streakPenaltyPct}%（拉出健康便便即可重置！）`
                      : `Poor streak ×${profile.poorStoolStreak}: flush earnings -${streakPenaltyPct}% if poor again (healthy log resets it!)`}
                  </span>
                )}
              </div>
            )}
            {profile.isGuest && (
              <button
                type="button"
                className="pop-btn pop-btn--pandan pop-btn--sm pop-btn--block"
                style={{ marginTop: 9 }}
                onClick={() => {
                  setShowBuffPopover(false);
                  onOpenUpgrade();
                }}
              >
                {t.auth.upgradeBtn}
              </button>
            )}
          </div>
        </>
      )}
    </header>
  );
}
