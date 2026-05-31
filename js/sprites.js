/* =========================================================================
   sprites.js — all art is drawn procedurally (vector shapes). No image
   assets. Functions draw centered at (x,y) unless noted. Style: warm,
   rounded, cartoon-cinematic with strong silhouettes.
   ========================================================================= */
'use strict';

const Sprites = {
  // ---- little icons ---------------------------------------------------
  heart(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s / 16, s / 16);
    ctx.fillStyle = color || '#ff5d8f';
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-8, -6, -16, 4, 0, 14);
    ctx.bezierCurveTo(16, 4, 8, -6, 0, 5);
    ctx.fill();
    ctx.restore();
  },

  star(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color || '#fff7cf';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? s : s * 0.42;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  // ---- faces (for dialogue portraits), centered -----------------------
  louFace(ctx, x, y, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // hair back
    ctx.fillStyle = '#3a2a22';
    ctx.beginPath(); ctx.arc(0, -4, 40, 0, Math.PI * 2); ctx.fill();
    // face
    ctx.fillStyle = '#c89b78';
    ctx.beginPath(); ctx.ellipse(0, 2, 30, 34, 0, 0, Math.PI * 2); ctx.fill();
    // bangs
    ctx.fillStyle = '#3a2a22';
    ctx.beginPath();
    ctx.moveTo(-32, -8); ctx.quadraticCurveTo(0, -42, 32, -8);
    ctx.quadraticCurveTo(10, -22, 0, -18); ctx.quadraticCurveTo(-12, -22, -32, -8);
    ctx.fill();
    // eyes (confident, slightly tired)
    ctx.fillStyle = '#2a1d18';
    ctx.beginPath(); ctx.ellipse(-11, 2, 4, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(11, 2, 4, 5, 0, 0, Math.PI * 2); ctx.fill();
    // brow (one raised = "really?")
    ctx.strokeStyle = '#2a1d18'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-17, -8); ctx.lineTo(-5, -9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -10); ctx.lineTo(18, -7); ctx.stroke();
    // smirk
    ctx.beginPath(); ctx.moveTo(-7, 18); ctx.quadraticCurveTo(2, 23, 11, 16); ctx.stroke();
    // blush
    ctx.fillStyle = 'rgba(255,120,150,0.4)';
    ctx.beginPath(); ctx.arc(-18, 12, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(18, 12, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  eliasFace(ctx, x, y, s = 1, mood = 'love') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // blond hair
    ctx.fillStyle = '#f4d36b';
    ctx.beginPath(); ctx.arc(0, -6, 40, 0, Math.PI * 2); ctx.fill();
    // face (pale nordic)
    ctx.fillStyle = '#f3d4bf';
    ctx.beginPath(); ctx.ellipse(0, 4, 30, 35, 0, 0, Math.PI * 2); ctx.fill();
    // swoopy hair
    ctx.fillStyle = '#f4d36b';
    ctx.beginPath();
    ctx.moveTo(-32, -6); ctx.quadraticCurveTo(-10, -40, 34, -16);
    ctx.quadraticCurveTo(20, -26, 0, -22); ctx.quadraticCurveTo(-16, -24, -32, -6);
    ctx.fill();
    // big earnest eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(-12, 2, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12, 2, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a6fb0';
    ctx.beginPath(); ctx.arc(-12, 3, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, 3, 3.4, 0, Math.PI * 2); ctx.fill();
    // worried/hopeful brows
    ctx.strokeStyle = '#caa24a'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-18, -8); ctx.quadraticCurveTo(-12, -11, -6, -9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -9); ctx.quadraticCurveTo(12, -11, 18, -8); ctx.stroke();
    // trembling hopeful mouth
    ctx.beginPath();
    if (mood === 'sad') { ctx.moveTo(-8, 22); ctx.quadraticCurveTo(0, 16, 8, 22); }
    else { ctx.moveTo(-8, 18); ctx.quadraticCurveTo(0, 24, 8, 18); }
    ctx.stroke();
    // single dramatic tear
    if (mood === 'sad') {
      ctx.fillStyle = '#9fd0ff';
      ctx.beginPath(); ctx.ellipse(12, 14, 2.4, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  },

  // ---- Lou full body. Anchored at feet center (x, y=feet). dir: 1/-1 ----
  // state: 'idle'|'run'|'jump'|'singe', t: animation time, blink etc.
  lou(ctx, x, y, dir, state, t, opts = {}) {
    const sc = opts.scale || 1;
    const inv = opts.invincible;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * sc, sc);

    if (state === 'singe') { this._louSinge(ctx, t); ctx.restore(); return; }

    // animation params
    const run = state === 'run';
    const jump = state === 'jump';
    const bob = run ? Math.sin(t * 16) * 2 : Math.sin(t * 4) * 1.2;
    const legSwing = run ? Math.sin(t * 16) * 10 : 0;
    const armSwing = run ? Math.sin(t * 16 + Math.PI) * 12 : Math.sin(t * 4) * 3;

    if (inv) {
      // golden chicken aura
      ctx.save();
      ctx.globalAlpha = 0.5 + Math.sin(t * 20) * 0.2;
      const g = ctx.createRadialGradient(0, -34, 4, 0, -34, 46);
      g.addColorStop(0, 'rgba(255,225,140,0.7)');
      g.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -34, 46, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    const skin = '#c89b78';
    const hair = '#3a2a22';
    const top = inv ? '#ffd166' : '#ff5d8f';   // hoodie/tee
    const pants = '#34507a';

    // ---- legs ----
    ctx.strokeStyle = pants; ctx.lineWidth = 7; ctx.lineCap = 'round';
    const hipY = -22 + bob;
    if (jump) {
      ctx.beginPath(); ctx.moveTo(-4, hipY); ctx.lineTo(-7, -4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, hipY); ctx.lineTo(9, -8); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-3, hipY); ctx.lineTo(-3 - legSwing * 0.4, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3, hipY); ctx.lineTo(3 + legSwing * 0.4, 0); ctx.stroke();
    }
    // shoes
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(-3 - legSwing * 0.4, 0, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(3 + legSwing * 0.4, 0, 5, 3, 0, 0, Math.PI * 2); ctx.fill();

    // ---- back arm ----
    ctx.strokeStyle = skin; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(2, -42 + bob); ctx.lineTo(2 - armSwing * 0.3, -24 + bob); ctx.stroke();

    // ---- torso (hoodie) ----
    ctx.fillStyle = top;
    Util.roundRect(ctx, -11, -46 + bob, 22, 26, 8);
    ctx.fill();
    // drawstrings
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-3, -42 + bob); ctx.lineTo(-3, -34 + bob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3, -42 + bob); ctx.lineTo(3, -34 + bob); ctx.stroke();

    // ---- front arm ----
    ctx.strokeStyle = skin; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-2, -42 + bob); ctx.lineTo(-2 + armSwing * 0.3, -24 + bob); ctx.stroke();

    // ---- head ----
    const hy = -58 + bob;
    // hair back
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(0, hy, 13, 0, Math.PI * 2); ctx.fill();
    // ponytail trailing behind
    ctx.beginPath();
    ctx.moveTo(-10, hy - 2);
    ctx.quadraticCurveTo(-22 - (run ? Math.sin(t * 16) * 4 : 0), hy + 2, -16, hy + 12);
    ctx.quadraticCurveTo(-12, hy + 4, -8, hy + 2);
    ctx.fill();
    // face
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(2, hy, 11, 0, Math.PI * 2); ctx.fill();
    // bangs
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-9, hy - 4); ctx.quadraticCurveTo(2, hy - 16, 13, hy - 2);
    ctx.quadraticCurveTo(6, hy - 8, 2, hy - 6); ctx.quadraticCurveTo(-3, hy - 8, -9, hy - 4);
    ctx.fill();
    // eye
    ctx.fillStyle = '#2a1d18';
    ctx.beginPath(); ctx.ellipse(6, hy, 1.8, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    // smirk
    ctx.strokeStyle = '#2a1d18'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(4, hy + 5); ctx.quadraticCurveTo(8, hy + 7, 11, hy + 4); ctx.stroke();

    ctx.restore();
  },

  _louSinge(ctx, t) {
    // chaotic monkey form — brown, flailing
    const flail = Math.sin(t * 26) * 16;
    const bob = Math.abs(Math.sin(t * 13)) * 4;
    ctx.fillStyle = '#7a5235';
    // legs
    ctx.strokeStyle = '#7a5235'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, -18 + bob); ctx.lineTo(-9, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, -18 + bob); ctx.lineTo(9, 0); ctx.stroke();
    // tail
    ctx.strokeStyle = '#7a5235'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(8, -22 + bob);
    ctx.quadraticCurveTo(26, -28 + bob, 20 + flail * 0.3, -40 + bob);
    ctx.stroke();
    // body
    ctx.fillStyle = '#7a5235';
    Util.roundRect(ctx, -12, -40 + bob, 24, 24, 10); ctx.fill();
    ctx.fillStyle = '#c89b78';
    Util.roundRect(ctx, -7, -34 + bob, 14, 16, 7); ctx.fill();
    // flailing arms
    ctx.strokeStyle = '#7a5235'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-8, -36 + bob); ctx.lineTo(-18, -44 - flail + bob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -36 + bob); ctx.lineTo(18, -44 + flail + bob); ctx.stroke();
    // head
    const hy = -52 + bob;
    ctx.fillStyle = '#7a5235';
    ctx.beginPath(); ctx.arc(0, hy, 13, 0, Math.PI * 2); ctx.fill();
    // ears
    ctx.beginPath(); ctx.arc(-12, hy - 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, hy - 2, 5, 0, Math.PI * 2); ctx.fill();
    // face patch
    ctx.fillStyle = '#e8c49a';
    ctx.beginPath(); ctx.ellipse(0, hy + 2, 8, 9, 0, 0, Math.PI * 2); ctx.fill();
    // wide shocked eyes
    ctx.fillStyle = '#2a1d18';
    ctx.beginPath(); ctx.arc(-4, hy, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, hy, 2.4, 0, Math.PI * 2); ctx.fill();
    // open shouting mouth
    ctx.fillStyle = '#3a2018';
    ctx.beginPath(); ctx.ellipse(0, hy + 7, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
  },

  // ---- Elias full body. Tall. dir 1/-1. state idle/run/dramatic --------
  elias(ctx, x, y, dir, state, t, opts = {}) {
    const sc = opts.scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * sc, sc);

    const run = state === 'run';
    const dramatic = state === 'dramatic';
    const bob = run ? Math.sin(t * 14) * 2.5 : Math.sin(t * 3) * 1.5;
    const legSwing = run ? Math.sin(t * 14) * 14 : 0;
    const reach = dramatic ? 1 : 0;

    const skin = '#f3d4bf';
    const hair = '#f4d36b';
    const shirt = '#4aa3ff';
    const pants = '#2e3a4a';

    // legs (long)
    ctx.strokeStyle = pants; ctx.lineWidth = 8; ctx.lineCap = 'round';
    const hipY = -34 + bob;
    ctx.beginPath(); ctx.moveTo(-4, hipY); ctx.lineTo(-4 - legSwing * 0.4, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, hipY); ctx.lineTo(4 + legSwing * 0.4, 0); ctx.stroke();
    ctx.fillStyle = '#22303f';
    ctx.beginPath(); ctx.ellipse(-4 - legSwing * 0.4, 0, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4 + legSwing * 0.4, 0, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();

    // torso (tall)
    ctx.fillStyle = shirt;
    Util.roundRect(ctx, -13, -62 + bob, 26, 30, 9); ctx.fill();

    // arms — reaching forward when chasing/dramatic
    ctx.strokeStyle = skin; ctx.lineWidth = 6; ctx.lineCap = 'round';
    const armY = -58 + bob;
    if (dramatic || run) {
      // both arms reaching toward Lou (forward = +x in local space)
      ctx.beginPath(); ctx.moveTo(6, armY); ctx.lineTo(20 + reach * 6, armY - 4 - Math.sin(t * 14) * 3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, armY + 2); ctx.lineTo(22 + reach * 6, armY + 6 + Math.sin(t * 14) * 3); ctx.stroke();
      // grabby hands
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(21 + reach * 6, armY - 4, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(23 + reach * 6, armY + 6, 3.5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(-8, armY); ctx.lineTo(-12, armY + 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, armY); ctx.lineTo(12, armY + 18); ctx.stroke();
    }

    // head (high up)
    const hy = -76 + bob;
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(0, hy, 12, 0, Math.PI * 2); ctx.fill();
    // blond swoop
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-12, hy - 2); ctx.quadraticCurveTo(-2, hy - 18, 13, hy - 4);
    ctx.quadraticCurveTo(4, hy - 10, -2, hy - 8); ctx.quadraticCurveTo(-8, hy - 8, -12, hy - 2);
    ctx.fill();
    // earnest eye
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(5, hy, 3.2, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a6fb0';
    ctx.beginPath(); ctx.arc(6, hy + 0.5, 1.8, 0, Math.PI * 2); ctx.fill();
    // hopeful brow
    ctx.strokeStyle = '#caa24a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(2, hy - 5); ctx.quadraticCurveTo(6, hy - 7, 10, hy - 5); ctx.stroke();
    // trembling mouth
    ctx.beginPath(); ctx.moveTo(2, hy + 6); ctx.quadraticCurveTo(6, hy + 9, 10, hy + 6); ctx.stroke();

    ctx.restore();
  },

  // ---- fried chicken drumstick, centered ------------------------------
  chicken(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 4) * 3);
    ctx.scale(s / 24, s / 24);
    ctx.rotate(Math.sin(t * 2) * 0.1);
    // shine ring
    ctx.fillStyle = 'rgba(255,230,150,0.25)';
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    // meat
    ctx.fillStyle = '#c87b3a';
    ctx.beginPath(); ctx.ellipse(-2, -4, 15, 13, -0.3, 0, Math.PI * 2); ctx.fill();
    // crispy highlights
    ctx.fillStyle = '#e0974f';
    ctx.beginPath(); ctx.ellipse(-5, -7, 6, 5, -0.3, 0, Math.PI * 2); ctx.fill();
    // bone
    ctx.strokeStyle = '#fff4e0'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(6, 6); ctx.lineTo(16, 16); ctx.stroke();
    ctx.fillStyle = '#fff4e0';
    ctx.beginPath(); ctx.arc(17, 14, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, 18, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  // ---- floating cringe emoji obstacle ---------------------------------
  emoji(ctx, x, y, s, kind, t) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 3 + x) * 4);
    const r = s / 2;
    // bubble
    ctx.fillStyle = kind === '😭' ? '#bfe3ff' : kind === '🥺' ? '#ffe0ec' : '#fff1c2';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 2; ctx.stroke();
    // glyph
    ctx.font = `${Math.floor(s * 0.7)}px system-ui, "Apple Color Emoji","Segoe UI Emoji", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(kind, 0, 1);
    ctx.restore();
  },

  // ---- the Eiffel Tower goal. Anchored at base center (x, y=ground) ----
  eiffel(ctx, x, yBase, h, t, lit) {
    ctx.save();
    ctx.translate(x, yBase);
    const w = h * 0.42;
    // glow
    if (lit) {
      const g = ctx.createRadialGradient(0, -h * 0.6, 8, 0, -h * 0.6, h);
      g.addColorStop(0, 'rgba(255,225,150,0.35)');
      g.addColorStop(1, 'rgba(255,225,150,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -h * 0.6, h, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = lit ? '#ffe6a0' : '#8a7d66';
    ctx.fillStyle = lit ? 'rgba(255,210,120,0.25)' : 'rgba(140,125,100,0.2)';
    ctx.lineWidth = 3; ctx.lineJoin = 'round';
    // silhouette curve (two sweeping legs)
    const topW = w * 0.08;
    function leg(side) {
      ctx.beginPath();
      ctx.moveTo(side * w * 0.5, 0);
      ctx.quadraticCurveTo(side * w * 0.22, -h * 0.45, side * topW, -h);
      ctx.stroke();
    }
    leg(-1); leg(1);
    // platforms / arches
    const levels = [0.0, 0.32, 0.62, 1.0];
    for (let i = 0; i < levels.length - 1; i++) {
      const y0 = -h * levels[i], y1 = -h * levels[i + 1];
      const wy = (yy) => Util.lerp(w * 0.5, topW, -yy / h);
      ctx.beginPath();
      ctx.moveTo(-wy(y0), y0); ctx.lineTo(wy(y0), y0);
      ctx.moveTo(-wy(y1), y1); ctx.lineTo(wy(y1), y1);
      ctx.stroke();
      // cross lattice
      ctx.beginPath();
      ctx.moveTo(-wy(y0), y0); ctx.lineTo(wy(y1), y1);
      ctx.moveTo(wy(y0), y0); ctx.lineTo(-wy(y1), y1);
      ctx.stroke();
    }
    // arch at base
    ctx.beginPath();
    ctx.moveTo(-w * 0.45, 0);
    ctx.quadraticCurveTo(0, -h * 0.18, w * 0.45, 0);
    ctx.stroke();
    // beacon light
    if (lit) {
      const blink = 0.5 + Math.sin(t * 6) * 0.5;
      ctx.fillStyle = `rgba(255,255,200,${0.4 + blink * 0.6})`;
      ctx.beginPath(); ctx.arc(0, -h - 4, 4 + blink * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  },
};
