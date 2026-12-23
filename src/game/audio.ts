import {
  getTrackForTheme,
  getTracksForMusicTheme,
  getVectormonTownTrackRange,
  type ArcadeTrackDef,
  type MusicThemeId,
  type MusicVoiceProfile,
} from './musicTracks';
import { midiToHz } from './musicArrangements';
import type { ModeIntroAudioProfile } from './modeIntroLogic';
import {
  AUDIO_MASTER_GAIN_SCALE,
  VOICE_BLIP_SPECS,
  getStemMix,
  inferVoiceArchetypeFromSpeaker,
  lerpStemMix,
  resolveBgmElementVolume,
  resolveBgmStemGain,
  resolveCrossfadeGains,
  resolveEffectiveStemState,
  resolveSoftClipSample,
  sampleVoiceBlipNote,
  shouldTriggerBgmFadeIn,
  type AudioStemMix,
  type AudioStemState,
  type VoiceArchetype,
} from './audioDynamic';
import { getTransformAudioProfile } from './transformAudioProfile';
import {
  MusicResumeTracker,
  PickupPitchChainController,
  computeEqualPowerCrossfade,
} from '../sim/audioThrottle.ts';
import {
  buildBossFeintChord,
  buildBranchOverrideIntervals,
  buildPerplexityCritVoicing,
  computeCathedralDroneTargets,
  type CathedralDroneInput,
} from './latentDriftAudioParams.ts';
import type { PickupType } from './types';
import type { RangedWeaponId } from './weapons';

const ASSET_BASE = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

const BGM_TRACKS = [
  `${ASSET_BASE}assets/music/Game-Music-001_1ba3bbc7.mp3`,
  `${ASSET_BASE}assets/music/Game-Music-002_d50a59c2.mp3`,
  `${ASSET_BASE}assets/music/arcade-01-neon-brawler.mp3`,
  `${ASSET_BASE}assets/music/arcade-02-cyber-dojo.mp3`,
  `${ASSET_BASE}assets/music/arcade-03-boss-overdrive.mp3`,
  `${ASSET_BASE}assets/music/arcade-04-starlight-stage.mp3`,
  `${ASSET_BASE}assets/music/arcade-05-crimson-gauntlet.mp3`,
  `${ASSET_BASE}assets/music/arcade-06-hyper-combo.mp3`,
] as const;

export interface AudioTelemetry {
  left: number;
  right: number;
  bass: number;
  mid: number;
  treble: number;
  pulse: number;
  isLiveAudio: boolean;
}

export type UiSoundId =
  | 'focus'
  | 'confirm'
  | 'back'
  | 'tab'
  | 'toggle_on'
  | 'toggle_off'
  | 'page';

const UI_SOUND_COOLDOWN_MS: Record<UiSoundId, number> = {
  focus: 52,
  confirm: 68,
  back: 68,
  tab: 58,
  toggle_on: 55,
  toggle_off: 55,
  page: 82,
};

const UI_FOCUS_BLOOPS = [1, 1.1225, 1.2599, 1.1225] as const;

