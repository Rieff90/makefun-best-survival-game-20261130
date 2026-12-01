// Cinderfen - the weather: a clear sky, a breeze with drifting leaves, rain, and storms with lightning.
import { VIEW_WIDTH } from './config.js';
import { createRng } from './random.js';

export const WEATHER_KINDS = ['CLEAR', 'BREEZE', 'RAIN', 'STORM'];

// How much colder and darker each kind of sky makes the fen.
export const WEATHER_EFFECT = {
  CLEAR: { chill: 0, dark: 0, label: 'CLEAR' },
  BREEZE: { chill: 0, dark: 0, label: 'BREEZE' },
  RAIN: { chill: 5, dark: 0.1, label: 'RAIN' },
  STORM: { chill: 10, dark: 0.2, label: 'STORM' },
};

export function createWeatherState(kind = 'BREEZE') {
  const rng = createRng(4242);
  const rain = [];
  for (let i = 0; i < 150; i++) {
    rain.push({ x: rng() * VIEW_WIDTH, y: rng() * 1000, speed: 900 + rng() * 500, length: 14 + rng() * 12 });
  }
  const leaves = [];
  for (let i = 0; i < 34; i++) {
    leaves.push({
      x: rng() * VIEW_WIDTH,
      y: rng() * 800,
      speed: 40 + rng() * 50,
      drift: rng() * Math.PI * 2,
      spin: 1 + rng() * 3,
      size: 4 + rng() * 4,
      hue: [28, 38, 16][Math.floor(rng() * 3)],
    });
  }
  return {
    kind,
    intensity: kind === 'CLEAR' ? 0 : kind === 'BREEZE' ? 0.25 : kind === 'RAIN' ? 0.7 : 1,
    rain,
    leaves,
    lightningFlash: 0,
    lightningTimer: 4,
    windX: kind === 'STORM' ? 260 : kind === 'RAIN' ? 120 : 60,
  };
}

export function updateWeather(weather, dt, rng = Math.random) {
  const wet = weather.kind === 'RAIN' || weather.kind === 'STORM';
  const windy = weather.kind !== 'CLEAR';

  if (wet) {
    for (const drop of weather.rain) {
      drop.y += drop.speed * dt;
      drop.x += weather.windX * dt;
      if (drop.y > 820) {
        drop.y = -30 - rng() * 60;
        drop.x = rng() * (VIEW_WIDTH + 400) - 200;
      }
      if (drop.x > VIEW_WIDTH + 20) drop.x -= VIEW_WIDTH + 400;
    }
  }

  if (windy) {
    for (const leaf of weather.leaves) {
      leaf.drift += dt * leaf.spin;
      leaf.x += (weather.windX * 0.35 + Math.cos(leaf.drift) * 30) * dt;
      leaf.y += (leaf.speed * 0.5 + Math.sin(leaf.drift) * 18) * dt;
      if (leaf.x > VIEW_WIDTH + 20) leaf.x = -20;
      if (leaf.y > 820) {
        leaf.y = -20;
        leaf.x = rng() * VIEW_WIDTH;
      }
    }
  }

  if (weather.kind === 'STORM') {
    weather.lightningTimer -= dt;
    if (weather.lightningTimer <= 0) {
      weather.lightningFlash = 1;
      weather.lightningTimer = 3 + rng() * 5;
    }
    weather.lightningFlash = Math.max(0, weather.lightningFlash - dt * 3.4);
  } else {
    weather.lightningFlash = 0;
  }
}
