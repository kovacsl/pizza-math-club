export class Sounds {
  enabled = true;
  private context?: AudioContext;
  unlock() {
    if (!this.enabled) return;
    this.context ??= new AudioContext();
    void this.context.resume().catch(() => {});
  }
  play(kind: "correct" | "wrong" | "start" | "end" | "tap") {
    if (!this.enabled || !this.context) return;
    const notes = {
      correct: [523, 659, 784],
      wrong: [392, 349],
      start: [523, 659, 784, 1047],
      end: [784, 659, 523, 784],
      tap: [520],
    }[kind];
    notes.forEach((frequency, i) => {
      const ctx = this.context!;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = frequency;
      const at = ctx.currentTime + i * 0.11;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.075, at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.23);
    });
  }
}