const TRACK_CROSSFADE_OUT_MS = 180;
const TRACK_CROSSFADE_IN_MS = 850;
const BGM_INITIAL_FADE_IN_MS = 650;
const BOSS_CROSSFADE_OUT_MS = 150;
const BOSS_CROSSFADE_IN_MS = 680;

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private sfxPickups: GainNode | null = null;
  private sfxCombat: GainNode | null = null;
  private sfxSpatial: GainNode | null = null;
  private uiBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private musicReverbSend: GainNode | null = null;
  private musicReverbNode: ConvolverNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBins: Uint8Array<ArrayBuffer> | null = null;
  private bgmSource: MediaElementAudioSourceNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private masterVolume = 0.85;
  private musicVolume = 0.8;
  private sfxVolume = 0.85;
  private modeSfxDuck = 1.0;
  private destroyed = false;
  private visualPulse = 0;
  private lastTelemetryTime = 0;
  private pausedMuffle = false;
  private readonly pickupThrottle = new PickupPitchChainController();
  private readonly musicResume = new MusicResumeTracker();

  private bgm: HTMLAudioElement | null = null;
  private bgmGain: GainNode | null = null;
  private bgmFadeTimer: number | null = null;
  private bgmFadingOut = false;
  private bgmQueue: number[] = [];
  private bgmErrorStreak = 0;
  private visibilityListenerAttached = false;

  // Dynamic Procedural Soundtrack state
  private musicTheme: MusicThemeId = 'arcade';
  private musicTrackIndex = 0;
  private symphonicFloor = 1;
  private symphonicTimer: number | null = null;
  private symphonicStep = 0;
  private symphonicLoopCycles = 0;
  private symphonicBus: GainNode | null = null;
  private stemFilter: BiquadFilterNode | null = null;
  private normalizeMenuToSplash = true;
  private stemState: AudioStemState = 'calm';
  private stemMix: AudioStemMix = getStemMix(resolveEffectiveStemState('calm', true));
  private crossfadeTimer: number | null = null;
  private crossfadeToken = 0;
  private pendingBossThemeId: string | null | undefined = undefined;
  private lastVoiceBlipMs = 0;
  private lastUiSoundMs: Partial<Record<UiSoundId, number>> = {};
  private uiFocusStep = 0;
  private lastUiFocusMs = 0;
  private driveCurve: Float32Array<ArrayBuffer> | null = null;
  private bossThemeOverride: ArcadeTrackDef | null = null;
  private menuMusicLocked = false;
  private vectormonTownScope: number | null = null;
  private cathedralDrone: {
    subOsc: OscillatorNode;
    padOsc: OscillatorNode;
    fifthOsc: OscillatorNode;
    fifthGain: GainNode;
    filter: BiquadFilterNode;
    gain: GainNode;
  } | null = null;
  private cathedralDroneStopTimer: number | null = null;

  constructor(
    initialMuted = false,
    initialVolumes?: { masterVolume?: number; musicVolume?: number; sfxVolume?: number },
  ) {
    this.muted = initialMuted;
    if (typeof initialVolumes?.masterVolume === 'number' && Number.isFinite(initialVolumes.masterVolume)) {
      this.masterVolume = Math.max(0, Math.min(1, initialVolumes.masterVolume));
    }
    if (typeof initialVolumes?.musicVolume === 'number' && Number.isFinite(initialVolumes.musicVolume)) {
      this.musicVolume = Math.max(0, Math.min(1, initialVolumes.musicVolume));
    }
    if (typeof initialVolumes?.sfxVolume === 'number' && Number.isFinite(initialVolumes.sfxVolume)) {
      this.sfxVolume = Math.max(0, Math.min(1, initialVolumes.sfxVolume));
    }
  }

  private getEffectiveMasterGain(): number {
    return this.muted ? 0 : this.masterVolume * AUDIO_MASTER_GAIN_SCALE;
  }

  private getEffectiveMusicBusGain(): number {
    return this.musicVolume;
  }

  private getEffectiveSfxBusGain(): number {
    return this.sfxVolume * this.modeSfxDuck;
  }

  private getEffectiveMixStemState(): AudioStemState {
    return resolveEffectiveStemState(this.stemState, this.normalizeMenuToSplash);
  }

  private getTargetBgmGain(): number {
    return resolveBgmStemGain(this.stemState, this.normalizeMenuToSplash);
  }

  private getEffectiveBgmElementVolume(): number {
    return resolveBgmElementVolume({
      stemGain: this.getTargetBgmGain(),
      masterVolume: this.masterVolume,
      musicVolume: this.musicVolume,
      hasMediaSource: Boolean(this.bgmSource),
    });
  }

  private applyBusGains(rampSec = 0.02): void {
    const safeRamp = Math.max(0.008, rampSec);
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.master) {
        this.master.gain.setTargetAtTime(this.getEffectiveMasterGain(), now, safeRamp);
      }
      if (this.musicBus) {
        this.musicBus.gain.setTargetAtTime(this.getEffectiveMusicBusGain(), now, safeRamp);
      }
      if (this.sfxBus) {
        this.sfxBus.gain.setTargetAtTime(this.getEffectiveSfxBusGain(), now, safeRamp);
      }
    }
    if (this.bgm && !this.bgmSource) {
      this.bgm.volume = this.getEffectiveBgmElementVolume();
    }
  }

  private handleVisibilityChange = (): void => {
    if (this.destroyed || this.muted || typeof document === 'undefined' || document.hidden) return;
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    this.ensureActiveMusicPlaying();
  };

  private ensureActiveMusicPlaying(): void {
    if (this.destroyed || this.muted) return;
    if (this.musicTheme !== 'arcade' || this.bossThemeOverride) {
      if (this.symphonicTimer === null) {
        this.startSymphonicLoop();
      }
      return;
    }
    const bgm = this.ensureBgm();
    if (bgm && bgm.paused) {
      bgm.muted = false;
      const p = bgm.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    }
  }

  private pickNextTrackIndex(): number {
    if (this.bgmQueue.length === 0) {
      this.bgmQueue = BGM_TRACKS.map((_, i) => i);
      for (let i = this.bgmQueue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = this.bgmQueue[i];
        this.bgmQueue[i] = this.bgmQueue[j];
        this.bgmQueue[j] = tmp;
      }
    }
    return this.bgmQueue.shift() ?? 0;
  }

  private handleBgmEnded = (): void => {
    if (this.destroyed || !this.bgm) return;
    if (this.musicTheme !== 'arcade' || this.bossThemeOverride) return;
    this.bgmErrorStreak = 0;
    const nextIdx = this.pickNextTrackIndex();
    this.bgm.src = BGM_TRACKS[nextIdx];
    this.bgm.currentTime = 0;
    if (!this.muted) {
      const playPromise = this.bgm.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    }
  };

  private handleBgmError = (): void => {
    if (this.destroyed || this.muted) return;
    if (this.musicTheme !== 'arcade' || this.bossThemeOverride) return;
    this.bgmErrorStreak += 1;
    if (this.bgmErrorStreak < BGM_TRACKS.length && this.bgm) {
      const nextIdx = this.pickNextTrackIndex();
      this.bgm.src = BGM_TRACKS[nextIdx];
      this.bgm.currentTime = 0;
      const p = this.bgm.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
      return;
    }
    // If all MP3 assets fail to load, fall back cleanly to procedural arcade rock so music never stops
    this.bgmErrorStreak = 0;
    this.musicTheme = 'arcade_rock';
    this.startSymphonicLoop();
  };

  private ensureBgm(): HTMLAudioElement | null {
    if (this.destroyed || typeof Audio === 'undefined') return null;
    if (!this.bgm) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.loop = false;
      audio.volume = this.getEffectiveBgmElementVolume();
      audio.muted = this.muted;
      audio.src = BGM_TRACKS[this.pickNextTrackIndex()];
      audio.addEventListener('ended', this.handleBgmEnded);
      audio.addEventListener('error', this.handleBgmError);
      this.bgm = audio;
    }
    if (this.ctx && this.analyser && !this.bgmSource) {
      try {
        const src = this.ctx.createMediaElementSource(this.bgm);
        const bgmGain = this.ctx.createGain();
        bgmGain.gain.value = this.getTargetBgmGain();
        src.connect(bgmGain);
        bgmGain.connect(this.musicBus ?? this.master ?? this.analyser);
        this.bgm.volume = 1;
        this.bgmSource = src;
        this.bgmGain = bgmGain;
      } catch {
        // Fallback: HTMLAudioElement plays directly if media source already attached or unsupported
      }
    }
    return this.bgm;
  }

  private clearBgmFadeTimer(): void {
    if (this.bgmFadeTimer !== null) {
      window.clearTimeout(this.bgmFadeTimer);
      window.clearInterval(this.bgmFadeTimer);
      this.bgmFadeTimer = null;
    }
  }

  private fadeOutBgmAndPause(durationMs = 180): void {
    const bgm = this.bgm;
    if (!bgm || bgm.paused) {
      this.bgmFadingOut = false;
      return;
    }
    this.clearBgmFadeTimer();
    this.bgmFadingOut = true;
    if (this.bgmGain && this.ctx && this.ctx.state === 'running') {
      const now = this.ctx.currentTime;
      const durSec = Math.max(0.05, durationMs / 1000);
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setValueAtTime(this.bgmGain.gain.value, now);
      this.bgmGain.gain.linearRampToValueAtTime(0.0001, now + durSec);
      this.bgmFadeTimer = window.setTimeout(() => {
        this.bgmFadeTimer = null;
        this.bgmFadingOut = false;
        if (this.bgm && (this.musicTheme !== 'arcade' || this.bossThemeOverride || this.muted)) {
          this.bgm.pause();
        }
      }, durationMs + 20) as unknown as number;
      return;
    }
    const startVol = bgm.volume;
    const start = performance.now();
    this.bgmFadeTimer = window.setInterval(() => {
      const progress = Math.min(1, (performance.now() - start) / durationMs);
      const { fadeOut } = resolveCrossfadeGains(progress);
      if (this.bgm) this.bgm.volume = Math.max(0, startVol * fadeOut);
      if (progress >= 1) {
        this.clearBgmFadeTimer();
        this.bgmFadingOut = false;
        if (this.bgm && (this.musicTheme !== 'arcade' || this.bossThemeOverride || this.muted)) {
          this.bgm.pause();
        }
      }
    }, 18);
  }

  private fadeInBgm(durationMs = BGM_INITIAL_FADE_IN_MS, forceFromZero = false): void {
    const bgm = this.bgm;
    if (!bgm || this.muted) return;
    this.clearBgmFadeTimer();
    this.bgmFadingOut = false;
    const targetGain = this.getTargetBgmGain();
    if (this.bgmGain && this.ctx) {
      bgm.volume = 1;
      if (this.ctx.state === 'running') {
        const now = this.ctx.currentTime;
        const curGain = this.bgmGain.gain.value;
        const startGain = forceFromZero ? 0.0008 : Math.max(0.0008, curGain);
        this.bgmGain.gain.cancelScheduledValues(now);
        if (forceFromZero || curGain < targetGain * 0.96) {
          const durSec = Math.max(0.08, durationMs / 1000);
          this.bgmGain.gain.setValueAtTime(startGain, now);
          // Smooth two-segment ease-in (gentle bloom without abrupt jump)
          this.bgmGain.gain.linearRampToValueAtTime(
            targetGain * 0.42,
            now + durSec * 0.36,
          );
          this.bgmGain.gain.linearRampToValueAtTime(targetGain, now + durSec);
        } else {
          this.bgmGain.gain.setValueAtTime(targetGain, now);
        }
        return;
      }
      // Hold bgmGain and HTML5 element volume steady while AudioContext resumes so there is no dip or jump
      this.bgmGain.gain.value = targetGain;
      return;
    }
    const targetVol = this.getEffectiveBgmElementVolume();
    if (this.bgmSource) {
      bgm.volume = 1;
      return;
    }
    const startVol = forceFromZero
      ? 0.01
      : bgm.volume > 0.02 && bgm.volume < targetVol
        ? bgm.volume
        : targetVol;
    if (!forceFromZero && startVol >= targetVol * 0.96 && !bgm.paused && bgm.currentTime > 0) {
      bgm.volume = targetVol;
      return;
    }
    const start = performance.now();
    const initialVol = forceFromZero
      ? 0.01
      : bgm.paused || bgm.currentTime <= 0
        ? 0.01
        : Math.max(0.01, startVol);
    bgm.volume = initialVol;
    if (!forceFromZero && initialVol >= targetVol * 0.98) {
      return;
    }
    this.bgmFadeTimer = window.setInterval(() => {
      const progress = Math.min(1, (performance.now() - start) / durationMs);
      const { fadeIn } = resolveCrossfadeGains(progress);
      if (this.bgm) {
        const dest = this.getEffectiveBgmElementVolume();
        this.bgm.volume = Math.max(0, Math.min(dest, initialVol + (dest - initialVol) * fadeIn));
      }
      if (progress >= 1) {
        this.clearBgmFadeTimer();
      }
    }, 18);
  }

  private fadeInSymphonicBus(inMs = TRACK_CROSSFADE_IN_MS, startFromNearZero = true): void {
    const bus = this.symphonicBus;
    const ctx = this.ctx;
    if (!bus || !ctx || ctx.state !== 'running' || this.muted) return;
    const now = ctx.currentTime;
    const durSec = Math.max(0.08, inMs / 1000);
    const startGain = startFromNearZero ? 0.001 : Math.max(0.001, Math.min(0.72, bus.gain.value));
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(startGain, now);
    bus.gain.linearRampToValueAtTime(0.32, now + durSec * 0.38);
    bus.gain.linearRampToValueAtTime(0.72, now + durSec);
  }

  private crossfadeSymphonicSwitch(
    swapFn: () => void,
    outMs = TRACK_CROSSFADE_OUT_MS,
    inMs = TRACK_CROSSFADE_IN_MS,
  ): void {
    const token = ++this.crossfadeToken;
    if (this.crossfadeTimer !== null) {
      window.clearTimeout(this.crossfadeTimer);
      this.crossfadeTimer = null;
    }
    const bus = this.symphonicBus;
    const ctx = this.ctx;
    if (!bus || !ctx || ctx.state !== 'running' || this.muted || this.symphonicTimer === null) {
      swapFn();
      this.fadeInSymphonicBus(inMs, true);
      return;
    }
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(Math.max(0.001, bus.gain.value), now);
    bus.gain.linearRampToValueAtTime(0.001, now + Math.max(0.05, outMs / 1000));
    this.crossfadeTimer = window.setTimeout(() => {
      this.crossfadeTimer = null;
      if (this.destroyed || token !== this.crossfadeToken) return;
      this.pendingBossThemeId = undefined;
      swapFn();
      if (this.musicTheme !== 'arcade' || this.bossThemeOverride) {
        this.fadeInSymphonicBus(inMs, true);
      }
    }, outMs);
  }

  private syncStemOutputs(rampSec = 0.18): void {
    const effectiveState = this.getEffectiveMixStemState();
    const targetMix = getStemMix(effectiveState);
    if (!this.ctx) {
      this.stemMix = targetMix;
    }
    if (this.stemFilter && this.ctx && !this.pausedMuffle) {
      if (this.ctx.state === 'running') {
        this.stemFilter.frequency.setTargetAtTime(targetMix.lowpassHz, this.ctx.currentTime, rampSec);
      } else {
        this.stemFilter.frequency.value = targetMix.lowpassHz;
      }
    }
    if (this.bgmGain && this.ctx && this.musicTheme === 'arcade' && !this.bossThemeOverride) {
      const targetGain = this.getTargetBgmGain();
      if (this.ctx.state === 'running') {
        this.bgmGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, Math.max(0.18, rampSec));
      } else {
        this.bgmGain.gain.value = targetGain;
      }
    }
    if (this.bgm && !this.bgmSource) {
      this.bgm.volume = this.getEffectiveBgmElementVolume();
    }
  }

  /**
   * Keeps the Main Menu music level and low-pass brightness normalized to the
   * cold-launch Splash Screen level while `TITLE_MENU` is active.
   */
  public setSplashMenuNormalization(enabled: boolean): void {
    if (this.normalizeMenuToSplash === enabled) return;
    this.normalizeMenuToSplash = enabled;
    this.syncStemOutputs(0.18);
  }

  public setAudioStemState(state: AudioStemState): void {
    if (this.stemState === state) return;
    this.stemState = state;
    this.syncStemOutputs(0.18);
  }

  public getAudioStemState(): AudioStemState {
    return this.stemState;
  }

  /** Smoothly ramp an individual sub-bus (`sfx`, `sfxPickups`, `sfxCombat`, `sfxSpatial`, `ui`, `music`, `ambience`). */
  public setBusVolume(
    bus: 'sfx' | 'sfxPickups' | 'sfxCombat' | 'sfxSpatial' | 'ui' | 'music' | 'ambience',
    volume01: number,
    rampSec = 0.03,
  ): void {
    const map = {
      sfx: this.sfxBus,
      sfxPickups: this.sfxPickups,
      sfxCombat: this.sfxCombat,
      sfxSpatial: this.sfxSpatial,
      ui: this.uiBus,
      music: this.musicBus,
      ambience: this.ambienceBus,
    };
    const node = map[bus];
    if (!node || !this.ctx) return;
    const clamped = Math.max(0, Math.min(1, Number.isFinite(volume01) ? volume01 : 1));
    const now = this.ctx.currentTime;
    node.gain.cancelScheduledValues(now);
    node.gain.setValueAtTime(node.gain.value, now);
    node.gain.linearRampToValueAtTime(clamped, now + Math.max(0.005, rampSec));
  }

  /** Muffle the music stem low-pass filter (`20000 Hz` ↔ `1050 Hz`) during pause/dialog menus. */
  public setPausedMuffle(paused: boolean): void {
    this.pausedMuffle = paused;
    if (!this.stemFilter || !this.ctx || this.ctx.state !== 'running') return;
    const targetHz = paused ? 1050 : Math.max(getStemMix(this.getEffectiveMixStemState()).lowpassHz, 20000);
    this.stemFilter.frequency.setTargetAtTime(targetHz, this.ctx.currentTime, 0.12);
  }

  public saveExplorationOffset(trackId: string, offsetSec: number, loopDurationSec?: number): void {
    this.musicResume.saveOffset(trackId, offsetSec, loopDurationSec);
  }

  public getExplorationResumeOffset(trackId: string): number {
    return this.musicResume.getResumeOffset(trackId);
  }

  public getEqualPowerCrossfadeGains(t: number): { a: number; b: number } {
    return computeEqualPowerCrossfade(t);
  }

  private startOrResumeBgm(forceFadeIn = false, fadeInMs = BGM_INITIAL_FADE_IN_MS): void {
    if (this.destroyed || this.muted) return;
    if (this.musicTheme !== 'arcade' || this.bossThemeOverride) {
      this.fadeOutBgmAndPause(TRACK_CROSSFADE_OUT_MS);
      this.startSymphonicLoop();
      return;
    }
    this.stopSymphonicLoop();
    const bgm = this.ensureBgm();
    if (!bgm) return;
    const wasPaused = bgm.paused;
    const wasEnded = bgm.ended;
    const shouldFade =
      forceFadeIn ||
      shouldTriggerBgmFadeIn({
        bgmPaused: wasPaused,
        bgmEnded: wasEnded,
        currentTime: bgm.currentTime,
        isFadingOut: this.bgmFadingOut,
        hasMediaSource: Boolean(this.bgmSource),
        ctxState: this.ctx?.state ?? null,
      });
    bgm.muted = false;
    if (this.bgmFadingOut) {
      this.clearBgmFadeTimer();
      this.bgmFadingOut = false;
    }
    if (wasPaused) {
      const playPromise = bgm.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    }
    if (shouldFade) {
      this.fadeInBgm(fadeInMs, forceFadeIn);
    } else if (this.bgmGain && this.ctx) {
      const targetGain = this.getTargetBgmGain();
      if (this.ctx.state !== 'running') {
        this.bgmGain.gain.value = targetGain;
      }
      bgm.volume = 1;
    } else if (!this.bgmSource) {
      bgm.volume = this.getEffectiveBgmElementVolume();
    }
  }

  public getMusicTheme(): MusicThemeId {
    return this.musicTheme;
  }

  public setBossThemeOverride(track: ArcadeTrackDef | null): void {
    const nextId = track?.id ?? null;
    const effectiveCurrentId =
      this.pendingBossThemeId !== undefined
        ? this.pendingBossThemeId
        : (this.bossThemeOverride?.id ?? null);
    if (effectiveCurrentId === nextId) {
      // Ensure music didn't silently stall even if the same track ID is requested
      if (!this.muted && this.ctx) {
        this.ensureActiveMusicPlaying();
      }
      return;
    }
    this.pendingBossThemeId = nextId;
    const apply = () => {
      this.pendingBossThemeId = undefined;
      this.bossThemeOverride = track;
      this.symphonicStep = 0;
      this.symphonicLoopCycles = 0;
      if (track) {
        if (this.stemState === 'calm') {
          this.setAudioStemState('combat');
        }
        this.fadeOutBgmAndPause(BOSS_CROSSFADE_OUT_MS);
        if (!this.muted && this.ctx) {
          this.startSymphonicLoop();
        }
      } else if (this.musicTheme === 'arcade') {
        this.stopSymphonicLoop();
        if (!this.muted && this.ctx) {
          this.startOrResumeBgm(true, TRACK_CROSSFADE_IN_MS);
        }
      } else if (!this.muted && this.ctx) {
        this.startSymphonicLoop();
      }
    };
    if (track || this.musicTheme !== 'arcade') {
      this.crossfadeSymphonicSwitch(apply, BOSS_CROSSFADE_OUT_MS, BOSS_CROSSFADE_IN_MS);
    } else {
      if (this.crossfadeTimer !== null) {
        window.clearTimeout(this.crossfadeTimer);
        this.crossfadeTimer = null;
      }
      this.crossfadeToken += 1;
      apply();
    }
  }

  public setMusicTheme(
    theme: MusicThemeId,
    floor = 1,
    trackIndex?: number,
    lockFirstTrack = false,
  ): void {
    const prevTheme = this.musicTheme;
    const prevTrack = this.musicTrackIndex;
    const nextTrack =
      typeof trackIndex === 'number' && Number.isFinite(trackIndex)
        ? Math.max(0, Math.floor(trackIndex))
        : this.musicTrackIndex;
    const changed = prevTheme !== theme || prevTrack !== nextTrack;
    this.symphonicFloor = Math.max(1, Math.min(30, floor));
    this.menuMusicLocked = lockFirstTrack;

    const apply = () => {
      this.musicTheme = theme;
      this.musicTrackIndex = nextTrack;
      if (theme !== 'arcade' || this.bossThemeOverride) {
        this.fadeOutBgmAndPause(TRACK_CROSSFADE_OUT_MS);
        if (changed) {
          this.symphonicStep = 0;
          this.symphonicLoopCycles = 0;
        }
        if (!this.muted && this.ctx) {
          this.startSymphonicLoop();
        }
      } else {
        this.stopSymphonicLoop();
        if (!this.muted && this.ctx) {
          this.startOrResumeBgm(changed, TRACK_CROSSFADE_IN_MS);
        }
      }
    };

    if (changed && !this.bossThemeOverride && (theme !== 'arcade' || prevTheme !== 'arcade')) {
      this.crossfadeSymphonicSwitch(apply, TRACK_CROSSFADE_OUT_MS, TRACK_CROSSFADE_IN_MS);
    } else {
      apply();
    }
  }

  public getMusicTrackIndex(): number {
    return this.musicTrackIndex;
  }

  public unlockMenuMusic(): void {
    this.menuMusicLocked = false;
  }

  public playArcadeTrackAtIndex(index: number): string {
    const safeIdx = ((Math.floor(index) % BGM_TRACKS.length) + BGM_TRACKS.length) % BGM_TRACKS.length;
    const startArcade = () => {
      this.musicTheme = 'arcade';
      this.musicTrackIndex = safeIdx;
      this.bossThemeOverride = null;
      this.menuMusicLocked = false;
      this.stopSymphonicLoop();
      const audio = this.ensureBgm();
      if (audio) {
        // Silence immediately before swapping src so the incoming track blooms smoothly
        if (this.bgmGain && this.ctx && this.ctx.state === 'running') {
          const now = this.ctx.currentTime;
          this.bgmGain.gain.cancelScheduledValues(now);
          this.bgmGain.gain.setValueAtTime(0.0008, now);
        } else if (!this.bgmSource) {
          audio.volume = 0.01;
        }
        audio.src = BGM_TRACKS[safeIdx];
        audio.currentTime = 0;
        if (!this.muted) {
          const playPromise = audio.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {});
          }
          this.fadeInBgm(TRACK_CROSSFADE_IN_MS, true);
        }
      }
    };
    const wasSynthActive = this.symphonicTimer !== null && !this.muted;
    if (wasSynthActive) {
      this.crossfadeSymphonicSwitch(startArcade, TRACK_CROSSFADE_OUT_MS, TRACK_CROSSFADE_IN_MS);
      // Pre-update metadata so synchronous title return matches the requested track
      this.musicTheme = 'arcade';
      this.musicTrackIndex = safeIdx;
      this.bossThemeOverride = null;
    } else {
      startArcade();
    }
    return this.getCurrentTrackTitle();
  }

  public setMusicTrackIndex(trackIndex: number): string {
    this.musicTrackIndex = Math.max(0, Math.floor(trackIndex));
    this.symphonicStep = 0;
    this.symphonicLoopCycles = 0;
    return this.getCurrentTrackTitle();
  }

  private pickRandomDifferentTrackIndex(len: number, currentIdx: number): number {
    if (len <= 1) return 0;
    const safeCur = ((Math.floor(currentIdx) % len) + len) % len;
    const offset = 1 + Math.floor(Math.random() * (len - 1));
    return (safeCur + offset) % len;
  }

  public setVectormonTownScope(townIndex: number | null): void {
    this.vectormonTownScope =
      typeof townIndex === 'number' && Number.isFinite(townIndex)
        ? Math.max(1, Math.min(10, Math.floor(townIndex)))
        : null;
  }

  public nextMusicTrack(): string {
    if (this.bossThemeOverride) {
      return this.getCurrentTrackTitle();
    }
    if (this.musicTheme === 'arcade') {
      if (this.bgm) {
        const nextIdx = this.pickNextTrackIndex();
        this.bgm.src = BGM_TRACKS[nextIdx];
        this.bgm.currentTime = 0;
        if (!this.muted) {
          void this.bgm.play().catch(() => {});
        }
      }
      return this.getCurrentTrackTitle();
    }
    if (this.musicTheme === 'cyberpunk' && this.menuMusicLocked) {
      this.musicTrackIndex = 0;
      this.symphonicStep = 0;
      this.symphonicLoopCycles = 0;
      return this.getCurrentTrackTitle();
    }
    if (this.musicTheme === 'vectormon' && this.vectormonTownScope !== null && !this.menuMusicLocked) {
      const { start, end } = getVectormonTownTrackRange(this.vectormonTownScope);
      if (this.musicTrackIndex < start || this.musicTrackIndex >= end) {
        this.musicTrackIndex = start;
      } else {
        this.musicTrackIndex = start + ((this.musicTrackIndex - start + 1) % (end - start));
      }
      this.symphonicStep = 0;
      this.symphonicLoopCycles = 0;
      return this.getCurrentTrackTitle();
    }
    const bank = getTracksForMusicTheme(this.musicTheme);
    if (
      (this.musicTheme === 'cyberpunk' ||
        this.musicTheme === 'dragon_ball' ||
        this.musicTheme === 'south_park' ||
        this.musicTheme === 'latent_drift') &&
      !this.menuMusicLocked &&
      bank.length > 1
    ) {
      this.musicTrackIndex = this.pickRandomDifferentTrackIndex(bank.length, this.musicTrackIndex);
    } else {
      this.musicTrackIndex = (this.musicTrackIndex + 1) % Math.max(1, bank.length);
    }
    this.symphonicStep = 0;
    this.symphonicLoopCycles = 0;
    return this.getCurrentTrackTitle();
  }

  public getCurrentTrackTitle(): string {
    if (this.bossThemeOverride) {
      return `BOSS OST · ${this.bossThemeOverride.title}`;
    }
    if (this.musicTheme === 'arcade') {
      const src = this.bgm?.src ?? '';
      if (src.includes('Game-Music-001')) return 'Arcade · Game Music 001';
      if (src.includes('Game-Music-002')) return 'Arcade · Game Music 002';
      if (src.includes('arcade-01')) return 'Arcade · Neon Brawler';
      if (src.includes('arcade-02')) return 'Arcade · Cyber Dojo';
      if (src.includes('arcade-03')) return 'Arcade · Boss Overdrive';
      if (src.includes('arcade-04')) return 'Arcade · Starlight Stage';
      if (src.includes('arcade-05')) return 'Arcade · Crimson Gauntlet';
      if (src.includes('arcade-06')) return 'Arcade · Hyper Combo';
      return 'Arcade · Game Music 001';
    }
    return getTrackForTheme(this.musicTheme, this.musicTrackIndex).title;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyBusGains(0.015);
    if (this.bgm) {
      this.bgm.muted = muted;
      if (muted) {
        this.bgm.pause();
      }
    }
    if (muted) {
      this.stopSymphonicLoop();
      this.stopCathedralDrone();
    } else {
      this.unlock();
      this.ensureActiveMusicPlaying();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMasterVolume(volume01: number): void {
    if (!Number.isFinite(volume01)) return;
    this.masterVolume = Math.max(0, Math.min(1, volume01));
    this.applyBusGains(0.02);
  }

  public setMusicVolume(volume01: number): void {
    if (!Number.isFinite(volume01)) return;
    this.musicVolume = Math.max(0, Math.min(1, volume01));
    this.applyBusGains(0.02);
  }

  public setSfxVolume(volume01: number): void {
    if (!Number.isFinite(volume01)) return;
    this.sfxVolume = Math.max(0, Math.min(1, volume01));
    this.applyBusGains(0.02);
  }

  /** Temporary per-mode SFX ducking (e.g. calmer battle SFX in Vector Chess) without changing saved prefs. */
  public setSfxDuck(multiplier: number): void {
    if (!Number.isFinite(multiplier)) return;
    this.modeSfxDuck = Math.max(0, Math.min(1.2, multiplier));
    this.applyBusGains(0.03);
  }

  public getVolumeState(): {
    muted: boolean;
    masterVolume: number;
    musicVolume: number;
    sfxVolume: number;
  } {
    return {
      muted: this.muted,
      masterVolume: this.masterVolume,
      musicVolume: this.musicVolume,
      sfxVolume: this.sfxVolume,
    };
  }

  public unlock(): void {
    if (this.destroyed) return;
    if (!this.visibilityListenerAttached && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
      this.visibilityListenerAttached = true;
    }
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();

        // Warm analog tilt EQ kept strictly on the SFX bus so pre-mastered music stays 0 dB flat
        const sfxLowShelf = this.ctx.createBiquadFilter();
        sfxLowShelf.type = 'lowshelf';
        sfxLowShelf.frequency.value = 95;
        sfxLowShelf.gain.value = 1.8;

        const sfxHighShelf = this.ctx.createBiquadFilter();
        sfxHighShelf.type = 'highshelf';
        sfxHighShelf.frequency.value = 8200;
        sfxHighShelf.gain.value = 0.8;

        // 4x oversampled unity-gain tanh soft-clipper (0 dB small-signal boost, smooth peak protection)
        const clipper = this.ctx.createWaveShaper();
        const curveLen = 2048;
        const softCurve = new Float32Array(new ArrayBuffer(curveLen * 4));
        const drive = 1.2;
        for (let i = 0; i < curveLen; i++) {
          const x = (i * 2) / curveLen - 1;
          softCurve[i] = resolveSoftClipSample(x, drive);
        }
        clipper.curve = softCurve;
        clipper.oversample = '4x';

        // Brickwall safety limiter guarding against 0 dBFS spikes
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -12;
        comp.knee.value = 16;
        comp.ratio.value = 10;
        comp.attack.value = 0.002;
        comp.release.value = 0.14;

        const analyser = this.ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.72;
        this.analyser = analyser;
        this.freqBins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

        this.master = this.ctx.createGain();
        this.master.gain.value = this.getEffectiveMasterGain();
        this.master.connect(clipper);
        clipper.connect(analyser);
        analyser.connect(comp);
        comp.connect(this.ctx.destination);

        // Structured sub-bus topology: SFX gets subtle tilt EQ; music stays untouched & level-matched
        const makeBus = (gain: number, dest: AudioNode): GainNode => {
          const g = this.ctx!.createGain();
          g.gain.value = gain;
          g.connect(dest);
          return g;
        };
        sfxLowShelf.connect(sfxHighShelf);
        sfxHighShelf.connect(this.master);
        this.sfxBus = makeBus(this.getEffectiveSfxBusGain(), sfxLowShelf);
        this.sfxPickups = makeBus(0.92, this.sfxBus);
        this.sfxCombat = makeBus(1.0, this.sfxBus);
        this.sfxSpatial = makeBus(0.9, this.sfxBus);
        this.uiBus = makeBus(0.92, this.sfxBus);
        this.musicBus = makeBus(this.getEffectiveMusicBusGain(), this.master);
        this.ambienceBus = makeBus(0.75, this.sfxBus);

        // Shorter, cleaner stereo room impulse response (HF damped) to avoid muddy echo tails
        const sampleRate = this.ctx.sampleRate;
        const irDur = 1.1;
        const irLen = Math.floor(sampleRate * irDur);
        const irBuf = this.ctx.createBuffer(2, irLen, sampleRate);
        const irL = irBuf.getChannelData(0);
        const irR = irBuf.getChannelData(1);
        const alpha = 1.0 - Math.exp((-2.0 * Math.PI * 2800) / sampleRate);
        let bL = 0;
        let bR = 0;
        for (let i = 0; i < irLen; i++) {
          const env = Math.pow(1.0 - i / irLen, 3.6);
          const wL = (Math.random() * 2 - 1) * env;
          const wR = (Math.random() * 2 - 1) * env;
          bL += alpha * (wL - bL);
          bR += alpha * (wR - bR);
          irL[i] = bL;
          irR[i] = bR;
        }
        const convolver = this.ctx.createConvolver();
        convolver.normalize = false;
        convolver.buffer = irBuf;
        const reverbSend = this.ctx.createGain();
        reverbSend.gain.value = 0.12;
        reverbSend.connect(convolver);
        convolver.connect(this.sfxBus);
        this.reverbNode = convolver;
        this.reverbSend = reverbSend;

        // Separate music reverb send routed to musicBus so Music/SFX sliders stay independent
        const musicConvolver = this.ctx.createConvolver();
        musicConvolver.normalize = false;
        musicConvolver.buffer = irBuf;
        const musicReverbSend = this.ctx.createGain();
        musicReverbSend.gain.value = 0.14;
        musicReverbSend.connect(musicConvolver);
        musicConvolver.connect(this.musicBus);
        this.musicReverbNode = musicConvolver;
        this.musicReverbSend = musicReverbSend;

        const len = Math.floor(sampleRate * 0.45);
        const buffer = this.ctx.createBuffer(1, len, sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    this.startOrResumeBgm();
  }

  public triggerVisualPulse(strength: number): void {
    this.visualPulse = Math.min(1.4, Math.max(this.visualPulse, strength));
  }

  public getAudioTelemetry(nowMs = performance.now()): AudioTelemetry {
    const dt = this.lastTelemetryTime > 0 ? Math.min(0.1, (nowMs - this.lastTelemetryTime) / 1000) : 0.016;
    this.lastTelemetryTime = nowMs;
    this.visualPulse = Math.max(0, this.visualPulse - dt * 2.6);

    const t = nowMs * 0.001;
    const ambientBass = Math.max(0, 0.22 + 0.16 * Math.sin(t * 2.9) + 0.08 * Math.sin(t * 6.3));
    const ambientMid = Math.max(0, 0.18 + 0.14 * Math.cos(t * 3.7));
    const ambientTreble = Math.max(0, 0.14 + 0.12 * Math.sin(t * 5.2));

    if (this.analyser && this.freqBins && this.ctx && this.ctx.state === 'running' && !this.muted) {
      this.analyser.getByteFrequencyData(this.freqBins);
      const bins = this.freqBins;
      const n = bins.length;
      let bassSum = 0;
      let midSum = 0;
      let trebleSum = 0;
      const bEnd = Math.max(1, Math.floor(n * 0.14));
      const mEnd = Math.max(bEnd + 1, Math.floor(n * 0.48));
      for (let i = 0; i < n; i++) {
        const v = bins[i] / 255;
        if (i < bEnd) bassSum += v;
        else if (i < mEnd) midSum += v;
        else trebleSum += v;
      }
      const bass = Math.min(1, (bassSum / bEnd) * 1.15);
      const mid = Math.min(1, (midSum / Math.max(1, mEnd - bEnd)) * 1.25);
      const treble = Math.min(1, (trebleSum / Math.max(1, n - mEnd)) * 1.45);
      const liveLevel = Math.min(1, Math.max(bass * 0.65 + mid * 0.35, this.visualPulse * 0.72));
      if (liveLevel > 0.025) {
        const stereoSplit = 0.08 * Math.sin(t * 4.2);
        return {
          left: Math.max(0, Math.min(1, liveLevel + stereoSplit + mid * 0.12)),
          right: Math.max(0, Math.min(1, liveLevel - stereoSplit + treble * 0.14)),
          bass: Math.min(1, Math.max(bass, this.visualPulse * 0.85)),
          mid,
          treble,
          pulse: this.visualPulse,
          isLiveAudio: true,
        };
      }
    }

    const pulseLeft = Math.min(1, Math.max(ambientBass, this.visualPulse));
    const pulseRight = Math.min(1, Math.max(ambientMid * 1.1, this.visualPulse * 0.92));
    return {
      left: pulseLeft,
      right: pulseRight,
      bass: Math.min(1, Math.max(ambientBass, this.visualPulse)),
      mid: ambientMid,
      treble: ambientTreble,
      pulse: this.visualPulse,
      isLiveAudio: false,
    };
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.visibilityListenerAttached && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      this.visibilityListenerAttached = false;
    }
    this.clearBgmFadeTimer();
    if (this.crossfadeTimer !== null) {
      window.clearTimeout(this.crossfadeTimer);
      this.crossfadeTimer = null;
    }
    this.pendingBossThemeId = undefined;
    this.stopSymphonicLoop();
    this.stopCathedralDrone();
    if (this.bgm) {
      this.bgm.removeEventListener('ended', this.handleBgmEnded);
      this.bgm.removeEventListener('error', this.handleBgmError);
      this.bgm.pause();
      this.bgm.removeAttribute('src');
      this.bgm.load();
      this.bgm = null;
    }
    if (this.ctx) {
      try {
        this.reverbSend?.disconnect();
        this.reverbNode?.disconnect();
        this.musicReverbSend?.disconnect();
        this.musicReverbNode?.disconnect();
      } catch {
        // Ignore disconnect errors on already-torn-down audio graph
      }
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.master = null;
      this.sfxBus = null;
      this.sfxPickups = null;
      this.sfxCombat = null;
      this.sfxSpatial = null;
      this.uiBus = null;
      this.musicBus = null;
      this.ambienceBus = null;
      this.reverbSend = null;
      this.reverbNode = null;
      this.musicReverbSend = null;
      this.musicReverbNode = null;
      this.analyser = null;
      this.symphonicBus = null;
      this.stemFilter = null;
      this.bgmGain = null;
      this.bgmSource = null;
      this.pickupThrottle.reset();
    }
  }

  private ensureSymphonicBus(): GainNode | null {
    if (!this.ctx || !this.master) return null;
    if (!this.symphonicBus) {
      const musicOut = this.musicBus ?? this.master;
      const bus = this.ctx.createGain();
      bus.gain.value = 0.72;

      const stemFilter = this.ctx.createBiquadFilter();
      stemFilter.type = 'lowpass';
      stemFilter.frequency.value = this.stemMix.lowpassHz;
      stemFilter.Q.value = 0.7;

      const delayL = this.ctx.createDelay(1.0);
      delayL.delayTime.value = 0.24;
      const delayR = this.ctx.createDelay(1.0);
      delayR.delayTime.value = 0.37;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.22;
      const damp = this.ctx.createBiquadFilter();
      damp.type = 'lowpass';
      damp.frequency.value = 1650;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.26;

      bus.connect(stemFilter);
      stemFilter.connect(musicOut);
      stemFilter.connect(delayL);
      delayL.connect(damp);
      damp.connect(delayR);
      delayR.connect(fb);
      fb.connect(delayL);
      damp.connect(wet);
      wet.connect(musicOut);
      // Feed a gentle room reverb send routed through musicBus
      if (this.musicReverbSend) {
        const musicVerb = this.ctx.createGain();
        musicVerb.gain.value = 0.2;
        stemFilter.connect(musicVerb);
        musicVerb.connect(this.musicReverbSend);
      }

      this.symphonicBus = bus;
      this.stemFilter = stemFilter;
    }
    return this.symphonicBus;
  }

  private panNode(target: AudioNode, pan: number): AudioNode {
    if (!this.ctx || typeof this.ctx.createStereoPanner !== 'function') return target;
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    panner.connect(target);
    return panner;
  }

  private stopSymphonicLoop(): void {
    if (this.symphonicTimer !== null) {
      window.clearTimeout(this.symphonicTimer);
      this.symphonicTimer = null;
    }
  }

  private startSymphonicLoop(): void {
    if (this.destroyed || this.muted || (this.musicTheme === 'arcade' && !this.bossThemeOverride)) return;
    if (this.symphonicTimer !== null) return;
    this.scheduleNextSymphonicStep();
  }

  private getDriveCurve(): Float32Array<ArrayBuffer> {
    if (!this.driveCurve) {
      const samples = 256;
      const curve = new Float32Array(new ArrayBuffer(samples * 4));
      const k = 18;
      for (let i = 0; i < samples; i++) {
        const x = (i * 2) / samples - 1;
        curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
      }
      this.driveCurve = curve;
    }
    return this.driveCurve;
  }

  private getTrackTotalSteps(track: ArcadeTrackDef): number {
    if (track.melodyNotes && track.melodyNotes.length >= 16) {
      return track.melodyNotes.length;
    }
    if (track.chordVoicings && track.chordVoicings.length > 0) {
      return track.chordVoicings.length * 16;
    }
    return 64;
  }

  private countSustainSteps(notes: Array<number | null>, startIdx: number): number {
    const len = notes.length;
    if (len === 0) return 1;
    let count = 1;
    for (let k = 1; k < 16; k++) {
      if (notes[(startIdx + k) % len] === -2) {
        count += 1;
      } else {
        break;
      }
    }
    return count;
  }

  private playFmVoice(
    bus: AudioNode,
    now: number,
    freq: number,
    dur: number,
    ratio: number,
    modPeak: number,
    modDecay: number,
    vol: number,
    carrierType: OscillatorType = 'sine',
  ): void {
    if (!this.ctx) return;
    const mod = this.ctx.createOscillator();
    mod.type = 'sine';
    mod.frequency.setValueAtTime(Math.max(20, freq * ratio), now);

    const modGain = this.ctx.createGain();
    modGain.gain.setValueAtTime(Math.max(10, freq * modPeak), now);
    modGain.gain.exponentialRampToValueAtTime(Math.max(4, freq * modPeak * 0.12), now + Math.max(0.02, modDecay));

    const carrier = this.ctx.createOscillator();
    carrier.type = carrierType;
    carrier.frequency.setValueAtTime(Math.max(20, freq), now);

    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(0.001, now);
    amp.gain.linearRampToValueAtTime(vol, now + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.03, dur));

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(amp);
    amp.connect(bus);

    mod.start(now);
    carrier.start(now);
    const end = now + Math.max(0.04, dur) + 0.02;
    mod.stop(end);
    carrier.stop(end);
  }

  private playMusicBoxNote(
    bus: AudioNode,
    now: number,
    freq: number,
    dur: number,
    vol: number,
  ): void {
    if (!this.ctx) return;
    const safeFreq = Math.min(3600, Math.max(120, freq));
    const fund = this.ctx.createOscillator();
    fund.type = 'sine';
    fund.frequency.setValueAtTime(safeFreq, now);

    // Subtle inharmonic chime partial gives an authentic celesta / music-box sparkle
    const over = this.ctx.createOscillator();
    over.type = 'triangle';
    over.frequency.setValueAtTime(Math.min(5200, safeFreq * 2.003), now);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(vol * 0.42, now);
    overGain.gain.exponentialRampToValueAtTime(0.001, now + Math.min(dur, 0.22));

    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(0.001, now);
    amp.gain.linearRampToValueAtTime(vol, now + 0.003);
    amp.gain.exponentialRampToValueAtTime(0.001, now + dur);

    fund.connect(amp);
    over.connect(overGain);
    overGain.connect(amp);
    amp.connect(bus);

    fund.start(now);
    over.start(now);
    fund.stop(now + dur + 0.03);
    over.stop(now + dur + 0.03);
  }

  private playGuitarPowerChord(
    bus: AudioNode,
    now: number,
    rootFreq: number,
    dur: number,
    vol: number,
    cutoff = 1480,
  ): void {
    if (!this.ctx) return;
    const shaper = this.ctx.createWaveShaper();
    shaper.curve = this.getDriveCurve();
    shaper.oversample = 'none';

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff * 1.35, now);
    lp.frequency.exponentialRampToValueAtTime(Math.max(420, cutoff * 0.55), now + dur);

    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(0.001, now);
    amp.gain.linearRampToValueAtTime(vol, now + 0.005);
    amp.gain.exponentialRampToValueAtTime(0.001, now + dur);

    shaper.connect(lp);
    lp.connect(amp);
    amp.connect(bus);

    const ratios = [1, 1.498, 2]; // Root + 5th + Octave power chord
    for (const r of ratios) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(Math.min(1100, rootFreq * r), now);
      osc.connect(shaper);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }
  }

  private resolveVoiceProfile(track: ArcadeTrackDef): MusicVoiceProfile {
    if (track.voiceProfile) return track.voiceProfile;
    switch (track.feel) {
      case 'opera':
        return 'ironmouse_opera';
      case 'chiptune_8':
        return 'nes_2a03';
      case 'chiptune_16':
        return 'ym2612_fm';
      case 'banjo_folk':
        return 'south_park_folk';
      case 'synth_acid':
        return 'matrix_acid';
      case 'orchestral':
        return 'dark_souls_organ';
      case 'symphonic_rock':
      default:
        return 'dragon_ball_rock';
    }
  }

  private scheduleNextSymphonicStep = (): void => {
    if (this.destroyed || this.muted || (this.musicTheme === 'arcade' && !this.bossThemeOverride)) {
      this.symphonicTimer = null;
      return;
    }

    const track =
      this.bossThemeOverride ??
      getTrackForTheme(this.musicTheme === 'arcade' ? 'arcade_rock' : this.musicTheme, this.musicTrackIndex);
    const rawBpm = Number.isFinite(track.bpm) && track.bpm > 0 ? track.bpm : 132;
    const floorBoost = this.musicTheme === 'symphonic' ? Math.min(18, (this.symphonicFloor - 1) * 0.6) : 0;
    const effectiveBpm = Math.max(40, Math.min(280, rawBpm + floorBoost));
    const baseStepMs = (60 / effectiveBpm / 4) * 1000;
    const totalSteps = Math.max(1, this.getTrackTotalSteps(track));
    const swing = Math.max(0, Math.min(0.24, track.swing ?? 0));
    const stepMs = Math.max(
      30,
      Math.min(
        1000,
        swing > 0
          ? this.symphonicStep % 2 === 0
            ? baseStepMs * (1 + swing)
            : baseStepMs * (1 - swing)
          : baseStepMs,
      ),
    );

    if (this.ctx && this.ctx.state === 'running') {
      try {
        this.playThemedTrackStep(track, this.symphonicStep, baseStepMs / 1000);
      } catch {
        // Never allow a single malformed track step to kill the music scheduler
      }
    }
    this.symphonicStep = (this.symphonicStep + 1) % totalSteps;
    if (this.symphonicStep === 0) {
      this.symphonicLoopCycles += 1;
      if (
        this.musicTheme === 'vectormon' &&
        this.vectormonTownScope !== null &&
        !this.bossThemeOverride &&
        !this.menuMusicLocked &&
        this.symphonicLoopCycles >= 2
      ) {
        const { start, end } = getVectormonTownTrackRange(this.vectormonTownScope);
        this.musicTrackIndex =
          this.musicTrackIndex < start || this.musicTrackIndex >= end
            ? start
            : start + ((this.musicTrackIndex - start + 1) % (end - start));
        this.symphonicLoopCycles = 0;
      } else if (
        (this.musicTheme === 'cyberpunk' ||
          this.musicTheme === 'dragon_ball' ||
          this.musicTheme === 'south_park' ||
          this.musicTheme === 'latent_drift') &&
        !this.bossThemeOverride &&
        !this.menuMusicLocked &&
        this.symphonicLoopCycles >= 2
      ) {
        const bank = getTracksForMusicTheme(this.musicTheme);
        if (bank.length > 1) {
          this.musicTrackIndex = this.pickRandomDifferentTrackIndex(bank.length, this.musicTrackIndex);
        }
        this.symphonicLoopCycles = 0;
      }
    }
    this.symphonicTimer = window.setTimeout(this.scheduleNextSymphonicStep, stepMs);
  };

  private playThemedTrackStep(track: ArcadeTrackDef, step: number, stepSec: number): void {
    const bus = this.ensureSymphonicBus();
    if (!this.ctx || !bus) return;
    const now = this.ctx.currentTime;

    const totalBars = Math.max(
      4,
      track.chordVoicings?.length ?? (track.melodyNotes ? Math.ceil(track.melodyNotes.length / 16) : 4),
    );
    const bar = Math.floor(step / 16) % totalBars;
    const stepInBar = step % 16;
    const profile = this.resolveVoiceProfile(track);
    const rootsList = track.rootProgression && track.rootProgression.length > 0 ? track.rootProgression : track.roots;
    const chordsList = track.chordVoicings && track.chordVoicings.length > 0 ? track.chordVoicings : track.chords;
    const root = rootsList[bar % rootsList.length];
    const chord = chordsList[bar % chordsList.length];
    this.stemMix = lerpStemMix(this.stemMix, getStemMix(this.getEffectiveMixStemState()), 0.16);
    const stem = this.stemMix;
    const beatDuck = track.sidechain ? (stepInBar % 4 === 0 ? 0.62 : stepInBar % 4 === 1 ? 0.85 : 1.0) : 1.0;

    // Tension heartbeat pulse during low HP or Phase II enraged boss
    if (stem.tensionPulseGain > 0.025 && (stepInBar === 0 || stepInBar === 3 || stepInBar === 8 || stepInBar === 11)) {
      const hb = this.ctx.createOscillator();
      hb.type = 'sine';
      const isSecond = stepInBar === 3 || stepInBar === 11;
      hb.frequency.setValueAtTime(isSecond ? 74 : 62, now);
      hb.frequency.exponentialRampToValueAtTime(34, now + 0.16);
      const hg = this.ctx.createGain();
      hg.gain.setValueAtTime(stem.tensionPulseGain * (isSecond ? 0.68 : 1.0), now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      hb.connect(hg);
      hg.connect(this.musicBus ?? bus);
      hb.start(now);
      hb.stop(now + 0.19);
    }

    // 1. Mode-Specific Pad / Organ / Choir / Guitar Rhythm Bed
    if (stem.padGain > 0.05 && (stepInBar === 0 || (track.sidechain && stepInBar === 8))) {
      const padDur = stepSec * (track.sidechain ? 7.6 : 15.2);
      if (profile === 'cyberpunk_synth') {
        // Lush detuned Juno polysynth pad with warm analog filter sweep
        chord.slice(0, 3).forEach((freq, idx) => {
          if (!this.ctx) return;
          const pad = this.ctx.createOscillator();
          pad.type = 'sawtooth';
          pad.frequency.setValueAtTime(freq * 0.5, now);
          pad.detune.value = idx === 0 ? -11 : idx === 1 ? 0 : 11;
          const pf = this.ctx.createBiquadFilter();
          pf.type = 'lowpass';
          pf.frequency.setValueAtTime(520, now);
          pf.frequency.linearRampToValueAtTime(1750, now + Math.min(0.42, padDur * 0.35));
          pf.frequency.exponentialRampToValueAtTime(720, now + padDur);
          const pg = this.ctx.createGain();
          pg.gain.setValueAtTime(0.001, now);
          pg.gain.linearRampToValueAtTime(0.036, now + 0.08);
          pg.gain.exponentialRampToValueAtTime(0.001, now + padDur);
          pad.connect(pf);
          pf.connect(pg);
          pg.connect(bus);
          pad.start(now);
          pad.stop(now + padDur + 0.04);
        });
      } else if (profile === 'ironmouse_opera' || profile === 'vampire_baroque' || profile === 'dark_souls_organ') {
        // Cathedral pipe organ / gothic string ensemble pad
        chord.slice(0, 3).forEach((freq, idx) => {
          if (!this.ctx) return;
          const pad = this.ctx.createOscillator();
          pad.type = profile === 'dark_souls_organ' ? (idx === 0 ? 'sawtooth' : 'triangle') : idx % 2 === 0 ? 'triangle' : 'sine';
          pad.frequency.setValueAtTime(freq * (profile === 'dark_souls_organ' ? 0.5 : 1), now);
          pad.detune.value = idx === 0 ? -6 : 6;
          const pf = this.ctx.createBiquadFilter();
          pf.type = 'lowpass';
          pf.frequency.value = profile === 'dark_souls_organ' ? 1280 : 1850;
          const pg = this.ctx.createGain();
          pg.gain.setValueAtTime(0.001, now);
          pg.gain.linearRampToValueAtTime(profile === 'dark_souls_organ' ? 0.046 : 0.034, now + 0.1);
          pg.gain.exponentialRampToValueAtTime(0.001, now + padDur);
          pad.connect(pf);
          pf.connect(pg);
          pg.connect(bus);
          pad.start(now);
          pad.stop(now + padDur + 0.04);
        });
      } else if (profile === 'xbox_soundstorm') {
        // Gregorian fifths choir pad
        [root * 2, root * 3, root * 4].forEach((freq, idx) => {
          if (!this.ctx) return;
          const ch = this.ctx.createOscillator();
          ch.type = idx === 1 ? 'sawtooth' : 'triangle';
          ch.frequency.setValueAtTime(freq, now);
          ch.detune.value = (idx - 1) * 9;
          const formant = this.ctx.createBiquadFilter();
          formant.type = 'bandpass';
          formant.frequency.value = 680 + idx * 340;
          formant.Q.value = 2.0;
          const cg = this.ctx.createGain();
          cg.gain.setValueAtTime(0.001, now);
          cg.gain.linearRampToValueAtTime(0.042, now + 0.14);
          cg.gain.exponentialRampToValueAtTime(0.001, now + padDur);
          ch.connect(formant);
          formant.connect(cg);
          cg.connect(bus);
          ch.start(now);
          ch.stop(now + padDur + 0.04);
        });
      } else if (profile === 'ps1_spu' || profile === 'snes_spc700' || profile === 'dragon_ball_rock') {
        // Warm low-pass ADPCM / SPC700 string wash (or anthemic 1989 anime-rock synth-string bed)
        chord.slice(0, 3).forEach((freq, idx) => {
          if (!this.ctx) return;
          const str = this.ctx.createOscillator();
          str.type = profile === 'snes_spc700' ? 'triangle' : 'sawtooth';
          str.frequency.setValueAtTime(freq * 0.5, now);
          str.detune.value = idx === 0 ? -9 : idx === 1 ? 0 : 9;
          const lf = this.ctx.createBiquadFilter();
          lf.type = 'lowpass';
          lf.frequency.value = profile === 'snes_spc700' ? 1250 : profile === 'dragon_ball_rock' ? 1850 : 1650;
          const sg = this.ctx.createGain();
          sg.gain.setValueAtTime(0.001, now);
          sg.gain.linearRampToValueAtTime(profile === 'dragon_ball_rock' ? 0.028 : 0.032, now + 0.12);
          sg.gain.exponentialRampToValueAtTime(0.001, now + padDur);
          str.connect(lf);
          lf.connect(sg);
          sg.connect(bus);
          str.start(now);
          str.stop(now + padDur + 0.04);
        });
      } else if (profile === 'latent_glass') {
        // Luminous fractal-cathedral glass-harmonica triad with slow breathing filter swell
        chord.slice(0, 4).forEach((freq, idx) => {
          if (!this.ctx) return;
          const pad = this.ctx.createOscillator();
          pad.type = idx % 2 === 0 ? 'sine' : 'triangle';
          pad.frequency.setValueAtTime(freq * (idx === 3 ? 1.0 : 0.5), now);
          pad.detune.value = (idx - 1.5) * 6.5;
          const pf = this.ctx.createBiquadFilter();
          pf.type = 'lowpass';
          pf.Q.value = 1.4;
          pf.frequency.setValueAtTime(480, now);
          pf.frequency.linearRampToValueAtTime(1680, now + Math.min(0.65, padDur * 0.42));
          pf.frequency.exponentialRampToValueAtTime(620, now + padDur);
          const pg = this.ctx.createGain();
          pg.gain.setValueAtTime(0.001, now);
          pg.gain.linearRampToValueAtTime(idx === 3 ? 0.018 : 0.032, now + 0.16);
          pg.gain.exponentialRampToValueAtTime(0.001, now + padDur);
          pad.connect(pf);
          pf.connect(pg);
          pg.connect(this.panNode(bus, (idx - 1.5) * 0.22));
          pad.start(now);
          pad.stop(now + padDur + 0.05);
        });
      }
    }

    // 1b. Heavy Guitar / Brass Stabs for Rock, Xbox, Dragon Ball, One Piece & Alt-Funk South Park
    if (
      (profile === 'xbox_soundstorm' || profile === 'dragon_ball_rock' || track.arpStyle === 'chug') &&
      (stepInBar % 4 === 0 || (profile === 'xbox_soundstorm' && stepInBar === 14))
    ) {
      this.playGuitarPowerChord(
        bus,
        now,
        root * 2,
        stepSec * (profile === 'xbox_soundstorm' ? 2.6 : 2.1),
        profile === 'xbox_soundstorm' ? 0.068 : 0.052,
        profile === 'xbox_soundstorm' ? 1220 : 1680,
      );
    }
    if (
      profile === 'south_park_folk' &&
      (track.drumStyle === 'industrial' || track.drumStyle === 'rock') &&
      (stepInBar === 0 || stepInBar === 6 || stepInBar === 12)
    ) {
      // Crunchy Primus-style alt-rock / funk-metal guitar stabs contrasting the banjo
      this.playGuitarPowerChord(bus, now, root * 2, stepSec * 1.45, 0.054, 1520);
    }
    if (
      (profile === 'one_piece_brass' && (stepInBar === 0 || stepInBar === 6 || stepInBar === 12)) ||
      (profile === 'dragon_ball_rock' &&
        (stepInBar === 0 || stepInBar === 6 || stepInBar === 12 || (bar % 4 === 3 && stepInBar === 14)))
    ) {
      // Bright heroic anime / adventure brass section hits
      chord.slice(0, 3).forEach((freq, idx) => {
        if (!this.ctx) return;
        const br = this.ctx.createOscillator();
        br.type = 'sawtooth';
        br.frequency.setValueAtTime(freq * (profile === 'dragon_ball_rock' ? 1.0 : 1.0), now);
        br.detune.value = (idx - 1) * 6;
        const bf = this.ctx.createBiquadFilter();
        bf.type = 'lowpass';
        bf.frequency.setValueAtTime(920, now);
        bf.frequency.exponentialRampToValueAtTime(profile === 'dragon_ball_rock' ? 2900 : 2400, now + 0.035);
        bf.frequency.exponentialRampToValueAtTime(1150, now + stepSec * 2.1);
        const bg = this.ctx.createGain();
        bg.gain.setValueAtTime(0.001, now);
        bg.gain.linearRampToValueAtTime(profile === 'dragon_ball_rock' ? 0.03 : 0.032, now + 0.014);
        bg.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 2.3);
        br.connect(bf);
        bf.connect(bg);
        bg.connect(bus);
        br.start(now);
        br.stop(now + stepSec * 2.4);
      });
    }

    // 2. Mode-Specific Arpeggiator / Music Box / Harpsichord / Banjo / Shimmer
    const arpPattern =
      Array.isArray(track.arpPattern) && track.arpPattern.length > 0
        ? track.arpPattern
        : [0, 1, 2, 3];
    const rawArpIdx = arpPattern[stepInBar % arpPattern.length];
    const arpStyle = track.arpStyle;
    const arpValid =
      typeof rawArpIdx === 'number' &&
      Number.isFinite(rawArpIdx) &&
      rawArpIdx >= 0 &&
      chord.length > 0;
    const arpIdx = arpValid ? Math.floor(rawArpIdx) % chord.length : 0;
    const arpBaseFreq = arpValid ? chord[arpIdx] : 0;
    const arpFreq =
      arpValid && Number.isFinite(arpBaseFreq) && arpBaseFreq > 0
        ? arpBaseFreq * (bar % 4 >= 2 && stepInBar % 4 === 3 && profile !== 'dark_souls_organ' ? 2 : 1)
        : 0;
    const arpDuck = beatDuck * stem.arpGain;

    if (!arpValid || !Number.isFinite(arpFreq) || arpFreq <= 0) {
      // Rest step in arpPattern (e.g. -1 in Shoe0nHead / Vinesauce themes) — skip safely
    } else if (arpStyle === 'music_box' || (profile === 'ironmouse_opera' && !arpStyle)) {
      if (stepInBar % 2 === 0 || stepInBar === 15) {
        this.playMusicBoxNote(bus, now, arpFreq * 2, stepSec * 2.4, 0.056 * arpDuck);
      }
    } else if (arpStyle === 'shimmer_chorus' || (profile === 'cyberpunk_synth' && !arpStyle)) {
      // Bright nostalgic chorus synth-pop arp (signature Edgerunners sparkle!)
      const arp = this.ctx.createOscillator();
      arp.type = 'sawtooth';
      arp.frequency.setValueAtTime(arpFreq, now);
      arp.detune.value = stepInBar % 2 === 0 ? -9 : 9;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 1750;
      hp.Q.value = 0.85;
      const ag = this.ctx.createGain();
      ag.gain.setValueAtTime(0.001, now);
      ag.gain.linearRampToValueAtTime(0.055 * arpDuck, now + 0.005);
      ag.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 1.65);
      arp.connect(hp);
      hp.connect(ag);
      ag.connect(bus);
      arp.start(now);
      arp.stop(now + stepSec * 1.7);
    } else if (arpStyle === 'banjo' || profile === 'south_park_folk') {
      // Twangy 3-finger bluegrass banjo roll with crisp resonator body snap
      const banjo = this.ctx.createOscillator();
      banjo.type = 'sawtooth';
      banjo.frequency.setValueAtTime(arpFreq * 1.045, now);
      banjo.frequency.exponentialRampToValueAtTime(arpFreq, now + 0.018);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = stepInBar % 3 === 0 ? 1860 : 1620;
      bp.Q.value = 3.1;
      const bg = this.ctx.createGain();
      const rollAccent = (stepInBar % 3 === 0 ? 0.084 : 0.064) * stem.arpGain;
      bg.gain.setValueAtTime(0.001, now);
      bg.gain.linearRampToValueAtTime(rollAccent, now + 0.0025);
      bg.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 1.08);
      banjo.connect(bp);
      bp.connect(bg);
      bg.connect(bus);
      banjo.start(now);
      banjo.stop(now + stepSec * 1.15);
    } else if (arpStyle === 'bell' || (profile === 'snes_spc700' && arpStyle !== 'fast_chip')) {
      if (stepInBar % 2 === 0) {
        this.playFmVoice(bus, now, arpFreq, stepSec * 2.2, 2.0, 1.4, 0.14, 0.044 * stem.arpGain, 'sine');
      }
    } else if (arpStyle === 'harpsichord' || profile === 'vampire_baroque') {
      const harp = this.ctx.createOscillator();
      harp.type = 'sawtooth';
      harp.frequency.setValueAtTime(arpFreq, now);
      const hf = this.ctx.createBiquadFilter();
      hf.type = 'highpass';
      hf.frequency.value = 480;
      const hg = this.ctx.createGain();
      hg.gain.setValueAtTime(0.001, now);
      hg.gain.linearRampToValueAtTime(0.05 * stem.arpGain, now + 0.002);
      hg.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 1.25);
      harp.connect(hf);
      hf.connect(hg);
      hg.connect(bus);
      harp.start(now);
      harp.stop(now + stepSec * 1.3);
    } else if (arpStyle === 'sparkle') {
      this.playMusicBoxNote(bus, now, arpFreq * (stepInBar % 4 === 3 ? 2 : 1), stepSec * 1.45, 0.042 * arpDuck);
    } else if (arpStyle === 'glass_harp' || profile === 'latent_glass') {
      // Plucked quartz-harp FM shimmer alternating gently across stereo field
      const pan = stepInBar % 2 === 0 ? -0.32 : 0.32;
      const harpOut = this.panNode(bus, pan);
      const octLift = stepInBar % 4 === 3 ? 2 : 1;
      this.playFmVoice(
        harpOut,
        now,
        Math.min(3200, arpFreq * octLift),
        stepSec * 2.1,
        3.0,
        0.95,
        0.18,
        0.042 * arpDuck,
        'sine',
      );
    } else if (arpStyle !== 'none') {
      const arp = this.ctx.createOscillator();
      arp.type = profile === 'nes_2a03' || arpStyle === 'psg_square' ? 'square' : stepInBar % 2 === 0 ? 'sawtooth' : 'triangle';
      arp.frequency.setValueAtTime(arpFreq, now);
      const af = this.ctx.createBiquadFilter();
      af.type = 'lowpass';
      af.frequency.value = profile === 'nes_2a03' ? 3600 : profile === 'snes_spc700' ? 1650 : 2200;
      const ag = this.ctx.createGain();
      ag.gain.setValueAtTime(0.001, now);
      ag.gain.linearRampToValueAtTime((profile === 'nes_2a03' ? 0.044 : 0.054) * arpDuck, now + 0.004);
      ag.gain.exponentialRampToValueAtTime(0.001, now + stepSec * (profile === 'nes_2a03' ? 0.92 : 1.25));
      arp.connect(af);
      af.connect(ag);
      ag.connect(bus);
      arp.start(now);
      arp.stop(now + stepSec * 1.3);
    }

    // 3. Mode-Specific Bassline (FM Slap, TB-303 Acid, Oom-Pah Tuba, NES Triangle, Sidechain Synth)
    const customBass = track.bassNotes && track.bassNotes.length > 0 ? track.bassNotes[step % track.bassNotes.length] : undefined;
    const playBassNow = stem.bassGain > 0.1 && (customBass !== undefined ? customBass !== null && customBass >= 0 : stepInBar % 2 === 0);
    if (playBassNow) {
      const bassFreq =
        customBass !== undefined && customBass !== null && customBass >= 0
          ? midiToHz(customBass)
          : root * (stepInBar % 4 === 2 && profile !== 'dark_souls_organ' ? 2 : 1);

      if (profile === 'ym2612_fm') {
        // Authentic punchy metallic Genesis slap bass (2-op FM)
        this.playFmVoice(bus, now, bassFreq, stepSec * 1.65, 1.0, 3.6, 0.065, 0.16, 'sine');
      } else if (profile === 'matrix_acid') {
        // Resonant squelchy TB-303 acid filter envelope
        const acid = this.ctx.createOscillator();
        acid.type = 'sawtooth';
        acid.frequency.setValueAtTime(bassFreq, now);
        const af = this.ctx.createBiquadFilter();
        af.type = 'lowpass';
        af.Q.value = stepInBar % 4 === 2 ? 12.0 : 8.5;
        af.frequency.setValueAtTime(stepInBar % 3 === 0 ? 1850 : 980, now);
        af.frequency.exponentialRampToValueAtTime(140, now + stepSec * 1.65);
        const bg = this.ctx.createGain();
        bg.gain.setValueAtTime(0.14 * beatDuck * stem.bassGain, now);
        bg.gain.exponentialRampToValueAtTime(0.002, now + stepSec * 1.75);
        acid.connect(af);
        af.connect(bg);
        bg.connect(bus);
        acid.start(now);
        acid.stop(now + stepSec * 1.8);
      } else if (profile === 'south_park_folk' && customBass !== undefined) {
        // Percussive Primus-style slap/pop funk bass when track defines a custom bassline
        const isPop = stepInBar % 4 === 2 || stepInBar === 7 || stepInBar === 14;
        this.playFmVoice(
          bus,
          now,
          bassFreq,
          stepSec * (isPop ? 1.1 : 1.55),
          isPop ? 2.0 : 1.0,
          isPop ? 4.4 : 2.9,
          isPop ? 0.048 : 0.075,
          (isPop ? 0.165 : 0.19) * stem.bassGain,
          'triangle',
        );
      } else if (profile === 'south_park_folk') {
        // Bouncy oom-pah tuba bass
        const tuba = this.ctx.createOscillator();
        tuba.type = 'triangle';
        tuba.frequency.setValueAtTime(stepInBar % 4 === 0 ? root : root * 1.498, now);
        const bg = this.ctx.createGain();
        bg.gain.setValueAtTime((stepInBar % 4 === 0 ? 0.18 : 0.12) * stem.bassGain, now);
        bg.gain.exponentialRampToValueAtTime(0.002, now + stepSec * 1.7);
        tuba.connect(bg);
        bg.connect(bus);
        tuba.start(now);
        tuba.stop(now + stepSec * 1.75);
      } else if (profile === 'nes_2a03') {
        // Pure crisp gated NES triangle bass
        const tri = this.ctx.createOscillator();
        tri.type = 'triangle';
        tri.frequency.setValueAtTime(bassFreq * 2, now);
        const bg = this.ctx.createGain();
        bg.gain.setValueAtTime(0.19 * stem.bassGain, now);
        bg.gain.setValueAtTime(0.19 * stem.bassGain, now + stepSec * 1.3);
        bg.gain.exponentialRampToValueAtTime(0.002, now + stepSec * 1.6);
        tri.connect(bg);
        bg.connect(bus);
        tri.start(now);
        tri.stop(now + stepSec * 1.65);
      } else if (profile === 'latent_glass') {
        // Spacious sub-sine pulse with a gentle warm fifth triangle undertone
        const sub = this.ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(bassFreq, now);
        const fifth = this.ctx.createOscillator();
        fifth.type = 'triangle';
        fifth.frequency.setValueAtTime(bassFreq * 1.498, now);
        const fg = this.ctx.createGain();
        fg.gain.setValueAtTime(0.038 * beatDuck * stem.bassGain, now);
        fg.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 1.7);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(420, now);
        lp.frequency.exponentialRampToValueAtTime(160, now + stepSec * 1.9);
        const bg = this.ctx.createGain();
        bg.gain.setValueAtTime(0.001, now);
        bg.gain.linearRampToValueAtTime(0.185 * beatDuck * stem.bassGain, now + 0.014);
        bg.gain.exponentialRampToValueAtTime(0.002, now + stepSec * 2.1);
        sub.connect(bg);
        fifth.connect(fg);
        fg.connect(lp);
        lp.connect(bg);
        bg.connect(bus);
        sub.start(now);
        fifth.start(now);
        sub.stop(now + stepSec * 2.2);
        fifth.stop(now + stepSec * 2.2);
      } else {
        const bass = this.ctx.createOscillator();
        bass.type = track.bassWave;
        bass.frequency.setValueAtTime(bassFreq, now);
        const bf = this.ctx.createBiquadFilter();
        bf.type = 'lowpass';
        const bassStartCut =
          profile === 'dragon_ball_rock' ? 1050 : profile === 'cyberpunk_synth' ? 760 : 560;
        bf.frequency.setValueAtTime(bassStartCut, now);
        bf.frequency.exponentialRampToValueAtTime(150, now + stepSec * 1.75);
        const bg = this.ctx.createGain();
        bg.gain.setValueAtTime((profile === 'dragon_ball_rock' ? 0.165 : 0.15) * beatDuck * stem.bassGain, now);
        bg.gain.exponentialRampToValueAtTime(0.002, now + stepSec * 1.85);
        bass.connect(bf);
        bf.connect(bg);
        bg.connect(bus);
        bass.start(now);
        bass.stop(now + stepSec * 1.9);
      }
    }

    // 3b. Counter-Melody / Music Box Harmony Line (multi-bar arrangements)
    if (track.counterNotes && track.counterNotes.length > 0) {
      const cNote = track.counterNotes[step % track.counterNotes.length];
      if (cNote !== null && cNote >= 0) {
        this.playMusicBoxNote(bus, now, midiToHz(cNote), stepSec * 2.1, 0.036 * beatDuck * stem.leadGain);
      }
    }

    // 4. Lead Melody (Multi-Bar Legato MIDI Phrases when present, fallback to leadPattern)
    let leadFreq = -1;
    let leadDurSteps = 1.85;
    if (track.melodyNotes && track.melodyNotes.length > 0) {
      const mNote = track.melodyNotes[step % track.melodyNotes.length];
      if (mNote !== null && mNote >= 0) {
        leadFreq = Math.min(1980, midiToHz(mNote));
        leadDurSteps = this.countSustainSteps(track.melodyNotes, step) * 0.96 + 0.35;
      }
    } else {
      const leadPattern =
        Array.isArray(track.leadPattern) && track.leadPattern.length > 0
          ? track.leadPattern
          : [-1];
      const leadSlot = leadPattern[stepInBar % leadPattern.length];
      if (leadSlot >= 0) {
        const baseNote = chord[leadSlot % chord.length];
        leadFreq = Math.min(1480, baseNote * (track.hasVibratoVox ? 1.5 : 1.0));
      }
    }

    if (leadFreq > 0) {
      const dur = stepSec * leadDurSteps;
      if (profile === 'ym2612_fm') {
        // Punchy expressive Genesis FM brass/lead
        this.playFmVoice(bus, now, leadFreq, dur, 2.0, 1.85, 0.09, 0.095, 'sawtooth');
      } else if (profile === 'cyberpunk_synth') {
        // Emotional shimmering dual-oscillator synth-pop lead
        const l1 = this.ctx.createOscillator();
        const l2 = this.ctx.createOscillator();
        l1.type = 'sawtooth';
        l2.type = 'triangle';
        l1.frequency.setValueAtTime(leadFreq, now);
        l2.frequency.setValueAtTime(leadFreq, now);
        l1.detune.value = -7;
        l2.detune.value = 7;

        const vib = this.ctx.createOscillator();
        vib.frequency.value = 5.4;
        const vg = this.ctx.createGain();
        vg.gain.value = 11;
        vib.connect(vg);
        vg.connect(l1.detune);
        vg.connect(l2.detune);

        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2900, now);
        lp.frequency.exponentialRampToValueAtTime(1450, now + dur);
        const lg = this.ctx.createGain();
        lg.gain.setValueAtTime(0.001, now);
        lg.gain.linearRampToValueAtTime(0.078 * stem.leadGain, now + 0.018);
        lg.gain.exponentialRampToValueAtTime(0.002, now + dur);
        l1.connect(lp);
        l2.connect(lp);
        lp.connect(lg);
        lg.connect(bus);
        l1.start(now);
        l2.start(now);
        vib.start(now);
        l1.stop(now + dur + 0.04);
        l2.stop(now + dur + 0.04);
        vib.stop(now + dur + 0.04);
      } else if (profile === 'ironmouse_opera' || track.hasVibratoVox) {
        // Soaring operatic soprano vibrato with harmonic formant
        const lead = this.ctx.createOscillator();
        lead.type = track.leadWave;
        lead.frequency.setValueAtTime(leadFreq, now);
        const harm = this.ctx.createOscillator();
        harm.type = 'sine';
        harm.frequency.setValueAtTime(Math.min(2640, leadFreq * 2), now);
        const vib = this.ctx.createOscillator();
        vib.frequency.value = profile === 'ironmouse_opera' ? 6.4 : 5.8;
        const vibGain = this.ctx.createGain();
        vibGain.gain.value = profile === 'ironmouse_opera' ? 19 : 14;
        vib.connect(vibGain);
        vibGain.connect(lead.detune);
        vibGain.connect(harm.detune);

        const formant = this.ctx.createBiquadFilter();
        formant.type = 'bandpass';
        formant.frequency.value = profile === 'ironmouse_opera' ? 1560 : 1280;
        formant.Q.value = 1.6;
        const lg = this.ctx.createGain();
        lg.gain.setValueAtTime(0.001, now);
        lg.gain.linearRampToValueAtTime(0.105 * stem.leadGain, now + 0.022);
        lg.gain.exponentialRampToValueAtTime(0.002, now + dur);
        lead.connect(formant);
        harm.connect(formant);
        formant.connect(lg);
        lg.connect(bus);
        lead.start(now);
        harm.start(now);
        vib.start(now);
        lead.stop(now + dur + 0.04);
        harm.stop(now + dur + 0.04);
        vib.stop(now + dur + 0.04);
      } else if (profile === 'dragon_ball_rock') {
        // Soaring dual-oscillator overdriven anime-rock guitar/tenor lead with vibrato
        const lead1 = this.ctx.createOscillator();
        const lead2 = this.ctx.createOscillator();
        lead1.type = 'sawtooth';
        lead2.type = track.leadWave === 'square' ? 'square' : 'sawtooth';
        lead1.frequency.setValueAtTime(leadFreq, now);
        lead2.frequency.setValueAtTime(leadFreq, now);
        lead1.detune.value = -5;
        lead2.detune.value = 5;
        const vib = this.ctx.createOscillator();
        vib.frequency.value = 5.6;
        const vg = this.ctx.createGain();
        vg.gain.value = 11;
        vib.connect(vg);
        vg.connect(lead1.detune);
        vg.connect(lead2.detune);

        const shaper = this.ctx.createWaveShaper();
        shaper.curve = this.getDriveCurve();
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2850, now);
        lp.frequency.exponentialRampToValueAtTime(1750, now + dur);
        const lg = this.ctx.createGain();
        lg.gain.setValueAtTime(0.001, now);
        lg.gain.linearRampToValueAtTime(0.068 * stem.leadGain, now + 0.01);
        lg.gain.exponentialRampToValueAtTime(0.002, now + dur);
        lead1.connect(shaper);
        lead2.connect(shaper);
        shaper.connect(lp);
        lp.connect(lg);
        lg.connect(bus);
        lead1.start(now);
        lead2.start(now);
        vib.start(now);
        lead1.stop(now + dur + 0.04);
        lead2.stop(now + dur + 0.04);
        vib.stop(now + dur + 0.04);
      } else if (profile === 'south_park_folk' && track.drumStyle === 'industrial') {
        // Quirky nasal twang lead (Primus carnival guitar/banjo hook)
        const tw = this.ctx.createOscillator();
        tw.type = 'sawtooth';
        tw.frequency.setValueAtTime(leadFreq * 1.03, now);
        tw.frequency.exponentialRampToValueAtTime(leadFreq, now + 0.02);
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1480;
        bp.Q.value = 2.2;
        const lg = this.ctx.createGain();
        lg.gain.setValueAtTime(0.001, now);
        lg.gain.linearRampToValueAtTime(0.115 * stem.leadGain, now + 0.006);
        lg.gain.exponentialRampToValueAtTime(0.002, now + dur);
        tw.connect(bp);
        bp.connect(lg);
        lg.connect(bus);
        tw.start(now);
        tw.stop(now + dur + 0.03);
      } else if (profile === 'snes_spc700') {
        // Warm cozy SPC700 flute/ocarina tone
        const lead = this.ctx.createOscillator();
        lead.type = 'triangle';
        lead.frequency.setValueAtTime(leadFreq, now);
        const vib = this.ctx.createOscillator();
        vib.frequency.value = 5.0;
        const vg = this.ctx.createGain();
        vg.gain.value = 9;
        vib.connect(vg);
        vg.connect(lead.detune);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1850;
        const lg = this.ctx.createGain();
        lg.gain.setValueAtTime(0.001, now);
        lg.gain.linearRampToValueAtTime(0.095 * stem.leadGain, now + 0.025);
        lg.gain.exponentialRampToValueAtTime(0.002, now + dur);
        lead.connect(lp);
        lp.connect(lg);
        lg.connect(bus);
        lead.start(now);
        vib.start(now);
        lead.stop(now + dur + 0.04);
        vib.stop(now + dur + 0.04);
      } else if (profile === 'latent_glass') {
        // Singing liquid-glass dual oscillator lead + delicate octave air partial + gentle vibrato
        const core = this.ctx.createOscillator();
        core.type = 'triangle';
        core.frequency.setValueAtTime(leadFreq, now);
        const air = this.ctx.createOscillator();
        air.type = 'sine';
        air.frequency.setValueAtTime(Math.min(3400, leadFreq * 2.002), now);
        const vib = this.ctx.createOscillator();
        vib.frequency.value = 4.6;
        const vg = this.ctx.createGain();
        vg.gain.value = 8.5;
        vib.connect(vg);
        vg.connect(core.detune);
        vg.connect(air.detune);
        const airGain = this.ctx.createGain();
        airGain.gain.setValueAtTime(0.001, now);
        airGain.gain.linearRampToValueAtTime(0.32, now + 0.03);
        airGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.9);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.Q.value = 1.8;
        lp.frequency.setValueAtTime(2600, now);
        lp.frequency.exponentialRampToValueAtTime(1180, now + dur);
        const lg = this.ctx.createGain();
        lg.gain.setValueAtTime(0.001, now);
        lg.gain.linearRampToValueAtTime(0.088 * beatDuck * stem.leadGain, now + 0.022);
        lg.gain.exponentialRampToValueAtTime(0.002, now + dur + 0.06);
        core.connect(lp);
        air.connect(airGain);
        airGain.connect(lp);
        lp.connect(lg);
        lg.connect(bus);
        core.start(now);
        air.start(now);
        vib.start(now);
        core.stop(now + dur + 0.09);
        air.stop(now + dur + 0.09);
        vib.stop(now + dur + 0.09);
      } else {
        const lead = this.ctx.createOscillator();
        lead.type = profile === 'nes_2a03' ? 'square' : track.leadWave;
        lead.frequency.setValueAtTime(leadFreq, now);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = profile === 'nes_2a03' ? 4200 : 2800;
        const lg = this.ctx.createGain();
        lg.gain.setValueAtTime(0.001, now);
        lg.gain.linearRampToValueAtTime((profile === 'nes_2a03' ? 0.068 : 0.085) * stem.leadGain, now + 0.012);
        lg.gain.exponentialRampToValueAtTime(0.002, now + dur);
        lead.connect(lp);
        lp.connect(lg);
        lg.connect(bus);
        lead.start(now);
        lead.stop(now + dur + 0.03);
      }
    }

    // 5. Mode-Specific Drum Kit + Bar-4/8 Fill
    const isPhraseEndBar = (bar + 1) % 4 === 0;
    const drumMask =
      track.drumPattern && track.drumPattern.length > 0
        ? track.drumPattern[stepInBar % track.drumPattern.length]
        : ((track.drumStyle === 'breakbeat'
            ? stepInBar === 0 || stepInBar === 6 || stepInBar === 10
            : track.drumStyle === 'industrial'
              ? stepInBar % 4 === 0
              : stepInBar === 0 || stepInBar === 6 || stepInBar === 8 || stepInBar === 10)
            ? 1
            : 0) |
          ((track.drumStyle === 'breakbeat'
            ? stepInBar === 4 || stepInBar === 12 || stepInBar === 15
            : stepInBar === 4 || stepInBar === 12)
            ? 2
            : 0) |
          (stepInBar % 2 === 1 ? 4 : 0);

    const isKick = Boolean(drumMask & 1);
    const isSnare = Boolean(drumMask & 2) || (isPhraseEndBar && stepInBar === 15);
    const isHat = Boolean(drumMask & 4);
    const isAccent = Boolean(drumMask & 8);

    if (isKick && stem.drumGain > 0.08) {
      const kick = this.ctx.createOscillator();
      kick.type = profile === 'ym2612_fm' ? 'triangle' : 'sine';
      kick.frequency.setValueAtTime(profile === 'xbox_soundstorm' ? 132 : profile === 'ym2612_fm' ? 180 : 156, now);
      kick.frequency.exponentialRampToValueAtTime(profile === 'xbox_soundstorm' ? 34 : 40, now + (profile === 'xbox_soundstorm' ? 0.17 : 0.13));
      const kg = this.ctx.createGain();
      kg.gain.setValueAtTime((profile === 'snes_spc700' ? 0.2 : 0.27) * stem.drumGain, now);
      kg.gain.exponentialRampToValueAtTime(0.001, now + (profile === 'xbox_soundstorm' ? 0.2 : 0.15));
      kick.connect(kg);
      kg.connect(bus);
      kick.start(now);
      kick.stop(now + 0.21);

      // Subtle beater click transient helps kick cut cleanly through dense boss mixes
      const click = this.ctx.createOscillator();
      click.type = 'triangle';
      click.frequency.setValueAtTime(920, now);
      click.frequency.exponentialRampToValueAtTime(160, now + 0.014);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.075 * stem.drumGain, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
      click.connect(cg);
      cg.connect(bus);
      click.start(now);
      click.stop(now + 0.022);

      if (stepInBar === 0 || stepInBar === 8) {
        this.triggerVisualPulse(0.45);
      }
    }

    if (isSnare && this.noiseBuffer && stem.drumGain > 0.35) {
      const snareOut = this.panNode(bus, -0.06);
      const sn = this.ctx.createBufferSource();
      sn.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value =
        profile === 'cyberpunk_synth'
          ? 1450
          : profile === 'ym2612_fm'
            ? 2750
            : profile === 'south_park_folk'
              ? 1850
              : 2150;
      bp.Q.value = profile === 'ym2612_fm' ? 1.8 : 0.9;
      const snDur = profile === 'cyberpunk_synth' ? 0.17 : 0.105;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime((profile === 'cyberpunk_synth' ? 0.15 : 0.13) * stem.drumGain, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + snDur);
      sn.connect(bp);
      bp.connect(sg);
      sg.connect(snareOut);
      sn.start(now);
      sn.stop(now + snDur + 0.02);

      // Tuned snare shell body for punch
      const body = this.ctx.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(profile === 'cyberpunk_synth' ? 175 : 210, now);
      body.frequency.exponentialRampToValueAtTime(118, now + 0.065);
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.11 * stem.drumGain, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      body.connect(bg);
      bg.connect(snareOut);
      body.start(now);
      body.stop(now + 0.08);
    }

    if (isHat && this.noiseBuffer && stem.drumGain > 0.18) {
      const hatOut = this.panNode(bus, stepInBar % 4 === 1 ? 0.24 : -0.2);
      const hat = this.ctx.createBufferSource();
      hat.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = profile === 'south_park_folk' ? 5200 : profile === 'nes_2a03' ? 7600 : 6400;
      const htg = this.ctx.createGain();
      htg.gain.setValueAtTime((profile === 'south_park_folk' ? 0.052 : 0.04) * stem.drumGain, now);
      htg.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
      hat.connect(hp);
      hp.connect(htg);
      htg.connect(hatOut);
      hat.start(now);
      hat.stop(now + 0.042);
    }

    if (isAccent && stem.accentGain > 0.3) {
      if (profile === 'xbox_soundstorm' || profile === 'one_piece_brass' || profile === 'dark_souls_organ') {
        // Booming cinematic taiko / timpani hit
        const tom = this.ctx.createOscillator();
        tom.type = 'sine';
        tom.frequency.setValueAtTime(118, now);
        tom.frequency.exponentialRampToValueAtTime(52, now + 0.18);
        const tg = this.ctx.createGain();
        tg.gain.setValueAtTime(0.16 * stem.accentGain, now);
        tg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        tom.connect(tg);
        tg.connect(bus);
        tom.start(now);
        tom.stop(now + 0.24);
      } else if (profile === 'dragon_ball_rock' && this.noiseBuffer) {
        // Bright open-hat / crash splash driving anime-rock chorus hooks
        const cr = this.ctx.createBufferSource();
        cr.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 5400;
        const cg = this.ctx.createGain();
        cg.gain.setValueAtTime(0.075, now);
        cg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        cr.connect(hp);
        hp.connect(cg);
        cg.connect(bus);
        cr.start(now);
        cr.stop(now + 0.26);
      } else if (profile === 'south_park_folk') {
        if (track.drumStyle === 'industrial') {
          // Quirky mountain cowbell / woodblock pop
          this.playFmVoice(bus, now, 560, 0.09, 1.48, 0.9, 0.05, 0.065, 'square');
        } else {
          // Sleigh-bell shimmer
          this.playMusicBoxNote(bus, now, 2637, 0.08, 0.026);
        }
      } else if (profile === 'latent_glass') {
        // Luminous quartz rim chime accent echoing the track chord root
        this.playMusicBoxNote(
          this.panNode(bus, stepInBar % 4 === 0 ? -0.35 : 0.35),
          now,
          Math.min(3400, (chord[2] ?? 880) * 2),
          0.22,
          0.036 * stem.accentGain,
        );
      }
    }
  }

  private sendToReverb(source: AudioNode, amount: number): void {
    if (!this.ctx || !this.reverbSend || amount <= 0.001) return;
    const tap = this.ctx.createGain();
    tap.gain.value = Math.max(0, Math.min(0.6, amount));
    source.connect(tap);
    tap.connect(this.reverbSend);
  }

  public playWhoosh(pitch = 1, intensity = 0.25): void {
    this.triggerVisualPulse(0.28);
    if (this.muted || !this.ctx || !this.master || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.0;
    filter.frequency.setValueAtTime(520 * pitch, now);
    filter.frequency.exponentialRampToValueAtTime(160 * pitch, now + 0.14);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(Math.min(0.32, intensity), now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + 0.16);
  }

  public playImpact(heavy = false, crit = false): void {
    this.triggerVisualPulse(heavy ? 0.92 : crit ? 0.8 : 0.56);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;

    // Punchy sub-thump
    const osc = this.ctx.createOscillator();
    osc.type = heavy ? 'triangle' : 'sine';
    const startFreq = heavy ? 175 : 220;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + (heavy ? 0.19 : 0.11));

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.72 : 0.48, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.21 : 0.12));

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.22);

    // Crisp transient crack
    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = heavy ? 900 : 1400;

      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(heavy ? 0.36 : 0.24, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      noise.connect(hp);
      hp.connect(ng);
      ng.connect(dest);
      noise.start(now);
      noise.stop(now + 0.08);
    }

    if (crit) {
      const ring = this.ctx.createOscillator();
      ring.type = 'sawtooth';
      ring.frequency.setValueAtTime(880, now);
      ring.frequency.exponentialRampToValueAtTime(1320, now + 0.09);

      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.16, now);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      ring.connect(rg);
      rg.connect(dest);
      ring.start(now);
      ring.stop(now + 0.15);
    }
  }

  public playParry(): void {
    this.triggerVisualPulse(0.85);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;
    const freqs = [784, 1174.66, 1567.98];
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    lp.connect(dest);
    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.03, now + 0.2);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14 / (idx + 1), now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(g);
      g.connect(lp);
      osc.start(now);
      osc.stop(now + 0.24);
    });
  }

  /** Playful, pleasing, slightly mischievous secret unlock chime for The Cheat menu. */
  public playTheCheatUnlock(): void {
    this.unlock();
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxBus ?? this.master;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, now);
    lp.frequency.exponentialRampToValueAtTime(4200, now + 0.45);
    lp.connect(dest);

    // Sneaky tiptoe pizzicato notes leading into a cheeky resolved sparkle
    const motif: { t: number; freq: number; dur: number; type: OscillatorType; gain: number; bend?: number }[] = [
      { t: 0.0, freq: 369.99, dur: 0.11, type: 'triangle', gain: 0.16 }, // F#4
      { t: 0.085, freq: 392.0, dur: 0.11, type: 'triangle', gain: 0.16 }, // G4
      { t: 0.17, freq: 440.0, dur: 0.11, type: 'triangle', gain: 0.17 }, // A4
      { t: 0.26, freq: 554.37, dur: 0.14, type: 'triangle', gain: 0.15, bend: 587.33 }, // C#5 -> sly slide to D5
      { t: 0.36, freq: 587.33, dur: 0.42, type: 'sine', gain: 0.14 }, // D5 warm bell
      { t: 0.39, freq: 880.0, dur: 0.45, type: 'sine', gain: 0.1 }, // A5 bright sparkle
      { t: 0.42, freq: 1174.66, dur: 0.38, type: 'sine', gain: 0.07, bend: 1210 }, // D6 playful wink
    ];

    for (const note of motif) {
      const start = now + note.t;
      const osc = this.ctx.createOscillator();
      osc.type = note.type;
      osc.frequency.setValueAtTime(note.freq, start);
      if (note.bend) {
        osc.frequency.exponentialRampToValueAtTime(note.bend, start + Math.min(0.14, note.dur * 0.7));
      }

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0008, start);
      g.gain.linearRampToValueAtTime(note.gain, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, start + note.dur);

      osc.connect(g);
      g.connect(lp);
      osc.start(start);
      osc.stop(start + note.dur + 0.03);
    }
  }

  /** Crisp retro CRT power-down / cheeky zip-pop SFX when closing The Cheat menu. */
  public playTheCheatClose(locked = false): void {
    this.unlock();
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.uiBus ?? this.sfxBus ?? this.master;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(locked ? 2400 : 3400, now);
    lp.frequency.exponentialRampToValueAtTime(420, now + 0.24);
    lp.connect(dest);

    // CRT collapse sweep
    const sweep = this.ctx.createOscillator();
    sweep.type = locked ? 'sawtooth' : 'triangle';
    sweep.frequency.setValueAtTime(locked ? 520 : 880, now);
    sweep.frequency.exponentialRampToValueAtTime(locked ? 110 : 190, now + 0.22);
    const sweepGain = this.ctx.createGain();
    sweepGain.gain.setValueAtTime(0.001, now);
    sweepGain.gain.linearRampToValueAtTime(locked ? 0.11 : 0.12, now + 0.012);
    sweepGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.23);
    sweep.connect(sweepGain);
    sweepGain.connect(lp);
    sweep.start(now);
    sweep.stop(now + 0.25);

    // Cheeky closing chirp / lock clunk
    const blip = this.ctx.createOscillator();
    blip.type = 'sine';
    const blipStart = now + (locked ? 0.09 : 0.055);
    blip.frequency.setValueAtTime(locked ? 210 : 1174.66, blipStart);
    blip.frequency.exponentialRampToValueAtTime(locked ? 92 : 587.33, blipStart + 0.12);
    const blipGain = this.ctx.createGain();
    blipGain.gain.setValueAtTime(0.001, blipStart);
    blipGain.gain.linearRampToValueAtTime(locked ? 0.14 : 0.085, blipStart + 0.008);
    blipGain.gain.exponentialRampToValueAtTime(0.0008, blipStart + 0.14);
    blip.connect(blipGain);
    blipGain.connect(lp);
    blip.start(blipStart);
    blip.stop(blipStart + 0.16);
  }

  /**
   * Plays a short mode-matched procedural launch sting routed through `sfxBus`
   * so Master, SFX, and Mute govern it automatically. Returns stop/pause/resume controls.
   */
  public playModeIntroSting(
    profile: ModeIntroAudioProfile,
    durationSec: number,
  ): { stop: () => void; pause: () => void; resume: () => void } {
    this.unlock();
    const noop = { stop: () => undefined, pause: () => undefined, resume: () => undefined };
    if (this.muted || !this.ctx || !this.master) return noop;
    const ctx = this.ctx;
    const dest = this.sfxBus ?? this.master;
    const now = ctx.currentTime;
    const scale = Math.max(0.55, Math.min(1.2, durationSec / 3.0));

    const stingGain = ctx.createGain();
    stingGain.gain.setValueAtTime(1.0, now);
    stingGain.connect(dest);

    const oscs: OscillatorNode[] = [];
    let stopped = false;

    const addTone = (
      tOffset: number,
      freq: number,
      dur: number,
      type: OscillatorType,
      gain: number,
      endFreq?: number,
    ) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      const start = now + tOffset;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, start + Math.max(0.04, dur * 0.85));
      }
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0008, start);
      g.gain.linearRampToValueAtTime(gain, start + Math.min(0.03, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
      osc.connect(g);
      g.connect(stingGain);
      osc.start(start);
      osc.stop(start + dur + 0.04);
      oscs.push(osc);
    };

    if (profile === 'mega_sonic_hd') {
      // Sub-boom + metallic golden-ring arpeggio + hero fifth shimmer
      addTone(0.0, 96, 0.55, 'sine', 0.22, 36);
      addTone(0.04, 192, 0.35, 'triangle', 0.12, 64);
      const ringNotes = [587.33, 880, 1174.66, 1318.51, 1760];
      ringNotes.forEach((f, idx) => {
        addTone(0.18 + idx * 0.085, f, 0.48, 'sine', 0.1 - idx * 0.008);
        addTone(0.18 + idx * 0.085, f * 2.0, 0.24, 'triangle', 0.045);
      });
      // Lock-in hero brass fifth
      addTone(0.75 * Math.min(1.4, scale), 146.83, 0.95, 'sawtooth', 0.05);
      addTone(0.75 * Math.min(1.4, scale), 220.0, 0.95, 'triangle', 0.08);
      addTone(0.78 * Math.min(1.4, scale), 587.33, 0.9, 'sine', 0.09);
    } else if (profile === 'south_park_paper') {
      // Dry playful muted pluck & cardboard snare-pop (no neon shimmer)
      addTone(0.0, 165, 0.11, 'triangle', 0.18, 72);
      addTone(0.14, 293.66, 0.14, 'triangle', 0.13);
      addTone(0.28, 369.99, 0.16, 'triangle', 0.12);
      addTone(0.42, 440, 0.24, 'triangle', 0.14);
    } else if (profile === 'latent_drift') {
      // Warm cathedral fifth chord swell
      addTone(0.0, 196.0, 1.15, 'sine', 0.11);
      addTone(0.06, 293.66, 1.1, 'sine', 0.09);
      addTone(0.14, 392.0, 1.05, 'triangle', 0.06);
      addTone(0.26, 587.33, 0.9, 'sine', 0.075);
    } else if (profile === 'dark_souls') {
      // Solemn low sub-drone + metallic bell
      addTone(0.0, 73.42, 1.25, 'triangle', 0.16);
      addTone(0.02, 110.0, 1.15, 'sawtooth', 0.045);
      addTone(0.24, 293.66, 1.0, 'sine', 0.09);
      addTone(0.26, 440.0, 0.85, 'sine', 0.055);
    } else if (profile === 'cyberpunk') {
      // Tight punchy bass hit + fifth synth blip
      addTone(0.0, 110, 0.34, 'sawtooth', 0.11, 48);
      addTone(0.12, 329.63, 0.42, 'square', 0.045);
      addTone(0.14, 493.88, 0.48, 'sawtooth', 0.055);
    } else if (profile === 'retro_chip') {
      // Crisp 8-bit square arpeggio fanfare
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        addTone(idx * 0.075, f, 0.18, 'square', 0.055);
      });
    } else if (profile === 'arcade_pulse') {
      addTone(0.0, 261.63, 0.38, 'triangle', 0.12);
      addTone(0.09, 329.63, 0.42, 'triangle', 0.1);
      addTone(0.18, 523.25, 0.56, 'sine', 0.11);
    } else {
      addTone(0.0, 440, 0.45, 'sine', 0.09);
      addTone(0.11, 659.25, 0.55, 'sine', 0.08);
    }

    return {
      stop: () => {
        if (stopped) return;
        stopped = true;
        const t = ctx.currentTime;
        try {
          stingGain.gain.cancelScheduledValues(t);
          stingGain.gain.setTargetAtTime(0.0001, t, 0.025);
        } catch {
          // Ignore already-closed context
        }
        window.setTimeout(() => {
          for (const osc of oscs) {
            try {
              osc.stop();
              osc.disconnect();
            } catch {
              // Ignore stopped osc
            }
          }
          try {
            stingGain.disconnect();
          } catch {
            // Ignore already disconnected node
          }
        }, 90);
      },
      pause: () => {
        if (stopped) return;
        try {
          stingGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.025);
        } catch {
          // Ignore closed context
        }
      },
      resume: () => {
        if (stopped || this.muted) return;
        try {
          stingGain.gain.setTargetAtTime(1.0, ctx.currentTime, 0.035);
        } catch {
          // Ignore closed context
        }
      },
    };
  }

  public playBlock(): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 720;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.25, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(filter);
    filter.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playJump(isDouble = false): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isDouble ? 290 : 190, now);
    osc.frequency.exponentialRampToValueAtTime(isDouble ? 540 : 370, now + 0.09);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playDash(): void {
    this.playWhoosh(1.45, 0.28);
  }

  public playLand(): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.065);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.12, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playSpecial(): void {
    this.triggerVisualPulse(1.25);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;
    const notes = [220, 330, 440, 660];
    notes.forEach((n, i) => {
      if (!this.ctx) return;
      const t = now + i * 0.03;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(n, t);
      osc.frequency.exponentialRampToValueAtTime(n * 1.45, t + 0.32);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1650, t);
      filter.frequency.exponentialRampToValueAtTime(400, t + 0.36);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.085, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);

      osc.connect(filter);
      filter.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.4);
    });
    this.playImpact(true, true);
  }

  public playGunshot(kind: RangedWeaponId): void {
    const pulseAmt =
      kind === 'railgun' || kind === 'plasma_cannon'
        ? 0.92
        : kind === 'fast_shotgun'
          ? 0.78
          : kind === 'dual_handguns' || kind === 'beam_laser'
            ? 0.48
            : 0.34;
    this.triggerVisualPulse(pulseAmt);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;

    const osc = this.ctx.createOscillator();
    osc.type =
      kind === 'railgun' || kind === 'beam_laser'
        ? 'sawtooth'
        : kind === 'plasma_cannon'
          ? 'sine'
          : kind === 'fast_shotgun'
            ? 'sawtooth'
            : kind === 'machine_gun' || kind === 'shuriken_fan'
              ? 'square'
              : 'triangle';
    const startF =
      kind === 'railgun'
        ? 1120
        : kind === 'beam_laser'
          ? 960
          : kind === 'plasma_cannon'
            ? 320
            : kind === 'shuriken_fan'
              ? 780
              : kind === 'flamethrower'
                ? 210
                : kind === 'fast_shotgun'
                  ? 280
                  : kind === 'machine_gun'
                    ? 420
                    : 540;
    const endF =
      kind === 'railgun' ? 180 : kind === 'beam_laser' ? 320 : kind === 'shuriken_fan' ? 420 : 65;
    const dur =
      kind === 'railgun'
        ? 0.19
        : kind === 'plasma_cannon'
          ? 0.18
          : kind === 'fast_shotgun'
            ? 0.14
            : kind === 'flamethrower'
              ? 0.085
              : kind === 'machine_gun'
                ? 0.06
                : 0.095;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(endF, now + dur);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = kind === 'railgun' || kind === 'beam_laser' ? 2600 : 3200;

    const g = this.ctx.createGain();
    const peak =
      kind === 'railgun' || kind === 'fast_shotgun' || kind === 'plasma_cannon'
        ? 0.28
        : kind === 'flamethrower'
          ? 0.14
          : kind === 'machine_gun'
            ? 0.16
            : 0.21;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + dur + 0.01);

    if (this.noiseBuffer) {
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = kind === 'flamethrower' ? 'lowpass' : 'bandpass';
      bp.frequency.value =
        kind === 'flamethrower'
          ? 680
          : kind === 'railgun'
            ? 2200
            : kind === 'fast_shotgun'
              ? 1100
              : kind === 'machine_gun'
                ? 1950
                : 1700;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(
        kind === 'fast_shotgun' || kind === 'flamethrower' ? 0.26 : 0.15,
        now + 0.003,
      );
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.9);
      nSrc.connect(bp);
      bp.connect(ng);
      ng.connect(dest);
      nSrc.start(now);
      nSrc.stop(now + dur);
    }
  }

  public playPickup(type: PickupType): void {
    this.triggerVisualPulse(0.45);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const decision = this.pickupThrottle.tryTrigger(now * 1000, 160);
    if (!decision.allowed) return;
    const dest = this.sfxPickups ?? this.master;

    const seqMap: Record<PickupType, number[]> = {
      heal: [523.25, 659.25, 783.99],
      maxhp: [440, 554.37, 659.25, 880],
      dmg: [587.33, 739.99, 987.77],
      armor: [392, 523.25, 659.25],
      xp: [783.99, 987.77],
      ammo: [330, 440, 659.25],
    };
    const notes = seqMap[type];
    const peakGain = Math.max(0.04, 0.18 * decision.gainMultiplier);
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq * decision.pitchRatio, t);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(peakGain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playDryFireClick(): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const decision = this.pickupThrottle.tryTrigger(now * 1000, 260);
    if (!decision.allowed) return;
    const dest = this.sfxBus ?? this.master;

    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.032);

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(900, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.06 * decision.gainMultiplier, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.038);

    osc.connect(hp);
    hp.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.042);
  }

  /**
   * Harmonic node pluck for Latent Drift's Attention Thread.
   * Timbre glides smoothly from pure sine (Crystal) to warm triangle (Flow)
   * to low-pass filtered sawtooth refraction (Fracture).
   */
  public playHarmonicNode(noteIndex: number, temperature: number): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const decision = this.pickupThrottle.tryTrigger(now * 1000, 48);
    if (!decision.allowed) return;
    const dest = this.sfxBus ?? this.master;

    const t = Math.max(0, Math.min(1.5, temperature));
    // Lydian pentatonic interval ladder (C4, D4, E4, F#4, G4, A4, B4, D5)
    const freqs = [261.63, 293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 587.33];
    const baseFreq = freqs[Math.abs(Math.floor(noteIndex)) % freqs.length]!;
    const shimmerDetune = t > 0.85 ? 8 : t > 0.35 ? 3 : 0;

    const osc = this.ctx.createOscillator();
    osc.type = t <= 0.35 ? 'sine' : t <= 0.85 ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(baseFreq * decision.pitchRatio, now);
    osc.detune.setValueAtTime(shimmerDetune, now);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(t <= 0.35 ? 1600 : t <= 0.85 ? 2400 : 1950, now);
    lp.frequency.exponentialRampToValueAtTime(680, now + 0.24);
    lp.Q.value = t > 0.85 ? 3.2 : 0.9;

    const g = this.ctx.createGain();
    const peak = (t > 0.85 ? 0.085 : 0.115) * decision.gainMultiplier;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(lp);
    lp.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  /**
   * Multi-voice harmonic chord resolved when closing an Attention Thread polygon.
   */
  public playHarmonicChord(kind: 'triangle' | 'quad' | 'star', temperature: number): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxBus ?? this.master;
    const t = Math.max(0, Math.min(1.5, temperature));

    const chordMap: Record<'triangle' | 'quad' | 'star', number[]> = {
      triangle: [261.63, 329.63, 392.0],
      quad: [261.63, 329.63, 392.0, 493.88],
      star: [261.63, 329.63, 369.99, 493.88, 587.33],
    };
    const freqs = chordMap[kind];
    const dur = kind === 'star' ? 0.62 : kind === 'quad' ? 0.48 : 0.38;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(t <= 0.35 ? 1900 : t <= 0.85 ? 2600 : 2900, now);
    lp.frequency.exponentialRampToValueAtTime(720, now + dur);
    lp.Q.value = t > 0.85 ? 2.4 : 0.7;
    lp.connect(dest);

    const perVoicePeak = (kind === 'star' ? 0.068 : 0.078) * (3 / freqs.length);
    freqs.forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.022;
      const osc = this.ctx.createOscillator();
      osc.type = t <= 0.35 ? 'sine' : t <= 0.85 ? 'triangle' : idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      if (t > 0.85) {
        osc.detune.setValueAtTime(idx % 2 === 0 ? -6 : 6, start);
      }

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(perVoicePeak, start + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, start + dur);

      osc.connect(g);
      g.connect(lp);
      osc.start(start);
      osc.stop(start + dur + 0.04);
    });
  }

  /**
   * Continuous sub-harmonic manifold drone for LATENT DRIFT v2.0 Phase D.
   * Blends filter cutoff, fifth shimmer, and chorus detune across the 4
   * Embedding Space quadrants, Origin Aperture, and Movement I → IV.
   * Routed through `musicBus` so Master/Music volume and Mute govern it cleanly.
   */
  public updateCathedralDrone(input: CathedralDroneInput): void {
    if (this.destroyed || this.muted || !this.ctx || !this.master) {
      if (this.cathedralDrone) this.stopCathedralDrone();
      return;
    }
    if (input.paused) {
      this.stopCathedralDrone();
      return;
    }
    if (this.cathedralDroneStopTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.cathedralDroneStopTimer);
      this.cathedralDroneStopTimer = null;
    }

    const targets = computeCathedralDroneTargets(input);
    const now = this.ctx.currentTime;

    if (!this.cathedralDrone) {
      const dest = this.musicBus ?? this.master;
      const subOsc = this.ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(targets.rootFreqHz, now);

      const padOsc = this.ctx.createOscillator();
      padOsc.type = 'triangle';
      padOsc.frequency.setValueAtTime(targets.rootFreqHz * 2, now);

      const fifthOsc = this.ctx.createOscillator();
      fifthOsc.type = 'sine';
      fifthOsc.frequency.setValueAtTime(targets.rootFreqHz * 1.498, now);

      const fifthGain = this.ctx.createGain();
      fifthGain.gain.setValueAtTime(targets.fifthGain, now);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(targets.cutoffHz, now);
      filter.Q.setValueAtTime(targets.qValue, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);

      subOsc.connect(filter);
      padOsc.connect(filter);
      fifthOsc.connect(fifthGain);
      fifthGain.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      subOsc.start(now);
      padOsc.start(now);
      fifthOsc.start(now);

      this.cathedralDrone = { subOsc, padOsc, fifthOsc, fifthGain, filter, gain };
    }

    const d = this.cathedralDrone;
    const tc = 0.085;
    d.subOsc.frequency.setTargetAtTime(targets.rootFreqHz, now, tc);
    d.subOsc.detune.setTargetAtTime(targets.subDetuneCents, now, tc);
    d.padOsc.frequency.setTargetAtTime(targets.rootFreqHz * 2, now, tc);
    d.padOsc.detune.setTargetAtTime(targets.padDetuneCents, now, tc);
    d.fifthOsc.frequency.setTargetAtTime(targets.rootFreqHz * 1.498, now, tc);
    d.fifthGain.gain.setTargetAtTime(targets.fifthGain, now, tc);
    d.filter.frequency.setTargetAtTime(targets.cutoffHz, now, tc);
    d.filter.Q.setTargetAtTime(targets.qValue, now, tc);
    d.gain.gain.setTargetAtTime(targets.gain, now, 0.14);
  }

  /** Smoothly fades out and tears down the continuous manifold drone. */
  public stopCathedralDrone(): void {
    const d = this.cathedralDrone;
    if (!d) return;

    if (this.cathedralDroneStopTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.cathedralDroneStopTimer);
      this.cathedralDroneStopTimer = null;
    }

    const cleanup = () => {
      this.cathedralDroneStopTimer = null;
      try {
        d.subOsc.stop();
        d.padOsc.stop();
        d.fifthOsc.stop();
        d.subOsc.disconnect();
        d.padOsc.disconnect();
        d.fifthOsc.disconnect();
        d.fifthGain.disconnect();
        d.filter.disconnect();
        d.gain.disconnect();
      } catch {
        // Ignore already-stopped nodes during teardown
      }
      if (this.cathedralDrone === d) {
        this.cathedralDrone = null;
      }
    };

    if (this.destroyed || !this.ctx || this.ctx.state === 'closed') {
      cleanup();
      return;
    }

    try {
      const now = this.ctx.currentTime;
      d.gain.gain.cancelScheduledValues(now);
      d.gain.gain.setTargetAtTime(0.0001, now, 0.055);
    } catch {
      cleanup();
      return;
    }

    if (typeof window !== 'undefined') {
      this.cathedralDroneStopTimer = window.setTimeout(cleanup, 220);
    } else {
      cleanup();
    }
  }

  /** Crystalline Lydian Maj9 chime triggered on Perplexity Crits (H > 0.72). */
  public playPerplexityCrit(temperature: number): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const decision = this.pickupThrottle.tryTrigger(now * 1000, 64);
    if (!decision.allowed) return;
    const dest = this.sfxBus ?? this.master;

    const freqs = buildPerplexityCritVoicing(temperature);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3400, now);
    lp.frequency.exponentialRampToValueAtTime(1150, now + 0.56);
    lp.Q.value = 1.1;
    lp.connect(dest);

    freqs.forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.024;
      const osc = this.ctx.createOscillator();
      osc.type = idx < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.detune.setValueAtTime(idx % 2 === 0 ? -4 : 4, start);

      const g = this.ctx.createGain();
      const peak = (0.048 - idx * 0.004) * decision.gainMultiplier;
      g.gain.setValueAtTime(0.0005, start);
      g.gain.linearRampToValueAtTime(Math.max(0.012, peak), start + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0005, start + 0.44 + idx * 0.03);

      osc.connect(g);
      g.connect(lp);
      osc.start(start);
      osc.stop(start + 0.52 + idx * 0.03);
    });
  }

  /** Taut plucked harmonic string leaping upward on a Probability Branch Ride override. */
  public playBranchOverride(rare = false): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const decision = this.pickupThrottle.tryTrigger(now * 1000, 56);
    if (!decision.allowed) return;
    const dest = this.sfxBus ?? this.master;

    const { baseHz, targetHz, overtoneHz } = buildBranchOverrideIntervals(rare);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(rare ? 3200 : 2500, now);
    lp.frequency.exponentialRampToValueAtTime(760, now + 0.34);
    lp.Q.value = 1.6;
    lp.connect(dest);

    // Primary taut glide
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseHz, now);
    osc.frequency.exponentialRampToValueAtTime(targetHz, now + 0.085);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(0.095 * decision.gainMultiplier, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.36);

    osc.connect(g);
    g.connect(lp);
    osc.start(now);
    osc.stop(now + 0.39);

    // Bell-like overtone shimmer
    const chime = this.ctx.createOscillator();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(overtoneHz, now + 0.045);

    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.0005, now + 0.045);
    cg.gain.linearRampToValueAtTime((rare ? 0.068 : 0.045) * decision.gainMultiplier, now + 0.06);
    cg.gain.exponentialRampToValueAtTime(0.0005, now + 0.42);

    chime.connect(cg);
    cg.connect(lp);
    chime.start(now + 0.045);
    chime.stop(now + 0.45);
  }

  /** Gentle downward pitch-detune muffled pulse when Mode Collapse (H < 0.28) begins. */
  public playModeCollapseWarning(): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxBus ?? this.master;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + 0.34);
    lp.Q.value = 2.6;
    lp.connect(dest);

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(164.81, now);
    osc.frequency.exponentialRampToValueAtTime(116.54, now + 0.32);

    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(82.41, now);
    sub.frequency.exponentialRampToValueAtTime(61.74, now + 0.32);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(0.085, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.36);

    osc.connect(g);
    sub.connect(g);
    g.connect(lp);
    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.39);
    sub.stop(now + 0.39);
  }

  /** Glass-fracture suspended cluster decaying into a soft cathedral breath on WEIGHT MISMATCH. */
  public playBossFeintMismatch(): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxBus ?? this.master;

    const freqs = buildBossFeintChord();
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1250, now);
    hp.frequency.exponentialRampToValueAtTime(620, now + 0.38);
    hp.Q.value = 1.4;
    hp.connect(dest);

    freqs.forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.012;
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.detune.setValueAtTime((idx - 2) * 5, start);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0005, start);
      g.gain.linearRampToValueAtTime(0.044, start + 0.009);
      g.gain.exponentialRampToValueAtTime(0.0005, start + 0.34);

      osc.connect(g);
      g.connect(hp);
      osc.start(start);
      osc.stop(start + 0.37);
    });

    // Soft 0.15s cathedral breath tail
    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const nf = this.ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.setValueAtTime(1850, now + 0.06);
      nf.Q.value = 0.85;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0005, now + 0.06);
      ng.gain.linearRampToValueAtTime(0.032, now + 0.12);
      ng.gain.exponentialRampToValueAtTime(0.0005, now + 0.27);
      noise.connect(nf);
      nf.connect(ng);
      ng.connect(dest);
      noise.start(now + 0.06);
      noise.stop(now + 0.3);
    }
  }

  /** Deep resonant cathedral bell sweep triggered on boss 25% HP Re-Weighting. */
  public playCathedralReweight(): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxBus ?? this.master;

    const partials: Array<{ hz: number; peak: number; dur: number; type: OscillatorType }> = [
      { hz: 65.41, peak: 0.14, dur: 0.92, type: 'sine' },
      { hz: 130.81, peak: 0.08, dur: 0.78, type: 'triangle' },
      { hz: 196.0, peak: 0.055, dur: 0.65, type: 'sine' },
      { hz: 311.13, peak: 0.035, dur: 0.52, type: 'sine' },
    ];

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1350, now);
    lp.frequency.exponentialRampToValueAtTime(240, now + 0.95);
    lp.Q.value = 0.9;
    lp.connect(dest);

    partials.forEach((p) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = p.type;
      osc.frequency.setValueAtTime(p.hz * 1.04, now);
      osc.frequency.exponentialRampToValueAtTime(p.hz, now + 0.16);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(p.peak, now + 0.022);
      g.gain.exponentialRampToValueAtTime(0.0005, now + p.dur);

      osc.connect(g);
      g.connect(lp);
      osc.start(now);
      osc.stop(now + p.dur + 0.05);
    });
  }

  public playStageClear(): void {
    this.triggerVisualPulse(0.8);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.uiBus ?? this.sfxBus ?? this.master;

    // Warm low-pass filtered Fmaj7 arpeggio — soft attack, pleasant decay, minimal echo
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1650;
    lp.Q.value = 0.5;
    lp.connect(dest);

    const chord = [349.23, 440, 523.25, 659.25];
    chord.forEach((freq, i) => {
      if (!this.ctx) return;
      const t = now + i * 0.068;

      const osc = this.ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      const g = this.ctx.createGain();
      const peak = 0.078 - i * 0.005;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.022);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

      const out = this.panNode(lp, (i - 1.5) * 0.14);
      osc.connect(g);
      g.connect(out);
      this.sendToReverb(g, 0.04);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  public playLevelUp(): void {
    this.triggerVisualPulse(0.85);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.uiBus ?? this.sfxBus ?? this.master;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2100;
    lp.connect(dest);

    const chord = [392.0, 493.88, 587.33, 783.99];
    chord.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const t = now + i * 0.058;
      osc.frequency.setValueAtTime(freq, t);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.095, t + 0.016);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      osc.connect(g);
      g.connect(lp);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playWaveTransition(isBossOrStage: boolean): void {
    this.triggerVisualPulse(isBossOrStage ? 1.1 : 0.85);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.uiBus ?? this.sfxBus ?? this.master;
    const arp = isBossOrStage
      ? [293.66, 369.99, 440, 587.33]
      : [349.23, 440, 523.25, 659.25];
    arp.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.02, t + 0.24);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1850;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);

      osc.connect(filter);
      filter.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public playSlotTick(): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.uiBus ?? this.sfxBus ?? this.master;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680 + Math.random() * 110, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.032);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
    osc.connect(lp);
    lp.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playJackpotFanfare(tier: 'bonus' | 'mega' | 'jackpot'): void {
    this.triggerVisualPulse(tier === 'jackpot' ? 1.2 : 0.95);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.uiBus ?? this.sfxBus ?? this.master;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2100;
    lp.connect(dest);

    const notes =
      tier === 'jackpot'
        ? [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66]
        : tier === 'mega'
          ? [349.23, 440, 523.25, 659.25, 783.99]
          : [349.23, 440, 523.25, 659.25];

    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const t = now + i * 0.062;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      const bell = this.ctx.createOscillator();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(Math.min(1600, freq * 1.5), t);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.095, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);

      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.001, t);
      bg.gain.linearRampToValueAtTime(0.032, t + 0.015);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

      osc.connect(g);
      bell.connect(bg);
      g.connect(lp);
      bg.connect(lp);
      osc.start(t);
      bell.start(t);
      osc.stop(t + 0.36);
      bell.stop(t + 0.26);
    });
  }

  public playZap(): void {
    this.triggerVisualPulse(0.45);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.11);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1950;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(lp);
    lp.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playSoulsParry(): void {
    this.triggerVisualPulse(1.0);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2200;
    lp.connect(dest);

    [293.66, 440, 659.25, 987.77].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.97, now + 0.42);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.068, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

      osc.connect(g);
      g.connect(lp);
      this.sendToReverb(g, 0.07);
      osc.start(now);
      osc.stop(now + 0.48);
    });
  }

  public playSoulsRiposte(): void {
    this.triggerVisualPulse(1.25);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.4);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.32, now + 0.006);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    sub.connect(sg);
    sg.connect(dest);
    sub.start(now);
    sub.stop(now + 0.44);

    const ring = this.ctx.createOscillator();
    ring.type = 'sawtooth';
    ring.frequency.setValueAtTime(640, now);
    ring.frequency.exponentialRampToValueAtTime(180, now + 0.24);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1750;
    const rg = this.ctx.createGain();
    rg.gain.setValueAtTime(0.001, now);
    rg.gain.linearRampToValueAtTime(0.11, now + 0.008);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    ring.connect(lp);
    lp.connect(rg);
    rg.connect(dest);
    this.sendToReverb(rg, 0.08);
    ring.start(now);
    ring.stop(now + 0.28);
  }

  public playFlaskDrink(): void {
    this.triggerVisualPulse(0.6);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxPickups ?? this.sfxBus ?? this.master;
    [349.23, 440, 523.25, 659.25].forEach((freq, i) => {
      if (!this.ctx) return;
      const t = now + i * 0.07;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.085, t + 0.016);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playTransformationAwaken(tier: number): void {
    const profile = getTransformAudioProfile(tier);
    this.triggerVisualPulse(1.15 + profile.intensity * 0.45);
    if (this.muted || !this.ctx || !this.master) return;

    const ctx = this.ctx;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;
    const now = ctx.currentTime;
    const ig = now + profile.ignitionSec;
    const end = now + profile.totalDurationSec;
    const vol = Math.min(1.0, profile.intensity * 0.85);

    // 1. Fluttering LFO-modulated Aura Noise Roar (classic anime flame-turbine whoosh)
    if (this.noiseBuffer) {
      const auraSrc = ctx.createBufferSource();
      auraSrc.buffer = this.noiseBuffer;
      auraSrc.loop = true;

      const auraFilter = ctx.createBiquadFilter();
      auraFilter.type = 'bandpass';
      auraFilter.Q.setValueAtTime(profile.family === 'ultra_instinct' ? 2.4 : 1.4, now);
      auraFilter.frequency.setValueAtTime(profile.noiseStartHz, now);
      auraFilter.frequency.exponentialRampToValueAtTime(profile.noisePeakHz, ig);
      auraFilter.frequency.exponentialRampToValueAtTime(profile.noiseTailHz, end);

      const auraGain = ctx.createGain();
      auraGain.gain.setValueAtTime(0.001, now);
      auraGain.gain.linearRampToValueAtTime(0.16 * vol, ig * 0.99);
      auraGain.gain.linearRampToValueAtTime(0.28 * vol, ig + 0.03);
      auraGain.gain.exponentialRampToValueAtTime(0.09 * vol, ig + 0.48);
      auraGain.gain.exponentialRampToValueAtTime(0.001, end);

      // Tremolo flutter modulation (the unmistakable pulsing "vwwwhh-shhh" aura beat)
      const flutterLfo = ctx.createOscillator();
      flutterLfo.type = 'triangle';
      flutterLfo.frequency.setValueAtTime(profile.auraFlutterHz * 0.8, now);
      flutterLfo.frequency.linearRampToValueAtTime(profile.auraFlutterHz * 1.15, ig);
      flutterLfo.frequency.linearRampToValueAtTime(profile.auraFlutterHz * 0.92, end);

      const flutterDepth = ctx.createGain();
      flutterDepth.gain.setValueAtTime(0.075 * vol, now);
      flutterDepth.gain.linearRampToValueAtTime(0.11 * vol, ig);
      flutterDepth.gain.exponentialRampToValueAtTime(0.015 * vol, end);

      flutterLfo.connect(flutterDepth);
      flutterDepth.connect(auraGain.gain);

      auraSrc.connect(auraFilter);
      auraFilter.connect(auraGain);
      auraGain.connect(dest);
      if (this.reverbSend) auraGain.connect(this.reverbSend);

      auraSrc.start(now);
      auraSrc.stop(end + 0.08);
      flutterLfo.start(now);
      flutterLfo.stop(end + 0.08);
    }

    // 2. Dual Detuned Rising Ki Harmonic Swell (charge-up tension before shatter)
    const kiDetunes = [-11, 11];
    kiDetunes.forEach((cents, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.detune.setValueAtTime(cents, now);
      osc.frequency.setValueAtTime(profile.kiStartHz, now);
      osc.frequency.exponentialRampToValueAtTime(profile.kiPeakHz, ig);
      osc.frequency.exponentialRampToValueAtTime(profile.kiPeakHz * 0.82, ig + 0.24);

      const kf = ctx.createBiquadFilter();
      kf.type = 'lowpass';
      kf.Q.setValueAtTime(3.2, now);
      kf.frequency.setValueAtTime(480, now);
      kf.frequency.exponentialRampToValueAtTime(profile.noisePeakHz * 0.85, ig);
      kf.frequency.exponentialRampToValueAtTime(1100, ig + 0.35);

      const kg = ctx.createGain();
      kg.gain.setValueAtTime(0.001, now);
      kg.gain.linearRampToValueAtTime((idx === 0 ? 0.14 : 0.11) * vol, ig - 0.02);
      kg.gain.exponentialRampToValueAtTime(0.001, ig + 0.42);

      osc.connect(kf);
      kf.connect(kg);
      kg.connect(this.panNode(dest, idx === 0 ? -0.22 : 0.22));
      osc.start(now);
      osc.stop(ig + 0.46);
    });

    // 3. Optional Kaioken / SSJ3 / Omni rising pressure whistle
    if (profile.screamHz) {
      const [sStart, sPeak] = profile.screamHz;
      const whistle = ctx.createOscillator();
      whistle.type = 'sine';
      whistle.frequency.setValueAtTime(sStart, now + 0.02);
      whistle.frequency.exponentialRampToValueAtTime(sPeak, ig + 0.04);
      whistle.frequency.exponentialRampToValueAtTime(sPeak * 0.72, ig + 0.52);

      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.001, now + 0.02);
      wg.gain.linearRampToValueAtTime(0.085 * vol, ig);
      wg.gain.exponentialRampToValueAtTime(0.001, ig + 0.56);

      whistle.connect(wg);
      wg.connect(dest);
      if (this.reverbSend) wg.connect(this.reverbSend);
      whistle.start(now + 0.02);
      whistle.stop(ig + 0.6);
    }

    // 4. Explosive Sub-Bass Seismic Drop & Ignition Shatter at `ig`
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(profile.subStartHz, ig - 0.02);
    sub.frequency.exponentialRampToValueAtTime(profile.subEndHz, end - 0.08);
    const subG = ctx.createGain();
    subG.gain.setValueAtTime(0.001, now);
    subG.gain.linearRampToValueAtTime(0.11 * vol, ig - 0.02);
    subG.gain.linearRampToValueAtTime(0.38 * vol, ig + 0.02);
    subG.gain.exponentialRampToValueAtTime(0.001, end);
    sub.connect(subG);
    subG.connect(dest);
    sub.start(now);
    sub.stop(end + 0.05);

    if (this.noiseBuffer) {
      const burst = ctx.createBufferSource();
      burst.buffer = this.noiseBuffer;
      const bf = ctx.createBiquadFilter();
      bf.type = 'highpass';
      bf.frequency.setValueAtTime(520, ig);
      bf.frequency.exponentialRampToValueAtTime(1850, ig + 0.34);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.001, ig);
      bg.gain.linearRampToValueAtTime(0.29 * vol, ig + 0.012);
      bg.gain.exponentialRampToValueAtTime(0.001, ig + 0.44);
      burst.connect(bf);
      bf.connect(bg);
      bg.connect(dest);
      if (this.reverbSend) bg.connect(this.reverbSend);
      burst.start(ig);
      burst.stop(ig + 0.48);
    }

    // 5. Bio-Electric Stereo Lightning Crackles (SSJ2+, SSJ3, God, UI, Omni)
    for (let i = 0; i < profile.lightningBursts; i += 1) {
      const t = ig + 0.02 + i * 0.145 + (i % 2 === 0 ? 0.0 : 0.035);
      if (t >= end - 0.12) break;
      const pan = (i % 2 === 0 ? -1 : 1) * (0.28 + ((i * 37) % 50) / 100);
      const out = this.panNode(dest, pan);

      // Sharp electric arc zap
      const zap = ctx.createOscillator();
      zap.type = 'sawtooth';
      const baseZap = 1850 + ((i * 521) % 1400);
      zap.frequency.setValueAtTime(baseZap, t);
      zap.frequency.exponentialRampToValueAtTime(240 + ((i * 113) % 180), t + 0.085);

      const zf = ctx.createBiquadFilter();
      zf.type = 'bandpass';
      zf.frequency.setValueAtTime(baseZap * 0.9, t);
      zf.Q.setValueAtTime(2.6, t);

      const zg = ctx.createGain();
      zg.gain.setValueAtTime(0.001, t);
      zg.gain.linearRampToValueAtTime(0.11 * vol, t + 0.004);
      zg.gain.exponentialRampToValueAtTime(0.001, t + 0.095);

      zap.connect(zf);
      zf.connect(zg);
      zg.connect(out);
      if (this.reverbSend) zg.connect(this.reverbSend);
      zap.start(t);
      zap.stop(t + 0.11);

      // Crisp static snap click paired with each lightning fork
      if (this.noiseBuffer) {
        const snap = ctx.createBufferSource();
        snap.buffer = this.noiseBuffer;
        const sf = ctx.createBiquadFilter();
        sf.type = 'highpass';
        sf.frequency.setValueAtTime(3400, t);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.001, t);
        sg.gain.linearRampToValueAtTime(0.075 * vol, t + 0.003);
        sg.gain.exponentialRampToValueAtTime(0.001, t + 0.044);
        snap.connect(sf);
        sf.connect(sg);
        sg.connect(out);
        snap.start(t);
        snap.stop(t + 0.05);
      }
    }

    // 6. Signature Anime Harmonic Chord Bed & Divine / Ultra Instinct Glassy Bells
    profile.chordHz.forEach((freq, idx) => {
      const t = ig + idx * 0.032;
      const o = ctx.createOscillator();
      o.type = profile.family === 'ultra_instinct' || profile.family === 'god' ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(freq, t);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.001, t);
      og.gain.linearRampToValueAtTime((profile.family === 'ultra_instinct' ? 0.068 : 0.082) * vol, t + 0.04);
      og.gain.exponentialRampToValueAtTime(0.001, end);
      const span = Math.max(1, profile.chordHz.length - 1);
      const out = this.panNode(dest, (idx / span - 0.5) * 0.72);
      o.connect(og);
      og.connect(out);
      this.sendToReverb(og, 0.08);
      o.start(t);
      o.stop(end + 0.05);
    });

    profile.bellHz.forEach((freq, idx) => {
      const t = ig + 0.01 + idx * 0.055;
      const bell = ctx.createOscillator();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(freq, t);
      const bg = ctx.createGain();
      const peakGain = profile.family === 'ultra_instinct' ? 0.078 : 0.06;
      bg.gain.setValueAtTime(0.001, t);
      bg.gain.linearRampToValueAtTime(peakGain * vol, t + 0.014);
      bg.gain.exponentialRampToValueAtTime(0.001, Math.min(end + 0.15, t + 0.95));
      const pan = profile.bellHz.length > 1 ? (idx / (profile.bellHz.length - 1) - 0.5) * 0.62 : 0;
      bell.connect(bg);
      bg.connect(this.panNode(dest, pan));
      this.sendToReverb(bg, 0.07);
      bell.start(t);
      bell.stop(Math.min(end + 0.2, t + 1.0));
    });
  }

  public playBossEntrance(): void {
    this.triggerVisualPulse(1.25);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;

    const drop = this.ctx.createOscillator();
    drop.type = 'sawtooth';
    drop.frequency.setValueAtTime(195, now);
    drop.frequency.exponentialRampToValueAtTime(42, now + 1.0);
    const df = this.ctx.createBiquadFilter();
    df.type = 'lowpass';
    df.frequency.setValueAtTime(980, now);
    df.frequency.exponentialRampToValueAtTime(150, now + 1.0);
    const dg = this.ctx.createGain();
    dg.gain.setValueAtTime(0.001, now);
    dg.gain.linearRampToValueAtTime(0.24, now + 0.02);
    dg.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    drop.connect(df);
    df.connect(dg);
    dg.connect(dest);
    this.sendToReverb(dg, 0.1);
    drop.start(now);
    drop.stop(now + 1.15);

    const brass = [110, 220, 277.18, 329.63, 440, 659.25];
    brass.forEach((freq, idx) => {
      if (!this.ctx) return;
      const t = now + 0.16 + idx * 0.08;
      const out = this.panNode(dest, (idx - 2.5) * 0.22);
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.value = idx % 2 === 0 ? -5 : 5;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(860, t);
      filt.frequency.exponentialRampToValueAtTime(1950, t + 0.22);
      filt.frequency.exponentialRampToValueAtTime(980, t + 0.85);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.085, t + 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.88);
      osc.connect(filt);
      filt.connect(g);
      g.connect(out);
      this.sendToReverb(g, 0.1);
      osc.start(t);
      osc.stop(t + 0.92);
    });
  }

  public playBossEnrage(): void {
    this.triggerVisualPulse(1.25);
    this.setAudioStemState('tension');
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;

    // Rising dissonant Phase II siren-brass swell + sub-impact
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.78);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.28, now + 0.015);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
    sub.connect(sg);
    sg.connect(dest);
    sub.start(now);
    sub.stop(now + 0.85);

    const chord = [146.83, 207.65, 293.66, 415.3]; // Dramatic tritone tension dyads
    chord.forEach((freq, idx) => {
      if (!this.ctx) return;
      const out = this.panNode(dest, idx % 2 === 0 ? -0.34 : 0.34);
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq * 0.96, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.04, now + 0.65);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(480, now);
      lp.frequency.exponentialRampToValueAtTime(2200, now + 0.38);
      lp.frequency.exponentialRampToValueAtTime(860, now + 0.82);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.072, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.86);
      osc.connect(lp);
      lp.connect(g);
      g.connect(out);
      this.sendToReverb(g, 0.1);
      osc.start(now);
      osc.stop(now + 0.9);
    });
  }

  public playShieldDeflect(): void {
    this.triggerVisualPulse(0.32);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;
    [987.77, 1479.98].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.1, now + 0.09);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.075, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.12);
    });
  }

  public playSouthParkHit(heavy = false, crit = false): void {
    this.triggerVisualPulse(heavy ? 0.78 : 0.45);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.sfxCombat ?? this.sfxBus ?? this.master;

    // Cartoon comic slapstick pop + boing
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 320 : 440, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 120 : 210, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(crit ? 680 : 340, now + 0.14);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(heavy ? 0.42 : 0.3, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.17);

    if (this.noiseBuffer) {
      const slap = this.ctx.createBufferSource();
      slap.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1650;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.28, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      slap.connect(bp);
      bp.connect(sg);
      sg.connect(dest);
      slap.start(now);
      slap.stop(now + 0.07);
    }
  }

  public playKennyMuffle(): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.uiBus ?? this.sfxBus ?? this.master;
    [220, 265, 210].forEach((freq, idx) => {
      if (!this.ctx) return;
      const t = now + idx * 0.075;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      osc.connect(lp);
      lp.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.07);
    });
  }

  public playVoiceBlip(
    speakerOrArchetype: string | VoiceArchetype,
    options?: { char?: string; index?: number; hintCategory?: string; volumeScale?: number },
  ): void {
    if (this.muted || !this.ctx || !this.master) return;
    const nowMs = performance.now();
    if (nowMs - this.lastVoiceBlipMs < 36) return;
    const archetype = inferVoiceArchetypeFromSpeaker(speakerOrArchetype, options?.hintCategory);
    const spec = VOICE_BLIP_SPECS[archetype];
    const sample = sampleVoiceBlipNote(spec, options?.char, options?.index ?? 0);
    if (sample.skip) return;
    this.lastVoiceBlipMs = nowMs;

    const now = this.ctx.currentTime;
    const dest = this.uiBus ?? this.sfxBus ?? this.master;
    const osc = this.ctx.createOscillator();
    osc.type = sample.wave;
    osc.frequency.setValueAtTime(sample.freq, now);
    osc.frequency.exponentialRampToValueAtTime(sample.endFreq, now + sample.dur);

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = Math.min(2400, sample.filterHz);

    const gain = this.ctx.createGain();
    const peak = sample.gain * 0.85 * (options?.volumeScale ?? 1.0);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + sample.dur);

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + sample.dur + 0.015);
  }

  public playVoiceSignature(
    speaker: string,
    hintCategory?: string,
    volumeScale = 1.0,
  ): void {
    if (this.muted || !this.ctx || !this.master) return;
    const archetype = inferVoiceArchetypeFromSpeaker(speaker, hintCategory);
    const spec = VOICE_BLIP_SPECS[archetype];
    const word = (speaker.trim() || 'hey').replace(/[^a-zA-Z0-9]/g, '');
    const steps = Math.max(2, spec.cadenceSteps);
    for (let i = 0; i < steps; i++) {
      const char = word.length > 0 ? word[i % word.length] : 'a';
      window.setTimeout(() => {
        if (this.destroyed || this.muted || !this.ctx || !this.master) return;
        const sample = sampleVoiceBlipNote(spec, char, i + 1);
        if (sample.skip) return;
        const now = this.ctx.currentTime;
        const dest = this.uiBus ?? this.sfxBus ?? this.master;
        const osc = this.ctx.createOscillator();
        osc.type = sample.wave;
        osc.frequency.setValueAtTime(sample.freq, now);
        osc.frequency.exponentialRampToValueAtTime(sample.endFreq, now + sample.dur * 1.15);

        const filt = this.ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = Math.min(2400, sample.filterHz);

        const g = this.ctx.createGain();
        const peak = sample.gain * 1.05 * volumeScale;
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.007);
        g.gain.exponentialRampToValueAtTime(0.001, now + sample.dur * 1.18);

        osc.connect(filt);
        filt.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + sample.dur * 1.25);
      }, i * spec.syllableGapMs);
    }
  }

  public playSymphonicVictory(): void {
    this.triggerVisualPulse(1.0);
    this.setAudioStemState('victory');
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const dest = this.uiBus ?? this.sfxBus ?? this.master;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1850;
    lp.connect(dest);

    const fanfare = [293.66, 369.99, 440, 587.33, 739.99];
    fanfare.forEach((freq, i) => {
      if (!this.ctx) return;
      const t = now + i * 0.1;
      const osc = this.ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.095, t + 0.024);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.68);
      const out = this.panNode(lp, (i - 2) * 0.18);
      osc.connect(g);
      g.connect(out);
      this.sendToReverb(g, 0.06);
      osc.start(t);
      osc.stop(t + 0.72);
    });
  }

  /**
   * Warm, interactive console Menu UI Sound Kit routed through `uiBus`.
   * Uses resonant low-passed bubble bloops scaled cleanly against
   * AUDIO_MASTER_GAIN_SCALE so item swaps stay crisp and tactile over music.
   */
  public playUiSound(kind: UiSoundId): void {
    if (this.muted || !this.ctx || !this.master || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    const lastMs = this.lastUiSoundMs[kind] ?? 0;
    if (nowMs - lastMs < UI_SOUND_COOLDOWN_MS[kind]) return;
    this.lastUiSoundMs[kind] = nowMs;

    const now = this.ctx.currentTime;
    const dest = this.uiBus ?? this.sfxBus ?? this.master;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 1.65;
    lp.connect(dest);

    const playTone = (
      type: OscillatorType,
      freqStart: number,
      freqEnd: number,
      offsetSec: number,
      durSec: number,
      peak: number,
      reverbAmt = 0,
      attackRatio = 0.16,
    ) => {
      if (!this.ctx) return;
      const t = now + offsetSec;
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freqStart), t);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + durSec);
      }
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(
        peak,
        t + Math.min(0.014, Math.max(0.005, durSec * attackRatio)),
      );
      g.gain.exponentialRampToValueAtTime(0.0008, t + durSec);
      osc.connect(g);
      g.connect(lp);
      if (reverbAmt > 0) {
        this.sendToReverb(g, reverbAmt);
      }
      osc.start(t);
      osc.stop(t + durSec + 0.02);
    };

    switch (kind) {
      case 'focus': {
        if (nowMs - this.lastUiFocusMs > 420) {
          this.uiFocusStep = 0;
        } else {
          this.uiFocusStep = (this.uiFocusStep + 1) % UI_FOCUS_BLOOPS.length;
        }
        this.lastUiFocusMs = nowMs;
        const stepMult = UI_FOCUS_BLOOPS[this.uiFocusStep];
        lp.frequency.value = 2250;
        lp.Q.value = 1.85;
        // Rounded upward glass bubble bloop + soft harmonic sheen
        playTone('sine', 295 * stepMult, 520 * stepMult, 0, 0.09, 0.165, 0.02, 0.14);
        playTone('triangle', 590 * stepMult, 765 * stepMult, 0.008, 0.056, 0.045, 0.03, 0.2);
        break;
      }
      case 'confirm':
        lp.frequency.value = 2850;
        lp.Q.value = 1.45;
        playTone('sine', 392, 587.33, 0, 0.095, 0.155, 0.035, 0.12);
        playTone('triangle', 587.33, 783.99, 0.044, 0.145, 0.115, 0.05, 0.12);
        break;
      case 'back':
        lp.frequency.value = 1380;
        lp.Q.value = 1.5;
        playTone('sine', 445, 240, 0, 0.118, 0.135, 0.015, 0.12);
        playTone('triangle', 325, 195, 0.008, 0.088, 0.038, 0, 0.16);
        break;
      case 'tab':
        lp.frequency.value = 2400;
        lp.Q.value = 1.65;
        playTone('sine', 365, 595, 0, 0.08, 0.14, 0.025, 0.14);
        playTone('triangle', 730, 915, 0.012, 0.052, 0.044, 0.028, 0.18);
        break;
      case 'toggle_on':
        lp.frequency.value = 2600;
        lp.Q.value = 1.6;
        playTone('sine', 330, 660, 0, 0.09, 0.15, 0.028, 0.13);
        playTone('sine', 987.77, 1046.5, 0.03, 0.072, 0.046, 0.03, 0.18);
        break;
      case 'toggle_off':
        lp.frequency.value = 1480;
        lp.Q.value = 1.5;
        playTone('sine', 520, 280, 0, 0.088, 0.128, 0.012, 0.14);
        break;
      case 'page':
        lp.frequency.value = 2200;
        lp.Q.value = 1.7;
        playTone('sine', 290, 560, 0, 0.096, 0.135, 0.03, 0.14);
        playTone('sine', 440, 690, 0.038, 0.095, 0.07, 0.04, 0.16);
        break;
    }
  }

  public playUiFocus(): void {
    this.playUiSound('focus');
  }

  public playUiConfirm(): void {
    this.playUiSound('confirm');
  }

  public playUiBack(): void {
    this.playUiSound('back');
  }

  public playUiTab(): void {
    this.playUiSound('tab');
  }

  public playUiToggle(on: boolean): void {
    this.playUiSound(on ? 'toggle_on' : 'toggle_off');
  }

  public playUiPage(): void {
    this.playUiSound('page');
  }
}
