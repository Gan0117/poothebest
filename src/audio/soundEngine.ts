export type BgmScene = 'none' | 'day' | 'night' | 'toilet' | 'appraise';

export interface AudioPrefs {
  bgmEnabled: boolean;
  sfxEnabled: boolean;
}

const STORAGE_KEY = 'poothebest_audio_prefs';
const DEFAULT_PREFS: AudioPrefs = { bgmEnabled: true, sfxEnabled: true };

// MIDI note -> frequency helper
function m2f(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Persistent prefs
function readPrefs(): AudioPrefs {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_PREFS };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      bgmEnabled: parsed.bgmEnabled !== false,
      sfxEnabled: parsed.sfxEnabled !== false,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function writePrefs(prefs: AudioPrefs): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota/privacy failures
  }
}

let prefs: AudioPrefs = readPrefs();
let currentScene: BgmScene = 'none';

// Web Audio runtime handles (lazily initialized on user gesture)
let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let bgmGain: GainNode | null = null;
let sfxGain: GainNode | null = null;
let roomSend: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let unlockBound = false;
let visibilityBound = false;

// BGM scheduler state
let bgmTimer: number | null = null;
let bgmStep = 0;

const BGM_VOLUME = 0.62;
const SFX_VOLUME = 0.92;

function syncBgmPlayback(): void {
  if (!prefs.bgmEnabled || currentScene === 'none' || !ctx || ctx.state !== 'running') {
    if (!prefs.bgmEnabled || currentScene === 'none') {
      stopBgmLoop();
    }
    return;
  }
  if (bgmTimer === null) {
    startBgmLoop();
  }
}

function getAudioCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function unlockSilentBuffer(c: AudioContext): void {
  try {
    const buf = c.createBuffer(1, 1, c.sampleRate || 44100);
    const src = c.createBufferSource();
    src.buffer = buf;
    src.connect(c.destination);
    src.start(0);
  } catch {
    // Ignore on restricted mocks/contexts
  }
}

function ensureContext(): AudioContext | null {
  const Ctor = getAudioCtor();
  if (!Ctor) return null;

  if (!ctx) {
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.006;
    compressor.release.value = 0.14;

    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 6800;
    warmth.Q.value = 0.5;

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.95;

    bgmGain = ctx.createGain();
    bgmGain.gain.value = prefs.bgmEnabled ? BGM_VOLUME : 0;

    sfxGain = ctx.createGain();
    sfxGain.gain.value = prefs.sfxEnabled ? SFX_VOLUME : 0;

    // Gentle acoustic room ambience delay send
    roomSend = ctx.createGain();
    roomSend.gain.value = 0.28;
    const delay = ctx.createDelay(0.5);
    delay.delayTime.value = 0.17;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 2200;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.18;
    const delayWet = ctx.createGain();
    delayWet.gain.value = 0.35;

    roomSend.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(delayWet);
    delayWet.connect(warmth);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delay);

    bgmGain.connect(warmth);
    sfxGain.connect(warmth);
    warmth.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Unlock iOS Safari / mobile WebKit audio hardware with a 1-sample silent trigger
    unlockSilentBuffer(ctx);

    // Start BGM automatically whenever AudioContext transitions to 'running'
    if (typeof ctx.addEventListener === 'function') {
      ctx.addEventListener('statechange', syncBgmPlayback);
    }

    // Pre-generate 1.5s pink-ish noise buffer for brush percussion, flush water, & jar hiss
    const sampleRate = ctx.sampleRate || 44100;
    const len = Math.floor(sampleRate * 1.5);
    noiseBuffer = ctx.createBuffer(1, len, sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 1.2;
    }
  }

  if (ctx.state === 'suspended') {
    void ctx
      .resume()
      .then(() => {
        syncBgmPlayback();
      })
      .catch(() => {});
  }
  return ctx;
}

