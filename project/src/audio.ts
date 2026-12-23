import type { LayerId, Mix, VoiceId } from './catalog';

type Channel = { gain: GainNode; dispose: () => void };
const intervals: Record<'heartbeat' | 'drift' | 'current', number> = { heartbeat: 1100, drift: 1550, current: 640 };

export class SoundEngine {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private channels = new Map<LayerId, Channel>();
  private voices: Mix['voices'] | null = null;
  private output = 70;
  private solo: LayerId | null = null;

  get active() { return Boolean(this.context); }

  async start(mix: Mix) {
    if (this.context) { this.setMix(mix); return; }
    const context = new AudioContext();
    if (context.state === 'suspended') await context.resume();
    const master = context.createGain();
    master.gain.setValueAtTime(0, context.currentTime);
    master.gain.linearRampToValueAtTime(this.output / 100 * 0.38, context.currentTime + 0.18);
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -18;
    limiter.knee.value = 8;
    limiter.ratio.value = 3;
    limiter.attack.value = 0.01;
    limiter.release.value = 0.25;
    master.connect(limiter).connect(context.destination);
    this.context = context;
    this.master = master;
    this.voices = null;
    this.setMix(mix);
  }

  setMix(mix: Mix) {
    if (!this.context || !this.master) return;
    for (const id of ['tone', 'pulse', 'texture'] as const) {
      const previous = this.channels.get(id);
      if (previous && this.voices?.[id] !== mix.voices[id]) { previous.dispose(); this.channels.delete(id); }
      if (!this.channels.has(id)) this.channels.set(id, this.createChannel(id, mix.voices[id]));
      this.channels.get(id)!.gain.gain.setTargetAtTime(this.solo && this.solo !== id ? 0 : mix.levels[id] / 100, this.context.currentTime, 0.06);
    }
    this.voices = { ...mix.voices };
  }

  setOutput(value: number) {
    this.output = Math.max(0, Math.min(100, value));
    if (this.context && this.master) this.master.gain.setTargetAtTime(this.output / 100 * 0.38, this.context.currentTime, 0.045);
  }

  setSolo(id: LayerId | null, mix: Mix) {
    this.solo = id;
    this.setMix(mix);
  }

  private createChannel(layer: LayerId, voice: VoiceId): Channel {
    const context = this.context!;
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(this.master!);
    if (layer === 'tone') {
      const base = { warmth: 110, glass: 220, horizon: 146.83 }[voice as 'warmth' | 'glass' | 'horizon'];
      const waves: OscillatorNode[] = [];
      for (const [offset, level, pan] of [[0, 0.16, 0], [7, 0.05, -0.42], [-5, 0.05, 0.42]] as const) {
        const oscillator = context.createOscillator();
        const amp = context.createGain();
        oscillator.type = voice === 'glass' ? 'sine' : 'triangle';
        oscillator.frequency.value = base;
        oscillator.detune.value = offset;
        amp.gain.value = level;
        const position = context.createStereoPanner();
        position.pan.value = pan;
        oscillator.connect(amp).connect(position).connect(gain);
        oscillator.start();
        waves.push(oscillator);
      }
      return { gain, dispose: () => { waves.forEach(oscillator => oscillator.stop()); gain.disconnect(); } };
    }
    if (layer === 'pulse') {
      let disposed = false;
      const play = () => {
        if (disposed) return;
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        const now = context.currentTime;
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(voice === 'current' ? 196 : 164.81, now);
        oscillator.frequency.exponentialRampToValueAtTime(voice === 'heartbeat' ? 82.41 : 110, now + 0.28);
        envelope.gain.setValueAtTime(0.0001, now);
        envelope.gain.exponentialRampToValueAtTime(0.2, now + 0.025);
        envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
        oscillator.connect(envelope).connect(gain);
        oscillator.start(now);
        oscillator.stop(now + 0.44);
      };
      play();
      const timer = window.setInterval(play, intervals[voice as keyof typeof intervals] ?? 1100);
      return { gain, dispose: () => { disposed = true; window.clearInterval(timer); gain.disconnect(); } };
    }
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = voice === 'rain' ? 'lowpass' : voice === 'air' ? 'highpass' : 'bandpass';
    filter.frequency.value = voice === 'rain' ? 900 : voice === 'air' ? 350 : 500;
    const bed = context.createGain();
    bed.gain.value = voice === 'rain' ? 0.09 : 0.04;
    source.connect(filter).connect(bed).connect(gain);
    source.start();
    return { gain, dispose: () => { source.stop(); gain.disconnect(); } };
  }

  async stop() {
    const context = this.context;
    if (context && this.master) {
      this.master.gain.cancelScheduledValues(context.currentTime);
      this.master.gain.setTargetAtTime(0, context.currentTime, 0.045);
      await new Promise(resolve => window.setTimeout(resolve, 160));
    }
    this.channels.forEach(channel => channel.dispose());
    this.channels.clear();
    this.voices = null;
    this.context = null;
    this.master = null;
    if (context) await context.close();
  }
}
