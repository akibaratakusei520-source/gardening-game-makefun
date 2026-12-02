// Sprout Hollow — the world: garden state, planting, watering, harvest,
// the shop, the day cycle, weeds, weather and the win/lose goal.
// One file, one job: the rules. It knows nothing about the canvas or the
// mouse; input and rendering call in here.
import { CROPS, CROP_BY_ID, GRID, SEASONS, START, TOTAL_DAYS, GOAL_COINS, WATER, WEED_CHANCE, GOAL_STARS, seasonOf, dailyGrowth } from './config.js';
import { mulberry32, randInt, randPick, clamp } from './random.js';

export const TOOL_PLANT = 'plant';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const TOOL_SHOVEL = 'shovel';

/** One garden plot: a crop (or none), its growth, moisture and weeds. */
export function emptyPlot(rng) {
  return { crop: null, growth: 0, moisture: 55, weed: false, variant: rng(), sway: rng() * Math.PI * 2 };
}

export function createWorld(seed = 1) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < GRID.cols * GRID.rows; i++) plots.push(emptyPlot(rng));
  return {
    seed,
    rng,
    day: 1,
    coins: START.coins,
    seeds: { ...START.seeds },
    basket: {},
    plots,
    tool: TOOL_PLANT,
    selectedSeed: 'carrot',
    weather: 'sunny',
    forecast: randPick(rng, ['sunny', 'sunny', 'rain']),
    screen: 'title',
    log: ['Welcome to Sprout Hollow! Plant seeds, keep them watered, harvest and sell.'],
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, weedsPulled: 0 },
    night: 0,
    mouse: { x: -100, y: -100, inside: false },
    shot: null,
  };
}

/** 0 = sprout, 1 = growing, 2 = nearly ripe, 3 = ready to pick. */
export function growthStage(plot) {
  if (!plot.crop) return -1;
  const crop = CROP_BY_ID[plot.crop];
  const p = plot.growth / crop.days;
  if (p >= 1) return 3;
  if (p >= 0.6) return 2;
  if (p >= 0.25) return 1;
  return 0;
}

export function isReady(plot) {
  return plot.crop !== null && growthStage(plot) === 3;
}

export function seasonName(game) {
  return seasonOf(game.day).season.name;
}

export function basketValue(game) {
  let v = 0;
  for (const [id, n] of Object.entries(game.basket)) v += n * CROP_BY_ID[id].sell;
  return v;
}

export function wealth(game) {
  return game.coins + basketValue(game);
}

export function say(game, text) {
  game.log.push(text);
  if (game.log.length > 3) game.log.shift();
}

export function plotAt(game, px, py) {
  const col = Math.floor((px - GRID.x0) / (GRID.plotW + GRID.gapX));
  const row = Math.floor((py - GRID.y0) / (GRID.plotH + GRID.gapY));
  if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return -1;
  const lx = px - GRID.x0 - col * (GRID.plotW + GRID.gapX);
  const ly = py - GRID.y0 - row * (GRID.plotH + GRID.gapY);
  if (lx > GRID.plotW || ly > GRID.plotH) return -1;
  return row * GRID.cols + col;
}

export function plotRect(i) {
  const col = i % GRID.cols;
  const row = Math.floor(i / GRID.cols);
  return {
    x: GRID.x0 + col * (GRID.plotW + GRID.gapX),
    y: GRID.y0 + row * (GRID.plotH + GRID.gapY),
    w: GRID.plotW,
    h: GRID.plotH,
  };
}

function plantSeed(game, i) {
  const plot = game.plots[i];
  const crop = CROP_BY_ID[game.selectedSeed];
  if (plot.crop) return { ok: false, sound: 'error', msg: 'Something already grows here.' };
  if (plot.weed) return { ok: false, sound: 'error', msg: 'Pull the weed first — use the shovel.' };
  if ((game.seeds[crop.id] ?? 0) <= 0) return { ok: false, sound: 'error', msg: `No ${crop.name} seeds left — buy more below.` };
  game.seeds[crop.id]--;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.moisture = Math.max(plot.moisture, 45);
  game.stats.planted++;
  return { ok: true, sound: 'plant', msg: `Planted a ${crop.name} seed. Keep it watered!` };
}

function waterPlot(game, i) {
  const plot = game.plots[i];
  if (!plot.crop && !plot.weed) return { ok: false, sound: 'error', msg: 'Nothing to water here yet.' };
  if (plot.moisture >= 98) return { ok: false, sound: 'error', msg: 'This soil is already soaked.' };
  plot.moisture = clamp(plot.moisture + WATER.canAdds, 0, 100);
  game.stats.watered++;
  return { ok: true, sound: 'water', msg: plot.crop ? 'Splish! Watered the ' + CROP_BY_ID[plot.crop].name + '.' : 'Watered the bare soil.' };
}