function bindGlobalListeners(): void {
  if (typeof window === 'undefined') return;
  if (!unlockBound) {
    unlockBound = true;
    const events: Array<keyof WindowEventMap> = [
      'pointerdown',
      'pointerup',
      'click',
      'touchend',
      'keydown',
    ];
    const cleanup = () => {
      for (const evt of events) {
        window.removeEventListener(evt, unlock);
      }
    };
    const unlock = () => {
      const c = ensureContext();
      if (!c) return;
      unlockSilentBuffer(c);
      if (c.state === 'running') {
        syncBgmPlayback();
        cleanup();
      } else {
        void c
          .resume()
          .then(() => {
            syncBgmPlayback();
            if (c.state === 'running') cleanup();
          })
          .catch(() => {});
      }
    };
    for (const evt of events) {
      window.addEventListener(evt, unlock, { passive: true });
    }
  }
  if (!visibilityBound && typeof document !== 'undefined') {
    visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) {
        void ctx.suspend().catch(() => {});
      } else if (prefs.bgmEnabled || prefs.sfxEnabled) {
        void ctx.resume().then(syncBgmPlayback).catch(() => {});
      }
    });
  }
}

bindGlobalListeners();

// =========================================================================
// Warm Organic Synthesized Instruments
// =========================================================================

function playRhodes(
  midi: number,
  when: number,
  duration: number,
  velocity: number,
  bus: GainNode | null,
): void {
  if (!ctx || !bus) return;
  const freq = m2f(midi);
  const osc1 = ctx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq, when);

  const osc2 = ctx.createOscillator();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(freq * 2, when);
  osc2.detune.value = (midi % 2 === 0 ? 1 : -1) * 3;

  const g2 = ctx.createGain();
  g2.gain.value = 0.14;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1650, when);
  lp.frequency.exponentialRampToValueAtTime(720, when + duration);

  const env = ctx.createGain();
  const peak = Math.max(0.001, velocity);
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(peak, when + 0.018);
  env.gain.exponentialRampToValueAtTime(peak * 0.45, when + Math.min(0.24, duration * 0.4));
  env.gain.exponentialRampToValueAtTime(0.0001, when + duration);

  osc1.connect(lp);
  osc2.connect(g2);
  g2.connect(lp);
  lp.connect(env);
  env.connect(bus);
  if (roomSend) env.connect(roomSend);

  osc1.start(when);
  osc2.start(when);
  osc1.stop(when + duration + 0.04);
  osc2.stop(when + duration + 0.04);
}

function playKalimba(
  midi: number,
  when: number,
  duration: number,
  velocity: number,
  bus: GainNode | null,
): void {
  if (!ctx || !bus) return;
  const freq = m2f(midi);
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, when);

  const click = ctx.createOscillator();
  click.type = 'triangle';
  click.frequency.setValueAtTime(freq * 3, when);
  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(velocity * 0.18, when);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.022);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(velocity, when + 0.007);
  env.gain.exponentialRampToValueAtTime(0.0001, when + duration);

  osc.connect(env);
  click.connect(clickGain);
  clickGain.connect(env);
  env.connect(bus);
  if (roomSend) env.connect(roomSend);

  osc.start(when);
  click.start(when);
  osc.stop(when + duration + 0.03);
  click.stop(when + 0.04);
}

function playUprightBass(
  midi: number,
  when: number,
  duration: number,
  velocity: number,
  bus: GainNode | null,
): void {
  if (!ctx || !bus) return;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(m2f(midi), when);

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(420, when);
  lp.frequency.exponentialRampToValueAtTime(190, when + duration * 0.7);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(velocity, when + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, when + duration);

  osc.connect(lp);
  lp.connect(env);
  env.connect(bus);
  osc.start(when);
  osc.stop(when + duration + 0.03);
}

function playBrushShaker(when: number, velocity: number, bus: GainNode | null, freq = 3400): void {
  if (!ctx || !bus || !noiseBuffer) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = freq;
  bp.Q.value = 1.6;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(velocity, when + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, when + 0.065);
  src.connect(bp);
  bp.connect(env);
  env.connect(bus);
  src.start(when, Math.random() * 0.6, 0.09);
}

