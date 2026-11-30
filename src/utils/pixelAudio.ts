// Soft Lo-Fi Web Audio button & interaction micro-SFX (no background loop; plays only on UI interactions)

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

class PixelAudioEngine {
  private ctx: AudioContext | null = null;
  private filter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  public enabled = true;

  constructor() {
    if (typeof window !== "undefined") {
      const unlock = () => {
        if (!this.enabled) return;
        const ctx = this.getOrCreateContext();
        if (ctx && ctx.state === "suspended") {
          ctx.resume().catch(() => {});
        }
      };
      window.addEventListener("pointerdown", unlock, { capture: true, passive: true });
      window.addEventListener("keydown", unlock, { capture: true, passive: true });
    }
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Warm lowpass SFX bus (~2.1kHz) so button feedback sounds rounded and pleasant
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = "lowpass";
      this.filter.frequency.value = 2100;
      this.filter.Q.value = 0.65;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;

      this.filter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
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
        .then(() => fn(ctx, dest))
        .catch(() => {});
      return;
    }

    fn(ctx, dest);
  }

  public setEnabled(next: boolean, playFeedback = true) {
    this.enabled = next;
    if (next && playFeedback) {
      this.chime();
    }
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

  /** Soft wooden kalimba tap on button/tab clicks */
  public tick() {
    this.withReadyContext((ctx, dest) => {
      this.playTone(ctx, dest, {
        type: "triangle",
        freqStart: 520,
        freqEnd: 340,
        duration: 0.055,
        volume: 0.14,
      });
    });
  }

  /** Pentatonic note scaled to index (pixel canvas & commit quilt) */
  public note(index: number) {
    const clamped = Math.max(0, Math.min(LOFI_PENTATONIC.length - 1, index));
    const freq = LOFI_PENTATONIC[clamped];
    this.withReadyContext((ctx, dest) => {
      this.playTone(ctx, dest, {
        type: "triangle",
        freqStart: freq,
        duration: 0.14,
        volume: 0.14,
      });
      this.playTone(ctx, dest, {
        type: "sine",
        freqStart: freq * 0.5,
        duration: 0.15,
        volume: 0.07,
      });
    });
  }

  /** Gentle two-tone confirm on cards & actions */
  public blip(freq = 440) {
    this.withReadyContext((ctx, dest) => {
      this.playTone(ctx, dest, {
        type: "sine",
        freqStart: freq,
        duration: 0.075,
        volume: 0.13,
      });
      this.playTone(ctx, dest, {
        type: "triangle",
        freqStart: freq * 1.25,
        delay: 0.045,
        duration: 0.11,
        volume: 0.11,
      });
    });
  }

  /** Warm electric-piano arpeggio on sound unmute / skip */
  public chime() {
    const notes = [523.25, 659.25, 783.99, 987.77];
    this.withReadyContext((ctx, dest) => {
      notes.forEach((n, idx) => {
        this.playTone(ctx, dest, {
          type: idx % 2 === 0 ? "sine" : "triangle",
          freqStart: n,
          delay: idx * 0.065,
          duration: 0.24,
          volume: 0.12,
        });
      });
    });
  }

  /** Cute ascending chirp when petting the desk cat */
  public purr() {
    this.withReadyContext((ctx, dest) => {
      this.playTone(ctx, dest, {
        type: "sine",
        freqStart: 440,
        freqEnd: 659.25,
        duration: 0.09,
        volume: 0.14,
      });
      this.playTone(ctx, dest, {
        type: "sine",
        freqStart: 587.33,
        freqEnd: 783.99,
        delay: 0.095,
        duration: 0.12,
        volume: 0.13,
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
        volume: 0.14,
      });
      this.playTone(ctx, dest, {
        type: "sine",
        freqStart: 440,
        freqEnd: 587.33,
        delay: 0.08,
        duration: 0.11,
        volume: 0.12,
      });
    });
  }

  /** Ascending pentatonic chime on publish / ship */
  public ship() {
    const notes = [523.25, 587.33, 783.99, 1046.5];
    this.withReadyContext((ctx, dest) => {
      notes.forEach((n, idx) => {
        this.playTone(ctx, dest, {
          type: "triangle",
          freqStart: n,
          delay: idx * 0.055,
          duration: 0.18,
          volume: 0.12,
        });
      });
    });
  }

  /** Soft double-thud on invalid command or input */
  public error() {
    this.withReadyContext((ctx, dest) => {
      this.playTone(ctx, dest, {
        type: "triangle",
        freqStart: 220,
        freqEnd: 175,
        duration: 0.08,
        volume: 0.13,
      });
      this.playTone(ctx, dest, {
        type: "triangle",
        freqStart: 185,
        freqEnd: 145,
        delay: 0.09,
        duration: 0.11,
        volume: 0.11,
      });
    });
  }
}

export const pixelAudio = new PixelAudioEngine();
