import type { PickupType } from './types';

const ASSET_BASE = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

const BGM_TRACKS = [
  `${ASSET_BASE}assets/aistudio/Game-Music-001_1ba3bbc7.mp3`,
  `${ASSET_BASE}assets/aistudio/Game-Music-002_d50a59c2.mp3`,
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

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBins: Uint8Array<ArrayBuffer> | null = null;
  private bgmSource: MediaElementAudioSourceNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private destroyed = false;
  private visualPulse = 0;
  private lastTelemetryTime = 0;

  private bgm: HTMLAudioElement | null = null;
  private bgmQueue: number[] = [];
  private readonly bgmVolume = 0.28;

  // Dynamic Procedural Soundtrack state
  private musicTheme: 'arcade' | 'symphonic' | 'ironmouse' | 'south_park' = 'arcade';
  private symphonicFloor = 1;
  private symphonicTimer: number | null = null;
  private symphonicStep = 0;
  private symphonicBus: GainNode | null = null;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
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
    // Ignore transient decode/network errors without interrupting gameplay
  };

  private ensureBgm(): HTMLAudioElement | null {
    if (this.destroyed || typeof Audio === 'undefined') return null;
    if (!this.bgm) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.loop = false;
      audio.volume = this.bgmSource ? 1 : this.bgmVolume;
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
        bgmGain.gain.value = 0.58;
        src.connect(bgmGain);
        bgmGain.connect(this.master ?? this.analyser);
        this.bgm.volume = 1;
        this.bgmSource = src;
      } catch {
        // Fallback: HTMLAudioElement plays directly if media source already attached or unsupported
      }
    }
    return this.bgm;
  }

  private startOrResumeBgm(): void {
    if (this.destroyed || this.muted) return;
    if (this.musicTheme !== 'arcade') {
      if (this.bgm && !this.bgm.paused) {
        this.bgm.pause();
      }
      this.startSymphonicLoop();
      return;
    }
    this.stopSymphonicLoop();
    const bgm = this.ensureBgm();
    if (!bgm) return;
    bgm.muted = false;
    bgm.volume = this.bgmSource ? 1 : this.bgmVolume;
    if (bgm.paused) {
      const playPromise = bgm.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    }
  }

  public setMusicTheme(
    theme: 'arcade' | 'symphonic' | 'ironmouse' | 'south_park',
    floor = 1,
  ): void {
    const prevTheme = this.musicTheme;
    this.musicTheme = theme;
    this.symphonicFloor = Math.max(1, Math.min(30, floor));
    if (theme !== 'arcade') {
      if (this.bgm && !this.bgm.paused) {
        this.bgm.pause();
      }
      if (prevTheme !== theme) {
        this.symphonicStep = 0;
      }
      if (!this.muted && this.ctx) {
        this.startSymphonicLoop();
      }
    } else {
      this.stopSymphonicLoop();
      if (!this.muted && this.ctx) {
        this.startOrResumeBgm();
      }
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.015);
    }
    if (this.bgm) {
      this.bgm.muted = muted;
      if (muted) {
        this.bgm.pause();
      }
    }
    if (muted) {
      this.stopSymphonicLoop();
    } else {
      this.unlock();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (this.destroyed) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 6;
        comp.attack.value = 0.002;
        comp.release.value = 0.12;

        const analyser = this.ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.72;
        this.analyser = analyser;
        this.freqBins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.42;
        this.master.connect(analyser);
        analyser.connect(comp);
        comp.connect(this.ctx.destination);

        const sampleRate = this.ctx.sampleRate;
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
    this.stopSymphonicLoop();
    if (this.bgm) {
      this.bgm.removeEventListener('ended', this.handleBgmEnded);
      this.bgm.removeEventListener('error', this.handleBgmError);
      this.bgm.pause();
      this.bgm.removeAttribute('src');
      this.bgm.load();
      this.bgm = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.master = null;
      this.analyser = null;
      this.symphonicBus = null;
      this.bgmSource = null;
    }
  }

  private ensureSymphonicBus(): GainNode | null {
    if (!this.ctx || !this.master) return null;
    if (!this.symphonicBus) {
      const bus = this.ctx.createGain();
      bus.gain.value = 0.72;

      const delayL = this.ctx.createDelay(1.0);
      delayL.delayTime.value = 0.24;
      const delayR = this.ctx.createDelay(1.0);
      delayR.delayTime.value = 0.37;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.32;
      const damp = this.ctx.createBiquadFilter();
      damp.type = 'lowpass';
      damp.frequency.value = 1850;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.42;

      bus.connect(this.master);
      bus.connect(delayL);
      delayL.connect(damp);
      damp.connect(delayR);
      delayR.connect(fb);
      fb.connect(delayL);
      damp.connect(wet);
      wet.connect(this.master);

      this.symphonicBus = bus;
    }
    return this.symphonicBus;
  }

  private stopSymphonicLoop(): void {
    if (this.symphonicTimer !== null) {
      window.clearTimeout(this.symphonicTimer);
      this.symphonicTimer = null;
    }
  }

  private startSymphonicLoop(): void {
    if (this.destroyed || this.muted || this.musicTheme === 'arcade') return;
    if (this.symphonicTimer !== null) return;
    this.scheduleNextSymphonicStep();
  }

  private scheduleNextSymphonicStep = (): void => {
    if (this.destroyed || this.muted || this.musicTheme === 'arcade') {
      this.symphonicTimer = null;
      return;
    }
    if (this.musicTheme === 'ironmouse') {
      const stepMs = (60 / 136 / 4) * 1000;
      if (this.ctx && this.ctx.state === 'running') {
        this.playIronmouseBeat(this.symphonicStep, stepMs / 1000);
      }
      this.symphonicStep = (this.symphonicStep + 1) % 64;
      this.symphonicTimer = window.setTimeout(this.scheduleNextSymphonicStep, stepMs);
      return;
    }

    if (this.musicTheme === 'south_park') {
      const stepMs = (60 / 130 / 4) * 1000;
      if (this.ctx && this.ctx.state === 'running') {
        this.playSouthParkBeat(this.symphonicStep, stepMs / 1000);
      }
      this.symphonicStep = (this.symphonicStep + 1) % 32;
      this.symphonicTimer = window.setTimeout(this.scheduleNextSymphonicStep, stepMs);
      return;
    }

    const floor = this.symphonicFloor;
    const bpm = floor >= 30 ? 144 : 76 + ((floor - 1) / 29) * 56;
    const stepMs = (60 / bpm / 2) * 1000;

    if (this.ctx && this.ctx.state === 'running') {
      this.playSymphonicBeat(this.symphonicStep, floor, stepMs / 1000);
    }
    this.symphonicStep = (this.symphonicStep + 1) % 32;
    this.symphonicTimer = window.setTimeout(this.scheduleNextSymphonicStep, stepMs);
  };

  private playIronmouseBeat(step: number, stepSec: number): void {
    const bus = this.ensureSymphonicBus();
    if (!this.ctx || !bus) return;
    const now = this.ctx.currentTime;

    // Gothic Opera / Idol-Synth Pop in D Harmonic Minor: Dm -> Bbmaj7 -> Gm7 -> A7
    const bar = Math.floor(step / 16) % 4;
    const stepInBar = step % 16;
    const roots = [73.42, 58.27, 49.0, 55.0];
    const chords: number[][] = [
      [293.66, 349.23, 440.0, 587.33], // Dm (D4, F4, A4, D5)
      [233.08, 293.66, 349.23, 440.0], // Bbmaj7
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [220.0, 277.18, 329.63, 440.0], // A7 (with C#4 harmonic minor pull)
    ];
    const root = roots[bar];
    const chord = chords[bar];

    // 1. Baroque Harpsichord / Music-Box 16th-note arpeggio
    const arpPattern = [0, 2, 1, 3, 2, 3, 1, 2, 0, 3, 2, 1, 3, 2, 1, 0];
    const arpFreq = chord[arpPattern[stepInBar]] * (bar >= 2 && stepInBar % 4 === 3 ? 2 : 1);
    const harp = this.ctx.createOscillator();
    harp.type = stepInBar % 2 === 0 ? 'sawtooth' : 'triangle';
    harp.frequency.setValueAtTime(arpFreq, now);
    const harpFilter = this.ctx.createBiquadFilter();
    harpFilter.type = 'bandpass';
    harpFilter.frequency.value = 1850;
    harpFilter.Q.value = 1.4;
    const hg = this.ctx.createGain();
    hg.gain.setValueAtTime(0.001, now);
    hg.gain.linearRampToValueAtTime(0.085, now + 0.005);
    hg.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 1.35);
    harp.connect(harpFilter);
    harpFilter.connect(hg);
    hg.connect(bus);
    harp.start(now);
    harp.stop(now + stepSec * 1.4);

    // 2. Driving Gothic-Pop Synth Bass on 8th notes
    if (stepInBar % 2 === 0) {
      const bassOct = stepInBar % 4 === 2 ? root * 2 : root;
      const bass = this.ctx.createOscillator();
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(bassOct, now);
      const bf = this.ctx.createBiquadFilter();
      bf.type = 'lowpass';
      bf.frequency.setValueAtTime(480, now);
      bf.frequency.exponentialRampToValueAtTime(160, now + stepSec * 1.8);
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.16, now);
      bg.gain.exponentialRampToValueAtTime(0.002, now + stepSec * 1.9);
      bass.connect(bf);
      bf.connect(bg);
      bg.connect(bus);
      bass.start(now);
      bass.stop(now + stepSec * 1.95);
    }

    // 3. Coloratura Soprano Opera-Synth Vocal Lead with Vibrato
    const sopranoPhrase: Record<number, number> = {
      0: chord[3] * 1.5, // A5 / G5 / F5 / A5
      2: chord[3] * 1.334,
      4: chord[3] * 1.5,
      6: chord[3] * 2, // High climax note
      8: chord[3] * 1.78,
      10: chord[3] * 1.5,
      12: chord[2] * 2,
      14: chord[3] * (bar === 3 ? 2.519 : 1.5), // C#6 leading tone before loop
    };
    const leadFreq = sopranoPhrase[stepInBar];
    if (leadFreq) {
      const dur = stepSec * (stepInBar === 6 || stepInBar === 14 ? 3.2 : 1.9);
      const vox = this.ctx.createOscillator();
      vox.type = 'triangle';
      vox.frequency.setValueAtTime(Math.min(1260, leadFreq), now);

      const voxHarm = this.ctx.createOscillator();
      voxHarm.type = 'sine';
      voxHarm.frequency.setValueAtTime(Math.min(2520, leadFreq * 2), now);

      const vib = this.ctx.createOscillator();
      vib.frequency.value = 6.2;
      const vibGain = this.ctx.createGain();
      vibGain.gain.value = 18;
      vib.connect(vibGain);
      vibGain.connect(vox.detune);
      vibGain.connect(voxHarm.detune);

      const formant = this.ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.value = 1380;
      formant.Q.value = 1.8;

      const vg = this.ctx.createGain();
      vg.gain.setValueAtTime(0.001, now);
      vg.gain.linearRampToValueAtTime(0.11, now + 0.035);
      vg.gain.exponentialRampToValueAtTime(0.002, now + dur);

      vox.connect(formant);
      voxHarm.connect(formant);
      formant.connect(vg);
      vg.connect(bus);
      vox.start(now);
      voxHarm.start(now);
      vib.start(now);
      vox.stop(now + dur + 0.04);
      voxHarm.stop(now + dur + 0.04);
      vib.stop(now + dur + 0.04);
    }

    // 4. Idol-Rock Beat (Kick, Snare, Crisp Hats)
    if (stepInBar === 0 || stepInBar === 6 || stepInBar === 8 || stepInBar === 10) {
      const kick = this.ctx.createOscillator();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(145, now);
      kick.frequency.exponentialRampToValueAtTime(42, now + 0.12);
      const kg = this.ctx.createGain();
      kg.gain.setValueAtTime(0.24, now);
      kg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      kick.connect(kg);
      kg.connect(bus);
      kick.start(now);
      kick.stop(now + 0.15);
      if (stepInBar === 0 || stepInBar === 8) {
        this.triggerVisualPulse(0.45);
      }
    }
    if ((stepInBar === 4 || stepInBar === 12) && this.noiseBuffer) {
      const sn = this.ctx.createBufferSource();
      sn.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2100;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.13, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      sn.connect(bp);
      bp.connect(sg);
      sg.connect(bus);
      sn.start(now);
      sn.stop(now + 0.12);
    }
    if (stepInBar % 2 === 1 && this.noiseBuffer) {
      const hat = this.ctx.createBufferSource();
      hat.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6500;
      const htg = this.ctx.createGain();
      htg.gain.setValueAtTime(0.045, now);
      htg.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      hat.connect(hp);
      hp.connect(htg);
      htg.connect(bus);
      hat.start(now);
      hat.stop(now + 0.04);
    }
  }

  private playSouthParkBeat(step: number, stepSec: number): void {
    const bus = this.ensureSymphonicBus();
    if (!this.ctx || !bus) return;
    const now = this.ctx.currentTime;

    // Bouncy Colorado Banjo & Folk-Rock Groove (G -> C -> D -> G)
    const bar = Math.floor(step / 8) % 4;
    const s = step % 8;
    const roots = [98.0, 130.81, 146.83, 98.0];
    const banjoRolls: number[][] = [
      [392.0, 493.88, 587.33, 493.88, 783.99, 587.33, 493.88, 392.0], // G
      [523.25, 659.25, 783.99, 659.25, 1046.5, 783.99, 659.25, 523.25], // C
      [587.33, 739.99, 880.0, 739.99, 1174.66, 880.0, 739.99, 587.33], // D
      [392.0, 587.33, 493.88, 783.99, 659.25, 587.33, 493.88, 392.0], // G turnaround
    ];
    const root = roots[bar];
    const roll = banjoRolls[bar];

    // 1. Twangy Banjo Pluck every step
    const banjo = this.ctx.createOscillator();
    banjo.type = 'sawtooth';
    const noteFreq = roll[s];
    banjo.frequency.setValueAtTime(noteFreq * 1.015, now);
    banjo.frequency.exponentialRampToValueAtTime(noteFreq, now + 0.025);

    const twang = this.ctx.createBiquadFilter();
    twang.type = 'bandpass';
    twang.frequency.value = 1450;
    twang.Q.value = 2.3;

    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.001, now);
    bg.gain.linearRampToValueAtTime(0.125, now + 0.004);
    bg.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 1.25);

    banjo.connect(twang);
    twang.connect(bg);
    bg.connect(bus);
    banjo.start(now);
    banjo.stop(now + stepSec * 1.3);

    // 2. Bouncy Country/Folk Slap-Bass on beats
    if (s === 0 || s === 3 || s === 4 || s === 6) {
      const bFreq = s === 4 ? root * 1.5 : s === 6 ? root * 1.25 : root;
      const bass = this.ctx.createOscillator();
      bass.type = 'triangle';
      bass.frequency.setValueAtTime(bFreq, now);
      const bGain = this.ctx.createGain();
      bGain.gain.setValueAtTime(0.2, now);
      bGain.gain.exponentialRampToValueAtTime(0.002, now + stepSec * 1.7);
      bass.connect(bGain);
      bGain.connect(bus);
      bass.start(now);
      bass.stop(now + stepSec * 1.75);
    }

    // 3. Boom-chick Brush Snare & Kick
    if (s === 0 || s === 4) {
      const kick = this.ctx.createOscillator();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(125, now);
      kick.frequency.exponentialRampToValueAtTime(48, now + 0.1);
      const kg = this.ctx.createGain();
      kg.gain.setValueAtTime(0.22, now);
      kg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      kick.connect(kg);
      kg.connect(bus);
      kick.start(now);
      kick.stop(now + 0.12);
      this.triggerVisualPulse(0.28);
    } else if ((s === 2 || s === 6) && this.noiseBuffer) {
      const brush = this.ctx.createBufferSource();
      brush.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 1850;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.1, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      brush.connect(hp);
      hp.connect(sg);
      sg.connect(bus);
      brush.start(now);
      brush.stop(now + 0.09);
    }
  }

  private playSymphonicBeat(step: number, floor: number, stepSec: number): void {
    const bus = this.ensureSymphonicBus();
    if (!this.ctx || !bus) return;
    const now = this.ctx.currentTime;

    const bar = Math.floor(step / 8) % 4;
    const stepInBar = step % 8;
    const chordRoots = [73.42, 58.27, 49.0, 55.0];
    const upperVoicings: number[][] = [
      [293.66, 349.23, 440.0, 587.33],
      [233.08, 293.66, 349.23, 466.16],
      [196.0, 233.08, 293.66, 392.0],
      [220.0, 277.18, 329.63, 440.0],
    ];
    const root = chordRoots[bar];
    const chord = upperVoicings[bar];

    if (stepInBar === 0) {
      const dur = stepSec * 7.6;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(root, now);
      osc2.frequency.setValueAtTime(root * 2, now);
      osc1.detune.value = -5;

      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(340 + floor * 12, now);
      f.frequency.exponentialRampToValueAtTime(220, now + dur);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.002, now + dur);

      osc1.connect(f);
      osc2.connect(f);
      f.connect(g);
      g.connect(bus);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur + 0.05);
      osc2.stop(now + dur + 0.05);

      if (floor >= 4) {
        chord.slice(0, floor >= 20 ? 4 : 3).forEach((freq, idx) => {
          if (!this.ctx) return;
          const v1 = this.ctx.createOscillator();
          v1.type = idx % 2 === 0 ? 'triangle' : 'sine';
          v1.frequency.setValueAtTime(freq, now);
          v1.detune.value = idx === 0 ? -7 : 7;

          const formant = this.ctx.createBiquadFilter();
          formant.type = 'bandpass';
          formant.frequency.value = 620 + idx * 140;
          formant.Q.value = 1.6;

          const vg = this.ctx.createGain();
          const choirVol = floor >= 25 ? 0.055 : 0.036;
          vg.gain.setValueAtTime(0.001, now);
          vg.gain.linearRampToValueAtTime(choirVol, now + 0.35);
          vg.gain.exponentialRampToValueAtTime(0.001, now + dur);

          v1.connect(formant);
          formant.connect(vg);
          vg.connect(bus);
          v1.start(now);
          v1.stop(now + dur + 0.05);
        });
      }
    }

    const playOstinato =
      floor >= 18 || (floor >= 8 && stepInBar % 2 === 0) || stepInBar === 0 || stepInBar === 4;
    if (playOstinato) {
      const noteIdx = (stepInBar + bar) % chord.length;
      const freq = chord[noteIdx] * (floor >= 26 && stepInBar % 2 === 1 ? 1.5 : 1);
      const st = this.ctx.createOscillator();
      st.type = 'sawtooth';
      st.frequency.setValueAtTime(freq, now);

      const sf = this.ctx.createBiquadFilter();
      sf.type = 'lowpass';
      sf.frequency.value = 1150 + floor * 45;

      const sg = this.ctx.createGain();
      const sVol = floor >= 20 ? 0.068 : 0.045;
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(sVol, now + 0.03);
      sg.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 1.45);

      st.connect(sf);
      sf.connect(sg);
      sg.connect(bus);
      st.start(now);
      st.stop(now + stepSec * 1.5);
    }

    const drumHit =
      floor >= 30
        ? stepInBar === 0 || stepInBar === 2 || stepInBar === 3 || stepInBar === 4 || stepInBar === 6
        : floor >= 15
          ? stepInBar === 0 || stepInBar === 3 || stepInBar === 4 || stepInBar === 6
          : floor >= 8
            ? stepInBar === 0 || stepInBar === 4
            : stepInBar === 0;
    if (drumHit) {
      const isAccent = stepInBar === 0 || stepInBar === 4;
      const timp = this.ctx.createOscillator();
      timp.type = 'sine';
      timp.frequency.setValueAtTime(isAccent ? root * 1.9 : root * 2.2, now);
      timp.frequency.exponentialRampToValueAtTime(root * 0.92, now + 0.24);

      const tg = this.ctx.createGain();
      tg.gain.setValueAtTime(isAccent ? 0.22 : 0.12, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      timp.connect(tg);
      tg.connect(bus);
      timp.start(now);
      timp.stop(now + 0.3);
      if (isAccent) {
        this.triggerVisualPulse(floor >= 30 ? 0.52 : 0.3);
      }
    }

    if (floor >= 12 && (stepInBar === 0 || stepInBar === 3 || stepInBar === 6)) {
      const melodyPattern = [2, 3, 1, 2, 0, 3, 2, 1];
      const mNote = chord[melodyPattern[(bar * 3 + stepInBar) % melodyPattern.length]] * (floor >= 25 ? 1 : 0.5);
      const horn = this.ctx.createOscillator();
      horn.type = floor >= 20 ? 'sawtooth' : 'triangle';
      horn.frequency.setValueAtTime(mNote, now);

      const hf = this.ctx.createBiquadFilter();
      hf.type = 'lowpass';
      hf.frequency.setValueAtTime(820, now);
      hf.frequency.linearRampToValueAtTime(2200, now + 0.14);
      hf.frequency.exponentialRampToValueAtTime(900, now + stepSec * 2.6);

      const hg = this.ctx.createGain();
      hg.gain.setValueAtTime(0.001, now);
      hg.gain.linearRampToValueAtTime(floor >= 30 ? 0.12 : 0.08, now + 0.07);
      hg.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 2.8);

      horn.connect(hf);
      hf.connect(hg);
      hg.connect(bus);
      horn.start(now);
      horn.stop(now + stepSec * 2.9);
    }
  }

  public playWhoosh(pitch = 1, intensity = 0.25): void {
    this.triggerVisualPulse(0.28);
    if (this.muted || !this.ctx || !this.master || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.2;
    filter.frequency.setValueAtTime(520 * pitch, now);
    filter.frequency.exponentialRampToValueAtTime(160 * pitch, now + 0.14);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(intensity, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.16);
  }

  public playImpact(heavy = false, crit = false): void {
    this.triggerVisualPulse(heavy ? 0.92 : crit ? 0.8 : 0.56);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;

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
    gain.connect(this.master);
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
      ng.connect(this.master);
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
      rg.connect(this.master);
      ring.start(now);
      ring.stop(now + 0.15);
    }
  }

  public playParry(): void {
    this.triggerVisualPulse(0.85);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const freqs = [980, 1470, 2210];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.06, now + 0.24);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.24 / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  public playBlock(): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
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
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playJump(isDouble = false): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isDouble ? 290 : 190, now);
    osc.frequency.exponentialRampToValueAtTime(isDouble ? 540 : 370, now + 0.09);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playDash(): void {
    this.playWhoosh(1.45, 0.32);
  }

  public playLand(): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.065);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playSpecial(): void {
    this.triggerVisualPulse(1.25);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const notes = [220, 330, 440, 660];
    notes.forEach((n, i) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(n, now + i * 0.03);
      osc.frequency.exponentialRampToValueAtTime(n * 1.5, now + 0.35);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.4);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.13, now + i * 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      osc.start(now + i * 0.03);
      osc.stop(now + 0.44);
    });
    this.playImpact(true, true);
  }

  public playGunshot(kind: 'dual_handguns' | 'machine_gun' | 'fast_shotgun'): void {
    this.triggerVisualPulse(kind === 'fast_shotgun' ? 0.78 : kind === 'dual_handguns' ? 0.46 : 0.34);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = kind === 'fast_shotgun' ? 'sawtooth' : kind === 'machine_gun' ? 'square' : 'triangle';
    const startF = kind === 'fast_shotgun' ? 280 : kind === 'machine_gun' ? 420 : 540;
    const dur = kind === 'fast_shotgun' ? 0.14 : kind === 'machine_gun' ? 0.06 : 0.085;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(kind === 'fast_shotgun' ? 0.42 : kind === 'machine_gun' ? 0.2 : 0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.01);

    if (this.noiseBuffer) {
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = kind === 'fast_shotgun' ? 1100 : kind === 'machine_gun' ? 2100 : 1750;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(kind === 'fast_shotgun' ? 0.38 : 0.2, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.9);
      nSrc.connect(bp);
      bp.connect(ng);
      ng.connect(this.master);
      nSrc.start(now);
      nSrc.stop(now + dur);
    }
  }

  public playPickup(type: PickupType): void {
    this.triggerVisualPulse(0.45);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const seqMap: Record<PickupType, number[]> = {
      heal: [523.25, 659.25, 783.99],
      maxhp: [440, 554.37, 659.25, 880],
      dmg: [587.33, 739.99, 987.77],
      armor: [392, 523.25, 659.25],
      xp: [783.99, 987.77],
    };
    const notes = seqMap[type];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playStageClear(): void {
    this.triggerVisualPulse(1.1);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const chord = [440, 554.37, 659.25, 880, 1108.73];
    chord.forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.19, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  public playLevelUp(): void {
    this.triggerVisualPulse(1.0);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);

      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playWaveTransition(isBossOrStage: boolean): void {
    this.triggerVisualPulse(isBossOrStage ? 1.25 : 0.95);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const arp = isBossOrStage
      ? [293.66, 369.99, 440, 587.33, 880]
      : [392, 493.88, 587.33, 783.99];
    arp.forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = i === arp.length - 1 ? 'sawtooth' : 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t + 0.28);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2600;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  public playSlotTick(): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(760 + Math.random() * 140, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.035);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playJackpotFanfare(tier: 'bonus' | 'mega' | 'jackpot'): void {
    this.triggerVisualPulse(tier === 'jackpot' ? 1.4 : 1.1);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const notes =
      tier === 'jackpot'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0]
        : tier === 'mega'
          ? [440, 554.37, 659.25, 880, 1108.73, 1318.5]
          : [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      const bell = this.ctx.createOscillator();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(freq * 2, t);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.11, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc.connect(g);
      bell.connect(bg);
      g.connect(this.master);
      bg.connect(this.master);
      osc.start(t);
      bell.start(t);
      osc.stop(t + 0.47);
      bell.stop(t + 0.37);
    });
  }

  public playZap(): void {
    this.triggerVisualPulse(0.45);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.11);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playSoulsParry(): void {
    this.triggerVisualPulse(1.1);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    [320, 480, 960, 1440].forEach((freq, idx) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 0.55);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(idx === 0 ? 0.28 : 0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.6);
    });
  }

  public playSoulsRiposte(): void {
    this.triggerVisualPulse(1.35);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.42, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    sub.connect(sg);
    sg.connect(this.master);
    sub.start(now);
    sub.stop(now + 0.46);

    const ring = this.ctx.createOscillator();
    ring.type = 'sawtooth';
    ring.frequency.setValueAtTime(740, now);
    ring.frequency.exponentialRampToValueAtTime(190, now + 0.25);
    const rg = this.ctx.createGain();
    rg.gain.setValueAtTime(0.22, now);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    ring.connect(rg);
    rg.connect(this.master);
    ring.start(now);
    ring.stop(now + 0.3);
  }

  public playFlaskDrink(): void {
    this.triggerVisualPulse(0.65);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    [392, 523.25, 659.25, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const t = now + i * 0.07;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.37);
    });
  }

  public playTransformationAwaken(tier: number): void {
    this.triggerVisualPulse(1.4);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;

    // Dramatic sub-bass sky-beam rumble
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 1.45);
    const subG = this.ctx.createGain();
    subG.gain.setValueAtTime(0.001, now);
    subG.gain.linearRampToValueAtTime(0.36, now + 0.12);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
    sub.connect(subG);
    subG.connect(this.master);
    sub.start(now);
    sub.stop(now + 1.6);

    // Rising power-up aura sweep
    const sweep = this.ctx.createOscillator();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(140, now);
    sweep.frequency.exponentialRampToValueAtTime(580 + tier * 65, now + 1.15);

    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(550, now);
    f.frequency.exponentialRampToValueAtTime(4800, now + 1.05);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

    sweep.connect(f);
    f.connect(g);
    g.connect(this.master);
    sweep.start(now);
    sweep.stop(now + 1.45);

    const chord = [440, 659.25, 880, 1108.73, 1318.5];
    chord.forEach((freq, idx) => {
      if (!this.ctx || !this.master) return;
      const t = now + 0.25 + idx * 0.08;
      const o = this.ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, t);
      const og = this.ctx.createGain();
      og.gain.setValueAtTime(0.15, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 1.05);
      o.connect(og);
      og.connect(this.master);
      o.start(t);
      o.stop(t + 1.1);
    });
  }

  public playBossEntrance(): void {
    this.triggerVisualPulse(1.4);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;

    const drop = this.ctx.createOscillator();
    drop.type = 'sawtooth';
    drop.frequency.setValueAtTime(195, now);
    drop.frequency.exponentialRampToValueAtTime(48, now + 1.1);
    const df = this.ctx.createBiquadFilter();
    df.type = 'lowpass';
    df.frequency.setValueAtTime(980, now);
    df.frequency.exponentialRampToValueAtTime(190, now + 1.1);
    const dg = this.ctx.createGain();
    dg.gain.setValueAtTime(0.32, now);
    dg.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    drop.connect(df);
    df.connect(dg);
    dg.connect(this.master);
    drop.start(now);
    drop.stop(now + 1.3);

    const brass = [220, 277.18, 329.63, 440, 659.25];
    brass.forEach((freq, idx) => {
      if (!this.ctx || !this.master) return;
      const t = now + 0.18 + idx * 0.09;
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 1800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  public playShieldDeflect(): void {
    this.triggerVisualPulse(0.35);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    [1320, 1980].forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + 0.09);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.12);
    });
  }

  public playSouthParkHit(heavy = false, crit = false): void {
    this.triggerVisualPulse(heavy ? 0.78 : 0.45);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;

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
    g.connect(this.master);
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
      sg.connect(this.master);
      slap.start(now);
      slap.stop(now + 0.07);
    }
  }

  public playKennyMuffle(): void {
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    [220, 265, 210].forEach((freq, idx) => {
      if (!this.ctx || !this.master) return;
      const t = now + idx * 0.075;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.07);
    });
  }

  public playSymphonicVictory(): void {
    this.triggerVisualPulse(1.4);
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const fanfare = [293.66, 369.99, 440, 587.33, 739.99, 880];
    fanfare.forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const t = now + i * 0.11;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 1.15);
    });
  }
}
