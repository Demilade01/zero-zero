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
}

export const chronometerAudio = new ChronometerAudio();
