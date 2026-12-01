import { WORLD_WIDTH, WORLD_HEIGHT, ITEM_DEFS } from './config.js';
import { isWaterAt } from './world.js';
import { computeCampComfort } from './building.js';
import { getSelectedItem } from './inventory.js';

export function createPlayer(x = WORLD_WIDTH * 0.5, y = WORLD_HEIGHT * 0.5) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    radius: 17,
    facing: 0,
    hp: 100,
    maxHp: 100,
    hunger: 88,
    maxHunger: 100,
    warmth: 84,
    maxWarmth: 100,
    stamina: 100,
    maxStamina: 100,
    swingTimer: 0,
    swingCooldown: 0,
    swingAngle: 0,
    dashTimer: 0,
    dashCooldown: 0,
    hurtFlash: 0,
    walkPhase: 0,
    pendingBuild: null,
    pendingRecipe: null,
    sheltered: false,
    alive: true,
  };
}

export function updatePlayer(state, dt) {
  const { player, input, world, structures, dayNight, weather, inventory } = state;
  if (!player.alive) return;

  player.swingTimer = Math.max(0, player.swingTimer - dt);
  player.swingCooldown = Math.max(0, player.swingCooldown - dt);
  player.dashTimer = Math.max(0, player.dashTimer - dt);
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);

  let mx = 0;
  let my = 0;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) my -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) my += 1;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) mx -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) mx += 1;

  const mag = Math.hypot(mx, my);
  if (mag > 0) {
    mx /= mag;
    my /= mag;
    player.walkPhase += dt * 11;
  }

  const speed = player.dashTimer > 0 ? 410 : 215;
  const nx = Math.max(40, Math.min(WORLD_WIDTH - 40, player.x + mx * speed * dt));
  const ny = Math.max(40, Math.min(WORLD_HEIGHT - 40, player.y + my * speed * dt));

  if (!isWaterAt(world, nx, player.y)) player.x = nx;
  if (!isWaterAt(world, player.x, ny)) player.y = ny;

  if (input.mouseMoved) {
    const worldMouseX = input.mouseX + state.camera.x;
    const worldMouseY = input.mouseY + state.camera.y;
    player.facing = Math.atan2(worldMouseY - player.y, worldMouseX - player.x);
  }

  // Hunger decay
  player.hunger = Math.max(0, player.hunger - dt * 0.52);
  if (player.hunger <= 0) {
    player.hp = Math.max(0, player.hp - dt * 3.5);
  } else if (player.hunger > 72 && player.warmth > 50) {
    player.hp = Math.min(player.maxHp, player.hp + dt * 0.9);
  }

  // Warmth & weather interaction
  const comfort = computeCampComfort(structures, player.x, player.y);
  player.sheltered = comfort.sheltered;
  const holdingTorch = getSelectedItem(inventory) === 'torch' && (inventory.counts.torch || 0) > 0;
  const weatherChill = (weather.kind === 'STORM' ? 9 : weather.kind === 'RAIN' ? 5 : 0) * (comfort.sheltered ? 0.25 : 1);
  const effectiveTemp = dayNight.ambientTemp + comfort.warmth + (holdingTorch ? 10 : 0) - weatherChill;

  if (effectiveTemp < 10) {
    player.warmth = Math.max(0, player.warmth - (10 - effectiveTemp) * 0.24 * dt);
  } else {
    player.warmth = Math.min(player.maxWarmth, player.warmth + (effectiveTemp - 9) * 0.45 * dt);
  }
  if (player.warmth <= 0) {
    player.hp = Math.max(0, player.hp - dt * 2.8);
  }

  player.stamina = Math.min(player.maxStamina, player.stamina + dt * (comfort.sheltered ? 28 : 18));

  if (player.hp <= 0) {
    player.alive = false;
  }
}

export function eatSelectedFood(state) {
  const { player, inventory } = state;
  const itemId = getSelectedItem(inventory);
  const def = ITEM_DEFS[itemId];
  if (!def || !def.edible || (inventory.counts[itemId] || 0) <= 0) return false;
  inventory.counts[itemId] -= 1;
  player.hunger = Math.min(player.maxHunger, player.hunger + def.hunger);
  player.hp = Math.max(1, Math.min(player.maxHp, player.hp + def.hp));
  state.popups.push({
    x: player.x,
    y: player.y - 32,
    text: `+${def.hunger} HUNGER`,
    color: '#f7c96e',
    age: 0,
    maxAge: 1.2,
  });
  return true;
}
