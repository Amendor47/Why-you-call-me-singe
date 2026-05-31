/* =========================================================================
   sprites.js — all art drawn procedurally (vector). Style: warm, rounded,
   cartoon-cinematic, strong silhouettes, expressive faces. Characters are
   anchored at the FEET (x, y=feet) and accept squash/stretch + state.
   ========================================================================= */
'use strict';

const Sprites = {
  // ---- icons ----------------------------------------------------------
  heart(ctx, x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 16, s / 16);
    ctx.fillStyle = color || '#ff5d8f';
    ctx.beginPath(); ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-8, -6, -16, 4, 0, 14);
    ctx.bezierCurveTo(16, 4, 8, -6, 0, 5); ctx.fill(); ctx.restore();
  },
  star(ctx, x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = color || '#fff7cf';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const r = i % 2 === 0 ? s : s * 0.42; ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  },
  shadow(ctx, x, yGround, w, alpha) {
    ctx.save(); ctx.globalAlpha = alpha == null ? 0.28 : alpha;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(x, yGround - 2, w, w * 0.32, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  },
  banana(ctx, x, y, s, spin) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(spin);
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#caa11f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-s * 0.5, s * 0.2);
    ctx.quadraticCurveTo(-s * 0.1, -s * 0.55, s * 0.5, -s * 0.2);
    ctx.quadraticCurveTo(s * 0.15, s * 0.05, -s * 0.5, s * 0.2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6b4a1a'; ctx.beginPath(); ctx.arc(s * 0.48, -s * 0.2, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },
  collectible(ctx, x, y, kind, t) {
    ctx.save(); ctx.translate(x, y);
    // soft glow
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    g.addColorStop(0, 'rgba(255,235,170,0.5)'); g.addColorStop(1, 'rgba(255,235,170,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(Math.sin(t * 2) * 0.12);
    if (kind === 'croissant') {
      ctx.fillStyle = '#e0a44e';
      ctx.beginPath(); ctx.moveTo(-11, 4); ctx.quadraticCurveTo(0, -14, 11, 4); ctx.quadraticCurveTo(0, 0, -11, 4); ctx.fill();
      ctx.strokeStyle = '#b9802f'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-4, 3); ctx.moveTo(0, -3); ctx.lineTo(0, 1); ctx.moveTo(4, 0); ctx.lineTo(4, 3); ctx.stroke();
    } else if (kind === 'ticket') {
      ctx.fillStyle = '#ffd9e6'; Util.roundRect(ctx, -12, -7, 24, 14, 3); ctx.fill();
      ctx.fillStyle = '#ff5d8f'; ctx.font = '700 8px Nunito'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('PARIS', 0, 0);
    } else if (kind === 'hoodie') {
      ctx.fillStyle = '#ff7aa8'; Util.roundRect(ctx, -10, -8, 20, 16, 5); ctx.fill();
      ctx.fillStyle = '#ffb3cd'; ctx.fillRect(-4, -8, 8, 6);
    } else if (kind === 'photo') {
      ctx.fillStyle = '#fff'; Util.roundRect(ctx, -11, -11, 22, 22, 2); ctx.fill();
      ctx.fillStyle = '#9fd0f0'; ctx.fillRect(-9, -9, 18, 13);
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(4, -2, 3, 0, Math.PI * 2); ctx.fill();
    } else { // letter
      ctx.fillStyle = '#fff'; Util.roundRect(ctx, -12, -9, 24, 18, 2); ctx.fill();
      ctx.strokeStyle = '#4aa3ff'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-12, -9); ctx.lineTo(0, 1); ctx.lineTo(12, -9); ctx.stroke();
      Sprites.heart(ctx, 0, 4, 6, '#ff5d8f');
    }
    ctx.restore();
  },

  // ---- dialogue portraits --------------------------------------------
  louFace(ctx, x, y, s = 1, mood = 'cool') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // curly hair silhouette (cluster of ringlets)
    ctx.fillStyle = '#3a2a22';
    for (const c of [[-30, -8, 14], [-22, -26, 15], [0, -34, 17], [22, -26, 15], [30, -8, 14], [-32, 10, 12], [32, 10, 12]])
      { ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#c89b78'; ctx.beginPath(); ctx.ellipse(0, 2, 30, 34, 0, 0, Math.PI * 2); ctx.fill();
    // front curls
    ctx.fillStyle = '#3a2a22';
    for (const c of [[-20, -18, 11], [-2, -26, 13], [20, -18, 11]]) { ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#2a1d18';
    ctx.beginPath(); ctx.ellipse(-11, 2, 4, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(11, 2, 4, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a1d18'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-17, -8); ctx.lineTo(-5, -9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -10); ctx.lineTo(18, -7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-7, 18); ctx.quadraticCurveTo(2, 23, 11, 16); ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,150,0.4)';
    ctx.beginPath(); ctx.arc(-18, 12, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(18, 12, 5, 0, Math.PI * 2); ctx.fill();
    // headset: band + earcup + mic boom
    ctx.strokeStyle = '#2b2f38'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -2, 33, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.fillStyle = '#2b2f38'; ctx.beginPath(); ctx.ellipse(30, 4, 7, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff5d8f'; ctx.beginPath(); ctx.ellipse(31, 4, 3, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2b2f38'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(28, 12); ctx.quadraticCurveTo(34, 26, 18, 22); ctx.stroke();
    ctx.fillStyle = '#3a3f48'; ctx.beginPath(); ctx.arc(18, 22, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },
  eliasFace(ctx, x, y, s = 1, mood = 'love') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#f4d36b'; ctx.beginPath(); ctx.arc(0, -6, 40, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f3d4bf'; ctx.beginPath(); ctx.ellipse(0, 4, 30, 35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4d36b'; ctx.beginPath();
    ctx.moveTo(-32, -6); ctx.quadraticCurveTo(-10, -40, 34, -16);
    ctx.quadraticCurveTo(20, -26, 0, -22); ctx.quadraticCurveTo(-16, -24, -32, -6); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(-12, 2, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12, 2, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a6fb0';
    ctx.beginPath(); ctx.arc(-12, 3, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, 3, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#caa24a'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-18, -8); ctx.quadraticCurveTo(-12, -11, -6, -9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -9); ctx.quadraticCurveTo(12, -11, 18, -8); ctx.stroke();
    ctx.beginPath();
    if (mood === 'sad') { ctx.moveTo(-8, 22); ctx.quadraticCurveTo(0, 16, 8, 22); }
    else { ctx.moveTo(-8, 18); ctx.quadraticCurveTo(0, 24, 8, 18); }
    ctx.stroke();
    if (mood === 'sad') { ctx.fillStyle = '#9fd0ff'; ctx.beginPath(); ctx.ellipse(12, 14, 2.4, 4, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  },

  // ---- LOU full body --------------------------------------------------
  lou(ctx, x, y, dir, state, t, o = {}) {
    const sc = o.scale || 1;
    const sx = o.sx || 1, sy = o.sy || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * sc, sc);
    if (o.spin) { ctx.translate(0, -28); ctx.rotate(o.spin); ctx.translate(0, 28); }
    ctx.scale(sx, sy);

    if (state === 'singe') { this._louSinge(ctx, t); ctx.restore(); return; }

    const skin = '#c89b78', hair = '#3a2a22';
    const top = o.invincible ? '#ffd166' : '#ff5d8f', pants = '#34507a';
    const phase = o.runPhase || 0;
    const running = state === 'run';
    const airborne = (state === 'jump' || state === 'fall' || state === 'double' || state === 'wall' || state === 'dash');
    const bob = running ? Math.abs(Math.sin(phase)) * 2.5 - 1 : Math.sin(t * 3) * 1.2;
    const legA = running ? Math.sin(phase) * 12 : 0;
    const armA = running ? Math.sin(phase + Math.PI) * 13 : Math.sin(t * 3) * 3;
    const hipY = -22 + bob;

    if (o.invincible) {
      ctx.save();
      ctx.globalAlpha = 0.5 + Math.sin(t * 20) * 0.2;
      const g = ctx.createRadialGradient(0, -30, 4, 0, -30, 44);
      g.addColorStop(0, 'rgba(255,225,140,0.7)'); g.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -30, 44, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // ---- legs ----
    ctx.strokeStyle = pants; ctx.lineWidth = 7; ctx.lineCap = 'round';
    if (state === 'dash') {
      ctx.beginPath(); ctx.moveTo(-3, hipY); ctx.lineTo(-14, hipY + 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3, hipY); ctx.lineTo(-8, hipY + 20); ctx.stroke();
    } else if (airborne) {
      const tuck = state === 'double' ? 16 : 8;
      ctx.beginPath(); ctx.moveTo(-4, hipY); ctx.lineTo(-7, hipY + 22 - tuck); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, hipY); ctx.lineTo(9, hipY + 18 - tuck * 0.5); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-3, hipY); ctx.lineTo(-3 - legA * 0.5, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3, hipY); ctx.lineTo(3 + legA * 0.5, 0); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(-3 - legA * 0.5, 0, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(3 + legA * 0.5, 0, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    }

    // back arm
    ctx.strokeStyle = skin; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(2, -40 + bob); ctx.lineTo(2 - armA * 0.3, -22 + bob); ctx.stroke();

    // torso
    ctx.fillStyle = top; Util.roundRect(ctx, -11, -44 + bob, 22, 25, 8); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-3, -40 + bob); ctx.lineTo(-3, -33 + bob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3, -40 + bob); ctx.lineTo(3, -33 + bob); ctx.stroke();

    // front arm — reaches up on jumps, forward on dash
    ctx.strokeStyle = skin; ctx.lineWidth = 5; ctx.lineCap = 'round';
    if (state === 'dash') { ctx.beginPath(); ctx.moveTo(-2, -40 + bob); ctx.lineTo(16, -42 + bob); ctx.stroke(); }
    else if (state === 'double' || state === 'jump') { ctx.beginPath(); ctx.moveTo(-2, -40 + bob); ctx.lineTo(-6, -54 + bob); ctx.stroke(); }
    else if (state === 'wall') { ctx.beginPath(); ctx.moveTo(-2, -40 + bob); ctx.lineTo(10, -48 + bob); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(-2, -40 + bob); ctx.lineTo(-2 + armA * 0.3, -22 + bob); ctx.stroke(); }

    // ---- head: streamer identity (curly hair + headset + mic) ----
    const hy = -56 + bob;
    // hair physics: curls bounce on run/land and lift slightly when falling
    const hairBounce = (running ? Math.sin(phase * 2) * 1.4 : Math.sin(t * 3.5) * 0.8) + Util.clamp((o.vy || 0) * -0.005, -2.5, 2.5);
    const hsway = Util.clamp(-(o.vx || 0) * 0.02, -5, 5);

    // back curl cluster (behind the face) — strong rounded silhouette
    ctx.fillStyle = hair;
    const backCurls = [[-10, hy - 7, 7], [-13, hy + 1, 6], [-10, hy + 8, 6], [0, hy - 12, 8], [10, hy - 8, 7], [-3, hy + 10, 5]];
    for (let i = 0; i < backCurls.length; i++) {
      const c = backCurls[i];
      const wob = Math.sin(t * 5 + i) * 0.7 + hairBounce * (c[1] < hy ? 1 : 0.4);
      ctx.beginPath(); ctx.arc(c[0] + hsway * (c[1] < hy ? 1 : 0.5), c[1] + wob, c[2], 0, Math.PI * 2); ctx.fill();
    }

    // face
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(2, hy, 11, 0, Math.PI * 2); ctx.fill();

    // front curls / bangs
    ctx.fillStyle = hair;
    for (const c of [[-7, hy - 7, 5], [3, hy - 11, 6], [11, hy - 6, 5]]) {
      const wob = Math.sin(t * 5 + c[0]) * 0.7 + hairBounce;
      ctx.beginPath(); ctx.arc(c[0] + hsway, c[1] + wob, c[2], 0, Math.PI * 2); ctx.fill();
    }

    // face / expression
    const panic = o.panic || 0;
    ctx.fillStyle = '#2a1d18';
    if (panic > 0.6) {
      ctx.beginPath(); ctx.arc(6, hy - 1, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-2, hy - 1, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9fd0ff'; ctx.beginPath(); ctx.ellipse(10, hy - 4, 1.6, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2a1d18'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(3, hy + 6); ctx.quadraticCurveTo(7, hy + 4, 11, hy + 6); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(6, hy, 1.8, 2.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2a1d18'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(4, hy + 5); ctx.quadraticCurveTo(8, hy + 7, 11, hy + 4); ctx.stroke();
    }

    // ---- headset + mic boom (bounces subtly on runs/landings) ----
    const hb = running ? Math.sin(phase) * 0.7 : 0;
    ctx.strokeStyle = '#2b2f38'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(1, hy - 1 + hb, 14, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); // band
    ctx.fillStyle = '#2b2f38'; ctx.beginPath(); ctx.ellipse(12, hy + 1 + hb, 3.6, 5, 0, 0, Math.PI * 2); ctx.fill(); // earcup
    ctx.fillStyle = '#ff5d8f'; ctx.beginPath(); ctx.ellipse(12.4, hy + 1 + hb, 1.6, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2b2f38'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(12, hy + 5 + hb); ctx.quadraticCurveTo(16, hy + 11, 9, hy + 9); ctx.stroke(); // mic boom
    ctx.fillStyle = '#3a3f48'; ctx.beginPath(); ctx.arc(9, hy + 9, 1.9, 0, Math.PI * 2); ctx.fill();           // mic
    if (o.streamMode) { // tiny pulsing LIVE indicator
      const pulse = 0.5 + Math.sin(t * 6) * 0.5;
      ctx.fillStyle = `rgba(255,60,90,${0.5 + pulse * 0.5})`;
      ctx.beginPath(); ctx.arc(12, hy - 4 + hb, 1.7 + pulse, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  },

  _louSinge(ctx, t) {
    const flail = Math.sin(t * 26) * 16, bob = Math.abs(Math.sin(t * 13)) * 4;
    ctx.strokeStyle = '#7a5235'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, -18 + bob); ctx.lineTo(-9, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, -18 + bob); ctx.lineTo(9, 0); ctx.stroke();
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(8, -22 + bob); ctx.quadraticCurveTo(26, -28 + bob, 20 + flail * 0.3, -40 + bob); ctx.stroke();
    ctx.fillStyle = '#7a5235'; Util.roundRect(ctx, -12, -40 + bob, 24, 24, 10); ctx.fill();
    ctx.fillStyle = '#c89b78'; Util.roundRect(ctx, -7, -34 + bob, 14, 16, 7); ctx.fill();
    ctx.strokeStyle = '#7a5235'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-8, -36 + bob); ctx.lineTo(-18, -44 - flail + bob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -36 + bob); ctx.lineTo(18, -44 + flail + bob); ctx.stroke();
    const hy = -52 + bob;
    ctx.fillStyle = '#7a5235'; ctx.beginPath(); ctx.arc(0, hy, 13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-12, hy - 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, hy - 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8c49a'; ctx.beginPath(); ctx.ellipse(0, hy + 2, 8, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a1d18';
    ctx.beginPath(); ctx.arc(-4, hy, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, hy, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2018'; ctx.beginPath(); ctx.ellipse(0, hy + 7, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
    // she's still wearing the headset — even as a singe, the stream goes on
    ctx.strokeStyle = '#2b2f38'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, hy - 1, 15, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.fillStyle = '#2b2f38'; ctx.beginPath(); ctx.ellipse(13, hy + 1, 3, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2b2f38'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(13, hy + 5); ctx.quadraticCurveTo(16, hy + 11, 9, hy + 9); ctx.stroke();
  },

  // ---- ELIAS full body ------------------------------------------------
  elias(ctx, x, y, dir, state, t, o = {}) {
    const sc = o.scale || 1, sx = o.sx || 1, sy = o.sy || 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * sc, sc); ctx.scale(sx, sy);

    if (state === 'trip' || state === 'stunned') { this._eliasDown(ctx, t, state); ctx.restore(); return; }

    const skin = '#f3d4bf', hair = '#f4d36b', shirt = '#4aa3ff', pants = '#2e3a4a';
    const phase = o.runPhase || 0;
    const overlove = state === 'overlove';
    const fawn = state === 'fawn';                       // adoring, harmless, during Lou's Lost State
    const reach = (state === 'reach' || state === 'overlove' || state === 'dramatic' || fawn);
    const running = state === 'chase' || state === 'reach' || state === 'overlove';
    const bob = running ? Math.abs(Math.sin(phase)) * 3 - 1 : Math.sin(t * 2.5) * 1.5;
    const legA = running ? Math.sin(phase) * 16 : 0;
    const hipY = -32 + bob;

    if (overlove) {
      ctx.save(); ctx.globalAlpha = 0.4 + Math.sin(t * 16) * 0.2;
      const g = ctx.createRadialGradient(0, -40, 6, 0, -40, 56);
      g.addColorStop(0, 'rgba(255,80,140,0.5)'); g.addColorStop(1, 'rgba(255,80,140,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -40, 56, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }

    // legs
    ctx.strokeStyle = pants; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, hipY); ctx.lineTo(-4 - legA * 0.5, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, hipY); ctx.lineTo(4 + legA * 0.5, 0); ctx.stroke();
    ctx.fillStyle = '#22303f';
    ctx.beginPath(); ctx.ellipse(-4 - legA * 0.5, 0, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4 + legA * 0.5, 0, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();

    // torso
    ctx.fillStyle = shirt; Util.roundRect(ctx, -13, -60 + bob, 26, 30, 9); ctx.fill();

    // arms reaching forward (desperate)
    ctx.strokeStyle = skin; ctx.lineWidth = 6; ctx.lineCap = 'round';
    const armY = -56 + bob;
    if (reach) {
      const grab = Math.sin(t * 14) * 3;
      ctx.beginPath(); ctx.moveTo(6, armY); ctx.lineTo(22 + (overlove ? 8 : 0), armY - 4 - grab); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, armY + 2); ctx.lineTo(24 + (overlove ? 8 : 0), armY + 6 + grab); ctx.stroke();
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(22 + (overlove ? 8 : 0), armY - 4 - grab, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(24 + (overlove ? 8 : 0), armY + 6 + grab, 3.6, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(-8, armY); ctx.lineTo(-12, armY + 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, armY); ctx.lineTo(12, armY + 18); ctx.stroke();
    }

    // head
    const hy = -74 + bob;
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, hy, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hair; ctx.beginPath();
    ctx.moveTo(-12, hy - 2); ctx.quadraticCurveTo(-2, hy - 18, 13, hy - 4);
    ctx.quadraticCurveTo(4, hy - 10, -2, hy - 8); ctx.quadraticCurveTo(-8, hy - 8, -12, hy - 2); ctx.fill();

    if (state === 'confused') {
      // dotted confused eyes + wavy mouth
      ctx.fillStyle = '#3a6fb0';
      ctx.beginPath(); ctx.arc(3, hy, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(9, hy, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#caa24a'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(2, hy + 6); ctx.quadraticCurveTo(4, hy + 4, 6, hy + 6); ctx.quadraticCurveTo(8, hy + 8, 10, hy + 6); ctx.stroke();
    } else if (overlove || fawn) {
      // heart eyes — adoring
      Sprites.heart(ctx, 5, hy, 5, '#ff5d8f');
      Sprites.heart(ctx, -2, hy, 4, '#ff5d8f');
      // fawn = wobbly hopeful little smile; overlove = open joyful mouth
      if (fawn) { ctx.strokeStyle = '#caa24a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(1, hy + 7); ctx.quadraticCurveTo(5, hy + 10, 9, hy + 7); ctx.stroke(); }
      else { ctx.fillStyle = '#3a2018'; ctx.beginPath(); ctx.ellipse(4, hy + 7, 4, 4, 0, 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(5, hy, 3.2, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a6fb0'; ctx.beginPath(); ctx.arc(6, hy + 0.5, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#caa24a'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(2, hy - 5); ctx.quadraticCurveTo(6, hy - 7, 10, hy - 5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(2, hy + 6); ctx.quadraticCurveTo(6, hy + 9, 10, hy + 6); ctx.stroke();
    }
    ctx.restore();
  },

  _eliasDown(ctx, t, state) {
    // sprawled on the ground, feet at origin
    const wob = state === 'stunned' ? Math.sin(t * 14) * 2 : 0;
    ctx.save();
    ctx.translate(0, -10);
    // body lying down (horizontal)
    ctx.fillStyle = '#4aa3ff';
    Util.roundRect(ctx, -26, -2, 40, 16, 8); ctx.fill();
    // legs up
    ctx.strokeStyle = '#2e3a4a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, 4); ctx.lineTo(-34, -10 + wob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, 8); ctx.lineTo(-30, 2 + wob); ctx.stroke();
    // arm flailing
    ctx.strokeStyle = '#f3d4bf'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(8, 2); ctx.lineTo(22, -6 + wob); ctx.stroke();
    // head
    ctx.fillStyle = '#f3d4bf'; ctx.beginPath(); ctx.arc(20, 8, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4d36b'; ctx.beginPath(); ctx.arc(20, 2, 12, Math.PI, Math.PI * 2); ctx.fill();
    // dizzy eyes (X / spiral)
    ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(16, 6); ctx.lineTo(20, 10); ctx.moveTo(20, 6); ctx.lineTo(16, 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, 6); ctx.lineTo(26, 10); ctx.moveTo(26, 6); ctx.lineTo(22, 10); ctx.stroke();
    ctx.restore();
  },

  chicken(ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y + Math.sin(t * 4) * 3); ctx.scale(s / 24, s / 24); ctx.rotate(Math.sin(t * 2) * 0.1);
    ctx.fillStyle = 'rgba(255,230,150,0.25)'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c87b3a'; ctx.beginPath(); ctx.ellipse(-2, -4, 15, 13, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e0974f'; ctx.beginPath(); ctx.ellipse(-5, -7, 6, 5, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff4e0'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(6, 6); ctx.lineTo(16, 16); ctx.stroke();
    ctx.fillStyle = '#fff4e0'; ctx.beginPath(); ctx.arc(17, 14, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, 18, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  emoji(ctx, x, y, s, kind, t) {
    ctx.save(); ctx.translate(x, y + Math.sin(t * 3 + x) * 4);
    const r = s / 2;
    ctx.fillStyle = kind === '😭' ? '#bfe3ff' : kind === '🥺' ? '#ffe0ec' : '#fff1c2';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = `${Math.floor(s * 0.7)}px system-ui, "Apple Color Emoji","Segoe UI Emoji", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(kind, 0, 1);
    ctx.restore();
  },

  eiffel(ctx, x, yBase, h, t, lit) {
    ctx.save(); ctx.translate(x, yBase);
    const w = h * 0.42;
    if (lit) {
      const g = ctx.createRadialGradient(0, -h * 0.6, 8, 0, -h * 0.6, h);
      g.addColorStop(0, 'rgba(255,225,150,0.35)'); g.addColorStop(1, 'rgba(255,225,150,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -h * 0.6, h, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = lit ? '#ffe6a0' : '#8a7d66';
    ctx.lineWidth = 3; ctx.lineJoin = 'round';
    const topW = w * 0.08;
    const leg = (side) => { ctx.beginPath(); ctx.moveTo(side * w * 0.5, 0); ctx.quadraticCurveTo(side * w * 0.22, -h * 0.45, side * topW, -h); ctx.stroke(); };
    leg(-1); leg(1);
    const levels = [0.0, 0.32, 0.62, 1.0];
    const wy = (yy) => Util.lerp(w * 0.5, topW, -yy / h);
    for (let i = 0; i < levels.length - 1; i++) {
      const y0 = -h * levels[i], y1 = -h * levels[i + 1];
      ctx.beginPath(); ctx.moveTo(-wy(y0), y0); ctx.lineTo(wy(y0), y0); ctx.moveTo(-wy(y1), y1); ctx.lineTo(wy(y1), y1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-wy(y0), y0); ctx.lineTo(wy(y1), y1); ctx.moveTo(wy(y0), y0); ctx.lineTo(-wy(y1), y1); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-w * 0.45, 0); ctx.quadraticCurveTo(0, -h * 0.18, w * 0.45, 0); ctx.stroke();
    if (lit) {
      const blink = 0.5 + Math.sin(t * 6) * 0.5;
      ctx.fillStyle = `rgba(255,255,200,${0.4 + blink * 0.6})`;
      ctx.beginPath(); ctx.arc(0, -h - 4, 4 + blink * 3, 0, Math.PI * 2); ctx.fill();
      // sweeping beacon
      ctx.save(); ctx.globalAlpha = 0.12; ctx.fillStyle = '#fff7d0';
      ctx.translate(0, -h); ctx.rotate(Math.sin(t * 0.8) * 0.5);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-30, -h); ctx.lineTo(30, -h); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  },

  // a tiny flying pigeon (environmental life)
  pigeon(ctx, x, y, t) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(90,90,110,0.9)';
    const flap = Math.sin(t * 18) * 6;
    ctx.beginPath(); ctx.ellipse(0, 0, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,70,90,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(-8, -flap); ctx.moveTo(2, 0); ctx.lineTo(8, -flap); ctx.stroke();
    ctx.restore();
  },

  // a distant background student (environmental life)
  student(ctx, x, yGround, hue, t) {
    ctx.save(); ctx.translate(x, yGround);
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = `hsl(${hue},40%,55%)`;
    Util.roundRect(ctx, -6, -34, 12, 22, 5); ctx.fill();
    ctx.fillStyle = '#caa07a'; ctx.beginPath(); ctx.arc(0, -40, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `hsl(${hue},40%,45%)`; ctx.lineWidth = 4; ctx.lineCap = 'round';
    const sw = Math.sin(t * 3 + x) * 4;
    ctx.beginPath(); ctx.moveTo(-2, -13); ctx.lineTo(-2 - sw, 0); ctx.moveTo(2, -13); ctx.lineTo(2 + sw, 0); ctx.stroke();
    ctx.restore();
  },
};
