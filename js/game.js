/* =========================================================================
   game.js — the Game: state machine, camera, world rendering, backgrounds,
   HUD, and all the mechanics (chase, singe, chicken, emoji, goal, endings).
   ========================================================================= */
'use strict';

const W = 960, H = 540;

const STATE = {
  TITLE: 'title', INTRO: 'intro', PLAY: 'play',
  GOAL: 'goal', ENDING: 'ending', PAUSED: 'paused',
};

class Game {
  constructor(ctx) {
    this.ctx = ctx;
    this.t = 0;
    this.fx = new Particles();
    this.cam = { x: 0, y: 0 };
    this.shake = 0;
    this.flash = 0;          // white/black flash 0..1
    this.popups = [];
    this.dialogue = null;
    this.state = STATE.TITLE;
    this.levelIndex = 0;
    this.stats = { catches: 0, chickens: 0 };
    this.titleHearts = 0;
    this.goalSeq = null;
    window.GAME = this;
  }

  // ---- popups (big animated voiceover text) --------------------------
  popup(text, opts = {}) {
    this.popups.push(Object.assign({
      text, x: W / 2, y: H * 0.32, life: opts.life || 2.2, maxLife: opts.life || 2.2,
      color: '#fff', size: 46, vy: -20, screen: true,
    }, opts));
  }

  setMood(m) { Audio2.setMood(m); }

  // ====================================================================
  loadLevel(i) {
    const lv = LEVELS[i];
    this.levelIndex = i;
    this.level = lv;
    this.solids = lv.solids;
    this.lou = new Lou(lv.spawn.x, lv.spawn.y);
    this.lastSafe = { x: lv.spawn.x, y: lv.spawn.y };
    this.chickens = lv.chickens.map(c => new Chicken(c.x, c.y));
    this.emojis = lv.emojis.map(e => new EmojiHazard(e.x, e.y, e));
    this.elias = lv.chase.enabled
      ? new Elias(lv.chase.startX, GY - 78, { speed: lv.chase.speed })
      : null;
    this.cam.x = 0; this.cam.y = 0;
    this.goalSeq = null;
    this.fx.list.length = 0;
    this.popups.length = 0;

    // intro dialogue
    this.state = STATE.INTRO;
    this.dialogue = new Dialogue(lv.intro, () => {
      this.dialogue = null;
      this.state = STATE.PLAY;
      this.popup(`WORLD ${lv.meta.world}`, { size: 38, life: 1.6, color: '#fff' });
      this.popup2 = null;
    });
    this.setMood('level');
  }

  startGame() {
    this.stats = { catches: 0, chickens: 0 };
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

    // global mute
    if (Input.consume('mute')) Audio2.toggleMute();

    switch (this.state) {
      case STATE.TITLE: this._updateTitle(dt); break;
      case STATE.INTRO: if (this.dialogue) this.dialogue.update(dt); break;
      case STATE.PLAY: this._updatePlay(dt); break;
      case STATE.GOAL: this._updateGoal(dt); break;
      case STATE.PAUSED: this._updatePaused(dt); break;
      case STATE.ENDING: this._updateEnding(dt); break;
    }
    Input.endFrame();
  }

  _updatePopups(dt) {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.y += p.vy * dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
  }

  // ---- TITLE ---------------------------------------------------------
  _updateTitle(dt) {
    this.titleHearts -= dt;
    if (this.titleHearts <= 0) {
      this.titleHearts = 0.5;
      this.fx.hearts(Util.rand(W * 0.2, W * 0.8), H + 10, 1);
    }
    if (Input.consume('confirm') || Input.consume('jump')) {
      Audio2.unlock();
      Audio2.sfx('select');
      this.startGame();
    }
  }

