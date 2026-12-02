// Sprout Hollow — the renderer: every pixel the game shows.
// One file, one job: draw the garden, the plants at each growth stage, the
// seed and harvest inventory, the season calendar and the overlays. It never
// changes the world; it only reads it.
import { CROPS, CROP_BY_ID, GRID, SEASONS, SIDEBAR, TOTAL_DAYS, GOAL_COINS, VIEW, seasonOf } from './config.js';
import { clamp, pulse } from './random.js';
import { basketValue, growthStage, plotAt, plotRect, seasonName, wealth, readyCount, growingCount, thirstyCount, starCount } from './world.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, s, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function leaf(ctx, x, y, angle, len, color, width = 7) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, width, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '$', x, y + r * 0.45, r * 1.1, '#8a6100', '800', 'center');
}

function sparkle(ctx, x, y, size, time, phase) {
  const a = 0.35 + 0.65 * pulse(time, phase, 2.2);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#fff6b0';
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.fill();
  ctx.restore();
}

/** One plant, drawn by crop and growth stage, rooted at (x, y). */
export function drawPlant(ctx, cropId, stage, x, y, size, time, variant) {
  const crop = CROP_BY_ID[cropId];
  const s = size / 64;
  const sway = Math.sin(time * 1.1 + variant * 6) * 2 * s;
  ctx.save();
  ctx.translate(x + sway, y);
  if (stage === 0) {
    // A fresh sprout: two tiny leaves.
    leaf(ctx, 0, -2, -0.7, 14 * s, '#6fbf5a');
    leaf(ctx, 0, -2, -2.4, 14 * s, '#7cc46a');
    ctx.strokeStyle = '#3f8f3a';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -6 * s);
    ctx.stroke();
  } else {
    // Stem and leaves, fuller with every stage.
    ctx.strokeStyle = '#3f7d33';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(3 * s, -16 * s, 0, -26 * s - stage * 4 * s);
    ctx.stroke();
    const leaves = 2 + stage * 2;
    for (let i = 0; i < leaves; i++) {
      const a = -0.4 - (i / Math.max(1, leaves - 1)) * 2.3;
      leaf(ctx, 0, -10 * s - i * 5 * s, a, (12 + stage * 3) * s, crop.leaf);
    }
    if (stage >= 2) drawFruit(ctx, crop, stage, s, time, variant);
  }
  ctx.restore();
}

