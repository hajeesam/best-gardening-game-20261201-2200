// Mira's Harvest — the garden itself: beds, crops, water, seasons, pests, the
// market and the festival. The player acts freely during the day, then ends
// it and the garden answers — growth, drying, weather, pests, prices.
//
// Every roll comes from the garden's seeded random, so one seed replays the
// same forty days. Nothing here touches the network, the clock or the DOM.

import {
  BED_RECTS, CROPS, CROP_BY_ID, DAYS_PER_SEASON, FESTIVAL_DAY, PESTS, SCORE,
  SEASONS, START, TOTAL_DAYS, WATER, WEATHER,
} from './tuning.js';

export const EVENT_NONE = 0;
export const EVENT_RIPE = 1; // a crop turned ripe overnight
export const EVENT_FESTIVAL = 2; // the festival arrived
export const EVENT_DEAD = 4; // a crop withered overnight

/** Which season a day belongs to (0 Spring, 1 Summer, 2 Autumn, 3 Winter). */
export function seasonOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

/** Growth multiplier of a crop in a season: loved 1.5x, hated 0.5x, else 1x. */
export function seasonGrowth(crop, season) {
  if (crop.fav === season) return 1.5;
  if (crop.hate === season) return 0.5;
  return 1;
}

/** Sell multiplier of a crop in a season: loved 1.5x, hated 0.8x, else 1x. */
export function seasonPrice(crop, season) {
  if (crop.fav === season) return 1.5;
  if (crop.hate === season) return 0.8;
  return 1;
}

/** The visible growth stage of a bed's crop: 0 seed, 1 sprout, 2 growing, 3 ripe. */
export function stageOf(bed) {
  if (!bed.crop) return -1;
  if (bed.progress >= 1) return 3;
  if (bed.progress >= 0.67) return 2;
  if (bed.progress >= 0.34) return 1;
  return 0;
}

function freshBed() {
  return {
    crop: null, progress: 0, moisture: 40, health: 100,
    aphids: false, ladybug: false, fertility: 1, fertileDays: 0, dead: false,
  };
}

