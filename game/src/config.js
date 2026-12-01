// NEON SWARM tuning constants: the arena, the fixed simulation step, the neon
// palette, and every number that shapes how the swarm feels. Gameplay code
// reads these; nothing here reaches into the DOM or the clock.

export const ARENA = { width: 1280, height: 720, margin: 26 };
export const STEP = 1 / 60;

export const PALETTE = {
  void: '#05070f',
  deep: '#0a0e1f',
  grid: '#16204a',
  gridHot: '#24357a',
  player: '#3ff2ff',
  playerCore: '#e8feff',
  bullet: '#aefcff',
  enemyBullet: '#ff4fd8',
  chaser: '#ff3d7e',
  dasher: '#ffb02e',
  splitter: '#57ff7a',
  mini: '#b6ff5e',
  tank: '#ff5340',
  boss: '#ff2e63',
  bossCore: '#ffd166',
  heart: '#ff5d8f',
  score: '#ffffff',
  combo: '#ffe45e',
  text: '#d7e6ff',
  dim: '#7d8fc4',
  pickupRapid: '#ffe45e',
  pickupSpread: '#ff9f43',
  pickupShield: '#4fc3ff',
  pickupLife: '#ff5d8f',
  pickupBomb: '#ff2e63',
};

export const PLAYER_TUNING = {
  radius: 13,
  speed: 305,
  accel: 2400,
  friction: 9,
  startLives: 3,
  maxLives: 5,
  fireInterval: 0.14,
  rapidInterval: 0.07,
  bulletSpeed: 760,
  bulletLife: 0.85,
  bulletRadius: 4,
  dashSpeed: 980,
  dashTime: 0.16,
  dashCooldown: 1.5,
  hurtInvulnerable: 1.3,
  knockback: 260,
};

export const COMBO_TUNING = {
  window: 2.6,
  killsPerStep: 6,
  maxMultiplier: 8,
};

export const PICKUP_TUNING = {
  dropChance: 0.17,
  lifetime: 9,
  magnetRadius: 110,
  magnetSpeed: 260,
  collectRadius: 24,
  rapidSeconds: 8,
  spreadSeconds: 9,
  spreadAngle: 0.16,
};

export const SCORE_VALUES = {
  chaser: 50,
  mini: 25,
  dasher: 80,
  splitter: 100,
  tank: 200,
  boss: 2000,
  waveClearPerWave: 250,
};

export const BOSS_TUNING = {
  everyWaves: 5,
  radius: 54,
  baseHp: 240,
  hpPerBossTier: 90,
  radialBullets: 18,
  aimedBullets: 5,
  bulletSpeed: 245,
  minionTrickle: 4,
};

export const SPAWN_TUNING = {
  telegraphSeconds: 0.65,
  edgePadding: 40,
  maxAlive: 42,
  waveLullSeconds: 2.2,
  firstWaveDelay: 1.1,
};
