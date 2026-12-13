import type { PickupType } from './types';

const BGM_TRACKS = [
  '/assets/aistudio/Game-Music-001_1ba3bbc7.mp3',
  '/assets/aistudio/Game-Music-002_d50a59c2.mp3',
] as const;

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private destroyed = false;

  private bgm: HTMLAudioElement | null = null;
  private bgmQueue: number[] = [];
  private readonly bgmVolume = 0.28;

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
      audio.volume = this.bgmVolume;
      audio.muted = this.muted;
      audio.src = BGM_TRACKS[this.pickNextTrackIndex()];
      audio.addEventListener('ended', this.handleBgmEnded);
      audio.addEventListener('error', this.handleBgmError);
      this.bgm = audio;
    }
    return this.bgm;
  }

  private startOrResumeBgm(): void {
    if (this.destroyed || this.muted) return;
    const bgm = this.ensureBgm();
    if (!bgm) return;
    bgm.muted = false;
    bgm.volume = this.bgmVolume;
    if (bgm.paused) {
      const playPromise = bgm.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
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
    if (!muted) {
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

        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.42;
        this.master.connect(comp);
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

  public destroy(): void {
    this.destroyed = true;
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
    }
  }

  public playWhoosh(pitch = 1, intensity = 0.25): void {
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

  public playPickup(type: PickupType): void {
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
    if (this.muted || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const chord = [440, 554.37, 659.25, 880];
    chord.forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);

      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  public playLevelUp(): void {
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

  public playZap(): void {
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
}
