// The garden simulation: beds, days, weather, pests and the festival.
// Pure rules over a plain state object. Rendering lives in render.js,
// input in input.js, staging in stage.js — nothing here touches the DOM
// or the canvas, so the same code drives both play and screenshots.
import {
  CROPS, CROP_INDEX, FESTIVAL_DAY, START_COINS, CAN_MAX, CAN_PER_WATER,
  MOISTURE_PER_WATER, BED_MOISTURE_START, LADYBUG_COST, SCARECROW_COST,
  SCARECROW_DAYS, RICH_DAYS, RICH_MULT, STING_LOSS, APHID_CHANCE,
  APHID_FIRST_DAY, CROW_CHANCE, WIN_BONUS, seasonIndexOf, seasonNameOf,
  growthFactor, priceOf, weatherOf,
} from "./catalog.js";
import { clamp, mulberry32 } from "./kernel.js";

export function bedLabel(i) {
  return "Bed " + (i + 1);
}

function ok(note, sound) {
  return { ok: true, note, sound: sound || null };
}

function fail(note) {
  return { ok: false, note, sound: "error" };
}

export function freshGarden(seed) {
  const g = {
    seed,
    day: 1,
    coins: START_COINS,
    can: CAN_MAX,
    weather: weatherOf(seed, 1),
    market: {},
    beds: [],
    basket: {},
    scarecrow: 0,
    harvested: 0,
    log: ["Day 1 — Spring, " + weatherOf(seed, 1).label + "."],
    message: "Welcome to Mira's garden — pick a seed (1-6), then click a bed.",
    tool: "water",
    picked: 0,
    cursor: 0,
    muted: false,
    festival: false,
    report: null,
    shotMode: false,
    nextRandom: mulberry32(seed),
  };
  for (let i = 0; i < 6; i++) {
    g.beds.push({
      crop: null, progress: 0, moisture: BED_MOISTURE_START,
      rich: 0, aphids: false, stung: false, guard: false,
    });
  }
  for (const c of CROPS) {
    g.basket[c.key] = 0;
    g.market[c.key] = priceOf(c, 1, seed);
  }
  return g;
}

export function doPlant(g, bedIdx) {
  const bed = g.beds[bedIdx];
  const crop = CROPS[g.picked];
  if (!bed) return fail("No such bed.");
  if (bed.crop) return fail(bedLabel(bedIdx) + " is already planted.");
  if (g.coins < crop.seed) {
    return fail("Not enough coins for " + crop.name + " seed (" + crop.seed + "c).");
  }
  g.coins -= crop.seed;
  bed.crop = crop.key;
  bed.progress = 0;
  bed.aphids = false;
  bed.stung = false;
  return ok("Planted " + crop.name + " in " + bedLabel(bedIdx) + " — " + crop.seed + "c.", "plant");
}

export function doWater(g, bedIdx) {
  const bed = g.beds[bedIdx];
  if (!bed) return fail("No such bed.");
  if (!bed.crop) return fail(bedLabel(bedIdx) + " has nothing planted.");
  if (g.can < CAN_PER_WATER) return fail("The can is empty — refill at the well (R).");
  g.can -= CAN_PER_WATER;
  bed.moisture = clamp(bed.moisture + MOISTURE_PER_WATER, 0, 100);
  return ok("Watered " + bedLabel(bedIdx) + " — moisture " + Math.round(bed.moisture) + ".", "water");
}

export function doRefill(g) {
  if (g.can >= CAN_MAX) return ok("The can is already full.", null);
  g.can = CAN_MAX;
  return ok("Can refilled at the well — 100/100.", "water");
}

export function doHarvest(g, bedIdx) {
  const bed = g.beds[bedIdx];
  if (!bed || !bed.crop) return fail(bedLabel(bedIdx) + " is empty.");
  const crop = CROPS[CROP_INDEX[bed.crop]];
  if (bed.progress < 1) {
    return fail("The " + crop.name + " in " + bedLabel(bedIdx) + " is not ripe yet.");
  }
  g.basket[crop.key] += 1;
  g.harvested += 1;
  bed.crop = null;
  bed.progress = 0;
  bed.aphids = false;
  bed.stung = false;
  bed.rich = RICH_DAYS;
  return ok("Harvested " + crop.name + " — into the basket.", "harvest");
}

// SELL ALL moves every basket crop to coins except the Golden Pumpkin:
// it is the festival prize and never goes to market.
export function doSellAll(g) {
  let earned = 0;
  let count = 0;
  for (const c of CROPS) {
    if (c.key === "golden") continue;
    const n = g.basket[c.key] || 0;
    if (n > 0) {
      earned += n * g.market[c.key];
      count += n;
      g.basket[c.key] = 0;
    }
  }
  if (count === 0) return fail("Basket is empty — nothing to sell.");
  g.coins += earned;
  return ok("Sold " + count + " crops for " + earned + "c.", "sell");
}

