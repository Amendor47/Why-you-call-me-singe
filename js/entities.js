/* =========================================================================
   entities.js — game objects + physics.
   Collision: per-axis AABB with one-way platforms, minimal-penetration
   horizontal resolution (no teleport ejection), and moving-platform carry.
   Entities apply their OWN gravity, then call moveAndCollide for the sweep.
   ========================================================================= */
'use strict';

// ---- tuning ----
const PHYS = {
  RUN: 250, BOOST: 410,
  ACCEL_GROUND: 22, ACCEL_AIR: 11,
  JUMP: -560, DOUBLE: -500, WALLJUMP_X: 330, WALLJUMP_Y: -520,
  G_RISE_HOLD: 1500, G_RISE_FREE: 2700, G_FALL: 2500, G_APEX: 900,
  APEX_BAND: 130, MAX_FALL: 900, WALL_SLIDE: 130,
  DASH_SPEED: 560, DASH_TIME: 0.16, DASH_CD: 0.65,
  BANANA_CD: 2.2,
};

// gravity selector for a satisfying, floaty-but-snappy arc
function gravityFor(e, holdingJump) {
  if (e.vy < 0) {
    if (Math.abs(e.vy) < PHYS.APEX_BAND) return PHYS.G_APEX;     // hang at apex
    return holdingJump ? PHYS.G_RISE_HOLD : PHYS.G_RISE_FREE;    // short-hop if released
  }
  if (Math.abs(e.vy) < PHYS.APEX_BAND) return PHYS.G_APEX;
  return PHYS.G_FALL;
}

// move a box through solids (gravity already applied to e.vy).
// returns contact info { onGround, wall: -1|0|1, headBump }
function moveAndCollide(e, solids, dt) {
  const info = { onGround: false, wall: 0, headBump: false };
  const preBottom = e.y + e.h;

  // ---- X ----
  e.x += e.vx * dt;
  for (const s of solids) {
    if (s.oneWay) continue;                 // can't be blocked horizontally by platforms
    if (!Util.aabb(e, s)) continue;
    const penL = (e.x + e.w) - s.x;         // overlap from the left
    const penR = (s.x + s.w) - e.x;         // overlap from the right
    if (penL < penR) { e.x = s.x - e.w; info.wall = 1; }   // hit left side of s
    else { e.x = s.x + s.w; info.wall = -1; }              // hit right side of s
    if (e.vx !== 0) e.vx = 0;
  }

  // ---- Y ----
  e.y += e.vy * dt;
  for (const s of solids) {
    if (!Util.aabb(e, s)) continue;
    const landTop = () => {
      e.y = s.y - e.h;
      if (s.bounce) {                       // trampoline: launch instead of land
        e.vy = -940; info.bounced = true;
        if (window.GAME) window.GAME.onBounce(e, s);
      } else {
        e.vy = 0; info.onGround = true;
        if (s.dx) e.x += s.dx;              // ride moving platform
        if (s.dy) e.y += s.dy;
      }
    };
    if (s.oneWay) {
      if (e.vy > 0 && preBottom <= s.y + 2) landTop();
      continue;
    }
    if (e.vy > 0) landTop();
    else if (e.vy < 0) { e.y = s.y + s.h; e.vy = 0; info.headBump = true; }
  }
  e.onGround = info.onGround;
  return info;
}

// =======================================================================
class Lou {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.w = 22; this.h = 54;
    this.vx = 0; this.vy = 0;
    this.dir = 1;
    this.onGround = false;
    this.t = 0;
    this.runPhase = 0;          // decoupled stride clock (smooth run cycle)

    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumps = 0;             // jumps used since leaving ground (max 2)
    this.state = 'idle';
    this.prevState = 'idle';

    // squash & stretch (visual), eased toward 1
    this.sx = 1; this.sy = 1;
    this.spin = 0;              // double-jump flip
    this.landTimer = 0;

    // wall interaction
    this.wallDir = 0;           // -1 wall on left, 1 on right, 0 none
    this.wallSliding = false;

    // dash
    this.dashTimer = 0; this.dashCd = 0; this.dashDir = 1;

