// The autopilot: the fixed morning routine the screenshot staging runs.
// It only calls the same public actions a player can click (plant, water,
// harvest, sell, ladybug), so every staged shot is a real run of the
// real simulation — nothing is hand-placed.
import { CROP_INDEX, CAN_PER_WATER, LADYBUG_COST } from "./catalog.js";
import { doPlant, doWater, doRefill, doHarvest, doSellAll, doLadybug } from "./plot.js";

export function plantIn(g, bedIdx, key) {
  g.picked = CROP_INDEX[key];
  return doPlant(g, bedIdx);
}

// Water every planted bed, refilling at the well whenever the can runs
// low, and finish with a full can — Mira always holds a full can in
// the morning shots.
export function waterAndRefill(g) {
  for (let i = 0; i < 6; i++) {
    if (!g.beds[i].crop) continue;
    if (g.can < CAN_PER_WATER) doRefill(g);
    doWater(g, i);
  }
  doRefill(g);
}

export function harvestRipe(g, keepGolden) {
  for (let i = 0; i < 6; i++) {
    const bed = g.beds[i];
    if (bed.crop && bed.progress >= 1 && !(keepGolden && bed.crop === "golden")) {
      doHarvest(g, i);
    }
  }
}

export function sellKeepingGolden(g) {
  return doSellAll(g);
}

// Aphids are cleared the morning after they appear, before they can
// sting that night — one ladybug per bed, while the coins last.
export function clearAphids(g) {
  for (let i = 0; i < 6; i++) {
    if (g.beds[i].aphids && g.coins >= LADYBUG_COST) doLadybug(g, i);
  }
}