function playWoodKick(when: number, velocity: number, bus: GainNode | null): void {
  if (!ctx || !bus) return;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(118, when);
  osc.frequency.exponentialRampToValueAtTime(48, when + 0.11);
  const env = ctx.createGain();
  env.gain.setValueAtTime(velocity, when);
  env.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);
  osc.connect(env);
  env.connect(bus);
  osc.start(when);
  osc.stop(when + 0.16);
}

function playRimshot(when: number, velocity: number, bus: GainNode | null, freq = 860): void {
  if (!ctx || !bus) return;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, when);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.6, when + 0.04);
  const env = ctx.createGain();
  env.gain.setValueAtTime(velocity, when);
  env.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
  osc.connect(env);
  env.connect(bus);
  osc.start(when);
  osc.stop(when + 0.06);
}

// =========================================================================
// 4 Original Dynamic BGM Loops (100% procedural, zero copyright)
// =========================================================================

interface StepPattern {
  stepMs: number;
  swingMs: number;
  tick: (step: number, when: number) => void;
}

const DAY_CHORDS: number[][] = [
  [60, 64, 67, 71, 74], // Cmaj9
  [57, 60, 64, 67, 71], // Am9
  [57, 60, 64, 65, 69], // Dm9
  [55, 59, 62, 65, 69], // G13
];
const DAY_BASS = [48, 45, 50, 43];
const DAY_MELODY: Array<number | null> = [
  76, null, 74, 72, null, 74, 76, null,
  79, null, 76, null, 74, null, 72, null,
  74, null, 72, 69, null, 72, 74, null,
  76, null, 74, null, 71, null, null, null,
];

const NIGHT_CHORDS: number[][] = [
  [53, 57, 60, 64], // Fmaj7
  [52, 55, 59, 62], // Em7
  [50, 53, 57, 60], // Dm7
  [48, 52, 55, 59], // Cmaj7
];
const NIGHT_BASS = [41, 40, 38, 36];

const TOILET_CHORDS: number[][] = [
  [50, 53, 57, 60], // Dm7
  [55, 59, 62, 65], // G7
  [48, 51, 55, 58], // Cm7
  [45, 49, 52, 55], // A7
];
const TOILET_BASS_RIFF = [38, 38, 41, 43, 43, 46, 48, 45];

const APPRAISE_CHORDS: number[][] = [
  [50, 53, 57, 60, 64], // Dm9
  [55, 59, 62, 65, 69], // G13
  [48, 52, 55, 59, 62], // Cmaj9
  [45, 49, 55, 60], // A7#9 lounge tension
];
const APPRAISE_WALK = [
  38, 40, 41, 42,
  43, 45, 47, 46,
  48, 47, 45, 43,
  45, 43, 41, 40,
];

