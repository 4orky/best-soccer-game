// Emberfield Derby — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The pitch rectangle inside the stands. Goals sit on its left/right edges. */
export const PITCH = { x: 90, y: 96, width: 1100, height: 528 };

/** Goal mouth: centred on each short edge of the pitch. */
export const GOAL = { halfWidth: 52, depth: 26 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** One real second of play is this many match minutes: 120 s plays 90'. */
export const MINUTES_PER_SECOND = 90 / 120;

export const MATCH_SECONDS = 120;

export const BALL = {
  radius: 9,
  friction: 0.985,
  maxSpeed: 980,
  kickPower: 620,
  shootPower: 880,
  passPower: 460,
  stopFriction: 0.90,
};

export const PLAYER = {
  radius: 15,
  walkSpeed: 235,
  sprintSpeed: 330,
  accel: 2600,
  friction: 0.86,
  kickReach: 30,
  staminaMax: 100,
  sprintDrain: 26,
  staminaRegen: 11,
  tiredBelow: 25,
};

export const AI = {
  pressRadius: 190,
  shootRange: 330,
  shootChance: 0.012,
  passChance: 0.010,
  reaction: 0.12,
  keeperRange: 120,
};

export const TEAMS = {
  foxes: {
    id: 'foxes',
    name: 'Ember Foxes',
    short: 'EMB',
    attackRight: true,
    shirt: '#e8532f',
    shorts: '#ffffff',
    socks: '#e8532f',
    trim: '#ffd166',
    gkShirt: '#f2c94c',
  },
  herons: {
    id: 'herons',
    name: 'Tide Herons',
    short: 'TID',
    attackRight: false,
    shirt: '#1f8a9e',
    shorts: '#0d3b4d',
    socks: '#1f8a9e',
    trim: '#7fe3f0',
    gkShirt: '#ff5d8f',
  },
};

/** 5-a-side shapes: [x, y] in pitch fractions, x measured from own goal. */
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5 },
  { role: 'DF', x: 0.26, y: 0.28 },
  { role: 'DF', x: 0.26, y: 0.72 },
  { role: 'MF', x: 0.5, y: 0.5 },
  { role: 'FW', x: 0.74, y: 0.5 },
];

export const PALETTE = {
  page: '#0c1420',
  stand: '#1a2436',
  standRow: '#232f47',
  grassA: '#3f9e4d',
  grassB: '#379144',
  line: 'rgba(255,255,255,0.85)',
  chalk: '#ffffff',
  goalNet: 'rgba(255,255,255,0.55)',
  goalPost: '#f5f5f5',
  ball: '#ffffff',
  ballPanel: '#1c1c1c',
  shadow: 'rgba(0,0,0,0.28)',
  hud: '#0d1524',
  hudEdge: '#2b3a55',
  text: '#f4f7fb',
  muted: '#9fb0c8',
  gold: '#ffd166',
  banner: '#12233d',
  confetti: ['#ffd166', '#e8532f', '#7fe3f0', '#ffffff', '#ff5d8f'],
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const DIFFICULTY = {
  amateur: { label: 'Amateur', aiSpeed: 0.82, aiPress: 0.7, keeper: 0.8 },
  pro: { label: 'Pro', aiSpeed: 1.0, aiPress: 1.0, keeper: 1.0 },
  legend: { label: 'Legend', aiSpeed: 1.14, aiPress: 1.25, keeper: 1.18 },
};