    // status
    this.invTimer = 0;
    this.singeTimer = 0;
    this.hitFlash = 0;
    this.knockback = 0;
    this.panic = 0;             // 0..1, drives panicked expression (set by game)

    // Lost State (structured capture recovery)
    this.lostState = false;
    this.recovery = 0;          // 0..1 shake-off progress
    this.lostTime = 0;
    this.recoverGrace = 0;      // brief immunity after recovering

    // banana
    this.bananaCd = 0;

    this.streamMode = true;     // streamer "LIVE" indicator on the headset

    this.baseSpeed = PHYS.RUN;
    this.boostSpeed = PHYS.BOOST;
    this.gravityScale = 1;      // dream zones lower this
  }

  get invincible() { return this.invTimer > 0; }
  get isSinge() { return this.singeTimer > 0; }
  get dashing() { return this.dashTimer > 0; }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  giveChicken() { this.invTimer = 6.5; this.singeTimer = 0; this.lostState = false; }

  // ---- Lost State: structured, non-frustrating capture consequence ----
  enterLost() {
    if (this.invincible || this.dashing || this.lostState || this.recoverGrace > 0) return false;
    this.lostState = true;
    this.recovery = 0;
    this.lostTime = 0;
    this.singeTimer = 999;       // monkey visual persists until she shakes it off
    this.knockback = this.dir * 80;
    this.vy = -260;
    this.sx = 1.3; this.sy = 0.7;
    return true;
  }
  exitLost() {
    this.lostState = false;
    this.singeTimer = 0;
    this.recovery = 0;
    this.recoverGrace = 1.4;     // can't be re-caught immediately
    this.sx = 0.8; this.sy = 1.25;
    this.vy = -260;
  }
  // legacy alias kept so older call-sites / tests still work
  becomeSinge() { return this.enterLost(); }

  hurtByEmoji() {
    if (this.invincible || this.isSinge || this.dashing) return false;
    this.hitFlash = 0.45;
    this.knockback = -this.dir * 240;
    this.vy = -260;
    return true;
  }

  tryThrowBanana() {
    if (this.bananaCd > 0 || this.isSinge) return null;
    this.bananaCd = PHYS.BANANA_CD;
    this.sx = 0.85; this.sy = 1.15;
    return new Banana(this.cx + this.dir * 14, this.cy - 6, this.dir);
  }

  tryDash() {
    if (this.dashCd > 0 || this.isSinge) return false;
    this.dashTimer = PHYS.DASH_TIME;
    this.dashCd = PHYS.DASH_CD;
    this.dashDir = this.dir;
    this.sx = 1.35; this.sy = 0.7;
    return true;
  }

  doJump(kind) {
    if (kind === 'ground') { this.vy = PHYS.JUMP; this.jumps = 1; }
    else if (kind === 'double') { this.vy = PHYS.DOUBLE; this.jumps = 2; this.spin = this.dir * Math.PI * 2; }
    else if (kind === 'wall') {
      this.vy = PHYS.WALLJUMP_Y;
      this.vx = -this.wallDir * PHYS.WALLJUMP_X;
      this.dir = -this.wallDir;
      this.jumps = 1;
    }
    this.coyote = 0; this.jumpBuffer = 0;
    this.sx = 0.78; this.sy = 1.28;       // stretch up
    Audio2.sfx(kind === 'double' ? 'djump' : 'jump');
  }

  update(dt, solids, controllable) {
    this.t += dt;
    if (this.invTimer > 0) this.invTimer -= dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.singeTimer > 0 && !this.lostState) this.singeTimer -= dt; // frozen during Lost State
    if (this.recoverGrace > 0) this.recoverGrace -= dt;
    if (this.dashCd > 0) this.dashCd -= dt;
    if (this.bananaCd > 0) this.bananaCd -= dt;
    if (this.landTimer > 0) this.landTimer -= dt;

    // ease squash/stretch + spin back toward neutral
    this.sx = Util.approach(this.sx, 1, Math.min(1, 14 * dt));
    this.sy = Util.approach(this.sy, 1, Math.min(1, 14 * dt));
    this.spin = Util.approach(this.spin, 0, Math.min(1, 10 * dt));

    const singe = this.isSinge;
    const speed = this.invincible ? this.boostSpeed : this.baseSpeed;

    // ---- horizontal intent ----
    let move = 0;
    if (controllable && !singe) {
      if (Input.held('left')) move -= 1;
      if (Input.held('right')) move += 1;
    }
    if (singe) move = this.dir * 0.7 + Math.sin(this.t * 12) * 0.25;

    if (this.dashing) {
      this.dashTimer -= dt;
      this.vx = this.dashDir * PHYS.DASH_SPEED;
      this.vy = 0;                              // float through the dash
      if (window.GAME && Math.random() < 0.9) window.GAME.fx.trail(this.cx, this.cy, this.dashDir);
    } else {
      const accel = (this.onGround ? PHYS.ACCEL_GROUND : PHYS.ACCEL_AIR);
      const target = move * speed + (this.knockback || 0);
      this.vx = Util.approach(this.vx, target, Math.min(1, accel * dt));
      if (this.knockback) this.knockback = Util.approach(this.knockback, 0, 8 * dt);
    }
    if (Math.abs(move) > 0.05 && !this.dashing) this.dir = move > 0 ? 1 : -1;

    // ---- wall detection (probe just past each side at body height) ----
    this.wallDir = 0;
    if (!this.onGround && !this.dashing) {
      const left = { x: this.x - 4, y: this.y + 8, w: 4, h: this.h - 16 };
      const right = { x: this.x + this.w, y: this.y + 8, w: 4, h: this.h - 16 };
      for (const s of solids) {
        if (s.oneWay) continue;
        if (Util.aabb(left, s)) this.wallDir = -1;
        else if (Util.aabb(right, s)) this.wallDir = 1;
      }
    }
    this.wallSliding = (this.wallDir !== 0 && this.vy > 0 && !this.onGround &&
                        ((this.wallDir === 1 && Input.held('right')) || (this.wallDir === -1 && Input.held('left'))));

    // ---- jump (coyote + buffer, double, wall) ----
    if (this.onGround) { this.coyote = 0.1; this.jumps = 0; }
    else this.coyote = Math.max(0, this.coyote - dt);
    if (controllable && Input.consume('jump')) this.jumpBuffer = 0.12;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (this.jumpBuffer > 0 && !singe) {
      if (this.coyote > 0 || this.onGround) { this.doJump('ground'); this._jumpFx(); }
      else if (this.wallDir !== 0) { this.doJump('wall'); this._jumpFx('#bfe3ff'); }
      else if (this.jumps < 2) { this.doJump('double'); this._doubleFx(); }
    }
    // variable jump height
    if (controllable && !Input.held('jump') && this.vy < -200 && !this.dashing) this.vy = -200;

    // ---- gravity ----
    if (!this.dashing) {
      const g = gravityFor(this, controllable && Input.held('jump')) * this.gravityScale;
      this.vy += g * dt;
      if (this.wallSliding && this.vy > PHYS.WALL_SLIDE) this.vy = PHYS.WALL_SLIDE;
      if (this.vy > PHYS.MAX_FALL) this.vy = PHYS.MAX_FALL;
    }

    const wasAir = !this.onGround;
    const preVy = this.vy;
    moveAndCollide(this, solids, dt);

    // landing squash + dust
    if (wasAir && this.onGround && preVy > 200) {
      const hard = Util.clamp(preVy / 900, 0.3, 1);
      this.sx = 1 + 0.35 * hard; this.sy = 1 - 0.32 * hard;
      this.landTimer = 0.16;
      Audio2.sfx('land');
      if (window.GAME) window.GAME.fx.dust(this.cx, this.y + this.h, 6 + hard * 8);
    }

    this._setState();
  }

  _jumpFx(color) {
    if (window.GAME) { window.GAME.fx.dust(this.cx, this.y + this.h, 7, color || '#fff'); }
  }
  _doubleFx() {
    if (window.GAME) { window.GAME.fx.ring(this.cx, this.cy + 8); window.GAME.fx.sparkle(this.cx, this.cy, 8, '#cde8ff'); }
  }

  _setState() {
    this.prevState = this.state;
    if (this.isSinge) this.state = 'singe';
    else if (this.dashing) this.state = 'dash';
    else if (this.wallSliding) this.state = 'wall';
    else if (!this.onGround) this.state = this.vy < -40 ? (this.jumps >= 2 ? 'double' : 'jump') : 'fall';
    else if (this.landTimer > 0) this.state = 'land';
    else if (Math.abs(this.vx) > 30) this.state = 'run';
    else this.state = 'idle';
    if (this.state === 'run') this.runPhase += Math.abs(this.vx) * 0.0009 + 0.02;
  }

  render(ctx, cam) {
    const feetX = this.x + this.w / 2 - cam.x;
    const feetY = this.y + this.h - cam.y;
    if (this.hitFlash > 0 && Math.floor(this.hitFlash * 20) % 2 === 0) return;
    Sprites.lou(ctx, feetX, feetY, this.dir, this.state, this.t, {
      invincible: this.invincible, sx: this.sx, sy: this.sy, spin: this.spin,
      vx: this.vx, vy: this.vy, runPhase: this.runPhase, panic: this.panic,
      streamMode: this.streamMode && !this.lostState,
    });
  }
}

