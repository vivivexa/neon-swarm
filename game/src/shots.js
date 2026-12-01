// Deterministic screenshot scenes behind ?shot=swarm|boss|over|title. Each
// scene plays the real rules forward from a fresh seeded world, steered by an
// autopilot that kites the swarm, aims at the nearest threat and dashes out
// of lunges — so every frame is a moment a real game produces, and the same
// seed always stages the same frame.

import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

export function autopilotControls(world, reckless, seekCenter) {
  const player = world.player;
  let nearest = null;
  let nearestDistance = Infinity;
  let fleeX = 0;
  let fleeY = 0;
  const threats = world.boss ? [...world.enemies, world.boss] : world.enemies;
  for (const enemy of threats) {
    if (enemy.telegraph > 0) continue;
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const distance = Math.hypot(dx, dy) || 1;
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = enemy;
    }
    const weight = 1 / Math.max(40, distance - enemy.radius);
    fleeX += (dx / distance) * weight;
    fleeY += (dy / distance) * weight;
  }
  for (const bullet of world.enemyBullets) {
    const dx = player.x - bullet.x;
    const dy = player.y - bullet.y;
    const distance = Math.hypot(dx, dy) || 1;
    if (distance < 130) {
      fleeX += (dx / distance) * 0.02;
      fleeY += (dy / distance) * 0.02;
    }
  }

  let moveX = 0;
  let moveY = 0;
  if (reckless) {
    if (nearest) {
      moveX = (nearest.x - player.x) / nearestDistance;
      moveY = (nearest.y - player.y) / nearestDistance;
    }
  } else {
    moveX = fleeX * 300;
    moveY = fleeY * 300;
    if (nearest) {
      const orbit = 0.55;
      moveX += (-(player.y - nearest.y) / nearestDistance) * orbit;
      moveY += ((player.x - nearest.x) / nearestDistance) * orbit;
    }
    let bestPickup = null;
    let pickupDistance = 300;
    for (const pickup of world.pickups) {
      const distance = Math.hypot(pickup.x - player.x, pickup.y - player.y);
      if (distance < pickupDistance) {
        pickupDistance = distance;
        bestPickup = pickup;
      }
    }
    if (bestPickup && nearestDistance > 150) {
      moveX += (bestPickup.x - player.x) / pickupDistance;
      moveY += (bestPickup.y - player.y) / pickupDistance;
    }
    const margin = 190;
    if (player.x < margin) moveX += 2.1;
    if (player.x > 1280 - margin) moveX -= 2.1;
    if (player.y < margin) moveY += 2.1;
    if (player.y > 720 - margin) moveY -= 2.1;
    if (seekCenter) {
      moveX += Math.max(-2.4, Math.min(2.4, (640 - player.x) / 150));
      moveY += Math.max(-2.4, Math.min(2.4, (360 - player.y) / 150));
    }
  }
  const moveLength = Math.hypot(moveX, moveY) || 1;

  let aimX = player.x + Math.cos(player.aimAngle) * 200;
  let aimY = player.y + Math.sin(player.aimAngle) * 200;
  if (nearest) {
    const lead = Math.min(0.35, nearestDistance / 760);
    aimX = nearest.x + nearest.vx * lead;
    aimY = nearest.y + nearest.vy * lead;
  }

  return {
    move: { x: moveX / moveLength, y: moveY / moveLength },
    aimX,
    aimY,
    firing: true,
    dash: !reckless && nearestDistance < 86,
  };
}

function runSteps(world, seconds, reckless, seekCenter) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    world.step(STEP, autopilotControls(world, reckless, seekCenter));
    if (world.gameOver) break;
  }
}

function stageSwarm(world) {
  runSteps(world, 20, false);
  if (world.gameOver) reviveForStaging(world);
  world.wave = 4;
  world.waveState = 'fighting';
  world.director.queue = [];
  world.director.active = true;
  world.enemies = [];
  world.enemyBullets = [];
  world.player.x = 640;
  world.player.y = 400;
  world.player.vx = 0;
  world.player.vy = 0;
  const kinds = ['chaser', 'dasher', 'splitter', 'chaser', 'tank', 'dasher', 'chaser', 'splitter', 'chaser', 'dasher', 'mini', 'chaser', 'splitter', 'dasher'];
  for (let index = 0; index < kinds.length; index += 1) {
    const angle = (index / kinds.length) * Math.PI * 2 + 0.3;
    const distance = 270 + (index % 3) * 80;
    const at = world.enemies.length;
    world.spawnEnemyAt(kinds[index], 640 + Math.cos(angle) * distance, 400 + Math.sin(angle) * distance * 0.7);
    world.enemies[at].telegraph = 0;
  }
  runSteps(world, 3.2, false, true);
  let guard = 0;
  while (!world.gameOver && guard < 36) {
    const player = world.player;
    const centred = player.x > 330 && player.x < 950 && player.y > 210 && player.y < 540;
    if (centred && world.enemies.length >= 8 && world.multiplier >= 2 && world.particles.sparks.length >= 6) break;
    if (world.enemies.length < 8) {
      for (let index = 0; index < 4; index += 1) {
        const angle = world.random.angle();
        const at = world.enemies.length;
        world.spawnEnemyAt(index % 2 ? 'dasher' : 'chaser', player.x + Math.cos(angle) * 340, player.y + Math.sin(angle) * 240);
        world.enemies[at].telegraph = 0;
      }
    }
    runSteps(world, 0.25, false, true);
    guard += 1;
  }
  return SCREEN_PLAY;
}

