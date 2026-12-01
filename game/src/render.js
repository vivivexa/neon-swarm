// Rendering: the pulsing neon arena, every entity's silhouette, and the three
// screens (title, play, game over). Shapes are drawn with canvas paths and
// glow shadows so each enemy kind reads at a glance even in a thumbnail.

import { ARENA, PALETTE } from './config.js';
import { PICKUP_TYPES } from './pickups.js';
import { drawHud } from './hud.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSE = 'pause';

const FONT = '"Segoe UI", Arial, sans-serif';

export function drawArena(ctx, world) {
  const gradient = ctx.createRadialGradient(640, 360, 120, 640, 360, 780);
  gradient.addColorStop(0, PALETTE.deep);
  gradient.addColorStop(1, PALETTE.void);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  const pulse = 0.5 + 0.5 * Math.sin(world.time * 1.6);
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  const cell = 64;
  ctx.beginPath();
  for (let x = cell; x < ARENA.width; x += cell) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ARENA.height);
  }
  for (let y = cell; y < ARENA.height; y += cell) {
    ctx.moveTo(0, y);
    ctx.lineTo(ARENA.width, y);
  }
  ctx.stroke();

  ctx.strokeStyle = `rgba(63,242,255,${0.1 + pulse * 0.12})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(640, 360, 210 + pulse * 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(640, 360, 330 - pulse * 10, 0, Math.PI * 2);
  ctx.stroke();

  world.particles.drawStars(ctx, world.time);

  ctx.strokeStyle = PALETTE.gridHot;
  ctx.lineWidth = 3;
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 12;
  ctx.strokeRect(ARENA.margin, ARENA.margin, ARENA.width - ARENA.margin * 2, ARENA.height - ARENA.margin * 2);
  ctx.shadowBlur = 0;
}

export function drawTelegraph(ctx, enemy, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 18);
  ctx.strokeStyle = enemy.color;
  ctx.globalAlpha = 0.45 + pulse * 0.4;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(enemy.x, enemy.y, enemy.radius + 8 + pulse * 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(enemy.x - 10, enemy.y);
  ctx.lineTo(enemy.x + 10, enemy.y);
  ctx.moveTo(enemy.x, enemy.y - 10);
  ctx.lineTo(enemy.x, enemy.y + 10);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export function drawEnemy(ctx, enemy, time) {
  if (enemy.telegraph > 0) {
    drawTelegraph(ctx, enemy, time);
    return;
  }
  const flash = enemy.flash > 0.4;
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.shadowColor = enemy.color;
  ctx.shadowBlur = 16;
  ctx.fillStyle = flash ? '#ffffff' : enemy.color;
  ctx.strokeStyle = flash ? '#ffffff' : enemy.color;
  const r = enemy.radius;

  if (enemy.kind === 'chaser') {
    const angle = Math.atan2(enemy.vy, enemy.vx);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(r + 4, 0);
    ctx.lineTo(-r, -r * 0.8);
    ctx.lineTo(-r * 0.4, 0);
    ctx.lineTo(-r, r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a0510';
    ctx.beginPath();
    ctx.arc(r * 0.25, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'mini') {
    const angle = Math.atan2(enemy.vy, enemy.vx);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(r + 3, 0);
    ctx.lineTo(-r, -r * 0.7);
    ctx.lineTo(-r, r * 0.7);
    ctx.closePath();
    ctx.fill();
  } else if (enemy.kind === 'dasher') {
    const angle = enemy.state === 'aim' ? Math.atan2(enemy.dashVy, enemy.dashVx) : Math.atan2(enemy.vy, enemy.vx);
    ctx.rotate(angle);
    if (enemy.state === 'aim') {
      ctx.shadowBlur = 26;
      const shake = Math.sin(time * 60) * 1.6;
      ctx.translate(shake, 0);
      ctx.strokeStyle = 'rgba(255,176,46,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r + 6, 0);
      ctx.lineTo(r + 120, 0);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(r + 6, 0);
    ctx.lineTo(-r * 0.6, -r);
    ctx.lineTo(-r * 1.2, 0);
    ctx.lineTo(-r * 0.6, r);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1c1002';
    ctx.fillRect(-3, -3, 6, 6);
  } else if (enemy.kind === 'splitter') {
    const squash = 1 + Math.sin(time * 6 + enemy.wobble) * 0.1;
    ctx.scale(squash, 2 - squash);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(10,40,16,0.85)';
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.2, r * 0.22, 0, Math.PI * 2);
    ctx.arc(r * 0.35, r * 0.25, r * 0.18, 0, Math.PI * 2);
    ctx.arc(r * 0.1, -r * 0.45, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
  } else if (enemy.kind === 'tank') {
    ctx.rotate(time * 0.5 + enemy.wobble);
    ctx.beginPath();
    for (let side = 0; side < 6; side += 1) {
      const angle = (side / 6) * Math.PI * 2;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (side === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.rotate(-(time * 0.5 + enemy.wobble));
    ctx.fillStyle = '#200604';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : '#ffd166';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (enemy.maxHp > 2 && enemy.hp < enemy.maxHp) {
    const width = enemy.radius * 2;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(enemy.x - width / 2, enemy.y - enemy.radius - 12, width, 4);
    ctx.fillStyle = enemy.color;
    ctx.fillRect(enemy.x - width / 2, enemy.y - enemy.radius - 12, width * (enemy.hp / enemy.maxHp), 4);
  }
}

export function drawBoss(ctx, boss, time) {
  if (boss.telegraph > 0) {
    drawTelegraph(ctx, boss, time);
    return;
  }
  const flash = boss.flash > 0.4;
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.shadowColor = PALETTE.boss;
  ctx.shadowBlur = 30;
  ctx.rotate(boss.rotation);
  ctx.fillStyle = flash ? '#ffffff' : PALETTE.boss;
  for (let spike = 0; spike < 8; spike += 1) {
    ctx.save();
    ctx.rotate((spike / 8) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(boss.radius + 26, 0);
    ctx.lineTo(boss.radius - 6, -13);
    ctx.lineTo(boss.radius - 6, 13);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, boss.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(-boss.rotation * 1.7);
  ctx.strokeStyle = flash ? '#ffffff' : PALETTE.bossCore;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, boss.radius * 0.66, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(boss.rotation * 1.7);
  const corePulse = 1 + Math.sin(time * 5) * 0.14;
  ctx.fillStyle = flash ? '#ffffff' : PALETTE.bossCore;
  ctx.shadowColor = PALETTE.bossCore;
  ctx.beginPath();
  ctx.arc(0, 0, boss.radius * 0.3 * corePulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b0212';
  ctx.beginPath();
  ctx.arc(0, 0, boss.radius * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPlayer(ctx, player, time) {
  if (!player.alive) return;
  const blinking = player.invulnerable > 0 && player.dashTime <= 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.shield) {
    ctx.strokeStyle = 'rgba(79,195,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = PALETTE.pickupShield;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 10 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.rotate(player.aimAngle);
  ctx.globalAlpha = blinking ? 0.35 : 1;
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 20;
  const flame = 8 + Math.sin(time * 30) * 3 + Math.hypot(player.vx, player.vy) * 0.02;
  ctx.fillStyle = '#ff9f43';
  ctx.beginPath();
  ctx.moveTo(-player.radius - 2, -5);
  ctx.lineTo(-player.radius - flame, 0);
  ctx.lineTo(-player.radius - 2, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.moveTo(player.radius + 9, 0);
  ctx.lineTo(-player.radius, -player.radius * 0.85);
  ctx.lineTo(-player.radius * 0.45, 0);
  ctx.lineTo(-player.radius, player.radius * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(2, 0, 4.6, 0, Math.PI * 2);
  ctx.fill();
  if (player.muzzleFlash > 0) {
    ctx.fillStyle = '#fff6b0';
    ctx.shadowColor = '#ffe45e';
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.arc(player.radius + 14, 0, 6 * player.muzzleFlash + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawBullets(ctx, world) {
  ctx.shadowColor = PALETTE.bullet;
  ctx.shadowBlur = 10;
  ctx.fillStyle = PALETTE.bullet;
  for (const bullet of world.playerBullets) {
    ctx.save();
    ctx.translate(bullet.x, bullet.y);
    ctx.rotate(Math.atan2(bullet.vy, bullet.vx));
    ctx.fillRect(-8, -2.2, 16, 4.4);
    ctx.restore();
  }
  ctx.shadowColor = PALETTE.enemyBullet;
  ctx.fillStyle = PALETTE.enemyBullet;
  for (const bullet of world.enemyBullets) {
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd7f4';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.enemyBullet;
  }
  ctx.shadowBlur = 0;
}

export function drawPickups(ctx, world) {
  for (const pickup of world.pickups) {
    const info = PICKUP_TYPES[pickup.kind];
    const blinking = pickup.age > pickup.lifetime - 2 && Math.floor(world.time * 8) % 2 === 0;
    if (blinking) continue;
    const bob = Math.sin(pickup.pulse) * 3;
    ctx.save();
    ctx.translate(pickup.x, pickup.y + bob);
    ctx.shadowColor = info.color;
    ctx.shadowBlur = 18;
    ctx.strokeStyle = info.color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, pickup.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(5,7,15,0.82)';
    ctx.fill();
    ctx.fillStyle = info.color;
    ctx.font = `800 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(info.label, 0, 6);
    ctx.restore();
  }
}

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const dx = (world.random.next() - 0.5) * world.shake;
    const dy = (world.random.next() - 0.5) * world.shake;
    ctx.translate(dx, dy);
  }
  drawArena(ctx, world);
  drawPickups(ctx, world);
  for (const enemy of world.enemies) drawEnemy(ctx, enemy, world.time);
  if (world.boss) drawBoss(ctx, world.boss, world.time);
  drawBullets(ctx, world);
  drawPlayer(ctx, world.player, world.time);
  world.particles.draw(ctx);
  ctx.restore();

  if (world.flashRed > 0) {
    ctx.fillStyle = `rgba(255,40,70,${world.flashRed * 0.22})`;
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  }
  if (world.flashWhite > 0) {
    ctx.fillStyle = `rgba(255,255,255,${world.flashWhite * 0.5})`;
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  }
  drawHud(ctx, world);
}

