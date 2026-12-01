export const STRUCTURE_DEFS = {
  hearthfire: { kind: 'hearthfire', name: 'Hearthfire',      radius: 26, maxHp: 120, maxFuel: 100, lightRadius: 270, warmthBonus: 26 },
  brazier:    { kind: 'brazier',    name: 'Flint Brazier',   radius: 18, maxHp: 90,  maxFuel: 120, lightRadius: 210, warmthBonus: 14 },
  palisade:   { kind: 'palisade',   name: 'Timber Palisade', radius: 24, maxHp: 150, maxFuel: 0,   lightRadius: 0,   warmthBonus: 0, thornDamage: 8 },
  shelter:    { kind: 'shelter',    name: 'Tarp Lean-To',    radius: 40, maxHp: 180, maxFuel: 0,   lightRadius: 0,   warmthBonus: 12, rainShield: true },
};

export function createStructure(kind, x, y, fuelRatio = 0.9) {
  const def = STRUCTURE_DEFS[kind];
  return {
    id: `${kind}-${Math.round(x)}-${Math.round(y)}`,
    kind,
    x,
    y,
    radius: def.radius,
    hp: def.maxHp,
    maxHp: def.maxHp,
    fuel: def.maxFuel * fuelRatio,
    maxFuel: def.maxFuel,
    flickerSeed: (x * 0.13 + y * 0.07) % 10,
  };
}

export function updateStructures(structures, dt, weatherKind) {
  const rainPenalty = weatherKind === 'STORM' ? 1.55 : weatherKind === 'RAIN' ? 1.25 : 1.0;
  for (const s of structures) {
    if (s.maxFuel > 0 && s.fuel > 0) {
      s.fuel = Math.max(0, s.fuel - dt * 0.85 * rainPenalty);
    }
  }
}

export function isNearActiveHearth(structures, x, y, range = 160) {
  for (const s of structures) {
    if ((s.kind === 'hearthfire' || s.kind === 'brazier') && s.fuel > 1) {
      if (Math.hypot(s.x - x, s.y - y) <= range) return true;
    }
  }
  return false;
}

export function computeCampComfort(structures, x, y) {
  let warmth = 0;
  let sheltered = false;
  for (const s of structures) {
    const d = Math.hypot(s.x - x, s.y - y);
    if ((s.kind === 'hearthfire' || s.kind === 'brazier') && s.fuel > 1 && d < 220) {
      warmth += STRUCTURE_DEFS[s.kind].warmthBonus * (1 - d / 240);
    }
    if (s.kind === 'shelter' && d < 120) {
      sheltered = true;
      warmth += 8;
    }
  }
  return { warmth, sheltered };
}
