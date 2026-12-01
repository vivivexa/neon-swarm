// NEON SWARM boot and screen state machine: title (with a live attract-mode
// swarm behind the logo), play, pause and game over. The simulation advances
// in fixed steps from an accumulator so gameplay speed never depends on the
// display refresh rate. With ?shot= the named scene is staged synchronously
// and drawn once for the screenshot tools.

import { ARENA, STEP } from './config.js';
import { InputState } from './input.js';
import { drawGameOverScreen, drawPauseScreen, drawTitleScreen, drawWorld, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { autopilotControls, stageShot } from './shots.js';
import { NeonSwarmWorld } from './world.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 1;
const shotName = params.get('shot');

const world = new NeonSwarmWorld(seed);
const input = new InputState(canvas);
let screen = SCREEN_TITLE;
let bestScore = 0;
let newBest = false;
let announcedWave = 0;

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / ARENA.width, canvas.height / ARENA.height);
  input.view = {
    scale,
    offsetX: (canvas.width - ARENA.width * scale) / 2,
    offsetY: (canvas.height - ARENA.height * scale) / 2,
    width: ARENA.width,
    height: ARENA.height,
  };
}

function announce(text) {
  statusLine.textContent = text;
}

function startRun() {
  world.reset();
  screen = SCREEN_PLAY;
  newBest = false;
  announcedWave = 0;
  world.sound.unlock();
  announce('NEON SWARM started. Wave 1 incoming.');
}

function playerControls() {
  return {
    move: input.moveVector(),
    aimX: input.mouseX,
    aimY: input.mouseY,
    firing: input.firing(),
    dash: input.takeDash(),
  };
}

function stepScreen(dt) {
  if (input.takeMute()) {
    world.sound.unlock();
    announce(world.sound.toggleMute() ? 'Sound muted.' : 'Sound on.');
  }
  if (screen === SCREEN_TITLE) {
    world.step(dt, autopilotControls(world, false));
    if (world.gameOver) world.reset();
    if (input.takeStart()) startRun();
    return;
  }
  if (screen === SCREEN_PLAY) {
    input.takeStart();
    if (input.takePause()) {
      screen = SCREEN_PAUSE;
      announce('Paused.');
      return;
    }
    world.step(dt, playerControls());
    if (world.wave !== announcedWave) {
      announcedWave = world.wave;
      announce(world.director.isBossWave(world.wave) ? `Wave ${world.wave}: boss core.` : `Wave ${world.wave}. Score ${world.score}.`);
    }
    if (world.gameOver) {
      screen = SCREEN_OVER;
      newBest = world.score > bestScore;
      bestScore = Math.max(bestScore, world.score);
      announce(`Game over. Final score ${world.score}, wave ${world.wave}.`);
    }
    return;
  }
  if (screen === SCREEN_PAUSE) {
    if (input.takePause() || input.takeStart()) {
      screen = SCREEN_PLAY;
      announce('Resumed.');
    }
    return;
  }
  if (screen === SCREEN_OVER) {
    world.particles.step(dt);
    world.time += dt;
    if (input.takeStart()) startRun();
  }
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(input.view.scale, 0, 0, input.view.scale, input.view.offsetX, input.view.offsetY);
  if (screen === SCREEN_TITLE) drawTitleScreen(ctx, world, bestScore);
  else if (screen === SCREEN_PLAY) drawWorld(ctx, world);
  else if (screen === SCREEN_PAUSE) drawPauseScreen(ctx, world);
  else drawGameOverScreen(ctx, world, bestScore, newBest);
}

window.addEventListener('resize', fitCanvas);
fitCanvas();

if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  bestScore = staged.best;
  newBest = staged.screen === SCREEN_OVER;
  draw();
  window.__shotReady = true;
  window.__shotState = {
    screen,
    score: world.score,
    wave: world.wave,
    lives: world.player.lives,
    enemies: world.enemies.length,
    boss: Boolean(world.boss),
    gameOver: world.gameOver,
    combo: world.multiplier,
  };
} else {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      stepScreen(STEP);
      accumulator -= STEP;
    }
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
