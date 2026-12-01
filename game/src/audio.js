// Cinderfen - sound made from oscillators alone: no audio files, nothing to download.
import { createRng } from './random.js';

export function createAudioEngine() {
  let context = null;
  const rng = createRng(99);

  function ensureContext() {
    if (!context) {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  // One short blown note: a frequency that slides, an amplitude that dies.
  function tone(frequency, duration, type = 'square', gain = 0.08, slide = 0.6) {
    const ctx = ensureContext();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const amplifier = ctx.createGain();
    const now = ctx.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, frequency * slide), now + duration);
    amplifier.gain.setValueAtTime(gain, now);
    amplifier.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(amplifier).connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  function noise(duration, gain = 0.06, filterFrequency = 1200) {
    const ctx = ensureContext();
    if (!ctx) return;
    const frameCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) data[i] = (rng() * 2 - 1) * (1 - i / frameCount);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFrequency;
    const amplifier = ctx.createGain();
    amplifier.gain.value = gain;
    source.connect(filter).connect(amplifier).connect(ctx.destination);
    source.start();
  }

  return {
    unlock() {
      ensureContext();
    },
    playChop(final) {
      noise(0.09, 0.1, 900);
      tone(final ? 150 : 210, 0.1, 'triangle', 0.07, 0.5);
    },
    playHit() {
      tone(180, 0.12, 'sawtooth', 0.08, 0.4);
      noise(0.07, 0.08, 2400);
    },
    playSwish() {
      noise(0.08, 0.03, 3200);
    },
    playPickup() {
      tone(660, 0.09, 'sine', 0.06, 1.5);
      setTimeout(() => tone(990, 0.12, 'sine', 0.05, 1.2), 60);
    },
    playCraft() {
      tone(330, 0.1, 'triangle', 0.07, 1.3);
      setTimeout(() => tone(440, 0.1, 'triangle', 0.07, 1.3), 80);
      setTimeout(() => tone(660, 0.16, 'triangle', 0.07, 1.1), 160);
    },
    playEat() {
      noise(0.06, 0.06, 700);
      setTimeout(() => noise(0.06, 0.05, 600), 90);
    },
  };
}
