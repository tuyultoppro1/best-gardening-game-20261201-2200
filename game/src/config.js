// Emberrow Garden: every tuning number, crop, season and colour in one place.
// The garden is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One season lasts this many days; the year runs Spring, Summer, Autumn, Winter. */
export const SEASON_DAYS = 10;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_COLORS = ['#7ec850', '#f2b134', '#e07840', '#7fb2d9'];
export const SEASON_ICONS = ['🌱', '☀', '🍂', '❄'];

/** Crops: growDays is days of watering to reach ready; waterNeed is moisture used per day. */
export const CROPS = {
  radish:    { name: 'Radish',    days: 2, cost: 3,  sell: 8,  water: 1, seasons: [0, 2], color: '#e14b6a', leaf: '#3f9e4d', desc: 'Fast & cheap' },
  lettuce:   { name: 'Lettuce',   days: 3, cost: 4,  sell: 12, water: 1, seasons: [0],    color: '#69c24a', leaf: '#4da33a', desc: 'Spring leaf' },
  carrot:    { name: 'Carrot',    days: 4, cost: 5,  sell: 15, water: 1, seasons: [2, 3], color: '#f07828', leaf: '#3f9e4d', desc: 'Autumn root' },
  kale:      { name: 'Kale',      days: 4, cost: 6,  sell: 18, water: 1, seasons: [3, 0], color: '#4d8f6a', leaf: '#3a7a55', desc: 'Hardy winter' },
  tomato:    { name: 'Tomato',    days: 5, cost: 8,  sell: 25, water: 2, seasons: [1],    color: '#e23b2e', leaf: '#2f7d32', desc: 'Summer vine' },
  sunflower: { name: 'Sunflower', days: 6, cost: 10, sell: 32, water: 2, seasons: [1],    color: '#f7c948', leaf: '#3f9e4d', desc: 'Tall & sunny' },
  pumpkin:   { name: 'Pumpkin',   days: 7, cost: 12, sell: 45, water: 2, seasons: [2],    color: '#f08c1e', leaf: '#2f7d32', desc: 'Festival prize' },
};
export const CROP_ORDER = ['radish', 'lettuce', 'carrot', 'kale', 'tomato', 'sunflower', 'pumpkin'];

/** Growth stages shown on a plot: 0 tilled-empty, 1 seed, 2 sprout, 3 growing, 4 mature, 5 ready. */
export const STAGE_NAMES = ['Tilled', 'Seed', 'Sprout', 'Growing', 'Mature', 'READY'];
export const MAX_MOISTURE = 3;

export const START_COINS = 30;
export const START_SEEDS = { radish: 3, lettuce: 2, carrot: 0, kale: 0, tomato: 0, sunflower: 0, pumpkin: 0 };
export const CAN_CAPACITY = 24;
export const FESTIVAL_DAY = 30;
export const FESTIVAL_TARGET = 250;
export const TOTAL_DAYS = 40;
export const RAIN_CHANCE = 0.25;

export const TOOLS = {
  hoe: { key: '1', name: 'Hoe', verb: 'Till' },
  seed: { key: '2', name: 'Seeds', verb: 'Plant' },
  water: { key: '3', name: 'Watering Can', verb: 'Water' },
  harvest: { key: '4', name: 'Harvest Basket', verb: 'Harvest' },
};
export const TOOL_ORDER = ['hoe', 'seed', 'water', 'harvest'];

export const PALETTE = {
  sky: '#aee3f5',
  skyWarm: '#ffe9a8',
  grass: '#79c25e',
  grassDark: '#5da344',
  dirt: '#8a5a33',
  dirtWet: '#5f3d22',
  dirtDry: '#a9743f',
  bedWood: '#6b4423',
  panel: '#fff8e7',
  panelEdge: '#8a5a33',
  ink: '#2e2118',
  muted: '#6b5a4a',
  coin: '#f7c948',
  water: '#3aa7e0',
  red: '#e23b2e',
  green: '#2f7d32',
  night: 'rgba(20, 30, 80, 0.28)',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best coins total is kept between visits (this browser only). */
export const BEST_KEY = 'emberrow-garden.best-coins';