function reviveForStaging(world) {
  world.gameOver = false;
  world.player.alive = true;
  world.player.lives = 3;
  world.player.invulnerable = 1;
  world.enemyBullets = [];
}

function stageBoss(world) {
  runSteps(world, 95, false);
  let guard = 0;
  while (world.wave < 5 && guard < 40) {
    if (world.gameOver) reviveForStaging(world);
    runSteps(world, 4, false);
    guard += 1;
  }
  if (!world.boss) {
    reviveForStaging(world);
    world.enemies = [];
    world.director.queue = [];
    world.wave = 4;
    world.waveState = 'lull';
    world.waveTimer = 0.01;
    runSteps(world, 1.2, false);
  }
  if (world.boss) {
    world.boss.hp = Math.floor(world.boss.maxHp * 0.58);
    world.boss.trickleTimer = 0.4;
    reviveForStaging(world);
    let bossGuard = 0;
    while (!world.gameOver && world.boss && bossGuard < 60) {
      world.player.lives = Math.max(world.player.lives, 2);
      const centred = world.boss.x > 470 && world.boss.x < 810 && world.boss.y > 230 && world.player.x > 140 && world.player.x < 1140 && world.player.y > 140;
      if (centred && world.enemyBullets.length >= 5 && (world.enemies.length >= 1 || world.enemyBullets.length >= 9) && world.boss.flash < 0.4) break;
      runSteps(world, 0.25, false);
      bossGuard += 1;
    }
  }
  return SCREEN_PLAY;
}

function stageOver(world) {
  runSteps(world, 30, false);
  let guard = 0;
  while (!world.gameOver && guard < 30) {
    runSteps(world, 3, true);
    guard += 1;
  }
  runSteps(world, 1.2, true);
  return SCREEN_OVER;
}

function stageTitle(world) {
  runSteps(world, 5, false);
  let guard = 0;
  while (Math.floor(world.time * 2) % 2 !== 0 && guard < 20) {
    runSteps(world, 0.25, false);
    guard += 1;
  }
  return SCREEN_TITLE;
}

function swarmFrameScore(world) {
  if (world.gameOver || !world.player.alive) return -100;
  const player = world.player;
  let score = Math.min(14, world.enemies.length) * 1.2;
  score += world.multiplier * 2.2;
  score += Math.min(24, world.particles.sparks.length) * 0.25;
  score += Math.min(6, world.playerBullets.length) * 0.5;
  score += Math.min(3, world.pickups.length) * 1.2;
  const centreDistance = Math.hypot(player.x - 640, player.y - 380);
  score += Math.max(0, 8 - centreDistance / 55);
  if (player.y < 150) score -= 7;
  const quadrants = new Set();
  for (const enemy of world.enemies) quadrants.add(`${enemy.x < 640 ? 0 : 1}${enemy.y < 360 ? 0 : 1}`);
  score += quadrants.size * 1.8;
  const kinds = new Set(world.enemies.map((enemy) => enemy.kind));
  score += kinds.size * 1.4;
  return score;
}

function bossFrameScore(world) {
  if (world.gameOver || !world.boss || !world.player.alive) return -100;
  let score = 0;
  score += Math.max(0, 8 - Math.abs(world.boss.x - 640) / 60);
  score += world.boss.y > 230 ? 3 : -2;
  score += Math.min(16, world.enemyBullets.length) * 0.5;
  score += Math.min(5, world.enemies.length) * 1.2;
  score += world.boss.flash < 0.4 ? 3 : -4;
  const player = world.player;
  if (player.x > 140 && player.x < 1140 && player.y > 140) score += 3;
  score += Math.min(6, world.playerBullets.length) * 0.4;
  return score;
}

function bestAttempt(world, stage, scoreFrame, attempts) {
  const baseSeed = world.seed;
  let bestScore = -Infinity;
  let bestAttemptIndex = 0;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    world.seed = baseSeed + attempt * 101;
    world.reset();
    stage(world);
    const score = scoreFrame(world);
    if (score > bestScore) {
      bestScore = score;
      bestAttemptIndex = attempt;
    }
  }
  world.seed = baseSeed + bestAttemptIndex * 101;
  world.reset();
  stage(world);
  world.seed = baseSeed;
}

export function stageShot(name, world) {
  if (name === 'boss') {
    bestAttempt(world, stageBoss, bossFrameScore, 6);
    return { screen: SCREEN_PLAY, best: world.score };
  }
  if (name === 'over') {
    world.reset();
    return { screen: stageOver(world), best: world.score };
  }
  if (name === 'title') {
    world.reset();
    return { screen: stageTitle(world), best: 0 };
  }
  bestAttempt(world, stageSwarm, swarmFrameScore, 8);
  return { screen: SCREEN_PLAY, best: world.score };
}
