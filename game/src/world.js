// Emberrow Garden's rules and state, with no drawing and no browser in it: the garden
// beds and their plots, crops and growth stages, soil moisture that carries between days,
// weather, the season calendar, the seed shop, the harvest inventory and the coin economy.
// endDay() advances one day and returns what happened as bit flags, so the caller can
// react (sounds, toasts, particles) without the world knowing about screens.
import {
  CAN_CAPACITY, CROP_ORDER, CROPS, FESTIVAL_DAY, FESTIVAL_TARGET, MAX_MOISTURE,
  RAIN_CHANCE, SEASON_DAYS, SEASONS, START_COINS, START_SEEDS, TOTAL_DAYS,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SELL = 8;
export const EVENT_DAY = 16;
export const EVENT_RAIN = 32;
export const EVENT_FESTIVAL = 64;
export const EVENT_OVER = 128;
export const EVENT_WITHER = 256;
export const EVENT_ERROR = 512;

export const BEDS = 4;
export const PLOTS_PER_BED = 6;

/** Season bonus: a crop planted in one of its favourite seasons grows one day faster. */
export function seasonBonus(cropId, season) {
  return CROPS[cropId].seasons.includes(season) ? 1 : 0;
}

export function cropReadyDays(cropId, season) {
  return Math.max(1, CROPS[cropId].days - seasonBonus(cropId, season));
}

export function createWorld(random) {
  const plots = [];
  for (let bed = 0; bed < BEDS; bed += 1) {
    for (let slot = 0; slot < PLOTS_PER_BED; slot += 1) {
      plots.push({
        bed, slot, tilled: false, crop: null, growth: 0, stage: 0,
        moisture: 0, dryDays: 0, withered: false,
      });
    }
  }
  const state = {
    plots,
    day: 1,
    season: 0,
    dayOfSeason: 1,
    weather: 'sunny',
    coins: START_COINS,
    earned: 0,
    seeds: { ...START_SEEDS },
    harvest: {},
    selectedSeed: 'radish',
    tool: 'water',
    canWater: CAN_CAPACITY,
    festivalMet: false,
    festivalWon: false,
    over: false,
    harvestedCount: 0,
    plantedCount: 0,
  };
  for (const id of CROP_ORDER) state.harvest[id] = 0;

  function seasonName() { return SEASONS[state.season]; }
  function daysLeftInSeason() { return SEASON_DAYS - state.dayOfSeason; }
  function nextSeasonName() { return SEASONS[(state.season + 1) % SEASONS.length]; }

  function reset() {
    for (const plot of plots) {
      plot.tilled = false; plot.crop = null; plot.growth = 0; plot.stage = 0;
      plot.moisture = 0; plot.dryDays = 0; plot.withered = false;
    }
    state.day = 1; state.season = 0; state.dayOfSeason = 1; state.weather = 'sunny';
    state.coins = START_COINS; state.earned = 0;
    state.seeds = { ...START_SEEDS };
    for (const id of CROP_ORDER) state.harvest[id] = 0;
    state.selectedSeed = 'radish'; state.tool = 'water'; state.canWater = CAN_CAPACITY;
    state.festivalMet = false; state.festivalWon = false; state.over = false;
    state.harvestedCount = 0; state.plantedCount = 0;
  }

  function plotAt(bed, slot) { return plots[bed * PLOTS_PER_BED + slot]; }

  /** Apply the selected tool to a plot. Returns an event flag (EVENT_ERROR when it cannot act). */
  function useTool(plot) {
    if (state.over) return EVENT_ERROR;
    if (state.tool === 'hoe') {
      if (plot.withered) {
        plot.crop = null; plot.withered = false; plot.growth = 0; plot.stage = 0;
        plot.tilled = true; plot.moisture = 1;
        return 0;
      }
      if (plot.tilled || plot.crop) return EVENT_ERROR;
      plot.tilled = true; plot.moisture = 1;
      return 0;
    }
    if (state.tool === 'seed') {
      const id = state.selectedSeed;
      if (!plot.tilled || plot.crop) return EVENT_ERROR;
      if ((state.seeds[id] ?? 0) <= 0) return EVENT_ERROR;
      state.seeds[id] -= 1;
      plot.crop = id; plot.growth = 0; plot.stage = 1; plot.withered = false; plot.dryDays = 0;
      state.plantedCount += 1;
      return EVENT_PLANT;
    }
    if (state.tool === 'water') {
      if (!plot.tilled) return EVENT_ERROR;
      if (state.canWater <= 0) return EVENT_ERROR;
      state.canWater -= 1;
      plot.moisture = MAX_MOISTURE;
      if (plot.withered) { plot.withered = false; plot.dryDays = 0; }
      return EVENT_WATER;
    }
    if (state.tool === 'harvest') {
      if (!plot.crop || plot.stage < 5 || plot.withered) return EVENT_ERROR;
      const id = plot.crop;
      state.harvest[id] += 1;
      state.harvestedCount += 1;
      plot.crop = null; plot.growth = 0; plot.stage = 0; plot.tilled = true;
      plot.moisture = Math.max(0, plot.moisture - 1);
      return EVENT_HARVEST;
    }
    return EVENT_ERROR;
  }

  /** Buy one seed of a crop. Returns true when the coins covered it. */
  function buySeed(id) {
    const crop = CROPS[id];
    if (!crop || state.coins < crop.cost || state.over) return false;
    state.coins -= crop.cost;
    state.seeds[id] = (state.seeds[id] ?? 0) + 1;
    state.selectedSeed = id;
    state.tool = 'seed';
    return true;
  }

  /** Sell the whole harvest basket. Returns the coins gained. */
  function sellAll() {
    let gained = 0;
    for (const id of CROP_ORDER) {
      gained += state.harvest[id] * CROPS[id].sell;
      state.harvest[id] = 0;
    }
    if (gained > 0) {
      state.coins += gained;
      state.earned += gained;
    }
    return gained;
  }

  function harvestValue() {
    let total = 0;
    for (const id of CROP_ORDER) total += state.harvest[id] * CROPS[id].sell;
    return total;
  }

  function refillCan() { state.canWater = CAN_CAPACITY; }

  /** One night passes: crops grow on wet soil, soil dries, rain waters, seasons turn. */
  function endDay() {
    if (state.over) return EVENT_ERROR;
    let events = EVENT_DAY;
    const raining = random() < RAIN_CHANCE;
    state.weather = raining ? 'rainy' : 'sunny';
    if (raining) events |= EVENT_RAIN;
    for (const plot of plots) {
      if (raining) plot.moisture = MAX_MOISTURE;
      if (!plot.crop) {
        if (plot.tilled) plot.moisture = Math.max(0, plot.moisture - 1);
        continue;
      }
      if (plot.withered) continue;
      if (plot.moisture > 0) {
        plot.growth += 1;
        plot.dryDays = 0;
        const need = cropReadyDays(plot.crop, state.season);
        plot.stage = plot.growth >= need ? 5 : 1 + Math.min(3, Math.floor((plot.growth / need) * 4));
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= 2) {
          plot.withered = true;
          plot.stage = 0;
          events |= EVENT_WITHER;
        }
      }
      plot.moisture = Math.max(0, plot.moisture - 1);
    }
    state.day += 1;
    refillCan();
    if (state.day > TOTAL_DAYS) {
      // The year ends on Day 40: hold the calendar on Winter, Day 10.
      state.day = TOTAL_DAYS;
      state.over = true;
      events |= EVENT_OVER;
    } else {
      state.dayOfSeason += 1;
      if (state.dayOfSeason > SEASON_DAYS) {
        state.dayOfSeason = 1;
        state.season = (state.season + 1) % SEASONS.length;
      }
    }
    if (!state.festivalMet && state.day > FESTIVAL_DAY) {
      state.festivalMet = true;
      state.festivalWon = state.earned >= FESTIVAL_TARGET;
      events |= EVENT_FESTIVAL;
    }
    return events;
  }

  reset();
  return {
    state, reset, useTool, buySeed, sellAll, harvestValue, refillCan, endDay,
    plotAt, seasonName, daysLeftInSeason, nextSeasonName, seasonBonus, cropReadyDays,
  };
}