// =======================================================================
class Elias {
  constructor(x, y, opts = {}) {
    this.x = x; this.y = y;
    this.w = 26; this.h = 76;
    this.vx = 0; this.vy = 0;
    this.dir = 1;
    this.onGround = false;
    this.t = 0; this.runPhase = 0;
    this.baseSpeed = opts.speed || 210;
    this.speedMul = 1;          // legacy (animation hints only)
    this.active = opts.active !== false;
    this.emojiTimer = Util.rand(1.2, 2.4);
    this.state = 'chase';       // chase|reach|trip|stunned|confused|overlove|dramatic|idle
    this.stateTimer = 0;
    this.catchCooldown = 0;
    this.tripCheck = 0;
    this.sx = 1; this.sy = 1;
    this.lastBark = 0;
    // rubber-band chase tuning (set each frame by the game from pressure)
    this.desiredGap = 230;      // how far behind Lou he settles
    this.maxSpeed = 360;        // hard cap so the chase stays fair
    this.overlove = false;
    this.spawnGuard = 0.3;      // brief grace before the safety-net can fire
  }

  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  get incapacitated() { return this.state === 'trip' || this.state === 'stunned' || this.state === 'confused'; }

  stun(fromDir) {
    this.state = 'stunned'; this.stateTimer = 1.7;
    this.vx = fromDir * 320; this.vy = -360;
    this.sx = 1.4; this.sy = 0.7;
  }
  confuse() { this.state = 'confused'; this.stateTimer = 3.0; this.vx = 0; }
  trip() { this.state = 'trip'; this.stateTimer = 1.1; this.vx *= 0.2; this.sx = 1.5; this.sy = 0.6; }

