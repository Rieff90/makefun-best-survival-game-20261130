// Cinderfen - drawing the world: a painted ground, layered trees, water, light and weather.
import { VIEW_WIDTH, VIEW_HEIGHT, WORLD_WIDTH, WORLD_HEIGHT, CAMP_X, CAMP_Y, PALETTE } from './config.js';
import { fbm2D } from './random.js';
import { sampleBiome, PONDS, isWaterAt } from './world.js';
import { NODE_DEFS } from './config.js';
import { isLit } from './building.js';
import { WEATHER_EFFECT } from './weather.js';

const TERRAIN_SCALE = 10;

function mixChannel(a, b, t) {
  return a + (b - a) * t;
}

function mixColor(c1, c2, t) {
  return [mixChannel(c1[0], c2[0], t), mixChannel(c1[1], c2[1], t), mixChannel(c1[2], c2[2], t)];
}

// The ground is painted once into an offscreen canvas, then scrolled. No tiles, no banding.
export function createTerrainCache(world) {
  const w = Math.ceil(WORLD_WIDTH / TERRAIN_SCALE);
  const h = Math.ceil(WORLD_HEIGHT / TERRAIN_SCALE);
  const small = document.createElement('canvas');
  small.width = w;
  small.height = h;
  const smallCtx = small.getContext('2d');
  const image = smallCtx.createImageData(w, h);
  const data = image.data;
  const seed = world.seed;

  const GLADE = [82, 99, 52];
  const MEADOW = [124, 105, 44];
  const RIDGE = [90, 84, 70];
  const FEN = [46, 68, 55];
  const PEAT_DARK = [34, 44, 38];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const wx = x * TERRAIN_SCALE;
      const wy = y * TERRAIN_SCALE;
      const biome = sampleBiome(wx, wy, seed);
      const meadow = fbm2D(wx * 0.006, wy * 0.006, seed + 31, 3);
      // Soft broad variation only: no per-pixel grain, which reads as TV static once enlarged.
      const broad = fbm2D(wx * 0.02, wy * 0.02, seed + 53, 2) * 0.2 - 0.1;
      let color;
      if (biome === 'fen') color = mixColor(FEN, PEAT_DARK, meadow);
      else if (biome === 'ridge') color = mixColor(RIDGE, [70, 64, 54], meadow * 0.7);
      else color = mixColor(GLADE, MEADOW, meadow * meadow * 1.3);
      const idx = (y * w + x) * 4;
      data[idx] = Math.max(0, Math.min(255, color[0] * (1 + broad)));
      data[idx + 1] = Math.max(0, Math.min(255, color[1] * (1 + broad)));
      data[idx + 2] = Math.max(0, Math.min(255, color[2] * (1 + broad)));
      data[idx + 3] = 255;
    }
  }
  smallCtx.putImageData(image, 0, 0);

  const full = document.createElement('canvas');
  full.width = WORLD_WIDTH;
  full.height = WORLD_HEIGHT;
  const fullCtx = full.getContext('2d');
  fullCtx.imageSmoothingEnabled = true;
  fullCtx.imageSmoothingQuality = 'high';
  fullCtx.drawImage(small, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Grass tufts are brushed on at full resolution, so the moss has real texture and not a pattern.
  let brushState = (seed * 131 + 5) >>> 0;
  const brush = () => {
    brushState = (brushState * 1664525 + 1013904223) >>> 0;
    return brushState / 4294967296;
  };
  fullCtx.lineCap = 'round';
  for (let i = 0; i < 2600; i++) {
    const gx = brush() * WORLD_WIDTH;
    const gy = brush() * WORLD_HEIGHT;
    if (isWaterAt(world, gx, gy)) continue;
    const biome = sampleBiome(gx, gy, seed);
    const tone = brush();
    fullCtx.strokeStyle = biome === 'fen'
      ? `rgba(${86 + tone * 30},${120 + tone * 30},${92 + tone * 20},0.5)`
      : biome === 'ridge'
        ? `rgba(${138 + tone * 30},${124 + tone * 24},${96 + tone * 20},0.42)`
        : `rgba(${150 + tone * 50},${166 + tone * 40},${84 + tone * 30},0.46)`;
    fullCtx.lineWidth = 1.2 + brush() * 1.2;
    const lean = (brush() - 0.5) * 7;
    const tall = 5 + brush() * 9;
    fullCtx.beginPath();
    fullCtx.moveTo(gx, gy);
    fullCtx.quadraticCurveTo(gx + lean * 0.4, gy - tall * 0.6, gx + lean, gy - tall);
    fullCtx.stroke();
  }

  // The old camp clearing: a disc of warm trodden earth in the middle of the world.
  const clearing = fullCtx.createRadialGradient(CAMP_X, CAMP_Y, 20, CAMP_X, CAMP_Y, 170);
  clearing.addColorStop(0, 'rgba(128,104,70,0.95)');
  clearing.addColorStop(0.55, 'rgba(104,88,60,0.7)');
  clearing.addColorStop(1, 'rgba(104,88,60,0)');
  fullCtx.fillStyle = clearing;
  fullCtx.beginPath();
  fullCtx.arc(CAMP_X, CAMP_Y, 170, 0, Math.PI * 2);
  fullCtx.fill();

  // Ponds: a dark bed, a lighter rim, a pale foam line at the shore.
  for (const pond of PONDS) {
    const bed = fullCtx.createRadialGradient(pond.x, pond.y, 10, pond.x, pond.y, Math.max(pond.rx, pond.ry));
    bed.addColorStop(0, '#1d2f38');
    bed.addColorStop(0.72, '#27444a');
    bed.addColorStop(0.9, '#3f6258');
    bed.addColorStop(1, 'rgba(90,112,84,0)');
    fullCtx.fillStyle = bed;
    fullCtx.beginPath();
    fullCtx.ellipse(pond.x, pond.y, pond.rx * 1.08, pond.ry * 1.08, 0, 0, Math.PI * 2);
    fullCtx.fill();
    fullCtx.strokeStyle = 'rgba(214,226,204,0.38)';
    fullCtx.lineWidth = 3;
    fullCtx.beginPath();
    fullCtx.ellipse(pond.x, pond.y, pond.rx * 0.98, pond.ry * 0.98, 0, 0, Math.PI * 2);
    fullCtx.stroke();
    fullCtx.strokeStyle = 'rgba(20,32,30,0.5)';
    fullCtx.lineWidth = 5;
    fullCtx.beginPath();
    fullCtx.ellipse(pond.x, pond.y, pond.rx * 0.9, pond.ry * 0.9, 0, 0, Math.PI * 2);
    fullCtx.stroke();
  }

  return full;
}

