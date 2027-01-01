import type { Sound } from './drive';

const melodies: Record<Sound, number[]> = {
  pickup: [494, 622, 740, 988],
  boost: [247, 494],
  crash: [52, 42],
  gate: [520, 780],
  race: [392, 494, 587, 784, 988],
  jump: [392, 523],
  horn: [294, 294],
};
export class Motor {
  private ctx?: AudioContext;
  private gain?: GainNode;
  private pitch?: AudioParam;
  private friction?: GainNode;
  private band?: BiquadFilterNode;
  enabled = false;
  wake(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      this.run(0, false, false);
      return;
    }
    try {
      if (!this.ctx) {
        const ctx = (this.ctx = new AudioContext());
        const motor = ctx.createOscillator();
        motor.type = 'triangle';
        this.gain = ctx.createGain();
        this.gain.gain.value = 0;
        motor.connect(this.gain).connect(ctx.destination);
        this.pitch = motor.frequency;
        motor.start();
        const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        const loop = ctx.createBufferSource();
        loop.buffer = noise;
        loop.loop = true;
        this.friction = ctx.createGain();
        this.friction.gain.value = 0;
        this.band = ctx.createBiquadFilter();
        this.band.type = 'bandpass';
        loop.connect(this.band).connect(this.friction).connect(ctx.destination);
        loop.start();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
    } catch {
      this.enabled = false;
    }
  }
  run(speed: number, boost: boolean, active: boolean, slide = 0, skate = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.band?.frequency.setTargetAtTime(skate ? 200 + speed * 19 : 1040 + slide * 470, now, 0.08);
    this.band?.Q.setTargetAtTime(skate ? 1.6 : 6.4, now, 0.064);
    this.friction?.gain.setTargetAtTime(
      !this.enabled ? 0 : skate ? Math.min(0.085, speed * 0.007) : active ? Math.min(0.24, slide * 0.5) : 0,
      now,
      0.077,
    );
    this.pitch?.setTargetAtTime(44 + speed * 2.3 + (speed % 14) * 2.8 + (boost ? 20 : 0), now, 0.055);
    this.gain?.gain.setTargetAtTime(
      this.enabled && active ? 0.009 + 0.027 * Math.min(1, speed / 25) : 0,
      now,
      0.05,
    );
  }
  effect(sound: Sound) {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    melodies[sound].forEach((hz, i) => {
      const t = ctx.currentTime + i * 0.085;
      const osc = ctx.createOscillator(),
        amp = ctx.createGain();
      osc.type = sound === 'crash' ? 'triangle' : 'sine';
      osc.frequency.value = hz;
      amp.gain.setValueAtTime(0.001, t);
      amp.gain.exponentialRampToValueAtTime(0.088, t + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(amp).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }
  close() {
    if (this.ctx) void this.ctx.close().catch(() => {});
    this.ctx = undefined;
  }
}