  // ---- PLAY ----------------------------------------------------------
  _updatePlay(dt) {
    if (Input.consume('pause')) { this.state = STATE.PAUSED; return; }
    if (Input.consume('restart')) { this.loadLevel(this.levelIndex); return; }

    const lou = this.lou;
    lou.update(dt, this.solids, true);

    // track last safe spot
    if (lou.onGround && lou.y < GY + 10) this.lastSafe = { x: lou.x, y: lou.y - 4 };

    // pit / fall death -> respawn
    if (lou.y > GY + 240) {
      lou.x = this.lastSafe.x; lou.y = this.lastSafe.y;
      lou.vx = 0; lou.vy = 0; lou.singeTimer = 0;
      this.flash = 0.6; this.shake = 8;
      this.fx.poof(lou.cx, lou.y + lou.h, '#cdbfff');
      Audio2.sfx('hit');
    }

    // Elias chase
    if (this.elias) {
      this.elias.update(dt, this.solids, lou, (e) => this._throwEmoji(e));
      // catch?
      if (Util.aabb(lou, this.elias) && this.elias.catchCooldown <= 0) {
        if (lou.invincible) {
          // chicken aura repels Elias dramatically
          this.elias.x -= this.elias.dir * 80;
          this.elias.vy = -360;
          this.elias.catchCooldown = 0.6;
          this.fx.hearts(this.elias.cx, this.elias.y + 20, 5);
          this.fx.sparkle(this.elias.cx, this.elias.y + 20, 6);
        } else if (lou.becomeSinge()) {
          this.stats.catches++;
          this.elias.x -= this.elias.dir * 210;  // shove him back so Lou can recover
          this.elias.vy = -260;
          this.elias.catchCooldown = 1.8;
          this.shake = 10;
          Audio2.sfx('singe');
          this.popup('NOW YOU ARE MY SINGE', { size: 40, color: '#ffd166', life: 2.0 });
          this.fx.poof(lou.cx, lou.y + lou.h / 2, '#9a6a3f');
        }
      }
    }

    // chickens
    for (const c of this.chickens) {
      if (c.taken) continue;
      c.update(dt);
      if (Util.aabb(lou, c)) {
        c.taken = true;
        this.stats.chickens++;
        lou.giveChicken();
        Audio2.sfx('pickup');
        this.popup('Chicken, MY FAVORITE!!', { size: 42, color: '#ffd166', life: 2.0 });
        this.fx.dust(c.x + c.w / 2, c.y + c.h / 2, 16, '#ffe6a7');
        this.fx.sparkle(c.x + c.w / 2, c.y + c.h / 2, 10);
      }
    }

    // emoji hazards / projectiles
    for (let i = this.emojis.length - 1; i >= 0; i--) {
      const em = this.emojis[i];
      em.update(dt);
      if (em.dead) { this.emojis.splice(i, 1); continue; }
      if (Util.aabb(lou, em)) {
        if (lou.invincible) {
          // smash through
          this.fx.poof(em.x + em.w / 2, em.y + em.h / 2, '#9fd0ff');
          this.fx.dissolve(em.x + em.w / 2, em.y, em.text || em.kind || '💔');
          Audio2.sfx('select');
          this.emojis.splice(i, 1);
          continue;
        } else if (lou.hurtByEmoji()) {
          Audio2.sfx('hit');
          this.shake = 6;
          this.fx.dissolve(lou.cx, lou.y, em.kind || '😖');
          if (em.projectile) { this.emojis.splice(i, 1); continue; }
        }
      }
    }

    // camera
    this._followCamera(dt);

    // mood
    if (lou.invincible) this.setMood('chicken');
    else if (this.elias && Util.dist(lou, this.elias) < 360) this.setMood('chase');
    else this.setMood('level');

    // goal reached
    if (lou.cx >= this.level.goalX) this._startGoal();
  }

  _throwEmoji(elias) {
    const lou = this.lou;
    const kind = Util.pick(['❤️', '😭', '🥺', '😘', '😔']);
    const dir = lou.cx >= elias.cx ? 1 : -1;
    const e = new EmojiHazard(elias.cx, elias.y + 10, {
      kind, w: 42, h: 42, projectile: true,
      vx: dir * Util.rand(180, 260), vy: -Util.rand(40, 120), g: 320, life: 4,
    });
    this.emojis.push(e);
    this.fx.sparkle(elias.cx, elias.y + 10, 4, '#bfe3ff');
  }

