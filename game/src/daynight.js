// Cinderfen - the passing of a day: dawn, daylight, dusk and the long northern night.
import { DAY_LENGTH_SECONDS } from './config.js';

export function createDayNightState(initialTime, initialDay = 1) {
  return {
    timeOfDay: initialTime,
    day: initialDay,
    phase: 'day',
    darkness: 0.04,
    temperature: 17,
    threatMultiplier: 1,
  };
}

// Derive everything visible from the single clock value.
export function syncDayNightDerived(state) {
  const t = state.timeOfDay;
  let phase;
  let darkness;
  let temperature;
  let threatMultiplier;

  if (t < 0.12) {
    phase = 'dawn';
    darkness = 0.42 * (1 - t / 0.12);
    temperature = 4 + 13 * (t / 0.12);
    threatMultiplier = 1.3;
  } else if (t < 0.56) {
    phase = 'day';
    darkness = 0.04;
    temperature = 17;
    threatMultiplier = 1;
  } else if (t < 0.72) {
    const k = (t - 0.56) / 0.16;
    phase = 'dusk';
    darkness = 0.06 + 0.62 * k;
    temperature = 15 - 11 * k;
    threatMultiplier = 1 + 0.5 * k;
  } else {
    const k = (t - 0.72) / 0.28;
    phase = 'night';
    darkness = 0.68 + 0.16 * k;
    temperature = 2 - 6 * k;
    threatMultiplier = 2;
  }

  state.phase = phase;
  state.darkness = darkness;
  state.temperature = temperature;
  state.threatMultiplier = threatMultiplier;
}

export function updateDayNight(state, dt) {
  state.timeOfDay += dt / DAY_LENGTH_SECONDS;
  if (state.timeOfDay >= 1) {
    state.timeOfDay -= 1;
    state.day += 1;
  }
  syncDayNightDerived(state);
}

export function phaseLabel(state) {
  return state.phase.toUpperCase();
}
