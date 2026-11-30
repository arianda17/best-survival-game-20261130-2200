// Emberfall Isle tuning and palette. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the
// screen size. Day and night advance in real time (DAY_LENGTH seconds each).

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Seconds of real time per day phase (day then night). */
export const DAY_LENGTH = 60;

export const PLAYER = {
  width: 22,
  height: 36,
  speed: 260,
  maxHealth: 100,
  maxHunger: 100,
  hungerDrain: 1.6, // hunger per second
  healthDrainWhenStarving: 4, // health per second when hunger is 0
  gatherRadius: 52,
};

export const INVENTORY_SLOTS = 6;

export const RESOURCE = {
  wood: { name: 'Wood', color: '#8b5a2b' },
  stone: { name: 'Stone', color: '#7a7a7a' },
  berry: { name: 'Berry', color: '#c23b3b' },
};

export const CRAFT = {
  campfire: { wood: 4, stone: 3, name: 'Campfire' },
  shelter: { wood: 8, stone: 2, name: 'Shelter' },
};

export const WOLF = {
  width: 34,
  height: 20,
  speed: 95,
  health: 40,
  damage: 8,
  attackCooldown: 1.0,
  spawnIntervalNight: 6,
  maxWolves: 6,
  detectionRange: 320,
};

export const PALETTE = {
  skyDay: '#6fa8dc',
  skyNight: '#0b1026',
  groundDay: '#3a5a2a',
  groundNight: '#1a2a1a',
  player: '#f2c94c',
  ui: '#1b1f2a',
  text: '#eef1f5',
  muted: '#8b93a3',
  health: '#e5534b',
  hunger: '#f2c94c',
  accent: '#ff8c42',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'emberfall-isle.best';