export function drawTitleScreen(ctx, world, bestScore) {
  drawWorld(ctx, world);
  ctx.fillStyle = 'rgba(3,5,12,0.45)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.player;
  ctx.font = `800 92px ${FONT}`;
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 30;
  ctx.fillText('NEON SWARM', 640, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.combo;
  ctx.font = `700 21px ${FONT}`;
  ctx.fillText('SURVIVE THE WAVES · CHAIN THE COMBO · BREAK THE CORE', 640, 252);

  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = PALETTE.score;
    ctx.font = `800 30px ${FONT}`;
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 14;
    ctx.fillText('CLICK OR PRESS ENTER TO START', 640, 360);
    ctx.shadowBlur = 0;
  }

  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 19px ${FONT}`;
  ctx.fillText('WASD / ARROWS — MOVE      MOUSE — AIM & FIRE      SHIFT / RIGHT-CLICK — DASH', 640, 440);
  ctx.fillText('P — PAUSE      M — MUTE      GRAB PICKUPS: RAPID · SPREAD · SHIELD · LIFE · BOMB', 640, 472);

  ctx.font = `600 17px ${FONT}`;
  ctx.fillStyle = PALETTE.chaser;
  ctx.fillText('CHASER', 430, 540);
  ctx.fillStyle = PALETTE.dasher;
  ctx.fillText('DASHER', 540, 540);
  ctx.fillStyle = PALETTE.splitter;
  ctx.fillText('SPLITTER', 660, 540);
  ctx.fillStyle = PALETTE.tank;
  ctx.fillText('TANK', 770, 540);
  ctx.fillStyle = PALETTE.boss;
  ctx.fillText('BOSS CORE — EVERY 5TH WAVE', 640, 572);

  if (bestScore > 0) {
    ctx.fillStyle = PALETTE.combo;
    ctx.font = `700 19px ${FONT}`;
    ctx.fillText(`BEST SCORE ${String(bestScore).padStart(6, '0')}`, 640, 630);
  }
}

export function drawGameOverScreen(ctx, world, bestScore, isNewBest) {
  drawWorld(ctx, world);
  ctx.fillStyle = 'rgba(3,5,12,0.62)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.boss;
  ctx.font = `800 84px ${FONT}`;
  ctx.shadowColor = PALETTE.boss;
  ctx.shadowBlur = 28;
  ctx.fillText('GAME OVER', 640, 200);
  ctx.shadowBlur = 0;

  ctx.fillStyle = PALETTE.dim;
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText('FINAL SCORE', 640, 262);
  ctx.fillStyle = PALETTE.score;
  ctx.font = `800 76px ${FONT}`;
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 20;
  ctx.fillText(String(world.score).padStart(6, '0'), 640, 340);
  ctx.shadowBlur = 0;

  if (isNewBest) {
    ctx.fillStyle = PALETTE.combo;
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText('★ NEW BEST SCORE ★', 640, 382);
  }

  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 21px ${FONT}`;
  ctx.fillText(`WAVE REACHED ${world.wave}      SWARM DESTROYED ${world.kills}`, 640, 440);
  ctx.fillText(`BEST COMBO ×${Math.max(1, world.bestCombo)}      ACCURACY ${world.accuracy}%      SURVIVED ${world.survivedSeconds.toFixed(0)}s`, 640, 474);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `600 17px ${FONT}`;
  ctx.fillText(`BEST ${String(bestScore).padStart(6, '0')}`, 640, 514);

  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = PALETTE.score;
    ctx.font = `800 27px ${FONT}`;
    ctx.fillText('PRESS ENTER OR CLICK TO PLAY AGAIN', 640, 600);
  }
}

export function drawPauseScreen(ctx, world) {
  drawWorld(ctx, world);
  ctx.fillStyle = 'rgba(3,5,12,0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.score;
  ctx.font = `800 56px ${FONT}`;
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 18;
  ctx.fillText('PAUSED', 640, 350);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText('PRESS P OR ESC TO RESUME', 640, 400);
}
