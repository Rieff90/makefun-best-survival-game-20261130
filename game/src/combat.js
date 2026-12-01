import { ITEM_DEFS } from './config.js';
import { addItem, getSelectedItem } from './inventory.js';
import { spawnLootDrop } from './world.js';

export function performPrimaryAction(state) {
  const { player, creatures, world, inventory, particles, popups } = state;
  if (player.swingCooldown > 0 || !player.alive) return false;

  const held = getSelectedItem(inventory);
  const isSpear = held === 'spear' && (inventory.counts.spear || 0) > 0;
  const reach = isSpear ? ITEM_DEFS.spear.reach : 54;
  const damage = isSpear ? ITEM_DEFS.spear.damage : 14;

  player.swingTimer = 0.24;
  player.swingCooldown = 0.34;
  player.swingAngle = player.facing;

  let hitSomething = false;

  // Hit creatures in swing arc
  for (const c of creatures) {
    const dx = c.x - player.x;
    const dy = c.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > reach + c.radius) continue;
    const angleDiff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - player.facing), Math.cos(Math.atan2(dy, dx) - player.facing)));
    if (angleDiff < 1.15) {
      c.hp -= damage;
      c.hitFlash = 0.18;
      c.provoked = true;
      c.x += (dx / (dist || 1)) * 18;
      c.y += (dy / (dist || 1)) * 18;
      hitSomething = true;
      state.camera.shake = Math.max(state.camera.shake, 5);
      popups.push({ x: c.x, y: c.y - 26, text: `-${damage}`, color: '#fff0b3', age: 0, maxAge: 0.85 });
      spawnBurstParticles(particles, c.x, c.y, '#ff9c47', 10);
    }
  }

  // Harvest resource nodes
  for (let i = world.nodes.length - 1; i >= 0; i--) {
    const n = world.nodes[i];
    const dx = n.x - player.x;
    const dy = n.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > reach + n.radius) continue;
    const angleDiff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - player.facing), Math.cos(Math.atan2(dy, dx) - player.facing)));
    if (angleDiff < 1.2) {
      n.hp -= 18;
      n.shakeTimer = 0.18;
      hitSomething = true;
      const chipColor = n.kind === 'flintcrag' ? '#b8c6d1' : n.kind === 'berrybush' ? '#d94545' : '#b88346';
      spawnBurstParticles(particles, n.x, n.y, chipColor, 8);
      if (n.hp <= 0) {
        const added = addItem(inventory, n.yieldItem, n.yieldCount);
        if (added < n.yieldCount) {
          spawnLootDrop(world, n.x, n.y, n.yieldItem, n.yieldCount - added);
        }
        const label = ITEM_DEFS[n.yieldItem]?.name || n.yieldItem;
        popups.push({ x: n.x, y: n.y - 24, text: `+${n.yieldCount} ${label}`, color: '#ffe399', age: 0, maxAge: 1.25 });
        if (n.kind === 'ironpine' || n.kind === 'birch') {
          world.stumps.push({ x: n.x, y: n.y, kind: n.kind });
        }
        state.stats.gathered += n.yieldCount;
        world.nodes.splice(i, 1);
      }
      break;
    }
  }

  return hitSomething;
}

export function collectNearbyDrops(state) {
  const { player, world, inventory, popups } = state;
  for (let i = world.drops.length - 1; i >= 0; i--) {
    const d = world.drops[i];
    if (Math.hypot(d.x - player.x, d.y - player.y) < 42) {
      const added = addItem(inventory, d.itemId, d.count);
      if (added > 0) {
        const label = ITEM_DEFS[d.itemId]?.name || d.itemId;
        popups.push({ x: d.x, y: d.y - 18, text: `+${added} ${label}`, color: '#ffe399', age: 0, maxAge: 1.1 });
        world.drops.splice(i, 1);
      }
    }
  }
}

export function spawnBurstParticles(particles, x, y, color, count = 8) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + (i % 3) * 0.25;
    const spd = 45 + (i % 4) * 32;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 20,
      color,
      size: 2.5 + (i % 3) * 1.4,
      age: 0,
      maxAge: 0.45 + (i % 3) * 0.14,
    });
  }
}

export function updateParticlesAndPopups(state, dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    if (p.age >= p.maxAge) state.particles.splice(i, 1);
  }
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const u = state.popups[i];
    u.age += dt;
    u.y -= 26 * dt;
    if (u.age >= u.maxAge) state.popups.splice(i, 1);
  }
}