  _followCamera(dt) {
    const lou = this.lou;
    const look = lou.dir * 90;
    let tx = lou.cx - W / 2 + look;
    tx = Util.clamp(tx, 0, Math.max(0, this.level.worldEndX - W));
    this.cam.x = Util.approach(this.cam.x, tx, Math.min(1, 6 * dt));
    // vertical follow when high up
    const targetY = Util.clamp((lou.y + lou.h) - H * 0.72, -60, 0);
    this.cam.y = Util.approach(this.cam.y, targetY, Math.min(1, 5 * dt));
  }

  // ---- GOAL CUTSCENE -------------------------------------------------
  _startGoal() {
    const lv = this.level;
    this.lou.x = lv.goalX - 70;
    this.lou.vx = 0; this.lou.invTimer = 0;
    Audio2.sfx('goal');
    this.setMood('level');
    this.fx.hearts(lv.goalX - this.cam.x, GY - 200, 0); // (no-op safe)
    // Elias starts off-screen left of the tower, runs in "a half second too late"
    if (this.elias) { this.elias.x = lv.goalX - 520; this.elias.y = GY - this.elias.h; this.elias.vy = 0; this.elias.active = true; }
    this.state = STATE.GOAL;
    this.goalSeq = { phase: 'arrive', timer: 0 };
  }

  _updateGoal(dt) {
    const lv = this.level;
    const seq = this.goalSeq;
    seq.timer += dt;
    this.lou.update(dt, this.solids, false);
    this.lou.t += 0; // anim continues via update
    // tower beacon sparkles
    if (Math.random() < 0.3) this.fx.sparkle(lv.goalX - this.cam.x + Util.rand(-40, 40), GY - Util.rand(180, 300), 2);
    this._followCamera(dt);

    if (seq.phase === 'arrive') {
      // Elias sprints to just behind the tower, then stops, too late
      if (this.elias) {
        const target = lv.goalX - 120;
        this.elias.x = Util.approach(this.elias.x, target, Math.min(1, 3 * dt));
        this.elias.state = 'run'; this.elias.dir = 1; this.elias.t += dt;
        if (Math.abs(this.elias.x - target) < 6) { this.elias.state = 'dramatic'; }
      }
      if (seq.timer > 1.4) {
        seq.phase = 'line';
        this.dialogue = new Dialogue([
          { who: 'elias', text: lv.outro.line },
        ], () => {
          this.dialogue = null;
          seq.phase = 'done';
          seq.timer = 0;
        });
        Audio2.sfx('cringe');
        this.fx.hearts(this.elias.cx - this.cam.x, this.elias.y - this.cam.y, 10);
      }
    } else if (seq.phase === 'line') {
      if (this.dialogue) this.dialogue.update(dt);
    } else if (seq.phase === 'done') {
      if (seq.timer > 0.6) {
        if (lv.isFinal) this._startEnding();
        else this.loadLevel(this.levelIndex + 1);
      }
    }
  }

