// The swarm itself: four enemy kinds with distinct silhouettes and behaviours
// (chaser, dasher, splitter, tank), the minis a splitter bursts into, and the
// boss core that anchors every fifth wave. Each enemy is a plain record the
// world steps; behaviour lives in updateEnemy and the BossCore class.

import { BOSS_TUNING, PALETTE, SCORE_VALUES } from './config.js';

export const ENEMY_TYPES = {
  chaser: { radius: 13, hp: 2, speed: 118, color: PALETTE.chaser, score: SCORE_VALUES.chaser, cost: 1 },
  mini: { radius: 8, hp: 1, speed: 168, color: PALETTE.mini, score: SCORE_VALUES.mini, cost: 0 },
  dasher: { radius: 12, hp: 2, speed: 96, color: PALETTE.dasher, score: SCORE_VALUES.dasher, cost: 2 },
  splitter: { radius: 19, hp: 5, speed: 66, color: PALETTE.splitter, score: SCORE_VALUES.splitter, cost: 3 },
  tank: { radius: 24, hp: 14, speed: 42, color: PALETTE.tank, score: SCORE_VALUES.tank, cost: 5 },
};

export function spawnEnemy(kind, x, y, wave, random) {
  const base = ENEMY_TYPES[kind];
  const hpScale = 1 + Math.floor(wave / 4);
  return {
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: base.radius,
    hp: base.hp + (kind === 'tank' ? wave : hpScale - 1),
    maxHp: base.hp + (kind === 'tank' ? wave : hpScale - 1),
    speed: base.speed * random.range(0.9, 1.12) * (1 + wave * 0.012),
    color: base.color,
    score: base.score,
    telegraph: 0.65,
    state: 'spawn',
    stateTime: 0,
    wobble: random.range(0, Math.PI * 2),
    flash: 0,
    shootTimer: random.range(1.6, 3.2),
    dashVx: 0,
    dashVy: 0,
  };
}

function steerToward(enemy, targetX, targetY, speed, dt, turnRate) {
  const dx = targetX - enemy.x;
  const dy = targetY - enemy.y;
  const distance = Math.hypot(dx, dy) || 1;
  const wantedVx = (dx / distance) * speed;
  const wantedVy = (dy / distance) * speed;
  const blend = Math.min(1, turnRate * dt);
  enemy.vx += (wantedVx - enemy.vx) * blend;
  enemy.vy += (wantedVy - enemy.vy) * blend;
}

export function updateEnemy(enemy, world, dt) {
  const player = world.player;
  enemy.stateTime += dt;
  enemy.flash = Math.max(0, enemy.flash - dt * 6);
  if (enemy.telegraph > 0) {
    enemy.telegraph -= dt;
    return;
  }
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const distance = Math.hypot(dx, dy) || 1;

  if (enemy.kind === 'chaser' || enemy.kind === 'mini') {
    enemy.wobble += dt * 5;
    const sway = Math.sin(enemy.wobble) * 26;
    steerToward(enemy, player.x + (-dy / distance) * sway, player.y + (dx / distance) * sway, enemy.speed, dt, 3.4);
  } else if (enemy.kind === 'splitter') {
    steerToward(enemy, player.x, player.y, enemy.speed, dt, 1.8);
  } else if (enemy.kind === 'tank') {
    steerToward(enemy, player.x, player.y, enemy.speed, dt, 1.2);
    if (world.wave >= 6 && distance < 560) {
      enemy.shootTimer -= dt;
      if (enemy.shootTimer <= 0) {
        enemy.shootTimer = world.random.range(2.4, 3.6);
        world.fireEnemyBullet(enemy.x, enemy.y, Math.atan2(dy, dx), 230);
      }
    }
  } else if (enemy.kind === 'dasher') {
    if (enemy.state === 'spawn' || enemy.state === 'stalk') {
      enemy.state = 'stalk';
      steerToward(enemy, player.x, player.y, enemy.speed, dt, 2.6);
      if (distance < 300 && enemy.stateTime > 0.7) {
        enemy.state = 'aim';
        enemy.stateTime = 0;
        enemy.vx *= 0.25;
        enemy.vy *= 0.25;
      }
    } else if (enemy.state === 'aim') {
      enemy.dashVx = (dx / distance) * 560;
      enemy.dashVy = (dy / distance) * 560;
      if (enemy.stateTime >= 0.45) {
        enemy.state = 'lunge';
        enemy.stateTime = 0;
        enemy.vx = enemy.dashVx;
        enemy.vy = enemy.dashVy;
      }
    } else if (enemy.state === 'lunge') {
      if (enemy.stateTime >= 0.42) {
        enemy.state = 'stalk';
        enemy.stateTime = 0;
      }
    }
  }

  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
  enemy.x = Math.max(enemy.radius, Math.min(1280 - enemy.radius, enemy.x));
  enemy.y = Math.max(enemy.radius, Math.min(720 - enemy.radius, enemy.y));
}

