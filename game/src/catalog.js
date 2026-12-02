// The catalogue: every number the garden runs on. Crops, seasons, weather
// and the economy live here and nowhere else, so tuning never means
// hunting through the simulation or the drawing code.
import { hash01 } from "./kernel.js";

export const SEASON_NAMES = ["Spring", "Summer", "Autumn", "Winter"];
export const SEASON_KEYS = ["spring", "summer", "autumn", "winter"];
export const SEASON_TINTS = ["#dcecc9", "#f4e3a2", "#f0c49c", "#dde3e8"];
export const DAYS_PER_SEASON = 10;
export const FESTIVAL_DAY = 40;
export const START_COINS = 40;

export const CAN_MAX = 100;
export const CAN_PER_WATER = 20;
export const MOISTURE_PER_WATER = 40;
export const BED_MOISTURE_START = 40;

export const LADYBUG_COST = 15;
export const SCARECROW_COST = 20;
export const SCARECROW_DAYS = 5;
export const RICH_DAYS = 3;
export const RICH_MULT = 1.3;
export const STING_LOSS = 0.12;
export const APHID_CHANCE = 0.12;
export const APHID_FIRST_DAY = 6;
export const CROW_CHANCE = 0.22;
export const WIN_BONUS = 500;

// season is an index into SEASON_NAMES: 0 spring, 1 summer, 2 autumn, 3 winter.
export const CROPS = [
  { key: "carrot", name: "Carrot", days: 3, seed: 3, sell: 8, season: 0, leaf: "#3f9e4d", fruit: "#e86a2c", blurb: "Quick and cheap" },
  { key: "strawberry", name: "Strawberry", days: 4, seed: 5, sell: 11, season: 0, leaf: "#2f7d3a", fruit: "#e33e5f", blurb: "Sweet spring berries" },
  { key: "tomato", name: "Tomato", days: 4, seed: 6, sell: 14, season: 1, leaf: "#2f7d3a", fruit: "#e23b2e", blurb: "Summer reds" },
  { key: "sunflower", name: "Sunflower", days: 5, seed: 8, sell: 20, season: 1, leaf: "#3f7d2c", fruit: "#f2b705", blurb: "Tall and sunny" },
  { key: "pumpkin", name: "Pumpkin", days: 7, seed: 12, sell: 28, season: 2, leaf: "#2f6b2a", fruit: "#e8821e", blurb: "Autumn classic" },
  { key: "golden", name: "Golden Pumpkin", days: 12, seed: 120, sell: 120, season: 2, leaf: "#c99700", fruit: "#ffd94a", blurb: "The festival prize" },
];
export const CROP_INDEX = Object.fromEntries(CROPS.map((c, i) => [c.key, i]));

export const WEATHERS = [
  { key: "sun", label: "Sunny", delta: -18 },
  { key: "cloud", label: "Cloudy", delta: -12 },
  { key: "rain", label: "Rainy", delta: 35 },
  { key: "drought", label: "Drought", delta: -32 },
];

export function seasonIndexOf(day) {
  return Math.floor((day - 1) / DAYS_PER_SEASON) % 4;
}

export function seasonNameOf(day) {
  return SEASON_NAMES[seasonIndexOf(day)];
}

// Growth loves the crop's own season, tolerates a neighbouring one and
// crawls in the opposite season. Distance is measured around the wheel,
// so Winter neighbours both Autumn and Spring.
export function growthFactor(cropSeason, day) {
  const now = seasonIndexOf(day);
  let d = Math.abs(cropSeason - now);
  d = Math.min(d, 4 - d);
  return d === 0 ? 1.5 : d === 1 ? 1.0 : 0.5;
}

// The market pays 1.5x in season and 0.8x out of it.
export function priceFactor(cropSeason, day) {
  return cropSeason === seasonIndexOf(day) ? 1.5 : 0.8;
}

export function weatherOf(seed, day) {
  const r = hash01(seed, day, 11);
  if (r < 0.42) return WEATHERS[0];
  if (r < 0.68) return WEATHERS[1];
  if (r < 0.88) return WEATHERS[2];
  return WEATHERS[3];
}

export function jitterOf(seed, day, cropIdx) {
  return 0.9 + hash01(seed, day, 100 + cropIdx) * 0.2;
}

export function priceOf(crop, day, seed) {
  const idx = CROP_INDEX[crop.key];
  const raw = crop.sell * priceFactor(crop.season, day) * jitterOf(seed, day, idx);
  return Math.max(1, Math.round(raw));
}

// Four visible stages. A sprout turns into a growing plant at 62% so a
// sunflower three nights in still reads as a sprout on the spring shot.
export function stageOf(progress) {
  if (progress >= 1) return "ripe";
  if (progress >= 0.62) return "growing";
  if (progress >= 0.3) return "sprout";
  return "seed";
}
