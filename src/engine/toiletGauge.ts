import type { MinigameResult, StoolPassiveEffect } from '../types/game';

export const TOTAL_DURATION_SEC = 10;
export const BASE_PERFECT_ZONE_WIDTH = 0.28;
export const MIN_PERFECT_ZONE_WIDTH = 0.1;

const HEMORRHOID_TRIGGER_STREAK_SEC = 0.45;
const HEMORRHOID_SHRINK_STEP = 0.045;
const PERFECT_ZONE_CENTER = 0.56;

export interface ToiletGaugeState {
  force: number;
  velocity: number;
  elapsedSec: number;
  perfectZoneCenter: number;
  perfectZoneWidth: number;
  underSec: number;
  perfectSec: number;
  overSec: number;
  overPowerStreakSec: number;
  hemorrhoidCount: number;
  hemorrhoidTriggered: boolean;
  painPulse: number;
  hasAf2Debuff: boolean;
  completed: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function createInitialGaugeState(
  hasAf2Debuff: boolean,
  activeEffect?: StoolPassiveEffect | null,
): ToiletGaugeState {
  const effectBonus =
    activeEffect?.code === 'perfect_zone_plus_6pct' ? activeEffect.value / 100 : 0;
  const af2Penalty = hasAf2Debuff ? 0.06 : 0;
  const perfectZoneWidth = clamp(
    round3(BASE_PERFECT_ZONE_WIDTH + effectBonus - af2Penalty),
    MIN_PERFECT_ZONE_WIDTH,
    0.5,
  );

  return {
    force: 0.22,
    velocity: 0,
    elapsedSec: 0,
    perfectZoneCenter: PERFECT_ZONE_CENTER,
    perfectZoneWidth,
    underSec: 0,
    perfectSec: 0,
    overSec: 0,
    overPowerStreakSec: 0,
    hemorrhoidCount: 0,
    hemorrhoidTriggered: false,
    painPulse: 0,
    hasAf2Debuff,
    completed: false,
  };
}

export function stepGaugeState(
  state: ToiletGaugeState,
  dtSec: number,
  pressed: boolean,
): ToiletGaugeState {
  if (state.completed || dtSec <= 0) return state;

  const remaining = TOTAL_DURATION_SEC - state.elapsedSec;
  const dt = Math.min(dtSec, remaining);

  const gravity = state.hasAf2Debuff ? 0.92 : 0.72;
  const pushAccel = state.hasAf2Debuff ? 1.15 : 1.48;
  const accel = pressed ? pushAccel - gravity * 0.25 : -gravity;

  let velocity = state.velocity + accel * dt;
  velocity *= Math.exp(-2.8 * dt);

  let force = state.force + velocity * dt;
  if (force <= 0) {
    force = 0;
    velocity = Math.max(0, velocity);
  } else if (force >= 1) {
    force = 1;
    velocity = Math.min(0, velocity);
  }

  let {
    underSec,
    perfectSec,
    overSec,
    overPowerStreakSec,
    hemorrhoidCount,
    hemorrhoidTriggered,
    perfectZoneWidth,
    painPulse,
  } = state;

  painPulse = Math.max(0, painPulse - dt * 2.5);

  const halfWidth = perfectZoneWidth / 2;
  const lowBound = state.perfectZoneCenter - halfWidth;
  const highBound = state.perfectZoneCenter + halfWidth;

  if (force < lowBound) {
    underSec += dt;
    overPowerStreakSec = Math.max(0, overPowerStreakSec - dt * 1.5);
  } else if (force > highBound) {
    overSec += dt;
    overPowerStreakSec += dt;
    if (overPowerStreakSec >= HEMORRHOID_TRIGGER_STREAK_SEC) {
      hemorrhoidCount += 1;
      hemorrhoidTriggered = true;
      perfectZoneWidth = Math.max(
        MIN_PERFECT_ZONE_WIDTH,
        round3(perfectZoneWidth - HEMORRHOID_SHRINK_STEP),
      );
      overPowerStreakSec = 0;
      painPulse = 1;
    }
  } else {
    perfectSec += dt;
    overPowerStreakSec = Math.max(0, overPowerStreakSec - dt * 1.5);
  }

  const nextElapsed = state.elapsedSec + dt;
  const completed = nextElapsed >= TOTAL_DURATION_SEC - 1e-9;

  return {
    force,
    velocity,
    elapsedSec: completed ? TOTAL_DURATION_SEC : nextElapsed,
    perfectZoneCenter: state.perfectZoneCenter,
    perfectZoneWidth,
    underSec,
    perfectSec,
    overSec,
    overPowerStreakSec,
    hemorrhoidCount,
    hemorrhoidTriggered,
    painPulse,
    hasAf2Debuff: state.hasAf2Debuff,
    completed,
  };
}

export function toMinigameResult(state: ToiletGaugeState): MinigameResult {
  return {
    underSec: round3(state.underSec),
    perfectSec: round3(state.perfectSec),
    overSec: round3(state.overSec),
    hemorrhoidCount: state.hemorrhoidCount,
    hemorrhoidTriggered: state.hemorrhoidTriggered,
    finalPerfectZoneWidth: round3(state.perfectZoneWidth),
  };
}
