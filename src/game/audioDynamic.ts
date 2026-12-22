export type AudioStemState = 'calm' | 'combat' | 'tension' | 'victory';

export interface AudioStemMix {
  padGain: number;
  arpGain: number;
  bassGain: number;
  leadGain: number;
  drumGain: number;
  accentGain: number;
  tensionPulseGain: number;
  lowpassHz: number;
}

export interface StemStateInput {
  gameState?: string;
  enemiesRemaining?: number;
  hasPendingSpawns?: boolean;
  bossActive?: boolean;
  bossEnraged?: boolean;
  playerHpRatio?: number;
  isVictory?: boolean;
}

export function computeStemState(input: StemStateInput): AudioStemState {
  const gs = input.gameState ?? 'TITLE_MENU';

  if (input.isVictory || gs === 'STAGE_CLEAR') {
    return 'victory';
  }

  if (gs === 'TITLE_MENU' || gs === 'PAUSED' || gs === 'LEVEL_UP_DRAFT') {
    return 'calm';
  }

  if (gs === 'GAME_OVER') {
    return 'calm';
  }

  const hp = typeof input.playerHpRatio === 'number' && Number.isFinite(input.playerHpRatio)
    ? input.playerHpRatio
    : 1;

  if (hp <= 0.3 || Boolean(input.bossEnraged)) {
    return 'tension';
  }

  const enemies = input.enemiesRemaining ?? 0;
  if (enemies <= 0 && !input.hasPendingSpawns && !input.bossActive) {
    return 'calm';
  }

  return 'combat';
}

const STEM_MIX_TABLE: Record<AudioStemState, AudioStemMix> = {
  calm: {
    padGain: 0.96,
    arpGain: 0.72,
    bassGain: 0.62,
    leadGain: 0.66,
    drumGain: 0.24,
    accentGain: 0.2,
    tensionPulseGain: 0,
    lowpassHz: 3200,
  },
  combat: {
    padGain: 1,
    arpGain: 1,
    bassGain: 1,
    leadGain: 1,
    drumGain: 1,
    accentGain: 1,
    tensionPulseGain: 0,
    lowpassHz: 14000,
  },
  tension: {
    padGain: 0.92,
    arpGain: 1.08,
    bassGain: 1.12,
    leadGain: 1.1,
    drumGain: 1.18,
    accentGain: 1.24,
    tensionPulseGain: 0.19,
    lowpassHz: 18500,
  },
  victory: {
    padGain: 1.15,
    arpGain: 1.05,
    bassGain: 0.78,
    leadGain: 1.08,
    drumGain: 0.42,
    accentGain: 0.65,
    tensionPulseGain: 0,
    lowpassHz: 16500,
  },
};

export function getStemMix(state: AudioStemState): AudioStemMix {
  return { ...STEM_MIX_TABLE[state] };
}

/** Shared master gain multiplier inside AudioEngine (matches Web Audio master node scaling). */
export const AUDIO_MASTER_GAIN_SCALE = 0.44;

/** Baseline BGM gain used by the cold-launch Splash Screen and normalized Main Menu. */
export const BGM_SPLASH_MENU_GAIN = 0.58;

/**
 * Resolves which stem mix drives audible gain/filter levels.
 * While `normalizeMenuToSplash` is true (Splash Screen and Main Menu), `'calm'`
 * holds the un-attenuated `'combat'` level so transitioning from Splash to Main Menu
 * produces zero perceptible drop in volume or brightness.
 */
export function resolveEffectiveStemState(
  state: AudioStemState,
  normalizeMenuToSplash = false,
): AudioStemState {
  if (normalizeMenuToSplash && state === 'calm') {
    return 'combat';
  }
  return state;
}

/** Maps a stem state to its unified Web Audio BGM gain target. */
export function resolveBgmStemGain(
  state: AudioStemState,
  normalizeMenuToSplash = false,
): number {
  const effective = resolveEffectiveStemState(state, normalizeMenuToSplash);
  if (effective === 'calm') return 0.4;
  if (effective === 'tension') return 0.64;
  if (effective === 'victory') return 0.5;
  return BGM_SPLASH_MENU_GAIN;
}

/**
 * Computes HTML5 `<audio>` element volume matching the Web Audio signal path so
 * attaching `MediaElementAudioSourceNode` on first user gesture causes 0 dB shift.
 */
