// Cinderfen - the three beasts of the fen, and how each one behaves.
import { WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { spawnLootDrop } from './world.js';
import { isLit } from './building.js';

// Three silhouettes that must never be mistaken for one another.
export const CREATURE_DEFS = {
  briarhound: {
    name: 'Briarhound', health: 64, speed: 138, damage: 14, radius: 17, aggroRange: 420, attackRange: 44,
    windup: 0.42, cooldown: 1.2, drops: [{ itemId: 'raw_meat', count: 1 }], temper: 'hostile',
  },
  hollow_stalker: {
    name: 'Hollow Stalker', health: 82, speed: 152, damage: 20, radius: 19, aggroRange: 520, attackRange: 46,
    windup: 0.5, cooldown: 1.35, drops: [{ itemId: 'flint', count: 2 }], temper: 'nocturnal',
  },
  tuskboar: {
    name: 'Tuskboar', health: 72, speed: 112, damage: 16, radius: 21, aggroRange: 260, attackRange: 42,
    windup: 0.38, cooldown: 1.1, drops: [{ itemId: 'raw_meat', count: 2 }], temper: 'neutral',
  },
};

export function createCreature(kind, x, y, id = 0) {
  const def = CREATURE_DEFS[kind];
  return {
    kind, x, y, id,
    health: def.health, maxHealth: def.health,
    facing: 1,
    walkPhase: Math.random() * 6,
    state: 'wander',
    stateTimer: 1 + Math.random() * 3,
    wanderAngle: Math.random() * Math.PI * 2,
    attackTimer: 0,
    windupTimer: 0,
    hitFlash: 0,
    provoked: false,
    homeX: x, homeY: y,
    strafeDir: Math.random() < 0.5 ? -1 : 1,
    eyeGlow: 0.6 + Math.random() * 0.4,
  };
}

function distanceToPlayer(creature, player) {
  return Math.hypot(player.x - creature.x, player.y - creature.y);
}

function wantsToHunt(creature, state) {
  const def = CREATURE_DEFS[creature.kind];
  if (state.player.dead) return false;
  const night = state.dayNight.phase === 'night' || state.dayNight.phase === 'dusk';
  if (def.temper === 'nocturnal') return night || creature.provoked;
  if (def.temper === 'neutral') return creature.provoked;
  return true;
}

// Creatures keep a respectful distance from open flame.
function fireFear(creature, state) {
  if (creature.kind !== 'hollow_stalker') return { x: 0, y: 0 };
  for (const structure of state.structures) {
    if (!isLit(structure) || structure.kind === 'palisade') continue;
    const dx = creature.x - structure.x;
    const dy = creature.y - structure.y;
    const d = Math.hypot(dx, dy);
    if (d < 175 && d > 0.01) return { x: (dx / d) * 260, y: (dy / d) * 260 };
  }
  return { x: 0, y: 0 };
}

export function updateCreatures(state, dt) {
  const player = state.player;
  for (const creature of state.creatures) {
    const def = CREATURE_DEFS[creature.kind];
    creature.hitFlash = Math.max(0, creature.hitFlash - dt);
    creature.attackTimer = Math.max(0, creature.attackTimer - dt);
    creature.walkPhase += dt * 7;

    if (creature.state === 'windup') {
      creature.windupTimer -= dt;
      // Telegraph first: the beast crouches, a red arc shows where it will land, then it lunges.
      if (creature.windupTimer <= 0) {
        creature.state = 'chase';
        const reach = distanceToPlayer(creature, player);
        if (reach < def.attackRange + 14 && !player.dead) {
          player.health -= def.damage;
          player.hurtFlash = 0.25;
          const push = Math.sign(player.x - creature.x) || 1;
          player.x += push * 12;
          state.shake = Math.max(state.shake, 6);
          state.popups.push({ x: player.x, y: player.y - 36, text: `-${def.damage}`, color: '#ff6b6b', life: 0.8 });
          if (player.health <= 0) {
            player.health = 0;
            player.dead = true;
          }
        }
        creature.attackTimer = def.cooldown;
      }
      continue;
    }

    const hunting = wantsToHunt(creature, state);
    const distance = distanceToPlayer(creature, player);

    if (hunting && distance < def.aggroRange && !player.dead) {
      // Close in, then telegraph the lunge before it lands.
      if (distance < def.attackRange && creature.attackTimer <= 0) {
        creature.state = 'windup';
        creature.windupTimer = def.windup;
        creature.facing = Math.sign(player.x - creature.x) || 1;
        continue;
      }
      const fear = fireFear(creature, state);
      let mx = (player.x - creature.x) / (distance || 1);
      let my = (player.y - creature.y) / (distance || 1);
      const holdBack = distance < def.attackRange * 0.8 ? -0.6 : 1;
      mx = mx * def.speed * holdBack + fear.x;
      my = my * def.speed * holdBack + fear.y + (creature.kind === 'briarhound' ? creature.strafeDir * 40 : 0);
      creature.x += mx * dt;
      creature.y += my * dt;
      creature.state = 'chase';
    } else {
      // Wander near home, in short lazy legs.
      creature.stateTimer -= dt;
      if (creature.stateTimer <= 0) {
        creature.stateTimer = 1.5 + Math.random() * 3;
        creature.wanderAngle = Math.random() * Math.PI * 2;
      }
      const farFromHome = Math.hypot(creature.x - creature.homeX, creature.y - creature.homeY) > 220;
      const angle = farFromHome ? Math.atan2(creature.homeY - creature.y, creature.homeX - creature.x) : creature.wanderAngle;
      creature.x += Math.cos(angle) * def.speed * 0.28 * dt;
      creature.y += Math.sin(angle) * def.speed * 0.28 * dt;
      creature.state = 'wander';
    }

    creature.x = Math.max(24, Math.min(WORLD_WIDTH - 24, creature.x));
    creature.y = Math.max(28, Math.min(WORLD_HEIGHT - 16, creature.y));
    if (Math.abs(player.x - creature.x) > 2) creature.facing = Math.sign(player.x - creature.x);
  }
}

export function damageCreature(state, creature, amount, fromX, fromY) {
  creature.health -= amount;
  creature.hitFlash = 0.16;
  creature.provoked = true;
  const dx = creature.x - fromX;
  const dy = creature.y - fromY;
  const d = Math.hypot(dx, dy) || 1;
  creature.x += (dx / d) * 22;
  creature.y += (dy / d) * 22;
  state.popups.push({ x: creature.x, y: creature.y - 30, text: `-${Math.round(amount)}`, color: '#ffd27a', life: 0.7 });
  if (creature.health <= 0) {
    creature.dead = true;
    for (const drop of CREATURE_DEFS[creature.kind].drops) spawnLootDrop(state.world, creature.x, creature.y, drop.itemId, drop.count);
    state.particles.push(...Array.from({ length: 10 }, () => burst(creature.x, creature.y, '#7a2a2a')));
  }
}

function burst(x, y, color) {
  return {
    x, y,
    vx: (Math.random() - 0.5) * 220,
    vy: (Math.random() - 0.5) * 220 - 60,
    life: 0.4 + Math.random() * 0.3,
    maxLife: 0.7,
    color,
    size: 2 + Math.random() * 3,
  };
}

export function spawnCreatureNear(state, kind, x, y) {
  const creature = createCreature(kind, x, y, state.creatures.length);
  creature.homeX = x;
  creature.homeY = y;
  state.creatures.push(creature);
  return creature;
}
