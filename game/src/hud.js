import { VIEW_WIDTH, VIEW_HEIGHT, PALETTE, HOTBAR_ORDER, ITEM_DEFS } from './config.js';
import { RECIPES, canCraftRecipe } from './crafting.js';

function drawWoodPanel(ctx, x, y, w, h, radius = 8) {
  ctx.save();
  ctx.fillStyle = 'rgba(34, 24, 17, 0.90)';
  ctx.strokeStyle = PALETTE.hudBrass;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
  // Corner brass rivets
  ctx.fillStyle = PALETTE.hudBrassBright;
  for (const [rx, ry] of [[x + 7, y + 7], [x + w - 7, y + 7], [x + 7, y + h - 7], [x + w - 7, y + h - 7]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStatBar(ctx, x, y, w, h, label, value, max, color) {
  ctx.fillStyle = '#140e0a';
  ctx.fillRect(x, y, w, h);
  const ratio = Math.max(0, Math.min(1, value / max));
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, (w - 4) * ratio, h - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x + 2, y + 2, (w - 4) * ratio, (h - 4) * 0.4);
  ctx.strokeStyle = '#7a5c38';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);

  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#140c06';
  ctx.fillText(label, x + 9, y + h - 5);
  ctx.fillStyle = PALETTE.hudParchment;
  ctx.fillText(label, x + 8, y + h - 6);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#140c06';
  ctx.fillText(`${Math.round(value)}/${max}`, x + w - 7, y + h - 5);
  ctx.fillStyle = PALETTE.hudParchment;
  ctx.fillText(`${Math.round(value)}/${max}`, x + w - 8, y + h - 6);
}

function drawItemIcon(ctx, itemId, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  if (itemId === 'timber') {
    ctx.fillStyle = '#8a582e';
    ctx.fillRect(-14, -5, 28, 9);
    ctx.fillStyle = '#a36b3b';
    ctx.fillRect(-12, 2, 26, 8);
    ctx.fillStyle = '#d4aa74';
    ctx.beginPath(); ctx.arc(14, 0, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (itemId === 'flint') {
    ctx.fillStyle = '#8e9ba6';
    ctx.beginPath();
    ctx.moveTo(-12, 8); ctx.lineTo(-4, -12); ctx.lineTo(12, -4); ctx.lineTo(8, 11);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#dce8f2'; ctx.lineWidth = 2; ctx.stroke();
  } else if (itemId === 'berries') {
    ctx.fillStyle = '#386332';
    ctx.beginPath(); ctx.ellipse(0, -10, 10, 5, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9383e';
    for (const [bx, by] of [[-7, 2], [6, 3], [0, -3], [0, 8]]) {
      ctx.beginPath(); ctx.arc(bx, by, 5.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (itemId === 'raw_meat' || itemId === 'roast_meat') {
    ctx.fillStyle = itemId === 'roast_meat' ? '#9e4722' : '#c95353';
    ctx.beginPath(); ctx.ellipse(-2, 0, 13, 9, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2e8d0';
    ctx.beginPath(); ctx.arc(10, -3, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (itemId === 'spear') {
    ctx.strokeStyle = '#8f5d32'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-14, 13); ctx.lineTo(8, -9); ctx.stroke();
    ctx.fillStyle = '#cfdce6';
    ctx.beginPath(); ctx.moveTo(4, -13); ctx.lineTo(16, -16); ctx.lineTo(12, -4); ctx.closePath(); ctx.fill();
  } else if (itemId === 'torch') {
    ctx.strokeStyle = '#754b27'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-6, 14); ctx.lineTo(4, -4); ctx.stroke();
    ctx.fillStyle = '#ff8b2b';
    ctx.beginPath(); ctx.arc(6, -9, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff1b5';
    ctx.beginPath(); ctx.arc(6, -10, 4, 0, Math.PI * 2); ctx.fill();
  } else if (itemId === 'palisade') {
    for (let k = -1; k <= 1; k++) {
      ctx.fillStyle = '#85552d';
      ctx.fillRect(k * 9 - 3.5, -7, 7, 20);
      ctx.beginPath(); ctx.moveTo(k * 9 - 3.5, -7); ctx.lineTo(k * 9, -15); ctx.lineTo(k * 9 + 3.5, -7); ctx.fill();
    }
  }
  ctx.restore();
}

export function renderHud(ctx, state) {
  const { player, dayNight, weather, inventory, structures, creatures, world } = state;

  // 1. Top-Left Vitals Panel (Health, Hunger, Warmth)
  drawWoodPanel(ctx, 18, 16, 282, 118, 10);
  drawStatBar(ctx, 32, 28, 254, 24, 'HEALTH', player.hp, player.maxHp, PALETTE.hpCrimson);
  drawStatBar(ctx, 32, 60, 254, 24, 'HUNGER', player.hunger, player.maxHunger, PALETTE.hungerAmber);
  drawStatBar(ctx, 32, 92, 254, 24, 'WARMTH', player.warmth, player.maxWarmth, PALETTE.warmthGold);

  // 2. Top-Center Brass Astrolabe Day/Night Dial
  drawWoodPanel(ctx, VIEW_WIDTH * 0.5 - 152, 16, 304, 62, 12);
  const cx = VIEW_WIDTH * 0.5;
  // Sun / Moon emblem
  const isNight = dayNight.phase === 'NIGHT';
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx - 116, 47, 16, 0, Math.PI * 2);
  ctx.fillStyle = isNight ? '#dce6ff' : dayNight.phase === 'DUSK' ? '#f08b46' : '#ffd559';
  ctx.fill();
  if (isNight) {
    ctx.fillStyle = PALETTE.hudWoodDark;
    ctx.beginPath();
    ctx.arc(cx - 110, 44, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = PALETTE.hudParchment;
  ctx.fillText(`DAY ${dayNight.day}  ·  ${dayNight.phase}`, cx - 90, 44);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = PALETTE.hudBrassBright;
  ctx.fillText(`WEATHER: ${weather.kind}  ·  ${Math.round(dayNight.ambientTemp)}°C`, cx - 90, 65);

  // 3. Bottom-Center 8-Slot Carved-Oak Hotbar
  const slotSize = 62;
  const gap = 8;
  const barW = HOTBAR_ORDER.length * slotSize + (HOTBAR_ORDER.length - 1) * gap + 24;
  const barX = (VIEW_WIDTH - barW) * 0.5;
  const barY = VIEW_HEIGHT - 96;
  drawWoodPanel(ctx, barX, barY, barW, 82, 10);

  for (let i = 0; i < HOTBAR_ORDER.length; i++) {
    const id = HOTBAR_ORDER[i];
    const sx = barX + 12 + i * (slotSize + gap);
    const sy = barY + 10;
    const selected = i === inventory.selectedIndex;

    ctx.fillStyle = selected ? '#4d3520' : '#1b130d';
    ctx.strokeStyle = selected ? PALETTE.hudBrassBright : '#6e5234';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(sx, sy, slotSize, slotSize, 6);
    ctx.fill();
    ctx.stroke();

    const count = inventory.counts[id] || 0;
    if (count > 0) {
      drawItemIcon(ctx, id, sx + slotSize * 0.5, sy + slotSize * 0.46);
      ctx.font = 'bold 14px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#140d08';
      ctx.fillText(`${count}`, sx + slotSize - 5, sy + slotSize - 5);
      ctx.fillStyle = PALETTE.hudParchment;
      ctx.fillText(`${count}`, sx + slotSize - 6, sy + slotSize - 6);
    }
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#b59469';
    ctx.fillText(`${i + 1}`, sx + 5, sy + 13);
  }

  // 4. Bottom-Left Compact Minimap
  const mapW = 148;
  const mapH = 108;
  const mapX = 18;
  const mapY = VIEW_HEIGHT - mapH - 18;
  drawWoodPanel(ctx, mapX, mapY, mapW, mapH, 8);
  ctx.fillStyle = '#2b3828';
  ctx.fillRect(mapX + 8, mapY + 8, mapW - 16, mapH - 16);
  const sx = (mapW - 16) / world.width;
  const sy = (mapH - 16) / world.height;
  for (const s of structures) {
    ctx.fillStyle = s.kind === 'hearthfire' || s.kind === 'brazier' ? '#ff9f36' : '#c79b52';
    ctx.fillRect(mapX + 8 + s.x * sx - 2, mapY + 8 + s.y * sy - 2, 4, 4);
  }
  for (const c of creatures) {
    ctx.fillStyle = '#ff4b4b';
    ctx.fillRect(mapX + 8 + c.x * sx - 2, mapY + 8 + c.y * sy - 2, 4, 4);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mapX + 8 + player.x * sx, mapY + 8 + player.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // 5. Right-Side Crafting Ledger (when open)
  if (state.craftingOpen) {
    const px = VIEW_WIDTH - 320;
    const py = 94;
    const pw = 302;
    const ph = RECIPES.length * 64 + 50;
    drawWoodPanel(ctx, px, py, pw, ph, 10);
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.hudBrassBright;
    ctx.fillText('CRAFTING LEDGER [C]', px + 16, py + 30);

    for (let i = 0; i < RECIPES.length; i++) {
      const r = RECIPES[i];
      const ry = py + 44 + i * 64;
      const affordable = canCraftRecipe(r, inventory, structures, player);
      ctx.fillStyle = affordable ? 'rgba(72, 54, 34, 0.9)' : 'rgba(28, 20, 15, 0.8)';
      ctx.strokeStyle = affordable ? PALETTE.hudBrass : '#523d28';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(px + 12, ry, pw - 24, 56, 6);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillStyle = affordable ? PALETTE.hudParchment : '#8c7a65';
      ctx.fillText(r.name, px + 22, ry + 22);
      ctx.font = '12px Georgia, serif';
      ctx.fillStyle = '#ccb491';
      ctx.fillText(r.note, px + 22, ry + 42);

      const costStr = Object.entries(r.cost).map(([k, v]) => `${v} ${ITEM_DEFS[k]?.name || k}`).join(' + ');
      ctx.textAlign = 'right';
      ctx.fillStyle = affordable ? '#9ee09e' : '#e08275';
      ctx.fillText(costStr, px + pw - 22, ry + 22);
      ctx.textAlign = 'left';
    }
  } else {
    // Compact control hint badge top-right
    drawWoodPanel(ctx, VIEW_WIDTH - 246, 16, 228, 44, 8);
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudParchment;
    ctx.fillText('[C] Craft  ·  [E] Eat  ·  [LMB] Act', VIEW_WIDTH - 132, 43);
  }

  // Title Screen Overlay (live game only)
  if (state.showTitle) {
    ctx.fillStyle = 'rgba(14, 10, 8, 0.58)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    drawWoodPanel(ctx, VIEW_WIDTH * 0.5 - 260, VIEW_HEIGHT * 0.5 - 125, 520, 250, 14);
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillStyle = PALETTE.hudBrassBright;
    ctx.fillText('CINDERFEN', VIEW_WIDTH * 0.5, VIEW_HEIGHT * 0.5 - 42);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = PALETTE.hudParchment;
    ctx.fillText('Gather Ironpine & Flint · Tend the Hearthfire · Survive the Night', VIEW_WIDTH * 0.5, VIEW_HEIGHT * 0.5 + 8);
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillStyle = '#ffbe55';
    ctx.fillText('Click or Press SPACE to Enter the Fen', VIEW_WIDTH * 0.5, VIEW_HEIGHT * 0.5 + 76);
  }
}
