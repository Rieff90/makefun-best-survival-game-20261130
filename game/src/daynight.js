import { DAY_LENGTH_SECONDS } from './config.js';

export function createDayNightState(initialTime = 0.24, initialDay = 1) {
  return {
    day: initialDay,
    timeOfDay: initialTime, // 0..1 (0.0 dawn, 0.25 noon, 0.62 dusk, 0.80 midnight)
    phase: 'DAY',
    darkness: 0,
    ambientTemp: 16,
    threatMultiplier: 1,
  };
}

export function updateDayNight(state, dt) {
  state.timeOfDay += dt / DAY_LENGTH_SECONDS;
  if (state.timeOfDay >= 1) {
    state.timeOfDay -= 1;
    state.day += 1;
  }
  syncDayNightDerived(state);
}

export function syncDayNightDerived(state) {
  const t = state.timeOfDay;
  if (t < 0.12) {
    state.phase = 'DAWN';
    const k = t / 0.12;
    state.darkness = 0.55 * (1 - k);
    state.ambientTemp = 6 + k * 8;
    state.threatMultiplier = 1.15;
  } else if (t < 0.56) {
    state.phase = 'DAY';
    state.darkness = 0.04;
    state.ambientTemp = 17;
    state.threatMultiplier = 0.8;
  } else if (t < 0.72) {
    state.phase = 'DUSK';
    const k = (t - 0.56) / 0.16;
    state.darkness = 0.06 + k * 0.62;
    state.ambientTemp = 15 - k * 11;
    state.threatMultiplier = 1.35;
  } else {
    state.phase = 'NIGHT';
    const k = (t - 0.72) / 0.28;
    const midnightPeak = Math.sin(k * Math.PI);
    state.darkness = 0.68 + midnightPeak * 0.16;
    state.ambientTemp = 2 - midnightPeak * 6;
    state.threatMultiplier = 2.0;
  }
}
