import { useState } from 'react';
import {
  Archive,
  LogOut,
  Moon,
  Shirt,
  Sparkles,
  Sun,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { I18N } from '../data/i18n';
import { getPoorStreakPenaltyPct } from '../engine/nutrition';
import type { Language, PlayerProfile, StoolPassiveEffect } from '../types/game';

interface TopHudProps {
  profile: PlayerProfile;
  lang: Language;
  isNight: boolean;
  canToggleDayNight: boolean;
  fullness: number;
  maxFullness: number;
  bagCount: number;
  bagCapacity: number;
  activeEffect: StoolPassiveEffect | null;
  onToggleLang: () => void;
  onToggleNight: () => void;
  onOpenAvatar: () => void;
  onOpenBag: () => void;
  onOpenLeaderboard: () => void;
  onSignOut: () => void;
  onOpenUpgrade: () => void;
}

export function TopHud({
  profile,
  lang,
  isNight,
  canToggleDayNight,
  fullness,
  maxFullness,
  bagCount,
  bagCapacity,
  activeEffect,
  onToggleLang,
  onToggleNight,
  onOpenAvatar,
  onOpenBag,
  onOpenLeaderboard,
  onSignOut,
  onOpenUpgrade,
}: TopHudProps) {
  const t = I18N[lang];
  const [showBuffPopover, setShowBuffPopover] = useState(false);

  const pct = maxFullness > 0 ? Math.min(100, Math.round((fullness / maxFullness) * 100)) : 0;
  const streakPenaltyPct = getPoorStreakPenaltyPct(profile.poorStoolStreak);
  const dockNight = isNight ? 'dock-btn--night' : '';

  return (
    <header className="top-hud">
      {/* Top-Left Sleek Dark-Ink Status Capsule */}
      <div className={`hud-status-capsule ${isNight ? 'hud-status-capsule--night' : ''}`}>
        <span className="hud-day-chip">
          {lang === 'zh' ? `第 ${profile.currentDay} 天` : `DAY ${profile.currentDay}`}
        </span>
        <span className="hud-money-val">RM {profile.money.toFixed(2)}</span>
      </div>

      {/* Right-Edge Vertical Floating Icon Dock */}
      <nav className="hud-dock" aria-label="Quick controls">
        <button
          type="button"
          className={`dock-btn ${dockNight}`}
          onClick={onToggleLang}
          aria-label={lang === 'en' ? 'Switch to Chinese' : 'Switch to English'}
          title={lang === 'en' ? 'Switch to Chinese' : 'Switch to English'}
        >
          {t.langToggle}
        </button>

        {canToggleDayNight && (
          <button
            type="button"
            className={`dock-btn dock-btn--gold ${dockNight}`}
            onClick={onToggleNight}
            aria-label={isNight ? t.dayMode : t.nightMode}
            title={isNight ? t.dayMode : t.nightMode}
          >
            {isNight ? <Moon size={15} /> : <Sun size={15} />}
          </button>
        )}

        <button
          type="button"
          className={`dock-btn ${dockNight}`}
          onClick={onOpenAvatar}
          aria-label={t.hud.avatar}
          title={t.hud.avatar}
        >
          <Shirt size={15} />
        </button>

        <button
          type="button"
          className={`dock-btn ${dockNight}`}
          style={{ position: 'relative' }}
          onClick={onOpenBag}
          aria-label={`${t.bag.title} (${bagCount}/${bagCapacity})`}
          title={`${t.bag.title} (${bagCount}/${bagCapacity})`}
        >
          <Archive size={15} />
          {bagCount > 0 && <span className="dock-btn__badge tabular">{bagCount}</span>}
        </button>

        <button
          type="button"
          className={`dock-btn dock-btn--gold ${dockNight}`}
          onClick={onOpenLeaderboard}
          aria-label={t.hud.ranking}
          title={t.hud.ranking}
        >
          <Trophy size={15} />
        </button>

        {profile.isGuest ? (
          <button
            type="button"
            className="dock-btn dock-btn--pandan"
            onClick={onOpenUpgrade}
            aria-label={t.auth.upgradeBtn}
            title={t.auth.upgradeBtn}
          >
            <UserCheck size={15} />
          </button>
        ) : (
          <button
            type="button"
            className={`dock-btn ${dockNight}`}
            onClick={onSignOut}
            aria-label={t.auth.signOut}
            title={t.auth.signOut}
          >
            <LogOut size={15} />
          </button>
        )}
      </nav>

      {/* Lower-Stage Floating Ribbon (above -20px sheet lip) */}
      <div className="hud-bottom-ribbon">
        <div
          className={`fullness-capsule ${isNight ? 'fullness-capsule--night' : ''} ${
            profile.debuffAf1MaxFullness ? 'fullness-capsule--af1' : ''
          }`}
          role="progressbar"
          aria-valuenow={fullness}
          aria-valuemin={0}
          aria-valuemax={maxFullness}
          aria-label={t.hud.fullness}
        >
          <div
            className={`fullness-capsule__fill ${pct >= 85 ? 'fullness-capsule__fill--high' : ''}`}
            style={{ width: `${pct}%` }}
          />
          <span className="fullness-capsule__text">
            {t.hud.fullness} {fullness}/{maxFullness}
            {profile.debuffAf1MaxFullness ? ' !' : ''}
          </span>
        </div>

        <button
          type="button"
          className={`hud-buff-pill ${isNight ? 'hud-buff-pill--night' : ''} ${
            activeEffect ? 'hud-buff-pill--active' : ''
          }`}
          onClick={() => setShowBuffPopover((prev) => !prev)}
          aria-expanded={showBuffPopover}
        >
          <Sparkles size={11} style={{ flexShrink: 0 }} />
          <span className="hud-buff-pill__label">
            {activeEffect
              ? lang === 'zh'
                ? activeEffect.labelZh
                : activeEffect.labelEn
              : t.hud.noBuff}
          </span>
        </button>

        {profile.debuffAf1MaxFullness && (
          <span className="hud-debuff-chip hud-debuff-chip--af1" title={t.hud.debuffAf1}>
            {lang === 'zh' ? '肠胃弱' : 'Tummy'}
          </span>
        )}
        {profile.debuffAf2Constipation && (
          <span className="hud-debuff-chip hud-debuff-chip--af2" title={t.hud.debuffAf2}>
            {lang === 'zh' ? '便秘' : 'Constipated'}
          </span>
        )}
        {profile.poorStoolStreak > 0 && (
          <span
            className="hud-debuff-chip hud-debuff-chip--af1 tabular"
            title={
              lang === 'zh'
                ? `${t.hud.poorStreakLabel} ×${profile.poorStoolStreak}：继续拉不好冲水少赚 ${streakPenaltyPct}%`
                : `${t.hud.poorStreakLabel} ×${profile.poorStoolStreak}: -${streakPenaltyPct}% flush cash if poor again`
            }
          >
            📉×{profile.poorStoolStreak} -{streakPenaltyPct}%
          </span>
        )}
      </div>

      {/* Active Buff & Debuff Popover */}
      {showBuffPopover && (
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
          {(profile.debuffAf1MaxFullness ||
            profile.debuffAf2Constipation ||
            profile.poorStoolStreak > 0) && (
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
      )}
    </header>
  );
}