export function resolveBgmElementVolume(opts: {
  stemGain: number;
  masterVolume: number;
  musicVolume: number;
  hasMediaSource: boolean;
}): number {
  if (opts.hasMediaSource) return 1;
  const master = clampVolume01(opts.masterVolume, 0.85);
  const music = clampVolume01(opts.musicVolume, 0.8);
  const stem = typeof opts.stemGain === 'number' && Number.isFinite(opts.stemGain)
    ? Math.max(0, Math.min(1, opts.stemGain))
    : BGM_SPLASH_MENU_GAIN;
  return Math.max(0, Math.min(1, stem * AUDIO_MASTER_GAIN_SCALE * master * music));
}

/**
 * Unity small-signal soft-clipper transfer function (`tanh(drive * x) / drive`).
 * Keeps quiet and nominal music levels at ~0 dB gain when MediaElementAudioSourceNode
 * attaches to the Web Audio master bus, while gently rounding hot peaks.
 */
export function resolveSoftClipSample(x: number, drive = 1.2): number {
  const safeDrive = Number.isFinite(drive) && drive > 0 ? drive : 1.2;
  const safeX = Number.isFinite(x) ? Math.max(-1, Math.min(1, x)) : 0;
  return Math.tanh(safeDrive * safeX) / safeDrive;
}

/**
 * Guards `fadeInBgm` so repeated `unlock()` calls on clicks/keypresses never slam
 * an already-playing track down to near-silence or restart a swell ramp.
 */
export function shouldTriggerBgmFadeIn(opts: {
  bgmPaused: boolean;
  bgmEnded: boolean;
  currentTime: number;
  isFadingOut: boolean;
  hasMediaSource: boolean;
  ctxState?: AudioContextState | null;
}): boolean {
  if (opts.hasMediaSource && opts.ctxState !== 'running') {
    return false;
  }
  if (opts.isFadingOut) {
    return true;
  }
  return opts.bgmPaused || opts.bgmEnded || opts.currentTime <= 0;
}

export function lerpStemMix(
  current: AudioStemMix,
  target: AudioStemMix,
  alpha: number,
): AudioStemMix {
  const t = Math.max(0, Math.min(1, alpha));
  const lerp = (a: number, b: number) => a + (b - a) * t;
  return {
    padGain: lerp(current.padGain, target.padGain),
    arpGain: lerp(current.arpGain, target.arpGain),
    bassGain: lerp(current.bassGain, target.bassGain),
    leadGain: lerp(current.leadGain, target.leadGain),
    drumGain: lerp(current.drumGain, target.drumGain),
    accentGain: lerp(current.accentGain, target.accentGain),
    tensionPulseGain: lerp(current.tensionPulseGain, target.tensionPulseGain),
    lowpassHz: lerp(current.lowpassHz, target.lowpassHz),
  };
}

/**
 * Equal-power crossfade curve so track & menu transitions keep perceived loudness steady.
 */
export function resolveCrossfadeGains(progress01: number): { fadeOut: number; fadeIn: number } {
  const t = Math.max(0, Math.min(1, progress01));
  const angle = t * Math.PI * 0.5;
  return {
    fadeOut: Math.cos(angle),
    fadeIn: Math.sin(angle),
  };
}

/** Clamps any audio level into [0, 1], falling back safely for NaN/non-finite inputs. */
export function clampVolume01(value: number | undefined, fallback = 0.85): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return Math.max(0, Math.min(1, fallback));
  }
  return Math.max(0, Math.min(1, value));
}

/** Computes effective SFX multiplier from global Master, global SFX, local clip gain, ducking, and mute. */
export function resolveScaledSfxGain(opts: {
  masterVolume?: number;
  sfxVolume?: number;
  localVolume?: number;
  duck?: number;
  muted?: boolean;
}): number {
  if (opts.muted) return 0;
  const master = clampVolume01(opts.masterVolume, 1);
  const sfx = clampVolume01(opts.sfxVolume, 1);
  const local = clampVolume01(opts.localVolume, 1);
  const duck = typeof opts.duck === 'number' && Number.isFinite(opts.duck)
    ? Math.max(0, Math.min(1.2, opts.duck))
    : 1;
  return Math.max(0, Math.min(1.2, master * sfx * local * duck));
}

export type VoiceArchetype =
  | 'hero'
  | 'heavy'
  | 'elder'
  | 'opera'
  | 'goblin'
  | 'cyber'
  | 'abyssal'
  | 'cheerful'
  | 'rival'
  | 'narrator';

export interface VoiceBlipSpec {
  archetype: VoiceArchetype;
  baseHz: number;
  pitchSpreadHz: number;
  pitchGlide: number;
  durationSec: number;
  gain: number;
  wave: OscillatorType;
  filterHz: number;
  syllableGapMs: number;
  cadenceSteps: number;
}

