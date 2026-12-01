// The game world: one NeonSwarmWorld owns the ship, the swarm, both bullet
// streams, pickups, the combo chain and the score, and advances everything in
// fixed steps. Rendering reads this state; input arrives as a controls record
// so the screenshot autopilot can drive the same simulation a player does.

import { COMBO_TUNING, PALETTE, PICKUP_TUNING, PLAYER_TUNING, SCORE_VALUES, SPAWN_TUNING } from './config.js';
import { BossCore, spawnEnemy, updateEnemy } from './enemies.js';
import { ParticleSystem } from './particles.js';
import { applyPickup, rollPickupKind, spawnPickup, updatePickup } from './pickups.js';
import { PlayerShip } from './player.js';
import { SeededRandom } from './random.js';
import { SoundSynth } from './audio.js';
import { WaveDirector } from './waves.js';

export const EVENT_NONE = 0;
export const EVENT_WAVE_CLEAR = 1;
export const EVENT_GAME_OVER = 2;
export const EVENT_BOSS = 4;

export class NeonSwarmWorld {
  constructor(seed) {
    this.seed = seed;
    this.sound = new SoundSynth();
    this.reset();
  }

  reset() {
    this.random = new SeededRandom(this.seed);
    this.particles = new ParticleSystem(this.random);
    this.player = new PlayerShip();
    this.director = new WaveDirector(this.random);
    this.enemies = [];
    this.boss = null;
    this.playerBullets = [];
    this.enemyBullets = [];
    this.pickups = [];
    this.score = 0;
    this.kills = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.wave = 0;
    this.time = 0;
    this.comboChain = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.waveState = 'lull';
    this.waveTimer = SPAWN_TUNING.firstWaveDelay;
    this.banner = '';
    this.bannerTimer = 0;
    this.shake = 0;
    this.flashRed = 0;
    this.flashWhite = 0;
    this.gameOver = false;
    this.survivedSeconds = 0;
  }

  get multiplier() {
    return Math.min(COMBO_TUNING.maxMultiplier, 1 + Math.floor(this.comboChain / COMBO_TUNING.killsPerStep));
  }

  get comboFraction() {
    return this.comboTimer > 0 ? this.comboTimer / COMBO_TUNING.window : 0;
  }

  firePlayerBullet(x, y, angle) {
    this.shotsFired += 1;
    this.playerBullets.push({
      x,
      y,
      vx: Math.cos(angle) * PLAYER_TUNING.bulletSpeed,
      vy: Math.sin(angle) * PLAYER_TUNING.bulletSpeed,
      life: PLAYER_TUNING.bulletLife,
      radius: PLAYER_TUNING.bulletRadius,
    });
  }

