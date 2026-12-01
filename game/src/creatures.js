import { WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { isWaterAt, spawnLootDrop } from './world.js';
import { isNearActiveHearth, STRUCTURE_DEFS } from './building.js';

export const CREATURE_DEFS = {
  briarhound: {
    kind: 'briarhound',
    name: 'Briarhound',
    maxHp: 64,
    speed: 138,
    damage: 14,
    radius: 19,
    aggroRange: 310,
    drop: 'raw_meat',
    dropCount: 1,
    nocturnal: false,
  },
  stalker: {
    kind: 'stalker',
    name: 'Hollow Stalker',
    maxHp: 82,
    speed: 152,
    damage: 20,
    radius: 22,
    aggroRange: 390,
    drop: 'flint',
    dropCount: 2,
    nocturnal: true,
  },
  tuskboar: {
    kind: 'tuskboar',
    name: 'Tuskboar',
    maxHp: 72,
    speed: 112,
    damage: 16,
    radius: 21,
    aggroRange: 190,
    drop: 'raw_meat',
    dropCount: 2,
    nocturnal: false,
  },
};

export function createCreature(kind, x, y, id = 1) {
  const def = CREATURE_DEFS[kind];
  return {
    id,
    kind,
    name: def.name,
    x,
    y,
    vx: 0,
    vy: 0,
    facing: 0,
    radius: def.radius,
    hp: def.maxHp,
    maxHp: def.maxHp,
    state: 'prowl', // prowl, telegraph, lunge, recoil
    stateTimer: 0,
    attackCooldown: 0,
    hitFlash: 0,
    animPhase: (x + y) * 0.03,
    provoked: kind !== 'tuskboar',
  };
}

export function updateCreatures(state, dt) {
  const { creatures, player, structures, world, dayNight, rng } = state;

  // Maintain balanced ecosystem population
  const targetCount = dayNight.phase === 'NIGHT' ? 9 : 6;
  if (creatures.length < targetCount && rng() < dt * 0.45) {
    const angle = rng() * Math.PI * 2;
    const dist = 470 + rng() * 240;
    const sx = Math.max(80, Math.min(WORLD_WIDTH - 80, player.x + Math.cos(angle) * dist));
    const sy = Math.max(80, Math.min(WORLD_HEIGHT - 80, player.y + Math.sin(angle) * dist));
    if (!isWaterAt(world, sx, sy)) {
      const kind = dayNight.phase === 'NIGHT' && rng() < 0.65
        ? 'stalker'
        : rng() < 0.62 ? 'briarhound' : 'tuskboar';
      creatures.push(createCreature(kind, sx, sy, state.nextEntityId++));
    }
  }

  for (let i = creatures.length - 1; i >= 0; i--) {
    const c = creatures[i];
    const def = CREATURE_DEFS[c.kind];
    c.animPhase += dt * 7;
    c.hitFlash = Math.max(0, c.hitFlash - dt);
    c.attackCooldown = Math.max(0, c.attackCooldown - dt);

    if (c.hp <= 0) {
      spawnLootDrop(world, c.x, c.y, def.drop, def.dropCount);
      state.stats.slain += 1;
      creatures.splice(i, 1);
      continue;
    }

    const dx = player.x - c.x;
    const dy = player.y - c.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nearFire = c.kind === 'stalker' && isNearActiveHearth(structures, c.x, c.y, 175);

    if (nearFire) {
      c.state = 'recoil';
      c.facing = Math.atan2(-dy, -dx);
      c.x += Math.cos(c.facing) * def.speed * 0.9 * dt;
      c.y += Math.sin(c.facing) * def.speed * 0.9 * dt;
      continue;
    }

    if (c.state === 'telegraph') {
      c.stateTimer -= dt;
      c.facing = Math.atan2(dy, dx);
      if (c.stateTimer <= 0) {
        c.state = 'lunge';
        c.stateTimer = 0.24;
        c.vx = Math.cos(c.facing) * def.speed * 2.4;
        c.vy = Math.sin(c.facing) * def.speed * 2.4;
      }
      continue;
    }

    if (c.state === 'lunge') {
      c.stateTimer -= dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (Math.hypot(player.x - c.x, player.y - c.y) < player.radius + c.radius + 6 && c.attackCooldown <= 0) {
        player.hp = Math.max(0, player.hp - def.damage);
        player.hurtFlash = 0.26;
        state.camera.shake = Math.max(state.camera.shake, 7);
        c.attackCooldown = 1.1;
        state.popups.push({
          x: player.x,
          y: player.y - 30,
          text: `-${def.damage}`,
          color: '#ff6666',
          age: 0,
          maxAge: 0.9,
        });
      }
      if (c.stateTimer <= 0) c.state = 'prowl';
      continue;
    }

    // Prowl / chase
    if (c.provoked && dist < def.aggroRange * dayNight.threatMultiplier) {
      c.facing = Math.atan2(dy, dx);
      if (dist < 105 && c.attackCooldown <= 0) {
        c.state = 'telegraph';
        c.stateTimer = 0.42;
      } else {
        const nx = c.x + (dx / dist) * def.speed * dt;
        const ny = c.y + (dy / dist) * def.speed * dt;
        let blocked = isWaterAt(world, nx, ny);
        for (const s of structures) {
          if (s.kind === 'palisade' && Math.hypot(nx - s.x, ny - s.y) < s.radius + c.radius) {
            blocked = true;
            if (c.attackCooldown <= 0) {
              s.hp = Math.max(0, s.hp - def.damage * 0.7);
              c.hp -= STRUCTURE_DEFS.palisade.thornDamage;
              c.hitFlash = 0.16;
              c.attackCooldown = 0.95;
            }
          }
        }
        if (!blocked) {
          c.x = nx;
          c.y = ny;
        }
      }
    }
  }
}