  // During Lou's Lost State he doesn't attack — he fawns nearby, harmless,
  // overly emotional, occasionally "helping" in a chaotic way.
  hoverNear(lou, dt, solids) {
    this.active = true;
    this.sx = Util.approach(this.sx, 1, Math.min(1, 12 * dt));
    this.sy = Util.approach(this.sy, 1, Math.min(1, 12 * dt));
    this.dir = lou.cx >= this.cx ? 1 : -1;
    // settle just beside her, gently bobbing closer
    const targetX = lou.cx - this.dir * 64;
    const dx = targetX - this.cx;
    this.vx = Util.approach(this.vx, Util.clamp(dx * 4, -150, 150), Math.min(1, 9 * dt));
    this.vy += 2400 * dt; if (this.vy > 1000) this.vy = 1000;
    if (this.onGround && Math.abs(dx) > 40 && Math.abs(this.vx) < 25) this.vy = -360; // little hop toward her
    moveAndCollide(this, solids, dt);
    this.state = 'fawn';
    this.runPhase += dt * 5;
  }

  update(dt, solids, lou, ctxObj) {
    this.t += dt;
    if (this.catchCooldown > 0) this.catchCooldown -= dt;
    if (this.spawnGuard > 0) this.spawnGuard -= dt;
    this.sx = Util.approach(this.sx, 1, Math.min(1, 12 * dt));
    this.sy = Util.approach(this.sy, 1, Math.min(1, 12 * dt));

    if (!this.active) { this.state = 'idle'; return; }

    const gap = lou.cx - this.cx;       // > 0 when Lou is to the right (ahead)
    const adist = Math.abs(gap);
    const facing = gap >= 0 ? 1 : -1;

    // ---- incapacitated (trip / stun / confused): flop, no chasing ----
    if (this.incapacitated) {
      this.stateTimer -= dt;
      this.vy += 2400 * dt;
      this.vx = Util.approach(this.vx, 0, 4 * dt);
      moveAndCollide(this, solids, dt);
      if (this.state === 'confused') this.dir = facing; // still looks at her, puzzled
      if (this.stateTimer <= 0) { this.state = this.overlove ? 'overlove' : 'chase'; this.sx = 0.7; this.sy = 1.3; }
      return;
    }

    // ---- persistence safety net: he must NEVER vanish or desync ----
    // (only fires off-screen / on failure, so it's never a visible teleport)
    if (this.spawnGuard <= 0 && (this.y > GY + 220 || adist > 1500)) {
      this.x = lou.cx - facing * this.desiredGap - this.w / 2;
      this.y = lou.y - 10;
      this.vx = lou.vx; this.vy = 0;
      this.dir = facing;
    }

    // ---- rubber-band horizontal: hold a readable gap behind Lou ----
    // track her velocity, then add a proportional term to close/open the gap.
    this.dir = facing;
    const gapErr = adist - this.desiredGap;                  // > 0 => too far, speed up
    let targetVx = lou.vx + facing * Util.clamp(gapErr * 3.4, -260, 760);
    targetVx = Util.clamp(targetVx, -this.maxSpeed, this.maxSpeed);
    const accel = this.onGround ? 13 : 8;
    this.vx = Util.approach(this.vx, targetVx, Math.min(1, accel * dt));

    // ---- proactive navigation: jump over walls & gaps, hop to high Lou ----
    if (this.onGround) {
      const foreX = this.x + (this.dir > 0 ? this.w + 28 : -28);
      const footProbe = { x: foreX, y: this.y + this.h + 4, w: 6, h: 14 };
      const wallProbe = { x: this.x + (this.dir > 0 ? this.w : -12), y: this.y + 10, w: 12, h: this.h - 28 };
      let gapAhead = true, wallAhead = false;
      for (const s of solids) {
        if (Util.aabb(footProbe, s)) gapAhead = false;
        if (!s.oneWay && Util.aabb(wallProbe, s)) wallAhead = true;
      }
      if ((gapAhead && Math.abs(this.vx) > 50) || wallAhead || (lou.cy < this.cy - 70 && lou.onGround && Math.random() < 0.08)) {
        this.vy = -660;
      }
    }

    // gravity + sweep
    this.vy += 2400 * dt;
    if (this.vy > 1000) this.vy = 1000;
    moveAndCollide(this, solids, dt);

    // dramatic close-call trips when sprinting hard & near Lou
    this.tripCheck -= dt;
    if (this.tripCheck <= 0 && this.onGround && Math.abs(this.vx) > 300 && adist < 360) {
      this.tripCheck = Util.rand(2.4, 4.2);
      if (Math.random() < (this.overlove ? 0.4 : 0.18)) {
        this.trip();
        ctxObj && ctxObj.onEliasTrip && ctxObj.onEliasTrip(this);
        return;
      }
    }

    this.state = this.overlove ? 'overlove' : (adist < this.desiredGap + 50 ? 'reach' : 'chase');
    if (Math.abs(this.vx) > 30) this.runPhase += Math.abs(this.vx) * 0.0009 + 0.02;
    else this.runPhase += dt * 2; // gentle idle breathing so the cycle never freezes

    // emoji barrage
    this.emojiTimer -= dt;
    const cadence = this.overlove ? 0.5 : 1.0;
    if (this.emojiTimer <= 0 && adist < 560) {
      this.emojiTimer = Util.rand(1.4, 2.6) * cadence;
      ctxObj && ctxObj.emitEmoji && ctxObj.emitEmoji(this);
    }
  }