export class BossCore {
  constructor(wave, random) {
    const tier = Math.floor(wave / BOSS_TUNING.everyWaves);
    this.kind = 'boss';
    this.x = 640;
    this.y = 150;
    this.vx = 0;
    this.vy = 0;
    this.radius = BOSS_TUNING.radius;
    this.maxHp = BOSS_TUNING.baseHp + tier * BOSS_TUNING.hpPerBossTier;
    this.hp = this.maxHp;
    this.color = PALETTE.boss;
    this.score = SCORE_VALUES.boss;
    this.telegraph = 0.65;
    this.flash = 0;
    this.age = 0;
    this.rotation = 0;
    this.attackTimer = 2.2;
    this.attackIndex = 0;
    this.trickleTimer = 5;
    this.spiralAngle = random.angle();
    this.entered = false;
  }

  get phaseTwo() {
    return this.hp < this.maxHp * 0.4;
  }

  update(world, dt) {
    this.age += dt;
    this.flash = Math.max(0, this.flash - dt * 6);
    if (this.telegraph > 0) {
      this.telegraph -= dt;
      return;
    }
    this.entered = true;
    this.rotation += dt * (this.phaseTwo ? 1.5 : 0.8);
    const anchorX = 640 + Math.sin(this.age * 0.45) * 330;
    const anchorY = 190 + Math.sin(this.age * 0.9) * 70;
    this.vx += (anchorX - this.x) * 1.6 * dt;
    this.vy += (anchorY - this.y) * 1.6 * dt;
    this.vx *= 1 - 1.4 * dt;
    this.vy *= 1 - 1.4 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.attackTimer -= dt;
    if (this.attackTimer <= 0) {
      this.attackTimer = this.phaseTwo ? 1.7 : 2.4;
      this.attackIndex = (this.attackIndex + 1) % 3;
      if (this.attackIndex === 0) this.radialBurst(world);
      else if (this.attackIndex === 1) this.aimedSpread(world);
      else this.spiralBurst(world);
    }
    this.trickleTimer -= dt;
    if (this.trickleTimer <= 0) {
      this.trickleTimer = 6.5;
      for (let index = 0; index < BOSS_TUNING.minionTrickle; index += 1) {
        const angle = (index / BOSS_TUNING.minionTrickle) * Math.PI * 2 + this.rotation;
        world.spawnEnemyAt('mini', this.x + Math.cos(angle) * 80, this.y + Math.sin(angle) * 80);
      }
    }
  }

  radialBurst(world) {
    const count = BOSS_TUNING.radialBullets + (this.phaseTwo ? 6 : 0);
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2 + this.rotation;
      world.fireEnemyBullet(this.x, this.y, angle, BOSS_TUNING.bulletSpeed);
    }
  }

  aimedSpread(world) {
    const player = world.player;
    const base = Math.atan2(player.y - this.y, player.x - this.x);
    for (let index = 0; index < BOSS_TUNING.aimedBullets; index += 1) {
      const offset = (index - (BOSS_TUNING.aimedBullets - 1) / 2) * 0.13;
      world.fireEnemyBullet(this.x, this.y, base + offset, BOSS_TUNING.bulletSpeed + 45);
    }
  }

  spiralBurst(world) {
    for (let index = 0; index < 10; index += 1) {
      this.spiralAngle += 0.62;
      world.fireEnemyBullet(this.x, this.y, this.spiralAngle, BOSS_TUNING.bulletSpeed - 25);
    }
  }
}
