import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Timer } from 'lucide-react';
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
  const stateRef = useRef<ToiletGaugeState>(gauge);
  const finishedRef = useRef(false);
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

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp, { passive: false });
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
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
    <div className="stack-md">
      <div className="row-between">
        <div>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>🚽 {t.minigame.title}</h2>
          <p className="muted" style={{ margin: '2px 0 0', fontSize: '0.8rem' }}>
            {t.minigame.subtitle}
          </p>
        </div>

        <span
          className={`pill ${timeLeft <= 3 ? 'pill--danger' : 'pill--amber'}`}
          style={{ fontSize: '1rem', padding: '6px 12px' }}
          aria-live="off"
        >
          <Timer size={16} />
          <span>{timeLeft.toFixed(1)}s</span>
        </span>
      </div>

      {hasAf2Debuff && (
        <div className="inline-alert inline-alert--warn">
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{t.minigame.af2Active}</span>
        </div>
      )}

      {isPainFlashing && (
        <div className="inline-alert inline-alert--error" role="alert">
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            {t.alerts.hemorrhoidTitle} {t.alerts.hemorrhoidBody}
          </span>
        </div>
      )}

      <div className="toy-card stack-sm">
        <div className="row-between">
          <span
            className={`pill ${
              currentZone === 'perfect'
                ? 'pill--emerald'
                : currentZone === 'over'
                  ? 'pill--danger'
                  : 'pill--sky'
            }`}
            style={{ fontSize: '0.84rem' }}
          >
            {zoneLabel}
          </span>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--espresso-soft)' }}>
            {lang === 'zh'
              ? `绿区宽度 ${Math.round(gauge.perfectZoneWidth * 100)}%`
              : `Zone ${Math.round(gauge.perfectZoneWidth * 100)}%`}
            {gauge.hemorrhoidCount > 0 ? ` • 💢 ${gauge.hemorrhoidCount}` : ''}
          </span>
        </div>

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
            className="gauge-zone-perfect"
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

        <div
          className="row-between"
          style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--espresso-soft)' }}
        >
          <span>{t.minigame.zoneUnder}</span>
          <span style={{ color: 'var(--emerald)' }}>
            {t.minigame.zonePerfect}: {gauge.perfectSec.toFixed(1)}s
          </span>
          <span style={{ color: 'var(--danger)' }}>
            {t.minigame.zoneOver}: {gauge.overSec.toFixed(1)}s
          </span>
        </div>
      </div>

      <div className="stack-xs" style={{ marginTop: 4 }}>
        <button
          type="button"
          className={`push-big-btn ${pressing ? 'push-big-btn--pressing' : ''} ${isPainFlashing ? 'push-big-btn--danger' : ''}`}
          onPointerDown={(e) => {
            e.preventDefault();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore if capture unavailable
            }
            setPressed(true);
          }}
          onPointerUp={() => setPressed(false)}
          onPointerLeave={() => setPressed(false)}
          onPointerCancel={() => setPressed(false)}
          aria-pressed={pressing}
        >
          {t.minigame.pushBtn} 💪
        </button>
        <div
          style={{
            textAlign: 'center',
            fontSize: '0.78rem',
            fontWeight: 600,
            color: 'var(--espresso-soft)',
          }}
        >
          {t.minigame.holdHint}
        </div>
      </div>
    </div>
  );
}
