// Cinderfen - the ranger: movement, hunger, warmth and the health they both decide.
import { WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { computeCampComfort } from './building.js';
import { WEATHER_EFFECT } from './weather.js';
import { isWaterAt } from './world.js';
import { countItem, getSelectedItem } from './inventory.js';
import { ITEM_DEFS } from './config.js';

export const WALK_SPEED = 215;
export const DASH_SPEED = 410;

export function createPlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    facing: 1,
    aimAngle: 0,
    radius: 14,
    health: 100,
    maxHealth: 100,
    hunger: 100,
    warmth: 100,
    dashTimer: 0,
    dashCooldown: 0,
    hurtFlash: 0,
    swingTimer: 0,
    walkPhase: 0,
    moving: false,
    dead: false,
    aliveDays: 1,
  };
}

function moveAndCollide(state, dt) {
  const player = state.player;
  const nx = player.x + player.vx * dt;
  const ny = player.y + player.vy * dt;

  // Water and palisades are solid; so is the edge of the world.
  const blocked = (x, y) =>
    isWaterAt(state.world, x, y) ||
    state.structures.some((s) => s.kind === 'palisade' && Math.hypot(s.x - x, s.y - y) < s.radius + player.radius);

  if (!blocked(nx, player.y)) player.x = nx;
  if (!blocked(player.x, ny)) player.y = ny;
  player.x = Math.max(24, Math.min(WORLD_WIDTH - 24, player.x));
  player.y = Math.max(30, Math.min(WORLD_HEIGHT - 16, player.y - 0) + 0);
}

export function updatePlayer(state, dt) {
  const player = state.player;
  if (player.dead) return;

  const input = state.input;
  const speed = player.dashTimer > 0 ? DASH_SPEED : WALK_SPEED;
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const length = Math.hypot(dx, dy) || 1;
  dx = (dx / length) * speed;
  dy = (dy / length) * speed;

  player.vx = dx;
  player.vy = dy;
  player.moving = dx !== 0 || dy !== 0;
  if (player.moving) player.walkPhase += dt * 11;

  player.dashTimer = Math.max(0, player.dashTimer - dt);
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);
  player.swingTimer = Math.max(0, player.swingTimer - dt);

  moveAndCollide(state, dt);
  if (player.vx > 0) player.facing = 1;
  if (player.vx < 0) player.facing = -1;

  // Hunger falls all day. Running makes it fall faster.
  player.hunger = Math.max(0, player.hunger - dt * (0.52 + (player.moving ? 0.22 : 0)));
  player.aliveDays = state.dayNight.day;

  // Warmth follows the air, the rain, the fire and the roof.
  const weather = WEATHER_EFFECT[state.weather.kind];
  const comfort = computeCampComfort(state.structures, player.x, player.y);
  const torch = state.inventory.slots.some((s) => s.itemId === 'torch' && s.count > 0);
  const torchWarmth = torch && getSelectedItem(state.inventory).itemId === 'torch' ? 12 : 0;
  const chill = weather.chill * (comfort.sheltered ? 0.25 : 1);
  const ambient = state.dayNight.temperature - chill + comfort.warmth + torchWarmth;
  const warmthTarget = Math.max(0, Math.min(100, (ambient + 4) / 26 * 100));
  player.warmth += (warmthTarget - player.warmth) * Math.min(1, dt * 0.45);

  // Well fed and warm, the body mends itself. Starved or frozen, it fails.
  if (player.hunger > 72 && player.warmth > 50) {
    player.health = Math.min(player.maxHealth, player.health + dt * 1.6);
  }
  if (player.hunger <= 0) player.health -= dt * 4;
  if (player.warmth <= 0) player.health -= dt * 5;
  if (player.health <= 0) {
    player.health = 0;
    player.dead = true;
  }
}

// Eat what is in hand. Raw meat feeds a little and costs a little health.
export function eatSelectedFood(state) {
  const slot = getSelectedItem(state.inventory);
  const def = slot.itemId ? ITEM_DEFS[slot.itemId] : null;
  if (!def || def.kind !== 'food' || slot.count <= 0) return false;
  const player = state.player;
  player.hunger = Math.min(100, player.hunger + def.hunger);
  player.health = Math.min(player.maxHealth, player.health + def.health);
  if (player.health <= 0) player.dead = true;
  slot.count -= 1;
  if (slot.count === 0) slot.itemId = null;
  state.popups.push({ x: player.x, y: player.y - 34, text: `+${def.hunger} FOOD`, color: '#f1e3c4', life: 1.1 });
  return true;
}

export function hasItem(state, itemId) {
  return countItem(state.inventory, itemId) > 0;
}
