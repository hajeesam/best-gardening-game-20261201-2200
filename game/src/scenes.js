// The screenshot scenes behind ?shot=spring|summer|autumn|festival. Each one
// plays the real rules forward from a fresh garden for a fixed number of days,
// steered by a simple autopilot (water the dry beds, harvest what is ripe,
// plant what the season rewards, buy seed when the basket pays for it), so the
// frame is what a real game really looks like and the same seed always gives
// the same frame. A scene may stage one visible detail (aphids on a bed, the
// scarecrow up) the way a photographer waits for the weather — the mechanic is
// real, the moment is chosen.

import { CROP_BY_ID, SCREENS } from './tuning.js';
import { seasonOf } from './garden.js';
import { TOOL_BASKET, TOOL_CAN, TOOL_SEED } from './paint.js';

const ROTATION = ['carrot', 'strawberry', 'tomato', 'sunflower', 'pumpkin'];

/**
 * A planting picker that cycles through the crops instead of always buying the
 * cheapest: the garden stays diverse, and each bed shows a different plant.
 */
function makeCropPicker() {
  let cursor = 0;
  return {
    /** A crop the basket already holds seed for, cycling the rotation. */
    withSeeds(s) {
      for (let k = 0; k < ROTATION.length; k += 1) {
        const id = ROTATION[(cursor + k) % ROTATION.length];
        if ((s.seeds[id] ?? 0) > 0) {
          cursor = (cursor + k + 1) % ROTATION.length;
          return id;
        }
      }
      return null;
    },
    /** Buy one seed of the next affordable crop in the rotation. */
    buyOne(garden) {
      const s = garden.state;
      for (let k = 0; k < ROTATION.length; k += 1) {
        const id = ROTATION[(cursor + k) % ROTATION.length];
        if (s.coins >= CROP_BY_ID[id].seed && garden.buySeed(id)) {
          cursor = (cursor + k + 1) % ROTATION.length;
          return id;
        }
      }
      return null;
    },
  };
}

/** Water a bed, refilling the can first when it is nearly empty. */
function waterBed(garden, i) {
  const s = garden.state;
  if (s.water < 25) garden.refillCan();
  garden.water(i);
}

/** One day of competent gardening: tend, then end the day for real. */
function tendDay(garden, opts = {}) {
  const s = garden.state;
  garden.refillCan();
  // Clear the withered, pick what is ripe (unless this is the shot's last look).
  for (let i = 0; i < s.beds.length; i += 1) {
    const bed = s.beds[i];
    if (bed.dead) garden.clearDead(i);
    else if (!opts.noHarvest && bed.crop && bed.progress >= 1 && (opts.harvestGolden || bed.crop !== 'golden')) garden.harvest(i);
  }
  // Aphids get a ladybug the moment one can be afforded. A bed with a ladybug
  // is never hit again, so a crop is stung at most once.
  for (let i = 0; i < s.beds.length; i += 1) {
    if (s.beds[i].aphids) garden.buyLadybug(i);
  }
  // Water every bed that is getting dry.
  for (let i = 0; i < s.beds.length; i += 1) {
    const bed = s.beds[i];
    if (bed.crop && !bed.dead && bed.moisture < 60) waterBed(garden, i);
  }
  // Plant the empty beds: the golden pumpkin first on its day, else the rotation.
  const picker = opts.picker ?? makeCropPicker();
  for (let i = 0; i < s.beds.length; i += 1) {
    const bed = s.beds[i];
    if (bed.crop || bed.dead) continue;
    if (opts.reserveBed === i) continue;
    if (opts.goldenToday && (s.seeds.golden ?? 0) > 0 && !s.beds.some((b) => b.crop === 'golden')) {
      garden.plant(i, 'golden');
      continue;
    }
    const cropId = picker.withSeeds(s) ?? picker.buyOne(garden);
    if (cropId) garden.plant(i, cropId);
  }
  // Autumn crows get a scarecrow.
  if (opts.scarecrow && seasonOf(s.day) === 2) garden.buyScarecrow();
  // Sell when the basket is worth carrying to market.
  const basket = Object.values(s.harvest).reduce((a, b) => a + b, 0);
  if (basket >= 4) garden.sellAll();
  garden.endDay();
}

