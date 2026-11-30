// Soft Lo-Fi Web Audio Engine: generative warm electric-piano chord loop + gentle UI micro-SFX

const LOFI_PENTATONIC = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.00, // G4
  440.00, // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.00, // A5
];

// Cozy late-night lo-fi progression: Fmaj7 -> Em7 -> Dm9 -> Cmaj7
const AMBIENT_PROGRESSION: { chord: number[]; melody: { freq: number; delay: number }[] }[] = [
  {
    chord: [174.61, 220.0, 261.63, 329.63], // F3 A3 C4 E4
    melody: [
      { freq: 440.0, delay: 0.75 }, // A4
      { freq: 392.0, delay: 1.9 },  // G4
    ],
  },
  {
    chord: [164.81, 196.0, 246.94, 293.66], // E3 G3 B3 D4
    melody: [
      { freq: 329.63, delay: 0.9 }, // E4
      { freq: 392.0, delay: 2.1 },  // G4
    ],
  },
  {
    chord: [146.83, 174.61, 220.0, 329.63], // D3 F3 A3 E4
    melody: [
      { freq: 349.23, delay: 0.8 }, // F4
      { freq: 329.63, delay: 1.85 }, // E4
      { freq: 293.66, delay: 2.55 }, // D4
    ],
  },
  {
    chord: [130.81, 196.0, 246.94, 329.63], // C3 G3 B3 E4
    melody: [
      { freq: 293.66, delay: 0.85 }, // D4
      { freq: 261.63, delay: 2.0 },  // C4
    ],
  },
];

class PixelAudioEngine {
  private ctx: AudioContext | null = null;
  private filter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientGain: GainNode | null = null;

  public enabled = true;
  private ambientRunning = false;
  private barIndex = 0;
  private loopTimer: number | null = null;
  private listeners: Set<() => void> = new Set();

  constructor() {
    if (typeof window !== "undefined") {
      const unlockAndPlay = () => {
        if (!this.enabled) return;
        const ctx = this.getOrCreateContext();
        if (!ctx) return;

        if (ctx.state === "suspended") {
          ctx
            .resume()
            .then(() => {
              if (this.enabled && !this.ambientRunning) {
                this.startAmbientLoop();
              }
            })
            .catch(() => {});
        } else if (!this.ambientRunning) {
          this.startAmbientLoop();
        }
      };

      window.addEventListener("pointerdown", unlockAndPlay, { capture: true, passive: true });
      window.addEventListener("keydown", unlockAndPlay, { capture: true, passive: true });
    }
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private notify() {
    this.listeners.forEach((cb) => cb());
  }

  public isAmbientPlaying(): boolean {
    return this.enabled && this.ambientRunning;
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // SFX warm lowpass bus
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = "lowpass";
      this.filter.frequency.value = 2100;
      this.filter.Q.value = 0.65;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;

      this.filter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Dedicated softer & warmer ambient pad bus (~1.05kHz cutoff for dreamy Rhodes warmth)
      this.ambientFilter = this.ctx.createBiquadFilter();
      this.ambientFilter.type = "lowpass";
      this.ambientFilter.frequency.value = 1050;
      this.ambientFilter.Q.value = 0.5;

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.0001;

      this.ambientFilter.connect(this.ambientGain);
      this.ambientGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private withReadyContext(fn: (ctx: AudioContext, dest: AudioNode) => void) {
    if (!this.enabled) return;
    const ctx = this.getOrCreateContext();
    if (!ctx || !this.filter) return;
    const dest = this.filter;

    if (ctx.state === "suspended") {
      ctx
        .resume()
        .then(() => {
          if (this.enabled && !this.ambientRunning) {
            this.startAmbientLoop();
          }
          fn(ctx, dest);
        })
        .catch(() => {});
      return;
    }

    if (!this.ambientRunning) {
      this.startAmbientLoop();
    }
    fn(ctx, dest);
  }

  public setEnabled(next: boolean, playFeedback = true) {
    this.enabled = next;
    if (next) {
      const ctx = this.getOrCreateContext();
      if (ctx) {
        if (ctx.state === "suspended") {
          ctx
            .resume()
            .then(() => {
              this.startAmbientLoop();
              if (playFeedback) this.chime();
            })
            .catch(() => {});
        } else {
          this.startAmbientLoop();
          if (playFeedback) this.chime();
        }
      }
    } else {
      this.stopAmbientLoop();
    }
    this.notify();
  }

  private playWarmPadNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    delay: number,
    duration: number,
    peakGain: number
  ) {
    const start = ctx.currentTime + delay;

    // Warm Rhodes fundamental (sine) + gentle chorus detuned triangle overtone
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const noteGain = ctx.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, start);

    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 1.0025, start);

