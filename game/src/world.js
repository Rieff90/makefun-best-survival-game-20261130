import { WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { createRng, fbm2D } from './random.js';

export function sampleBiome(x, y, seed = 1) {
  const elev = fbm2D(x * 0.0014, y * 0.0014, seed + 17, 3);
  const moist = fbm2D(x * 0.0016, y * 0.0016, seed + 73, 3);
  const distToFen = Math.hypot(x - WORLD_WIDTH * 0.22, y - WORLD_HEIGHT * 0.72);
  if (distToFen < 220) return 'water';
  if (distToFen < 420 || moist > 0.66) return 'fen';
  if (elev > 0.62) return 'ridge';
  return 'glade';
}

export function isWaterAt(world, x, y) {
  for (const pond of world.ponds) {
    const dx = (x - pond.x) / pond.rx;
    const dy = (y - pond.y) / pond.ry;
    if (dx * dx + dy * dy < 1) return true;
  }
  return false;
}

export function generateWorld(seed = 1) {
  const rng = createRng(seed);
  const cx = WORLD_WIDTH * 0.5;
  const cy = WORLD_HEIGHT * 0.5;

  const ponds = [
    { x: WORLD_WIDTH * 0.22, y: WORLD_HEIGHT * 0.72, rx: 225, ry: 150 },
    { x: WORLD_WIDTH * 0.78, y: WORLD_HEIGHT * 0.24, rx: 165, ry: 115 },
  ];

  const nodes = [];
  const groundProps = [];
  const world = { seed, width: WORLD_WIDTH, height: WORLD_HEIGHT, ponds, nodes, groundProps, drops: [], stumps: [] };

  let nextId = 1;
  function canPlace(x, y, minDist) {
    if (x < 90 || y < 90 || x > WORLD_WIDTH - 90 || y > WORLD_HEIGHT - 90) return false;
    if (Math.hypot(x - cx, y - cy) < 150) return false;
    if (isWaterAt(world, x, y)) return false;
    for (const n of nodes) {
      if (Math.hypot(x - n.x, y - n.y) < minDist) return false;
    }
    return true;
  }

  for (let i = 0; i < 165; i++) {
    const x = 100 + rng() * (WORLD_WIDTH - 200);
    const y = 100 + rng() * (WORLD_HEIGHT - 200);
    if (!canPlace(x, y, 64)) continue;
    const biome = sampleBiome(x, y, seed);
    const roll = rng();
    let kind = 'ironpine';
    let hp = 45;
    let radius = 26;
    let yieldItem = 'timber';
    let yieldCount = 3;

    if (biome === 'ridge' && roll < 0.48) {
      kind = 'flintcrag'; hp = 50; radius = 24; yieldItem = 'flint'; yieldCount = 3;
    } else if (roll < 0.19) {
      kind = 'flintcrag'; hp = 50; radius = 24; yieldItem = 'flint'; yieldCount = 3;
    } else if (roll < 0.36) {
      kind = 'berrybush'; hp = 24; radius = 19; yieldItem = 'berries'; yieldCount = 3;
    } else if (roll < 0.56) {
      kind = 'birch'; hp = 36; radius = 22; yieldItem = 'timber'; yieldCount = 2;
    }

    nodes.push({
      id: nextId++,
      kind,
      x,
      y,
      radius,
      hp,
      maxHp: hp,
      yieldItem,
      yieldCount,
      scale: 0.88 + rng() * 0.32,
      swayPhase: rng() * Math.PI * 2,
      shakeTimer: 0,
    });
  }

  for (let i = 0; i < 240; i++) {
    const x = 60 + rng() * (WORLD_WIDTH - 120);
    const y = 60 + rng() * (WORLD_HEIGHT - 120);
    if (isWaterAt(world, x, y)) continue;
    groundProps.push({
      x,
      y,
      kind: rng() < 0.55 ? 'fern' : rng() < 0.82 ? 'pebble' : 'mushroom',
      size: 6 + rng() * 9,
      angle: rng() * Math.PI * 2,
      tint: rng(),
    });
  }

  return world;
}

export function spawnLootDrop(world, x, y, itemId, count = 1) {
  world.drops.push({
    x,
    y,
    itemId,
    count,
    bobPhase: (x + y) * 0.05,
    age: 0,
  });
}
