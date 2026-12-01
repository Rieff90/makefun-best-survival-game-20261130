// Cinderfen - what the player builds: the fire that keeps the Stalkers back, walls, and a roof.
import { ITEM_DEFS } from './config.js';

// Each structure is one honest trade: it costs Ironpine, and the same Ironpine could have been a wall or a spear.
export const STRUCTURE_DEFS = {
  hearthfire: { name: 'Hearthfire', radius: 26, maxHp: 120, maxFuel: 100, lightRadius: 270, warmthBonus: 26, color: '#ff9f2e' },
  brazier: { name: 'Flint Brazier', radius: 18, maxHp: 90, maxFuel: 120, lightRadius: 210, warmthBonus: 14, color: '#ffb347' },
  palisade: { name: 'Timber Palisade', radius: 24, maxHp: 150, lightRadius: 0, warmthBonus: 0, thornDamage: 8 },
  shelter: { name: 'Tarp Lean-To', radius: 40, maxHp: 180, lightRadius: 0, warmthBonus: 12, rainShield: true },
};

export function createStructure(kind, x, y, fuelRatio = 1) {
  const def = STRUCTURE_DEFS[kind];
  return {
    kind, x, y,
    hp: def.maxHp,
    maxHp: def.maxHp,
    fuel: def.maxFuel !== undefined ? def.maxFuel * fuelRatio : undefined,
    maxFuel: def.maxFuel,
    flicker: Math.random() * Math.PI * 2,
  };
}

// Fire burns down over time, faster in the rain.
export function updateStructures(structures, dt, weatherKind) {
  const wet = weatherKind === 'RAIN' || weatherKind === 'STORM';
  for (const structure of structures) {
    if (structure.maxFuel === undefined) continue;
    structure.fuel = Math.max(0, structure.fuel - dt * (wet ? 1.6 : 0.8));
    structure.flicker += dt * 9;
  }
}

export function isLit(structure) {
  return structure.maxFuel !== undefined && structure.fuel > 0;
}

export function isNearActiveHearth(structures, x, y, range = 175) {
  return structures.some(
    (structure) => structure.kind === 'hearthfire' && isLit(structure) && Math.hypot(structure.x - x, structure.y - y) < range,
  );
}

// How much warmer and drier the player is for standing where they stand.
export function computeCampComfort(structures, x, y) {
  let warmth = 0;
  let sheltered = false;
  for (const structure of structures) {
    const distance = Math.hypot(structure.x - x, structure.y - y);
    if (structure.kind === 'hearthfire' && isLit(structure) && distance < 150) warmth += 26;
    if (structure.kind === 'brazier' && isLit(structure) && distance < 110) warmth += 14;
    if (structure.kind === 'shelter' && distance < 85) {
      warmth += 12;
      sheltered = true;
    }
  }
  return { warmth, sheltered };
}

export function structureLabel(kind) {
  return STRUCTURE_DEFS[kind]?.name ?? ITEM_DEFS.palisade.name;
}