function getPattern(scene: BgmScene): StepPattern | null {
  if (scene === 'day') {
    return {
      stepMs: 312, // ~96 BPM eighth notes, sunny kopitiam bossa-pop
      swingMs: 18,
      tick(step, when) {
        if (!bgmGain) return;
        const bar = Math.floor(step / 8) % 4;
        const beat = step % 8;
        const human = 0.9 + ((step * 17) % 10) * 0.018;

        if (beat === 0 || beat === 3 || beat === 6) {
          for (const n of DAY_CHORDS[bar]) {
            playRhodes(n, when, 0.55, 0.155 * human, bgmGain);
          }
        }
        if (beat === 0 || beat === 4) {
          playUprightBass(DAY_BASS[bar] + (beat === 4 ? 7 : 0), when, 0.42, 0.34 * human, bgmGain);
        }
        const mel = DAY_MELODY[step % DAY_MELODY.length];
        if (mel !== null) {
          playKalimba(mel, when, 0.36, 0.22 * human, bgmGain);
        }
        if (beat === 0 || beat === 4) playWoodKick(when, 0.26, bgmGain);
        if (beat % 2 === 1) playBrushShaker(when, 0.155 * human, bgmGain, 3600);
        else if (beat === 2 || beat === 6) playBrushShaker(when, 0.095, bgmGain, 2900);
      },
    };
  }
  if (scene === 'night') {
    return {
      stepMs: 395, // ~76 BPM mellow midnight mamak lo-fi
      swingMs: 22,
      tick(step, when) {
        if (!bgmGain) return;
        const bar = Math.floor(step / 8) % 4;
        const beat = step % 8;
        if (beat === 0) {
          for (const n of NIGHT_CHORDS[bar]) {
            playRhodes(n, when, 2.6, 0.15, bgmGain);
          }
          playUprightBass(NIGHT_BASS[bar], when, 1.5, 0.32, bgmGain);
        }
        if (beat === 4) {
          playKalimba(NIGHT_CHORDS[bar][3] + 12, when, 0.9, 0.15, bgmGain);
        }
        if (beat === 2 || beat === 6) {
          playBrushShaker(when, 0.11, bgmGain, 2400);
        }
        if (beat === 0) playWoodKick(when, 0.22, bgmGain);
      },
    };
  }
  if (scene === 'toilet') {
    return {
      stepMs: 230, // ~130 BPM playful tense sprint groove
      swingMs: 12,
      tick(step, when) {
        if (!bgmGain) return;
        const bar = Math.floor(step / 8) % 4;
        const beat = step % 8;
        if (beat === 0 || beat === 3 || beat === 6) {
          for (const n of TOILET_CHORDS[bar]) {
            playRhodes(n, when, 0.22, 0.145, bgmGain);
          }
        }
        playUprightBass(
          TOILET_BASS_RIFF[step % TOILET_BASS_RIFF.length] + (beat === 7 ? 1 : 0),
          when,
          0.22,
          0.34,
          bgmGain,
        );
        if (beat % 2 === 0) playWoodKick(when, 0.28, bgmGain);
        playRimshot(when, beat % 2 === 1 ? 0.17 : 0.09, bgmGain, beat === 3 ? 1050 : 780);
      },
    };
  }
  if (scene === 'appraise') {
    return {
      stepMs: 282, // ~106 BPM velvet jazz lounge
      swingMs: 20,
      tick(step, when) {
        if (!bgmGain) return;
        const bar = Math.floor(step / 8) % 4;
        const beat = step % 8;
        if (beat === 0 || beat === 5) {
          for (const n of APPRAISE_CHORDS[bar]) {
            playRhodes(n, when, 0.85, 0.155, bgmGain);
          }
        }
        if (beat % 2 === 0) {
          const walkIdx = Math.floor(step / 2) % APPRAISE_WALK.length;
          playUprightBass(APPRAISE_WALK[walkIdx], when, 0.5, 0.35, bgmGain);
        }
        if (beat === 0 || beat === 3 || beat === 6) {
          playBrushShaker(when, 0.135, bgmGain, 4200);
        }
        if (beat === 2 || beat === 6) {
          playKalimba(APPRAISE_CHORDS[bar][2] + 12, when, 0.45, 0.145, bgmGain);
        }
      },
    };
  }
  return null;
}