  // ---- ENDING --------------------------------------------------------
  _startEnding() {
    this.setMood('ending');
    let type;
    if (this.stats.catches === 0) type = 'paris';
    else if (this.stats.catches >= 6) type = 'singe';
    else type = 'true';
    this.endingType = type;
    this.state = STATE.ENDING;
    this.endingT = 0;

    const data = {
      paris: {
        title: 'PARIS ESCAPE ENDING',
        lines: [
          { who: 'narrator', text: 'Lou steps onto the platform. Alone. Free. The tower glows just for her.' },
          { who: 'lou', text: 'Croissant. Peace. Finally.' },
          { who: 'narrator', text: 'Somewhere, a phone buzzes 41 times. She lets it.' },
        ],
        color: '#ff9ec4',
      },
      true: {
        title: 'TRUE ENDING — “maybe a little less”',
        lines: [
          { who: 'lou', text: 'Elias. I like you. I do. You just love at, like, 200%.' },
          { who: 'elias', text: 'I can do 180%?' },
          { who: 'lou', text: '…we will work on it. Croissant?' },
          { who: 'elias', text: 'I packed two. In a jar.' },
          { who: 'narrator', text: 'They watch the tower together. He does not fold anything. Progress.' },
        ],
        color: '#ffd166',
      },
      singe: {
        title: 'SINGE ENDING',
        lines: [
          { who: 'elias', text: 'NOW YOU ARE MY SINGE. Forever. I will fold your little banana peels.' },
          { who: 'narrator', text: 'Lou, now permanently a small dramatic monkey, sighs in fluent ook.' },
          { who: 'lou', text: 'ook. (it was a joke, Elias.)' },
        ],
        color: '#9a6a3f',
      },
    }[type];

    this.endingData = data;
    this.dialogue = new Dialogue(data.lines, () => { this.dialogue = null; });
  }

  _updateEnding(dt) {
    this.endingT += dt;
    if (this.dialogue) this.dialogue.update(dt);
    if (Math.random() < 0.2) this.fx.hearts(Util.rand(0, W), H + 10, 1);
    if (!this.dialogue && Input.consume('restart')) { this.state = STATE.TITLE; }
    if (!this.dialogue && (Input.consume('confirm'))) { this.state = STATE.TITLE; }
  }

  // ---- PAUSED --------------------------------------------------------
  _updatePaused(dt) {
    if (Input.consume('pause') || Input.consume('confirm')) this.state = STATE.PLAY;
    if (Input.consume('restart')) { this.loadLevel(this.levelIndex); }
  }

  // ====================================================================
  // RENDER
  // ====================================================================
  render() {
    const ctx = this.ctx;
    ctx.save();
    // screen shake
    if (this.shake > 0) ctx.translate(Util.rand(-this.shake, this.shake), Util.rand(-this.shake, this.shake));

    if (this.state === STATE.TITLE) { this._renderTitle(ctx); ctx.restore(); this._renderFlash(ctx); return; }

    const theme = this.level ? this.level.theme : 'campus';
    Backgrounds.draw(ctx, theme, this.cam, this.t);

    // world objects
    this._renderProps(ctx);
    this._renderSolids(ctx, theme);
    for (const c of this.chickens) c.render(ctx, this.cam);
    for (const em of this.emojis) em.render(ctx, this.cam);
    this._renderGoal(ctx);
    if (this.elias) this.elias.render(ctx, this.cam);
    if (this.lou) this.lou.render(ctx, this.cam);
    this.fx.render(ctx, this.cam);

    // weather overlay (paris rain, caverns glow, etc)
    Backgrounds.overlay(ctx, theme, this.cam, this.t);

    ctx.restore(); // end shake

    // HUD + screen-space popups + dialogue
    this._renderHUD(ctx);
    this._renderPopups(ctx);
    if (this.dialogue) this.dialogue.render(ctx, W, H);
    if (this.state === STATE.PAUSED) this._renderPaused(ctx);
    if (this.state === STATE.ENDING) this._renderEnding(ctx);

    this._renderFlash(ctx);
  }

