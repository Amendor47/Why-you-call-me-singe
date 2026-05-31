/* =========================================================================
   util.js — tiny helpers shared across the game (no dependencies)
   ========================================================================= */
'use strict';

const Util = {
  clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; },

  lerp(a, b, t) { return a + (b - a) * t; },

  // smooth approach toward target with damping factor k (0..1 per frame)
  approach(cur, target, k) { return cur + (target - cur) * k; },

  rand(min, max) { return min + Math.random() * (max - min); },
  randInt(min, max) { return Math.floor(min + Math.random() * (max - min + 1)); },
  pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },

  // axis-aligned bounding box overlap
  aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x &&
           a.y < b.y + b.h && a.y + a.h > b.y;
  },

  // distance between centers of two box-like things
  dist(a, b) {
    const dx = (a.x + a.w / 2) - (b.x + b.w / 2);
    const dy = (a.y + a.h / 2) - (b.y + b.h / 2);
    return Math.hypot(dx, dy);
  },

  // ease in-out cubic
  easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },

  // vertical gradient fill
  vGradient(ctx, x, y, w, h, stops) {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    for (const [pos, color] of stops) g.addColorStop(pos, color);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  },

  roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  },
};
