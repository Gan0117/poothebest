import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Timer } from 'lucide-react';
import { playHemorrhoidPain, playPushPulse } from '../audio/soundEngine';
import { I18N } from '../data/i18n';
import {
  createInitialGaugeState,
  stepGaugeState,
  toMinigameResult,
  TOTAL_DURATION_SEC,
  type ToiletGaugeState,
} from '../engine/toiletGauge';
import type { Language, MinigameResult, StoolPassiveEffect } from '../types/game';

interface ToiletMinigameProps {
  lang: Language;
  hasAf2Debuff: boolean;
  activeEffect: StoolPassiveEffect | null;
  onTelemetry: (strainIntensity: number, hemorrhoidFlash: boolean) => void;
  onComplete: (result: MinigameResult) => void;
}

export function ToiletMinigame({
  lang,
  hasAf2Debuff,
  activeEffect,
  onTelemetry,
  onComplete,
}: ToiletMinigameProps) {
  const t = I18N[lang];
  const [gauge, setGauge] = useState<ToiletGaugeState>(() =>
    createInitialGaugeState(hasAf2Debuff, activeEffect),
  );
  const [pressing, setPressing] = useState(false);

  const pressedRef = useRef(false);
  const pushBtnRef = useRef<HTMLButtonElement | null>(null);
  const stateRef = useRef<ToiletGaugeState>(gauge);
  const finishedRef = useRef(false);
  const prevHemRef = useRef(0);
  const pulseTimerRef = useRef(0);
  const onCompleteRef = useRef(onComplete);
  const onTelemetryRef = useRef(onTelemetry);

  onCompleteRef.current = onComplete;
  onTelemetryRef.current = onTelemetry;

  const setPressed = useCallback((next: boolean) => {
    pressedRef.current = next;
    setPressing(next);
  }, []);

  useEffect(() => {
    const initial = createInitialGaugeState(hasAf2Debuff, activeEffect);
    stateRef.current = initial;
    finishedRef.current = false;
    pressedRef.current = false;
    prevHemRef.current = 0;
    pulseTimerRef.current = 0;
    setGauge(initial);

    let rafId = 0;
    let prev = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;

      const nextState = stepGaugeState(stateRef.current, dt, pressedRef.current);
      stateRef.current = nextState;
      setGauge(nextState);
      onTelemetryRef.current(nextState.force, nextState.painPulse > 0.25);

      if (nextState.hemorrhoidCount > prevHemRef.current) {
        prevHemRef.current = nextState.hemorrhoidCount;
        playHemorrhoidPain();
      } else {
        pulseTimerRef.current = Math.max(0, pulseTimerRef.current - dt);
        if (pressedRef.current && nextState.painPulse <= 0.1 && pulseTimerRef.current === 0) {
          const half = nextState.perfectZoneWidth / 2;
          const lo = Math.max(0, nextState.perfectZoneCenter - half);
          const hi = Math.min(1, nextState.perfectZoneCenter + half);
          const z = nextState.force < lo ? 'under' : nextState.force > hi ? 'over' : 'perfect';
          playPushPulse(z);
          pulseTimerRef.current = 0.24;
        }
      }

      if (nextState.completed && !finishedRef.current) {
        finishedRef.current = true;
        onTelemetryRef.current(0, false);
        onCompleteRef.current(toMinigameResult(nextState));
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      onTelemetryRef.current(0, false);
    };
  }, [hasAf2Debuff, activeEffect]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setPressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setPressed(false);
      }
    };
    const onBlur = () => setPressed(false);

    // Block iOS WebKit long-press selection handles from snapping onto nearby HUD text.
    window.getSelection()?.removeAllRanges();
    const preventSelect = (e: Event) => e.preventDefault();
    window.addEventListener('selectstart', preventSelect);

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp, { passive: false });
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('selectstart', preventSelect);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [setPressed]);

  // Attach native non-passive touch listeners so iOS Safari/Chrome iOS cannot trigger callouts.
  useEffect(() => {
    const btn = pushBtnRef.current;
    if (!btn) return;
    const onTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      window.getSelection()?.removeAllRanges();
      setPressed(true);
    };
    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
    };
    const onTouchEnd = (e: TouchEvent) => {
      e.preventDefault();
      setPressed(false);
    };
    btn.addEventListener('touchstart', onTouchStart, { passive: false });
    btn.addEventListener('touchmove', onTouchMove, { passive: false });
    btn.addEventListener('touchend', onTouchEnd, { passive: false });
    btn.addEventListener('touchcancel', onTouchEnd, { passive: false });
    return () => {
      btn.removeEventListener('touchstart', onTouchStart);
      btn.removeEventListener('touchmove', onTouchMove);
      btn.removeEventListener('touchend', onTouchEnd);
      btn.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [setPressed]);

  const timeLeft = Math.max(0, TOTAL_DURATION_SEC - gauge.elapsedSec);
  const halfWidth = gauge.perfectZoneWidth / 2;
  const lowBound = Math.max(0, gauge.perfectZoneCenter - halfWidth);
  const highBound = Math.min(1, gauge.perfectZoneCenter + halfWidth);

  const currentZone: 'under' | 'perfect' | 'over' =
    gauge.force < lowBound ? 'under' : gauge.force > highBound ? 'over' : 'perfect';

  const zoneLabel =
    currentZone === 'perfect'
      ? t.minigame.zonePerfect
      : currentZone === 'over'
        ? t.minigame.zoneOver
        : t.minigame.zoneUnder;

  const isPainFlashing = gauge.painPulse > 0.15;

  return (
    <div
      className="stack-sm toilet-minigame"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      {/* Dark Arcade Rhythm Console */}
      <div className="arcade-console">
        <div className="row-between">
          <div style={{ minWidth: 0 }}>
            <h2 style={{ margin: 0, fontSize: '1.08rem', color: '#fff' }}>
              🚽 {t.minigame.title}
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: 'rgba(247,249,252,0.68)' }}>
              {t.minigame.subtitle}
            </p>
          </div>

          <span
            className={`arcade-timer ${timeLeft <= 3 ? 'arcade-timer--urgent' : ''}`}
            aria-live="off"
          >
            <Timer size={16} />
            <span>{timeLeft.toFixed(1)}s</span>
          </span>
        </div>

        {hasAf2Debuff && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 9px',
              borderRadius: 10,
              background: 'rgba(255, 184, 0, 0.16)',
              border: '1px solid rgba(255, 184, 0, 0.45)',
              color: '#ffe08a',
              fontSize: '0.73rem',
              fontWeight: 700,
            }}
          >
            <AlertTriangle size={14} style={{ flexShrink: 0 }} />
            <span>{t.minigame.af2Active}</span>
          </div>
        )}

        {isPainFlashing && (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 9px',
              borderRadius: 10,
              background: 'rgba(255, 46, 84, 0.25)',
              border: '1px solid var(--cili)',
              color: '#ffd6de',
              fontSize: '0.73rem',
              fontWeight: 700,
            }}
          >
            <AlertTriangle size={14} style={{ flexShrink: 0 }} />
            <span>
              {t.alerts.hemorrhoidTitle} {t.alerts.hemorrhoidBody}
            </span>
          </div>
        )}

        <div className="row-between">
          <span
            className={`pill ${
              currentZone === 'perfect'
                ? 'pill--pandan-solid'
                : currentZone === 'over'
                  ? 'pill--cili-solid'
                  : 'pill--sky'
            }`}
            style={{ fontSize: '0.74rem' }}
          >
            {zoneLabel}
          </span>
          <span
            className="tabular"
            style={{ fontSize: '0.72rem', fontWeight: 700, color: 'rgba(247,249,252,0.74)' }}
          >
            {lang === 'zh'
              ? `绿区 ${Math.round(gauge.perfectZoneWidth * 100)}%`
              : `Zone ${Math.round(gauge.perfectZoneWidth * 100)}%`}
            {gauge.hemorrhoidCount > 0 ? ` • 💢 ${gauge.hemorrhoidCount}` : ''}
          </span>
        </div>

        {/* Glowing Horizontal Pressure Track */}
        <div
          className="gauge-track"
          role="meter"
          aria-label="Push force"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(gauge.force * 100)}
        >
          <div className="gauge-zone-under" style={{ width: `${lowBound * 100}%` }} />
          <div
            className={`gauge-zone-perfect ${isPainFlashing ? 'gauge-zone-perfect--hurt' : ''}`}
            style={{
              left: `${lowBound * 100}%`,
              width: `${(highBound - lowBound) * 100}%`,
            }}
          />
          <div className="gauge-zone-over" style={{ left: `${highBound * 100}%` }} />
          <div
            className={`gauge-marker ${
              currentZone === 'perfect'
                ? 'gauge-marker--perfect'
                : currentZone === 'over'
                  ? 'gauge-marker--over'
                  : ''
            }`}
            style={{ left: `${Math.max(2, Math.min(98, gauge.force * 100))}%` }}
          />
        </div>

        {/* Live Telemetry Counters */}
        <div className="arcade-stat-grid">
          <div className="arcade-stat">
            <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#93b4f8' }}>
              {t.minigame.zoneUnder}
            </div>
            <div className="font-display tabular" style={{ fontSize: '0.88rem', fontWeight: 800 }}>
              {gauge.underSec.toFixed(1)}s
            </div>
          </div>
          <div
            className="arcade-stat"
            style={{ borderColor: 'rgba(0, 184, 148, 0.4)', background: 'rgba(0, 184, 148, 0.14)' }}
          >
            <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#5ef2d1' }}>
              {t.minigame.zonePerfect}
            </div>
            <div
              className="font-display tabular"
              style={{ fontSize: '0.88rem', fontWeight: 800, color: '#5ef2d1' }}
            >
              {gauge.perfectSec.toFixed(1)}s
            </div>
          </div>
          <div
            className="arcade-stat"
            style={{ borderColor: 'rgba(255, 46, 84, 0.4)', background: 'rgba(255, 46, 84, 0.14)' }}
          >
            <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#ff8da2' }}>
              {t.minigame.zoneOver}
            </div>
            <div
              className="font-display tabular"
              style={{ fontSize: '0.88rem', fontWeight: 800, color: '#ff8da2' }}
            >
              {gauge.overSec.toFixed(1)}s
            </div>
          </div>
        </div>
      </div>

      {/* Oversized Sambal-Coral Arcade Push Pad */}
      <div className="stack-xs" style={{ marginTop: 2 }}>
        <button
          ref={pushBtnRef}
          type="button"
          draggable={false}
          className={`push-pad ${pressing ? 'push-pad--pressing' : ''} ${
            isPainFlashing ? 'push-pad--danger' : ''
          }`}
          onMouseDown={(e) => e.preventDefault()}
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            if (e.pointerType === 'touch') return;
            e.preventDefault();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore if capture unavailable
            }
            setPressed(true);
          }}
          onPointerUp={(e) => {
            if (e.pointerType === 'touch') return;
            setPressed(false);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'touch') return;
            setPressed(false);
          }}
          onPointerCancel={(e) => {
            if (e.pointerType === 'touch') return;
            setPressed(false);
          }}
          aria-pressed={pressing}
        >
          <span style={{ pointerEvents: 'none' }}>{t.minigame.pushBtn} 💪</span>
        </button>
        <div
          style={{
            textAlign: 'center',
            fontSize: '0.75rem',
            fontWeight: 600,
            color: 'var(--ink-soft)',
          }}
        >
          {t.minigame.holdHint}
        </div>
      </div>
    </div>
  );
}