  render(ctx, cam) {
    const feetX = this.x + this.w / 2 - cam.x;
    const feetY = this.y + this.h - cam.y;
    Sprites.elias(ctx, feetX, feetY, this.dir, this.state, this.t, {
      sx: this.sx, sy: this.sy, runPhase: this.runPhase,
    });
  }
}

// =======================================================================
class Banana {
  constructor(x, y, dir) {
    this.x = x - 8; this.y = y - 8; this.w = 16; this.h = 16;
    this.vx = dir * 460; this.vy = -150; this.g = 900;
    this.t = 0; this.dead = false; this.spin = 0; this.dir = dir;
  }
  update(dt, solids) {
    this.t += dt; this.spin += dt * 18;
    this.vy += this.g * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    for (const s of solids) { if (!s.oneWay && Util.aabb(this, s)) { this.dead = true; break; } }
    if (this.t > 2.2) this.dead = true;
  }
  render(ctx, cam) {
    if (this.dead) return;
    Sprites.banana(ctx, this.x + this.w / 2 - cam.x, this.y + this.h / 2 - cam.y, 22, this.spin);
  }
}

// =======================================================================
class Chicken {
  constructor(x, y) { this.x = x; this.y = y; this.w = 28; this.h = 28; this.t = 0; this.taken = false; }
  update(dt) { this.t += dt; }
  render(ctx, cam) { if (!this.taken) Sprites.chicken(ctx, this.x + this.w / 2 - cam.x, this.y + this.h / 2 - cam.y, 30, this.t); }
}