export const VOICE_BLIP_SPECS: Record<VoiceArchetype, VoiceBlipSpec> = {
  hero: {
    archetype: 'hero',
    baseHz: 460,
    pitchSpreadHz: 95,
    pitchGlide: 1.12,
    durationSec: 0.052,
    gain: 0.058,
    wave: 'square',
    filterHz: 2600,
    syllableGapMs: 56,
    cadenceSteps: 4,
  },
  heavy: {
    archetype: 'heavy',
    baseHz: 145,
    pitchSpreadHz: 40,
    pitchGlide: 0.88,
    durationSec: 0.078,
    gain: 0.082,
    wave: 'sawtooth',
    filterHz: 780,
    syllableGapMs: 78,
    cadenceSteps: 3,
  },
  elder: {
    archetype: 'elder',
    baseHz: 275,
    pitchSpreadHz: 52,
    pitchGlide: 0.96,
    durationSec: 0.068,
    gain: 0.066,
    wave: 'triangle',
    filterHz: 1300,
    syllableGapMs: 72,
    cadenceSteps: 4,
  },
  opera: {
    archetype: 'opera',
    baseHz: 690,
    pitchSpreadHz: 175,
    pitchGlide: 1.09,
    durationSec: 0.072,
    gain: 0.052,
    wave: 'sine',
    filterHz: 3400,
    syllableGapMs: 62,
    cadenceSteps: 5,
  },
  goblin: {
    archetype: 'goblin',
    baseHz: 565,
    pitchSpreadHz: 195,
    pitchGlide: 1.24,
    durationSec: 0.044,
    gain: 0.056,
    wave: 'square',
    filterHz: 2900,
    syllableGapMs: 46,
    cadenceSteps: 5,
  },
  cyber: {
    archetype: 'cyber',
    baseHz: 390,
    pitchSpreadHz: 140,
    pitchGlide: 1.0,
    durationSec: 0.048,
    gain: 0.055,
    wave: 'square',
    filterHz: 1850,
    syllableGapMs: 52,
    cadenceSteps: 4,
  },
  abyssal: {
    archetype: 'abyssal',
    baseHz: 178,
    pitchSpreadHz: 48,
    pitchGlide: 0.84,
    durationSec: 0.086,
    gain: 0.078,
    wave: 'sawtooth',
    filterHz: 920,
    syllableGapMs: 84,
    cadenceSteps: 3,
  },
  cheerful: {
    archetype: 'cheerful',
    baseHz: 540,
    pitchSpreadHz: 120,
    pitchGlide: 1.15,
    durationSec: 0.056,
    gain: 0.058,
    wave: 'triangle',
    filterHz: 2800,
    syllableGapMs: 58,
    cadenceSteps: 4,
  },
  rival: {
    archetype: 'rival',
    baseHz: 340,
    pitchSpreadHz: 105,
    pitchGlide: 0.92,
    durationSec: 0.054,
    gain: 0.06,
    wave: 'sawtooth',
    filterHz: 2100,
    syllableGapMs: 54,
    cadenceSteps: 4,
  },
  narrator: {
    archetype: 'narrator',
    baseHz: 430,
    pitchSpreadHz: 42,
    pitchGlide: 1.02,
    durationSec: 0.036,
    gain: 0.042,
    wave: 'triangle',
    filterHz: 2200,
    syllableGapMs: 52,
    cadenceSteps: 2,
  },
};

const KNOWN_ARCHETYPES = new Set<string>(Object.keys(VOICE_BLIP_SPECS));

export function isVoiceArchetype(value: string): value is VoiceArchetype {
  return KNOWN_ARCHETYPES.has(value);
}

