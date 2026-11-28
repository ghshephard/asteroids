const BEAT_NOTES = [62, 55];

interface Loop {
  stop: () => void;
}

/** All effects are synthesized with Web Audio; nothing is sampled from the arcade. */
export class Sound {
  muted = false;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private beatIndex = 0;
  private thrustLoop: Loop | null = null;
  private saucerLoop: Loop | null = null;
  private saucerSmall = false;

  constructor(muted: boolean) {
    this.muted = muted;
  }

  /** Must be called from a user gesture before audio can play. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setValueAtTime(m ? 0 : 0.5, this.ctx.currentTime);
  }

  suspend(): void {
    if (this.ctx?.state === 'running') void this.ctx.suspend();
  }

  resume(): void {
    if (this.ctx?.state === 'suspended') void this.ctx.resume();
  }

  private ready(): AudioContext | null {
    return this.ctx && this.master && this.ctx.state === 'running' ? this.ctx : null;
  }

  private env(ctx: AudioContext, peak: number, attack: number, decay: number): GainNode {
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    g.connect(this.master!);
    return g;
  }

  private tone(type: OscillatorType, from: number, to: number, dur: number, peak: number, delay = 0): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master!);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noiseBurst(dur: number, peak: number, fromHz: number, toHz: number): void {
    const ctx = this.ready();
    if (!ctx || !this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    const t = ctx.currentTime;
    f.frequency.setValueAtTime(fromHz, t);
    f.frequency.exponentialRampToValueAtTime(toHz, t + dur);
    src.connect(f).connect(this.env(ctx, peak, 0.005, dur));
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  /** The two alternating low notes that speed up as a wave goes on. */
  beat(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const freq = BEAT_NOTES[this.beatIndex];
    this.beatIndex = (this.beatIndex + 1) % BEAT_NOTES.length;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 400;
    osc.connect(f).connect(this.env(ctx, 0.6, 0.005, 0.11));
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  }

  resetBeat(): void {
    this.beatIndex = 0;
  }

  fire(): void {
    this.tone('square', 1600, 300, 0.1, 0.05);
  }

  saucerFire(): void {
    this.tone('square', 1100, 250, 0.12, 0.04);
  }

  /** Bigger rocks give a deeper, longer bang. */
  explode(size: 1 | 2 | 3): void {
    const dur = [0, 0.25, 0.4, 0.6][size];
    const hz = [0, 3000, 1800, 1000][size];
    this.noiseBurst(dur, 0.45, hz, 60);
  }

  shipExplode(): void {
    this.noiseBurst(1.2, 0.6, 1400, 40);
  }

  hyperspace(): void {
    this.tone('sine', 200, 1400, 0.25, 0.08);
  }

  extraLife(): void {
    for (let i = 0; i < 6; i++) this.tone('square', 1760, 1760, 0.06, 0.05, i * 0.1);
  }

  setThrust(on: boolean): void {
    if (on && !this.thrustLoop) {
      const ctx = this.ready();
      if (!ctx || !this.noise) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 350;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + 0.05);
      src.connect(f).connect(g).connect(this.master!);
      src.start();
      this.thrustLoop = {
        stop: () => {
          const t = ctx.currentTime;
          g.gain.setTargetAtTime(0, t, 0.03);
          src.stop(t + 0.2);
        },
      };
    } else if (!on && this.thrustLoop) {
      this.thrustLoop.stop();
      this.thrustLoop = null;
    }
  }

  /** The saucer's warble: lower and slower for the large one. Pass null to silence it. */
  setSaucer(kind: 'large' | 'small' | null): void {
    const small = kind === 'small';
    if (this.saucerLoop && (kind === null || small !== this.saucerSmall)) {
      this.saucerLoop.stop();
      this.saucerLoop = null;
    }
    if (kind === null || this.saucerLoop) return;
    const ctx = this.ready();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = small ? 1000 : 520;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = small ? 9 : 5;
    const depth = ctx.createGain();
    depth.gain.value = small ? 200 : 120;
    lfo.connect(depth).connect(osc.frequency);
    const g = ctx.createGain();
    g.gain.value = 0.03;
    osc.connect(g).connect(this.master!);
    osc.start();
    lfo.start();
    this.saucerSmall = small;
    this.saucerLoop = {
      stop: () => {
        const t = ctx.currentTime;
        g.gain.setTargetAtTime(0, t, 0.02);
        osc.stop(t + 0.1);
        lfo.stop(t + 0.1);
      },
    };
  }

  silenceLoops(): void {
    this.setThrust(false);
    this.setSaucer(null);
  }
}
