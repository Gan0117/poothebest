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
});
