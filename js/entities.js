/* =========================================================================
   entities.js — game objects + physics. AABB platformer collision.
   Coordinates: world-space. y grows downward. An entity's (x,y) is its
   top-left; (w,h) its size. Sprites draw from feet/base, so we offset.
   ========================================================================= */
'use strict';

const GRAVITY = 2000;

// ---- physics helper: move a box through solids, resolving per-axis -----
function moveAndCollide(e, solids, dt) {
  e.onGround = false;

  // X
  e.x += e.vx * dt;
  for (const s of solids) {
    if (!Util.aabb(e, s)) continue;
    if (e.vx > 0) e.x = s.x - e.w;
    else if (e.vx < 0) e.x = s.x + s.w;
    e.vx = 0;
  }

  // Y
  e.vy += GRAVITY * dt;
  e.y += e.vy * dt;
  for (const s of solids) {
    if (!Util.aabb(e, s)) continue;
    if (e.vy > 0) { e.y = s.y - e.h; e.onGround = true; }
    else if (e.vy < 0) { e.y = s.y + s.h; }
    e.vy = 0;
  }
}

// =======================================================================
class Lou {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.w = 22; this.h = 56;
    this.vx = 0; this.vy = 0;
    this.dir = 1;
    this.onGround = false;
    this.t = 0;            // anim clock
    this.coyote = 0;       // coyote time
    this.jumpBuffer = 0;
    this.state = 'idle';

    // power / status
    this.invTimer = 0;     // chicken invincibility/boost
    this.singeTimer = 0;   // transformed into monkey
    this.hitFlash = 0;
    this.knockback = 0;

    this.baseSpeed = 230;
    this.boostSpeed = 380;
  }

  get invincible() { return this.invTimer > 0; }
  get isSinge() { return this.singeTimer > 0; }
  get cx() { return this.x + this.w / 2; }

  giveChicken() {
    this.invTimer = 6.5;
    this.singeTimer = 0; // chicken snaps you out of singe
  }

  becomeSinge() {
    if (this.invincible) return false;
    this.singeTimer = 1.8;
    this.knockback = this.dir * 130;   // panicked forward scramble, away from Elias
    this.vy = -300;                    // little hop
    return true;
  }

  hurtByEmoji() {
    if (this.invincible || this.isSinge) return false;
    this.hitFlash = 0.4;
    this.knockback = -this.dir * 220;
    this.vy = -260;
    return true;
  }

  update(dt, solids, controllable) {
    this.t += dt;
    if (this.invTimer > 0) this.invTimer -= dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.singeTimer > 0) this.singeTimer -= dt;

    const speed = this.invincible ? this.boostSpeed : this.baseSpeed;
    const singe = this.isSinge;

    // horizontal intent
    let move = 0;
    if (controllable) {
      if (Input.held('left')) move -= 1;
      if (Input.held('right')) move += 1;
    }
    // singe = partial loss of control: she keeps scrambling forward but
    // flails and only partly obeys input (cartoon monkey panic)
    if (singe) {
      move = this.dir * 0.7 + move * 0.3 + Math.sin(this.t * 12) * 0.25;
    }

    const accel = this.onGround ? 16 : 9;
    const targetVx = move * speed + (this.knockback || 0);
    this.vx = Util.approach(this.vx, targetVx, Math.min(1, accel * dt));
    if (this.knockback) this.knockback = Util.approach(this.knockback, 0, 8 * dt);

    if (Math.abs(move) > 0.05) this.dir = move > 0 ? 1 : -1;

    // jump with coyote + buffer
    this.coyote = this.onGround ? 0.1 : Math.max(0, this.coyote - dt);
    if (controllable && Input.consume('jump')) this.jumpBuffer = 0.12;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    const canJump = (this.coyote > 0) && !singe;
    if (this.jumpBuffer > 0 && canJump) {
      this.vy = -640;
      this.coyote = 0; this.jumpBuffer = 0;
      Audio2.sfx('jump');
      if (window.GAME) window.GAME.fx.dust(this.cx, this.y + this.h, 6);
    }
    // variable jump height
    if (controllable && !Input.held('jump') && this.vy < -250) this.vy = -250;

    const wasAir = !this.onGround;
    moveAndCollide(this, solids, dt);
    if (wasAir && this.onGround && this.vy === 0) Audio2.sfx('land');

    // state for animation
    if (singe) this.state = 'singe';
    else if (!this.onGround) this.state = 'jump';
    else if (Math.abs(this.vx) > 30) this.state = 'run';
    else this.state = 'idle';
  }

  render(ctx, cam) {
    const feetX = this.x + this.w / 2 - cam.x;
    const feetY = this.y + this.h - cam.y;
    if (this.hitFlash > 0 && Math.floor(this.hitFlash * 20) % 2 === 0) return; // blink
    Sprites.lou(ctx, feetX, feetY, this.dir, this.state, this.t, {
      invincible: this.invincible,
    });
  }
}

