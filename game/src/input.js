// Sprout Hollow — input: mouse and keyboard, and the clickable geometry.
// One file, one job: turn clicks and keys into game actions. It owns every
// button's rectangle, and the renderer imports the same rectangles so what
// you see is exactly what you can click.
import { CROPS, SIDEBAR, VIEW } from './config.js';
import { buySeed, endDay, plotAt, resetWorld, sellBasket, useToolOnPlot, TOOL_PLANT, TOOL_WATER, TOOL_HARVEST, TOOL_SHOVEL } from './world.js';

export const TOOLS = [
  { id: TOOL_PLANT, name: 'Trowel', key: 'Q', hint: 'Plant' },
  { id: TOOL_WATER, name: 'Watering Can', key: 'W', hint: 'Water' },
  { id: TOOL_HARVEST, name: 'Harvest Hand', key: 'E', hint: 'Pick' },
  { id: TOOL_SHOVEL, name: 'Shovel', key: 'R', hint: 'Dig' },
];

/** Every clickable rectangle, in canvas pixels. The renderer draws from these. */
export function uiRects() {
  const packets = CROPS.map((crop, i) => ({
    crop,
    x: SIDEBAR.x,
    y: SIDEBAR.seedY + i * (SIDEBAR.seedH + SIDEBAR.seedGap),
    w: SIDEBAR.w,
    h: SIDEBAR.seedH,
    buy: { x: SIDEBAR.x + SIDEBAR.w - 58, y: SIDEBAR.seedY + i * (SIDEBAR.seedH + SIDEBAR.seedGap) + 30, w: 52, h: 22 },
  }));
  const tools = TOOLS.map((tool, i) => ({
    tool,
    x: SIDEBAR.x + (i % 2) * (SIDEBAR.w / 2 + 4),
    y: SIDEBAR.toolY + Math.floor(i / 2) * (SIDEBAR.toolH + 8),
    w: SIDEBAR.w / 2 - 4,
    h: SIDEBAR.toolH,
  }));
  return {
    packets,
    tools,
    endDay: { x: 1088, y: 12, w: 180, h: 52 },
    mute: { x: 1024, y: 12, w: 52, h: 52 },
    sell: { x: SIDEBAR.x, y: SIDEBAR.basketY + 118, w: SIDEBAR.w, h: 34 },
    start: { x: VIEW.w / 2 - 130, y: 560, w: 260, h: 64 },
    again: { x: VIEW.w / 2 - 130, y: 560, w: 260, h: 64 },
  };
}

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Which tool a key picks, if any — shared by the key handler and the help text. */
export function toolForKey(key) {
  const k = key.toLowerCase();
  if (k === 'q') return TOOL_PLANT;
  if (k === 'w') return TOOL_WATER;
  if (k === 'e') return TOOL_HARVEST;
  if (k === 'r') return TOOL_SHOVEL;
  return null;
}

function toCanvas(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW.w,
    y: ((clientY - rect.top) / rect.height) * VIEW.h,
  };
}

/**
 * Wire the canvas up. `fx` is the sound hook: fx.play(name) after each action.
 * Returns a small handle the main loop uses to read the hovered plot.
 */
export function attachInput(canvas, game, fx) {
  const rects = uiRects();

  function clickAt(x, y) {
    if (game.screen === 'title') {
      if (inside(rects.start, x, y)) {
        game.screen = 'play';
        fx.play('start');
      }
      return;
    }
    if (game.screen === 'won' || game.screen === 'lost') {
      if (inside(rects.again, x, y)) {
        const fresh = resetWorld(game);
        Object.assign(game, fresh);
        fx.play('start');
      }
      return;
    }
    if (game.night > 0) return;
    if (inside(rects.endDay, x, y)) {
      endDay(game);
      game.night = 1;
      fx.play('night');
      return;
    }
    if (inside(rects.mute, x, y)) {
      game.muted = !game.muted;
      return;
    }
    for (const p of rects.packets) {
      if (inside(p.buy, x, y)) {
        const r = buySeed(game, p.crop.id);
        if (r.ok) fx.play(r.sound);
        else fx.play('error');
        return;
      }
      if (inside(p, x, y)) {
        game.selectedSeed = p.crop.id;
        game.tool = TOOL_PLANT;
        fx.play('click');
        return;
      }
    }
    for (const t of rects.tools) {
      if (inside(t, x, y)) {
        game.tool = t.tool.id;
        fx.play('click');
        return;
      }
    }
    if (inside(rects.sell, x, y)) {
      const r = sellBasket(game);
      fx.play(r.ok ? r.sound : 'error');
      return;
    }
    const plot = plotAt(game, x, y);
    if (plot >= 0) {
      const r = useToolOnPlot(game, plot);
      if (r.sound) fx.play(r.sound);
    }
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(canvas, e.clientX, e.clientY);
    game.mouse.x = p.x;
    game.mouse.y = p.y;
    game.mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    game.mouse.inside = false;
  });
  canvas.addEventListener('click', (e) => {
    const p = toCanvas(canvas, e.clientX, e.clientY);
    clickAt(p.x, p.y);
  });
  window.addEventListener('keydown', (e) => {
    if (game.screen !== 'play') {
      if ((e.key === 'Enter' || e.key === ' ') && game.screen === 'title') clickAt(rects.start.x + 10, rects.start.y + 10);
      return;
    }
    const k = e.key.toLowerCase();
    const seedIndex = ['1', '2', '3', '4', '5', '6'].indexOf(k);
    if (seedIndex >= 0) {
      game.selectedSeed = CROPS[seedIndex].id;
      game.tool = TOOL_PLANT;
      fx.play('click');
      return;
    }
    if (k === 'q') { game.tool = TOOL_PLANT; fx.play('click'); }
    else if (k === 'w') { game.tool = TOOL_WATER; fx.play('click'); }
    else if (k === 'e') { game.tool = TOOL_HARVEST; fx.play('click'); }
    else if (k === 'r') { game.tool = TOOL_SHOVEL; fx.play('click'); }
    else if (k === 'm') { game.muted = !game.muted; }
    else if (k === ' ' || k === 'enter') {
      e.preventDefault();
      endDay(game);
      game.night = 1;
      fx.play('night');
    }
  });
  return rects;
}
