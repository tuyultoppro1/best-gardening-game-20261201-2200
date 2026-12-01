// Boot and the one loop: input is read every frame, particles advance in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between four screens:
// title, play, paused and end of season.
//
// ?seed=N fixes the weather pattern. ?shot=start|play|end|harvest (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, CROP_ORDER, CROPS, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_DAY, EVENT_ERROR, EVENT_FESTIVAL, EVENT_HARVEST, EVENT_OVER,
  EVENT_PLANT, EVENT_RAIN, EVENT_SELL, EVENT_WATER, EVENT_WITHER,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_CYCLE_SEED, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE,
  ACTION_RESTART, ACTION_SELL, ACTION_TOOL_HARVEST, ACTION_TOOL_HOE,
  ACTION_TOOL_SEED, ACTION_TOOL_WATER, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import {
  createRenderer, LAYOUT, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
  plotAtPoint,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best total then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  const ui = {
    best: scene.best,
    mouse: scene.mouse ?? { x: -1, y: -1, inside: false },
    hoverPlot: null,
    hoverInfo: null,
    toast: null,
    time: 0.4,
  };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, ui);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  // A read-only handle for automated playtests (and curious gardeners): the live
  // world plus the current screen. The game never reads it back.
  window.__emberrow = { world, get screen() { return screen; } };
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let time = 0;
  let toast = null;
  let toastUntil = 0;

  function announce(message) {
    status.textContent = message;
  }

  function showToast(message) {
    toast = message;
    toastUntil = time + 2.4;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Playing. Till the soil, plant seeds, water them, harvest when ready.');
    showToast('Spring, Day 1 — till a bed, plant a seed, water it!');
  }

  function endSeason() {
    screen = SCREEN_OVER;
    if (world.state.earned > best) {
      best = world.state.earned;
      saveBest(best);
    }
    announce(`Season over. Earned ${world.state.earned} coins. Best ${best}.`);
  }

  function hoverPlot() {
    if (!input.mouse.inside) return null;
    return plotAtPoint(input.mouse.x, input.mouse.y);
  }

  function hoverInfoText(plotPos) {
    if (!plotPos) return null;
    const plot = world.state.plots[plotPos.bed * 6 + plotPos.slot];
    if (plot.withered) return `Bed ${plotPos.bed + 1} · withered crop — water it to revive, or hoe to clear`;
    if (plot.crop) {
      const crop = CROPS[plot.crop];
      return `Bed ${plotPos.bed + 1} · ${crop.name} — ${['', 'seed', 'sprout', 'growing', 'mature', 'READY'][plot.stage]} · moisture ${plot.moisture}/3 · sells for ${crop.sell} coins`;
    }
    if (plot.tilled) return `Bed ${plotPos.bed + 1} · tilled soil — plant ${CROPS[world.state.selectedSeed].name} here (moisture ${plot.moisture}/3)`;
    return `Bed ${plotPos.bed + 1} · untilled grass — use the hoe [1] first`;
  }

  function plotCentre(plotPos) {
    const bedY = 104 + plotPos.bed * 126;
    return { x: 16 + 16 + plotPos.slot * 136 + 63, y: bedY + 14 + 44 };
  }

  function handleClick(click) {
    const { x, y } = click;
    if (screen === SCREEN_TITLE) { startGame(); return; }
    if (screen === SCREEN_OVER) { startGame(); return; }
    if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; return; }
    const state = world.state;
    // Buttons first.
    const endDay = LAYOUT.endDay;
    if (x >= endDay.x && x < endDay.x + endDay.w && y >= endDay.y && y < endDay.y + endDay.h) {
      advanceDay();
      return;
    }
    const well = LAYOUT.well;
    if (x >= well.x && x < well.x + well.w && y >= well.y && y < well.y + well.h) {
      world.refillCan();
      audio.water();
      showToast('Can refilled at the well — 8/8');
      return;
    }
    const sell = LAYOUT.sell;
    if (x >= sell.x && x < sell.x + sell.w && y >= sell.y && y < sell.y + sell.h) {
      sellHarvest();
      return;
    }
    // Seed shop rows: click buys one seed and selects it.
    if (x >= LAYOUT.panelX && x < LAYOUT.panelX + LAYOUT.panelW && y >= LAYOUT.shopY && y < LAYOUT.shopY + CROP_ORDER.length * LAYOUT.shopRowH) {
      const index = Math.floor((y - LAYOUT.shopY) / LAYOUT.shopRowH);
      const id = CROP_ORDER[index];
      if (world.buySeed(id)) {
        audio.click();
        showToast(`${CROPS[id].name} seed bought — ${state.seeds[id]} in the pouch`);
      } else {
        audio.error();
        showToast(state.coins < CROPS[id].cost ? 'Not enough coins for that seed yet' : 'Cannot buy right now');
      }
      return;
    }
    // Tool slots.
    if (x >= LAYOUT.panelX && x < LAYOUT.panelX + LAYOUT.panelW && y >= 230 && y < 276) {
      const index = Math.floor((x - (LAYOUT.panelX + 12)) / 88);
      if (index >= 0 && index < 4) {
        state.tool = ['hoe', 'seed', 'water', 'harvest'][index];
        audio.click();
      }
      return;
    }
    // A garden plot.
    const pos = plotAtPoint(x, y);
    if (pos) {
      const plot = state.plots[pos.bed * 6 + pos.slot];
      const before = plot.stage;
      const events = world.useTool(plot);
      const centre = plotCentre(pos);
      if (events & EVENT_PLANT) {
        audio.plant();
        renderer.spawnSparkle(centre.x, centre.y);
        showToast(`${CROPS[plot.crop].name} planted — keep it watered!`);
      } else if (events & EVENT_WATER) {
        audio.water();
        renderer.spawnDrops(centre.x, centre.y);
        showToast('Watered — soil stays damp into tomorrow');
      } else if (events & EVENT_HARVEST) {
        audio.harvest();
        renderer.spawnSparkle(centre.x, centre.y);
        renderer.spawnText(centre.x, centre.y - 20, '+1 harvest', '#2f7d32');
        showToast('Harvested! Sell it from the basket [S]');
      } else if (events & EVENT_ERROR) {
        audio.error();
        showToast(state.tool === 'water' && state.canWater <= 0
          ? 'The can is empty — refill at the well!'
          : state.tool === 'seed' && (state.seeds[state.selectedSeed] ?? 0) <= 0
            ? `No ${CROPS[state.selectedSeed].name} seeds left — buy more in the shop`
            : 'Nothing to do here with this tool');
      } else if (state.tool === 'hoe') {
        audio.click();
        showToast('Soil tilled — ready for seeds');
      }
      void before;
    }
  }

  function sellHarvest() {
    const gained = world.sellAll();
    if (gained > 0) {
      audio.coin();
      showToast(`Sold the harvest for ${gained} coins!`);
    } else {
      audio.error();
      showToast('Basket is empty — harvest a READY crop first');
    }
  }

  function advanceDay() {
    const events = world.endDay();
    if (events & EVENT_ERROR) return;
    audio.day();
    if (events & EVENT_RAIN) {
      audio.rain();
      showToast(`Day ${world.state.day} — rain watered every bed!`);
    } else {
      showToast(`Day ${world.state.day} of ${40} — ${world.state.season === 0 ? 'Spring' : world.state.season === 1 ? 'Summer' : world.state.season === 2 ? 'Autumn' : 'Winter'}`);
    }
    if (events & EVENT_WITHER) {
      showToast('A thirsty crop withered — water dry soil every day!');
    }
    if (events & EVENT_FESTIVAL) {
      audio.festival();
      showToast(world.state.festivalWon
        ? '🏆 HARVEST FESTIVAL WON! 250+ coins by Day 30!'
        : 'The Harvest Festival passed — 250 coins was the target.');
    }
    if (events & EVENT_OVER) endSeason();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_TOOL_HOE) world.state.tool = 'hoe';
    else if (actions & ACTION_TOOL_SEED) world.state.tool = 'seed';
    else if (actions & ACTION_TOOL_WATER) world.state.tool = 'water';
    else if (actions & ACTION_TOOL_HARVEST) world.state.tool = 'harvest';
    if (actions & ACTION_CYCLE_SEED) {
      const index = CROP_ORDER.indexOf(world.state.selectedSeed);
      world.state.selectedSeed = CROP_ORDER[(index + 1) % CROP_ORDER.length];
      audio.click();
      showToast(`Seeds: ${CROPS[world.state.selectedSeed].name} selected`);
    }
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      showToast(muted ? 'Sound off [M]' : 'Sound on [M]');
    }
    if (actions & ACTION_RESTART) {
      if (screen !== SCREEN_TITLE) startGame();
    }
    if (actions & ACTION_SELL && screen === SCREEN_PLAY) sellHarvest();
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startGame();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_OVER) startGame();
    else if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) advanceDay();
  }

  function step() {
    renderer.stepParticles(STEP);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += dt;
    if (toast && time > toastUntil) toast = null;
    handleActions();
    for (const click of input.takeClicks()) handleClick(click);
    if (screen === SCREEN_PLAY || screen === SCREEN_TITLE) {
      accumulator += dt;
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
      }
    }
    const hover = hoverPlot();
    renderer.draw(world.state, screen, {
      best,
      mouse: input.mouse,
      hoverPlot: hover,
      hoverInfo: screen === SCREEN_PLAY ? hoverInfoText(hover) : null,
      toast,
      time,
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberrow Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
