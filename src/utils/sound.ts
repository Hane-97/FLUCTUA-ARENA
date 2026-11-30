class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playSelect() {
    this.tone(520, 0.07, 'triangle', 0.07);
  }

  playMarketShift() {
    this.tone(360, 0.06, 'sine', 0.05, 0);
    this.tone(480, 0.08, 'triangle', 0.06, 0.06);
  }

  playHit() {
    this.tone(180, 0.12, 'sawtooth', 0.09, 0);
    this.tone(110, 0.14, 'square', 0.06, 0.03);
  }

  playMiss() {
    this.tone(420, 0.08, 'sine', 0.05, 0);
    this.tone(300, 0.09, 'sine', 0.04, 0.05);
  }

  playHeal() {
    this.tone(523.25, 0.11, 'sine', 0.07, 0);
    this.tone(659.25, 0.14, 'sine', 0.07, 0.08);
  }

  playBuff() {
    this.tone(440, 0.09, 'triangle', 0.06, 0);
    this.tone(554.37, 0.12, 'triangle', 0.06, 0.07);
  }

  playVictory() {
    this.tone(523.25, 0.15, 'triangle', 0.08, 0);
    this.tone(659.25, 0.15, 'triangle', 0.08, 0.12);
    this.tone(783.99, 0.28, 'triangle', 0.09, 0.24);
  }
}

export const soundFX = new SoundEngine();