function harvestPlot(game, i) {
  const plot = game.plots[i];
  if (!plot.crop) return { ok: false, sound: 'error', msg: 'Nothing to pick here.' };
  if (!isReady(plot)) return { ok: false, sound: 'error', msg: 'Not ripe yet — give it another day or two.' };
  const crop = CROP_BY_ID[plot.crop];
  game.basket[crop.id] = (game.basket[crop.id] ?? 0) + 1;
  game.stats.harvested++;
  plot.crop = null;
  plot.growth = 0;
  return { ok: true, sound: 'harvest', msg: `Picked a ripe ${crop.name}! Sell it from the basket.` };
}

function shovelPlot(game, i) {
  const plot = game.plots[i];
  if (plot.weed) {
    plot.weed = false;
    game.stats.weedsPulled++;
    return { ok: true, sound: 'shovel', msg: 'Weed pulled. The bed is clear again.' };
  }
  if (plot.crop) {
    const name = CROP_BY_ID[plot.crop].name;
    plot.crop = null;
    plot.growth = 0;
    return { ok: true, sound: 'shovel', msg: `Dug up the ${name}. Sometimes you start over.` };
  }
  return { ok: false, sound: 'error', msg: 'Nothing to dig up here.' };
}

/** Apply the active tool to a plot; returns what happened (for sound + log). */
export function useToolOnPlot(game, i) {
  if (i < 0 || i >= game.plots.length) return { ok: false, sound: null, msg: '' };
  let result;
  if (game.tool === TOOL_PLANT) result = plantSeed(game, i);
  else if (game.tool === TOOL_WATER) result = waterPlot(game, i);
  else if (game.tool === TOOL_HARVEST) result = harvestPlot(game, i);
  else result = shovelPlot(game, i);
  if (result.msg) say(game, result.msg);
  return result;
}

/** Buy one seed packet of a crop, if the coins are there. */
export function buySeed(game, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (game.coins < crop.seed) {
    say(game, `Not enough coins for ${crop.name} seeds (${crop.seed} coins each).`);
    return { ok: false, sound: 'error' };
  }
  game.coins -= crop.seed;
  game.seeds[cropId] = (game.seeds[cropId] ?? 0) + 1;
  say(game, `Bought a ${crop.name} seed for ${crop.seed} coins.`);
  return { ok: true, sound: 'coin' };
}

/** Sell everything in the harvest basket. */
export function sellBasket(game) {
  const value = basketValue(game);
  if (value <= 0) {
    say(game, 'The basket is empty — harvest something ripe first.');
    return { ok: false, sound: 'error' };
  }
  game.coins += value;
  game.stats.earned += value;
  game.basket = {};
  say(game, `Sold the harvest for ${value} coins!`);
  return { ok: true, sound: 'coin' };
}

/** Advance one day: grow watered crops, dry the soil, sprout weeds, roll weather. */
export function endDay(game) {
  if (game.screen !== 'play') return;
  const season = seasonName(game);
  for (const plot of game.plots) {
    if (plot.crop) {
      let gain = 0;
      if (plot.moisture >= WATER.growthNeeds) gain = dailyGrowth(CROP_BY_ID[plot.crop], season);
      if (plot.weed) gain *= 0.5;
      plot.growth = Math.min(plot.growth + gain, CROP_BY_ID[plot.crop].days);
    } else if (!plot.weed && game.rng() < WEED_CHANCE) {
      plot.weed = true;
    }
    plot.moisture = clamp(plot.moisture - WATER.dailyDrain, 0, 100);
  }
  game.day++;
  const next = seasonOf(Math.min(game.day, TOTAL_DAYS));
  game.weather = game.forecast;
  game.forecast = game.rng() < next.season.rain ? 'rain' : 'sunny';
  if (game.weather === 'rain') {
    for (const plot of game.plots) plot.moisture = WATER.rainSets;
    say(game, 'Rain overnight! Every bed is soaked through.');
  }
  if (game.day > TOTAL_DAYS) {
    game.screen = wealth(game) >= GOAL_COINS ? 'won' : 'lost';
    return;
  }
  const now = seasonOf(game.day);
  if (now.dayInSeason === 1) say(game, `${now.season.name} has arrived — check what it favours!`);
  else if (game.weather === 'sunny') say(game, `Day ${game.day}: a bright ${now.season.name} morning.`);
  else say(game, `Day ${game.day}: rain is falling on ${now.season.name}.`);
}

export function starCount(game) {
  const w = wealth(game);
  if (w >= GOAL_STARS[2]) return 3;
  if (w >= GOAL_STARS[1]) return 2;
  return 1;
}

export function readyCount(game) {
  return game.plots.filter(isReady).length;
}

export function growingCount(game) {
  return game.plots.filter((p) => p.crop && !isReady(p)).length;
}

/** How many plots are thirsty (planted, moisture below the growth line). */
export function thirstyCount(game) {
  return game.plots.filter((p) => p.crop && p.moisture < WATER.growthNeeds).length;
}

/** Start a fresh run with the same seed (used by the title screen's replay). */
export function resetWorld(game) {
  const fresh = createWorld(game.seed);
  fresh.screen = 'play';
  return fresh;
}
