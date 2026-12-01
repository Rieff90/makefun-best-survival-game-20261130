import { WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { createStructure } from './building.js';
import { createCreature } from './creatures.js';
import { syncDayNightDerived } from './daynight.js';
import { spawnBurstParticles } from './combat.js';

export function applyShotPreset(state, shotName) {
  const cx = WORLD_WIDTH * 0.5;
  const cy = WORLD_HEIGHT * 0.5;

  // Clear near camp so structures & actors read crisply
  state.world.nodes = state.world.nodes.filter((n) => Math.hypot(n.x - cx, n.y - cy) > 235 && Math.hypot(n.x - (cx + 318), n.y - (cy - 18)) > 75 && Math.hypot(n.x - (cx + 365), n.y - (cy + 72)) > 75);
  state.structures = [];
  state.creatures = [];
  state.popups = [];
  state.particles = [];
  state.world.drops = [];
  state.world.stumps = [];
  state.showTitle = false;
  state.craftingOpen = false;

  if (shotName === 'day-camp') {
    state.dayNight.day = 2;
    state.dayNight.timeOfDay = 0.34;
    syncDayNightDerived(state.dayNight);
    state.weather.kind = 'BREEZE';
    state.weather.intensity = 0.35;

    state.player.x = cx - 42;
    state.player.y = cy + 16;
    state.player.facing = 0.15;
    state.player.hp = 86;
    state.player.hunger = 74;
    state.player.warmth = 92;
    state.inventory.selectedIndex = 0;
    state.inventory.counts = { spear: 1, torch: 1, timber: 9, flint: 6, berries: 5, raw_meat: 2, roast_meat: 2, palisade: 3 };

    state.structures.push(
      createStructure('hearthfire', cx + 38, cy + 12, 0.94),
      createStructure('shelter', cx - 122, cy - 66, 1),
      createStructure('brazier', cx + 140, cy - 82, 0.88),
      createStructure('palisade', cx + 195, cy - 110, 1),
      createStructure('palisade', cx + 212, cy - 58, 1),
      createStructure('palisade', cx + 216, cy - 2, 1),
      createStructure('palisade', cx + 205, cy + 56, 1),
      createStructure('palisade', cx + 186, cy + 108, 1),
    );

    state.world.stumps.push({ x: cx - 165, y: cy + 88, kind: 'ironpine' });
    state.world.drops.push(
      { x: cx - 134, y: cy + 96, itemId: 'timber', count: 3, bobPhase: 0.4, age: 0 },
      { x: cx - 88, y: cy + 114, itemId: 'berries', count: 2, bobPhase: 1.2, age: 0 },
    );
    state.popups.push({ x: cx - 125, y: cy + 54, text: '+3 Ironpine', color: '#ffe399', age: 0.2, maxAge: 1.4 });

    const hound1 = createCreature('briarhound', cx + 318, cy - 18, 901);
    hound1.facing = Math.PI;
    hound1.hp = 44;
    hound1.state = 'telegraph';
    hound1.stateTimer = 0.3;

    const hound2 = createCreature('briarhound', cx + 365, cy + 72, 902);
    hound2.facing = Math.PI - 0.25;

    const boar = createCreature('tuskboar', cx - 295, cy - 125, 903);
    boar.facing = 0.4;

    state.creatures.push(hound1, hound2, boar);
    spawnBurstParticles(state.particles, cx + 38, cy + 4, '#ffae42', 14);
  } else if (shotName === 'night-siege') {
    state.dayNight.day = 2;
    state.dayNight.timeOfDay = 0.84;
    syncDayNightDerived(state.dayNight);
    state.weather.kind = 'CLEAR';
    state.weather.intensity = 0.15;

    state.player.x = cx + 76;
    state.player.y = cy + 8;
    state.player.facing = 0.08;
    state.player.swingTimer = 0.18;
    state.player.swingAngle = 0.08;
    state.player.hp = 72;
    state.player.hunger = 61;
    state.player.warmth = 78;
    state.inventory.selectedIndex = 0;
    state.inventory.counts = { spear: 1, torch: 2, timber: 6, flint: 5, berries: 4, raw_meat: 1, roast_meat: 2, palisade: 2 };

    state.structures.push(
      createStructure('hearthfire', cx - 24, cy + 10, 0.86),
      createStructure('brazier', cx + 125, cy - 92, 0.82),
      createStructure('brazier', cx - 148, cy - 72, 0.78),
      createStructure('shelter', cx - 118, cy + 82, 1),
      createStructure('palisade', cx + 210, cy - 95, 1),
      createStructure('palisade', cx + 225, cy - 42, 1),
      createStructure('palisade', cx + 218, cy + 68, 1),
    );

    const stalker1 = createCreature('stalker', cx + 158, cy + 16, 911);
    stalker1.facing = Math.PI;
    stalker1.hp = 48;
    stalker1.hitFlash = 0.16;

    const stalker2 = createCreature('stalker', cx + 295, cy - 64, 912);
    stalker2.facing = Math.PI + 0.25;
    stalker2.state = 'telegraph';
    stalker2.stateTimer = 0.28;

    const hound = createCreature('briarhound', cx - 250, cy - 118, 913);
    hound.facing = 0.45;

    state.creatures.push(stalker1, stalker2, hound);
    state.popups.push(
      { x: cx + 162, y: cy - 30, text: '-28', color: '#fff0b3', age: 0.15, maxAge: 1.0 },
      { x: cx - 24, y: cy - 38, text: 'WARMTH +24', color: '#ffbe55', age: 0.25, maxAge: 1.2 },
    );
    spawnBurstParticles(state.particles, cx + 152, cy + 14, '#ff9c47', 16);
  } else if (shotName === 'gather-craft') {
    state.dayNight.day = 1;
    state.dayNight.timeOfDay = 0.52;
    syncDayNightDerived(state.dayNight);
    state.weather.kind = 'BREEZE';
    state.weather.intensity = 0.4;
    state.craftingOpen = true;

    state.player.x = cx - 95;
    state.player.y = cy + 28;
    state.player.facing = -0.35;
    state.player.swingTimer = 0.16;
    state.player.swingAngle = -0.35;
    state.player.hp = 94;
    state.player.hunger = 68;
    state.player.warmth = 86;
    state.inventory.selectedIndex = 2;
    state.inventory.counts = { spear: 1, torch: 1, timber: 11, flint: 7, berries: 6, raw_meat: 2, roast_meat: 1, palisade: 2 };

    state.structures.push(
      createStructure('hearthfire', cx - 220, cy + 48, 0.92),
      createStructure('shelter', cx - 295, cy - 42, 1),
    );
    state.world.nodes.push(
      { id: 801, kind: 'flintcrag', x: cx - 24, y: cy - 4, radius: 24, hp: 22, maxHp: 50, yieldItem: 'flint', yieldCount: 3, scale: 1.12, swayPhase: 0, shakeTimer: 0.16 },
      { id: 802, kind: 'berrybush', x: cx - 140, y: cy - 92, radius: 19, hp: 24, maxHp: 24, yieldItem: 'berries', yieldCount: 3, scale: 1.05, swayPhase: 1, shakeTimer: 0 },
      { id: 803, kind: 'ironpine', x: cx - 64, y: cy + 145, radius: 26, hp: 45, maxHp: 45, yieldItem: 'timber', yieldCount: 3, scale: 1.1, swayPhase: 2, shakeTimer: 0 },
    );
    state.world.drops.push(
      { x: cx - 14, y: cy + 36, itemId: 'flint', count: 2, bobPhase: 0.3, age: 0 },
      { x: cx - 120, y: cy - 58, itemId: 'berries', count: 3, bobPhase: 1.1, age: 0 },
    );
    state.popups.push(
      { x: cx - 22, y: cy - 42, text: '+3 Flint', color: '#d9ecff', age: 0.15, maxAge: 1.2 },
    );
    const boar = createCreature('tuskboar', cx - 340, cy + 128, 921);
    boar.facing = 0.2;
    state.creatures.push(boar);
    spawnBurstParticles(state.particles, cx - 24, cy - 4, '#c7d9e8', 12);
  } else if (shotName === 'storm-dusk') {
    state.dayNight.day = 3;
    state.dayNight.timeOfDay = 0.67;
    syncDayNightDerived(state.dayNight);
    state.weather.kind = 'STORM';
    state.weather.intensity = 1.0;
    state.weather.lightningFlash = 0.14;

    const fx = WORLD_WIDTH * 0.22 + 285;
    const fy = WORLD_HEIGHT * 0.72 - 35;
    state.world.nodes = state.world.nodes.filter((n) => Math.hypot(n.x - fx, n.y - fy) > 190);

    state.player.x = fx - 18;
    state.player.y = fy + 10;
    state.player.facing = 0.12;
    state.player.hp = 68;
    state.player.hunger = 54;
    state.player.warmth = 66;
    state.player.sheltered = true;
    state.inventory.selectedIndex = 1;
    state.inventory.counts = { spear: 1, torch: 2, timber: 7, flint: 4, berries: 3, raw_meat: 1, roast_meat: 3, palisade: 4 };

    state.structures.push(
      createStructure('hearthfire', fx + 54, fy + 8, 0.78),
      createStructure('shelter', fx - 54, fy - 24, 1),
      createStructure('brazier', fx + 150, fy - 76, 0.74),
      createStructure('palisade', fx + 188, fy - 30, 1),
      createStructure('palisade', fx + 194, fy + 26, 1),
      createStructure('palisade', fx + 176, fy + 82, 1),
    );

    const hound = createCreature('briarhound', fx + 282, fy + 16, 931);
    hound.facing = Math.PI;
    hound.state = 'telegraph';
    hound.stateTimer = 0.25;

    const stalker = createCreature('stalker', fx + 312, fy - 86, 932);
    stalker.facing = Math.PI + 0.3;

    state.creatures.push(hound, stalker);
    state.popups.push({ x: fx - 32, y: fy - 58, text: 'SHELTERED', color: '#a8e6cf', age: 0.2, maxAge: 1.3 });
    spawnBurstParticles(state.particles, fx + 54, fy, '#ff9f43', 14);
  }

  state.camera.x = state.player.x - 640;
  state.camera.y = state.player.y - 400;
}
