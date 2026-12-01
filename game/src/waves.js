// The wave director: it turns a wave number into a spawn queue with a budget,
// unlocks new enemy kinds as waves climb, paces arrivals so pressure builds
// instead of arriving all at once, and calls the boss core every fifth wave.

import { BOSS_TUNING, SPAWN_TUNING } from './config.js';
import { ENEMY_TYPES } from './enemies.js';

export class WaveDirector {
  constructor(random) {
    this.random = random;
    this.queue = [];
    this.spawnTimer = 0;
    this.active = false;
  }

  isBossWave(wave) {
    return wave % BOSS_TUNING.everyWaves === 0;
  }

  budgetFor(wave) {
    return 9 + wave * 4;
  }

  unlockedKinds(wave) {
    const kinds = ['chaser'];
    if (wave >= 2) kinds.push('dasher');
    if (wave >= 3) kinds.push('splitter');
    if (wave >= 4) kinds.push('tank');
    return kinds;
  }

  beginWave(wave) {
    this.queue = [];
    this.active = true;
    this.spawnTimer = 0.4;
    if (this.isBossWave(wave)) {
      this.queue.push('boss');
      const escort = 4 + wave;
      for (let index = 0; index < escort; index += 1) this.queue.push(index % 3 === 0 ? 'dasher' : 'chaser');
      return;
    }
    let budget = this.budgetFor(wave);
    const kinds = this.unlockedKinds(wave);
    while (budget > 0) {
      const affordable = kinds.filter((kind) => ENEMY_TYPES[kind].cost <= budget);
      if (affordable.length === 0) break;
      const kind = this.weightedKind(affordable, wave);
      this.queue.push(kind);
      budget -= ENEMY_TYPES[kind].cost;
    }
    this.shuffle(this.queue);
  }

  weightedKind(kinds, wave) {
    const weights = { chaser: 10, dasher: 4 + wave * 0.4, splitter: 3 + wave * 0.3, tank: 1.6 + wave * 0.25 };
    let total = 0;
    for (const kind of kinds) total += weights[kind] || 1;
    let roll = this.random.next() * total;
    for (const kind of kinds) {
      roll -= weights[kind] || 1;
      if (roll <= 0) return kind;
    }
    return kinds[0];
  }

  shuffle(items) {
    for (let index = items.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(this.random.next() * (index + 1));
      const held = items[index];
      items[index] = items[swap];
      items[swap] = held;
    }
  }

  spawnInterval(wave) {
    return Math.max(0.32, 1.05 - wave * 0.07);
  }

  update(world, dt) {
    if (!this.active || this.queue.length === 0) return;
    if (world.enemies.length >= SPAWN_TUNING.maxAlive) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    this.spawnTimer = this.spawnInterval(world.wave) * this.random.range(0.7, 1.3);
    const kind = this.queue.shift();
    if (kind === 'boss') {
      world.spawnBoss();
      return;
    }
    const spot = this.edgeSpot();
    world.spawnEnemyAt(kind, spot.x, spot.y);
  }

  edgeSpot() {
    const side = this.random.int(0, 3);
    const pad = SPAWN_TUNING.edgePadding;
    if (side === 0) return { x: this.random.range(pad, 1280 - pad), y: pad };
    if (side === 1) return { x: this.random.range(pad, 1280 - pad), y: 720 - pad };
    if (side === 2) return { x: pad, y: this.random.range(pad, 720 - pad) };
    return { x: 1280 - pad, y: this.random.range(pad, 720 - pad) };
  }

  get exhausted() {
    return this.active && this.queue.length === 0;
  }
}
