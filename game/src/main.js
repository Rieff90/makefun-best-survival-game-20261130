import { VIEW_WIDTH, VIEW_HEIGHT, HOTBAR_ORDER } from './config.js';
import { createRng } from './random.js';
import { generateWorld } from './world.js';
import { createDayNightState, updateDayNight } from './daynight.js';
import { createWeatherState, updateWeather } from './weather.js';
import { createInventory, getSelectedItem, consumeIngredients } from './inventory.js';
import { RECIPES, craftRecipe } from './crafting.js';
import { createStructure, updateStructures } from './building.js';
import { createPlayer, updatePlayer, eatSelectedFood } from './player.js';
import { updateCreatures } from './creatures.js';
import { performPrimaryAction, collectNearbyDrops, updateParticlesAndPopups } from './combat.js';
import { createAudioEngine } from './audio.js';
import { createTerrainCache, renderWorld } from './renderer.js';
import { renderHud } from './hud.js';
import { applyShotPreset } from './shots.js';

function createGameState(seed = 1) {
  const world = generateWorld(seed);
  const player = createPlayer(world.width * 0.5, world.height * 0.5);
  return {
    seed,
    time: 0,
    rng: createRng(seed + 101),
    world,
    terrainCache: createTerrainCache(world),
    dayNight: createDayNightState(0.24, 1),
    weather: createWeatherState('BREEZE'),
    inventory: createInventory(),
    structures: [createStructure('hearthfire', player.x + 84, player.y + 16, 0.9)],
    creatures: [],
    particles: [],
    popups: [],
    player,
    camera: { x: player.x - VIEW_WIDTH * 0.5, y: player.y - VIEW_HEIGHT * 0.5, shake: 0 },
    input: { keys: new Set(), mouseX: VIEW_WIDTH * 0.5, mouseY: VIEW_HEIGHT * 0.5, mouseMoved: false },
    stats: { gathered: 0, built: 1, slain: 0 },
    showTitle: true,
    craftingOpen: false,
    nextEntityId: 10,
    audio: createAudioEngine(),
  };
}

function bootGame() {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || '1') || 1;
  const shot = params.get('shot');

  const state = createGameState(seed);
  if (shot) {
    applyShotPreset(state, shot);
  }

  window.__cinderfen = state;

  window.addEventListener('keydown', (e) => {
    state.input.keys.add(e.code);
    if (state.showTitle && (e.code === 'Enter' || e.code === 'Space')) {
      state.showTitle = false;
      return;
    }
    if (e.code === 'KeyC') {
      state.craftingOpen = !state.craftingOpen;
    } else if (e.code === 'KeyE') {
      if (eatSelectedFood(state)) state.audio.playEat();
    } else if (e.code === 'KeyR' && !state.player.alive) {
      const fresh = createGameState(seed);
      Object.assign(state, fresh);
      state.showTitle = false;
    } else if (e.code === 'Space' && state.player.dashCooldown <= 0 && state.player.stamina >= 25) {
      state.player.dashTimer = 0.16;
      state.player.dashCooldown = 1.1;
      state.player.stamina -= 25;
    } else if (e.code.startsWith('Digit')) {
      const idx = Number(e.code.slice(5)) - 1;
      if (idx >= 0 && idx < HOTBAR_ORDER.length) {
        state.inventory.selectedIndex = idx;
        state.player.pendingBuild = null;
      }
    }
  });

  window.addEventListener('keyup', (e) => state.input.keys.delete(e.code));

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    state.input.mouseX = ((e.clientX - rect.left) / rect.width) * VIEW_WIDTH;
    state.input.mouseY = ((e.clientY - rect.top) / rect.height) * VIEW_HEIGHT;
    state.input.mouseMoved = true;
  });

  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * VIEW_WIDTH;
    const my = ((e.clientY - rect.top) / rect.height) * VIEW_HEIGHT;
    if (state.showTitle) {
      state.showTitle = false;
      return;
    }
    if (e.button === 2) {
      if (state.player.pendingBuild) {
        state.player.pendingBuild = null;
      } else if (eatSelectedFood(state)) {
        state.audio.playEat();
      }
      return;
    }
    // Crafting panel click check
    if (state.craftingOpen && mx >= VIEW_WIDTH - 320 && mx <= VIEW_WIDTH - 16 && my >= 94 && my <= 94 + RECIPES.length * 64 + 44) {
      const row = Math.floor((my - 134) / 64);
      if (row >= 0 && row < RECIPES.length) {
        const res = craftRecipe(RECIPES[row], state.inventory, state.structures, state.player);
        if (res.ok) state.audio.playCraft();
        return;
      }
    }
    // Placement check
    const wx = mx + state.camera.x;
    const wy = my + state.camera.y;
    const held = getSelectedItem(state.inventory);
    if (state.player.pendingBuild && state.player.pendingRecipe) {
      if (consumeIngredients(state.inventory, state.player.pendingRecipe.cost)) {
        state.structures.push(createStructure(state.player.pendingBuild, wx, wy, 1.0));
        state.stats.built += 1;
        state.audio.playCraft();
      }
      state.player.pendingBuild = null;
      state.player.pendingRecipe = null;
      return;
    }
    if (held === 'palisade' && (state.inventory.counts.palisade || 0) > 0) {
      state.inventory.counts.palisade -= 1;
      state.structures.push(createStructure('palisade', wx, wy, 1.0));
      state.stats.built += 1;
      state.audio.playCraft();
      return;
    }
    if (performPrimaryAction(state)) {
      state.audio.playHit();
    } else {
      state.audio.playChop();
    }
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (!shot && !state.showTitle && state.player.alive) {
      state.time += dt;
      updateDayNight(state.dayNight, dt);
      updateWeather(state.weather, dt, state.rng);
      updateStructures(state.structures, dt, state.weather.kind);
      updatePlayer(state, dt);
      updateCreatures(state, dt);
      collectNearbyDrops(state);
      updateParticlesAndPopups(state, dt);

      const targetX = state.player.x - VIEW_WIDTH * 0.5;
      const targetY = state.player.y - VIEW_HEIGHT * 0.5;
      state.camera.x += (targetX - state.camera.x) * Math.min(1, dt * 8);
      state.camera.y += (targetY - state.camera.y) * Math.min(1, dt * 8);
      state.camera.shake = Math.max(0, state.camera.shake - dt * 22);
    }

    renderWorld(ctx, state);
    renderHud(ctx, state);
    if (!shot) requestAnimationFrame(frame);
  }

  if (shot) {
    renderWorld(ctx, state);
    renderHud(ctx, state);
  } else {
    requestAnimationFrame(frame);
  }
}

bootGame();
