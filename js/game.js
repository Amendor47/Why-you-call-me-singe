/* =========================================================================
   game.js — the Game: state machine, cinematic camera (follow + zoom +
   shake), world rendering, lighting, HUD, and every mechanic:
   constant chase, emotional pressure + Overlove mode, banana throw,
   dash, double jump, second-degree freeze, collectibles, barks,
   moving platforms, environmental life, and choice-driven endings.
   ========================================================================= */
'use strict';

const W = 960, H = 540;

const STATE = {
  TITLE: 'title', INTRO: 'intro', PLAY: 'play',
  GOAL: 'goal', ENDING: 'ending', PAUSED: 'paused',
};

// Elias's reactions to a banana to the face
const BANANA_LINES = ['LOU WHY?', 'THIS IS NOT LOVE.', 'You weaponize banana against me?', 'I peeled my heart for you…', 'NOT THE BANANA'];
// little dynamic gameplay barks
const ELIAS_BARKS = ['wait!', 'Lou!', 'come back ❤️', 'I only fold for you', 'destiny!', 'one selfie?', 'why you run?'];
const LOU_BARKS = ['nope', 'too much', 'breathe, Elias', 'it was a joke', 'leave me my croissant'];
// over-emotional, harmless lines while Lou is in the Lost State
const LOST_LINES = ['I finally found you…', "Please don't disconnect…", 'let me help! I fold!', 'are you live? say hi to chat', 'stay just a little…', "don't ban me 🥺"];
// stylized chat reactions that drift by in calm zones
const CHAT_MSGS = ['Lou run!! 🏃', 'KEKW', 'monkaS', 'not Elias again 💀', 'W stream', 'PauseChamp', 'he folded HER HOODIE', 'mods?? 😭', '<3 <3 <3', 'GIGACHAD elias', 'touch grass elias'];

class Game {
  constructor(ctx) {
    this.ctx = ctx;
    this.t = 0;
    this.fx = new Particles();
    this.cam = { x: 0, y: 0 };
    this.zoom = 1; this.zoomTarget = 1;
    this.shake = 0;
    this.flash = 0;
    this.vignette = 0;          // 0..1 emotional darkening
    this.popups = [];
    this.barks = [];
    this.dialogue = null;
    this.state = STATE.TITLE;
    this.levelIndex = 0;
    this.stats = { catches: 0, chickens: 0, bananas: 0, jokes: 0, kindness: 0, collect: 0 };
    this.titleHearts = 0;
    this.goalSeq = null;
    this.pressure = 0;
    this.overloveTimer = 0;
    this.overloveCd = 0;
    this.jokeCd = 0;
    this.barkCd = { elias: 0, lou: 0 };
    window.GAME = this;
  }

  popup(text, opts = {}) {
    this.popups.push(Object.assign({
      text, x: W / 2, y: H * 0.3, life: opts.life || 2.2, maxLife: opts.life || 2.2,
      color: '#fff', size: 46, vy: -20, screen: true,
    }, opts));
  }

  // world-space speech bubble that follows an entity
  bark(who, text, target) {
    if (this.barkCd[who] > 0) return;
    this.barkCd[who] = 1.4;
    this.barks.push({ who, text, target, life: 1.8, maxLife: 1.8 });
  }

  setMood(m) { Audio2.setMood(m); }

  // ====================================================================
  loadLevel(i) {
    const lv = LEVELS[i];
    this.levelIndex = i;
    this.level = lv;

    // static solids: thin platforms become one-way; ground/walls stay solid
    this.solids = lv.solids.map(s => Object.assign({}, s, { oneWay: s.oneWay != null ? s.oneWay : s.h <= 24 }));
    // explicit solid walls (for wall-jump sections) — never one-way
    for (const w of (lv.walls || [])) this.solids.push(Object.assign({}, w, { oneWay: false }));
    // moving platforms
    this.movers = (lv.movers || []).map(m => {
      const solid = { x: m.x, y: m.y, w: m.w, h: 18, oneWay: true, dx: 0, dy: 0, mover: true };
      this.solids.push(solid);
      return Object.assign({ solid, base: { x: m.x, y: m.y }, phase: m.phase || 0 }, m);
    });
    // bounce pads (trampolines) — dynamic vertical traversal.
    // top sits 16px above the given ground y so it's hit before the ground.
    this.bouncers = (lv.bouncers || []).map(b => {
      const solid = { x: b.x, y: (b.y - 16), w: b.w || 70, h: 16, oneWay: true, bounce: true };
      this.solids.push(solid);
      return solid;
    });

    this.lou = new Lou(lv.spawn.x, lv.spawn.y);
    this.lastSafe = { x: lv.spawn.x, y: lv.spawn.y };
    this.chickens = lv.chickens.map(c => new Chicken(c.x, c.y));
    this.emojis = lv.emojis.map(e => new EmojiHazard(e.x, e.y, e));
    this.bananas = [];
    this.collectibles = (lv.collectibles || []).map(c => new Collectible(c.x, c.y, c.kind));
    // start a consistent, readable distance behind Lou (the rubber-band keeps him there)
    this.elias = lv.chase.enabled ? new Elias(lv.spawn.x - 300, GY - 76, { speed: lv.chase.speed }) : null;

    // environmental life
    this.pigeons = [];
    this.crowd = [];
    const end = lv.worldEndX;
    for (let x = 300; x < end; x += Util.rand(520, 900)) this.pigeons.push({ x, y: GY - Util.rand(120, 240), fly: false, vx: 0, vy: 0, t: Util.rand(0, 6) });
    for (let x = 200; x < end; x += Util.rand(360, 700)) this.crowd.push({ x, hue: Util.randInt(180, 340), watch: false });

    this.cam.x = 0; this.cam.y = 0;
    this.zoom = 1; this.zoomTarget = 1;
    this.pressure = 0; this.overloveTimer = 0; this.overloveCd = 0; this.vignette = 0;
    this.goalSeq = null;
    this.fx.list.length = 0; this.popups.length = 0; this.barks.length = 0;

    this.state = STATE.INTRO;
    this.dialogue = new Dialogue(lv.intro, () => {
      this.dialogue = null;
      this.state = STATE.PLAY;
      this.popup(`WORLD ${lv.meta.world}`, { size: 38, life: 1.6 });
    });
    this.setMood('level');
  }

  startGame() {
    this.stats = { catches: 0, chickens: 0, bananas: 0, jokes: 0, kindness: 0, collect: 0 };
    this.loadLevel(0);
  }

  // ====================================================================
  update(dt) {
    this.t += dt;
    Audio2.update(dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 60);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.5);
    this.fx.update(dt);
    this._updatePopups(dt);
    this._updateBarks(dt);
    for (const k in this.barkCd) if (this.barkCd[k] > 0) this.barkCd[k] -= dt;
    if (this.jokeCd > 0) this.jokeCd -= dt;
    if (this.overloveCd > 0) this.overloveCd -= dt;