  fireEnemyBullet(x, y, angle, speed) {
    this.enemyBullets.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 4.5,
      radius: 6,
    });
  }

  spawnEnemyAt(kind, x, y) {
    this.enemies.push(spawnEnemy(kind, x, y, Math.max(1, this.wave), this.random));
  }

  spawnBoss() {
    this.boss = new BossCore(this.wave, this.random);
    this.banner = 'WARNING — BOSS CORE';
    this.bannerTimer = 2.2;
    this.sound.bossAlarm();
  }

  startNextWave() {
    this.wave += 1;
    this.director.beginWave(this.wave);
    this.waveState = 'fighting';
    if (!this.director.isBossWave(this.wave)) {
      this.banner = `WAVE ${this.wave}`;
      this.bannerTimer = 1.8;
      this.sound.waveHorn();
    }
    this.sound.intensity = this.wave;
    return this.director.isBossWave(this.wave) ? EVENT_BOSS : EVENT_NONE;
  }

  addScore(base, x, y) {
    const gained = base * this.multiplier;
    this.score += gained;
    this.particles.floatingText(x, y - 14, `+${gained}`, this.multiplier > 1 ? PALETTE.combo : PALETTE.score, this.multiplier >= 4 ? 21 : 16);
  }

  registerKill(enemy) {
    this.kills += 1;
    this.comboChain += 1;
    this.comboTimer = COMBO_TUNING.window;
    this.bestCombo = Math.max(this.bestCombo, this.multiplier);
    this.addScore(enemy.score, enemy.x, enemy.y);
    const big = enemy.kind === 'tank' || enemy.kind === 'boss';
    this.particles.burst(enemy.x, enemy.y, enemy.color, big ? 34 : 16, big ? 320 : 230);
    this.particles.ring(enemy.x, enemy.y, enemy.color, big ? 110 : 55);
    this.shake = Math.min(9, this.shake + (big ? 5 : 1.6));
    this.sound.explosion(big);
    if (enemy.kind === 'splitter') {
      for (let index = 0; index < 3; index += 1) {
        const angle = (index / 3) * Math.PI * 2 + this.random.angle() * 0.4;
        const mini = spawnEnemy('mini', enemy.x + Math.cos(angle) * 18, enemy.y + Math.sin(angle) * 18, this.wave, this.random);
        mini.telegraph = 0;
        mini.vx = Math.cos(angle) * 190;
        mini.vy = Math.sin(angle) * 190;
        this.enemies.push(mini);
      }
    }
    if (enemy.kind !== 'boss' && this.random.chance(PICKUP_TUNING.dropChance)) {
      this.pickups.push(spawnPickup(rollPickupKind(this.random, this.player), enemy.x, enemy.y, this.random));
    }
  }

  damageEnemy(enemy, damage) {
    enemy.hp -= damage;
    enemy.flash = 1;
    this.sound.enemyHit();
    if (enemy.hp > 0) return false;
    this.registerKill(enemy);
    return true;
  }

  detonateBomb(x, y) {
    this.flashWhite = 1;
    this.shake = 12;
    this.particles.ring(x, y, PALETTE.pickupBomb, 420);
    this.particles.burst(x, y, PALETTE.bossCore, 60, 520);
    this.sound.bomb();
    for (const enemy of [...this.enemies]) {
      if (enemy.telegraph <= 0) this.registerKill(enemy);
    }
    this.enemies = this.enemies.filter((enemy) => enemy.telegraph > 0);
    if (this.boss) {
      this.boss.hp -= 60;
      this.boss.flash = 1;
      if (this.boss.hp <= 0) {
        this.registerKill(this.boss);
        this.boss = null;
      }
    }
    this.enemyBullets = [];
  }

  onPlayerHurt() {
    this.comboChain = 0;
    this.comboTimer = 0;
    this.flashRed = 1;
    this.shake = Math.min(12, this.shake + 7);
    this.particles.burst(this.player.x, this.player.y, PALETTE.heart, 22, 280);
    this.sound.playerHurt();
  }

  onGameOver() {
    this.gameOver = true;
    this.survivedSeconds = this.time;
    this.particles.burst(this.player.x, this.player.y, PALETTE.player, 70, 460);
    this.particles.ring(this.player.x, this.player.y, PALETTE.player, 240);
    this.shake = 14;
    this.sound.explosion(true);
    this.sound.gameOver();
  }

  step(dt, controls) {
    let events = EVENT_NONE;
    this.time += dt;
    this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    this.shake = Math.max(0, this.shake - dt * 26);
    this.flashRed = Math.max(0, this.flashRed - dt * 2.4);
    this.flashWhite = Math.max(0, this.flashWhite - dt * 3.2);
    this.particles.step(dt);
    this.sound.updateBass(dt, !this.gameOver);

    if (this.gameOver) return EVENT_GAME_OVER;

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboChain = 0;
    }

    if (this.waveState === 'lull') {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) events |= this.startNextWave();
    } else {
      this.director.update(this, dt);
      const fieldClear = this.director.exhausted && this.enemies.length === 0 && !this.boss;
      if (fieldClear) {
        const bonus = SCORE_VALUES.waveClearPerWave * this.wave;
        this.score += bonus;
        this.banner = `WAVE ${this.wave} CLEAR  +${bonus}`;
        this.bannerTimer = 1.8;
        this.waveState = 'lull';
        this.waveTimer = SPAWN_TUNING.waveLullSeconds;
        this.enemyBullets = [];
        events |= EVENT_WAVE_CLEAR;
      }
    }

    this.player.update(this, controls, dt);

    for (const enemy of this.enemies) updateEnemy(enemy, this, dt);
    if (this.boss) this.boss.update(this, dt);
    this.separateEnemies(dt);

    this.stepBullets(dt);
    this.stepPickups(dt);
    this.collidePlayer(dt);

    return events;
  }

  separateEnemies(dt) {
    const list = this.enemies;
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const a = list[i];
        const b = list[j];
        if (a.telegraph > 0 || b.telegraph > 0) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy);
        const minDistance = a.radius + b.radius + 2;
        if (distance > 0.01 && distance < minDistance) {
          const push = ((minDistance - distance) / distance) * 34 * dt;
          a.x -= dx * push;
          a.y -= dy * push;
          b.x += dx * push;
          b.y += dy * push;
        }
      }
    }
  }

  stepBullets(dt) {
    for (let index = this.playerBullets.length - 1; index >= 0; index -= 1) {
      const bullet = this.playerBullets[index];
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
      let spent = bullet.life <= 0 || bullet.x < 0 || bullet.x > 1280 || bullet.y < 0 || bullet.y > 720;
      if (!spent && this.boss && this.boss.telegraph <= 0) {
        if (Math.hypot(bullet.x - this.boss.x, bullet.y - this.boss.y) < this.boss.radius + bullet.radius) {
          spent = true;
          this.shotsHit += 1;
          this.particles.burst(bullet.x, bullet.y, PALETTE.bossCore, 4, 160);
          if (this.damageEnemy(this.boss, 1)) this.boss = null;
        }
      }
      if (!spent) {
        for (let enemyIndex = this.enemies.length - 1; enemyIndex >= 0; enemyIndex -= 1) {
          const enemy = this.enemies[enemyIndex];
          if (enemy.telegraph > 0) continue;
          if (Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y) < enemy.radius + bullet.radius) {
            spent = true;
            this.shotsHit += 1;
            this.particles.burst(bullet.x, bullet.y, enemy.color, 4, 150);
            if (this.damageEnemy(enemy, 1)) this.enemies.splice(enemyIndex, 1);
            break;
          }
        }
      }
      if (spent) this.playerBullets.splice(index, 1);
    }

    for (let index = this.enemyBullets.length - 1; index >= 0; index -= 1) {
      const bullet = this.enemyBullets[index];
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
      const player = this.player;
      const hitsPlayer = player.alive && Math.hypot(bullet.x - player.x, bullet.y - player.y) < player.radius + bullet.radius;
      if (hitsPlayer) {
        if (player.hurt(this, bullet.x - bullet.vx * 0.05, bullet.y - bullet.vy * 0.05)) {
          this.enemyBullets.splice(index, 1);
          continue;
        }
      }
      if (bullet.life <= 0 || bullet.x < -20 || bullet.x > 1300 || bullet.y < -20 || bullet.y > 740) {
        this.enemyBullets.splice(index, 1);
      }
    }
  }

  stepPickups(dt) {
    for (let index = this.pickups.length - 1; index >= 0; index -= 1) {
      const pickup = this.pickups[index];
      const collected = this.player.alive && updatePickup(pickup, this.player, dt);
      if (collected) {
        applyPickup(this, pickup);
        this.pickups.splice(index, 1);
      } else if (pickup.age >= pickup.lifetime) {
        this.pickups.splice(index, 1);
      }
    }
  }

  collidePlayer(dt) {
    const player = this.player;
    if (!player.alive) return;
    const targets = this.boss && this.boss.telegraph <= 0 ? [...this.enemies, this.boss] : this.enemies;
    for (const enemy of targets) {
      if (enemy.telegraph > 0) continue;
      const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
      if (distance < enemy.radius + player.radius - 2) {
        if (player.hurt(this, enemy.x, enemy.y)) {
          if (enemy.kind !== 'boss') {
            const index = this.enemies.indexOf(enemy);
            if (index >= 0) {
              this.particles.burst(enemy.x, enemy.y, enemy.color, 14, 220);
              this.enemies.splice(index, 1);
            }
          }
          if (!player.alive) break;
        }
      }
    }
    void dt;
  }

  get accuracy() {
    return this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0;
  }
}
