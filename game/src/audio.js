export function createAudioEngine() {
  let ctx = null;
  function ensureContext() {
    if (!ctx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      ctx = new Ctor();
    }
    return ctx;
  }

  function playTone(freqStart, freqEnd, duration, type = 'triangle', gainPeak = 0.08) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    playChop: () => playTone(180, 75, 0.11, 'square', 0.07),
    playHit: () => playTone(320, 110, 0.14, 'sawtooth', 0.09),
    playCraft: () => { playTone(440, 660, 0.12, 'triangle', 0.08); playTone(660, 880, 0.16, 'sine', 0.06); },
    playEat: () => playTone(260, 390, 0.09, 'triangle', 0.06),
  };
}
