// The interceptor ship: twin-stick movement with a little drift, mouse aim,
// a dash that slips through danger, and weapon timers fed by pickups. The
// world owns bullets and damage; the ship owns how it moves and fires.

import { ARENA, PICKUP_TUNING, PLAYER_TUNING } from './config.js';

export class PlayerShip {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = ARENA.width / 2;
    this.y = ARENA.height / 2 + 60;
    this.vx = 0;
    this.vy = 0;
    this.radius = PLAYER_TUNING.radius;
    this.aimAngle = -Math.PI / 2;
    this.lives = PLAYER_TUNING.startLives;
    this.maxLives = PLAYER_TUNING.maxLives;
    this.fireTimer = 0;
    this.dashTime = 0;
    this.dashCooldown = 0;
    this.dashVx = 0;
    this.dashVy = 0;
    this.invulnerable = 0;
    this.shield = false;
    this.rapidTime = 0;
    this.spreadTime = 0;
    this.muzzleFlash = 0;
    this.alive = true;
  }

  get dashReady() {
    return this.dashCooldown <= 0;
  }

  get dashFraction() {
    return 1 - Math.max(0, this.dashCooldown) / PLAYER_TUNING.dashCooldown;
  }

  update(world, controls, dt) {
    if (!this.alive) return;
    this.fireTimer -= dt;
    this.dashCooldown -= dt;
    this.invulnerable -= dt;
    this.rapidTime -= dt;
    this.spreadTime -= dt;
    this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 14);

    const aimDx = controls.aimX - this.x;
    const aimDy = controls.aimY - this.y;
    if (Math.hypot(aimDx, aimDy) > 4) this.aimAngle = Math.atan2(aimDy, aimDx);

    if (controls.dash && this.dashReady && this.dashTime <= 0) {
      const move = controls.move;
      const length = Math.hypot(move.x, move.y);
      const dirX = length > 0.1 ? move.x / length : Math.cos(this.aimAngle);
      const dirY = length > 0.1 ? move.y / length : Math.sin(this.aimAngle);
      this.dashVx = dirX * PLAYER_TUNING.dashSpeed;
      this.dashVy = dirY * PLAYER_TUNING.dashSpeed;
      this.dashTime = PLAYER_TUNING.dashTime;
      this.dashCooldown = PLAYER_TUNING.dashCooldown;
      this.invulnerable = Math.max(this.invulnerable, PLAYER_TUNING.dashTime + 0.05);
      world.sound.dash();
    }

    if (this.dashTime > 0) {
      this.dashTime -= dt;
      this.vx = this.dashVx;
      this.vy = this.dashVy;
      world.particles.trail(this.x, this.y, '#3ff2ff');
    } else {
      this.vx += controls.move.x * PLAYER_TUNING.accel * dt;
      this.vy += controls.move.y * PLAYER_TUNING.accel * dt;
      const damp = Math.max(0, 1 - PLAYER_TUNING.friction * dt);
      this.vx *= damp;
      this.vy *= damp;
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > PLAYER_TUNING.speed) {
        this.vx = (this.vx / speed) * PLAYER_TUNING.speed;
        this.vy = (this.vy / speed) * PLAYER_TUNING.speed;
      }
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.x = Math.max(ARENA.margin + this.radius, Math.min(ARENA.width - ARENA.margin - this.radius, this.x));
    this.y = Math.max(ARENA.margin + this.radius, Math.min(ARENA.height - ARENA.margin - this.radius, this.y));

    if (controls.firing && this.fireTimer <= 0) {
      this.fireTimer = this.rapidTime > 0 ? PLAYER_TUNING.rapidInterval : PLAYER_TUNING.fireInterval;
      this.muzzleFlash = 1;
      const noseX = this.x + Math.cos(this.aimAngle) * (this.radius + 6);
      const noseY = this.y + Math.sin(this.aimAngle) * (this.radius + 6);
      world.firePlayerBullet(noseX, noseY, this.aimAngle);
      if (this.spreadTime > 0) {
        world.firePlayerBullet(noseX, noseY, this.aimAngle - PICKUP_TUNING.spreadAngle);
        world.firePlayerBullet(noseX, noseY, this.aimAngle + PICKUP_TUNING.spreadAngle);
      }
      world.sound.shoot();
    }
  }

  hurt(world, fromX, fromY) {
    if (!this.alive || this.invulnerable > 0) return false;
    if (this.shield) {
      this.shield = false;
      this.invulnerable = 0.9;
      world.particles.ring(this.x, this.y, '#4fc3ff', 90);
      world.particles.floatingText(this.x, this.y - 30, 'SHIELD DOWN', '#4fc3ff', 18);
      world.sound.enemyHit();
      return true;
    }
    this.lives -= 1;
    this.invulnerable = PLAYER_TUNING.hurtInvulnerable;
    const dx = this.x - fromX;
    const dy = this.y - fromY;
    const distance = Math.hypot(dx, dy) || 1;
    this.vx += (dx / distance) * PLAYER_TUNING.knockback;
    this.vy += (dy / distance) * PLAYER_TUNING.knockback;
    world.onPlayerHurt();
    if (this.lives <= 0) {
      this.alive = false;
      world.onGameOver();
    }
    return true;
  }
}
