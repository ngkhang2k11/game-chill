import { AtmosphereVisuals, Season } from '../types/game';

export class NatureAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private enabled = true;
  private volume = 0.55;
  private cricketCooldown = 1.2;
  private wonderCooldown = 0;

  public initAndResume(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.enabled ? this.volume : 0;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Create 3-second pink-filtered noise buffer
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
      }
      this.noiseBuffer = buffer;

      // Continuous Wind Bed
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = buffer;
      windSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 1.6;

      const windGain = ctx.createGain();
      windGain.gain.value = 0.06;

      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      windSrc.start();

      this.windFilter = windFilter;
      this.windGain = windGain;

      // Continuous Rain Bed
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = buffer;
      rainSrc.loop = true;

      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'highpass';
      rainFilter.frequency.value = 1100;

      const rainLow = ctx.createBiquadFilter();
      rainLow.type = 'lowpass';
      rainLow.frequency.value = 4200;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;

      rainSrc.connect(rainFilter);
      rainFilter.connect(rainLow);
      rainLow.connect(rainGain);
      rainGain.connect(master);
      rainSrc.start();

      this.rainGain = rainGain;
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(enabled ? this.volume : 0, this.ctx.currentTime, 0.15);
    }
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx && this.enabled) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.1);
    }
  }

  public update(dt: number, elapsed: number, visuals: AtmosphereVisuals, season: Season): void {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Modulate wind gently
    if (this.windGain && this.windFilter) {
      const gust = 0.5 + 0.5 * Math.sin(elapsed * 0.45);
      const targetWind = 0.04 + visuals.windStrength * 0.14 + gust * visuals.windStrength * 0.08;
      const targetFreq = 260 + visuals.windStrength * 280 + gust * 140;
      this.windGain.gain.setTargetAtTime(targetWind, now, 0.25);
      this.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.35);
    }

    // Modulate rain bed
    if (this.rainGain) {
      const targetRain = visuals.rainIntensity * 0.28;
      this.rainGain.gain.setTargetAtTime(targetRain, now, 0.3);
    }

    // Gentle night crickets (not in winter or heavy rain)
    this.cricketCooldown -= dt;
    if (
      this.cricketCooldown <= 0 &&
      visuals.nightFactor > 0.45 &&
      visuals.rainIntensity < 0.45 &&
      season !== 'winter'
    ) {
      this.playCricketChirp();
      this.cricketCooldown = 1.6 + Math.random() * 2.8;
    }

    if (this.wonderCooldown > 0) {
      this.wonderCooldown -= dt;
    }
  }

  public playFootstep(inWater: boolean): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || !this.enabled) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = inWater ? 880 + Math.random() * 220 : 420 + Math.random() * 140;
    filter.Q.value = inWater ? 2.2 : 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(inWater ? 0.055 : 0.04, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (inWater ? 0.09 : 0.065));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    const offset = Math.random() * 2.2;
    src.start(now, offset, 0.12);
  }

  public playWonderChime(): void {
    if (!this.ctx || !this.masterGain || !this.enabled || this.wonderCooldown > 0) return;
    if (this.ctx.state !== 'running') return;

    this.wonderCooldown = 7.5;
    const now = this.ctx.currentTime;
    // Soft pentatonic pitches (C5, D5, E5, G5, A5)
    const freqs = [523.25, 587.33, 659.25, 783.99, 880.0];
    const base = freqs[Math.floor(Math.random() * freqs.length)];

    [base, base * 1.5].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;

      const gain = this.ctx.createGain();
      const start = now + idx * 0.14;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.032 / (idx + 1), start + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.6);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 1.65);
    });
  }

  private playCricketChirp(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const baseFreq = 3900 + Math.random() * 350;

    // 3 tiny soft pulses
    for (let p = 0; p < 3; p++) {
      const t = now + p * 0.055;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = baseFreq;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.012, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.038);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.042);
    }
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
