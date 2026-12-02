// Sprout Hollow — screenshot scenes behind ?shot=cover|plant|water|harvest.
// Each scene sets up a real game state (a fresh seeded world, real plots,
// real crops at real growth stages, a real tool in hand) and then the render
// loop draws it. Nothing here draws a picture: the frame is what the game
// itself looks like at that moment, so the same seed always gives the same
// frame. The clock is frozen, so sparkles and droplets never move between
// runs.
import { GRID } from './config.js';
import { plotRect } from './world.js';

function plantAt(game, row, col, crop, growth, moisture = 80, weed = false) {
  const plot = game.plots[row * GRID.cols + col];
  plot.crop = crop;
  plot.growth = growth;
  plot.moisture = moisture;
  plot.weed = weed;
  return plot;
}

function hoverPlot(game, row, col) {
  const r = plotRect(row * GRID.cols + col);
  game.mouse.x = r.x + r.w / 2 + 10;
  game.mouse.y = r.y + r.h / 2;
  game.mouse.inside = true;
}

/** Stage a scene. Returns the game, ready to render. */
export function applyShot(game, name) {
  game.screen = 'play';
  game.shot = name;
  game.shotTime = 1.6;
  game.log = [];
  if (name === 'cover') {
    game.day = 12;
    game.coins = 186;
    game.weather = 'sunny';
    game.forecast = 'rain';
    game.seeds = { carrot: 4, tomato: 3, strawberry: 2, pumpkin: 2, melon: 1, turnip: 3 };
    game.basket = { carrot: 5, tomato: 3 };
    game.tool = 'water';
    game.selectedSeed = 'tomato';
    // Every growth stage on show, across the beds.
    plantAt(game, 0, 0, 'carrot', 0.4, 70);
    plantAt(game, 0, 1, 'carrot', 2, 90);
    plantAt(game, 0, 2, 'tomato', 1.2, 60);
    plantAt(game, 0, 3, 'tomato', 3, 85);
    plantAt(game, 0, 4, 'strawberry', 2.2, 75);
    plantAt(game, 0, 5, 'strawberry', 4, 95);
    plantAt(game, 0, 6, 'pumpkin', 1.5, 55);
    plantAt(game, 0, 7, 'pumpkin', 5, 90);
    plantAt(game, 1, 0, 'melon', 2.5, 65);
    plantAt(game, 1, 1, 'melon', 6, 88);
    plantAt(game, 1, 2, 'turnip', 1, 70);
    plantAt(game, 1, 3, 'turnip', 3, 92);
    plantAt(game, 1, 4, 'carrot', 1.6, 50);
    plantAt(game, 1, 5, 'tomato', 2.4, 78);
    plantAt(game, 1, 6, 'strawberry', 0.8, 62);
    plantAt(game, 2, 1, 'pumpkin', 3.4, 80);
    plantAt(game, 2, 3, 'tomato', 3, 84);
    plantAt(game, 2, 5, 'carrot', 2, 86);
    plantAt(game, 3, 2, 'melon', 4.2, 72);
    plantAt(game, 3, 4, 'turnip', 3, 90);
    plantAt(game, 3, 6, 'strawberry', 4, 93);
    game.plots[3 * GRID.cols + 0].weed = true;
    game.log = ['Summer day 12 — the beds are bursting.', 'The watering can is out: two beds are thirsty.'];
    hoverPlot(game, 1, 4);
  } else if (name === 'plant') {
    game.day = 2;
    game.coins = 34;
    game.weather = 'sunny';
    game.forecast = 'sunny';
    game.seeds = { carrot: 6, tomato: 4, strawberry: 3, pumpkin: 2, melon: 1, turnip: 2 };
    game.tool = 'plant';
    game.selectedSeed = 'tomato';
    plantAt(game, 0, 0, 'carrot', 0.3, 80);
    plantAt(game, 0, 1, 'carrot', 0.6, 82);
    plantAt(game, 0, 3, 'tomato', 0.2, 78);
    plantAt(game, 1, 2, 'strawberry', 0.4, 76);
    game.log = ['Spring day 2 — first seeds in the ground.', 'Cherry Tomato selected: pick a bed and click to plant.'];
    hoverPlot(game, 0, 4);
  } else if (name === 'water') {
    game.day = 6;
    game.coins = 58;
    game.weather = 'sunny';
    game.forecast = 'rain';
    game.seeds = { carrot: 3, tomato: 2, strawberry: 2, pumpkin: 1, melon: 1, turnip: 2 };
    game.tool = 'water';
    game.selectedSeed = 'carrot';
    plantAt(game, 0, 0, 'carrot', 1.4, 8);
    plantAt(game, 0, 1, 'tomato', 2.1, 12);
    plantAt(game, 0, 2, 'tomato', 1.8, 5);
    plantAt(game, 0, 3, 'strawberry', 2.6, 15);
    plantAt(game, 1, 0, 'pumpkin', 1.2, 10);
    plantAt(game, 1, 1, 'pumpkin', 2.2, 70);
    plantAt(game, 1, 3, 'carrot', 2, 88);
    plantAt(game, 2, 2, 'turnip', 1.4, 9);
    game.log = ['Dry spell! Four beds are thirsty — water them or they stall.', 'Rain is forecast for tomorrow.'];
    hoverPlot(game, 0, 1);
  } else if (name === 'harvest') {
    game.day = 20;
    game.coins = 312;
    game.weather = 'sunny';
    game.forecast = 'sunny';
    game.seeds = { carrot: 2, tomato: 2, strawberry: 1, pumpkin: 3, melon: 0, turnip: 4 };
    game.basket = { pumpkin: 3, tomato: 6, carrot: 8, strawberry: 2 };
    game.tool = 'harvest';
    game.selectedSeed = 'pumpkin';
    plantAt(game, 0, 0, 'pumpkin', 5, 85);
    plantAt(game, 0, 1, 'pumpkin', 5, 88);
    plantAt(game, 0, 2, 'tomato', 3, 80);
    plantAt(game, 0, 3, 'tomato', 3, 84);
    plantAt(game, 0, 4, 'carrot', 2, 90);
    plantAt(game, 0, 5, 'carrot', 2, 86);
    plantAt(game, 0, 6, 'strawberry', 4, 82);
    plantAt(game, 1, 0, 'pumpkin', 5, 90);
    plantAt(game, 1, 2, 'tomato', 3, 78);
    plantAt(game, 1, 4, 'turnip', 3, 88);
    plantAt(game, 1, 6, 'carrot', 2, 84);
    plantAt(game, 2, 1, 'pumpkin', 3.6, 70);
    plantAt(game, 2, 3, 'tomato', 2.2, 74);
    plantAt(game, 3, 5, 'turnip', 3, 92);
    game.log = ['Autumn day 20 — the pumpkins are ripe and sparkling.', 'Pick them with the harvest hand, then sell the basket.'];
    hoverPlot(game, 0, 0);
  } else {
    game.shot = null;
  }
  return game;
}

export const SHOT_NAMES = ['cover', 'plant', 'water', 'harvest'];

/** One line per shot, for shots.json and the README. */
export function describeShot(name) {
  return {
    cover: 'Summer day 12 — every growth stage, watering can in hand',
    plant: 'Spring day 2 — first seeds going into the beds',
    water: 'Dry spell — the can over a thirsty bed, rain forecast',
    harvest: 'Autumn day 20 — ripe pumpkins sparkling, basket full',
  }[name] ?? 'a plain garden';
}