function drawFruit(ctx, crop, stage, s, time, variant) {
  const top = -30 * s - stage * 4 * s;
  ctx.fillStyle = crop.color;
  if (crop.id === 'carrot') {
    // Orange shoulders poking out of the soil.
    ctx.beginPath();
    ctx.moveTo(-9 * s, 2);
    ctx.lineTo(9 * s, 2);
    ctx.lineTo(0, -10 * s - stage * 3 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b85c14';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(-4 * s, -1);
    ctx.lineTo(-4 * s, -5 * s);
    ctx.moveTo(4 * s, -1);
    ctx.lineTo(4 * s, -5 * s);
    ctx.stroke();
  } else if (crop.id === 'tomato') {
    for (const [dx, dy, r] of [[-10, -6, 6], [9, -10, 6.5], [0, -16, 7]]) {
      ctx.beginPath();
      ctx.arc(dx * s, top + dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7cc46a';
    ctx.beginPath();
    ctx.arc(0, top + 2 * s, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'strawberry') {
    for (const [dx, dy] of [[-9, -4], [8, -8], [0, -14]]) {
      ctx.beginPath();
      ctx.moveTo(dx * s, top + (dy - 5) * s);
      ctx.quadraticCurveTo((dx + 6) * s, top + (dy + 2) * s, dx * s, top + (dy + 8) * s);
      ctx.quadraticCurveTo((dx - 6) * s, top + (dy + 2) * s, dx * s, top + (dy - 5) * s);
      ctx.fill();
    }
  } else if (crop.id === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(0, -8 * s, 20 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c96a10';
    ctx.lineWidth = 2 * s;
    for (const dx of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.ellipse(dx * s, -8 * s, 4 * s, 14 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3f7d33';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(0, -22 * s);
    ctx.quadraticCurveTo(6 * s, -28 * s, 12 * s, -24 * s);
    ctx.stroke();
  } else if (crop.id === 'melon') {
    ctx.beginPath();
    ctx.ellipse(0, -10 * s, 18 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a8f3f';
    ctx.lineWidth = 2.5 * s;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(dx * s, -24 * s);
      ctx.quadraticCurveTo((dx + 2) * s, -10 * s, dx * s, 4 * s);
      ctx.stroke();
    }
  } else if (crop.id === 'turnip') {
    ctx.beginPath();
    ctx.arc(0, -6 * s, 13 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2e8f7';
    ctx.beginPath();
    ctx.arc(0, 0, 13 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.fill();
  }
  if (stage === 3) {
    sparkle(ctx, -16 * s, top - 6 * s, 5 * s, time, variant * 9);
    sparkle(ctx, 16 * s, top + 4 * s, 4 * s, time, variant * 13 + 2);
  }
}

function drawWeed(ctx, x, y, size, time, variant) {
  const s = size / 64;
  ctx.strokeStyle = '#4a7d2f';
  ctx.lineWidth = 2.5 * s;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.35 + Math.sin(time + variant * 8) * 0.05;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * 16 * s, y + Math.sin(a) * 16 * s);
    ctx.stroke();
  }
}

function drawWateringCan(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3f8fbf';
  rr(ctx, -16, -12, 30, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#2f6f9f';
  ctx.fillRect(-16, 6, 30, 5);
  ctx.strokeStyle = '#2f6f9f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, -4);
  ctx.lineTo(30, -14);
  ctx.stroke();
  ctx.fillStyle = '#7fc4e8';
  ctx.beginPath();
  ctx.moveTo(28, -18);
  ctx.lineTo(36, -12);
  ctx.lineTo(30, -8);
  ctx.lineTo(24, -13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2f6f9f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-20, -2, 9, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawDroplets(ctx, x, y, time) {
  ctx.fillStyle = 'rgba(90, 170, 230, 0.85)';
  for (let i = 0; i < 5; i++) {
    const fall = ((time * 0.9 + i * 0.21) % 1);
    const dx = 26 + i * 4 - fall * 6;
    const dy = -8 + fall * 52;
    ctx.beginPath();
    ctx.ellipse(x + dx, y + dy, 2.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawToolIcon(ctx, toolId, x, y, size) {
  const s = size / 32;
  ctx.save();
  ctx.translate(x, y);
  if (toolId === 'plant') {
    ctx.fillStyle = '#8a6d3b';
    ctx.beginPath();
    ctx.moveTo(0, -12 * s);
    ctx.lineTo(10 * s, 4 * s);
    ctx.lineTo(-10 * s, 4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-2 * s, 4 * s, 4 * s, 10 * s);
  } else if (toolId === 'water') {
    drawWateringCan(ctx, 0, 0, s * 0.9);
  } else if (toolId === 'harvest') {
    ctx.fillStyle = '#e8a34e';
    ctx.beginPath();
    ctx.arc(0, 2 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7d774';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-8 * s + i * 4 * s, -8 * s, 2.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(0, -12 * s);
    ctx.lineTo(0, 6 * s);
    ctx.stroke();
    ctx.fillStyle = '#9aa5ad';
    ctx.beginPath();
    ctx.moveTo(-7 * s, 4 * s);
    ctx.lineTo(7 * s, 4 * s);
    ctx.lineTo(4 * s, 14 * s);
    ctx.lineTo(-4 * s, 14 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawTopBar(ctx, game, rects, time) {
  const { season } = seasonOf(game.day);
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW.w, 80);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, 80, VIEW.w, 3);
  text(ctx, 'Sprout Hollow', 16, 32, 26, '#2f5426', '800');
  text(ctx, 'a cozy gardening game', 16, 54, 12, '#5a7d4a', '500');
  // Season calendar: 28 day cells, one per day of the year.
  const calX = 268;
  const cellW = 20;
  const cellH = 26;
  SEASONS.forEach((s, si) => {
    ctx.fillStyle = s.color;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(calX + si * 7 * cellW, 10, 7 * cellW, cellH + 16);
    ctx.globalAlpha = 1;
    text(ctx, s.name.slice(0, 3), calX + si * 7 * cellW + 3.5 * cellW, 58, 10, '#3d5a34', '700', 'center');
  });
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const x = calX + (d - 1) * cellW;
    ctx.fillStyle = d === game.day ? '#ffd94e' : 'rgba(255,255,255,0.75)';
    rr(ctx, x + 1, 11, cellW - 2, cellH, 4);
    ctx.fill();
    if (d === game.day) {
      ctx.strokeStyle = '#b8860b';
      ctx.lineWidth = 2;
      rr(ctx, x + 1, 11, cellW - 2, cellH, 4);
      ctx.stroke();
    }
    text(ctx, String(d), x + cellW / 2, 29, 11, '#3d5a34', '700', 'center');
  }
  text(ctx, `Day ${game.day} of ${TOTAL_DAYS}`, calX, 74, 12, '#3d5a34', '600');
  // Coins, goal and wealth bar.
  drawCoin(ctx, 872, 30, 13);
  text(ctx, `${game.coins}`, 890, 35, 20, '#5a4300', '800');
  text(ctx, `Goal ${GOAL_COINS} · wealth ${wealth(game)}`, 872, 58, 12, '#5a4300', '600');
  const wfrac = clamp(wealth(game) / GOAL_COINS, 0, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  rr(ctx, 872, 62, 140, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  rr(ctx, 872, 62, 140 * wfrac, 8, 4);
  ctx.fill();
  // Mute + End Day buttons.
  ctx.fillStyle = game.muted ? '#c9c2b4' : '#fff8e1';
  rr(ctx, rects.mute.x, rects.mute.y, rects.mute.w, rects.mute.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#b8a888';
  ctx.lineWidth = 2;
  rr(ctx, rects.mute.x, rects.mute.y, rects.mute.w, rects.mute.h, 10);
  ctx.stroke();
  text(ctx, game.muted ? 'Muted' : 'Sound', rects.mute.x + 26, rects.mute.y + 32, 11, '#5a4a28', '700', 'center');
  ctx.fillStyle = '#2f7d4f';
  rr(ctx, rects.endDay.x, rects.endDay.y, rects.endDay.w, rects.endDay.h, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, rects.endDay.x, rects.endDay.y + rects.endDay.h - 12, rects.endDay.w, 12, 6);
  ctx.fill();
  text(ctx, 'End Day  →', rects.endDay.x + 90, rects.endDay.y + 33, 19, '#ffffff', '800', 'center');
}

function drawSidebar(ctx, game, rects, time) {
  const season = seasonName(game);
  text(ctx, 'Seed Packets', SIDEBAR.x, SIDEBAR.seedY - 10, 14, '#2f5426', '800');
  for (const p of rects.packets) {
    const crop = p.crop;
    const selected = game.selectedSeed === crop.id && game.tool === 'plant';
    const inSeason = crop.seasons.includes(season);
    ctx.fillStyle = selected ? '#e8f5d8' : '#fffdf4';
    rr(ctx, p.x, p.y, p.w, p.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#4d9e3f' : '#d8cdb4';
    ctx.lineWidth = selected ? 3 : 1.5;
    rr(ctx, p.x, p.y, p.w, p.h, 10);
    ctx.stroke();
    // Seed swatch: the crop's colour as a little packet.
    ctx.fillStyle = crop.color;
    rr(ctx, p.x + 8, p.y + 8, 26, 40, 5);
    ctx.fill();
    leaf(ctx, p.x + 21, p.y + 14, -0.6, 12, crop.leaf, 4);
    text(ctx, crop.name, p.x + 42, p.y + 19, 13, '#2f3a26', '700');
    text(ctx, `${crop.blurb} · ${crop.days}d to grow`, p.x + 42, p.y + 36, 10, '#7a8a6a', '500');
    text(ctx, `×${game.seeds[crop.id] ?? 0}`, p.x + 42, p.y + 52, 12, '#2f3a26', '800');
    if (inSeason) text(ctx, '★ in season', p.x + 84, p.y + 52, 10, '#c98a12', '700');
    ctx.fillStyle = game.coins >= crop.seed ? '#2f7d4f' : '#b0a894';
    rr(ctx, p.buy.x, p.buy.y, p.buy.w, p.buy.h, 6);
    ctx.fill();
    text(ctx, `Buy $${crop.seed}`, p.buy.x + p.buy.w / 2, p.buy.y + 15, 10, '#ffffff', '700', 'center');
  }
  text(ctx, 'Tools', SIDEBAR.x, SIDEBAR.toolY - 10, 14, '#2f5426', '800');
  for (const t of rects.tools) {
    const selected = game.tool === t.tool.id;
    ctx.fillStyle = selected ? '#dcefc8' : '#fffdf4';
    rr(ctx, t.x, t.y, t.w, t.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#4d9e3f' : '#d8cdb4';
    ctx.lineWidth = selected ? 3 : 1.5;
    rr(ctx, t.x, t.y, t.w, t.h, 10);
    ctx.stroke();
    drawToolIcon(ctx, t.tool.id, t.x + 15, t.y + 20, 22);
    text(ctx, t.tool.name, t.x + 32, t.y + 18, 11, '#2f3a26', '700');
    text(ctx, `${t.tool.key} · ${t.tool.hint}`, t.x + 32, t.y + 33, 9, '#7a8a6a', '500');
  }
  // Harvest basket.
  text(ctx, 'Harvest Basket', SIDEBAR.x, SIDEBAR.basketY - 10, 14, '#2f5426', '800');
  ctx.fillStyle = '#fffdf4';
  rr(ctx, SIDEBAR.x, SIDEBAR.basketY, SIDEBAR.w, 110, 10);
  ctx.fill();
  ctx.strokeStyle = '#d8cdb4';
  ctx.lineWidth = 1.5;
  rr(ctx, SIDEBAR.x, SIDEBAR.basketY, SIDEBAR.w, 110, 10);
  ctx.stroke();
  const entries = Object.entries(game.basket);
  if (entries.length === 0) {
    text(ctx, 'Nothing picked yet.', SIDEBAR.x + 12, SIDEBAR.basketY + 28, 12, '#8a9a7a', '500');
    text(ctx, 'Ripe crops sparkle —', SIDEBAR.x + 12, SIDEBAR.basketY + 48, 12, '#8a9a7a', '500');
    text(ctx, 'pick them with the hand.', SIDEBAR.x + 12, SIDEBAR.basketY + 66, 12, '#8a9a7a', '500');
  } else {
    entries.forEach(([id, n], i) => {
      const crop = CROP_BY_ID[id];
      const short = crop.name.split(' ')[1] ?? crop.name;
      const x = SIDEBAR.x + 12 + (i % 2) * 112;
      const y = SIDEBAR.basketY + 26 + Math.floor(i / 2) * 26;
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(x + 7, y - 4, 7, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `${short} ×${n}`, x + 18, y, 12, '#2f3a26', '600');
    });
  }
  text(ctx, `Basket value: $${basketValue(game)}`, SIDEBAR.x + 12, SIDEBAR.basketY + 94, 12, '#5a4300', '700');
  const sell = rects.sell;
  ctx.fillStyle = basketValue(game) > 0 ? '#c98a12' : '#b0a894';
  rr(ctx, sell.x, sell.y, sell.w, sell.h, 8);
  ctx.fill();
  text(ctx, `Sell Basket  ($${basketValue(game)})`, sell.x + sell.w / 2, sell.y + 22, 13, '#ffffff', '800', 'center');
  text(ctx, `Planted ${game.stats.planted} · picked ${game.stats.harvested} · weeds ${game.stats.weedsPulled}`, SIDEBAR.x, SIDEBAR.basketY + 166, 11, '#5a7d4a', '600');
}

function drawGarden(ctx, game, rects, time) {
  const { season } = seasonOf(game.day);
  // Lawn.
  const grad = ctx.createLinearGradient(0, 84, 0, VIEW.h);
  grad.addColorStop(0, '#8fbf6a');
  grad.addColorStop(1, '#6da352');
  ctx.fillStyle = grad;
  ctx.fillRect(256, 84, VIEW.w - 256, VIEW.h - 84);
  text(ctx, `The Garden Beds — ${season.name}`, GRID.x0, GRID.y0 - 12, 14, '#f2f7e8', '800');
  const ready = readyCount(game);
  const thirsty = thirstyCount(game);
  const status = ready > 0 ? `${ready} crop${ready === 1 ? '' : 's'} ripe — pick them!` : thirsty > 0 ? `${thirsty} crop${thirsty === 1 ? '' : 's'} thirsty — water them!` : `${growingCount(game)} growing · ${game.plots.filter((p) => !p.crop).length} beds free`;
  text(ctx, status, GRID.x0 + 340, GRID.y0 - 12, 12, '#eef7e0', '600');
  // Beds and plots.
  for (let row = 0; row < GRID.rows; row++) {
    const bedY = GRID.y0 + row * (GRID.plotH + GRID.gapY) - 8;
    ctx.fillStyle = 'rgba(93, 63, 39, 0.55)';
    rr(ctx, GRID.x0 - 10, bedY, GRID.cols * (GRID.plotW + GRID.gapX) - GRID.gapX + 20, GRID.plotH + 16, 14);
    ctx.fill();
  }
  game.plots.forEach((plot, i) => {
    const r = plotRect(i);
    const dry = plot.moisture < 20;
    ctx.fillStyle = dry ? '#a08050' : '#6b4a2f';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.fillStyle = dry ? '#8a6d3b' : '#5d3f27';
    ctx.beginPath();
    ctx.ellipse(r.x + r.w / 2, r.y + r.h - 14, r.w / 2 - 8, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pebble specks, fixed per plot so the frame is stable.
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let k = 0; k < 4; k++) {
      const px = r.x + 12 + ((plot.variant * 997 + k * 37) % 90);
      const py = r.y + 16 + ((plot.variant * 571 + k * 53) % 90);
      ctx.beginPath();
      ctx.arc(px, py, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (plot.crop) {
      const stage = growthStage(plot);
      drawPlant(ctx, plot.crop, stage, r.x + r.w / 2, r.y + r.h - 26, 64, time, plot.variant);
      if (stage === 3) {
        ctx.strokeStyle = 'rgba(255, 217, 78, 0.9)';
        ctx.lineWidth = 3;
        rr(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 9);
        ctx.stroke();
      }
    }
    if (plot.weed) drawWeed(ctx, r.x + 22, r.y + r.h - 30, 56, time, plot.variant);
    // Moisture bar.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    rr(ctx, r.x + 8, r.y + r.h - 10, r.w - 16, 6, 3);
    ctx.fill();
    ctx.fillStyle = plot.moisture >= 20 ? '#5aaae6' : '#e08a4e';
    rr(ctx, r.x + 8, r.y + r.h - 10, (r.w - 16) * clamp(plot.moisture / 100, 0, 1), 6, 3);
    ctx.fill();
    // Hover highlight + what the tool would do.
    if (game.mouse.inside && plotAt(game, game.mouse.x, game.mouse.y) === i) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2.5;
      rr(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 9);
      ctx.stroke();
    }
  });
  // Status strip under the beds.
  const sy = GRID.y0 + GRID.rows * (GRID.plotH + GRID.gapY) + 14;
  text(ctx, game.weather === 'rain' ? '☂ It rained — every bed is soaked.' : `Forecast: ${game.forecast === 'rain' ? 'rain tomorrow — the beds will soak' : 'sunny tomorrow'}`, GRID.x0, sy + 16, 13, '#f2f7e8', '600');
  text(ctx, 'How to play: pick a seed (1-6), click a bed to plant · W waters · E picks ripe crops · R shovels weeds · Space ends the day', GRID.x0, sy + 38, 12, '#dcecc8', '500');
  game.log.slice(-2).forEach((line, i) => {
    text(ctx, line, GRID.x0, sy + 62 + i * 20, 12, '#ffffff', '600');
  });
  // The tool in hand, drawn at the cursor.
  if (game.mouse.inside && game.screen === 'play' && game.night <= 0) {
    const { x, y } = game.mouse;
    if (game.tool === 'water') {
      drawWateringCan(ctx, x, y - 6, 1.15);
      const hover = plotAt(game, x, y);
      if (hover >= 0) drawDroplets(ctx, x, y - 6, time);
    } else if (game.tool === 'plant') {
      const crop = CROP_BY_ID[game.selectedSeed];
      ctx.fillStyle = crop.color;
      rr(ctx, x - 14, y - 34, 28, 34, 5);
      ctx.fill();
      leaf(ctx, x, y - 30, -0.6, 12, crop.leaf, 4);
      text(ctx, crop.name, x, y - 40, 11, '#ffffff', '700', 'center');
    } else if (game.tool === 'harvest') {
      drawToolIcon(ctx, 'harvest', x, y - 8, 40);
    } else {
      drawToolIcon(ctx, 'shovel', x, y - 8, 40);
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function overlay(ctx, alpha) {
  ctx.fillStyle = `rgba(20, 40, 24, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function drawTitle(ctx, game, rects, time) {
  overlay(ctx, 0.82);
  // A little garden vignette behind the title.
  drawPlant(ctx, 'tomato', 3, 300, 470, 110, time, 0.13);
  drawPlant(ctx, 'pumpkin', 2, 980, 480, 120, time, 0.47);
  drawPlant(ctx, 'carrot', 2, 380, 480, 90, time, 0.71);
  drawPlant(ctx, 'strawberry', 3, 900, 470, 100, time, 0.29);
  text(ctx, 'Sprout Hollow', VIEW.w / 2, 180, 64, '#f2f7e8', '800', 'center');
  text(ctx, 'a cozy gardening game', VIEW.w / 2, 222, 22, '#cfe8b8', '500', 'center');
  text(ctx, 'Plant seeds, water them, chase the seasons — and earn 400 coins', VIEW.w / 2, 300, 18, '#ffffff', '600', 'center');
  text(ctx, 'before the 28-day year runs out.', VIEW.w / 2, 326, 18, '#ffffff', '600', 'center');
  text(ctx, 'Six crops, four seasons, weeds, rain and one very thirsty garden.', VIEW.w / 2, 372, 15, '#dcecc8', '500', 'center');
  text(ctx, 'Mouse to plant, water and pick · keys 1-6 seeds · Q W E R tools · Space ends the day', VIEW.w / 2, 410, 14, '#bcd8a8', '500', 'center');
  const b = rects.start;
  ctx.fillStyle = '#f2c14e';
  rr(ctx, b.x, b.y, b.w, b.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 3;
  rr(ctx, b.x, b.y, b.w, b.h, 16);
  ctx.stroke();
  text(ctx, 'Start Gardening', b.x + b.w / 2, b.y + 41, 22, '#5a4300', '800', 'center');
  text(ctx, 'or press Enter', VIEW.w / 2, 648, 12, '#8ab078', '500', 'center');
}

function drawEndScreen(ctx, game, rects, time) {
  const won = game.screen === 'won';
  overlay(ctx, 0.85);
  const stars = won ? starCount(game) : 0;
  text(ctx, won ? 'Harvest Festival!' : 'The Year Has Ended', VIEW.w / 2, 190, 52, '#f2f7e8', '800', 'center');
  if (won) {
    for (let i = 0; i < 3; i++) {
      const sx = VIEW.w / 2 - 70 + i * 70;
      const lit = i < stars;
      ctx.fillStyle = lit ? '#ffd94e' : 'rgba(255,255,255,0.25)';
      ctx.font = `800 56px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('★', sx, 280);
    }
    text(ctx, `You earned ${wealth(game)} coins — the ${GOAL_COINS}-coin goal is beaten!`, VIEW.w / 2, 330, 20, '#ffffff', '600', 'center');
  } else {
    text(ctx, `You finished with ${wealth(game)} coins — short of the ${GOAL_COINS}-coin goal.`, VIEW.w / 2, 300, 20, '#ffffff', '600', 'center');
    text(ctx, 'The garden keeps its secrets for next year. Try a faster crop,', VIEW.w / 2, 332, 16, '#dcecc8', '500', 'center');
    text(ctx, 'or plant what the season favours.', VIEW.w / 2, 356, 16, '#dcecc8', '500', 'center');
  }
  text(ctx, `Planted ${game.stats.planted} · watered ${game.stats.watered} · harvested ${game.stats.harvested} · weeds pulled ${game.stats.weedsPulled} · earned ${game.stats.earned} coins`, VIEW.w / 2, 420, 15, '#cfe8b8', '600', 'center');
  const b = rects.again;
  ctx.fillStyle = '#f2c14e';
  rr(ctx, b.x, b.y, b.w, b.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 3;
  rr(ctx, b.x, b.y, b.w, b.h, 16);
  ctx.stroke();
  text(ctx, 'Garden Again', b.x + b.w / 2, b.y + 41, 22, '#5a4300', '800', 'center');
}

export function drawGame(ctx, game, rects, time) {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  if (game.screen === 'title') {
    // A quiet garden behind the title card.
    drawGarden(ctx, game, rects, time);
    drawSidebar(ctx, game, rects, time);
    drawTopBar(ctx, game, rects, time);
    drawTitle(ctx, game, rects, time);
    return;
  }
  drawTopBar(ctx, game, rects, time);
  drawSidebar(ctx, game, rects, time);
  drawGarden(ctx, game, rects, time);
  if (game.night > 0) {
    overlay(ctx, game.night * 0.55);
    text(ctx, game.day > TOTAL_DAYS ? 'The year turns…' : `Night falls — Day ${game.day} begins`, VIEW.w / 2, VIEW.h / 2, 30, '#ffffff', '800', 'center');
  }
  if (game.screen === 'won' || game.screen === 'lost') drawEndScreen(ctx, game, rects, time);
}