  _renderFlash(ctx) {
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.flash * 0.8})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  _renderSolids(ctx, theme) {
    const pal = Backgrounds.groundPalette(theme);
    for (const s of this.solids) {
      const sx = s.x - this.cam.x, sy = s.y - this.cam.y;
      if (sx > W || sx + s.w < 0) continue;
      const isGround = s.h > 60;
      // body
      Util.roundRect(ctx, sx, sy, s.w, s.h, isGround ? 0 : 8);
      ctx.fillStyle = pal.body;
      ctx.fill();
      // top cap
      ctx.fillStyle = pal.top;
      Util.roundRect(ctx, sx, sy, s.w, isGround ? 12 : 8, isGround ? 0 : 8);
      ctx.fill();
      // subtle edge highlight
      ctx.fillStyle = pal.edge;
      ctx.fillRect(sx, sy + (isGround ? 12 : 8), s.w, 2);
    }
  }

  _renderGoal(ctx) {
    if (!this.level) return;
    const lv = this.level;
    const lit = this.lou && (this.lou.cx >= lv.goalX - 600);
    Sprites.eiffel(ctx, lv.goalX - this.cam.x, GY - this.cam.y, 300, this.t, lit);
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
        ctx.fillStyle = '#48646f'; ctx.fillRect(x + 3, y - 107, 44, 50);
        ctx.fillRect(x + 3, y - 54, 44, 50);
        ctx.fillStyle = '#cdd9df'; ctx.fillRect(x + 38, y - 80, 4, 8); ctx.fillRect(x + 38, y - 28, 4, 8);
        break;
      case 'vending':
        ctx.fillStyle = '#c0392b'; ctx.fillRect(x, y - 120, 60, 120);
        ctx.fillStyle = '#2c3e50'; ctx.fillRect(x + 8, y - 112, 30, 70);
        ctx.fillStyle = '#f1c40f'; ctx.fillRect(x + 42, y - 100, 12, 40);
        break;
      case 'bike':
        ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x + 12, y - 12, 12, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(x + 40, y - 12, 12, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 12, y - 12); ctx.lineTo(x + 26, y - 12); ctx.lineTo(x + 40, y - 12);
        ctx.lineTo(x + 28, y - 34); ctx.lineTo(x + 18, y - 34); ctx.stroke();
        break;
      case 'umbrella':
        ctx.strokeStyle = '#7f8c8d'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 90); ctx.stroke();
        ctx.fillStyle = '#e74c3c';
        ctx.beginPath(); ctx.moveTo(x - 45, y - 88); ctx.quadraticCurveTo(x, y - 130, x + 45, y - 88); ctx.closePath(); ctx.fill();
        break;
      case 'towel':
        ctx.fillStyle = '#1abc9c'; ctx.fillRect(x - 30, y - 8, 80, 8);
        ctx.fillStyle = '#16a085'; ctx.fillRect(x - 30, y - 8, 80, 3);
        break;
      case 'sandcastle':
        ctx.fillStyle = '#e0c068'; ctx.fillRect(x, y - 30, 40, 30);
        ctx.fillRect(x - 6, y - 22, 12, 22); ctx.fillRect(x + 34, y - 22, 12, 22);
        ctx.beginPath(); ctx.moveTo(x + 16, y - 30); ctx.lineTo(x + 24, y - 30); ctx.lineTo(x + 20, y - 42); ctx.fill();
        break;
      case 'laundry':
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = Util.pick(['#ff9ec4', '#9fd0ff', '#ffe39c', '#c9b6ff']);
          ctx.fillRect(x + (k % 2) * 4, y - 22 * (k + 1), 50 - k * 3, 20);
        }
        break;
      case 'iron':
        ctx.fillStyle = '#34495e';
        ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 40, y - 6); ctx.lineTo(x + 28, y - 22); ctx.lineTo(x, y - 22); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#7f8c8d'; ctx.fillRect(x + 6, y - 34, 20, 10);
        break;
      case 'notif':
        ctx.globalAlpha = 0.85;
        Util.roundRect(ctx, x, y, 130, 44, 10); ctx.fillStyle = 'rgba(120,90,200,0.5)'; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '700 14px Nunito, sans-serif'; ctx.textAlign = 'left';
        ctx.fillText('Elias', x + 12, y + 18); ctx.font = '500 12px Nunito';
        ctx.fillText('miss u 🥺', x + 12, y + 34);
        break;
      case 'train':
        ctx.fillStyle = '#34495e'; Util.roundRect(ctx, x, y - 80, 220, 80, 12); ctx.fill();
        ctx.fillStyle = '#5dade2';
        for (let k = 0; k < 5; k++) Util.roundRect(ctx, x + 14 + k * 42, y - 64, 30, 26, 5), ctx.fill();
        ctx.fillStyle = '#2c3e50'; ctx.fillRect(x, y - 6, 220, 6);
        break;
      case 'metro':
        ctx.fillStyle = '#1f7a3d'; ctx.fillRect(x, y - 70, 8, 70); ctx.fillRect(x + 60, y - 70, 8, 70);
        ctx.fillStyle = '#f1c40f'; ctx.fillRect(x - 6, y - 78, 80, 12);
        ctx.fillStyle = '#1f7a3d'; ctx.font = '800 14px Nunito'; ctx.textAlign = 'center';
        ctx.fillText('MÉTRO', x + 34, y - 30);
        break;
      case 'lamp':
        ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 100); ctx.stroke();
        ctx.fillStyle = 'rgba(255,224,150,0.9)';
        ctx.beginPath(); ctx.arc(x, y - 104, 8, 0, Math.PI * 2); ctx.fill();
        const g = ctx.createRadialGradient(x, y - 104, 2, x, y - 104, 60);
        g.addColorStop(0, 'rgba(255,224,150,0.4)'); g.addColorStop(1, 'rgba(255,224,150,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 104, 60, 0, Math.PI * 2); ctx.fill();
        break;
    }
    ctx.restore();
  }

  // ---- HUD -----------------------------------------------------------
  _renderHUD(ctx) {
    if (this.state === STATE.ENDING) return;
    const lv = this.level;
    if (!lv) return;
    ctx.save();
    // world pill (top-left)
    ctx.font = '800 16px Nunito, sans-serif'; ctx.textAlign = 'left';
    const label = `${lv.meta.world}-  ${lv.meta.title}`;
    const tw = ctx.measureText(label).width;
    Util.roundRect(ctx, 16, 16, tw + 28, 30, 15); ctx.fillStyle = 'rgba(30,20,40,0.45)'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(label, 30, 36);

    // progress-to-Paris bar (top-center)
    const barW = 240, barX = (W - barW) / 2, barY = 22;
    Util.roundRect(ctx, barX, barY, barW, 8, 4); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill();
    const prog = this.lou ? Util.clamp(this.lou.cx / lv.goalX, 0, 1) : 0;
    Util.roundRect(ctx, barX, barY, barW * prog, 8, 4); ctx.fillStyle = '#ff5d8f'; ctx.fill();
    // eiffel marker
    ctx.fillStyle = '#ffe6a0'; ctx.font = '12px serif';
    ctx.fillText('🗼', barX + barW - 2, barY + 8);
    // lou marker dot
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(barX + barW * prog, barY + 4, 5, 0, Math.PI * 2); ctx.fill();

    // chicken timer (top-right) when active
    if (this.lou && this.lou.invincible) {
      const cw = 120, cx = W - cw - 16, cy = 18;
      Util.roundRect(ctx, cx, cy, cw, 24, 12); ctx.fillStyle = 'rgba(255,209,102,0.9)'; ctx.fill();
      const frac = this.lou.invTimer / 6.5;
      ctx.fillStyle = '#b9760f'; Util.roundRect(ctx, cx + 2, cy + 2, (cw - 4) * frac, 20, 10); ctx.fill();
      ctx.fillStyle = '#5c3a06'; ctx.font = '800 13px Nunito'; ctx.textAlign = 'center';
      ctx.fillText('🍗 FAVORITE!', cx + cw / 2, cy + 17);
    } else {
      // catches counter
      ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '700 14px Nunito';
      ctx.fillText(`singe x${this.stats.catches}   🍗 ${this.stats.chickens}`, W - 16, 36);
    }

    // controls hint (bottom-left, fades after a bit)
    if (this.t < 8 && this.state === STATE.PLAY) {
      ctx.globalAlpha = Util.clamp(8 - this.t, 0, 1);
      ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.font = '600 13px Nunito';
      ctx.fillText('← → move   ↑/space jump   M mute   Esc pause   R restart', 18, H - 18);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  _renderPopups(ctx) {
    for (const p of this.popups) {
      if (!p.screen) continue;
      const a = Util.clamp(p.life / p.maxLife, 0, 1);
      const pop = Util.clamp((p.maxLife - p.life) * 6, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.scale(0.7 + pop * 0.3, 0.7 + pop * 0.3);
      ctx.textAlign = 'center';
      ctx.font = `900 ${p.size}px Nunito, system-ui, sans-serif`;
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(40,20,50,0.6)';
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
  }

  // ---- PAUSED --------------------------------------------------------
  _renderPaused(ctx) {
    ctx.fillStyle = 'rgba(20,12,30,0.6)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.font = '900 48px Nunito, sans-serif';
    ctx.fillText('paused', W / 2, H / 2 - 10);
    ctx.font = '600 18px Nunito';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('Esc / Enter to resume      R to restart level', W / 2, H / 2 + 28);
  }

  // ---- ENDING --------------------------------------------------------
  _renderEnding(ctx) {
    const d = this.endingData;
    // soft vignette gradient toward ending color
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(20,12,30,0.5)');
    g.addColorStop(1, 'rgba(20,12,30,0.85)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.fillStyle = d.color;
    ctx.font = '900 40px Nunito, sans-serif';
    ctx.fillText(d.title, W / 2, 90);

    if (!this.dialogue) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = '700 20px Nunito';
      ctx.fillText('fin.', W / 2, H / 2);
      const blink = Math.sin(this.t * 3) > 0;
      if (blink) {
        ctx.font = '600 16px Nunito';
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillText('press Enter / R for the title screen', W / 2, H / 2 + 40);
      }
      ctx.font = '500 13px Nunito';
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillText(`endings depend on how often Elias caught you  ·  singe x${this.stats.catches}`, W / 2, H - 30);
    }
  }

  // ---- TITLE ---------------------------------------------------------
  _renderTitle(ctx) {
    Backgrounds.draw(ctx, 'paris', { x: 0, y: 0 }, this.t);
    Backgrounds.overlay(ctx, 'paris', { x: 0, y: 0 }, this.t);
    this.fx.render(ctx, { x: 0, y: 0 });

    // tower
    Sprites.eiffel(ctx, W * 0.78, GY, 320, this.t, true);

    // characters on the ground line
    Sprites.lou(ctx, W * 0.34, GY, 1, 'run', this.t, {});
    Sprites.elias(ctx, W * 0.20, GY, 1, 'dramatic', this.t, {});
    // hearts trailing Elias
    if (Math.random() < 0.1) this.fx.hearts(W * 0.22, GY - 70, 1);

    // title card
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(W / 2, 150);
    const wob = Math.sin(this.t * 1.5) * 0.02;
    ctx.rotate(wob);
    ctx.font = '900 58px Nunito, system-ui, sans-serif';
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(40,20,50,0.55)';
    ctx.strokeText('WHY YOU CALL ME', 0, 0);
    ctx.fillStyle = '#fff'; ctx.fillText('WHY YOU CALL ME', 0, 0);
    ctx.font = '900 92px Nunito, sans-serif';
    ctx.strokeText('SINGE', 0, 76);
    const g = ctx.createLinearGradient(-150, 40, 150, 100);
    g.addColorStop(0, '#ffd166'); g.addColorStop(1, '#ff5d8f');
    ctx.fillStyle = g; ctx.fillText('SINGE', 0, 76);
    ctx.restore();

    ctx.font = '600 18px Nunito';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('a love story told at 200%  ·  run to Paris', W / 2, 270);

    const blink = Math.sin(this.t * 3) > 0;
    if (blink) {
      ctx.font = '800 24px Nunito';
      ctx.fillStyle = '#fff';
      ctx.fillText('▶  press ENTER to run', W / 2, 330);
    }
    ctx.font = '500 13px Nunito';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('← → move   ↑ / space jump   M mute', W / 2, H - 24);
  }
}