// =======================================================================
class Collectible {
  constructor(x, y, kind) { this.x = x; this.y = y; this.w = 24; this.h = 24; this.kind = kind; this.t = Util.rand(0, 6); this.taken = false; }
  update(dt) { this.t += dt; }
  render(ctx, cam) {
    if (this.taken) return;
    const x = this.x + this.w / 2 - cam.x, y = this.y + this.h / 2 - cam.y + Math.sin(this.t * 2) * 3;
    Sprites.collectible(ctx, x, y, this.kind, this.t);
  }
}

// =======================================================================
// Emoji obstacle / projectile / cringe-attack. type drives the visual.
class EmojiHazard {
  constructor(x, y, opts = {}) {
    this.x = x; this.y = y;
    this.kind = opts.kind || '❤️';
    this.text = opts.text || null;
    this.attack = opts.attack || null;     // 'voicenote'|'laser'|'selfie'|'clothes'
    this.w = opts.w || (this.text ? 12 + this.text.length * 12 : 42);
    this.h = opts.h || (this.text ? 46 : 42);
    this.vx = opts.vx || 0; this.vy = opts.vy || 0; this.g = opts.g || 0;
    this.t = 0; this.dead = false;
    this.projectile = !!opts.projectile;
    this.life = opts.life || (this.projectile ? 4 : Infinity);
    this.spawn = 0;                         // pop-in anim
  }
  update(dt) {
    this.t += dt; this.spawn = Math.min(1, this.spawn + dt * 6);
    this.vy += this.g * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
  }
  render(ctx, cam) {
    if (this.dead) return;
    const sx = this.x - cam.x, sy = this.y - cam.y;
    const pop = Util.easeInOut(this.spawn);
    ctx.save();
    ctx.translate(sx + this.w / 2, sy + this.h / 2);
    ctx.scale(pop, pop);
    ctx.translate(-this.w / 2, -this.h / 2);
    if (this.text) {
      const yo = Math.sin(this.t * 2 + this.x) * 4;
      ctx.shadowColor = 'rgba(74,163,255,0.5)'; ctx.shadowBlur = 16;
      Util.roundRect(ctx, 0, yo, this.w, this.h, 14);
      ctx.fillStyle = 'rgba(74,163,255,0.95)'; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff';
      ctx.font = '800 22px Nunito, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(this.text, this.w / 2, this.h / 2 + yo);
    } else {
      Sprites.emoji(ctx, this.w / 2, this.h / 2, this.w, this.kind, this.t);
    }
    ctx.restore();
  }
}
