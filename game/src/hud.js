// The heads-up display, laid out to the arcade spec: the SCORE sits large at
// the top centre, lives are counted as hearts in the top-left corner, the
// WAVE number holds the top-right corner, and the combo meter burns under the
// score. The boss health bar and wave banners live here too.

import { PALETTE } from './config.js';

const FONT = '"Segoe UI", Arial, sans-serif';

export function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-11, -4, -6, -13, 0, -6);
  ctx.bezierCurveTo(6, -13, 11, -4, 0, 6);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = PALETTE.heart;
    ctx.shadowColor = PALETTE.heart;
    ctx.shadowBlur = 10;
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255,93,143,0.4)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHud(ctx, world) {
  const player = world.player;

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('SCORE', 640, 30);
  ctx.fillStyle = PALETTE.score;
  ctx.font = `800 44px ${FONT}`;
  ctx.shadowColor = '#3ff2ff';
  ctx.shadowBlur = 14;
  ctx.fillText(String(world.score).padStart(6, '0'), 640, 72);
  ctx.shadowBlur = 0;

  if (world.multiplier > 1) {
    const mult = world.multiplier;
    ctx.fillStyle = PALETTE.combo;
    ctx.font = `800 ${mult >= 4 ? 30 : 24}px ${FONT}`;
    ctx.shadowColor = PALETTE.combo;
    ctx.shadowBlur = 12;
    ctx.fillText(`COMBO ×${mult}`, 640, 106);
    ctx.shadowBlur = 0;
    const barWidth = 170;
    ctx.fillStyle = 'rgba(255,228,94,0.22)';
    ctx.fillRect(640 - barWidth / 2, 114, barWidth, 5);
    ctx.fillStyle = PALETTE.combo;
    ctx.fillRect(640 - barWidth / 2, 114, barWidth * world.comboFraction, 5);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `700 14px ${FONT}`;
  ctx.fillText('LIVES', 34, 32);
  for (let index = 0; index < player.maxLives; index += 1) {
    drawHeart(ctx, 48 + index * 34, 58, 26, index < player.lives);
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 17px ${FONT}`;
  ctx.fillText(`× ${player.lives}`, 48 + player.maxLives * 34 + 2, 66);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `700 14px ${FONT}`;
  ctx.fillText('WAVE', 1246, 32);
  ctx.fillStyle = PALETTE.score;
  ctx.font = `800 40px ${FONT}`;
  ctx.shadowColor = '#ff3d7e';
  ctx.shadowBlur = 12;
  ctx.fillText(String(Math.max(1, world.wave)), 1246, 72);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `600 14px ${FONT}`;
  const remaining = world.enemies.length + (world.director ? world.director.queue.length : 0) + (world.boss ? 1 : 0);
  ctx.fillText(`SWARM ${remaining}`, 1246, 96);

  const dashX = 34;
  const dashY = 688;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText('DASH', dashX, dashY - 8);
  ctx.fillStyle = 'rgba(63,242,255,0.18)';
  ctx.fillRect(dashX, dashY, 130, 8);
  ctx.fillStyle = player.dashReady ? PALETTE.player : '#2a7f99';
  ctx.fillRect(dashX, dashY, 130 * player.dashFraction, 8);
  if (player.dashReady) {
    ctx.fillStyle = PALETTE.player;
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText('READY', dashX + 138, dashY + 8);
  }

  let weaponY = 688;
  ctx.textAlign = 'right';
  if (player.rapidTime > 0) {
    ctx.fillStyle = PALETTE.pickupRapid;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText(`RAPID ${player.rapidTime.toFixed(0)}s`, 1246, weaponY);
    weaponY -= 20;
  }
  if (player.spreadTime > 0) {
    ctx.fillStyle = PALETTE.pickupSpread;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText(`SPREAD ${player.spreadTime.toFixed(0)}s`, 1246, weaponY);
    weaponY -= 20;
  }
  if (player.shield) {
    ctx.fillStyle = PALETTE.pickupShield;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('SHIELD UP', 1246, weaponY);
  }

  if (world.boss && world.boss.entered && !world.gameOver) drawBossBar(ctx, world.boss);
  if (world.bannerTimer > 0) drawBanner(ctx, world);
}

export function drawBossBar(ctx, boss) {
  const width = 560;
  const x = 640 - width / 2;
  const y = 132;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.boss;
  ctx.font = `800 16px ${FONT}`;
  ctx.fillText('BOSS CORE', 640, y - 8);
  ctx.fillStyle = 'rgba(255,46,99,0.2)';
  ctx.fillRect(x, y, width, 14);
  const fraction = Math.max(0, boss.hp / boss.maxHp);
  const gradient = ctx.createLinearGradient(x, y, x + width, y);
  gradient.addColorStop(0, '#ff2e63');
  gradient.addColorStop(1, '#ffd166');
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, width * fraction, 14);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, width, 14);
}

export function drawBanner(ctx, world) {
  const alpha = Math.min(1, world.bannerTimer / 0.5);
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  const isWarning = world.banner.startsWith('WARNING');
  ctx.fillStyle = isWarning ? PALETTE.boss : PALETTE.score;
  ctx.font = `800 ${isWarning ? 40 : 46}px ${FONT}`;
  ctx.shadowColor = isWarning ? PALETTE.boss : PALETTE.player;
  ctx.shadowBlur = 22;
  ctx.fillText(world.banner, 640, 300);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}
