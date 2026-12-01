// Cinderfen - the HUD: carved wood, hammered brass, and three bars that say whether the ranger lives.
import { VIEW_WIDTH, VIEW_HEIGHT, ITEM_DEFS, HOTBAR_ORDER, PALETTE } from './config.js';
import { STRUCTURE_DEFS } from './building.js';
import { phaseLabel } from './daynight.js';
import { PONDS } from './world.js';
import { WORLD_WIDTH, WORLD_HEIGHT } from './config.js';

const FONT = 'Georgia, serif';
const PANEL_FILL = 'rgba(34,24,17,0.90)';

function panel(ctx, x, y, width, height) {
  ctx.fillStyle = PANEL_FILL;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x + 1.25, y + 1.25, width - 2.5, height - 2.5);
  // Corner rivets
  ctx.fillStyle = PALETTE.brassLight;
  for (const [rx, ry] of [[x + 6, y + 6], [x + width - 6, y + 6], [x + 6, y + height - 6], [x + width - 6, y + height - 6]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function outlinedText(ctx, text, x, y, fill, size, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size * 0.18);
  ctx.strokeStyle = 'rgba(20,15,11,0.92)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

// One bar: a label above, a filled trough, and the number inside its right end.
function vitalsBar(ctx, x, y, width, label, value, color) {
  const height = 22;
  ctx.fillStyle = 'rgba(14,10,8,0.85)';
  ctx.fillRect(x, y, width, height);
  const filled = Math.max(0, Math.min(1, value / 100)) * (width - 4);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, filled, height - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x + 2, y + 2, filled, 5);
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, width, height);
  outlinedText(ctx, label, x + 6, y + height / 2 + 1, '#fff6e0', 12.5);
  outlinedText(ctx, String(Math.max(0, Math.round(value))), x + width - 7, y + height / 2 + 1, '#fff6e0', 15, 'right');
}