/** Run tendDay until the garden reaches `day` (the morning of that day). */
function runToDay(garden, day, optsForDay = () => ({})) {
  let guard = 0;
  while (garden.state.day < day && !garden.state.festival && guard < 60) {
    tendDay(garden, optsForDay(garden.state.day));
    guard += 1;
  }
}

/**
 * Set `garden` to the named scene (spring, summer, autumn, festival; any other
 * name is spring) and return the screen to draw, the tool in Mira's hand and
 * the score to show.
 */
export function stageScene(name, garden) {
  garden.reset();
  const s = garden.state;
  const picker = makeCropPicker();
  if (name === 'summer') {
    // Summer, Day 14: beds at every stage, a ripe crop standing, aphids on one bed.
    runToDay(garden, 14, () => ({ picker }));
    // Wait for something ripe to stand in the frame (at most 3 more days).
    let guard = 0;
    while (!s.beds.some((b) => b.crop && b.progress >= 1) && guard < 3) {
      tendDay(garden, { picker, noHarvest: true });
      guard += 1;
    }
    const planted = s.beds.findIndex((b) => b.crop && !b.dead && !b.aphids && b.progress < 1);
    if (planted >= 0 && !s.beds.some((b) => b.aphids)) {
      // Stage the pest the mechanic promises: aphids, on a real planted bed.
      s.beds[planted].aphids = true;
    }
    s.fx = []; // transient droplets fade; the still frame stays clean.
    return { screen: SCREENS.play, tool: TOOL_CAN, best: garden.score() };
  }
  if (name === 'autumn') {
    // Autumn, Day 25: the Golden Pumpkin ripe in bed 1, more ripe crops, the
    // scarecrow up, and a basket with something in it. The golden is planted
    // on Day 11, the first summer morning, so even a stung night leaves it
    // ripe by Day 25: 10 summer nights + 5 autumn nights at 1.5x is 1.33 growth.
    runToDay(garden, 11, () => ({ picker, reserveBed: 0 }));
    tendDay(garden, { picker, goldenToday: true });
    runToDay(garden, 25, () => ({ picker, scarecrow: true }));
    if (s.scarecrowDays <= 0) garden.buyScarecrow();
    // Pick two ripe crops into the basket so the harvest inventory shows.
    let picked = 0;
    for (let i = 0; i < s.beds.length && picked < 2; i += 1) {
      const bed = s.beds[i];
      if (bed.crop && bed.crop !== 'golden' && bed.progress >= 1 && garden.harvest(i)) picked += 1;
    }
    s.fx = []; // transient droplets fade; the still frame stays clean.
    return { screen: SCREENS.play, tool: TOOL_BASKET, best: garden.score() };
  }
  if (name === 'festival') {
    // Day 40: the festival itself. The golden pumpkin was planted on day 1,
    // watered every day, harvested ripe — and the basket carries it in.
    tendDay(garden, { picker, goldenToday: true, harvestGolden: true });
    let guard = 0;
    while (!s.festival && guard < 60) {
      tendDay(garden, { picker, harvestGolden: true, scarecrow: true });
      guard += 1;
    }
    s.fx = []; // transient droplets fade; the still frame stays clean.
    return { screen: SCREENS.festival, tool: TOOL_SEED('carrot'), best: garden.score() };
  }
  // Spring, Day 4: every stage at once. Three watered nights grow the day-1
  // planting to: carrot ripe (3 x 1.5/3), strawberry ripe (3 x 1.5/4), tomato
  // growing (3 x 1/4), sunflower sprout (3 x 1/5), pumpkin seed (3 x 0.5/7) —
  // and the golden, planted this morning, is a seed too. Can full (100/100).
  garden.plant(0, 'carrot');
  garden.plant(1, 'tomato');
  garden.plant(2, 'sunflower');
  garden.plant(3, 'pumpkin');
  garden.plant(4, 'strawberry');
  for (let day = 0; day < 3; day += 1) {
    garden.refillCan();
    for (let i = 0; i < 5; i += 1) waterBed(garden, i);
    garden.endDay();
  }
  garden.refillCan();
  garden.plant(5, 'golden');
  s.fx = []; // transient droplets fade; the still frame stays clean.
  return { screen: SCREENS.play, tool: TOOL_CAN, best: garden.score() };
}
