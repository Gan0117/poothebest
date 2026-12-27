import { describe, expect, it } from 'vitest';
import { getPassiveEffectByCode } from '../../data/stoolEffects';
import {
  BASE_PERFECT_ZONE_WIDTH,
  MIN_PERFECT_ZONE_WIDTH,
  TOTAL_DURATION_SEC,
  createInitialGaugeState,
  stepGaugeState,
  toMinigameResult,
} from '../toiletGauge';

describe('6-second toilet gauge minigame', () => {
  it('completes cleanly at 6.0s with zone times summing to TOTAL_DURATION_SEC', () => {
    let state = createInitialGaugeState(false, null);
    const dt = 0.05;
    for (let i = 0; i < 160; i++) {
      const pressed = state.force < state.perfectZoneCenter;
      state = stepGaugeState(state, dt, pressed);
    }

    expect(state.completed).toBe(true);
    expect(state.elapsedSec).toBe(TOTAL_DURATION_SEC);
    expect(TOTAL_DURATION_SEC).toBe(6);

    const result = toMinigameResult(state);
    const total = result.underSec + result.perfectSec + result.overSec;
    expect(total).toBeCloseTo(TOTAL_DURATION_SEC, 2);
    expect(result.perfectSec).toBeGreaterThan(3.5);
    expect(result.hemorrhoidTriggered).toBe(false);
  });

  it('applies AF2 heavier resistance and narrower initial perfect zone', () => {
    let normal = createInitialGaugeState(false, null);
    let constipated = createInitialGaugeState(true, null);

    expect(normal.perfectZoneWidth).toBeCloseTo(0.16, 3);
    expect(constipated.perfectZoneWidth).toBeCloseTo(0.125, 3);
    expect(constipated.perfectZoneWidth).toBeLessThan(normal.perfectZoneWidth);

    for (let i = 0; i < 10; i++) {
      normal = stepGaugeState(normal, 0.05, true);
      constipated = stepGaugeState(constipated, 0.05, true);
    }

    expect(constipated.force).toBeLessThan(normal.force);
  });

  it('widens initial perfect zone with perfect_zone_plus_6pct buff', () => {
    const buff = getPassiveEffectByCode('perfect_zone_plus_6pct');
    const state = createInitialGaugeState(false, buff);
    expect(state.perfectZoneWidth).toBeCloseTo(BASE_PERFECT_ZONE_WIDTH + 0.06, 3);
    expect(state.perfectZoneWidth).toBeCloseTo(0.22, 3);
  });

  it('triggers hemorrhoids on sustained over-power and shrinks zone down to floor', () => {
    let state = createInitialGaugeState(false, null);
    const dt = 0.05;
    while (!state.completed) {
      state = stepGaugeState(state, dt, true);
    }

    const result = toMinigameResult(state);
    expect(result.hemorrhoidTriggered).toBe(true);
    expect(result.hemorrhoidCount).toBeGreaterThanOrEqual(4);
    expect(result.finalPerfectZoneWidth).toBe(MIN_PERFECT_ZONE_WIDTH);
    expect(MIN_PERFECT_ZONE_WIDTH).toBe(0.06);
    expect(result.overSec).toBeGreaterThan(4);
  });
});
