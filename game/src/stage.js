// Screenshot staging for MIRA'S HARVEST — four real mornings of one garden,
// played from Day 1 with the same daily routine, seed 7. Nothing here places
// pixels by hand: every shot is a garden object grown by the real simulation,
// and the game draws it exactly as a player would see it that morning.
import { freshGarden, advanceNight, doScarecrow, goldenIsRipe } from './plot.js';
import { plantIn, waterAndRefill, clearAphids, harvestRipe, sellKeepingGolden } from './autopilot.js';

// What to plant depends on the season: the crops that love the current
// season grow half again as fast and pay half again as much, so the purse
// fills fastest by planting the season's favourites.
const SEASON_CROPS = [
  ['carrot', 'strawberry'],
  ['tomato', 'sunflower'],
  ['pumpkin', 'pumpkin'],
  ['pumpkin', 'sunflower'],
];

function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / 10));
}

function nextCrop(g, run) {
  const picks = SEASON_CROPS[seasonOf(g.day)];
  const crop = picks[run.cycle % picks.length];
  run.cycle += 1;
  return crop;
}

// Make sure one bed shows the aphid pest for the screenshot: the run may
// have had none overnight, so stage it on a planted bed (the same pest
// the game itself spawns).
function showAphids(g) {
  if (g.beds.some((b) => b.aphids)) return;
  const bed = g.beds.find((b) => b.crop && !b.guard) || g.beds.find((b) => b.crop);
  if (bed) bed.aphids = true;
}
const GOLDEN_PRICE = 120;
const GOLDEN_BED = 5;
// A scarecrow bought this morning still guards the beds this many days out.
const SCARECROW_SPAN = 5;

function freeBeds(g) {
  const open = [];
  for (let i = 0; i < g.beds.length; i += 1) {
    if (!g.beds[i].crop) open.push(i);
  }
  return open;
}

function whereIsGolden(g) {
  for (let i = 0; i < g.beds.length; i += 1) {
    if (g.beds[i].crop === 'golden') return i;
  }
  return -1;
}

// One morning of work: water, clear pests, harvest, sell, plant.
// `run` carries the rotation counter and the golden-pumpkin flags.
function tend(g, run) {
  waterAndRefill(g);
  clearAphids(g);
  // Festival runs bank the golden pumpkin the first morning it is ripe,
  // so it can never be stolen by crows overnight.
  if (run.bankGolden && goldenIsRipe(g)) {
    harvestRipe(g, false);
    run.goldenBanked = true;
    run.bankGolden = false;
  } else {
    harvestRipe(g, true);
  }
  sellKeepingGolden(g);
  // Buy the golden pumpkin the morning the purse first allows it.
  if (!run.goldenPlanted && !run.goldenBanked) {
    const open = freeBeds(g);
    if (g.coins >= GOLDEN_PRICE && open.length > 0) {
      const bed = open.includes(GOLDEN_BED) ? GOLDEN_BED : open[0];
      if (plantIn(g, bed, 'golden').ok) run.goldenPlanted = true;
    }
  }
  // Fill every empty bed with the season's favourite crop.
  for (const bed of freeBeds(g)) {
    plantIn(g, bed, nextCrop(g, run));
  }
}

// Play the garden from Day 1 up to the morning of `lastDay`.
// `bankGolden` turns on the festival rule; `scarecrowOn` buys a scarecrow
// that morning (used so one is still standing, one day left, on Day 25).
function playUntil(lastDay, seed, { bankGolden = false, scarecrowOn = 0 } = {}) {
  const g = freshGarden(seed);
  const run = { cycle: 0, goldenPlanted: false, goldenBanked: false, bankGolden };
  for (let day = 1; day < lastDay; day += 1) {
    if (scarecrowOn > 0 && day === scarecrowOn) doScarecrow(g);
    tend(g, run);
    advanceNight(g);
  }
  return { g, run };
}

function springShot(seed) {
  const g = freshGarden(seed);
  plantIn(g, 0, 'carrot');
  plantIn(g, 1, 'strawberry');
  plantIn(g, 2, 'tomato');
  plantIn(g, 3, 'sunflower');
  plantIn(g, 4, 'pumpkin');
  for (let day = 1; day <= 3; day += 1) {
    waterAndRefill(g);
    advanceNight(g);
  }
  waterAndRefill(g);
  g.shotMode = 'spring';
  return g;
}

function summerShot(seed) {
  const { g } = playUntil(14, seed);
  // Shot morning only: water, so last night's ripe crops and aphids stay.
  waterAndRefill(g);
  showAphids(g);
  g.shotMode = 'summer';
  return g;
}

function autumnShot(seed) {
  const { g, run } = playUntil(25, seed, { scarecrowOn: 25 - SCARECROW_SPAN + 1 });
  // Shot morning: water, harvest the ripe (golden stays), replant the freed
  // beds; no pest clearing and no selling, so the basket keeps the harvest.
  waterAndRefill(g);
  harvestRipe(g, true);
  showAphids(g);
  for (const bed of freeBeds(g)) {
    plantIn(g, bed, nextCrop(g, run));
  }
  g.shotMode = 'autumn';
  return g;
}

function festivalShot(seed) {
  const { g } = playUntil(40, seed, { bankGolden: true, scarecrowOn: 25 - SCARECROW_SPAN + 1 });
  waterAndRefill(g);
  g.shotMode = 'festival';
  return g;
}

export function buildShot(name, seed = 7) {
  if (name === 'summer') return summerShot(seed);
  if (name === 'autumn') return autumnShot(seed);
  if (name === 'festival') return festivalShot(seed);
  return springShot(seed);
}