function stopBgmLoop(): void {
  if (bgmTimer !== null && typeof window !== 'undefined') {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function startBgmLoop(): void {
  stopBgmLoop();
  if (!prefs.bgmEnabled || currentScene === 'none' || !ctx || ctx.state !== 'running') {
    return;
  }
  const pattern = getPattern(currentScene);
  if (!pattern) return;

  bgmStep = 0;
  const runTick = () => {
    if (!ctx || ctx.state !== 'running' || !prefs.bgmEnabled || currentScene === 'none') {
      return;
    }
    const offsetSec = bgmStep % 2 === 1 ? pattern.swingMs / 1000 : 0;
    pattern.tick(bgmStep, ctx.currentTime + 0.02 + offsetSec);
    bgmStep += 1;
  };
  runTick();
  bgmTimer = window.setInterval(runTick, pattern.stepMs);
}

// =========================================================================
// Public Settings & Scene API
// =========================================================================

export function getAudioPrefs(): AudioPrefs {
  return { ...prefs };
}

export function setBgmEnabled(enabled: boolean): void {
  prefs = { ...prefs, bgmEnabled: enabled };
  writePrefs(prefs);
  if (ctx && bgmGain) {
    const now = ctx.currentTime;
    bgmGain.gain.cancelScheduledValues(now);
    bgmGain.gain.setTargetAtTime(enabled ? BGM_VOLUME : 0, now, 0.08);
  }
  if (!enabled) {
    stopBgmLoop();
  } else if (currentScene !== 'none') {
    ensureContext();
    syncBgmPlayback();
  }
}

export function setSfxEnabled(enabled: boolean): void {
  prefs = { ...prefs, sfxEnabled: enabled };
  writePrefs(prefs);
  if (ctx && sfxGain) {
    const now = ctx.currentTime;
    sfxGain.gain.cancelScheduledValues(now);
    sfxGain.gain.setTargetAtTime(enabled ? SFX_VOLUME : 0, now, 0.05);
  }
}

export function setBgmScene(scene: BgmScene): void {
  if (currentScene === scene) {
    syncBgmPlayback();
    return;
  }
  currentScene = scene;
  if (scene === 'none') {
    stopBgmLoop();
    return;
  }
  if (prefs.bgmEnabled && ctx) {
    if (ctx.state === 'running') {
      startBgmLoop();
    } else if (ctx.state === 'suspended') {
      void ctx.resume().then(syncBgmPlayback).catch(() => {});
    }
  }
}

// =========================================================================
// 17 Organic Comedic Sound Effects
// =========================================================================

function sfxReady(): { c: AudioContext; bus: GainNode; t: number } | null {
  if (!prefs.sfxEnabled) return null;
  const c = ensureContext();
  if (!c || !sfxGain) return null;
  if (c.state === 'suspended') {
    void c.resume().then(syncBgmPlayback).catch(() => {});
  }
  return { c, bus: sfxGain, t: c.currentTime + 0.015 };
}

export function playUiTap(): void {
  const s = sfxReady();
  if (!s) return;
  playKalimba(76, s.t, 0.1, 0.44, s.bus);
}

export function playShopSwitch(): void {
  const s = sfxReady();
  if (!s) return;
  // Two quick footsteps + soft street breeze whoosh
  playWoodKick(s.t, 0.34, s.bus);
  playWoodKick(s.t + 0.12, 0.28, s.bus);
  playBrushShaker(s.t + 0.04, 0.28, s.bus, 1800);
}

export function playOrderFood(): void {
  const s = sfxReady();
  if (!s) return;
  // Cheerful kopitiam order ding + warm coin ping
  playKalimba(84, s.t, 0.34, 0.5, s.bus);
  playKalimba(91, s.t + 0.09, 0.44, 0.46, s.bus);
}

export function playCongee(): void {
  const s = sfxReady();
  if (!s) return;
  // Cozy warm ceramic soup chime
  for (const [i, n] of [67, 71, 74, 79].entries()) {
    playRhodes(n, s.t + i * 0.06, 0.68, 0.34, s.bus);
  }
}

export function playWardrobeEquip(): void {
  const s = sfxReady();
  if (!s) return;
  playBrushShaker(s.t, 0.3, s.bus, 2600);
  playKalimba(79, s.t + 0.04, 0.2, 0.44, s.bus);
}

export function playWardrobeBuy(): void {
  const s = sfxReady();
  if (!s) return;
  playKalimba(88, s.t, 0.24, 0.48, s.bus);
  playKalimba(91, s.t + 0.08, 0.28, 0.52, s.bus);
  playKalimba(95, s.t + 0.16, 0.36, 0.54, s.bus);
  playRhodes(79, s.t + 0.18, 0.62, 0.32, s.bus);
}

export function playCoins(): void {
  const s = sfxReady();
  if (!s) return;
  playKalimba(93, s.t, 0.2, 0.46, s.bus);
  playKalimba(96, s.t + 0.07, 0.22, 0.48, s.bus);
  playKalimba(100, s.t + 0.14, 0.3, 0.5, s.bus);
}

export function playError(): void {
  const s = sfxReady();
  if (!s) return;
  playRimshot(s.t, 0.48, s.bus, 310);
  playRimshot(s.t + 0.09, 0.42, s.bus, 240);
}

export function playAf1Alarm(): void {
  const s = sfxReady();
  if (!s) return;
  // Comedic low tummy rumble wobble
  const rumble = s.c.createOscillator();
  rumble.type = 'sawtooth';
  rumble.frequency.setValueAtTime(105, s.t);
  rumble.frequency.linearRampToValueAtTime(58, s.t + 0.55);
  const lp = s.c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 260;
  const env = s.c.createGain();
  env.gain.setValueAtTime(0.0001, s.t);
  env.gain.linearRampToValueAtTime(0.32, s.t + 0.06);
  env.gain.exponentialRampToValueAtTime(0.0001, s.t + 0.6);
  rumble.connect(lp);
  lp.connect(env);
  env.connect(s.bus);
  rumble.start(s.t);
  rumble.stop(s.t + 0.65);

  // Descending slide whistle
  const wh = s.c.createOscillator();
  wh.type = 'sine';
  wh.frequency.setValueAtTime(1180, s.t + 0.05);
  wh.frequency.exponentialRampToValueAtTime(420, s.t + 0.65);
  const wEnv = s.c.createGain();
  wEnv.gain.setValueAtTime(0.0001, s.t + 0.05);
  wEnv.gain.linearRampToValueAtTime(0.18, s.t + 0.1);
  wEnv.gain.exponentialRampToValueAtTime(0.0001, s.t + 0.68);
  wh.connect(wEnv);
  wEnv.connect(s.bus);
  wh.start(s.t + 0.05);
  wh.stop(s.t + 0.72);
}

export function playPoopCutscene(): void {
  const s = sfxReady();
  if (!s) return;
  // 1.5s escalating percussion build-up + punchy brassy fanfare
  for (let i = 0; i < 6; i++) {
    const dt = i * 0.16;
    playWoodKick(s.t + dt, 0.14 + i * 0.025, s.bus);
    playRimshot(s.t + dt + 0.08, 0.1 + i * 0.02, s.bus, 620 + i * 95);
  }
  const hitT = s.t + 0.96;
  for (const n of [62, 66, 69, 74]) {
    playRhodes(n, hitT, 0.56, 0.24, s.bus);
  }
  playWoodKick(hitT, 0.26, s.bus);
}

export function playPushPulse(zone: 'under' | 'perfect' | 'over'): void {
  const s = sfxReady();
  if (!s) return;
  if (zone === 'perfect') {
    playKalimba(79, s.t, 0.12, 0.3, s.bus);
  } else if (zone === 'over') {
    playRimshot(s.t, 0.28, s.bus, 980);
  } else {
    playWoodKick(s.t, 0.22, s.bus);
  }
}

export function playHemorrhoidPain(): void {
  const s = sfxReady();
  if (!s) return;
  // Comedic rubbery boing/squeak
  const osc = s.c.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(220, s.t);
  osc.frequency.exponentialRampToValueAtTime(640, s.t + 0.07);
  osc.frequency.exponentialRampToValueAtTime(160, s.t + 0.24);
  const env = s.c.createGain();
  env.gain.setValueAtTime(0.0001, s.t);
  env.gain.linearRampToValueAtTime(0.32, s.t + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, s.t + 0.28);
  osc.connect(env);
  env.connect(s.bus);
  osc.start(s.t);
  osc.stop(s.t + 0.3);
}

export function playRevealPop(): void {
  const s = sfxReady();
  if (!s) return;
  // Cork pop
  const pop = s.c.createOscillator();
  pop.type = 'sine';
  pop.frequency.setValueAtTime(180, s.t);
  pop.frequency.exponentialRampToValueAtTime(680, s.t + 0.05);
  const pEnv = s.c.createGain();
  pEnv.gain.setValueAtTime(0.28, s.t);
  pEnv.gain.exponentialRampToValueAtTime(0.0001, s.t + 0.08);
  pop.connect(pEnv);
  pEnv.connect(s.bus);
  pop.start(s.t);
  pop.stop(s.t + 0.1);

  // Turntable sparkle arpeggio
  for (const [i, n] of [72, 76, 79, 84, 88].entries()) {
    playKalimba(n, s.t + 0.08 + i * 0.065, 0.38, 0.38, s.bus);
  }
}

export function playFlush(): void {
  const s = sfxReady();
  if (!s) return;
  // Realistic swirling water flush sweep using filtered noise
  if (noiseBuffer) {
    const src = s.c.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;

    const bp = s.c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(980, s.t);
    bp.frequency.exponentialRampToValueAtTime(240, s.t + 1.15);

    const env = s.c.createGain();
    env.gain.setValueAtTime(0.0001, s.t);
    env.gain.linearRampToValueAtTime(0.42, s.t + 0.18);
    env.gain.exponentialRampToValueAtTime(0.0001, s.t + 1.3);

    src.connect(bp);
    bp.connect(env);
    env.connect(s.bus);
    src.start(s.t);
    src.stop(s.t + 1.35);
  }

  // Cheerful coin payout right after swirl starts
  playKalimba(88, s.t + 0.65, 0.22, 0.22, s.bus);
  playKalimba(95, s.t + 0.74, 0.32, 0.24, s.bus);
}

export function playAppraiseCutscene(): void {
  const s = sfxReady();
  if (!s) return;
  // Smooth velvet jazz swell + monocle glint
  for (const n of [57, 60, 64, 67, 71]) {
    playRhodes(n, s.t, 1.35, 0.13, s.bus);
  }
  playKalimba(95, s.t + 0.55, 0.5, 0.18, s.bus);
  playKalimba(99, s.t + 0.68, 0.55, 0.16, s.bus);
}

export function playAppraiseVerdict(score: number): void {
  const s = sfxReady();
  if (!s) return;
  if (score >= 80) {
    // Golden jazz major-9 triumph fanfare
    const notes = [60, 64, 67, 71, 74, 79];
    for (const [i, n] of notes.entries()) {
      playRhodes(n, s.t + i * 0.06, 0.95, 0.34, s.bus);
    }
    playKalimba(91, s.t + 0.35, 0.55, 0.42, s.bus);
  } else if (score >= 50) {
    // Polite warm salon chord
    for (const n of [60, 64, 67, 71]) {
      playRhodes(n, s.t, 0.75, 0.32, s.bus);
    }
  } else {
    // Classic comedic descending muted brass ("wah-wah-wah-waaaah")
    const wah: Array<[number, number, number]> = [
      [62, 0, 0.22],
      [61, 0.24, 0.22],
      [60, 0.48, 0.22],
      [59, 0.72, 0.58],
    ];
    for (const [midi, off, dur] of wah) {
      const osc = s.c.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(m2f(midi), s.t + off);
      if (off > 0.6) {
        osc.frequency.linearRampToValueAtTime(m2f(midi - 0.6), s.t + off + dur);
      }
      const lp = s.c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(640, s.t + off);
      const env = s.c.createGain();
      env.gain.setValueAtTime(0.0001, s.t + off);
      env.gain.linearRampToValueAtTime(0.16, s.t + off + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, s.t + off + dur);
      osc.connect(lp);
      lp.connect(env);
      env.connect(s.bus);
      osc.start(s.t + off);
      osc.stop(s.t + off + dur + 0.04);
    }
  }
}

export function playContainerSeal(): void {
  const s = sfxReady();
  if (!s) return;
  // Crisp vacuum jar air hiss + lock click
  if (noiseBuffer) {
    const src = s.c.createBufferSource();
    src.buffer = noiseBuffer;
    const hp = s.c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600;
    const env = s.c.createGain();
    env.gain.setValueAtTime(0.24, s.t);
    env.gain.exponentialRampToValueAtTime(0.0001, s.t + 0.24);
    src.connect(hp);
    hp.connect(env);
    env.connect(s.bus);
    src.start(s.t, 0, 0.28);
  }
  playRimshot(s.t + 0.16, 0.28, s.bus, 1120);
  playKalimba(84, s.t + 0.2, 0.25, 0.2, s.bus);
}