export function doLadybug(g, bedIdx) {
  const bed = g.beds[bedIdx];
  if (!bed) return fail("No such bed.");
  if (!bed.aphids) return fail(bedLabel(bedIdx) + " has no aphids to clear.");
  if (g.coins < LADYBUG_COST) return fail("A ladybug costs 15c.");
  g.coins -= LADYBUG_COST;
  bed.aphids = false;
  bed.guard = true;
  return ok("Ladybug cleared " + bedLabel(bedIdx) + " and stays on guard.", "plant");
}

export function doScarecrow(g) {
  if (g.scarecrow > 0) return fail("A scarecrow already stands (" + g.scarecrow + " days left).");
  if (g.coins < SCARECROW_COST) return fail("A scarecrow costs 20c.");
  g.coins -= SCARECROW_COST;
  g.scarecrow = SCARECROW_DAYS;
  return ok("Scarecrow up — crows stay away for 5 days.", "plant");
}

export function ripeBedCount(g) {
  return g.beds.filter((b) => b.crop && b.progress >= 1).length;
}

export function basketTotal(g) {
  let total = 0;
  for (const c of CROPS) {
    if (c.key === "golden") continue;
    total += (g.basket[c.key] || 0) * g.market[c.key];
  }
  return total;
}

export function goldenIsRipe(g) {
  return g.beds.some((b) => b.crop === "golden" && b.progress >= 1);
}

export function festivalResult(g) {
  const ripe = ripeBedCount(g);
  const won = (g.basket.golden || 0) >= 1;
  const bonus = won ? WIN_BONUS : 0;
  return {
    won,
    coins: g.coins,
    harvest: g.harvested,
    ripe,
    ripeBonus: ripe * 10,
    bonus,
    total: g.coins + g.harvested + ripe * 10 + bonus,
  };
}

// One night passes. Order matters and is fixed: the day's weather moves
// moisture, old aphids sting once and leave, the rest grows, new aphids
// arrive, crows may strike in Autumn, then the day rolls over.
export function advanceNight(g) {
  const events = [];
  const w = g.weather;
  const today = g.day;

  for (const bed of g.beds) {
    bed.moisture = clamp(bed.moisture + w.delta, 0, 100);
  }

  g.beds.forEach((bed, i) => {
    if (!bed.crop) return;
    const crop = CROPS[CROP_INDEX[bed.crop]];
    if (bed.aphids) {
      bed.progress = Math.max(0, bed.progress - STING_LOSS);
      bed.aphids = false;
      bed.stung = true;
      events.push("Aphids nibbled the " + crop.name + " in " + bedLabel(i) + ".");
      return;
    }
    if (bed.progress >= 1) return;
    if (bed.moisture <= 0) {
      events.push(bedLabel(i) + " is dry — the " + crop.name + " did not grow.");
      return;
    }
    const gain = (growthFactor(crop.season, today) / crop.days) * (bed.rich > 0 ? RICH_MULT : 1);
    bed.progress = Math.min(1, bed.progress + gain);
    if (bed.progress >= 1) {
      events.push("The " + crop.name + " in " + bedLabel(i) + " is ripe!");
      if (bed.crop === "golden") events.push("THE GOLDEN PUMPKIN IS RIPE!");
    }
  });

  if (today >= APHID_FIRST_DAY) {
    g.beds.forEach((bed, i) => {
      if (!bed.crop || bed.aphids || bed.stung || bed.guard) return;
      if (g.nextRandom() < APHID_CHANCE) {
        bed.aphids = true;
        events.push("Aphids spotted on the " + CROPS[CROP_INDEX[bed.crop]].name + " in " + bedLabel(i) + ".");
      }
    });
  }

  if (seasonIndexOf(today) === 2 && g.scarecrow === 0) {
    const ripe = g.beds.map((b, i) => i).filter((i) => g.beds[i].crop && g.beds[i].progress >= 1);
    if (ripe.length > 0 && g.nextRandom() < CROW_CHANCE) {
      const pick = ripe[Math.floor(g.nextRandom() * ripe.length)];
      const stolen = CROPS[CROP_INDEX[g.beds[pick].crop]].name;
      g.beds[pick].crop = null;
      g.beds[pick].progress = 0;
      g.beds[pick].aphids = false;
      g.beds[pick].stung = false;
      events.push("A crow stole a ripe " + stolen + " from " + bedLabel(pick) + "!");
    }
  }

  for (const bed of g.beds) bed.rich = Math.max(0, bed.rich - 1);
  g.scarecrow = Math.max(0, g.scarecrow - 1);
  g.day += 1;

  if (g.day >= FESTIVAL_DAY) {
    g.festival = true;
    events.unshift("Day 40 — the Harvest Festival begins!");
  } else {
    g.weather = weatherOf(g.seed, g.day);
    for (const c of CROPS) g.market[c.key] = priceOf(c, g.day, g.seed);
    events.unshift("Day " + g.day + " — " + seasonNameOf(g.day) + ", " + g.weather.label + ".");
  }
  g.log = events.concat(g.log).slice(0, 40);
  g.report = events;
  return events;
}
