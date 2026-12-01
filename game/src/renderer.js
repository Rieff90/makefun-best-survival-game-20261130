import { VIEW_WIDTH, VIEW_HEIGHT, WORLD_WIDTH, WORLD_HEIGHT, PALETTE } from './config.js';
import { sampleBiome } from './world.js';
import { createRng, fbm2D } from './random.js';
import { STRUCTURE_DEFS } from './building.js';
import { getSelectedItem } from './inventory.js';

let lightCanvas = null;
let lightCtx = null;

function ensureLightLayer() {
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = VIEW_WIDTH;
    lightCanvas.height = VIEW_HEIGHT;
    lightCtx = lightCanvas.getContext('2d');
  }
  return { lightCanvas, lightCtx };
}

export function createTerrainCache(world) {
  // Smooth organic fbm terrain via low-res pixel buffer upscaled with bilinear filtering
  const bw = 260;
  const bh = 190;
  const buf = document.createElement('canvas');
  buf.width = bw;
  buf.height = bh;
  const bctx = buf.getContext('2d');
  const img = bctx.createImageData(bw, bh);
  const data = img.data;

  for (let py = 0; py < bh; py++) {
    const wy = (py / bh) * world.height;
    for (let px = 0; px < bw; px++) {
      const wx = (px / bw) * world.width;
      const n1 = fbm2D(wx * 0.0018, wy * 0.0018, world.seed + 11, 3);
      const n2 = fbm2D(wx * 0.0045, wy * 0.0045, world.seed + 47, 2);
      const biome = sampleBiome(wx, wy, world.seed);

      let r = 82, g = 99, b = 52; // amber-moss glade
      if (biome === 'fen' || biome === 'water') {
        r = 46; g = 68; b = 55;
      } else if (biome === 'ridge') {
        r = 90; g = 84; b = 70;
      } else if (n1 > 0.56) {
        // Warm autumn ochre meadow patches
        const k = Math.min(1, (n1 - 0.56) * 4.5);
        r = 82 + k * 42;
        g = 99 + k * 6;
        b = 52 - k * 8;
      }

      const shade = 0.86 + n2 * 0.28;
      const idx = (py * bw + px) * 4;
      data[idx]     = Math.max(0, Math.min(255, Math.round(r * shade)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(g * shade)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(b * shade)));
      data[idx + 3] = 255;
    }
  }
  bctx.putImageData(img, 0, 0);

  const off = document.createElement('canvas');
  off.width = world.width;
  off.height = world.height;
  const ctx = off.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(buf, 0, 0, world.width, world.height);

  // Subtle organic grass tufts & wildflower specks
  const rng = createRng(world.seed + 999);
  for (let i = 0; i < 1600; i++) {
    const gx = rng() * world.width;
    const gy = rng() * world.height;
    ctx.strokeStyle = rng() > 0.45 ? 'rgba(42, 62, 32, 0.35)' : 'rgba(164, 134, 62, 0.32)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 3, gy - 7);
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 3, gy - 8);
    ctx.stroke();
  }

  // Warm beaten-earth camp clearing at center
  const cg = ctx.createRadialGradient(world.width * 0.5, world.height * 0.5, 30, world.width * 0.5, world.height * 0.5, 255);
  cg.addColorStop(0, 'rgba(136, 102, 66, 0.78)');
  cg.addColorStop(0.55, 'rgba(116, 90, 56, 0.38)');
  cg.addColorStop(1, 'rgba(116, 90, 56, 0)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(world.width * 0.5, world.height * 0.5, 255, 0, Math.PI * 2);
  ctx.fill();

  // Ponds with layered banks & water ripples
  for (const pond of world.ponds) {
    ctx.fillStyle = '#574e3d';
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.rx + 20, pond.ry + 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.fenWaterShallow;
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.fenWaterDeep;
    ctx.beginPath();
    ctx.ellipse(pond.x + 8, pond.y + 6, pond.rx * 0.78, pond.ry * 0.76, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(175, 220, 222, 0.28)';
    ctx.lineWidth = 2;
    for (let r = -2; r <= 2; r++) {
      ctx.beginPath();
      ctx.moveTo(pond.x - pond.rx * 0.45, pond.y + r * 26);
      ctx.quadraticCurveTo(pond.x, pond.y + r * 26 - 6, pond.x + pond.rx * 0.45, pond.y + r * 26);
      ctx.stroke();
    }
  }

  // Ground ferns, pebbles, mushrooms
  for (const p of world.groundProps) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    if (p.kind === 'fern') {
      ctx.fillStyle = p.tint > 0.5 ? '#9c7536' : '#3d5e2f';
      for (let k = 0; k < 3; k++) {
        ctx.rotate(0.75);
        ctx.beginPath();
        ctx.ellipse(p.size * 0.5, 0, p.size * 0.75, p.size * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.kind === 'pebble') {
      ctx.fillStyle = '#6c7075';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.55, p.size * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#e0d2b8';
      ctx.fillRect(-1.5, 0, 3, 5);
      ctx.fillStyle = '#c44a38';
      ctx.beginPath();
      ctx.arc(0, 0, 4.8, Math.PI, 0);
      ctx.fill();
    }
    ctx.restore();
  }

  return off;
}

function drawShadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(12, 10, 8, 0.38)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawGroundDrop(ctx, d, time) {
  const bob = Math.sin(time * 4 + d.bobPhase) * 2.5;
  const x = d.x;
  const y = d.y + bob;
  ctx.save();
  ctx.translate(x, y);
  // Soft pickup aura
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
  g.addColorStop(0, 'rgba(255, 224, 130, 0.36)');
  g.addColorStop(1, 'rgba(255, 224, 130, 0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();

  if (d.itemId === 'timber') {
    ctx.fillStyle = '#7a4d26';
    ctx.fillRect(-11, -3, 22, 6);
    ctx.fillStyle = '#996334';
    ctx.fillRect(-9, 1, 20, 6);
    ctx.fillStyle = '#d9b17a';
    ctx.beginPath(); ctx.arc(11, 0, 3.2, 0, Math.PI * 2); ctx.fill();
  } else if (d.itemId === 'flint') {
    ctx.fillStyle = '#8b9aa6';
    ctx.beginPath();
    ctx.moveTo(-9, 6); ctx.lineTo(-3, -9); ctx.lineTo(9, -3); ctx.lineTo(6, 8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e0ecf5'; ctx.lineWidth = 1.6; ctx.stroke();
  } else if (d.itemId === 'berries') {
    ctx.fillStyle = '#386332';
    ctx.beginPath(); ctx.ellipse(0, -6, 8, 4, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e03a40';
    for (const [bx, by] of [[-5, 2], [5, 2], [0, -2], [0, 6]]) {
      ctx.beginPath(); ctx.arc(bx, by, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.fillStyle = '#b84b3c';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawResourceNode(ctx, n, time) {
  const shakeX = n.shakeTimer > 0 ? Math.sin(time * 55) * 4 : 0;
  const x = n.x + shakeX;
  const y = n.y;
  const s = (n.scale || 1) * 1.08;

  if (n.kind === 'ironpine') {
    drawShadow(ctx, x + 8, y + 10, 36 * s, 18 * s);
    ctx.fillStyle = '#4f3523';
    ctx.fillRect(x - 6.5 * s, y - 20 * s, 13 * s, 28 * s);
    const sway = Math.sin(time * 1.4 + n.swayPhase) * 2.5;
    const tiers = [
      { dy: -16, w: 40, h: 32, col: PALETTE.pineDark },
      { dy: -37, w: 32, h: 28, col: PALETTE.pineMid },
      { dy: -56, w: 23, h: 25, col: PALETTE.pineLight },
    ];
    for (const t of tiers) {
      ctx.fillStyle = t.col;
      ctx.beginPath();
      ctx.moveTo(x + sway, y + (t.dy - t.h) * s);
      ctx.lineTo(x + t.w * s, y + t.dy * s);
      ctx.lineTo(x - t.w * s, y + t.dy * s);
      ctx.closePath();
      ctx.fill();
    }
  } else if (n.kind === 'birch') {
    drawShadow(ctx, x + 6, y + 8, 30 * s, 15 * s);
    ctx.fillStyle = PALETTE.birchBark;
    ctx.fillRect(x - 4.5 * s, y - 26 * s, 9 * s, 32 * s);
    ctx.fillStyle = '#3b352c';
    ctx.fillRect(x - 4 * s, y - 15 * s, 5 * s, 2);
    ctx.fillRect(x - 1 * s, y - 6 * s, 4 * s, 2);
    const sway = Math.sin(time * 1.8 + n.swayPhase) * 3;
    ctx.fillStyle = '#b47829';
    ctx.beginPath();
    ctx.arc(x - 11 * s + sway, y - 35 * s, 19 * s, 0, Math.PI * 2);
    ctx.arc(x + 12 * s + sway, y - 33 * s, 18 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.birchLeaf;
    ctx.beginPath();
    ctx.arc(x + sway, y - 46 * s, 21 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (n.kind === 'flintcrag') {
    drawShadow(ctx, x + 4, y + 8, 30 * s, 14 * s);
    ctx.fillStyle = PALETTE.graniteDark;
    ctx.beginPath();
    ctx.moveTo(x - 25 * s, y + 7 * s);
    ctx.lineTo(x - 17 * s, y - 17 * s);
    ctx.lineTo(x + 4 * s, y - 24 * s);
    ctx.lineTo(x + 25 * s, y - 8 * s);
    ctx.lineTo(x + 21 * s, y + 10 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.graniteLight;
    ctx.beginPath();
    ctx.moveTo(x - 15 * s, y - 15 * s);
    ctx.lineTo(x + 4 * s, y - 21 * s);
    ctx.lineTo(x + 12 * s, y - 4 * s);
    ctx.lineTo(x - 8 * s, y + 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.flintGleam;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(x - 8 * s, y - 12 * s);
    ctx.lineTo(x + 2 * s, y - 16 * s);
    ctx.lineTo(x + 9 * s, y - 5 * s);
    ctx.stroke();
  } else if (n.kind === 'berrybush') {
    drawShadow(ctx, x + 3, y + 7, 25 * s, 12 * s);
    ctx.fillStyle = '#2a4d28';
    ctx.beginPath();
    ctx.arc(x - 10 * s, y - 4 * s, 15 * s, 0, Math.PI * 2);
    ctx.arc(x + 10 * s, y - 3 * s, 14 * s, 0, Math.PI * 2);
    ctx.arc(x, y - 13 * s, 16 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.berryCrimson;
    const berries = [[-9, -8], [4, -16], [11, -4], [-2, -2], [-12, 1], [6, 3]];
    for (const [bx, by] of berries) {
      ctx.beginPath();
      ctx.arc(x + bx * s, y + by * s, 3.6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (n.hp < n.maxHp) {
    ctx.fillStyle = 'rgba(20, 14, 10, 0.82)';
    ctx.fillRect(x - 22, y - 50 * s, 44, 7);
    ctx.fillStyle = '#e8c47a';
    ctx.fillRect(x - 21, y - 49 * s, 42 * Math.max(0, n.hp / n.maxHp), 5);
  }
}

function drawStructure(ctx, s, time) {
  const { x, y } = s;
  if (s.kind === 'hearthfire') {
    drawShadow(ctx, x, y + 9, 34, 18);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? '#74797d' : '#585c60';
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 23, y + Math.sin(a) * 15, 8, 5.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#5c381f';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 5); ctx.lineTo(x + 16, y + 7);
    ctx.moveTo(x + 16, y - 5); ctx.lineTo(x - 16, y + 7);
    ctx.stroke();

    if (s.fuel > 1) {
      const flick = Math.sin(time * 13 + s.flickerSeed) * 3;
      const g = ctx.createRadialGradient(x, y - 6, 6, x, y - 6, 72);
      g.addColorStop(0, 'rgba(255, 174, 58, 0.62)');
      g.addColorStop(1, 'rgba(255, 120, 20, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y - 6, 72, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.hearthGlow;
      ctx.beginPath();
      ctx.moveTo(x - 16, y + 2);
      ctx.quadraticCurveTo(x - 14, y - 28, x + flick, y - 40);
      ctx.quadraticCurveTo(x + 16, y - 26, x + 16, y + 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = PALETTE.hearthFlame;
      ctx.beginPath();
      ctx.moveTo(x - 10, y + 2);
      ctx.quadraticCurveTo(x - 8, y - 18, x - flick * 0.5, y - 30);
      ctx.quadraticCurveTo(x + 9, y - 18, x + 10, y + 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = PALETTE.hearthCore;
      ctx.beginPath();
      ctx.arc(x, y - 8, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.kind === 'brazier') {
    drawShadow(ctx, x, y + 8, 22, 11);
    ctx.strokeStyle = '#33363b';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x - 11, y + 11); ctx.lineTo(x, y - 15); ctx.lineTo(x + 11, y + 11);
    ctx.stroke();
    ctx.fillStyle = '#494e57';
    ctx.beginPath();
    ctx.ellipse(x, y - 17, 16, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (s.fuel > 1) {
      ctx.fillStyle = PALETTE.hearthFlame;
      ctx.beginPath();
      ctx.arc(x, y - 24, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.hearthCore;
      ctx.beginPath();
      ctx.arc(x, y - 25, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.kind === 'palisade') {
    drawShadow(ctx, x + 4, y + 11, 24, 11);
    for (let k = -1; k <= 1; k++) {
      const px = x + k * 12;
      ctx.fillStyle = k === 0 ? '#80532e' : '#6b4323';
      ctx.fillRect(px - 5.5, y - 26, 11, 35);
      ctx.beginPath();
      ctx.moveTo(px - 5.5, y - 26);
      ctx.lineTo(px, y - 39);
      ctx.lineTo(px + 5.5, y - 26);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#472c18';
    ctx.fillRect(x - 20, y - 13, 40, 5.5);
    ctx.fillRect(x - 20, y - 2, 40, 5.5);
  } else if (s.kind === 'shelter') {
    drawShadow(ctx, x + 6, y + 20, 58, 26);
    ctx.fillStyle = '#5c3b20';
    ctx.fillRect(x - 46, y - 36, 8, 52);
    ctx.fillRect(x + 38, y - 36, 8, 52);
    ctx.fillStyle = '#916236';
    ctx.beginPath();
    ctx.moveTo(x - 54, y - 6);
    ctx.lineTo(x - 36, y - 54);
    ctx.lineTo(x + 48, y - 54);
    ctx.lineTo(x + 54, y - 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d9ba86';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = '#3f2816';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(x - 40, y - 54);
    ctx.lineTo(x + 50, y - 54);
    ctx.stroke();
  }
}

function drawCreature(ctx, c, time) {
  const { x, y } = c;
  const bob = Math.sin(c.animPhase) * 2.5;
  const flip = Math.cos(c.facing) < 0 ? -1 : 1;

  if (c.state === 'telegraph') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 86, 68, 0.88)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.arc(x, y, c.radius + 22, c.facing - 0.6, c.facing + 0.6);
    ctx.stroke();
    ctx.restore();
  }

  drawShadow(ctx, x, y + 14, c.radius * 1.25, c.radius * 0.6);

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(flip * 1.25, 1.25);

  if (c.kind === 'briarhound') {
    // Legs
    ctx.strokeStyle = '#4a2617';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-12, 8); ctx.lineTo(-14, 15);
    ctx.moveTo(-4, 9);  ctx.lineTo(-3, 15);
    ctx.moveTo(8, 8);   ctx.lineTo(10, 15);
    ctx.moveTo(14, 7);  ctx.lineTo(17, 14);
    ctx.stroke();

    ctx.fillStyle = c.hitFlash > 0 ? '#ffffff' : '#85482b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 21, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.hitFlash > 0 ? '#fff5e0' : '#4a2819';
    ctx.beginPath();
    ctx.moveTo(5, -11); ctx.lineTo(14, -19); ctx.lineTo(19, -7); ctx.lineTo(25, -11); ctx.lineTo(19, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.hitFlash > 0 ? '#ffffff' : '#965333';
    ctx.beginPath();
    ctx.ellipse(19, -5, 11, 8, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe55c';
    ctx.beginPath();
    ctx.arc(22, -7, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5f0e1';
    ctx.fillRect(25, -1, 3, 5.5);
  } else if (c.kind === 'stalker') {
    ctx.fillStyle = c.hitFlash > 0 ? '#ffffff' : '#181a26';
    ctx.beginPath();
    ctx.ellipse(0, -6, 18, 24, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = c.hitFlash > 0 ? '#ffffff' : '#8a8478';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(4, -24); ctx.lineTo(13, -42); ctx.lineTo(22, -37);
    ctx.moveTo(-2, -25); ctx.lineTo(-11, -40); ctx.lineTo(-20, -35);
    ctx.stroke();
    ctx.fillStyle = '#ff9f2e';
    ctx.shadowColor = '#ff9f2e';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(7, -15, 3.5, 0, Math.PI * 2);
    ctx.arc(14, -14, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (c.kind === 'tuskboar') {
    ctx.strokeStyle = '#3a271b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-11, 10); ctx.lineTo(-11, 16);
    ctx.moveTo(9, 10);   ctx.lineTo(10, 16);
    ctx.stroke();
    ctx.fillStyle = c.hitFlash > 0 ? '#ffffff' : '#694b36';
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d2b1f';
    ctx.fillRect(-10, -14, 18, 5);
    ctx.strokeStyle = '#f5ebd6';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(16, 4); ctx.quadraticCurveTo(26, 2, 27, -7);
    ctx.stroke();
    ctx.fillStyle = '#ffd56b';
    ctx.beginPath();
    ctx.arc(14, -4, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const barW = 54;
  ctx.fillStyle = 'rgba(18, 12, 10, 0.85)';
  ctx.fillRect(x - barW * 0.5, y - 52, barW, 7);
  ctx.fillStyle = '#e0483a';
  ctx.fillRect(x - barW * 0.5 + 1, y - 51, (barW - 2) * Math.max(0, c.hp / c.maxHp), 5);
}

function drawPlayer(ctx, state) {
  const { player, inventory } = state;
  const { x, y } = player;
  const bob = Math.sin(player.walkPhase) * 2.2;
  const held = getSelectedItem(inventory);

  drawShadow(ctx, x, y + 17, 22, 11);

  if (player.swingTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 236, 174, 0.90)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(x, y, 64, player.swingAngle - 0.8, player.swingAngle + 0.8);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(1.22, 1.22);

  // Boots
  ctx.fillStyle = '#3b2516';
  ctx.fillRect(-8, 10, 6, 6);
  ctx.fillRect(2, 10, 6, 6);

  // Cloaked ranger body
  ctx.fillStyle = player.hurtFlash > 0 ? '#ff6b6b' : '#2c5e4a';
  ctx.beginPath();
  ctx.moveTo(-15, 12);
  ctx.quadraticCurveTo(-17, -9, 0, -15);
  ctx.quadraticCurveTo(17, -9, 15, 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1b3b2e';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Fur mantle
  ctx.fillStyle = '#a88159';
  ctx.beginPath();
  ctx.ellipse(0, -8, 15, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head & hood
  ctx.fillStyle = '#ecc8a1';
  ctx.beginPath();
  ctx.arc(0, -18, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#224739';
  ctx.beginPath();
  ctx.arc(0, -20, 10.5, Math.PI, 0);
  ctx.fill();

  // Held Flint Spear or Pitch Torch
  ctx.rotate(player.facing);
  if (held === 'torch' && (inventory.counts.torch || 0) > 0) {
    ctx.strokeStyle = '#6e4726';
    ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(8, 4); ctx.lineTo(30, 4); ctx.stroke();
    ctx.fillStyle = '#ff962e';
    ctx.beginPath(); ctx.arc(33, 4, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff1b5';
    ctx.beginPath(); ctx.arc(33, 4, 3.2, 0, Math.PI * 2); ctx.fill();
  } else {
    const thrust = player.swingTimer > 0 ? 15 : 0;
    ctx.strokeStyle = '#7a4f29';
    ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(4 + thrust, 6); ctx.lineTo(40 + thrust, 6); ctx.stroke();
    ctx.fillStyle = '#d6e3ed';
    ctx.beginPath();
    ctx.moveTo(40 + thrust, 1.5);
    ctx.lineTo(55 + thrust, 6);
    ctx.lineTo(40 + thrust, 10.5);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function renderWorld(ctx, state) {
  const { world, terrainCache, structures, creatures, player, camera, dayNight, weather, particles, popups, time } = state;
  const shakeX = camera.shake > 0 ? Math.sin(time * 90) * camera.shake : 0;
  const shakeY = camera.shake > 0 ? Math.cos(time * 80) * camera.shake : 0;
  const camX = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, camera.x)) + shakeX;
  const camY = Math.max(0, Math.min(WORLD_HEIGHT - VIEW_HEIGHT, camera.y)) + shakeY;

  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.drawImage(terrainCache, camX, camY, VIEW_WIDTH, VIEW_HEIGHT, 0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  ctx.save();
  ctx.translate(-camX, -camY);

  for (const st of world.stumps) {
    ctx.fillStyle = '#5e3d24';
    ctx.beginPath();
    ctx.ellipse(st.x, st.y, 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c99e66';
    ctx.beginPath();
    ctx.ellipse(st.x, st.y - 2, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const d of world.drops) drawGroundDrop(ctx, d, time);

  const queue = [];
  for (const n of world.nodes) {
    if (n.x > camX - 80 && n.x < camX + VIEW_WIDTH + 80 && n.y > camY - 90 && n.y < camY + VIEW_HEIGHT + 90) {
      queue.push({ y: n.y, draw: () => drawResourceNode(ctx, n, time) });
    }
  }
  for (const s of structures) queue.push({ y: s.y, draw: () => drawStructure(ctx, s, time) });
  for (const c of creatures) queue.push({ y: c.y, draw: () => drawCreature(ctx, c, time) });
  queue.push({ y: player.y, draw: () => drawPlayer(ctx, state) });

  queue.sort((a, b) => a.y - b.y);
  for (const item of queue) item.draw();

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.maxAge);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  for (const u of popups) {
    ctx.globalAlpha = Math.max(0, 1 - u.age / u.maxAge);
    ctx.fillStyle = '#140e09';
    ctx.fillText(u.text, u.x + 2, u.y + 2);
    ctx.fillStyle = u.color;
    ctx.fillText(u.text, u.x, u.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  const stormDark = weather.kind === 'STORM' ? 0.24 : weather.kind === 'RAIN' ? 0.1 : 0;
  const totalDark = Math.min(0.84, dayNight.darkness + stormDark);
  if (totalDark > 0.05) {
    const { lightCanvas: lc, lightCtx: lctx } = ensureLightLayer();
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    const tint = dayNight.phase === 'DUSK' ? 'rgba(34, 22, 42,' : weather.kind === 'STORM' ? 'rgba(18, 32, 42,' : 'rgba(9, 13, 32,';
    lctx.fillStyle = `${tint} ${totalDark.toFixed(3)})`;
    lctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    lctx.globalCompositeOperation = 'destination-out';
    const cutLight = (wx, wy, rad) => {
      const sx = wx - camX;
      const sy = wy - camY;
      const g = lctx.createRadialGradient(sx, sy, rad * 0.12, sx, sy, rad);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.65, 'rgba(0,0,0,0.72)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(sx, sy, rad, 0, Math.PI * 2);
      lctx.fill();
    };
    for (const s of structures) {
      const def = STRUCTURE_DEFS[s.kind];
      if (def.lightRadius > 0 && s.fuel > 1) {
        cutLight(s.x, s.y, def.lightRadius * (0.75 + 0.25 * (s.fuel / s.maxFuel)));
      }
    }
    const held = getSelectedItem(state.inventory);
    if (held === 'torch' && (state.inventory.counts.torch || 0) > 0) {
      cutLight(player.x, player.y, 195);
    } else {
      cutLight(player.x, player.y, 96);
    }
    ctx.drawImage(lc, 0, 0);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of structures) {
      const def = STRUCTURE_DEFS[s.kind];
      if (def.lightRadius > 0 && s.fuel > 1) {
        const sx = s.x - camX;
        const sy = s.y - camY;
        const g = ctx.createRadialGradient(sx, sy, 8, sx, sy, def.lightRadius * 0.72);
        g.addColorStop(0, 'rgba(255, 148, 48, 0.30)');
        g.addColorStop(1, 'rgba(255, 110, 20, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, def.lightRadius * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  if (weather.kind === 'RAIN' || weather.kind === 'STORM') {
    ctx.strokeStyle = weather.kind === 'STORM' ? 'rgba(202, 230, 246, 0.48)' : 'rgba(180, 210, 230, 0.30)';
    ctx.lineWidth = weather.kind === 'STORM' ? 2.0 : 1.3;
    ctx.beginPath();
    for (const d of weather.drops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.32, d.y + d.len);
    }
    ctx.stroke();
  }
  for (const lf of weather.leaves) {
    ctx.save();
    ctx.translate(lf.x, lf.y);
    ctx.rotate(lf.rot);
    ctx.fillStyle = lf.hue === 0 ? '#c97c2c' : lf.hue === 1 ? '#b04d2c' : '#d6a43e';
    ctx.beginPath();
    ctx.ellipse(0, 0, lf.size, lf.size * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (weather.lightningFlash > 0) {
    ctx.fillStyle = `rgba(220, 240, 255, ${weather.lightningFlash.toFixed(2)})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
}
