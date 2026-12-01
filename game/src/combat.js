// Cinderfen - the spear swing, the axe blow, what they hit, and the sparks and numbers they raise.
import { NODE_DEFS, ITEM_DEFS } from './config.js';
import { getSelectedItem, addItem } from './inventory.js';
import { spawnLootDrop } from './world.js';
import { damageCreature } from './creatures.js';
import { createStructure } from './building.js';
import { RECIPES, craftRecipe, canCraftRecipe } from './crafting.js';

const SPEAR_REACH = 74;
const SPEAR_DAMAGE = 28;
const HAND_REACH = 54;
const HAND_DAMAGE = 14;
const ARC = Math.PI * 0.62;

// Is a point inside the swing: close enough, and within the arc the player faces?
function inArc(player, x, y, reach) {
  const dx = x - player.x;
  const dy = y - player.y;
  const distance = Math.hypot(dx, dy);
  if (distance > reach + 16) return false;
  return Math.abs(angleDifference(Math.atan2(dy, dx), player.aimAngle)) < ARC / 2;
}

export function angleDifference(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function hasSpear(inv) {
  return getSelectedItem(inv).itemId === 'spear' || inv.slots.some((s) => s.itemId === 'spear' && s.count > 0);
}

export function spawnBurstParticles(particles, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 200;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 80,
      life: 0.35 + Math.random() * 0.35,
      maxLife: 0.7,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

// One click: place a palisade, hit a beast, chop a node, or swing at nothing.
export function performPrimaryAction(state) {
  const player = state.player;
  if (player.dead || player.swingTimer > 0) return;
  player.swingTimer = 0.28;

  const slot = getSelectedItem(state.inventory);

  // A palisade in hand is placed on the ground in front of the player, not swung.
  if (slot.itemId === 'palisade' && slot.count > 0) {
    const px = player.x + Math.cos(player.aimAngle) * 58;
    const py = player.y + Math.sin(player.aimAngle) * 58;
    const tooClose = state.structures.some((s) => Math.hypot(s.x - px, s.y - py) < 44);
    if (!tooClose) {
      state.structures.push(createStructure('palisade', px, py));
      slot.count -= 1;
      if (slot.count === 0) slot.itemId = null;
      state.popups.push({ x: px, y: py - 30, text: 'PALISADE', color: '#e8c47a', life: 1 });
      state.audio.playCraft();
    }
    return;
  }

  const reach = hasSpear(state.inventory) ? SPEAR_REACH : HAND_REACH;
  const damage = hasSpear(state.inventory) ? SPEAR_DAMAGE : HAND_DAMAGE;

  // Beasts first: the most dangerous thing in the arc.
  const beasts = state.creatures
    .filter((c) => !c.dead && inArc(player, c.x, c.y, reach))
    .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y));
  if (beasts.length > 0) {
    const beast = beasts[0];
    damageCreature(state, beast, damage, player.x, player.y);
    state.shake = Math.max(state.shake, 5);
    spawnBurstParticles(state.particles, beast.x, beast.y, '#ffe9b0', 10);
    state.audio.playHit();
    return;
  }

  // Then the harvestable nodes.
  let hitNode = null;
  let best = Infinity;
  for (const node of state.world.nodes) {
    if (node.harvested) continue;
    const d = Math.hypot(node.x - player.x, node.y - player.y);
    if (d < reach + NODE_DEFS[node.kind].radius && inArc(player, node.x, node.y, reach) && d < best) {
      best = d;
      hitNode = node;
    }
  }
  if (hitNode) {
    hitNode.hitsLeft -= 1;
    const def = NODE_DEFS[hitNode.kind];
    spawnBurstParticles(state.particles, hitNode.x, hitNode.y - 10, hitNode.kind === 'flintcrag' ? '#d9e2ea' : '#c9a46a', 12);
    if (hitNode.hitsLeft <= 0) {
      hitNode.harvested = true;
      const amount = def.yield[0] + Math.floor(Math.random() * (def.yield[1] - def.yield[0] + 1));
      spawnLootDrop(state.world, hitNode.x, hitNode.y + 8, def.gives, amount);
      if (hitNode.kind === 'ironpine' || hitNode.kind === 'birch') state.world.stumps.push({ x: hitNode.x, y: hitNode.y });
      state.audio.playChop(true);
    } else {
      state.audio.playChop(false);
    }
    return;
  }

  state.audio.playSwish();
}

// Walking over a drop picks it up.
export function collectNearbyDrops(state) {
  const player = state.player;
  for (const drop of state.world.drops) {
    if (drop.taken) continue;
    if (Math.hypot(drop.x - player.x, drop.y - player.y) < 34) {
      const leftover = addItem(state.inventory, drop.itemId, drop.count);
      const gained = drop.count - leftover;
      if (gained > 0) {
        drop.taken = true;
        state.popups.push({ x: player.x, y: player.y - 40, text: `+${gained} ${ITEM_DEFS[drop.itemId].name}`, color: '#f1e3c4', life: 1 });
        state.audio.playPickup();
      }
    }
  }
  state.world.drops = state.world.drops.filter((d) => !d.taken);
}

export function updateParticlesAndPopups(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 380 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  for (const popup of state.popups) {
    popup.y -= 34 * dt;
    popup.life -= dt;
  }
  state.popups = state.popups.filter((p) => p.life > 0);

  state.shake = Math.max(0, state.shake - dt * 26);
}

// Craft from the ledger: place a structure beside the player, or put an item in the hotbar.
export function craftSelectedRecipe(state, recipeIndex) {
  const recipe = RECIPES[recipeIndex];
  if (!recipe || !canCraftRecipe(recipe, state.inventory, state.structures, state.player)) return false;
  const player = state.player;
  if (!craftRecipe(recipe, state.inventory, state.structures, player)) return false;

  if (recipe.gives.startsWith('structure:')) {
    const kind = recipe.gives.split(':')[1];
    const sx = player.x + Math.cos(player.aimAngle) * 62;
    const sy = player.y + Math.sin(player.aimAngle) * 62;
    state.structures.push(createStructure(kind, sx, sy));
    state.popups.push({ x: sx, y: sy - 36, text: recipe.name.toUpperCase(), color: '#e8c47a', life: 1.2 });
  } else {
    addItem(state.inventory, recipe.gives.split(':')[1], recipe.givesCount ?? 1);
    state.popups.push({ x: player.x, y: player.y - 44, text: `CRAFTED ${recipe.name.toUpperCase()}`, color: '#e8c47a', life: 1.2 });
  }
  state.audio.playCraft();
  return true;
}
