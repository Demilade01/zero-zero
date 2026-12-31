/**
 * Zero-dependency Web Audio mechanical chronometer cues + generative ambient orbital pad.
 * Lazily creates/resumes AudioContext only after explicit user opt-in.
 */
interface AmbientNodes {
  masterGain: GainNode;
  filter: BiquadFilterNode;
  oscillators: OscillatorNode[];
  lfo: OscillatorNode;
}

class ChronometerAudio {
  private ctx: AudioContext | null = null;
  private ambient: AmbientNodes | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  /** Start a quiet, evolving fifth-interval orbital ambient drone with smooth 1.2s fade-in. */
  public startAmbient(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.ambient) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.032, now + 1.2);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.Q.setValueAtTime(0.7, now);

    // Subtle slow breathing LFO on filter cutoff (~12.5s cycle)
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.08, now);
    lfoGain.gain.setValueAtTime(75, now);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    // Austere open-fifth orbital chord: C3, G3, subtle D4
    const voices: Array<{ freq: number; type: OscillatorType; detune: number; level: number }> = [
      { freq: 130.81, type: 'sine', detune: -3, level: 0.5 },
      { freq: 196.0, type: 'triangle', detune: 2, level: 0.25 },
      { freq: 293.66, type: 'sine', detune: 4, level: 0.14 },
    ];

    const oscillators = voices.map((v) => {
      const osc = ctx.createOscillator();
      const voiceGain = ctx.createGain();
      osc.type = v.type;
      osc.frequency.setValueAtTime(v.freq, now);
      osc.detune.setValueAtTime(v.detune, now);
      voiceGain.gain.setValueAtTime(v.level, now);
      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start(now);
      return osc;
    });

    lfo.start(now);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    this.ambient = { masterGain, filter, oscillators, lfo };
  }

  /** Smoothly swell filter brightness during the final 10 seconds before a zone crosses 00:00:00. */
  public setCountdownTension(active: boolean): void {
    if (!this.ctx || !this.ambient) return;
    const now = this.ctx.currentTime;
    this.ambient.filter.frequency.cancelScheduledValues(now);
    this.ambient.filter.frequency.setTargetAtTime(active ? 640 : 420, now, 0.35);
  }

  /** Smoothly fade out and tear down the ambient pad with zero clicks. */
  public stopAmbient(): void {
    if (!this.ctx || !this.ambient) return;
    const ctx = this.ctx;
    const nodes = this.ambient;
    this.ambient = null;

    const now = ctx.currentTime;
    nodes.masterGain.gain.cancelScheduledValues(now);
    nodes.masterGain.gain.setValueAtTime(Math.max(0.0001, nodes.masterGain.gain.value), now);
    nodes.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    const stopAt = now + 0.6;
    for (const osc of nodes.oscillators) {
      try {
        osc.stop(stopAt);
      } catch {
        // already stopped
      }
    }
    try {
      nodes.lfo.stop(stopAt);
    } catch {
      // already stopped
    }
  }

  /** Crisp 16ms escapement tick for final 10-second countdown. */
  public playTick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1950, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.016);

    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.02);
  }

  /** Austere dual-harmonic chime when a timezone crosses 00:00:00. */
  public playMidnightChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freqs = [880, 1318.5];

    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const peak = i === 0 ? 0.065 : 0.03;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.65);
    });
  }

  /** Soft ascending whoosh when a 3D firework rocket lifts off the globe. */
  public playFireworkLaunch(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = 0.28;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(3.2, now);
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  /** Synchronized distant firework thump + sparkling crackle pops on detonation. */
  public playFireworkBurst(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Warm sub-bass detonation thump
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(115 + Math.random() * 25, now);
    thump.frequency.exponentialRampToValueAtTime(36, now + 0.17);
    thumpGain.gain.setValueAtTime(0.095, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.21);

    // 2. Soft air-bloom noise burst
    const bloomDur = 0.26;
    const bloomLen = Math.floor(ctx.sampleRate * bloomDur);
    const bloomBuf = ctx.createBuffer(1, bloomLen, ctx.sampleRate);
    const bloomData = bloomBuf.getChannelData(0);
    for (let i = 0; i < bloomLen; i += 1) {
      bloomData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bloomLen, 1.8);
    }
    const bloom = ctx.createBufferSource();
    bloom.buffer = bloomBuf;

    const bloomFilter = ctx.createBiquadFilter();
    bloomFilter.type = 'lowpass';
    bloomFilter.frequency.setValueAtTime(1600, now);
    bloomFilter.frequency.exponentialRampToValueAtTime(340, now + bloomDur);

    const bloomGain = ctx.createGain();
    bloomGain.gain.setValueAtTime(0.055, now);
    bloomGain.gain.exponentialRampToValueAtTime(0.0001, now + bloomDur);

    bloom.connect(bloomFilter);
    bloomFilter.connect(bloomGain);
    bloomGain.connect(ctx.destination);
    bloom.start(now);
    bloom.stop(now + bloomDur + 0.02);

    // 3. Staggered delicate high-sparkle crackle pops
    const popCount = 4;
    for (let p = 0; p < popCount; p += 1) {
      const offset = 0.05 + p * 0.075 + Math.random() * 0.05;
      const popDur = 0.028;
      const popLen = Math.floor(ctx.sampleRate * popDur);
      const popBuf = ctx.createBuffer(1, popLen, ctx.sampleRate);
      const popData = popBuf.getChannelData(0);
      for (let i = 0; i < popLen; i += 1) {
        popData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / popLen, 2.5);
      }

      const pop = ctx.createBufferSource();
      pop.buffer = popBuf;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2800 + Math.random() * 1400, now + offset);

      const popGain = ctx.createGain();
      popGain.gain.setValueAtTime(0.026, now + offset);
      popGain.gain.exponentialRampToValueAtTime(0.0001, now + offset + popDur);

      pop.connect(hp);
      hp.connect(popGain);
      popGain.connect(ctx.destination);
      pop.start(now + offset);
      pop.stop(now + offset + popDur + 0.01);
    }
  }
}

export const chronometerAudio = new ChronometerAudio();