    if (Input.consume('mute')) Audio2.toggleMute();

    switch (this.state) {
      case STATE.TITLE: this._updateTitle(dt); break;
      case STATE.INTRO: if (this.dialogue) this.dialogue.update(dt); break;
      case STATE.PLAY: this._updatePlay(dt); break;
      case STATE.GOAL: this._updateGoal(dt); break;
      case STATE.PAUSED: this._updatePaused(dt); break;
      case STATE.ENDING: this._updateEnding(dt); break;
    }

    // smooth camera zoom toward target every frame
    this.zoom = Util.approach(this.zoom, this.zoomTarget, Math.min(1, 4 * dt));
    Input.endFrame();
  }

  _updatePopups(dt) {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i]; p.life -= dt; p.y += p.vy * dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
  }
  _updateBarks(dt) {
    for (let i = this.barks.length - 1; i >= 0; i--) {
      this.barks[i].life -= dt;
      if (this.barks[i].life <= 0) this.barks.splice(i, 1);
    }
  }

  _updateMovers(dt) {
    for (const m of this.movers) {
      const prevX = m.solid.x, prevY = m.solid.y;
      m.phase += dt * (m.speed || 1);
      const o = Math.sin(m.phase) * (m.range || 80);
      if (m.axis === 'y') { m.solid.y = m.base.y + o; m.solid.x = m.base.x; }
      else { m.solid.x = m.base.x + o; m.solid.y = m.base.y; }
      m.solid.dx = m.solid.x - prevX;
      m.solid.dy = m.solid.y - prevY;
    }
  }

  // ---- TITLE ---------------------------------------------------------
  _updateTitle(dt) {
    this.titleHearts -= dt;
    if (this.titleHearts <= 0) { this.titleHearts = 0.5; this.fx.hearts(Util.rand(W * 0.2, W * 0.8), H + 10, 1); }
    if (Input.consume('confirm') || Input.consume('jump')) { Audio2.unlock(); Audio2.sfx('select'); this.startGame(); }
  }

  // ---- PLAY ----------------------------------------------------------
  _updatePlay(dt) {
    if (Input.consume('pause')) { this.state = STATE.PAUSED; return; }
    if (Input.consume('restart')) { this.loadLevel(this.levelIndex); return; }

    const lou = this.lou, lv = this.level;
    this._updateMovers(dt);

    // dream zones: low gravity + serene mood (emotional contrast)
    let inDream = false;
    for (const z of (lv.dreamZones || [])) if (lou.cx > z.x0 && lou.cx < z.x1) inDream = true;
    lou.gravityScale = inDream ? 0.5 : 1;

    const lost = lou.lostState;

    if (lost) {
      // Lost State recovery: mash any control to "shake off" Elias's over-attention
      let tapped = false;
      for (const a of ['jump', 'left', 'right', 'banana', 'dash']) if (Input.consume(a)) tapped = true;
      if (tapped) { lou.recovery += 0.16; this.fx.sparkle(lou.cx, lou.cy - 18, 3, '#ffd166'); }
      lou.recovery += dt * 0.22;            // gentle auto-progress — never a hard fail
      lou.lostTime += dt;
      if (Math.random() < 0.04) this.fx.dissolve(lou.cx + Util.rand(-20, 20), lou.cy - 26, Util.pick(['?', '!', '💫', '🐒']));
      if (lou.recovery >= 1 || lou.lostTime > 4.5) this._recoverLou();
    } else {
      // actions
      if (Input.consume('dash')) { if (lou.tryDash()) { Audio2.sfx('dash'); this.shake = 3; this.bark('lou', '!', lou); } }
      if (Input.consume('banana')) {
        const b = lou.tryThrowBanana();
        if (b) { this.bananas.push(b); this.stats.bananas++; Audio2.sfx('banana'); }
      }
      if (Input.consume('joke')) this._trySecondDegree();
    }

    lou.update(dt, this.solids, true);
    if (lou.onGround && lou.y < GY + 10) this.lastSafe = { x: lou.x, y: lou.y - 4 };
    if (lou.state === 'double') this.fx.sparkle(lou.cx, lou.cy, 1, '#cde8ff');

    // pit / fall respawn
    if (lou.y > GY + 260) {
      lou.x = this.lastSafe.x; lou.y = this.lastSafe.y; lou.vx = 0; lou.vy = 0; lou.singeTimer = 0;
      this.flash = 0.6; this.shake = 8; this.fx.poof(lou.cx, lou.y + lou.h, '#cdbfff');
      Audio2.sfx('hit');
    }

    // ---- emotional pressure ----
    const elias = this.elias;
    let close = false;
    if (elias && elias.active && !elias.incapacitated) {
      const d = Util.dist(lou, elias);
      if (d < 280) { close = true; this.pressure += (1 - d / 280) * 0.5 * dt; }
    }
    if (!close) this.pressure -= 0.35 * dt;
    this.pressure = Util.clamp(this.pressure, 0, 1);
    lou.panic = this.overloveTimer > 0 ? 1 : this.pressure;
    if (lou.panic > 0.7 && Math.random() < 0.2) this.fx.sweat(lou.cx + lou.dir * 6, lou.cy - 18);

    // overlove trigger
    if (this.pressure >= 1 && this.overloveTimer <= 0 && this.overloveCd <= 0) this._triggerOverlove();
    if (this.overloveTimer > 0) {
      this.overloveTimer -= dt;
      if (this.overloveTimer <= 0) { this.overloveCd = 6; this.pressure = 0.25; if (elias) elias.speedMul = 1; this.bark('elias', 'oh no she left', elias); }
    }

    // Elias chase parameters from emotion (rubber-band gap + fair speed cap)
    if (elias) {
      const ov = this.overloveTimer > 0;
      elias.overlove = ov;
      // gap shrinks as pressure rises: stays readable, closes for the kill in overlove
      elias.desiredGap = ov ? 6 : Util.lerp(250, 90, this.pressure);
      elias.maxSpeed = ov ? 460 : 380;
    }

    // ---- Elias during Lost State: fawns nearby, harmless & over-emotional ----
    if (elias && lost) {
      elias.hoverNear(lou, dt, this.solids);
      elias.catchCooldown = 0.4;          // never re-catches while she recovers
      if (Math.random() < 0.018) this.bark('elias', Util.pick(LOST_LINES), elias);
      if (Math.random() < 0.22) this.fx.hearts(elias.cx, elias.y + 18, 1);
    }

    // ---- Elias (normal chase) ----
    if (elias && !lost) {
      elias.update(dt, this.solids, lou, {
        emitEmoji: (e) => this._throwEmoji(e),
        onEliasTrip: (e) => { this.bark('elias', Util.pick(['oof', 'my knee!', 'I am okay!']), e); this.fx.dust(e.cx, e.y + e.h, 10); this.shake = 5; },
      });
      // confused -> question marks
      if (elias.state === 'confused' && Math.random() < 0.25) this.fx.question(elias.cx, elias.y - 6);
      // overlove environmental destruction: smash emoji walls he runs into
      if (this.overloveTimer > 0) {
        for (let i = this.emojis.length - 1; i >= 0; i--) {
          if (!this.emojis[i].projectile && Util.aabb(elias, this.emojis[i])) { this.fx.poof(this.emojis[i].x, this.emojis[i].y, '#9fd0ff'); this.emojis.splice(i, 1); }
        }
      }
      // occasional desperate bark while chasing
      if ((elias.state === 'reach' || elias.state === 'overlove') && Math.random() < 0.01) this.bark('elias', Util.pick(ELIAS_BARKS), elias);

      // catch -> Lost State
      if (Util.aabb(lou, elias) && elias.catchCooldown <= 0 && !elias.incapacitated) {
        if (lou.invincible || lou.dashing) {
          elias.stun(elias.dir); elias.catchCooldown = 0.6;
          this.fx.hearts(elias.cx, elias.y + 20, 5); this.fx.sparkle(elias.cx, elias.y + 20, 6);
        } else if (lou.enterLost()) {
          this.stats.catches++;
          elias.catchCooldown = 0.5;      // stays near to fawn over her (no big knockback)
          this.shake = 10; Audio2.sfx('singe');
          this.popup('NOW YOU ARE MY SINGE 🐒', { size: 38, color: '#ffd166', life: 1.8 });
          this.bark('elias', Util.pick(['I finally found you…', "Please don't disconnect…"]), elias);
          this.fx.poof(lou.cx, lou.cy, '#9a6a3f');
          this.zoomTarget = 1.32;          // intimate close-up
        }
      }
    }

    // ---- bananas vs Elias ----
    for (let i = this.bananas.length - 1; i >= 0; i--) {
      const b = this.bananas[i];
      b.update(dt, this.solids);
      if (elias && !elias.incapacitated && Util.aabb(b, elias)) {
        b.dead = true;
        elias.stun(b.dir);
        this.shake = 8; Audio2.sfx('splat');
        this.popup(Util.pick(BANANA_LINES), { size: 34, color: '#4aa3ff', life: 1.8, y: H * 0.26 });
        this.bark('elias', '😭', elias);
        this.fx.poof(elias.cx, elias.cy, '#ffd23f');
        this.pressure = Math.max(0, this.pressure - 0.5);
        if (this.overloveTimer > 0) { this.overloveTimer = Math.min(this.overloveTimer, 0.4); }
      }
      if (b.dead) this.bananas.splice(i, 1);
    }

    // ---- chickens ----
    for (const c of this.chickens) {
      if (c.taken) continue; c.update(dt);
      if (Util.aabb(lou, c)) {
        c.taken = true; this.stats.chickens++; lou.giveChicken(); Audio2.sfx('pickup');
        this.popup('Chicken, MY FAVORITE!!', { size: 42, color: '#ffd166', life: 2.0 });
        this.fx.dust(c.x + c.w / 2, c.y + c.h / 2, 16, '#ffe6a7'); this.fx.sparkle(c.x + c.w / 2, c.y + c.h / 2, 10);
      }
    }

    // ---- collectibles ----
    for (const c of this.collectibles) {
      if (c.taken) continue; c.update(dt);
      if (Util.aabb(lou, c)) {
        c.taken = true; this.stats.collect++; Audio2.sfx('select');
        this.fx.sparkle(c.x + c.w / 2, c.y + c.h / 2, 8, '#ffe6a7');
        this.bark('lou', Util.pick(['ooh', 'mine now', 'a memory…']), lou);
      }
    }

    // ---- emoji hazards ----
    for (let i = this.emojis.length - 1; i >= 0; i--) {
      const em = this.emojis[i]; em.update(dt);
      if (em.dead) { this.emojis.splice(i, 1); continue; }
      if (Util.aabb(lou, em)) {
        if (lou.invincible || lou.dashing) {
          this.fx.poof(em.x + em.w / 2, em.y + em.h / 2, '#9fd0ff');
          this.fx.dissolve(em.x + em.w / 2, em.y, em.text || em.kind || '💔');
          Audio2.sfx('select'); this.emojis.splice(i, 1); continue;
        } else if (lou.hurtByEmoji()) {
          Audio2.sfx('hit'); this.shake = 6; this.fx.dissolve(lou.cx, lou.y, em.kind || '😖');
          if (em.projectile) { this.emojis.splice(i, 1); continue; }
        }
      }
    }

    // ---- pigeons scatter near the chase ----
    for (const p of this.pigeons) {
      p.t += dt;
      if (!p.fly && (Math.abs(p.x - lou.cx) < 150 || (elias && Math.abs(p.x - elias.cx) < 150))) { p.fly = true; p.vx = Util.rand(-30, 80); p.vy = -Util.rand(60, 120); }
      if (p.fly) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 30 * dt; }
    }
    for (const s of this.crowd) s.watch = elias && Math.abs(s.x - elias.cx) < 220;

    this._followCamera(dt);

    // streamer chat reactions drift by in calm moments
    this._updateStreamerChat(dt, lost);

    // dynamic music + zoom + vignette from emotion
    if (lost) { this.setMood('ending'); this.zoomTarget = 1.32; this.vignette = Util.approach(this.vignette, 0.45, 0.12); } // intimate, tender-comedic
    else if (this.overloveTimer > 0) { this.setMood('overlove'); this.zoomTarget = 1.16; this.vignette = Util.approach(this.vignette, 0.55, 0.1); }
    else if (lou.invincible) { this.setMood('chicken'); this.zoomTarget = 1.05; this.vignette = Util.approach(this.vignette, 0.12, 0.08); }
    else if (inDream) { this.setMood('dream'); this.zoomTarget = 1.0; this.vignette = Util.approach(this.vignette, 0.05, 0.06); }
    else if (this.pressure > 0.25) { this.setMood('chase'); this.zoomTarget = 1 + this.pressure * 0.1; this.vignette = Util.approach(this.vignette, this.pressure * 0.4, 0.08); }
    else { this.setMood('level'); this.zoomTarget = 1.0; this.vignette = Util.approach(this.vignette, 0, 0.06); }

    if (lou.cx >= lv.goalX) this._startGoal();
  }

  _trySecondDegree() {
    const elias = this.elias, lou = this.lou;
    if (!elias || this.jokeCd > 0 || elias.incapacitated) return;
    if (Util.dist(lou, elias) > 340) return;
    this.jokeCd = 7;
    this.stats.jokes++;
    elias.confuse();
    Audio2.sfx('confuse');
    for (let k = 0; k < 5; k++) this.fx.question(elias.cx, elias.y - 6);
    this.bark('lou', Util.pick(['it was a joke', 'second degree, babe', 'irony, look it up']), lou);
    this.bark('elias', '…wait, what?', elias);
    this.pressure = Math.max(0, this.pressure - 0.4);
    this.popup('SECOND DEGREE!', { size: 30, color: '#9b7bd4', life: 1.4, y: H * 0.24 });
  }

  _triggerOverlove() {
    this.overloveTimer = 6;
    Audio2.sfx('overlove');
    this.popup('OVERLOVE MODE 💘', { size: 44, color: '#ff5d8f', life: 2.2 });
    this.bark('elias', 'I LOVE YOU AT 200%', this.elias);
    this.shake = 14; this.flash = 0.4;
    // emoji flood
    if (this.elias) for (let k = 0; k < 6; k++) this._throwEmoji(this.elias, true);
  }

  // minimal streamer flavour: chat reactions float by when things are calm
  _updateStreamerChat(dt, lost) {
    if (this._chatTimer == null) this._chatTimer = 2;
    this._chatTimer -= dt;
    const calm = !lost && this.pressure < 0.25 && this.overloveTimer <= 0;
    if (this._chatTimer <= 0) {
      this._chatTimer = Util.rand(2.4, 4.5);
      if (calm && this.lou) {
        // a stylized chat message drifts up near the top of the view
        const x = this.cam.x + Util.rand(W * 0.15, W * 0.85);
        this.fx.dissolve(x, this.cam.y + Util.rand(70, 150), Util.pick(CHAT_MSGS));
        // Elias occasionally reacts to her being live
        if (this.elias && Math.random() < 0.4) this.bark('elias', Util.pick(['say hi to chat? 🥺', 'am I on stream?', 'I subscribed 12 times']), this.elias);
      }
    }
  }

  // exit Lost State: resume normal play, give breathing room
  _recoverLou() {
    this.lou.exitLost();
    Audio2.sfx('pickup');
    this.popup('SHOOK IT OFF! 💫', { size: 34, color: '#ffd166', life: 1.4 });
    this.bark('lou', Util.pick(['back!', 'nope, bye', 'I have a stream to run', 'unfollowed']), this.lou);
    if (this.elias) {
      // Elias returns to chase at an adjusted (larger) distance
      this.elias.x -= this.elias.dir * 230;
      this.elias.vy = -240;
      this.elias.catchCooldown = 1.6;
      this.elias.spawnGuard = 0.5;
      this.bark('elias', Util.pick(['wha— wait!', 'we were bonding!', 'rude…']), this.elias);
    }
    this.pressure = Math.max(0, this.pressure - 0.5);
    this.zoomTarget = 1.0;
    this.shake = 6;
    this.fx.sparkle(this.lou.cx, this.lou.cy, 12, '#ffe6a7');
  }

  // called from physics when an entity lands on a bounce pad
  onBounce(e, s) {
    s.hit = this.t;
    if (e === this.lou) { this.lou.jumps = 0; this.lou.sx = 0.7; this.lou.sy = 1.4; }
    Audio2.sfx('bounce');
    this.fx.ring(e.x + e.w / 2, s.y, 'rgba(180,255,200,0.9)');
    this.fx.sparkle(e.x + e.w / 2, s.y, 6, '#bfffd0');
    this.shake = Math.max(this.shake, 3);
  }

  _throwEmoji(elias, flood) {
    const lou = this.lou;
    const kind = Util.pick(['❤️', '😭', '🥺', '😘', '😔']);
    const dir = lou.cx >= elias.cx ? 1 : -1;
    const e = new EmojiHazard(elias.cx, elias.y + 10, {
      kind, w: flood ? Util.rand(38, 56) : 42, h: flood ? Util.rand(38, 56) : 42, projectile: true,
      vx: dir * Util.rand(180, 300), vy: -Util.rand(40, 160), g: 320, life: 4,
    });
    this.emojis.push(e);
    this.fx.sparkle(elias.cx, elias.y + 10, 4, '#bfe3ff');
  }

  _followCamera(dt) {
    const lou = this.lou;
    const p = this.overloveTimer > 0 ? 1 : this.pressure;
    // look-ahead eases off as tension rises, leaving room to see Elias behind
    const look = (lou.dir * 90 + lou.vx * 0.1) * (1 - p * 0.6);
    let tx = lou.cx - W / 2 + look;
    // during the chase, drift toward the midpoint so BOTH are framed
    if (this.elias && this.elias.active && p > 0.15) {
      const mid = (lou.cx + this.elias.cx) / 2;
      tx = Util.lerp(tx, mid - W / 2, Util.clamp(p * 0.6, 0, 0.5));
    }
    // Lost State: intimate close-up centred tightly on the two of them
    if (lou.lostState && this.elias) {
      const mid = (lou.cx + this.elias.cx) / 2;
      tx = Util.lerp(tx, mid - W / 2, 0.7);
    }
    tx = Util.clamp(tx, 0, Math.max(0, this.level.worldEndX - W));
    // critically-damped, frame-rate-independent smoothing (no jitter)
    const k = this.overloveTimer > 0 ? 7 : 5;
    this.cam.x = Util.approach(this.cam.x, tx, 1 - Math.exp(-k * dt));
    const targetY = Util.clamp((lou.y + lou.h) - H * 0.72, -120, 0);
    this.cam.y = Util.approach(this.cam.y, targetY, 1 - Math.exp(-5 * dt));
  }

  // ---- GOAL CUTSCENE -------------------------------------------------
  _startGoal() {
    const lv = this.level;
    this.lou.x = lv.goalX - 70; this.lou.vx = 0; this.lou.invTimer = 0;
    Audio2.sfx('goal'); this.setMood('level');
    if (this.elias) { this.elias.x = lv.goalX - 520; this.elias.y = GY - this.elias.h; this.elias.vy = 0; this.elias.active = true; this.elias.state = 'chase'; this.elias.speedMul = 1.4; }
    this.state = STATE.GOAL;
    this.goalSeq = { phase: 'arrive', timer: 0 };
    this.zoomTarget = 1.12; this.vignette = 0.2;
  }

  _updateGoal(dt) {
    const lv = this.level, seq = this.goalSeq;
    seq.timer += dt;
    this.lou.update(dt, this.solids, false);
    if (Math.random() < 0.3) this.fx.sparkle(lv.goalX - this.cam.x + Util.rand(-40, 40), GY - Util.rand(180, 300), 2);
    this._followCamera(dt);

    if (seq.phase === 'arrive') {
      if (this.elias) {
        const target = lv.goalX - 120;
        this.elias.x = Util.approach(this.elias.x, target, Math.min(1, 3 * dt));
        this.elias.state = 'reach'; this.elias.dir = 1; this.elias.t += dt; this.elias.runPhase += dt * 14;
        this.elias.vy += 2400 * dt; moveAndCollide(this.elias, this.solids, dt);
      }
      if (seq.timer > 1.4) {
        seq.phase = 'line';
        this.dialogue = new Dialogue([{ who: 'elias', text: lv.outro.line }], () => { this.dialogue = null; seq.phase = 'choice'; seq.timer = 0; });
        Audio2.sfx('cringe');
        this.fx.hearts(this.elias ? this.elias.cx - this.cam.x : W / 2, GY - 100 - this.cam.y, 10);
      }
    } else if (seq.phase === 'line') {
      if (this.dialogue) this.dialogue.update(dt);
    } else if (seq.phase === 'choice') {
      // relationship choice moment — nudges the ending tone
      if (Input.consume('opt1') || Input.consume('left')) { this.stats.kindness++; this.bark('lou', 'fine… five minutes.', this.lou); seq.phase = 'done'; seq.timer = 0; Audio2.sfx('heart'); }
      else if (Input.consume('opt2') || Input.consume('right') || Input.consume('confirm') || Input.consume('jump')) { this.bark('lou', 'à Paris! 🥐', this.lou); seq.phase = 'done'; seq.timer = 0; Audio2.sfx('select'); }
    } else if (seq.phase === 'done') {
      if (seq.timer > 0.8) { if (lv.isFinal) this._startEnding(); else this.loadLevel(this.levelIndex + 1); }
    }
  }

  // ---- ENDING --------------------------------------------------------
  _startEnding() {
    this.setMood('ending');
    let type;
    if (this.stats.catches >= 6) type = 'singe';
    else if (this.stats.catches === 0 && this.stats.kindness >= 3) type = 'true';
    else if (this.stats.catches === 0) type = 'paris';
    else type = 'true';
    this.endingType = type;
    this.state = STATE.ENDING; this.endingT = 0; this.zoomTarget = 1; this.vignette = 0.3;

    const data = {
      paris: { title: 'PARIS ESCAPE ENDING', color: '#ff9ec4', lines: [
        { who: 'narrator', text: 'Lou steps onto the platform. Alone. Free. The tower glows just for her.' },
        { who: 'lou', text: 'Croissant. Peace. Finally.' },
        { who: 'narrator', text: 'Somewhere, a phone buzzes 41 times. She lets it.' }] },
      true: { title: 'TRUE ENDING — “maybe a little less”', color: '#ffd166', lines: [
        { who: 'lou', text: 'Elias. I like you. You just love at, like, 200%.' },
        { who: 'elias', text: 'I can do 180%?' },
        { who: 'lou', text: '…we will work on it. Croissant?' },
        { who: 'elias', text: 'I packed two. In a jar.' },
        { who: 'narrator', text: 'They watch the tower together. He folds nothing. Progress.' }] },
      singe: { title: 'SINGE ENDING', color: '#9a6a3f', lines: [
        { who: 'elias', text: 'NOW YOU ARE MY SINGE. Forever. I will fold your little banana peels.' },
        { who: 'narrator', text: 'Lou, now a small dramatic monkey, sighs in fluent ook.' },
        { who: 'lou', text: 'ook. (it was a joke, Elias.)' }] },
    }[type];

    this.endingData = data;
    this.dialogue = new Dialogue(data.lines, () => { this.dialogue = null; });
  }

  _updateEnding(dt) {
    this.endingT += dt;
    if (this.dialogue) this.dialogue.update(dt);
    if (Math.random() < 0.2) this.fx.hearts(Util.rand(0, W), H + 10, 1);
    if (!this.dialogue && (Input.consume('confirm') || Input.consume('restart'))) this.state = STATE.TITLE;
  }

  _updatePaused(dt) {
    if (Input.consume('pause') || Input.consume('confirm')) this.state = STATE.PLAY;
    if (Input.consume('restart')) this.loadLevel(this.levelIndex);
  }

  // ====================================================================
  // RENDER
  // ====================================================================
  render() {
    const ctx = this.ctx;
    if (this.state === STATE.TITLE) { ctx.save(); this._renderTitle(ctx); ctx.restore(); this._renderFlash(ctx); return; }

    const theme = this.level ? this.level.theme : 'campus';

    // backgrounds drawn in screen space (parallax), no zoom — cinematic depth
    ctx.save();
    if (this.shake > 0) ctx.translate(Util.rand(-this.shake, this.shake), Util.rand(-this.shake, this.shake));
    Backgrounds.draw(ctx, theme, this.cam, this.t);
    this._renderCrowd(ctx);

    // world layer with cinematic zoom about screen center
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(this.zoom, this.zoom); ctx.translate(-W / 2, -H / 2);
    this._renderProps(ctx);
    this._renderSolids(ctx, theme);
    for (const c of this.chickens) c.render(ctx, this.cam);
    for (const c of this.collectibles) c.render(ctx, this.cam);
    for (const em of this.emojis) em.render(ctx, this.cam);
    this._renderGoal(ctx);
    this._renderPigeons(ctx);
    // soft shadows then entities
    if (this.elias) this._shadowFor(ctx, this.elias);
    if (this.lou) this._shadowFor(ctx, this.lou);
    for (const b of this.bananas) b.render(ctx, this.cam);
    if (this.elias) this.elias.render(ctx, this.cam);
    if (this.lou) this.lou.render(ctx, this.cam);
    this.fx.render(ctx, this.cam);
    this._renderBarks(ctx);
    ctx.restore(); // end zoom

    Backgrounds.overlay(ctx, theme, this.cam, this.t);
    this._renderVignette(ctx);
    ctx.restore(); // end shake

    this._renderHUD(ctx);
    if (this.state === STATE.PLAY && this.lou && this.lou.lostState) this._renderLostPrompt(ctx);
    this._renderPopups(ctx);
    if (this.dialogue) this.dialogue.render(ctx, W, H);
    if (this.state === STATE.GOAL && this.goalSeq && this.goalSeq.phase === 'choice') this._renderChoice(ctx);
    if (this.state === STATE.PAUSED) this._renderPaused(ctx);
    if (this.state === STATE.ENDING) this._renderEnding(ctx);
    this._renderFlash(ctx);
  }

  _renderVignette(ctx) {
    if (this.vignette <= 0.01) return;
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    g.addColorStop(0, 'rgba(20,8,24,0)');
    g.addColorStop(1, `rgba(40,6,30,${this.vignette})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (this.overloveTimer > 0) {
      ctx.fillStyle = `rgba(255,60,120,${0.06 + Math.sin(this.t * 12) * 0.04})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  _renderFlash(ctx) {
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flash * 0.8})`; ctx.fillRect(0, 0, W, H); }
  }

  _groundUnder(cx, feetY) {
    let best = GY;
    for (const s of this.solids) {
      if (cx >= s.x && cx <= s.x + s.w && s.y + 1 >= feetY - 4) best = Math.min(best, s.y);
    }
    return best;
  }
  _shadowFor(ctx, e) {
    const gy = this._groundUnder(e.cx, e.y + e.h);
    const fall = Util.clamp(1 - (gy - (e.y + e.h)) / 220, 0.25, 1);
    Sprites.shadow(ctx, e.cx - this.cam.x, gy - this.cam.y, (e.w * 0.7) * fall, 0.26 * fall);
  }

  _renderSolids(ctx, theme) {
    const pal = Backgrounds.groundPalette(theme);
    for (const s of this.solids) {
      const sx = s.x - this.cam.x, sy = s.y - this.cam.y;
      if (sx > W + 40 || sx + s.w < -40) continue;
      if (s.bounce) { this._drawBouncer(ctx, s, sx, sy); continue; }
      const isGround = s.h > 60;
      Util.roundRect(ctx, sx, sy, s.w, s.h, isGround ? 0 : 8); ctx.fillStyle = pal.body; ctx.fill();
      ctx.fillStyle = pal.top; Util.roundRect(ctx, sx, sy, s.w, isGround ? 12 : 8, isGround ? 0 : 8); ctx.fill();
      ctx.fillStyle = pal.edge; ctx.fillRect(sx, sy + (isGround ? 12 : 8), s.w, 2);
      if (s.mover) { ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(sx + 4, sy - 3, s.w - 8, 3); }
    }
  }

  _drawBouncer(ctx, s, sx, sy) {
    const recent = this.t - (s.hit || -1);
    const squish = recent < 0.18 ? (0.18 - recent) / 0.18 : 0;  // compress on hit
    ctx.save();
    // springs
    ctx.strokeStyle = '#9aa6b2'; ctx.lineWidth = 3;
    const coilH = 14 - squish * 8;
    for (const cx of [sx + 12, sx + s.w - 12]) {
      ctx.beginPath();
      for (let i = 0; i <= 3; i++) { const yy = sy + 14 - (i / 3) * coilH; ctx.lineTo(cx + (i % 2 ? 5 : -5), yy); }
      ctx.stroke();
    }
    // pad
    const padY = sy + 2 + squish * 6;
    Util.roundRect(ctx, sx, padY, s.w, 10, 5); ctx.fillStyle = '#ff5d8f'; ctx.fill();
    Util.roundRect(ctx, sx + 3, padY + 2, s.w - 6, 3, 2); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
    ctx.restore();
  }

  _renderGoal(ctx) {
    const lv = this.level; if (!lv) return;
    const lit = this.lou && (this.lou.cx >= lv.goalX - 700);
    Sprites.eiffel(ctx, lv.goalX - this.cam.x, GY - this.cam.y, 300, this.t, lit);
  }

  _renderPigeons(ctx) {
    for (const p of this.pigeons) {
      const x = p.x - this.cam.x, y = p.y - this.cam.y;
      if (x < -20 || x > W + 20) continue;
      Sprites.pigeon(ctx, x, y, p.t);
    }
  }
  _renderCrowd(ctx) {
    // distant onlookers, parallax-ish on the ground line
    for (const s of this.crowd) {
      const x = s.x - this.cam.x * 0.85;
      if (x < -30 || x > W + 30) continue;
      Sprites.student(ctx, x, GY - this.cam.y * 0.85, s.hue, this.t + (s.watch ? 4 : 0));
      if (s.watch && Math.random() < 0.01) this.fx.dissolve(s.x, GY - 60, '📱');
    }
  }

  _renderBarks(ctx) {
    for (const b of this.barks) {
      if (!b.target) continue;
      const a = Util.clamp(b.life / b.maxLife, 0, 1);
      const x = b.target.cx - this.cam.x;
      const y = b.target.y - this.cam.y - 14;
      ctx.save(); ctx.globalAlpha = a;
      ctx.font = '800 15px Nunito, sans-serif'; ctx.textAlign = 'center';
      const w = ctx.measureText(b.text).width + 18;
      Util.roundRect(ctx, x - w / 2, y - 22, w, 22, 11);
      ctx.fillStyle = b.who === 'lou' ? '#ff5d8f' : '#4aa3ff'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 6); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(b.text, x, y - 6);
      ctx.restore();
    }
  }

  _renderProps(ctx) {
    if (!this.level.props) return;
    for (const p of this.level.props) {
      const x = p.x - this.cam.x, y = p.y - this.cam.y;
      if (x > W + 100 || x < -100) continue;
      this._drawProp(ctx, p.type, x, y);
    }
  }

  _drawProp(ctx, type, x, y) {
    ctx.save();
    switch (type) {
      case 'locker':
        ctx.fillStyle = '#5a7a8c'; ctx.fillRect(x, y - 110, 50, 110);
        ctx.fillStyle = '#48646f'; ctx.fillRect(x + 3, y - 107, 44, 50); ctx.fillRect(x + 3, y - 54, 44, 50);
        ctx.fillStyle = '#cdd9df'; ctx.fillRect(x + 38, y - 80, 4, 8); ctx.fillRect(x + 38, y - 28, 4, 8); break;
      case 'vending':
        ctx.fillStyle = '#c0392b'; ctx.fillRect(x, y - 120, 60, 120);
        ctx.fillStyle = '#2c3e50'; ctx.fillRect(x + 8, y - 112, 30, 70);
        ctx.fillStyle = '#f1c40f'; ctx.fillRect(x + 42, y - 100, 12, 40); break;
      case 'bike':
        ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x + 12, y - 12, 12, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(x + 40, y - 12, 12, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 12, y - 12); ctx.lineTo(x + 26, y - 12); ctx.lineTo(x + 40, y - 12);
        ctx.lineTo(x + 28, y - 34); ctx.lineTo(x + 18, y - 34); ctx.stroke(); break;
      case 'umbrella':
        ctx.strokeStyle = '#7f8c8d'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 90); ctx.stroke();
        ctx.fillStyle = '#e74c3c'; ctx.beginPath(); ctx.moveTo(x - 45, y - 88); ctx.quadraticCurveTo(x, y - 130, x + 45, y - 88); ctx.closePath(); ctx.fill(); break;
      case 'towel':
        ctx.fillStyle = '#1abc9c'; ctx.fillRect(x - 30, y - 8, 80, 8);
        ctx.fillStyle = '#16a085'; ctx.fillRect(x - 30, y - 8, 80, 3); break;
      case 'sandcastle':
        ctx.fillStyle = '#e0c068'; ctx.fillRect(x, y - 30, 40, 30);
        ctx.fillRect(x - 6, y - 22, 12, 22); ctx.fillRect(x + 34, y - 22, 12, 22);
        ctx.beginPath(); ctx.moveTo(x + 16, y - 30); ctx.lineTo(x + 24, y - 30); ctx.lineTo(x + 20, y - 42); ctx.fill(); break;
      case 'laundry':
        for (let k = 0; k < 4; k++) { ctx.fillStyle = ['#ff9ec4', '#9fd0ff', '#ffe39c', '#c9b6ff'][k % 4]; ctx.fillRect(x + (k % 2) * 4, y - 22 * (k + 1), 50 - k * 3, 20); } break;
      case 'iron':
        ctx.fillStyle = '#34495e'; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 40, y - 6); ctx.lineTo(x + 28, y - 22); ctx.lineTo(x, y - 22); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#7f8c8d'; ctx.fillRect(x + 6, y - 34, 20, 10); break;
      case 'notif':
        ctx.globalAlpha = 0.85; Util.roundRect(ctx, x, y, 130, 44, 10); ctx.fillStyle = 'rgba(120,90,200,0.5)'; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '700 14px Nunito'; ctx.textAlign = 'left'; ctx.fillText('Elias', x + 12, y + 18);
        ctx.font = '500 12px Nunito'; ctx.fillText('miss u 🥺', x + 12, y + 34); break;
      case 'train':
        ctx.fillStyle = '#34495e'; Util.roundRect(ctx, x, y - 80, 220, 80, 12); ctx.fill();
        ctx.fillStyle = '#5dade2'; for (let k = 0; k < 5; k++) { Util.roundRect(ctx, x + 14 + k * 42, y - 64, 30, 26, 5); ctx.fill(); }
        ctx.fillStyle = '#2c3e50'; ctx.fillRect(x, y - 6, 220, 6); break;
      case 'metro':
        ctx.fillStyle = '#1f7a3d'; ctx.fillRect(x, y - 70, 8, 70); ctx.fillRect(x + 60, y - 70, 8, 70);
        ctx.fillStyle = '#f1c40f'; ctx.fillRect(x - 6, y - 78, 80, 12);
        ctx.fillStyle = '#1f7a3d'; ctx.font = '800 14px Nunito'; ctx.textAlign = 'center'; ctx.fillText('MÉTRO', x + 34, y - 30); break;
      case 'lamp':
        ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 100); ctx.stroke();
        ctx.fillStyle = 'rgba(255,224,150,0.9)'; ctx.beginPath(); ctx.arc(x, y - 104, 8, 0, Math.PI * 2); ctx.fill();
        const g = ctx.createRadialGradient(x, y - 104, 2, x, y - 104, 60);
        g.addColorStop(0, 'rgba(255,224,150,0.4)'); g.addColorStop(1, 'rgba(255,224,150,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 104, 60, 0, Math.PI * 2); ctx.fill(); break;
    }
    ctx.restore();
  }

  // ---- HUD -----------------------------------------------------------
  _renderHUD(ctx) {
    if (this.state === STATE.ENDING) return;
    const lv = this.level; if (!lv) return;
    ctx.save();
    ctx.font = '800 16px Nunito, sans-serif'; ctx.textAlign = 'left';
    const label = `${lv.meta.world} · ${lv.meta.title}`;
    const tw = ctx.measureText(label).width;
    Util.roundRect(ctx, 16, 16, tw + 28, 30, 15); ctx.fillStyle = 'rgba(30,20,40,0.45)'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(label, 30, 36);

    // minimal streamer "LIVE" indicator when things are calm
    const calm = this.lou && !this.lou.lostState && this.pressure < 0.25 && this.overloveTimer <= 0;
    if (calm) {
      const ly = 52;
      Util.roundRect(ctx, 16, ly, 116, 22, 11); ctx.fillStyle = 'rgba(30,20,40,0.45)'; ctx.fill();
      const pulse = 0.5 + Math.sin(this.t * 5) * 0.5;
      ctx.fillStyle = `rgba(255,60,90,${0.6 + pulse * 0.4})`; ctx.beginPath(); ctx.arc(30, ly + 11, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '800 11px Nunito'; ctx.fillText('LIVE', 40, ly + 15);
      const viewers = 1300 + Math.floor(Math.sin(this.t * 0.7) * 120 + this.lou.cx * 0.02);
      ctx.font = '700 11px Nunito'; ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText('👁 ' + viewers.toLocaleString(), 74, ly + 15);
    }

    // progress to Paris
    const barW = 240, barX = (W - barW) / 2, barY = 22;
    Util.roundRect(ctx, barX, barY, barW, 8, 4); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill();
    const prog = this.lou ? Util.clamp(this.lou.cx / lv.goalX, 0, 1) : 0;
    Util.roundRect(ctx, barX, barY, barW * prog, 8, 4); ctx.fillStyle = '#ff5d8f'; ctx.fill();
    ctx.fillStyle = '#ffe6a0'; ctx.font = '12px serif'; ctx.fillText('🗼', barX + barW - 2, barY + 8);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(barX + barW * prog, barY + 4, 5, 0, Math.PI * 2); ctx.fill();

    // emotional pressure meter (under progress)
    const pm = this.overloveTimer > 0 ? 1 : this.pressure;
    Util.roundRect(ctx, barX, barY + 14, barW, 6, 3); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill();
    const pcol = this.overloveTimer > 0 ? '#ff3c78' : `rgb(${120 + pm * 135},${90 - pm * 60},${160 - pm * 60})`;
    Util.roundRect(ctx, barX, barY + 14, barW * pm, 6, 3); ctx.fillStyle = pcol; ctx.fill();
    ctx.font = '700 10px Nunito'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(this.overloveTimer > 0 ? 'OVERLOVE 💘' : 'emotional pressure', barX + barW / 2, barY + 33);

    // right side: chicken timer OR cooldown pills + counters
    const lou = this.lou;
    if (lou && lou.invincible) {
      const cw = 120, cx = W - cw - 16, cy = 18;
      Util.roundRect(ctx, cx, cy, cw, 24, 12); ctx.fillStyle = 'rgba(255,209,102,0.9)'; ctx.fill();
      ctx.fillStyle = '#b9760f'; Util.roundRect(ctx, cx + 2, cy + 2, (cw - 4) * (lou.invTimer / 6.5), 20, 10); ctx.fill();
      ctx.fillStyle = '#5c3a06'; ctx.font = '800 13px Nunito'; ctx.textAlign = 'center'; ctx.fillText('🍗 FAVORITE!', cx + cw / 2, cy + 17);
    } else if (lou) {
      // banana cooldown ring + dash pip
      this._cooldownPill(ctx, W - 150, 18, 70, '🍌', 1 - lou.bananaCd / PHYS.BANANA_CD, '#ffd23f');
      this._cooldownPill(ctx, W - 74, 18, 58, '⚡', 1 - lou.dashCd / PHYS.DASH_CD, '#bfe3ff');
      ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '700 13px Nunito';
      ctx.fillText(`singe x${this.stats.catches}   🥐 ${this.stats.collect}`, W - 16, 60);
    }

    // controls hint
    if (this.t < 11 && this.state === STATE.PLAY) {
      ctx.globalAlpha = Util.clamp(11 - this.t, 0, 1);
      ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.font = '600 13px Nunito';
      ctx.fillText('← → move · ↑/space jump (×2 = double) · J banana · K/shift dash · L second-degree · M mute · Esc pause', 18, H - 16);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  _cooldownPill(ctx, x, y, w, icon, frac, color) {
    frac = Util.clamp(frac, 0, 1);
    Util.roundRect(ctx, x, y, w, 24, 12); ctx.fillStyle = 'rgba(30,20,40,0.5)'; ctx.fill();
    Util.roundRect(ctx, x + 2, y + 2, (w - 4) * frac, 20, 10); ctx.fillStyle = color; ctx.fill();
    ctx.fillStyle = frac >= 1 ? '#fff' : 'rgba(255,255,255,0.6)'; ctx.font = '700 13px Nunito'; ctx.textAlign = 'center';
    ctx.fillText(icon + (frac >= 1 ? ' ready' : ''), x + w / 2, y + 17);
  }

  _renderLostPrompt(ctx) {
    const lou = this.lou;
    const cx = W / 2, y = H * 0.7;
    // prompt
    ctx.save();
    ctx.textAlign = 'center';
    const blink = 0.6 + Math.sin(this.t * 8) * 0.4;
    ctx.font = '900 26px Nunito, sans-serif';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(40,20,50,0.6)';
    ctx.strokeText('MASH any key to shake off! 🐒', cx, y - 18);
    ctx.fillStyle = `rgba(255,209,102,${blink})`;
    ctx.fillText('MASH any key to shake off! 🐒', cx, y - 18);
    // recovery meter
    const w = 280, x = cx - w / 2;
    Util.roundRect(ctx, x, y, w, 16, 8); ctx.fillStyle = 'rgba(20,12,30,0.6)'; ctx.fill();
    Util.roundRect(ctx, x + 2, y + 2, (w - 4) * Util.clamp(lou.recovery, 0, 1), 12, 6);
    ctx.fillStyle = '#ff5d8f'; ctx.fill();
    ctx.restore();
  }

  _renderChoice(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,12,30,0.4)'; ctx.fillRect(0, H - 60, W, 60);
    ctx.textAlign = 'center'; ctx.font = '800 18px Nunito';
    ctx.fillStyle = '#ff5d8f'; ctx.fillText('[1 / ←] wait for him', W * 0.3, H - 26);
    ctx.fillStyle = '#ffd166'; ctx.fillText('[2 / → / enter] keep running to Paris', W * 0.7, H - 26);
    ctx.restore();
  }

  _renderPopups(ctx) {
    for (const p of this.popups) {
      if (!p.screen) continue;
      const a = Util.clamp(p.life / p.maxLife, 0, 1);
      const pop = Util.clamp((p.maxLife - p.life) * 6, 0, 1);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.scale(0.7 + pop * 0.3, 0.7 + pop * 0.3);
      ctx.textAlign = 'center'; ctx.font = `900 ${p.size}px Nunito, system-ui, sans-serif`;
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(40,20,50,0.6)'; ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color; ctx.fillText(p.text, 0, 0); ctx.restore();
    }
  }

  _renderPaused(ctx) {
    ctx.fillStyle = 'rgba(20,12,30,0.6)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '900 48px Nunito, sans-serif';
    ctx.fillText('paused', W / 2, H / 2 - 10);
    ctx.font = '600 18px Nunito'; ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('Esc / Enter to resume      R to restart level', W / 2, H / 2 + 28);
  }

  _renderEnding(ctx) {
    const d = this.endingData;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(20,12,30,0.5)'); g.addColorStop(1, 'rgba(20,12,30,0.85)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.fillStyle = d.color; ctx.font = '900 40px Nunito, sans-serif';
    ctx.fillText(d.title, W / 2, 90);
    if (!this.dialogue) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = '700 20px Nunito'; ctx.fillText('fin.', W / 2, H / 2);
      if (Math.sin(this.t * 3) > 0) { ctx.font = '600 16px Nunito'; ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillText('press Enter / R for the title screen', W / 2, H / 2 + 40); }
      ctx.font = '500 13px Nunito'; ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillText(`singe x${this.stats.catches} · bananas ${this.stats.bananas} · jokes ${this.stats.jokes} · kindness ${this.stats.kindness} · keepsakes ${this.stats.collect}`, W / 2, H - 30);
    }
  }

  _renderTitle(ctx) {
    Backgrounds.draw(ctx, 'paris', { x: 0, y: 0 }, this.t);
    Backgrounds.overlay(ctx, 'paris', { x: 0, y: 0 }, this.t);
    this.fx.render(ctx, { x: 0, y: 0 });
    Sprites.eiffel(ctx, W * 0.78, GY, 320, this.t, true);
    Sprites.shadow(ctx, W * 0.34, GY, 16, 0.25);
    Sprites.shadow(ctx, W * 0.20, GY, 18, 0.25);
    Sprites.lou(ctx, W * 0.34, GY, 1, 'run', this.t, { runPhase: this.t * 9, vx: 200 });
    Sprites.elias(ctx, W * 0.20, GY, 1, 'reach', this.t, { runPhase: this.t * 8 });
    if (Math.random() < 0.1) this.fx.hearts(W * 0.22, GY - 70, 1);

    ctx.textAlign = 'center';
    ctx.save(); ctx.translate(W / 2, 150); ctx.rotate(Math.sin(this.t * 1.5) * 0.02);
    ctx.font = '900 58px Nunito, system-ui, sans-serif'; ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(40,20,50,0.55)';
    ctx.strokeText('WHY YOU CALL ME', 0, 0); ctx.fillStyle = '#fff'; ctx.fillText('WHY YOU CALL ME', 0, 0);
    ctx.font = '900 92px Nunito, sans-serif'; ctx.strokeText('SINGE', 0, 76);
    const g = ctx.createLinearGradient(-150, 40, 150, 100); g.addColorStop(0, '#ffd166'); g.addColorStop(1, '#ff5d8f');
    ctx.fillStyle = g; ctx.fillText('SINGE', 0, 76); ctx.restore();

    ctx.font = '600 18px Nunito'; ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('a love story told at 200%  ·  run to Paris', W / 2, 270);
    if (Math.sin(this.t * 3) > 0) { ctx.font = '800 24px Nunito'; ctx.fillStyle = '#fff'; ctx.fillText('▶  press ENTER to run', W / 2, 330); }
    ctx.font = '500 13px Nunito'; ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('← → move · ↑/space jump (double!) · J banana · K dash · L second-degree · M mute', W / 2, H - 24);
  }
}
