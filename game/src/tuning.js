// Mira's Harvest — every number that tunes the garden lives here and nowhere
// else: the field size, the seasons, the six crops, water, pests, prices and
// the score. The simulation reads this file; the renderer reads it too, so a
// tuning change shows up everywhere at once.

export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step, in seconds — 60 steps a second, any display rate. */
export const STEP = 1 / 60;

export const DAYS_PER_SEASON = 10;
export const SEASONS = [
  { name: 'Spring', short: 'SPR', sky: '#bfe3c0', soil: '#7a5230', accent: '#5da864', leaf: '#4e9a51' },
  { name: 'Summer', short: 'SUM', sky: '#ffe9a8', soil: '#8a5f36', accent: '#e8a13a', leaf: '#3f8f3f' },
  { name: 'Autumn', short: 'AUT', sky: '#ffd2a0', soil: '#6e4a28', accent: '#d97b2b', leaf: '#c07a2e' },
  { name: 'Winter', short: 'WIN', sky: '#dfe9f2', soil: '#5d4630', accent: '#7fa8c9', leaf: '#5a7d5a' },
];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length; // 40 days, then the festival
export const FESTIVAL_DAY = TOTAL_DAYS;

/** Growth stages, by progress: seed, sprout, growing, ripe. */
export const STAGES = ['seed', 'sprout', 'growing', 'ripe'];

/**
 * The six crops. days = nights to ripen at neutral growth. fav = the season a
 * crop loves (1.5x growth, 1.5x sell price); hate = the season it dislikes
 * (0.5x growth, 0.8x price). Fast carrots pay quickly and little; the Golden
 * Pumpkin takes 12 nights and is the whole point of the forty days.
 */
export const CROPS = [
  { id: 'carrot', name: 'Carrot', days: 3, seed: 3, sell: 8, fav: 0, hate: 1, colour: '#ff7f2a', leaf: '#58a34c' },
  { id: 'strawberry', name: 'Strawberry', days: 4, seed: 5, sell: 14, fav: 0, hate: 2, colour: '#e83e5c', leaf: '#3f9e4d' },
  { id: 'tomato', name: 'Tomato', days: 4, seed: 6, sell: 18, fav: 1, hate: 3, colour: '#e23b2e', leaf: '#4c9a45' },
  { id: 'sunflower', name: 'Sunflower', days: 5, seed: 8, sell: 22, fav: 1, hate: 3, colour: '#f2c230', leaf: '#4e8f3e' },
  { id: 'pumpkin', name: 'Pumpkin', days: 7, seed: 12, sell: 35, fav: 2, hate: 0, colour: '#f07f13', leaf: '#3e8f3a' },
  { id: 'golden', name: 'Golden Pumpkin', days: 12, seed: 120, sell: 120, fav: 2, hate: 0, colour: '#ffd94a', leaf: '#3e8f3a', quest: true },
];
export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/** The six beds, 3 across and 2 down, in garden coordinates. */
export const BED_RECTS = [
  { x: 236, y: 148, w: 244, h: 152 },
  { x: 506, y: 148, w: 244, h: 152 },
  { x: 776, y: 148, w: 244, h: 152 },
  { x: 236, y: 328, w: 244, h: 152 },
  { x: 506, y: 328, w: 244, h: 152 },
  { x: 776, y: 328, w: 244, h: 152 },
];

export const WATER = {
  canMax: 100, // what the watering can holds
  perUse: 25, // water poured per watering
  moistureGain: 45, // moisture one watering adds to a bed
  decay: 25, // moisture a bed loses overnight (season-adjusted)
  rainGain: 50, // moisture rain adds to every bed
  droughtLoss: 25, // extra moisture a drought day takes from every bed
};

export const PESTS = {
  aphidDayChance: 0.25, // a planted bed catches aphids on a given night (0.40 in summer)
  aphidDrain: 0.15, // progress aphids eat per night on their bed
  ladybugPrice: 15, // coins for one ladybug (clears one bed's aphids, then guards it)
  crowAutumnChance: 0.2, // a ripe crop is stolen on an autumn night without a scarecrow
  scarecrowPrice: 20, // coins; guards every bed for 5 nights
  scarecrowDays: 5,
};

export const WEATHER = {
  sunny: 0.55, // morning roll weights; they always sum to 1
  rain: 0.2,
  cloudy: 0.15,
  drought: 0.1,
  droughtSummer: 0.2, // summer rolls drought twice as often
};

export const START = {
  coins: 40,
  seeds: { carrot: 3, strawberry: 2, tomato: 2, sunflower: 1, pumpkin: 1, golden: 1 },
  water: 100,
};

export const SCORE = {
  ripeStanding: 10, // points per ripe crop still standing at the festival
  goldenBonus: 500, // points for bringing the Golden Pumpkin to the festival
  festivalCoins: 100, // coins the festival pays for a golden pumpkin
};

export const PALETTE = {
  backdrop: '#2c3a2e',
  panel: '#f7f1dd',
  panelEdge: '#8a6d4b',
  text: '#2b2118',
  muted: '#7a6a55',
  topbar: '#243626',
  topbarText: '#f4eeda',
  gold: '#f2c230',
  red: '#d94f3d',
  green: '#4e9a51',
  water: '#4fa8d8',
  bedEdge: '#5d3f24',
  well: '#8a8f96',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Screens the game moves between. */
export const SCREENS = {
  title: 'title',
  play: 'play',
  paused: 'paused',
  festival: 'festival',
};

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'miras-harvest.best';
