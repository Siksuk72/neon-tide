// NEON TIDE — tuning, content tables and the cast of Lantern Pier.
// One file, one job: every number the game plays by lives here, so a balance
// change never touches the simulation or the renderer.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const BEST_KEY = 'neon-tide-best';
export const TOTAL_WAVES = 12;

/** The run's urgent clock: dawn breaks this many seconds after the first wave. */
export const DAWN_SECONDS = 360;
/** Seconds added to the dawn clock when a wave is cleared. */
export const WAVE_CLEAR_BONUS_SECONDS = 15;

export const PLAYER = {
  width: 66,
  height: 42,
  y: 636,
  speed: 540,
  fireInterval: 0.17,
  rapidInterval: 0.09,
  bulletSpeed: 820,
  startLives: 3,
  maxLives: 5,
  invulnerableSeconds: 2.2,
};

export const COMBO_WINDOW_SECONDS = 2.5;
export const COMBO_MAX = 8;

/** The eight tide-beasts that come up out of the dark water. */
export const ENEMY_TYPES = {
  mote:   { name: 'Ember Mote',   hp: 1, speed: 62,  score: 50,  radius: 14, color: '#ffb347', kind: 'drift' },
  eel:    { name: 'Glimmer Eel',  hp: 1, speed: 96,  score: 80,  radius: 15, color: '#4de3ff', kind: 'zigzag' },
  crab:   { name: 'Buoy Crab',    hp: 2, speed: 48,  score: 120, radius: 22, color: '#ff6b81', kind: 'drift' },
  wisp:   { name: 'Fog Wisp',     hp: 1, speed: 150, score: 100, radius: 13, color: '#c9b8ff', kind: 'sine' },
  jelly:  { name: 'Spitter Jelly',hp: 2, speed: 58,  score: 150, radius: 20, color: '#7dff9e', kind: 'shooter' },
  mine:   { name: 'Lantern Mine', hp: 1, speed: 74,  score: 90,  radius: 16, color: '#ffd23f', kind: 'drift' },
  gull:   { name: 'Storm Gull',   hp: 2, speed: 190, score: 180, radius: 17, color: '#ff9de2', kind: 'diver' },
  king:   { name: 'THE TIDE KING', hp: 130, speed: 34, score: 5000, radius: 74, color: '#ff4d6d', kind: 'boss' },
};

/** Wave plans: which beasts arrive, how many, how fast the pier sends them. */
export const WAVES = [
  { name: 'FIRST RIPPLES',   plan: [['mote', 10]],                                  interval: 1.15 },
  { name: 'EELS IN THE GLOW',plan: [['mote', 8], ['eel', 6]],                        interval: 1.0 },
  { name: 'CRABS ON THE BOARDS', plan: [['mote', 8], ['eel', 6], ['crab', 4]],       interval: 0.95 },
  { name: 'FOG ROLLS IN',    plan: [['wisp', 10], ['eel', 6], ['mote', 6]],          interval: 0.9 },
  { name: 'JELLY RAIN',      plan: [['jelly', 6], ['mote', 10], ['crab', 4]],        interval: 0.85 },
  { name: 'MINES ADRIFT',    plan: [['mine', 10], ['eel', 8], ['wisp', 6]],          interval: 0.8 },
  { name: 'GULLS AT DUSK',   plan: [['gull', 8], ['jelly', 5], ['mote', 8]],         interval: 0.78 },
  { name: 'THE TIDE QUICKENS', plan: [['eel', 10], ['wisp', 10], ['crab', 6], ['jelly', 4]], interval: 0.72 },
  { name: 'STORM SURGE',     plan: [['gull', 10], ['mine', 8], ['jelly', 6], ['mote', 8]], interval: 0.68 },
  { name: 'NEON BLACKOUT',   plan: [['wisp', 12], ['gull', 8], ['eel', 10], ['crab', 6]], interval: 0.64 },
  { name: 'THE LAST SWELL',  plan: [['jelly', 8], ['gull', 10], ['mine', 10], ['wisp', 10]], interval: 0.6 },
  { name: 'THE TIDE KING',   plan: [['king', 1], ['eel', 6], ['wisp', 6]],           interval: 0.9 },
];

/** The six lantern powers that drift down on the tide. */
export const POWERUPS = {
  spread: { name: 'SPREAD LANTERN', color: '#ff9de2', seconds: 14 },
  rapid:  { name: 'RAPID WICK',     color: '#4de3ff', seconds: 14 },
  shield: { name: 'HARBOUR SHIELD', color: '#7dff9e', seconds: 12 },
  magnet: { name: 'EMBER MAGNET',   color: '#ffb347', seconds: 14 },
  bomb:   { name: 'TIDE BOMB',      color: '#ff4d6d', seconds: 0 },
  heart:  { name: 'SPARE LANTERN',  color: '#ff6b81', seconds: 0 },
};

export const DROP_CHANCE = { powerup: 0.09, ember: 0.55, heart: 0.012 };
export const EMBER_SCORE = 25;

/** The five regulars of Lantern Pier, who cheer the keeper on between waves. */
export const REGULARS = [
  { name: 'SURO',  role: 'harbormaster', line: 'Hold the pier, keeper — the tide fears a steady light.' },
  { name: 'NIA',   role: 'net-mender',   line: 'I mended your nets twice already. Do not make it three.' },
  { name: 'BIMO',  role: 'ferry boy',    line: 'The gulls are scared of you now. I saw it myself!' },
  { name: 'RATNA', role: 'tea seller',   line: 'Hot tea when dawn comes. Stay alive to drink it.' },
  { name: 'KOKO',  role: 'pier cat',     line: 'Mrrp. (Koko approves of your aim.)' },
];

/** Ten feats to chase across runs. */
export const FEATS = [
  { id: 'first-light',   name: 'FIRST LIGHT',    text: 'Sink your first tide-beast.' },
  { id: 'combo5',        name: 'FIVE IN A ROW',  text: 'Reach a x5 combo.' },
  { id: 'combo8',        name: 'UNBROKEN CHAIN', text: 'Reach a x8 combo.' },
  { id: 'wave5',         name: 'HALFWAY TO DAWN', text: 'Clear wave 5.' },
  { id: 'wave10',        name: 'THE DEEP END',   text: 'Clear wave 10.' },
  { id: 'clean-wave',    name: 'UNTOUCHED',      text: 'Clear a wave without taking a hit.' },
  { id: 'hoard',         name: 'EMBER HOARD',    text: 'Collect 50 embers in one run.' },
  { id: 'bombardier',    name: 'BOMBARDIER',     text: 'Set off a Tide Bomb.' },
  { id: 'shieldbearer',  name: 'SHIELDBEARER',  text: 'Block a hit with the Harbour Shield.' },
  { id: 'king-slayer',   name: 'KINGSLAYER',     text: 'Sink THE TIDE KING and hold the pier till dawn.' },
];
