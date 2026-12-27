import type { RealmId, SoundHooks } from '../scenes/types';

// Pentatonic D-major scale reminiscent of guzheng / guqin harmonics.
const PENTATONIC_HZ = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99];

export class ShuimoSoundscape implements SoundHooks {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = false;
  private lastDropAt = 0;
  private lastSweepAt = 0;

  isAudioEnabled(): boolean {
    return this.enabled;
  }

  needsGestureUnlock(): boolean {
    return this.enabled && this.ctx !== null && this.ctx.state === 'suspended';
  }

  start(realm: RealmId = 'study', existingCtx?: AudioContext): boolean {
    const ctx = this.ensureContext(existingCtx);
    if (!ctx || !this.masterGain) return false;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.18, now, 0.35);
    this.enabled = true;
    this.setRealmMood(realm);
    return true;
  }

  toggleAudio(): boolean {
    if (!this.enabled) {
      this.enable();
    } else {
      this.disable();
    }
    return this.enabled;
  }

  private ensureContext(existingCtx?: AudioContext): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!existingCtx && !AudioCtx) return null;

    const ctx = existingCtx ?? new AudioCtx!();
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    // Create a reusable 3-second soft pink-tinted noise buffer for wind, water, and brush sweeps.
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.018) * 0.55;
    }

    // Continuous subtle mountain breeze / water bed.
    const windSource = ctx.createBufferSource();
    windSource.buffer = buffer;
    windSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 0.85;

    const windGain = ctx.createGain();
    windGain.gain.value = 0.14;

    // Gentle LFO to breathe the breeze in and out.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 95;
    lfo.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);
    lfo.start();

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSource.start();

    this.ctx = ctx;
    this.masterGain = master;
    this.windFilter = windFilter;
    this.windGain = windGain;
    this.noiseBuffer = buffer;
    return ctx;
  }

  private enable() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.18, now, 0.25);
    this.enabled = true;
    this.playPluck(0);
  }

  private disable() {
    if (!this.ctx || !this.masterGain) {
      this.enabled = false;
      return;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.12);
    this.enabled = false;
  }

  setRealmMood(realm: RealmId) {
    if (!this.ctx || !this.windFilter || !this.windGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const freqMap: Record<RealmId, [freq: number, gain: number]> = {
      study: [260, 0.09],
      peaks: [430, 0.18],
      work: [320, 0.12],
      systems: [240, 0.08],
      skills: [390, 0.15],
      archive: [210, 0.11],
      lake: [520, 0.16],
    };
    const [freq, gain] = freqMap[realm];
    this.windFilter.frequency.setTargetAtTime(freq, now, 0.5);
    this.windGain.gain.setTargetAtTime(gain, now, 0.5);
  }

  playPluck(pitchIndex = 2) {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const freq = PENTATONIC_HZ[((pitchIndex % PENTATONIC_HZ.length) + PENTATONIC_HZ.length) % PENTATONIC_HZ.length];

    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.5, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.1, now + 1.15);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.24, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 1.4);

    osc.connect(filter);
    harmonic.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 1.45);
    harmonic.stop(now + 1.45);
  }

  playBrushSweep() {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const nowMs = performance.now();
    if (nowMs - this.lastSweepAt < 350) return;
    this.lastSweepAt = nowMs;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.18);
    filter.Q.value = 1.4;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.16, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(now, Math.random() * 1.5, 0.28);
  }

  playSealStamp() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.08);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.32, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playWaterDrop() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const nowMs = performance.now();
    if (nowMs - this.lastDropAt < 420) return;
    this.lastDropAt = nowMs;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    const base = 520 + Math.random() * 260;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.42, now + 0.09);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.11, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  resumeIfEnabled() {
    if (this.enabled && this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  dispose() {
    this.enabled = false;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.windFilter = null;
      this.windGain = null;
      this.noiseBuffer = null;
    }
  }
}
