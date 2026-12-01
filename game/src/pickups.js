// Pickups that fall out of destroyed enemies: rapid fire, triple spread, a
// one-hit shield, an extra life and a screen-clearing bomb. Each pickup is a
// glowing lettered orb that drifts toward the ship when it comes close, so
// collecting one mid-swarm is a risk the player chooses.

import { PALETTE, PICKUP_TUNING } from './config.js';

export const PICKUP_TYPES = {
  rapid: { label: 'R', name: 'RAPID FIRE', color: PALETTE.pickupRapid, weight: 3 },
  spread: { label: 'S', name: 'TRIPLE SPREAD', color: PALETTE.pickupSpread, weight: 3 },
  shield: { label: 'O', name: 'SHIELD', color: PALETTE.pickupShield, weight: 2 },
  life: { label: '+', name: 'EXTRA LIFE', color: PALETTE.pickupLife, weight: 1 },
  bomb: { label: 'B', name: 'NOVA BOMB', color: PALETTE.pickupBomb, weight: 1 },
};

export function rollPickupKind(random, player) {
  const kinds = Object.keys(PICKUP_TYPES).filter((kind) => {
    if (kind === 'life' && player.lives >= player.maxLives) return false;
    if (kind === 'shield' && player.shield) return false;
    return true;
  });
  let total = 0;
  for (const kind of kinds) total += PICKUP_TYPES[kind].weight;
  let roll = random.next() * total;
  for (const kind of kinds) {
    roll -= PICKUP_TYPES[kind].weight;
    if (roll <= 0) return kind;
  }
  return 'rapid';
}

export function spawnPickup(kind, x, y, random) {
  return {
    kind,
    x,
    y,
    vx: random.range(-30, 30),
    vy: random.range(-30, 30),
    radius: 13,
    age: 0,
    lifetime: PICKUP_TUNING.lifetime,
    pulse: random.range(0, Math.PI * 2),
  };
}

export function updatePickup(pickup, player, dt) {
  pickup.age += dt;
  pickup.pulse += dt * 6;
  const dx = player.x - pickup.x;
  const dy = player.y - pickup.y;
  const distance = Math.hypot(dx, dy) || 1;
  if (distance < PICKUP_TUNING.magnetRadius) {
    pickup.vx += (dx / distance) * 900 * dt;
    pickup.vy += (dy / distance) * 900 * dt;
  }
  pickup.vx *= 1 - 2.4 * dt;
  pickup.vy *= 1 - 2.4 * dt;
  pickup.x += pickup.vx * dt;
  pickup.y += pickup.vy * dt;
  return distance < PICKUP_TUNING.collectRadius + player.radius;
}

export function applyPickup(world, pickup) {
  const player = world.player;
  const info = PICKUP_TYPES[pickup.kind];
  if (pickup.kind === 'rapid') player.rapidTime = PICKUP_TUNING.rapidSeconds;
  else if (pickup.kind === 'spread') player.spreadTime = PICKUP_TUNING.spreadSeconds;
  else if (pickup.kind === 'shield') player.shield = true;
  else if (pickup.kind === 'life') player.lives = Math.min(player.maxLives, player.lives + 1);
  else if (pickup.kind === 'bomb') world.detonateBomb(pickup.x, pickup.y);
  world.particles.ring(pickup.x, pickup.y, info.color, 70);
  world.particles.floatingText(pickup.x, pickup.y - 22, info.name, info.color, 19);
  world.sound.pickup();
}