export function inferVoiceArchetypeFromSpeaker(
  speaker: string,
  hintCategory?: string,
): VoiceArchetype {
  const s = speaker.trim().toLowerCase();
  const h = (hintCategory ?? '').trim().toLowerCase();

  if (isVoiceArchetype(s)) return s;

  if (
    !s ||
    s === 'bag' ||
    s === 'system' ||
    s === 'vector pc' ||
    s === 'item found' ||
    s === 'sign' ||
    s === 'info' ||
    s.includes('pc box') ||
    s.includes('mart')
  ) {
    return 'narrator';
  }

  if (s.includes('mom') || s.includes('nurse') || s.includes('joy') || s.includes('kirby') || s.includes('shoe0nhead')) {
    return 'cheerful';
  }
  if (s.includes('prof.') || s.includes('professor') || s.includes('elder') || s.includes('morpheus') || s.includes('guide') || s.includes('sensei') || s.includes('wisdom')) {
    return 'elder';
  }
  if (s.includes('ironmouse') || s.includes('opera') || s.includes('soprano') || s.includes('calliope') || s.includes('friede') || s.includes('lily') || s.includes('miku')) {
    return 'opera';
  }
  if (s.includes('rival') || s.includes('kai') || s.includes('vegeta') || s.includes('kaiba') || s.includes('zoro') || s.includes('sasuke') || s.includes('aizen') || s.includes('jinx') || s.includes('shadow')) {
    return 'rival';
  }
  if (s.includes('cartman') || s.includes('kyle') || s.includes('stan') || s.includes('kenny') || s.includes('strong bad') || s.includes('homestar') || s.includes('cheat') || s.includes('trogdor') || s.includes('goblin') || s.includes('filian') || s.includes('jerma')) {
    return 'goblin';
  }
  if (
    s.includes('cyber') ||
    s.includes('adam smasher') ||
    s.includes('smasher') ||
    s.includes('metal sonic') ||
    s.includes('eggman') ||
    s.includes('agent smith') ||
    s.includes('smith') ||
    s.includes('neo') ||
    s.includes('trinity') ||
    s.includes('master chief') ||
    s.includes('robo') ||
    s.includes('mech') ||
    s.includes('tron') ||
    s.includes('zentreya') ||
    s.includes('hex')
  ) {
    return 'cyber';
  }
  if (
    s.includes('bowser') ||
    s.includes('doom') ||
    s.includes('ganon') ||
    s.includes('kaido') ||
    s.includes('broly') ||
    s.includes('raam') ||
    s.includes('atriox') ||
    s.includes('titan') ||
    s.includes('golem') ||
    s.includes('kratos') ||
    s.includes('king k') ||
    s.includes('dedede') ||
    s.includes('thor')
  ) {
    return 'heavy';
  }
  if (
    s.includes('vaelor') ||
    s.includes('artorias') ||
    s.includes('malakor') ||
    s.includes('gael') ||
    s.includes('sukuna') ||
    s.includes('hades') ||
    s.includes('muzan') ||
    s.includes('sulyvahn') ||
    s.includes('nameless king') ||
    s.includes('reaper') ||
    s.includes('abyss') ||
    s.includes('demon') ||
    s.includes('hollow')
  ) {
    return 'abyssal';
  }

  if (h === 'dark_souls' || h === 'doom' || h === 'hollow_knight' || h === 'jujutsu_kaisen' || h === 'demon_slayer') {
    return 'abyssal';
  }
  if (h === 'south_park' || h === 'homestar_runner') {
    return 'goblin';
  }
  if (h === 'cyberpunk' || h === 'matrix' || h === 'xbox' || h === 'sega_genesis') {
    return 'cyber';
  }
  if (h === 'ironmouse' || h === 'gothic') {
    return 'opera';
  }
  if (h === 'nintendo') {
    return 'cheerful';
  }
  if (h === 'creator' || h === 'youtube') {
    return 'hero';
  }

  // Deterministic spread across expressive archetypes so unknown names stay varied.
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  const pool: VoiceArchetype[] = ['hero', 'rival', 'heavy', 'cheerful', 'cyber', 'elder'];
  return pool[hash % pool.length];
}

export interface SampledVoiceBlip {
  skip: boolean;
  freq: number;
  endFreq: number;
  dur: number;
  gain: number;
  wave: OscillatorType;
  filterHz: number;
}

export function sampleVoiceBlipNote(
  spec: VoiceBlipSpec,
  char: string | undefined,
  index: number,
): SampledVoiceBlip {
  if (char !== undefined && /[\s.,!?;:'"()\-–—[\]{}/]/.test(char)) {
    return {
      skip: true,
      freq: spec.baseHz,
      endFreq: spec.baseHz,
      dur: spec.durationSec,
      gain: 0,
      wave: spec.wave,
      filterHz: spec.filterHz,
    };
  }

  const code = char && char.length > 0 ? char.charCodeAt(0) : 65 + (index * 7);
  const seed = Math.abs(Math.sin(code * 12.9898 + index * 78.233));
  const offset = (seed - 0.5) * 2 * spec.pitchSpreadHz;
  const isVowel = char !== undefined && /[aeiouAEIOU]/.test(char);
  const vowelLift = isVowel ? 1.06 : 1.0;
  const freq = Math.max(70, Math.min(2400, (spec.baseHz + offset) * vowelLift));
  const endFreq = Math.max(60, Math.min(2600, freq * spec.pitchGlide));
  const gain = spec.gain * (isVowel ? 1.08 : 0.88);
  const dur = spec.durationSec * (isVowel ? 1.12 : 0.92);

  return {
    skip: false,
    freq,
    endFreq,
    dur,
    gain,
    wave: spec.wave,
    filterHz: spec.filterHz,
  };
}