// Each item gets a small hand-drawn icon rather than a coloured square.
function drawItemIcon(ctx, itemId, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (itemId === 'spear') {
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-15, 12);
    ctx.lineTo(12, -12);
    ctx.stroke();
    ctx.fillStyle = '#dfeaf2';
    ctx.beginPath();
    ctx.moveTo(10, -15);
    ctx.lineTo(19, -19);
    ctx.lineTo(15, -10);
    ctx.closePath();
    ctx.fill();
  } else if (itemId === 'torch') {
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-2, 15);
    ctx.lineTo(2, -5);
    ctx.stroke();
    ctx.fillStyle = '#f6902a';
    ctx.beginPath();
    ctx.ellipse(2, -11, 7, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.ellipse(2, -9, 3.2, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'timber') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-16, 2, 32, 10);
    ctx.fillStyle = '#b07a3c';
    ctx.fillRect(-12, -9, 26, 11);
    ctx.fillStyle = '#e8d2a6';
    ctx.fillRect(12, 2, 4, 10);
    ctx.strokeStyle = '#6b4420';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(14, 7, 2, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (itemId === 'flint') {
    ctx.fillStyle = '#a7b4bf';
    ctx.beginPath();
    ctx.moveTo(-14, 10);
    ctx.lineTo(-8, -12);
    ctx.lineTo(10, -8);
    ctx.lineTo(14, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e9f1f7';
    ctx.beginPath();
    ctx.moveTo(-8, -12);
    ctx.lineTo(2, -2);
    ctx.lineTo(10, -8);
    ctx.closePath();
    ctx.fill();
  } else if (itemId === 'berries') {
    ctx.fillStyle = '#5f8a3f';
    ctx.beginPath();
    ctx.ellipse(4, -10, 8, 4, -0.5, 0, Math.PI * 2);
    ctx.fill();
    for (const [bx, by, color] of [[-6, 4, '#b2265a'], [4, 8, '#8e1c4a'], [8, -1, '#c62f66']]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (itemId === 'raw_meat' || itemId === 'roast_meat') {
    ctx.fillStyle = itemId === 'raw_meat' ? '#c2505a' : '#8a4a2a';
    ctx.beginPath();
    ctx.ellipse(-1, 0, 14, 10, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = itemId === 'raw_meat' ? '#e8a4a4' : '#c98a5a';
    ctx.beginPath();
    ctx.ellipse(-3, -2, 6, 3.4, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f3ead6';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(10, -8);
    ctx.lineTo(16, -13);
    ctx.stroke();
  } else if (itemId === 'palisade') {
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = i === 0 ? '#7d5833' : '#5f4327';
      ctx.beginPath();
      ctx.moveTo(i * 11 - 5, 14);
      ctx.lineTo(i * 11 - 5, -8);
      ctx.lineTo(i * 11, -16);
      ctx.lineTo(i * 11 + 5, -8);
      ctx.lineTo(i * 11 + 5, 14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#3a2818';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-17, 2);
    ctx.lineTo(17, -2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawVitals(ctx, state) {
  const player = state.player;
  const x = 18;
  const y = 16;
  // Three bars with room above and below each, so no label or number touches a panel edge.
  panel(ctx, x, y, 282, 112);
  vitalsBar(ctx, x + 14, y + 16, 254, 'HEALTH', player.health, PALETTE.health);
  vitalsBar(ctx, x + 14, y + 45, 254, 'HUNGER', player.hunger, PALETTE.hunger);
  vitalsBar(ctx, x + 14, y + 74, 254, 'WARMTH', player.warmth, PALETTE.warmth);
}

function drawAstrolabe(ctx, state) {
  const width = 304;
  const height = 62;
  const x = (VIEW_WIDTH - width) / 2;
  const y = 16;
  panel(ctx, x, y, width, height);

  const night = state.dayNight.phase === 'night';
  const cx = x + 34;
  const cy = y + height / 2;
  ctx.strokeStyle = PALETTE.brassLight;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 19, 0, Math.PI * 2);
  ctx.stroke();
  if (night) {
    ctx.fillStyle = '#dfe6f5';
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(34,24,17,1)';
    ctx.beginPath();
    ctx.arc(cx + 6, cy - 3, 11, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#f3c94a';
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f3c94a';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15);
      ctx.lineTo(cx + Math.cos(a) * 19, cy + Math.sin(a) * 19);
      ctx.stroke();
    }
  }

  outlinedText(ctx, `DAY ${state.dayNight.day} · ${phaseLabel(state.dayNight)}`, x + 66, y + 21, PALETTE.brassLight, 20);
  const temperature = Math.round(state.dayNight.temperature);
  outlinedText(ctx, `WEATHER: ${state.weather.kind} · ${temperature}°C`, x + 66, y + 45, PALETTE.parchment, 13);
}

function drawHotbar(ctx, state) {
  const slotSize = 62;
  const gap = 8;
  const total = HOTBAR_ORDER.length * slotSize + (HOTBAR_ORDER.length - 1) * gap;
  const startX = (VIEW_WIDTH - total) / 2;
  const y = VIEW_HEIGHT - slotSize - 18;

  for (let i = 0; i < HOTBAR_ORDER.length; i++) {
    const slot = state.inventory.slots[i];
    const x = startX + i * (slotSize + gap);
    const active = i === state.inventory.selected;
    ctx.fillStyle = active ? 'rgba(62,46,30,0.96)' : 'rgba(34,24,17,0.90)';
    ctx.fillRect(x, y, slotSize, slotSize);
    ctx.strokeStyle = active ? PALETTE.brassLight : PALETTE.brass;
    ctx.lineWidth = active ? 3.5 : 2;
    ctx.strokeRect(x + 1, y + 1, slotSize - 2, slotSize - 2);
    if (slot.itemId) {
      drawItemIcon(ctx, slot.itemId, x + slotSize / 2, y + slotSize / 2 - 2);
      if (slot.count > 1) outlinedText(ctx, String(slot.count), x + slotSize - 6, y + slotSize - 10, '#fff6e0', 15, 'right');
    }
    outlinedText(ctx, String(i + 1), x + 7, y + 11, active ? PALETTE.brassLight : 'rgba(232,196,122,0.65)', 12);
  }

  const held = state.inventory.slots[state.inventory.selected];
  if (held.itemId) {
    outlinedText(ctx, ITEM_DEFS[held.itemId].name.toUpperCase(), VIEW_WIDTH / 2, y - 14, PALETTE.parchment, 13, 'center');
  }
}

function drawMinimap(ctx, state) {
  const width = 148;
  const height = 108;
  const x = 18;
  // The minimap sits under the vitals panel, a hand's width below it.
  const y = 140;
  panel(ctx, x, y, width, height);
  const innerX = x + 5;
  const innerY = y + 5;
  const innerW = width - 10;
  const innerH = height - 10;
  ctx.fillStyle = '#1e2a22';
  ctx.fillRect(innerX, innerY, innerW, innerH);

  const toMap = (wx, wy) => ({ x: innerX + (wx / WORLD_WIDTH) * innerW, y: innerY + (wy / WORLD_HEIGHT) * innerH });
  for (const pond of PONDS) {
    const p = toMap(pond.x, pond.y);
    ctx.fillStyle = '#2f4a52';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const structure of state.structures) {
    const p = toMap(structure.x, structure.y);
    if (STRUCTURE_DEFS[structure.kind].lightRadius > 0) {
      ctx.fillStyle = '#ff9f2e';
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    } else {
      ctx.fillStyle = '#c79b52';
      ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
  }
  for (const creature of state.creatures) {
    if (creature.dead) continue;
    const p = toMap(creature.x, creature.y);
    ctx.fillStyle = '#e03a3a';
    ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  }
  const player = toMap(state.player.x, state.player.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(player.x, player.y, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawCraftingLedger(ctx, state) {
  const width = 302;
  const x = VIEW_WIDTH - width - 18;
  const y = 128;
  const rowHeight = 70;
  const height = 44 + state.recipes.length * rowHeight;
  panel(ctx, x, y, width, height);
  outlinedText(ctx, 'CRAFTING LEDGER', x + 14, y + 22, PALETTE.brassLight, 16);
  outlinedText(ctx, 'C to close', x + width - 14, y + 22, 'rgba(241,227,196,0.6)', 12, 'right', 'normal');

  state.recipes.forEach((recipe, index) => {
    const rowY = y + 38 + index * rowHeight;
    const craftable = state.recipeStatus[index];
    if (index % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fillRect(x + 6, rowY, width - 12, rowHeight - 4);
    }
    outlinedText(ctx, recipe.name, x + 14, rowY + 15, craftable ? PALETTE.parchment : 'rgba(241,227,196,0.55)', 15);
    outlinedText(ctx, recipe.why, x + 14, rowY + 32, 'rgba(241,227,196,0.62)', 10.5, 'left', 'normal');

    let costX = x + 14;
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const [itemId, amount] of Object.entries(recipe.cost)) {
      const have = state.inventoryCounts[itemId] ?? 0;
      const enough = have >= amount;
      const label = `${amount} ${ITEM_DEFS[itemId].name}`;
      const textWidth = ctx.measureText(label).width;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(20,15,11,0.92)';
      ctx.strokeText(label, costX, rowY + 53);
      ctx.fillStyle = enough ? '#9fd66a' : '#ff8f7a';
      ctx.fillText(label, costX, rowY + 53);
      costX += textWidth + 14;
    }
  });
}

function drawHints(ctx, state) {
  // The controls sit under the astrolabe, clear of the hotbar and the minimap.
  outlinedText(
    ctx,
    'WASD move  ·  SPACE dash  ·  LMB gather / attack / place  ·  RMB eat  ·  1-8 select  ·  C crafting',
    VIEW_WIDTH / 2,
    94,
    'rgba(241,227,196,0.80)',
    12.5,
    'center',
    'normal',
  );
  if (state.craftingOpen) {
    outlinedText(ctx, 'Click a row to craft', VIEW_WIDTH / 2, 112, PALETTE.brassLight, 12.5, 'center', 'normal');
  }
}

export function renderHud(ctx, state) {
  drawVitals(ctx, state);
  drawAstrolabe(ctx, state);
  drawMinimap(ctx, state);
  drawHotbar(ctx, state);
  if (state.craftingOpen) drawCraftingLedger(ctx, state);
  drawHints(ctx, state);
}
