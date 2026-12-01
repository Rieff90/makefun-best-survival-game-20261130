export function createWeatherState(kind = 'CLEAR') {
  const drops = [];
  for (let i = 0; i < 150; i++) {
    drops.push({
      x: (i * 97) % 1280,
      y: (i * 53) % 800,
      len: 14 + (i % 12),
      speed: 520 + (i % 5) * 65,
    });
  }
  const leaves = [];
  for (let i = 0; i < 34; i++) {
    leaves.push({
      x: (i * 137) % 1280,
      y: (i * 89) % 800,
      vx: 26 + (i % 7) * 6,
      vy: 14 + (i % 5) * 5,
      rot: i * 0.7,
      size: 4 + (i % 4),
      hue: i % 3,
    });
  }
  return {
    kind, // CLEAR, BREEZE, RAIN, STORM
    timer: 42,
    intensity: kind === 'STORM' ? 1 : kind === 'RAIN' ? 0.65 : kind === 'BREEZE' ? 0.35 : 0.15,
    lightningFlash: 0,
    drops,
    leaves,
  };
}

export function updateWeather(weather, dt, rng) {
  weather.timer -= dt;
  if (weather.timer <= 0) {
    const roll = rng();
    weather.kind = roll < 0.36 ? 'CLEAR' : roll < 0.66 ? 'BREEZE' : roll < 0.86 ? 'RAIN' : 'STORM';
    weather.timer = 35 + rng() * 30;
  }
  const target = weather.kind === 'STORM' ? 1 : weather.kind === 'RAIN' ? 0.65 : weather.kind === 'BREEZE' ? 0.35 : 0.1;
  weather.intensity += (target - weather.intensity) * Math.min(1, dt * 1.5);

  if (weather.kind === 'STORM' && rng() < dt * 0.14) {
    weather.lightningFlash = 0.55;
  }
  weather.lightningFlash = Math.max(0, weather.lightningFlash - dt * 2.4);

  for (const d of weather.drops) {
    if (weather.kind === 'RAIN' || weather.kind === 'STORM') {
      d.x -= d.speed * 0.28 * dt;
      d.y += d.speed * dt;
      if (d.y > 820) { d.y = -20; d.x = (d.x + 1280) % 1280; }
      if (d.x < -20) d.x += 1300;
    }
  }
  for (const lf of weather.leaves) {
    lf.x += lf.vx * (0.6 + weather.intensity) * dt;
    lf.y += (lf.vy + Math.sin(lf.rot) * 10) * dt;
    lf.rot += dt * 1.8;
    if (lf.x > 1300) lf.x = -20;
    if (lf.y > 820) lf.y = -20;
  }
}
