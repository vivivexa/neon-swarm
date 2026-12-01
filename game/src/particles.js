// Visual feedback that never touches gameplay: explosion sparks and shards,
// expanding shockwave rings, drifting starfield dust, dash trails and the
// floating score text that pops where an enemy died. All of it is pooled in
// plain arrays and stepped with the simulation clock.

export class ParticleSystem {
  constructor(random) {
    this.random = random;
    this.sparks = [];
    this.rings = [];
    this.texts = [];
    this.stars = [];
    for (let index = 0; index < 110; index += 1) {
      this.stars.push({
        x: random.range(0, 1280),
        y: random.range(0, 720),
        size: random.range(0.6, 2.2),
        twinkle: random.range(0, Math.PI * 2),
      });
    }
  }

  burst(x, y, color, count, speed) {
    for (let index = 0; index < count; index += 1) {
      const angle = this.random.angle();
      const velocity = this.random.range(speed * 0.25, speed);
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: this.random.range(0.25, 0.7),
        age: 0,
        size: this.random.range(1.5, 3.6),
        color,
        shard: this.random.chance(0.35),
        spin: this.random.range(-9, 9),
        rotation: this.random.angle(),
      });
    }
  }

  trail(x, y, color) {
    this.sparks.push({
      x: x + this.random.range(-3, 3),
      y: y + this.random.range(-3, 3),
      vx: this.random.range(-16, 16),
      vy: this.random.range(-16, 16),
      life: 0.3,
      age: 0,
      size: this.random.range(2, 4),
      color,
      shard: false,
      spin: 0,
      rotation: 0,
    });
  }

  ring(x, y, color, maxRadius) {
    this.rings.push({ x, y, color, radius: 6, maxRadius, age: 0, life: 0.45 });
  }

  floatingText(x, y, text, color, size) {
    this.texts.push({ x, y, text, color, size: size || 17, age: 0, life: 0.95 });
  }

  step(dt) {
    for (let index = this.sparks.length - 1; index >= 0; index -= 1) {
      const spark = this.sparks[index];
      spark.age += dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vx *= 1 - 3.2 * dt;
      spark.vy *= 1 - 3.2 * dt;
      spark.rotation += spark.spin * dt;
      if (spark.age >= spark.life) this.sparks.splice(index, 1);
    }
    for (let index = this.rings.length - 1; index >= 0; index -= 1) {
      const ring = this.rings[index];
      ring.age += dt;
      ring.radius = 6 + (ring.maxRadius - 6) * (ring.age / ring.life);
      if (ring.age >= ring.life) this.rings.splice(index, 1);
    }
    for (let index = this.texts.length - 1; index >= 0; index -= 1) {
      const text = this.texts[index];
      text.age += dt;
      text.y -= 44 * dt;
      if (text.age >= text.life) this.texts.splice(index, 1);
    }
  }

  drawStars(ctx, time) {
    for (const star of this.stars) {
      const glow = 0.35 + 0.3 * Math.sin(time * 1.7 + star.twinkle);
      ctx.globalAlpha = glow;
      ctx.fillStyle = '#9db8ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  draw(ctx) {
    for (const ring of this.rings) {
      const fade = 1 - ring.age / ring.life;
      ctx.globalAlpha = fade * 0.85;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 3 * fade + 0.6;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const spark of this.sparks) {
      const fade = 1 - spark.age / spark.life;
      ctx.globalAlpha = fade;
      ctx.fillStyle = spark.color;
      if (spark.shard) {
        ctx.save();
        ctx.translate(spark.x, spark.y);
        ctx.rotate(spark.rotation);
        ctx.fillRect(-spark.size * 1.7, -spark.size * 0.45, spark.size * 3.4, spark.size * 0.9);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, spark.size * fade + 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const text of this.texts) {
      const fade = 1 - text.age / text.life;
      ctx.globalAlpha = Math.min(1, fade * 1.6);
      ctx.font = `700 ${text.size}px "Segoe UI", Arial, sans-serif`;
      ctx.fillStyle = text.color;
      ctx.fillText(text.text, text.x, text.y);
    }
    ctx.globalAlpha = 1;
  }
}
