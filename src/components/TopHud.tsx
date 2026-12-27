import { useState } from 'react';
import {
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
import type { Language, PlayerProfile, StoolPassiveEffect } from '../types/game';

interface TopHudProps {
  profile: PlayerProfile;
  lang: Language;
  isNight: boolean;
  canToggleDayNight: boolean;
  fullness: number;
  maxFullness: number;
  activeEffect: StoolPassiveEffect | null;
  onToggleLang: () => void;
  onToggleNight: () => void;
  onOpenAvatar: () => void;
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
  activeEffect,
  onToggleLang,
  onToggleNight,
  onOpenAvatar,
  onOpenLeaderboard,
  onSignOut,
  onOpenUpgrade,
}: TopHudProps) {
  const t = I18N[lang];
  const [showBuffPopover, setShowBuffPopover] = useState(false);

  const pct = maxFullness > 0 ? Math.min(100, Math.round((fullness / maxFullness) * 100)) : 0;

  return (
    <header className="top-hud">
      <div className="top-hud__row">
        <div className="top-hud__stats">
          <span className="hud-chip hud-chip--day">
            {t.hud.day} {profile.currentDay}
          </span>
          <span className="hud-chip hud-chip--money">
            RM {profile.money.toFixed(2)}
          </span>
        </div>

        <div className="top-hud__actions">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleLang}
            aria-label={lang === 'en' ? 'Switch to Chinese' : 'Switch to English'}
          >
            {t.langToggle}
          </button>

          {canToggleDayNight && (
            <button
              type="button"
              className="icon-btn icon-btn--amber"
              onClick={onToggleNight}
              aria-label={isNight ? t.dayMode : t.nightMode}
              title={isNight ? t.dayMode : t.nightMode}
            >
              {isNight ? <Moon size={15} /> : <Sun size={15} />}
            </button>
          )}

          <button
            type="button"
            className="icon-btn"
            onClick={onOpenAvatar}
            aria-label={t.hud.avatar}
            title={t.hud.avatar}
          >
            <Shirt size={15} />
          </button>

          <button
            type="button"
            className="icon-btn icon-btn--amber"
            onClick={onOpenLeaderboard}
            aria-label={t.hud.ranking}
            title={t.hud.ranking}
          >
            <Trophy size={15} />
          </button>

          {profile.isGuest ? (
            <button
              type="button"
              className="icon-btn icon-btn--emerald"
              onClick={onOpenUpgrade}
              aria-label={t.auth.upgradeBtn}
              title={t.auth.upgradeBtn}
            >
              <UserCheck size={15} />
            </button>
          ) : (
            <button
              type="button"
              className="icon-btn"
              onClick={onSignOut}
              aria-label={t.auth.signOut}
              title={t.auth.signOut}
            >
              <LogOut size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="hud-subbar">
        <div
          className={`fullness-bar-wrap ${profile.debuffAf1MaxFullness ? 'fullness-bar-wrap--af1' : ''}`}
          role="progressbar"
          aria-valuenow={fullness}
          aria-valuemin={0}
          aria-valuemax={maxFullness}
          aria-label={t.hud.fullness}
        >
          <div
            className={`fullness-bar-fill ${pct >= 85 ? 'fullness-bar-fill--high' : ''}`}
            style={{ width: `${pct}%` }}
          />
          <span className="fullness-bar-text">
            {t.hud.fullness} {fullness}/{maxFullness}
            {profile.debuffAf1MaxFullness ? ' (AF1)' : ''}
          </span>
        </div>

        <button
          type="button"
          className={`pill ${activeEffect ? 'pill--purple' : ''}`}
          style={{
            cursor: 'pointer',
            background: activeEffect ? 'rgba(242,232,250,0.95)' : 'rgba(253,248,236,0.92)',
          }}
          onClick={() => setShowBuffPopover((prev) => !prev)}
          aria-expanded={showBuffPopover}
        >
          <Sparkles size={12} />
          <span style={{ maxWidth: 118, overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {activeEffect
              ? lang === 'zh'
                ? activeEffect.labelZh
                : activeEffect.labelEn
              : t.hud.noBuff}
          </span>
        </button>

        {profile.debuffAf1MaxFullness && (
          <span className="pill pill--danger" title={t.hud.debuffAf1}>
            AF1
          </span>
        )}
        {profile.debuffAf2Constipation && (
          <span className="pill pill--amber-soft" title={t.hud.debuffAf2}>
            AF2
          </span>
        )}
      </div>

      {showBuffPopover && (
        <div className="buff-popover" role="dialog" aria-label={t.hud.activeBuff}>
          <div className="row-between" style={{ marginBottom: 4 }}>
            <strong>{t.hud.activeBuff}</strong>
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
                <span className="pill pill--purple">{activeEffect.rarity.toUpperCase()}</span>
                <strong>{lang === 'zh' ? activeEffect.labelZh : activeEffect.labelEn}</strong>
              </div>
              <span className="muted" style={{ fontSize: '0.78rem' }}>
                {lang === 'zh' ? activeEffect.descZh : activeEffect.descEn}
              </span>
            </div>
          ) : (
            <span className="muted" style={{ fontSize: '0.78rem' }}>
              {lang === 'zh'
                ? '找大便鉴定师评分并放上排行榜，即可激活被动效果！'
                : 'Appraise a stool and equip it on your ranked throne to activate its passive buff!'}
            </span>
          )}
          {(profile.debuffAf1MaxFullness || profile.debuffAf2Constipation) && (
            <div className="stack-xs" style={{ marginTop: 8, paddingTop: 6, borderTop: '1.5px dashed rgba(58,36,22,0.2)' }}>
              {profile.debuffAf1MaxFullness && (
                <span style={{ color: 'var(--danger)', fontSize: '0.76rem', fontWeight: 700 }}>
                  ⚠️ {t.hud.debuffAf1}
                </span>
              )}
              {profile.debuffAf2Constipation && (
                <span style={{ color: '#9c5607', fontSize: '0.76rem', fontWeight: 700 }}>
                  ⚠️ {t.hud.debuffAf2}
                </span>
              )}
            </div>
          )}
          {profile.isGuest && (
            <button
              type="button"
              className="toy-btn toy-btn--primary toy-btn--sm toy-btn--block"
              style={{ marginTop: 8 }}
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
