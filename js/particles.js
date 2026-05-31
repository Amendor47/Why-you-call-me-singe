/* =========================================================================
   particles.js — soft, stylized FX: hearts, golden dust, notifications
   dissolving, sparkles. Kept lightweight; pooled-ish via simple array.
   ========================================================================= */
'use strict';

class Particles {
  constructor() { this.list = []; }

  spawn(opts) {
    this.list.push(Object.assign({
      x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, maxLife: 1,
      size: 4, color: '#fff', kind: 'dot', spin: 0, rot: 0, text: '',
    }, opts));
  }

  // bursts -------------------------------------------------------------
  hearts(x, y, n = 8) {
    for (let i = 0; i < n; i++) this.spawn({
      x, y, vx: Util.rand(-40, 40), vy: Util.rand(-90, -30), g: 30,
      life: Util.rand(0.8, 1.4), maxLife: 1.4, size: Util.rand(8, 16),
      color: Util.pick(['#ff5d8f', '#ff8fb1', '#ffd1dc']), kind: 'heart',
    });
  }

  dust(x, y, n = 10, color = '#ffe6a7') {
    for (let i = 0; i < n; i++) this.spawn({
      x, y, vx: Util.rand(-60, 60), vy: Util.rand(-80, -10), g: 120,
      life: Util.rand(0.4, 0.9), maxLife: 0.9, size: Util.rand(2, 5), color, kind: 'dot',
    });
  }

  sparkle(x, y, n = 6, color = '#fff7cf') {
    for (let i = 0; i < n; i++) this.spawn({
      x, y, vx: Util.rand(-30, 30), vy: Util.rand(-30, 30), g: 0,
      life: Util.rand(0.3, 0.7), maxLife: 0.7, size: Util.rand(2, 6), color, kind: 'star',
      spin: Util.rand(-6, 6),
    });
  }

  dissolve(x, y, text) {
    this.spawn({
      x, y, vx: Util.rand(-10, 10), vy: -30, g: -10, life: 1.0, maxLife: 1.0,
      size: 18, color: 'rgba(255,255,255,0.9)', kind: 'note', text,
    });
  }

  poof(x, y, color = '#caa6ff') {
    for (let i = 0; i < 14; i++) this.spawn({
      x, y, vx: Util.rand(-120, 120), vy: Util.rand(-120, 60), g: 200,
      life: Util.rand(0.3, 0.6), maxLife: 0.6, size: Util.rand(3, 7), color, kind: 'dot',
    });
  }

  // dash afterimage streak
  trail(x, y, dir, color = 'rgba(205,232,255,0.8)') {
    this.spawn({ x, y, vx: -dir * 40, vy: 0, g: 0, life: 0.28, maxLife: 0.28, size: 16, color, kind: 'streak' });
  }

  // expanding ring for double jump
  ring(x, y, color = 'rgba(205,232,255,0.9)') {
    this.spawn({ x, y, vx: 0, vy: 0, g: 0, life: 0.4, maxLife: 0.4, size: 8, color, kind: 'ring' });
  }

  // floating "?" for confused Elias
  question(x, y) {
    this.spawn({ x: x + Util.rand(-14, 14), y, vx: Util.rand(-12, 12), vy: -28, g: -6,
      life: Util.rand(0.9, 1.4), maxLife: 1.4, size: 22, color: '#ffd166', kind: 'note', text: '?' });
  }

  // sweat bead for panic
  sweat(x, y) {
    this.spawn({ x, y, vx: Util.rand(-20, 20), vy: 40, g: 200, life: 0.5, maxLife: 0.5, size: 3, color: '#bfe3ff', kind: 'dot' });
  }

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life -= dt;
      if (p.life <= 0) { this.list.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
    }
  }

  render(ctx, cam) {
    for (const p of this.list) {
      const a = Util.clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x - cam.x, p.y - cam.y);
      ctx.rotate(p.rot);
      if (p.kind === 'heart') {
        Sprites.heart(ctx, 0, 0, p.size, p.color);
      } else if (p.kind === 'star') {
        Sprites.star(ctx, 0, 0, p.size, p.color);
      } else if (p.kind === 'note') {
        ctx.globalAlpha = a * 0.85;
        ctx.fillStyle = p.color;
        ctx.font = `800 ${p.size || 16}px Nunito, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(p.text, 0, 0);
      } else if (p.kind === 'streak') {
        ctx.globalAlpha = a * 0.6;
        ctx.fillStyle = p.color;
        Util.roundRect(ctx, -p.size, -p.size * 0.7, p.size * 2, p.size * 1.4, p.size * 0.6);
        ctx.fill();
      } else if (p.kind === 'ring') {
        const prog = 1 - a;
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3 * a;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size + prog * 40, (p.size + prog * 40) * 0.4, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
