// Cinderfen - the world: terrain, biomes, water, harvestable nodes and ground dressing.
import { WORLD_WIDTH, WORLD_HEIGHT, CAMP_X, CAMP_Y, NODE_DEFS } from './config.js';
import { createRng, fbm2D } from './random.js';

// Three kinds of ground. 'fen' is the wet peat marsh the game is named for.
export const BIOMES = ['glade', 'ridge', 'fen'];

// Two bodies of water: the Misty Fen pool to the south-west, a cold tarn to the north-east.
export const PONDS = [
  { name: 'Misty Fen', x: 0.22 * WORLD_WIDTH, y: 0.72 * WORLD_HEIGHT, rx: 225, ry: 150 },
  { name: 'Northern Tarn', x: 0.78 * WORLD_WIDTH, y: 0.24 * WORLD_HEIGHT, rx: 165, ry: 115 },
];

function distanceToPond(x, y, pond) {
  const dx = (x - pond.x) / pond.rx;
  const dy = (y - pond.y) / pond.ry;
  return Math.sqrt(dx * dx + dy * dy);
}

// The biome at a point, from layered noise. The fen is the loudest voice.
export function sampleBiome(x, y, seed) {
  const fen = fbm2D(x * 0.0018, y * 0.0018, seed + 11, 4);
  const ridge = fbm2D(x * 0.0045, y * 0.0045, seed + 97, 3);
  if (fen > 0.56) return 'fen';
  if (ridge > 0.58) return 'ridge';
  return 'glade';
}

export function isWaterAt(world, x, y) {
  for (const pond of PONDS) {
    if (distanceToPond(x, y, pond) < 1) return true;
  }
  return false;
}

function tryPlaceNode(rng, world, kind) {
  const x = 90 + rng() * (WORLD_WIDTH - 180);
  const y = 90 + rng() * (WORLD_HEIGHT - 180);
  // Keep the camp clearing open, and nothing growing in the water.
  if (Math.hypot(x - CAMP_X, y - CAMP_Y) < 150) return false;
  if (isWaterAt(world, x, y)) return false;
  for (const node of world.nodes) {
    if (Math.hypot(node.x - x, node.y - y) < 64) return false;
  }
  const def = NODE_DEFS[kind];
  world.nodes.push({
    kind, x, y,
    hitsLeft: def.hits,
    maxHits: def.hits,
    harvested: false,
    swayPhase: rng() * Math.PI * 2,
    scale: 0.9 + rng() * 0.3,
  });
  return true;
}

export function generateWorld(seed) {
  const rng = createRng(seed * 7919 + 13);
  const world = { seed, nodes: [], props: [], stumps: [], drops: [] };

  const wanted = { ironpine: 62, birch: 44, flintcrag: 30, berrybush: 29 };
  for (const [kind, count] of Object.entries(wanted)) {
    let placed = 0;
    for (let attempt = 0; attempt < count * 40 && placed < count; attempt++) {
      if (tryPlaceNode(rng, world, kind)) placed++;
    }
  }

  const propKinds = ['fern', 'pebble', 'mushroom'];
  for (let i = 0; i < 240; i++) {
    const x = rng() * WORLD_WIDTH;
    const y = rng() * WORLD_HEIGHT;
    if (isWaterAt(world, x, y)) continue;
    world.props.push({
      kind: propKinds[Math.floor(rng() * propKinds.length)],
      x, y,
      scale: 0.7 + rng() * 0.7,
      flip: rng() < 0.5,
      swayPhase: rng() * Math.PI * 2,
    });
  }
  return world;
}

// Something gathered or dropped by a kill, lying on the ground until walked over.
export function spawnLootDrop(world, x, y, itemId, count) {
  world.drops.push({
    itemId, count,
    x: x + (Math.random() - 0.5) * 18,
    y: y + (Math.random() - 0.5) * 18,
    bobPhase: world.drops.length * 1.7,
  });
}