// The camera follows the ranger but looks ahead toward the mouse, so danger is seen early.
// A fixed scene (a screenshot preset) pins the camera itself, and this leaves it there.
export function computeCamera(state) {
  if (state.cameraPinned) return state.camera;
  const player = state.player;
  const lookX = (state.input.mouseX / VIEW_WIDTH - 0.5) * 150;
  const lookY = (state.input.mouseY / VIEW_HEIGHT - 0.5) * 110;
  let x = player.x + lookX - VIEW_WIDTH / 2;
  let y = player.y + lookY - VIEW_HEIGHT / 2;
  x = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, x));
  y = Math.max(0, Math.min(WORLD_HEIGHT - VIEW_HEIGHT, y));
  if (state.shake > 0) {
    x += (Math.random() - 0.5) * state.shake * 2;
    y += (Math.random() - 0.5) * state.shake * 2;
  }
  return { x, y };
}

function drawShadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(12,10,8,0.38)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Something lying on the ground, waiting to be picked up: a small stack, drawn large enough to name at a glance.
function drawDrop(ctx, drop, time) {
  const bob = Math.sin(time * 4 + drop.bobPhase) * 2;
  const x = drop.x;
  const y = drop.y + bob;
  drawShadow(ctx, x, drop.y + 8, 15, 6);
  // A soft pale halo marks it as takeable.
  ctx.fillStyle = 'rgba(255,236,190,0.16)';
  ctx.beginPath();
  ctx.ellipse(x, drop.y + 2, 21, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  if (drop.itemId === 'timber') {
    // A stack of three logs with pale cut ends.
    ctx.fillStyle = '#7d5128';
    ctx.fillRect(x - 16, y + 1, 32, 8);
    ctx.fillRect(x - 14, y - 7, 28, 8);
    ctx.fillStyle = '#a06c36';
    ctx.fillRect(x - 12, y - 15, 24, 8);
    ctx.fillStyle = '#ecd6aa';
    ctx.beginPath();
    ctx.ellipse(x + 16, y + 5, 3.4, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 14, y - 3, 3, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 12, y - 11, 3, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5c3a1c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 5);
    ctx.lineTo(x + 8, y + 5);
    ctx.moveTo(x - 8, y - 3);
    ctx.lineTo(x + 9, y - 3);
    ctx.stroke();
  } else if (drop.itemId === 'flint') {
    ctx.fillStyle = '#8794a0';
    ctx.beginPath();
    ctx.moveTo(x - 13, y + 6);
    ctx.lineTo(x - 8, y - 12);
    ctx.lineTo(x + 10, y - 9);
    ctx.lineTo(x + 14, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dbe7ef';
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 12);
    ctx.lineTo(x + 1, y - 3);
    ctx.lineTo(x + 10, y - 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b9c8d3';
    ctx.beginPath();
    ctx.moveTo(x + 1, y - 3);
    ctx.lineTo(x + 14, y + 6);
    ctx.lineTo(x - 13, y + 6);
    ctx.closePath();
    ctx.fill();
  } else if (drop.itemId === 'berries') {
    ctx.fillStyle = '#5f8a3f';
    ctx.beginPath();
    ctx.ellipse(x + 3, y - 12, 11, 5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    for (const [bx, by, color] of [[-7, 2, '#c62f66'], [2, 6, '#8e1c4a'], [8, -3, '#e0447f'], [-2, -4, '#a8224f']]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + bx, y + by, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Meat, raw or roasted, on the bone.
    ctx.fillStyle = drop.itemId === 'roast_meat' ? '#8a4a2a' : '#b8434a';
    ctx.beginPath();
    ctx.ellipse(x - 2, y - 2, 11, 8, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = drop.itemId === 'roast_meat' ? '#c98a5a' : '#e8a4a4';
    ctx.beginPath();
    ctx.ellipse(x - 4, y - 4, 5, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f3ead6';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 7);
    ctx.lineTo(x + 14, y - 13);
    ctx.stroke();
  }
}

function drawNode(ctx, node, time) {
  if (node.harvested) return;
  const def = NODE_DEFS[node.kind];
  const sway = Math.sin(time * 1.3 + node.swayPhase) * 2.2;
  const s = node.scale;
  if (node.kind === 'flintcrag') {
    drawShadow(ctx, node.x + 4, node.y + 8, 22 * s, 9 * s);
    ctx.fillStyle = '#6b6a66';
    ctx.beginPath();
    ctx.moveTo(node.x - 22 * s, node.y + 8);
    ctx.lineTo(node.x - 14 * s, node.y - 16 * s);
    ctx.lineTo(node.x + 4 * s, node.y - 24 * s);
    ctx.lineTo(node.x + 22 * s, node.y - 8 * s);
    ctx.lineTo(node.x + 18 * s, node.y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8d8c86';
    ctx.beginPath();
    ctx.moveTo(node.x - 14 * s, node.y - 16 * s);
    ctx.lineTo(node.x + 4 * s, node.y - 24 * s);
    ctx.lineTo(node.x + 6 * s, node.y - 6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#cfe0ea';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(node.x - 6 * s, node.y - 14 * s);
    ctx.lineTo(node.x + 2 * s, node.y - 2 * s);
    ctx.lineTo(node.x + 12 * s, node.y + 2 * s);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(node.x - 6 * s, node.y - 14 * s);
    ctx.lineTo(node.x + 2 * s, node.y - 2 * s);
    ctx.stroke();
  } else if (node.kind === 'berrybush') {
    drawShadow(ctx, node.x, node.y + 8, 18 * s, 7 * s);
    ctx.fillStyle = '#3f5a2c';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(node.x - 9 * s + i * 9 * s, node.y + (i % 2) * -3, 10 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#b2265a';
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + node.swayPhase;
      ctx.beginPath();
      ctx.arc(node.x + Math.cos(a) * 11 * s + sway * 0.3, node.y - 2 + Math.sin(a) * 6 * s, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const ironpine = node.kind === 'ironpine';
    const height = (ironpine ? 92 : 66) * s;
    const trunkW = (ironpine ? 11 : 7) * s;
    drawShadow(ctx, node.x + 10, node.y + 6, 34 * s, 12 * s);
    ctx.fillStyle = ironpine ? '#4a3324' : '#d8d2c2';
    ctx.fillRect(node.x - trunkW / 2, node.y - height * 0.55, trunkW, height * 0.62);
    if (!ironpine) {
      ctx.fillStyle = '#2b2622';
      for (let i = 0; i < 4; i++) ctx.fillRect(node.x - trunkW / 2 + 1, node.y - height * 0.5 + i * 9, trunkW - 2, 1.6);
    }
    // Ironpine keeps dark needles; birch carries a round amber crown of fallen-gold coins.
    if (ironpine) {
      for (let i = 0; i < 4; i++) {
        const ly = node.y - height * 0.5 - i * height * 0.16 + sway * (i / 4);
        const lw = 42 * s * (1 - i * 0.17);
        ctx.fillStyle = ['#1f3a2c', '#274a36', '#2f5a40', '#376a49'][i];
        ctx.beginPath();
        ctx.moveTo(node.x - lw / 2 + sway * 0.2, ly + 12 * s);
        ctx.quadraticCurveTo(node.x - lw * 0.2, ly - 16 * s, node.x + sway, ly - 26 * s);
        ctx.quadraticCurveTo(node.x + lw * 0.2, ly - 16 * s, node.x + lw / 2 + sway * 0.2, ly + 12 * s);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,214,150,0.10)';
      ctx.beginPath();
      ctx.ellipse(node.x - 8 * s + sway, node.y - height * 0.72, 10 * s, 16 * s, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // A birch: a pale-gold crown of loose leaf clusters, lighter and airier than the ironpine.
      const crownY = node.y - height * 0.8;
      const crown = [['#c98a2e', 0, 2, 25, 19], ['#e0a844', -10, -8, 17, 13], ['#eab85a', 11, -6, 15, 12], ['#d99a36', 1, 11, 19, 11], ['#f0c86e', 3, -13, 11, 8]];
      for (const [color, ox, oy, rx, ry] of crown) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(node.x + ox * s + sway, crownY + oy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Loose leaf coins drifting at the crown's edge, so it reads as foliage in the wind.
      ctx.fillStyle = 'rgba(246,204,112,0.85)';
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + node.swayPhase;
        ctx.beginPath();
        ctx.ellipse(node.x + Math.cos(a) * 27 * s + sway * 1.4, crownY + Math.sin(a) * 18 * s, 4 * s, 2.2 * s, a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawProp(ctx, prop, time) {
  const s = prop.scale;
  const sway = Math.sin(time * 1.9 + prop.swayPhase) * 1.5;
  const dir = prop.flip ? -1 : 1;
  if (prop.kind === 'fern') {
    ctx.strokeStyle = '#5f8a3f';
    ctx.lineWidth = 1.8;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(prop.x, prop.y);
      ctx.quadraticCurveTo(prop.x + i * 5 * s * dir + sway, prop.y - 10 * s, prop.x + i * 7 * s * dir + sway, prop.y - 17 * s);
      ctx.stroke();
    }
  } else if (prop.kind === 'pebble') {
    ctx.fillStyle = '#7b7466';
    ctx.beginPath();
    ctx.ellipse(prop.x, prop.y, 5 * s, 3.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.ellipse(prop.x - 1.4 * s, prop.y - 1 * s, 2 * s, 1.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#d9c7a0';
    ctx.fillRect(prop.x - 1.2 * s, prop.y - 6 * s, 2.4 * s, 6 * s);
    ctx.fillStyle = '#a8432f';
    ctx.beginPath();
    ctx.arc(prop.x, prop.y - 7 * s, 4.2 * s, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f3e6cf';
    ctx.beginPath();
    ctx.arc(prop.x - 1.4 * s, prop.y - 8.4 * s, 0.9 * s, 0, Math.PI * 2);
    ctx.arc(prop.x + 1.8 * s, prop.y - 7.6 * s, 0.8 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

// A stump is drawn large enough to read as a cut trunk at a glance, even shrunk to a thumbnail.
function drawStump(ctx, stump) {
  ctx.fillStyle = 'rgba(12,10,8,0.38)';
  ctx.beginPath();
  ctx.ellipse(stump.x + 6, stump.y + 7, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // The cut trunk: a dark bark side and a wide pale cut face with its rings.
  ctx.fillStyle = '#4a3324';
  ctx.fillRect(stump.x - 16, stump.y - 14, 32, 20);
  ctx.fillStyle = '#5c4030';
  ctx.fillRect(stump.x - 16, stump.y - 14, 9, 20);
  ctx.fillStyle = '#d2ad74';
  ctx.beginPath();
  ctx.ellipse(stump.x, stump.y - 14, 17, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9a7444';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(stump.x, stump.y - 14, 10, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(stump.x, stump.y - 14, 4.5, 2.2, 0, 0, Math.PI * 2);
  ctx.stroke();
  // A few pale chips on the ground, where the axe went in.
  ctx.fillStyle = '#e2c894';
  ctx.fillRect(stump.x + 20, stump.y + 2, 5, 2.5);
  ctx.fillRect(stump.x - 26, stump.y + 4, 4, 2);
  ctx.fillRect(stump.x + 12, stump.y + 8, 3.5, 2);
}

function drawStructure(ctx, structure, time) {
  const flicker = Math.sin(time * 11 + structure.flicker) * 0.08 + 1;
  if (structure.kind === 'palisade') {
    drawShadow(ctx, structure.x, structure.y + 14, 26, 9);
    for (let i = -1; i <= 1; i++) {
      const px = structure.x + i * 13;
      ctx.fillStyle = i === 0 ? '#6b4a2b' : '#553a22';
      ctx.beginPath();
      ctx.moveTo(px - 6, structure.y + 16);
      ctx.lineTo(px - 6, structure.y - 30);
      ctx.lineTo(px, structure.y - 42);
      ctx.lineTo(px + 6, structure.y - 30);
      ctx.lineTo(px + 6, structure.y + 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c9a46a';
      ctx.beginPath();
      ctx.moveTo(px - 6, structure.y - 30);
      ctx.lineTo(px, structure.y - 42);
      ctx.lineTo(px + 6, structure.y - 30);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#3a2818';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(structure.x - 20, structure.y - 8);
    ctx.lineTo(structure.x + 20, structure.y - 14);
    ctx.stroke();
    // Thorn tips: the reason beasts do not like biting it.
    ctx.strokeStyle = '#e8c47a';
    ctx.lineWidth = 1.6;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(structure.x + i * 13 + 6, structure.y - 18);
      ctx.lineTo(structure.x + i * 13 + 12, structure.y - 22);
      ctx.stroke();
    }
  } else if (structure.kind === 'shelter') {
    drawShadow(ctx, structure.x, structure.y + 20, 44, 12);
    ctx.fillStyle = '#7d6a4a';
    ctx.beginPath();
    ctx.moveTo(structure.x - 46, structure.y + 18);
    ctx.lineTo(structure.x - 12, structure.y - 40);
    ctx.lineTo(structure.x + 46, structure.y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#94805a';
    ctx.beginPath();
    ctx.moveTo(structure.x - 46, structure.y + 18);
    ctx.lineTo(structure.x - 12, structure.y - 40);
    ctx.lineTo(structure.x - 4, structure.y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3f3222';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(structure.x - 50, structure.y + 20);
    ctx.lineTo(structure.x - 12, structure.y - 44);
    ctx.lineTo(structure.x + 50, structure.y + 20);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60,48,32,0.55)';
    ctx.lineWidth = 1.4;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(structure.x - 46 + i * 24, structure.y + 16);
      ctx.lineTo(structure.x - 12 + i * 15, structure.y - 36 + i * 13);
      ctx.stroke();
    }
  } else {
    // Fire: a stone ring, logs, and a flame that is never twice the same shape.
    const big = structure.kind === 'hearthfire';
    const r = big ? 24 : 16;
    drawShadow(ctx, structure.x, structure.y + 6, r + 4, r * 0.5);
    ctx.fillStyle = '#5c5750';
    for (let i = 0; i < (big ? 8 : 6); i++) {
      const a = (i / (big ? 8 : 6)) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(structure.x + Math.cos(a) * r, structure.y + Math.sin(a) * r * 0.62, 6, 4.4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    if (isLit(structure)) {
      ctx.fillStyle = '#3a2818';
      ctx.save();
      ctx.translate(structure.x, structure.y);
      ctx.rotate(0.5);
      ctx.fillRect(-12, -3, 24, 6);
      ctx.rotate(-1);
      ctx.fillRect(-12, -3, 24, 6);
      ctx.restore();
      for (let i = 0; i < 3; i++) {
        const h = (big ? [44, 34, 24] : [30, 24, 16])[i] * flicker;
        const w = (big ? [16, 12, 8] : [11, 8, 5])[i];
        ctx.fillStyle = ['#e0581c', '#f6902a', '#ffd56a'][i];
        ctx.beginPath();
        ctx.moveTo(structure.x - w, structure.y - 2);
        ctx.quadraticCurveTo(structure.x - w * 0.6 + swayOf(time, structure, i), structure.y - h * 0.6, structure.x + swayOf(time, structure, i + 3), structure.y - h);
        ctx.quadraticCurveTo(structure.x + w * 0.6 + swayOf(time, structure, i + 6), structure.y - h * 0.6, structure.x + w, structure.y - 2);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#2a2420';
      ctx.beginPath();
      ctx.ellipse(structure.x, structure.y - 2, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function swayOf(time, structure, offset) {
  return Math.sin(time * (7 + offset * 0.7) + structure.flicker + offset) * 3;
}

function drawCreature(ctx, creature, time) {
  if (creature.dead) return;
  const def = creature.kind;
  const bob = Math.sin(creature.walkPhase) * 2;
  const crouch = creature.state === 'windup' ? 5 : 0;
  const x = creature.x;
  const y = creature.y + crouch;
  const f = creature.facing;
  drawShadow(ctx, x, creature.y + 12, 22, 8);

  // The lunge telegraph: a dashed red wedge from beast to player.
  if (creature.state === 'windup') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,70,70,0.85)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x + f * 76, y - 6);
    ctx.stroke();
    ctx.restore();
  }

  if (def === 'briarhound') {
    // A lean, long-bodied wolf: rust fur, a thorn mane, a low loping stance.
    const fur = creature.hitFlash > 0 ? '#f6ead2' :'#a4602c';
    const furDark = creature.hitFlash > 0 ? '#f6ead2' :'#74401c';
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(x, y - 18 + bob, 25, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // A ridge of darker fur along the back
    ctx.fillStyle = furDark;
    ctx.beginPath();
    ctx.ellipse(x - f * 2, y - 24 + bob, 19, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs, long and thin
    ctx.strokeStyle = furDark;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    const stride = Math.sin(creature.walkPhase) * 5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + side * 15, y - 12);
      ctx.lineTo(x + side * 15 + stride, y + 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + side * 8, y - 12);
      ctx.lineTo(x + side * 8 - stride, y + 12);
      ctx.stroke();
    }
    // Tail
    ctx.strokeStyle = fur;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - f * 24, y - 20 + bob);
    ctx.quadraticCurveTo(x - f * 36, y - 26 + bob, x - f * 40, y - 34 + bob);
    ctx.stroke();
    // Head, held low and forward
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(x + f * 25, y - 20 + bob, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    ctx.fillStyle = furDark;
    for (const ear of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + f * 18 + ear * 4, y - 27 + bob);
      ctx.lineTo(x + f * 16 + ear * 7, y - 38 + bob);
      ctx.lineTo(x + f * 22 + ear * 5, y - 28 + bob);
      ctx.closePath();
      ctx.fill();
    }
    // Snout and fang
    ctx.fillStyle = furDark;
    ctx.beginPath();
    ctx.moveTo(x + f * 33, y - 23 + bob);
    ctx.lineTo(x + f * 44, y - 18 + bob);
    ctx.lineTo(x + f * 33, y - 14 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff6e4';
    ctx.beginPath();
    ctx.moveTo(x + f * 34, y - 17 + bob);
    ctx.lineTo(x + f * 36, y - 10 + bob);
    ctx.lineTo(x + f * 38, y - 17 + bob);
    ctx.closePath();
    ctx.fill();
    // Thorn mane: dark briars growing out of the neck
    ctx.strokeStyle = creature.hitFlash > 0 ? '#f6ead2' :'#3b2414';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x + f * (4 + i * 3), y - 26 + bob);
      ctx.lineTo(x + f * (0 + i * 3), y - 38 - (i % 2) * 4 + bob);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd86a';
    ctx.beginPath();
    ctx.arc(x + f * 28, y - 23 + bob, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (def === 'hollow_stalker') {
    ctx.fillStyle = creature.hitFlash > 0 ? '#f6ead2' :'#1c1a22';
    ctx.beginPath();
    ctx.ellipse(x, y - 22 + bob, 15, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    // Long thin legs
    ctx.strokeStyle = creature.hitFlash > 0 ? '#f6ead2' :'#15131a';
    ctx.lineWidth = 4;
    for (let i = -1; i <= 1; i += 2) {
      ctx.beginPath();
      ctx.moveTo(x + i * 8, y - 10);
      ctx.lineTo(x + i * 14 - f * 4, y + 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + i * 4, y - 8);
      ctx.lineTo(x + i * 7 + f * 5, y + 12);
      ctx.stroke();
    }
    // Antlers
    ctx.strokeStyle = creature.hitFlash > 0 ? '#f6ead2' :'#b9a98c';
    ctx.lineWidth = 2.4;
    for (let i = -1; i <= 1; i += 2) {
      ctx.beginPath();
      ctx.moveTo(x + i * 5, y - 40 + bob);
      ctx.lineTo(x + i * 16, y - 58 + bob);
      ctx.lineTo(x + i * 22, y - 66 + bob);
      ctx.moveTo(x + i * 12, y - 53 + bob);
      ctx.lineTo(x + i * 24, y - 56 + bob);
      ctx.stroke();
    }
    // Glowing eyes
    ctx.fillStyle = `rgba(255,159,46,${creature.eyeGlow})`;
    ctx.beginPath();
    ctx.arc(x + f * 5, y - 30 + bob, 3, 0, Math.PI * 2);
    ctx.arc(x + f * 11, y - 30 + bob, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,159,46,0.22)';
    ctx.beginPath();
    ctx.arc(x + f * 8, y - 30 + bob, 11, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Tuskboar
    ctx.fillStyle = creature.hitFlash > 0 ? '#f6ead2' :'#5a4a3a';
    ctx.beginPath();
    ctx.ellipse(x, y - 16 + bob, 26, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = creature.hitFlash > 0 ? '#f6ead2' :'#40342a';
    for (let i = -1; i <= 1; i += 2) {
      ctx.fillRect(x + i * 15 - 4, y - 8 + bob, 8, 20);
      ctx.fillRect(x + i * 20 - 4, y - 8 - bob, 8, 20);
    }
    ctx.fillStyle = creature.hitFlash > 0 ? '#f6ead2' :'#6b5844';
    ctx.beginPath();
    ctx.ellipse(x + f * 24, y - 18 + bob, 15, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Snout
    ctx.fillStyle = '#8c7460';
    ctx.beginPath();
    ctx.ellipse(x + f * 36, y - 14 + bob, 7, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ivory tusks, curved upward
    ctx.strokeStyle = '#f3ead6';
    ctx.lineWidth = 3.4;
    for (let i = -1; i <= 1; i += 2) {
      ctx.beginPath();
      ctx.moveTo(x + f * 30, y - 10 + i * 4 + bob);
      ctx.quadraticCurveTo(x + f * 44, y - 10 + i * 4, x + f * 44, y - 26 + i * 3 + bob);
      ctx.stroke();
    }
    // Bristle back
    ctx.strokeStyle = '#2e2620';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 16 + i * 6, y - 30 + bob);
      ctx.lineTo(x - 18 + i * 6, y - 38 + bob);
      ctx.stroke();
    }
    ctx.fillStyle = '#1c1512';
    ctx.beginPath();
    ctx.arc(x + f * 30, y - 22 + bob, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, state, time) {
  const player = state.player;
  const bob = player.moving ? Math.abs(Math.sin(player.walkPhase)) * 3 : 0;
  const x = player.x;
  const y = player.y - bob;
  const f = player.facing;
  drawShadow(ctx, player.x, player.y + 4, 17, 7);

  // A faint ring on the ground marks the ranger, so the eye finds them in a crowd.
  ctx.strokeStyle = 'rgba(232,196,122,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 4, 19, 8, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Cloak: a deep moss-green triangle that sways with the step.
  ctx.fillStyle = player.hurtFlash > 0 ? '#ffffff' : '#2f5a40';
  ctx.beginPath();
  ctx.moveTo(x - 15, y + 2);
  ctx.quadraticCurveTo(x - 13, y - 34, x, y - 46);
  ctx.quadraticCurveTo(x + 13, y - 34, x + 15, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = player.hurtFlash > 0 ? '#ffffff' : '#3f7a54';
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 2);
  ctx.quadraticCurveTo(x - 8, y - 30, x + f * 2, y - 42);
  ctx.lineTo(x + f * 4, y + 2);
  ctx.closePath();
  ctx.fill();

  // Hood and face
  ctx.fillStyle = player.hurtFlash > 0 ? '#ffffff' : '#2f5a40';
  ctx.beginPath();
  ctx.arc(x, y - 50, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.hurtFlash > 0 ? '#ffffff' : '#e6c9a4';
  ctx.beginPath();
  ctx.arc(x + f * 3, y - 49, 6.4, 0, Math.PI * 2);
  ctx.fill();

  // Boots
  ctx.fillStyle = '#3a2818';
  const step = player.moving ? Math.sin(player.walkPhase) * 5 : 0;
  ctx.fillRect(x - 9 + step, y - 2, 8, 8);
  ctx.fillRect(x + 2 - step, y - 2, 8, 8);

  // Arm and what it holds, aimed at the mouse.
  const aim = player.aimAngle;
  const handX = x + Math.cos(aim) * 16;
  const handY = y - 30 + Math.sin(aim) * 16;
  ctx.strokeStyle = player.hurtFlash > 0 ? '#ffffff' : '#2a4a36';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, y - 32);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  const held = state.inventory.slots[state.inventory.selected];
  if (held.itemId === 'spear') {
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(aim);
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(40, 0);
    ctx.stroke();
    ctx.fillStyle = '#cfe0ea';
    ctx.beginPath();
    ctx.moveTo(40, -5);
    ctx.lineTo(56, 0);
    ctx.lineTo(40, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (held.itemId === 'torch') {
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(aim + Math.PI / 2);
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, -18);
    ctx.stroke();
    const fl = 1 + Math.sin(time * 13) * 0.14;
    ctx.fillStyle = '#f6902a';
    ctx.beginPath();
    ctx.ellipse(0, -24, 6 * fl, 10 * fl, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.ellipse(0, -22, 3, 5.5 * fl, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ---- compositor: the light pass, the weather pass, and the one call that draws a frame ----

let lightCanvas = null;

function lightingPass(ctx, state) {
  const stormDark = WEATHER_EFFECT[state.weather.kind]?.dark ?? 0;
  const flash = state.weather.lightningFlash;
  const totalDark = Math.min(0.84, state.dayNight.darkness + stormDark - flash * 0.5);
  if (totalDark <= 0.05) return;
  if (!lightCanvas) lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW_WIDTH;
  lightCanvas.height = VIEW_HEIGHT;
  const lctx = lightCanvas.getContext('2d');
  const camera = state.camera;

  lctx.fillStyle = `rgba(9,13,32,${totalDark})`;
  lctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Carve a soft hole around each fire, so the night has shape.
  lctx.globalCompositeOperation = 'destination-out';
  for (const structure of state.structures) {
    if (!isLit(structure)) continue;
    const radius = structure.kind === 'hearthfire' ? 270 : 210;
    const sx = structure.x - camera.x;
    const sy = structure.y - camera.y;
    const glow = lctx.createRadialGradient(sx, sy, 10, sx, sy, radius);
    glow.addColorStop(0, 'rgba(0,0,0,1)');
    glow.addColorStop(0.5, 'rgba(0,0,0,0.75)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = glow;
    lctx.beginPath();
    lctx.arc(sx, sy, radius, 0, Math.PI * 2);
    lctx.fill();
  }

  // A carried torch lights the ground under the ranger.
  const held = state.inventory.slots[state.inventory.selected];
  const carriesTorch = state.inventory.slots.some((slot) => slot.itemId === 'torch' && slot.count > 0);
  if (carriesTorch) {
    const px = state.player.x - camera.x;
    const py = state.player.y - camera.y;
    const radius = held.itemId === 'torch' ? 195 : 130;
    const glow = lctx.createRadialGradient(px, py, 8, px, py, radius);
    glow.addColorStop(0, 'rgba(0,0,0,0.95)');
    glow.addColorStop(0.55, 'rgba(0,0,0,0.6)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = glow;
    lctx.beginPath();
    lctx.arc(px, py, radius, 0, Math.PI * 2);
    lctx.fill();
  }

  lctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, 0, 0);

  // Warm bloom over every flame, laid on top of the darkness.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const structure of state.structures) {
    if (!isLit(structure)) continue;
    const radius = structure.kind === 'hearthfire' ? 150 : 110;
    const sx = structure.x - camera.x;
    const sy = structure.y - camera.y;
    const bloom = ctx.createRadialGradient(sx, sy, 4, sx, sy, radius);
    bloom.addColorStop(0, 'rgba(255,148,48,0.30)');
    bloom.addColorStop(1, 'rgba(255,148,48,0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function weatherPass(ctx, state) {
  const weather = state.weather;
  if (weather.kind === 'RAIN' || weather.kind === 'STORM') {
    ctx.save();
    ctx.strokeStyle = 'rgba(196,214,232,0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const drop of weather.rain) {
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - weather.windX * 0.022, drop.y - drop.length);
    }
    ctx.stroke();
    ctx.restore();
  }
  if (weather.kind !== 'CLEAR') {
    ctx.save();
    for (const leaf of weather.leaves) {
      ctx.fillStyle = `hsl(${leaf.hue} 62% 42%)`;
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.drift);
      ctx.beginPath();
      ctx.ellipse(0, 0, leaf.size, leaf.size * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  if (weather.lightningFlash > 0.02) {
    ctx.fillStyle = `rgba(226,234,255,${weather.lightningFlash * 0.55})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
}

function worldToScreen(state, x, y) {
  return { x: x - state.camera.x, y: y - state.camera.y };
}

function visible(state, x, y, margin = 90) {
  const p = worldToScreen(state, x, y);
  return p.x > -margin && p.x < VIEW_WIDTH + margin && p.y > -margin - 40 && p.y < VIEW_HEIGHT + margin;
}

// Everything behind the actors: ground, shadows, stumps, then everything that stands on it, tallest last.
function paintWorld(ctx, state, time) {
  const camera = state.camera;
  ctx.drawImage(state.terrain, -camera.x, -camera.y);

  // Everything that grows or lies on the ground is drawn in world coordinates inside one camera translation,
  // so a tree stands where the world says it does, and not 770px to the left of its own shadow.
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  for (const stump of state.world.stumps) {
    if (visible(state, stump.x, stump.y)) drawStump(ctx, stump);
  }
  for (const prop of state.world.props) {
    if (visible(state, prop.x, prop.y, 40)) drawProp(ctx, prop, time);
  }
  for (const drop of state.world.drops) {
    if (visible(state, drop.x, drop.y, 40)) drawDrop(ctx, drop, time);
  }

  for (const node of state.world.nodes) {
    if (!node.harvested && visible(state, node.x, node.y, 110)) drawNode(ctx, node, time);
  }
  ctx.restore();

  // Actors and structures are sorted by their feet, so nearer things overlap farther ones.
  const layer = [];
  for (const structure of state.structures) layer.push({ y: structure.y, kind: 'structure', ref: structure });
  for (const creature of state.creatures) if (!creature.dead && visible(state, creature.x, creature.y)) layer.push({ y: creature.y, kind: 'creature', ref: creature });
  layer.push({ y: state.player.y, kind: 'player', ref: state.player });
  layer.sort((a, b) => a.y - b.y);
  for (const item of layer) {
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    if (item.kind === 'structure') drawStructure(ctx, item.ref, time);
    else if (item.kind === 'creature') drawCreature(ctx, item.ref, time);
    else drawPlayer(ctx, state, time);
    ctx.restore();
  }
}

function paintEffects(ctx, state) {
  const camera = state.camera;
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;

  // The spear arc, shown for the instant the swing lands.
  const player = state.player;
  if (player.swingTimer > 0.14) {
    const reach = 74;
    ctx.strokeStyle = 'rgba(255,245,220,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y - 22, reach, player.aimAngle - 0.62, player.aimAngle + 0.62);
    ctx.stroke();
  }

  for (const popup of state.popups) {
    ctx.globalAlpha = Math.min(1, popup.life * 2);
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,16,12,0.9)';
    ctx.strokeText(popup.text, popup.x, popup.y);
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// One frame: world, darkness and firelight, weather, sparks and numbers.
export function renderWorld(ctx, state) {
  const time = state.time;
  ctx.fillStyle = '#141210';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  paintWorld(ctx, state, time);
  paintEffects(ctx, state);
  lightingPass(ctx, state);
  weatherPass(ctx, state);
}