export function createGarden(rng) {
  const state = {
    day: 1,
    coins: START.coins,
    water: START.water,
    seeds: { ...START.seeds },
    harvest: {},
    beds: BED_RECTS.map(() => freshBed()),
    scarecrowDays: 0,
    weather: 'sunny',
    prices: {},
    festival: null, // null | 'won' | 'lost'
    message: '',
    messageTtl: 0,
    banner: '',
    bannerTtl: 0,
    goldenHarvested: 0,
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0, aphidsCleared: 0, crowsScared: 0 },
    fx: [], // transient sparkles and droplets: {x, y, kind, ttl}
  };

  function say(text, seconds = 4) {
    state.message = text;
    state.messageTtl = seconds;
  }

  function shout(text, seconds = 2.5) {
    state.banner = text;
    state.bannerTtl = seconds;
  }

  function rollPrices() {
    const season = seasonOf(state.day);
    for (const crop of CROPS) {
      const jitter = 0.9 + rng.next() * 0.2;
      state.prices[crop.id] = Math.max(1, Math.round(crop.sell * seasonPrice(crop, season) * jitter));
    }
  }

  function rollWeather() {
    const season = seasonOf(state.day);
    // Summer rolls drought twice as often; the weights always sum to 1.
    const drought = season === 1 ? WEATHER.droughtSummer : WEATHER.drought;
    const sunny = WEATHER.sunny - (drought - WEATHER.drought);
    const roll = rng.next();
    if (roll < sunny) return 'sunny';
    if (roll < sunny + WEATHER.rain) return 'rain';
    if (roll < sunny + WEATHER.rain + WEATHER.cloudy) return 'cloudy';
    return 'drought';
  }

  function harvestValue() {
    let total = 0;
    for (const [id, count] of Object.entries(state.harvest)) {
      total += (state.prices[id] ?? CROP_BY_ID[id].sell) * count;
    }
    return total;
  }

  function ripeStanding() {
    return state.beds.filter((b) => b.crop && b.progress >= 1).length;
  }

  /** The festival score, broken down so the festival screen can show its parts. */
  function scoreBreakdown() {
    const harvest = harvestValue();
    const ripe = ripeStanding();
    const bonus = state.festival === 'won' ? SCORE.goldenBonus : 0;
    return {
      coins: state.coins,
      harvest,
      ripeCount: ripe,
      ripePoints: ripe * SCORE.ripeStanding,
      bonus,
      total: state.coins + harvest + ripe * SCORE.ripeStanding + bonus,
    };
  }

  const garden = {
    state,
    seasonOf,
    stageOf,
    harvestValue,
    ripeStanding,
    scoreBreakdown,
    score() {
      return scoreBreakdown().total;
    },

    reset() {
      state.day = 1;
      state.coins = START.coins;
      state.water = START.water;
      state.seeds = { ...START.seeds };
      state.harvest = {};
      state.beds = BED_RECTS.map(() => freshBed());
      state.scarecrowDays = 0;
      state.weather = 'sunny';
      state.festival = null;
      state.message = '';
      state.messageTtl = 0;
      state.banner = '';
      state.bannerTtl = 0;
      state.goldenHarvested = 0;
      state.stats = { planted: 0, watered: 0, harvested: 0, sold: 0, aphidsCleared: 0, crowsScared: 0 };
      state.fx = [];
      rollPrices();
      say('Spring, Day 1. Plant something, Mira — the festival is 40 days away.');
    },

    /** Plant a seed in an empty bed. Returns false when it cannot be done. */
    plant(bedIndex, cropId) {
      const bed = state.beds[bedIndex];
      const crop = CROP_BY_ID[cropId];
      if (!bed || bed.crop || bed.dead) return false;
      if ((state.seeds[cropId] ?? 0) <= 0) {
        say(`No ${crop.name} seeds left — buy more in the seed shop.`);
        return false;
      }
      state.seeds[cropId] -= 1;
      bed.crop = cropId;
      bed.progress = 0;
      bed.health = 100;
      bed.moisture = Math.max(bed.moisture, 30);
      state.stats.planted += 1;
      const rect = BED_RECTS[bedIndex];
      state.fx.push({ x: rect.x + rect.w / 2, y: rect.y + 40, kind: 'plant', ttl: 0.8 });
      say(`Planted ${crop.name} in bed ${bedIndex + 1}. ${crop.days} days to ripe — sooner in ${SEASONS[crop.fav].name}.`);
      return true;
    },

    /** Water a planted bed from the can. */
    water(bedIndex) {
      const bed = state.beds[bedIndex];
      if (!bed || !bed.crop || bed.dead) return false;
      if (state.water < WATER.perUse) {
        say('The can is empty — click the well (or press R) to refill it.');
        return false;
      }
      state.water -= WATER.perUse;
      bed.moisture = Math.min(100, bed.moisture + WATER.moistureGain);
      bed.health = Math.min(100, bed.health + 5);
      state.stats.watered += 1;
      const rect = BED_RECTS[bedIndex];
      for (let i = 0; i < 5; i += 1) {
        state.fx.push({
          x: rect.x + 40 + rng.next() * (rect.w - 80),
          y: rect.y + 30 + rng.next() * 60,
          kind: 'drop',
          ttl: 0.6 + rng.next() * 0.4,
        });
      }
      return true;
    },

    /** Pick a ripe crop into the harvest basket. */
    harvest(bedIndex) {
      const bed = state.beds[bedIndex];
      if (!bed || !bed.crop || bed.progress < 1) return false;
      const crop = CROP_BY_ID[bed.crop];
      state.harvest[bed.crop] = (state.harvest[bed.crop] ?? 0) + 1;
      state.stats.harvested += 1;
      if (bed.crop === 'golden') {
        state.goldenHarvested += 1;
        shout('GOLDEN PUMPKIN HARVESTED!');
        say('The Golden Pumpkin is in the basket. Keep it safe until the festival!');
      } else {
        say(`Harvested a ${crop.name}. The bed keeps rich soil for 3 days — plant fast.`);
      }
      const rect = BED_RECTS[bedIndex];
      state.fx.push({ x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, kind: 'harvest', ttl: 1 });
      bed.crop = null;
      bed.progress = 0;
      bed.aphids = false;
      bed.ladybug = false;
      bed.fertility = 1.3;
      bed.fertileDays = 3;
      return true;
    },

    /** Clear a withered bed so it can be planted again. */
    clearDead(bedIndex) {
      const bed = state.beds[bedIndex];
      if (!bed || !bed.dead) return false;
      bed.dead = false;
      bed.crop = null;
      bed.progress = 0;
      bed.health = 100;
      say(`Cleared bed ${bedIndex + 1}. The soil is ready again.`);
      return true;
    },

    buySeed(cropId) {
      const crop = CROP_BY_ID[cropId];
      if (state.coins < crop.seed) {
        say(`Not enough coins for ${crop.name} seeds (${crop.seed} coins). Sell some harvest first.`);
        return false;
      }
      state.coins -= crop.seed;
      state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
      say(`Bought 1 ${crop.name} seed for ${crop.seed} coins.`);
      return true;
    },

    buyLadybug(bedIndex) {
      const bed = state.beds[bedIndex];
      if (!bed || !bed.aphids) return false;
      if (state.coins < PESTS.ladybugPrice) {
        say(`A ladybug costs ${PESTS.ladybugPrice} coins.`);
        return false;
      }
      state.coins -= PESTS.ladybugPrice;
      bed.aphids = false;
      bed.ladybug = true;
      state.stats.aphidsCleared += 1;
      say('A ladybug moved in and ate the aphids. The bed is safe now.');
      return true;
    },

    buyScarecrow() {
      if (state.scarecrowDays > 0) {
        say(`The scarecrow still stands for ${state.scarecrowDays} more days.`);
        return false;
      }
      if (state.coins < PESTS.scarecrowPrice) {
        say(`A scarecrow costs ${PESTS.scarecrowPrice} coins.`);
        return false;
      }
      state.coins -= PESTS.scarecrowPrice;
      state.scarecrowDays = PESTS.scarecrowDays;
      say('Scarecrow up! Crows will keep away for 5 days.');
      return true;
    },

    refillCan() {
      if (state.water >= WATER.canMax) return false;
      state.water = WATER.canMax;
      say('Can refilled at the well. Cold, clear water.');
      return true;
    },

    /** Sell the whole harvest basket at today's prices. */
    sellAll() {
      const value = harvestValue();
      if (value <= 0) {
        say('The harvest basket is empty — nothing to sell.');
        return false;
      }
      state.coins += value;
      state.stats.sold += value;
      const count = Object.values(state.harvest).reduce((a, b) => a + b, 0);
      state.harvest = {};
      say(`Sold ${count} harvest for ${value} coins at the market.`);
      return true;
    },

    /**
     * End the day: growth, drying, weather, pests, prices — then the next
     * morning. Returns a bitmask of what happened (EVENT_RIPE / EVENT_DEAD /
     * EVENT_FESTIVAL). The overnight report is left in state.message.
     */
    endDay() {
      if (state.festival) return EVENT_NONE;
      const season = seasonOf(state.day);
      const lines = [];
      let events = EVENT_NONE;

      // Growth: a crop grows only while its bed holds water.
      for (let i = 0; i < state.beds.length; i += 1) {
        const bed = state.beds[i];
        if (!bed.crop || bed.dead) continue;
        const crop = CROP_BY_ID[bed.crop];
        if (bed.aphids) {
          bed.progress = Math.max(0, bed.progress - PESTS.aphidDrain);
          lines.push(`Aphids chewed the ${crop.name} in bed ${i + 1}.`);
          continue;
        }
        if (bed.moisture > 0) {
          const before = bed.progress;
          bed.progress = Math.min(1, bed.progress + (seasonGrowth(crop, season) * bed.fertility) / crop.days);
          bed.health = Math.min(100, bed.health + 5);
          if (before < 1 && bed.progress >= 1) {
            events |= EVENT_RIPE;
            lines.push(`The ${crop.name} in bed ${i + 1} is ripe!`);
            if (crop.quest) shout('THE GOLDEN PUMPKIN IS RIPE!');
          }
        } else {
          bed.health -= 25;
          lines.push(`The ${crop.name} in bed ${i + 1} went thirsty and wilted.`);
          if (bed.health <= 0) {
            bed.dead = true;
            events |= EVENT_DEAD;
            lines.push(`The ${crop.name} in bed ${i + 1} withered away.`);
          }
        }
        // Drying: summer sun drinks fastest, spring rain lingers.
        const decay = WATER.decay + (season === 1 ? 10 : season === 0 ? -10 : 0);
        bed.moisture = Math.max(0, bed.moisture - decay);
        if (bed.fertileDays > 0) {
          bed.fertileDays -= 1;
          if (bed.fertileDays === 0) bed.fertility = 1;
        }
      }

      // The next morning.
      state.day += 1;
      if (state.day > TOTAL_DAYS) {
        // The festival: the year is over, the basket is judged.
        if (state.goldenHarvested >= 1) {
          state.festival = 'won';
          state.coins += SCORE.festivalCoins;
          shout('HARVEST FESTIVAL!');
          say(`Mira carried the Golden Pumpkin to the festival — champion of the year! +${SCORE.festivalCoins} coins, +${SCORE.goldenBonus} points.`);
        } else {
          state.festival = 'lost';
          say('The festival came and went with no Golden Pumpkin in the basket. Next year, Mira.');
        }
        return events | EVENT_FESTIVAL;
      }
      const newSeason = seasonOf(state.day);
      state.weather = rollWeather();
      if (state.weather === 'rain') {
        for (const bed of state.beds) bed.moisture = Math.min(100, bed.moisture + WATER.rainGain);
        lines.push('Rain fell overnight — every bed drank deep.');
      } else if (state.weather === 'drought') {
        for (const bed of state.beds) bed.moisture = Math.max(0, bed.moisture - WATER.droughtLoss);
        lines.push('A drought day: the sun baked the beds dry.');
      }
      if (newSeason !== season) {
        lines.push(`${SEASONS[newSeason].name} has come — ${SEASONS[newSeason].name} crops grow fast now.`);
      }

      // Pests: aphids love summer; crows love ripe autumn crops.
      const aphidChance = newSeason === 1 ? 0.4 : PESTS.aphidDayChance;
      const planted = state.beds.map((b, i) => (b.crop && !b.dead ? i : -1)).filter((i) => i >= 0);
      if (planted.length > 0 && rng.chance(aphidChance)) {
        const target = planted[rng.int(0, planted.length)];
        const bed = state.beds[target];
        if (!bed.ladybug && !bed.aphids) {
          bed.aphids = true;
          lines.push(`Aphids found the ${CROP_BY_ID[bed.crop].name} in bed ${target + 1}! Buy a ladybug.`);
        }
      }
      if (newSeason === 2) {
        for (let i = 0; i < state.beds.length; i += 1) {
          const bed = state.beds[i];
          if (!bed.crop || bed.progress < 1 || bed.dead) continue;
          if (state.scarecrowDays > 0) {
            state.stats.crowsScared += 1;
            lines.push('A crow circled — the scarecrow sent it packing.');
            break;
          }
          if (rng.chance(PESTS.crowAutumnChance)) {
            const crop = CROP_BY_ID[bed.crop];
            bed.crop = null;
            bed.progress = 0;
            lines.push(`A crow stole the ripe ${crop.name} from bed ${i + 1}!`);
          }
        }
      }
      if (state.scarecrowDays > 0) state.scarecrowDays -= 1;
      rollPrices();
      say(lines.length > 0 ? lines.join(' ') : `Day ${state.day}. A quiet morning in the garden.`);
      return events;
    },

    /** Frame step: only transient effects age here — the garden moves day by day. */
    step(dt) {
      if (state.messageTtl > 0) state.messageTtl -= dt;
      if (state.bannerTtl > 0) state.bannerTtl -= dt;
      for (const fx of state.fx) fx.ttl -= dt;
      state.fx = state.fx.filter((fx) => fx.ttl > 0);
    },
  };

  garden.reset();
  return garden;
}
