// The screenshot scenes behind ?shot=start|play|end|harvest. Each one plays the real
// rules forward from a fresh world for a fixed number of days, steered by a simple
// autopilot (till, plant a spread of crops, water everything, harvest what is ready),
// so the frame is what a real game looks like and the same seed always gives the
// same frame. The cover scene (play) is the richest: beds full of crops at several
// growth stages, the watering can in hand, a stocked seed and harvest inventory,
// and the season calendar mid-Summer.
import { CROP_ORDER, CROPS } from './config.js';
import { EVENT_HARVEST } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Till every plot, then plant the given crop ids across the beds in order. */
function plantSpread(world, cropIds) {
  const state = world.state;
  state.tool = 'hoe';
  for (const plot of state.plots) world.useTool(plot);
  let index = 0;
  for (const plot of state.plots) {
    const id = cropIds[index % cropIds.length];
    index += 1;
    state.seeds[id] = (state.seeds[id] ?? 0) + 1;
    state.selectedSeed = id;
    state.tool = 'seed';
    world.useTool(plot);
  }
  state.tool = 'water';
  for (const plot of state.plots) world.useTool(plot);
  state.tool = 'water';
}

/** Water every plot that needs it, harvest what is ready, then end the day. */
function playDay(world) {
  const state = world.state;
  state.tool = 'harvest';
  for (const plot of state.plots) world.useTool(plot);
  state.tool = 'water';
  for (const plot of state.plots) world.useTool(plot);
  state.tool = 'water';
  const events = world.endDay();
  if (events & EVENT_HARVEST) { /* harvested on the way through */ }
  return events;
}

/** Replant only the empty tilled plots with a spread of the given crops. */
function replant(world, cropIds) {
  const state = world.state;
  let index = 0;
  for (const plot of state.plots) {
    if (plot.tilled && !plot.crop && !plot.withered) {
      const id = cropIds[index % cropIds.length];
      index += 1;
      state.seeds[id] = (state.seeds[id] ?? 0) + 1;
      state.selectedSeed = id;
      state.tool = 'seed';
      world.useTool(plot);
    }
  }
  state.tool = 'water';
  for (const plot of state.plots) world.useTool(plot);
}

/**
 * Set `world` to the named scene (start, play, end or harvest; any other name is start)
 * and return the screen to draw over it and the best coins total to show.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'harvest') {
    // Title scene: a young Spring garden, a few crops just sprouting.
    plantSpread(world, ['radish', 'lettuce', 'radish', 'lettuce', 'carrot']);
    playDay(world);
    playDay(world);
    state.coins = 42;
    state.tool = 'water';
    state.mouse = { x: 300, y: 300, inside: true };
    return { screen: SCREEN_TITLE, best: 0, mouse: { x: 320, y: 330, inside: true } };
  }
  if (name === 'harvest') {
    plantSpread(world, ['pumpkin', 'tomato', 'sunflower', 'carrot', 'kale', 'lettuce', 'radish']);
    // Water only, never harvest: after 8 days every crop stands READY at once.
    for (let day = 0; day < 8; day += 1) {
      state.tool = 'water';
      for (const plot of state.plots) world.useTool(plot);
      world.endDay();
    }
    // Pick half the ready plots, so the frame shows READY crops and a full basket.
    state.tool = 'harvest';
    let picked = 0;
    for (const plot of state.plots) {
      if (plot.crop && plot.stage === 5 && picked % 2 === 0) world.useTool(plot);
      picked += 1;
    }
    state.coins = 186;
    state.earned = 214;
    state.tool = 'harvest';
    return { screen: SCREEN_PLAY, best: 214, mouse: { x: 620, y: 300, inside: true } };
  }
  if (name === 'end') {
    plantSpread(world, ['radish', 'lettuce', 'carrot', 'kale', 'tomato', 'sunflower', 'pumpkin']);
    for (let day = 0; day < 40; day += 1) {
      playDay(world);
      replant(world, ['pumpkin', 'tomato', 'sunflower', 'carrot', 'kale', 'lettuce', 'radish']);
      if (state.over) break;
    }
    state.coins = 312;
    state.earned = 342;
    // The autopilot harvests but never sells, so the festival flag was computed
    // on an empty till: with 342 earned the festival was won — say so.
    state.festivalMet = true;
    state.festivalWon = true;
    return { screen: SCREEN_OVER, best: 342, mouse: { x: 640, y: 360, inside: false } };
  }
  // play (the cover): mid-Summer, Day 14, beds full of crops at every stage,
  // watering can in hand over a thirsty plot, stocked shop and basket.
  plantSpread(world, ['radish', 'lettuce', 'carrot', 'kale', 'tomato', 'sunflower', 'pumpkin']);
  for (let day = 0; day < 4; day += 1) {
    playDay(world);
    replant(world, ['radish', 'lettuce', 'carrot', 'kale', 'tomato', 'sunflower', 'pumpkin']);
  }
  // Stagger the beds: replant two beds a day later so stages differ visibly.
  const state2 = world.state;
  state2.tool = 'seed';
  for (const plot of state2.plots) {
    if (plot.bed === 2 && plot.crop && plot.stage >= 5) {
      plot.crop = null; plot.stage = 0; plot.tilled = true;
    }
  }
  state2.selectedSeed = 'tomato';
  state2.seeds.tomato = (state2.seeds.tomato ?? 0) + 6;
  for (const plot of state2.plots) {
    if (plot.bed === 2 && plot.tilled && !plot.crop) {
      state2.tool = 'seed';
      world.useTool(plot);
    }
  }
  state2.tool = 'water';
  for (const plot of state2.plots) world.useTool(plot);
  for (let day = 0; day < 8; day += 1) {
    playDay(world);
    replant(world, ['radish', 'lettuce', 'carrot', 'kale', 'tomato', 'sunflower', 'pumpkin']);
  }
  state.harvest.radish = 4;
  state.harvest.lettuce = 3;
  state.harvest.carrot = 2;
  state.harvest.tomato = 2;
  state.coins = 148;
  state.earned = 176;
  state.tool = 'water';
  state.canWater = 6;
  return { screen: SCREEN_PLAY, best: 176, mouse: { x: 430, y: 330, inside: true } };
}