// =======================================================================
class Elias {
  constructor(x, y, opts = {}) {
    this.x = x; this.y = y;
    this.w = 26; this.h = 78;
    this.vx = 0; this.vy = 0;
    this.dir = 1;
    this.onGround = false;
    this.t = 0;
    this.speed = opts.speed || 200;     // chase speed (slower than Lou's boost)
    this.active = opts.active !== false;
    this.emojiTimer = Util.rand(1.2, 2.4);
    this.state = 'idle';
    this.catchCooldown = 0;
  }

  get cx() { return this.x + this.w / 2; }

  update(dt, solids, lou, emitEmoji) {
    this.t += dt;
    if (this.catchCooldown > 0) this.catchCooldown -= dt;
    if (!this.active) { this.state = 'idle'; return; }

    // chase: home toward Lou horizontally
    const dx = lou.cx - this.cx;
    this.dir = dx >= 0 ? 1 : -1;
    const want = Util.clamp(dx / 40, -1, 1) * this.speed;
    this.vx = Util.approach(this.vx, want, 6 * dt);

    // hop over obstacles if blocked & grounded
    if (this.onGround && Math.abs(this.vx) < 30 && Math.abs(dx) > 30) {
      this.vy = -560;
    }
    // dramatic little hops while running
    if (this.onGround && Math.random() < 0.01) this.vy = -300;

    moveAndCollide(this, solids, dt);

    this.state = Math.abs(this.vx) > 30 ? 'run' : 'dramatic';

    // throw cringe emoji projectiles toward Lou
    this.emojiTimer -= dt;
    if (this.emojiTimer <= 0 && Math.abs(dx) < 520) {
      this.emojiTimer = Util.rand(1.6, 2.8);
      emitEmoji && emitEmoji(this);
    }
  }

  render(ctx, cam) {
    const feetX = this.x + this.w / 2 - cam.x;
    const feetY = this.y + this.h - cam.y;
    Sprites.elias(ctx, feetX, feetY, this.dir, this.state, this.t);
  }
}

// =======================================================================
class Chicken {
  constructor(x, y) { this.x = x; this.y = y; this.w = 28; this.h = 28; this.t = 0; this.taken = false; }
  update(dt) { this.t += dt; }
  render(ctx, cam) {
    if (this.taken) return;
    Sprites.chicken(ctx, this.x + this.w / 2 - cam.x, this.y + this.h / 2 - cam.y, 30, this.t);
  }
}

// =======================================================================
// Emoji obstacle: either a static floating "wall of cringe" (big text) or
// a flying projectile thrown by Elias.
class EmojiHazard {
  constructor(x, y, opts = {}) {
    this.x = x; this.y = y;
    this.kind = opts.kind || '❤️';
    this.text = opts.text || null;       // big floating message
    this.w = opts.w || (this.text ? 8 + this.text.length * 11 : 40);
    this.h = opts.h || (this.text ? 44 : 40);
    this.vx = opts.vx || 0;
    this.vy = opts.vy || 0;
    this.g = opts.g || 0;
    this.t = 0;
    this.dead = false;
    this.projectile = !!opts.projectile;
    this.life = opts.life || (this.projectile ? 4 : Infinity);
  }

  update(dt) {
    this.t += dt;
    this.vy += this.g * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
  }

  render(ctx, cam) {
    if (this.dead) return;
    const sx = this.x - cam.x, sy = this.y - cam.y;
    if (this.text) {
      // big floating cringe message panel
      ctx.save();
      const yo = Math.sin(this.t * 2 + this.x) * 4;
      Util.roundRect(ctx, sx, sy + yo, this.w, this.h, 14);
      ctx.fillStyle = 'rgba(74,163,255,0.92)';
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '800 22px Nunito, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(this.text, sx + this.w / 2, sy + this.h / 2 + yo);
      ctx.restore();
    } else {
      Sprites.emoji(ctx, sx + this.w / 2, sy + this.h / 2, this.w, this.kind, this.t);
    }
  }
}