    const osc2Mix = ctx.createGain();
    osc2Mix.gain.value = 0.18;

    noteGain.gain.setValueAtTime(0.0001, start);
    noteGain.gain.linearRampToValueAtTime(peakGain, start + 0.14);
    noteGain.gain.exponentialRampToValueAtTime(peakGain * 0.45, start + duration * 0.55);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc1.connect(noteGain);
    osc2.connect(osc2Mix);
    osc2Mix.connect(noteGain);
    noteGain.connect(dest);

    osc1.start(start);
    osc2.start(start);
    osc1.stop(start + duration + 0.05);
    osc2.stop(start + duration + 0.05);
  }

  private scheduleAmbientBar = () => {
    if (!this.enabled || !this.ambientRunning) return;
    const ctx = this.ctx;
    const dest = this.ambientFilter;
    if (!ctx || !dest || ctx.state !== "running") return;

    const bar = AMBIENT_PROGRESSION[this.barIndex % AMBIENT_PROGRESSION.length];
    this.barIndex = (this.barIndex + 1) % AMBIENT_PROGRESSION.length;

    // Gently strummed chord tones (soft staggered attack)
    bar.chord.forEach((freq, idx) => {
      this.playWarmPadNote(ctx, dest, freq, idx * 0.055, 3.1, 0.065);
    });

    // Sparse delicate bell/rhodes melody notes floating on top
    bar.melody.forEach((m) => {
      this.playWarmPadNote(ctx, dest, m.freq, m.delay, 1.4, 0.042);
    });
  };

  public startAmbientLoop() {
    if (!this.enabled || this.ambientRunning) return;
    const ctx = this.getOrCreateContext();
    if (!ctx || !this.ambientGain || !this.ambientFilter) return;

    this.ambientRunning = true;
    const now = ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setValueAtTime(Math.max(0.0001, this.ambientGain.gain.value), now);
    this.ambientGain.gain.linearRampToValueAtTime(0.55, now + 1.0);

    this.scheduleAmbientBar();
    this.loopTimer = window.setInterval(this.scheduleAmbientBar, 3200);
    this.notify();
  }

  public stopAmbientLoop() {
    this.ambientRunning = false;
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.ctx && this.ambientGain) {
      const now = this.ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, now);
      this.ambientGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    }
    this.notify();
  }

  private playTone(
    ctx: AudioContext,
    dest: AudioNode,
    opts: {
      type?: OscillatorType;
      freqStart: number;
      freqEnd?: number;
      delay?: number;
      duration: number;
      volume: number;
    }
  ) {
    const start = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = opts.type ?? "triangle";
    osc.frequency.setValueAtTime(opts.freqStart, start);
    if (opts.freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, opts.freqEnd),
        start + opts.duration
      );
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(opts.volume, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + opts.duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(start);
    osc.stop(start + opts.duration + 0.015);
  }

  /** Soft wooden kalimba key tap for tabs, nav, painting, and typing */
  public tick() {
    this.withReadyContext((ctx, dest) => {
      this.playTone(ctx, dest, {
        type: "triangle",
        freqStart: 520,
        freqEnd: 340,
        duration: 0.055,
        volume: 0.13,
      });
    });
  }

  /** Pentatonic note scaled to index (e.g. pixel canvas row 0..15) */
  public note(index: number) {
    const clamped = Math.max(0, Math.min(LOFI_PENTATONIC.length - 1, index));
    const freq = LOFI_PENTATONIC[clamped];
    this.withReadyContext((ctx, dest) => {
      this.playTone(ctx, dest, {
        type: "triangle",
        freqStart: freq,
        duration: 0.14,
        volume: 0.13,
      });
      this.playTone(ctx, dest, {
        type: "sine",
        freqStart: freq * 0.5,
        duration: 0.15,
        volume: 0.07,
      });
    });
  }

  /** Warm two-tone gentle UI confirm / modal open */
  public blip(freq = 440) {
    this.withReadyContext((ctx, dest) => {
      this.playTone(ctx, dest, {
        type: "sine",
        freqStart: freq,
        duration: 0.075,
        volume: 0.12,
      });
      this.playTone(ctx, dest, {
        type: "triangle",
        freqStart: freq * 1.25,
        delay: 0.045,
        duration: 0.11,
        volume: 0.1,
      });
    });
  }

  /** Cozy Lo-Fi electric-piano Cmaj7 arpeggio */
  public chime() {
    const notes = [523.25, 659.25, 783.99, 987.77]; // C5 E5 G5 B5
    this.withReadyContext((ctx, dest) => {
      notes.forEach((n, idx) => {
        this.playTone(ctx, dest, {
          type: idx % 2 === 0 ? "sine" : "triangle",
          freqStart: n,
          delay: idx * 0.065,
          duration: 0.24,
          volume: 0.11,
        });
      });
    });
  }

  /** Cute ascending lo-fi chirp when petting the desk cat */
  public purr() {
    this.withReadyContext((ctx, dest) => {
      this.playTone(ctx, dest, {
        type: "sine",
        freqStart: 440,
        freqEnd: 659.25,
        duration: 0.09,
        volume: 0.13,
      });
      this.playTone(ctx, dest, {
        type: "sine",
        freqStart: 587.33,
        freqEnd: 783.99,
        delay: 0.095,
        duration: 0.12,
        volume: 0.12,
      });
    });
  }

  /** Warm droplet plink when brewing coffee */
  public brew() {
    this.withReadyContext((ctx, dest) => {
      this.playTone(ctx, dest, {
        type: "sine",
        freqStart: 329.63,
        freqEnd: 493.88,
        duration: 0.085,
        volume: 0.13,
      });
      this.playTone(ctx, dest, {
        type: "sine",
        freqStart: 440,
        freqEnd: 587.33,
        delay: 0.08,
        duration: 0.11,
        volume: 0.11,
      });
    });
  }

  /** Uplifting pentatonic ship launch chime */
  public ship() {
    const notes = [523.25, 587.33, 783.99, 1046.5];
    this.withReadyContext((ctx, dest) => {
      notes.forEach((n, idx) => {
        this.playTone(ctx, dest, {
          type: "triangle",
          freqStart: n,
          delay: idx * 0.055,
          duration: 0.18,
          volume: 0.11,
        });
      });
    });
  }

  /** Soft muted double-thud for invalid shell commands */
  public error() {
    this.withReadyContext((ctx, dest) => {
      this.playTone(ctx, dest, {
        type: "triangle",
        freqStart: 220,
        freqEnd: 175,
        duration: 0.08,
        volume: 0.12,
      });
      this.playTone(ctx, dest, {
        type: "triangle",
        freqStart: 185,
        freqEnd: 145,
        delay: 0.09,
        duration: 0.11,
        volume: 0.1,
      });
    });
  }
}

export const pixelAudio = new PixelAudioEngine();
