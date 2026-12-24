// Procedural WebAudio synthesizer inspired by Mini Metro pentatonic tactility.

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

class AudioSynth {
  private ctx: AudioContext | null = null;
  private muted = false;
  private noteIdx = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    gainLevel: number,
    type: OscillatorType = 'sine',
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playPlace(): void {
    const freq = PENTATONIC[this.noteIdx % 5];
    this.noteIdx++;
    this.playTone(freq, 0.14, 0.08, 'triangle', freq * 1.15);
  }

  public playDemolish(): void {
    this.playTone(220, 0.12, 0.06, 'sine', 110);
  }

  public playRail(): void {
    this.playTone(392, 0.09, 0.05, 'triangle', 587.33);
  }

  public playError(): void {
    this.playTone(150, 0.14, 0.06, 'sawtooth', 115);
  }

  public playLaunchSail(): void {
    this.playTone(523.25, 0.18, 0.035, 'sine', 1046.5);
  }

  public playLaunchRocket(): void {
    this.playTone(130, 0.45, 0.07, 'triangle', 48);
    setTimeout(() => {
      this.playTone(440, 0.25, 0.04, 'sine', 880);
    }, 80);
  }

  public playTechUnlock(): void {
    const chord = [261.63, 329.63, 392.0, 523.25];
    chord.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.42, 0.055, 'sine'), idx * 75);
    });
  }

  public playVictory(): void {
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.65, 0.065, 'triangle'), idx * 100);
    });
  }

  public playClick(): void {
    this.playTone(520, 0.045, 0.03, 'sine', 420);
  }

  public playBuild(): void {
    this.playPlace();
  }

  public playTech(): void {
    this.playTechUnlock();
  }

  public playMilestone(): void {
    this.playVictory();
  }

  public playLaunch(): void {
    this.playLaunchSail();
  }
}

export const synth = new AudioSynth();
