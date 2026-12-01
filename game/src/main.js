// Cinderfen - boot, input wiring and the game loop.
import { VIEW_WIDTH, VIEW_HEIGHT, CAMP_X, CAMP_Y, ITEM_DEFS } from './config.js';
import { generateWorld } from './world.js';
import { createDayNightState, updateDayNight, syncDayNightDerived } from './daynight.js';
import { createWeatherState, updateWeather } from './weather.js';
import { createInventory, addItem } from './inventory.js';
import { createPlayer, updatePlayer, eatSelectedFood } from './player.js';
import { createCreature, updateCreatures } from './creatures.js';
import { updateStructures } from './building.js';
import { performPrimaryAction, collectNearbyDrops, updateParticlesAndPopups, craftSelectedRecipe } from './combat.js';
import { createAudioEngine } from './audio.js';
import { createInputState, bindKeyboard, bindMouse } from './input.js';
import { createTerrainCache, computeCamera, renderWorld } from './renderer.js';
import { renderHud } from './hud.js';
import { applyShotPreset, SHOT_NAMES } from './shots.js';
import { RECIPES, canCraftRecipe } from './crafting.js';
import { PONDS } from './world.js';
import { countItem } from './inventory.js';

function createState(seed) {
  const world = generateWorld(seed);
  const player = createPlayer(CAMP_X - 40, CAMP_Y + 20);
  const inventory = createInventory();
  addItem(inventory, 'spear', 1);
  addItem(inventory, 'berries', 3);

  const state = {
    world,
    player,
    inventory,
    structures: [],
    creatures: [],
    particles: [],
    popups: [],
    shake: 0,
    time: 0,
    dayNight: createDayNightState(0.3, 1),
    weather: createWeatherState('BREEZE'),
    craftingOpen: false,
    recipes: RECIPES,
    recipeStatus: [],
    inventoryCounts: {},
    input: createInputState(),
    camera: { x: 0, y: 0 },
    audio: createAudioEngine(),
  };
  syncDayNightDerived(state.dayNight);

  // A few beasts live in the fen from the first minute, each where its kind belongs.
  const homes = [
    ['briarhound', CAMP_X + 520, CAMP_Y - 260],
    ['briarhound', CAMP_X - 560, CAMP_Y + 330],
    ['tuskboar', CAMP_X - 380, CAMP_Y + 420],
    ['tuskboar', CAMP_X + 600, CAMP_Y + 300],
    ['hollow_stalker', CAMP_X + 760, CAMP_Y - 620],
    ['hollow_stalker', CAMP_X - 820, CAMP_Y - 700],
  ];
  for (const [kind, x, y] of homes) state.creatures.push(createCreature(kind, x, y, state.creatures.length));

  return state;
}

function refreshLedger(state) {
  state.inventoryCounts = {};
  for (const id of Object.keys(ITEM_DEFS)) state.inventoryCounts[id] = countItem(state.inventory, id);
  state.recipeStatus = state.recipes.map((recipe) => canCraftRecipe(recipe, state.inventory, state.structures, state.player));
}

function simulate(state, dt) {
  updateDayNight(state.dayNight, dt);
  updateWeather(state.weather, dt);
  updateStructures(state.structures, dt, state.weather.kind);
  updatePlayer(state, dt);
  updateCreatures(state, dt);
  collectNearbyDrops(state);
  updateParticlesAndPopups(state, dt);
  state.time += dt;

  const input = state.input;
  if (input.dash && state.player.dashCooldown <= 0 && !state.player.dead) {
    state.player.dashTimer = 0.16;
    state.player.dashCooldown = 1.1;
  }
  if (input.primaryPressed) {
    input.primaryPressed = false;
    performPrimaryAction(state);
  }
  if (input.eatRequested) {
    input.eatRequested = false;
    if (eatSelectedFood(state)) state.audio.playEat();
  }
  if (input.craftRequested >= 0) {
    craftSelectedRecipe(state, input.craftRequested);
    input.craftRequested = -1;
  }
}

function draw(ctx, state) {
  state.camera = computeCamera(state);
  renderWorld(ctx, state);
  renderHud(ctx, state);
  if (state.player.dead) {
    ctx.fillStyle = 'rgba(14,10,8,0.62)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.font = 'bold 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8c47a';
    ctx.fillText('THE FEN TAKES YOU', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 18);
    ctx.font = '20px Georgia, serif';
    ctx.fillStyle = '#f1e3c4';
    ctx.fillText(`You lasted ${state.dayNight.day} day${state.dayNight.day === 1 ? '' : 's'}. Press R to wake again.`, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 30);
  }
}

function boot() {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') ?? 1) || 1;
  const shot = params.get('shot');

  const state = createState(seed);
  state.terrain = createTerrainCache(state.world);

  if (shot && SHOT_NAMES.includes(shot)) {
    applyShotPreset(state, shot);
    refreshLedger(state);
    // One frame, synchronously, so a headless capture never races the loop.
    draw(ctx, state);
    window.__cinderfen = { ready: true, shot, state };
    return;
  }

  const selectSlot = (index) => {
    state.inventory.selected = index;
  };
  const toggleCrafting = () => {
    state.craftingOpen = !state.craftingOpen;
  };
  bindKeyboard(canvas, state.input, selectSlot, toggleCrafting);
  bindMouse(canvas, state.input);

  // A click on the crafting ledger crafts that row; anywhere else it is a swing.
  canvas.addEventListener('mousedown', (event) => {
    if (!state.craftingOpen || event.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (event.clientX - rect.left) * (canvas.width / rect.width);
    const my = (event.clientY - rect.top) * (canvas.height / rect.height);
    const x = VIEW_WIDTH - 302 - 18;
    const y = 128;
    const rowHeight = 70;
    if (mx > x && mx < x + 302 && my > y + 38) {
      const row = Math.floor((my - y - 38) / rowHeight);
      if (row >= 0 && row < state.recipes.length) state.input.craftRequested = row;
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyR' && state.player.dead) {
      const fresh = createState(seed);
      fresh.terrain = state.terrain;
      Object.assign(state, fresh);
      state.input = fresh.input;
    }
  });

  canvas.addEventListener('mousedown', () => state.audio.unlock());

  const STEP = 1 / 60;
  let last = performance.now();
  let carried = 0;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    // Fixed steps keep the simulation the same on a fast or a slow display.
    carried += elapsed;
    while (carried >= STEP) {
      simulate(state, STEP);
      carried -= STEP;
    }
    state.player.aimAngle = Math.atan2(
      state.input.mouseY - (state.player.y - 30 - state.camera.y),
      state.input.mouseX - (state.player.x - state.camera.x),
    );
    refreshLedger(state);
    draw(ctx, state);
    window.__cinderfen = { ready: true, state };
    requestAnimationFrame(frame);
  }
  state.camera = computeCamera(state);
  requestAnimationFrame(frame);
}

boot();
