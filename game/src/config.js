// Sprout Hollow — tuning: crops, seasons, economy and layout.
// One file, one job: every number the game balances on lives here, so a
// balance tweak never touches the world, the input or the renderer.
export const VIEW = { w: 1280, h: 800 };

export const SEASONS = [
  { name: 'Spring', days: 7, color: '#7cc46a', sky: '#cfeec0', rain: 0.32 },
  { name: 'Summer', days: 7, color: '#f2c14e', sky: '#ffedb0', rain: 0.14 },
  { name: 'Autumn', days: 7, color: '#e08a4e', sky: '#f8cf9a', rain: 0.30 },
  { name: 'Winter', days: 7, color: '#7fb2d9', sky: '#d5e7f4', rain: 0.20 },
];
export const TOTAL_DAYS = 28;
export const GOAL_COINS = 400;

export const CROPS = [
  { id: 'carrot', name: 'Sunny Carrot', seed: 3, sell: 9, days: 2, seasons: ['Spring', 'Summer', 'Autumn'], color: '#e8833a', leaf: '#4d9e3f', blurb: 'Fast and forgiving' },
  { id: 'tomato', name: 'Cherry Tomato', seed: 5, sell: 16, days: 3, seasons: ['Spring', 'Summer'], color: '#d9382b', leaf: '#3f8f3a', blurb: 'Loves warm sun' },
  { id: 'strawberry', name: 'Star Strawberry', seed: 7, sell: 26, days: 4, seasons: ['Spring'], color: '#e83a6e', leaf: '#3f7d33', blurb: 'Spring sweetheart' },
  { id: 'pumpkin', name: 'Golden Pumpkin', seed: 9, sell: 38, days: 5, seasons: ['Autumn'], color: '#ef8f1f', leaf: '#5a8f2f', blurb: 'Autumn showpiece' },
  { id: 'melon', name: 'Moon Melon', seed: 12, sell: 64, days: 6, seasons: ['Summer'], color: '#8fbf6f', leaf: '#2f7d4f', blurb: 'Slow, huge payoff' },
  { id: 'turnip', name: 'Frost Turnip', seed: 4, sell: 13, days: 3, seasons: ['Winter', 'Autumn'], color: '#b678c9', leaf: '#6fae4e', blurb: 'Thrives in the cold' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/** The garden bed: 4 long beds of 8 plots each. */
export const GRID = { cols: 8, rows: 4, x0: 262, y0: 100, plotW: 116, plotH: 128, gapX: 10, gapY: 18 };

/** Sidebar geometry, shared by input hit-testing and the renderer. */
export const SIDEBAR = { x: 12, w: 232, seedY: 92, seedH: 56, seedGap: 5, toolY: 474, toolH: 40, basketY: 580 };

export const START = {
  coins: 40,
  seeds: { carrot: 6, tomato: 4, strawberry: 3, pumpkin: 2, melon: 1, turnip: 2 },
};

/** Watering and drying, in moisture points (0-100) per plot. */
export const WATER = { canAdds: 55, dailyDrain: 35, growthNeeds: 20, rainSets: 100 };

export const WEED_CHANCE = 0.14;
export const GOAL_STARS = [400, 550, 750];

/** Season of a 1-based day, and the day's index inside its season. */
export function seasonOf(day) {
  let d = day - 1;
  for (const s of SEASONS) {
    if (d < s.days) return { season: s, dayInSeason: d + 1 };
    d -= s.days;
  }
  return { season: SEASONS[SEASONS.length - 1], dayInSeason: SEASONS[SEASONS.length - 1].days };
}

/** Growth points a watered crop gains in one day (1 in-season, half out). */
export function dailyGrowth(crop, seasonName) {
  return crop.seasons.includes(seasonName) ? 1 : 0.5;
}
