import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getAudioPrefs,
  playAf1Alarm,
  playAppraiseCutscene,
  playAppraiseVerdict,
  playCoins,
  playCongee,
  playContainerSeal,
  playError,
  playFlush,
  playHemorrhoidPain,
  playOrderFood,
  playPoopCutscene,
  playPushPulse,
  playRevealPop,
  playShopSwitch,
  playUiTap,
  playWardrobeBuy,
  playWardrobeEquip,
  setBgmEnabled,
  setBgmScene,
  setSfxEnabled,
} from '../soundEngine';

const makeStorage = () => {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
    clear: () => map.clear(),
  };
};

describe('soundEngine', () => {
  beforeEach(() => {
    vi.stubGlobal('window', {
      localStorage: makeStorage(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      setInterval: vi.fn(() => 1),
      clearInterval: vi.fn(),
    });
    setBgmEnabled(true);
    setSfxEnabled(true);
    setBgmScene('none');
  });

  it('defaults to BGM and SFX enabled and persists toggles cleanly', () => {
    expect(getAudioPrefs()).toEqual({ bgmEnabled: true, sfxEnabled: true });

    setBgmEnabled(false);
    expect(getAudioPrefs()).toEqual({ bgmEnabled: false, sfxEnabled: true });
    expect(JSON.parse(window.localStorage.getItem('poothebest_audio_prefs') ?? '{}')).toEqual({
      bgmEnabled: false,
      sfxEnabled: true,
    });

    setSfxEnabled(false);
    expect(getAudioPrefs()).toEqual({ bgmEnabled: false, sfxEnabled: false });

    setBgmEnabled(true);
    setSfxEnabled(true);
    expect(getAudioPrefs()).toEqual({ bgmEnabled: true, sfxEnabled: true });
  });

  it('transitions scenes and executes every SFX safely without AudioContext', () => {
    expect(() => setBgmScene('day')).not.toThrow();
    expect(() => setBgmScene('night')).not.toThrow();
    expect(() => setBgmScene('toilet')).not.toThrow();
    expect(() => setBgmScene('appraise')).not.toThrow();
    expect(() => setBgmScene('none')).not.toThrow();

    expect(() => playUiTap()).not.toThrow();
    expect(() => playShopSwitch()).not.toThrow();
    expect(() => playOrderFood()).not.toThrow();
    expect(() => playCongee()).not.toThrow();
    expect(() => playWardrobeEquip()).not.toThrow();
    expect(() => playWardrobeBuy()).not.toThrow();
    expect(() => playCoins()).not.toThrow();
    expect(() => playError()).not.toThrow();
    expect(() => playAf1Alarm()).not.toThrow();
    expect(() => playPoopCutscene()).not.toThrow();
    expect(() => playPushPulse('under')).not.toThrow();
    expect(() => playPushPulse('perfect')).not.toThrow();
    expect(() => playPushPulse('over')).not.toThrow();
    expect(() => playHemorrhoidPain()).not.toThrow();
    expect(() => playRevealPop()).not.toThrow();
    expect(() => playFlush()).not.toThrow();
    expect(() => playAppraiseCutscene()).not.toThrow();
    expect(() => playAppraiseVerdict(90)).not.toThrow();
    expect(() => playAppraiseVerdict(65)).not.toThrow();
    expect(() => playAppraiseVerdict(25)).not.toThrow();
    expect(() => playContainerSeal()).not.toThrow();
  });

  it('starts BGM loop automatically after async AudioContext.resume() resolves', async () => {
    const makeParam = () => ({
      value: 0,
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
      cancelScheduledValues: vi.fn(),
      setTargetAtTime: vi.fn(),
    });
    const makeNode = () => ({
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      gain: makeParam(),
      frequency: makeParam(),
      detune: makeParam(),
      Q: makeParam(),
      threshold: makeParam(),
      knee: makeParam(),
      ratio: makeParam(),
      attack: makeParam(),
      release: makeParam(),
      delayTime: makeParam(),
      type: '',
      buffer: null,
      loop: false,
    });

    const stateListeners: Array<() => void> = [];
    const mockCtx = {
      state: 'suspended' as 'suspended' | 'running',
      currentTime: 0,
      sampleRate: 44100,
      destination: {},
      createGain: vi.fn(() => makeNode()),
      createOscillator: vi.fn(() => makeNode()),
      createBiquadFilter: vi.fn(() => makeNode()),
      createDynamicsCompressor: vi.fn(() => makeNode()),
      createDelay: vi.fn(() => makeNode()),
      createBufferSource: vi.fn(() => makeNode()),
      createBuffer: vi.fn((_c: number, len: number) => ({
        getChannelData: () => new Float32Array(len),
      })),
      addEventListener: vi.fn((evt: string, fn: () => void) => {
        if (evt === 'statechange') stateListeners.push(fn);
      }),
      resume: vi.fn(async () => {
        await Promise.resolve();
        mockCtx.state = 'running';
        for (const fn of stateListeners) fn();
      }),
      suspend: vi.fn(async () => {
        mockCtx.state = 'suspended';
      }),
    };

    const setIntervalSpy = vi.fn(() => 42);
    const clearIntervalSpy = vi.fn();

    vi.resetModules();
    vi.stubGlobal('window', {
      localStorage: makeStorage(),
      AudioContext: class {
        constructor() {
          return mockCtx;
        }
      },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      setInterval: setIntervalSpy,
      clearInterval: clearIntervalSpy,
    });

    const mod = await import('../soundEngine');
    mod.setBgmScene('day');
    // Trigger context creation + async resume via first user SFX
    mod.playUiTap();
    await new Promise((r) => setTimeout(r, 15));

    expect(mockCtx.resume).toHaveBeenCalled();
    expect(setIntervalSpy).toHaveBeenCalledTimes(1);
    mod.setBgmScene('none');
    expect(clearIntervalSpy).toHaveBeenCalledWith(42);
  });
});
