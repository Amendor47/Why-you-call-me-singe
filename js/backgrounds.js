/* =========================================================================
   backgrounds.js — per-world parallax skies + ground palettes + overlays.
   Each theme has its own chromatic identity & mood (see design doc).
   Drawn in screen space using cam.x with parallax factors.
   ========================================================================= */
'use strict';

const Backgrounds = (() => {

  // ground/platform colors per theme
  const GROUND = {
    campus:  { top: '#caa15a', body: '#8a6a3a', edge: 'rgba(255,255,255,0.18)' },
    beach:   { top: '#f3e2b0', body: '#d9c184', edge: 'rgba(255,255,255,0.3)' },
    laundry: { top: '#e9def4', body: '#c3b2d6', edge: 'rgba(255,255,255,0.4)' },
    caverns: { top: '#5a4a86', body: '#2e2750', edge: 'rgba(150,120,255,0.3)' },
    paris:   { top: '#6f6b86', body: '#3f3c52', edge: 'rgba(255,224,150,0.25)' },
  };

  // helper: tiled hill silhouette
  function hills(ctx, cam, factor, baseY, amp, period, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    const off = -(cam.x * factor) % period;
    ctx.moveTo(-period, H);
    for (let x = -period; x <= W + period; x += 8) {
      const y = baseY + Math.sin((x - off) / period * Math.PI * 2) * amp;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + period, H);
    ctx.closePath();
    ctx.fill();
  }

  // building strip (campus / paris)
  function buildings(ctx, cam, factor, baseY, color, h0, w0, lit) {
    ctx.fillStyle = color;
    const period = w0;
    const off = -(cam.x * factor) % period;
    for (let x = -period + off; x < W + period; x += period) {
      const seed = Math.floor((x - off) / period);
      const bh = h0 + (Math.abs(Math.sin(seed * 12.9898)) * 60);
      const bw = w0 * 0.7;
      ctx.fillRect(x, baseY - bh, bw, bh);
      if (lit) {
        ctx.fillStyle = 'rgba(255,224,150,0.5)';
        for (let wy = baseY - bh + 10; wy < baseY - 10; wy += 18) {
          for (let wx = x + 6; wx < x + bw - 6; wx += 14) {
            if (Math.abs(Math.sin((seed + wx + wy) * 3.3)) > 0.5) ctx.fillRect(wx, wy, 6, 8);
          }
        }
        ctx.fillStyle = color;
      }
    }
  }

  function sky(ctx, stops) {
    Util.vGradient(ctx, 0, 0, W, H, stops);
  }

  function draw(ctx, theme, cam, t) {
    switch (theme) {
      case 'campus':
        sky(ctx, [[0, '#ffd9a0'], [0.45, '#ff9e7d'], [1, '#c76b8e']]);
        sun(ctx, W * 0.7, 150, '#fff1c0');
        clouds(ctx, cam, t, 0.08, 'rgba(255,225,200,0.5)', 5, 120);
        hills(ctx, cam, 0.12, 380, 26, 700, 'rgba(120,75,110,0.45)');
        hills(ctx, cam, 0.15, 360, 30, 600, 'rgba(140,90,120,0.5)');
        buildings(ctx, cam, 0.3, GY, '#7a4f6b', 120, 120, false);
        buildings(ctx, cam, 0.5, GY, '#5e3a52', 90, 90, false);
        break;

      case 'beach':
        sky(ctx, [[0, '#bfe3ff'], [0.55, '#9fd0f0'], [1, '#dfeff7']]);
        sun(ctx, W * 0.25, 110, '#fffce0');
        clouds(ctx, cam, t, 0.06, 'rgba(255,255,255,0.7)', 5, 90);
        // sea band
        Util.vGradient(ctx, 0, GY - 90, W, 110, [[0, '#5aa9d6'], [1, '#3d7fb0']]);
        // glints
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        for (let i = 0; i < 30; i++) {
          const gx = (i * 90 - cam.x * 0.4) % (W + 90);
          ctx.fillRect((gx + W) % W, GY - 80 + Math.sin(t * 2 + i) * 6, 10, 2);
        }
        // seagull
        gull(ctx, (W * 0.6 - cam.x * 0.2 + t * 30) % (W + 80), 120 + Math.sin(t) * 10);
        break;

      case 'laundry':
        sky(ctx, [[0, '#fdeef7'], [0.5, '#f3e3fb'], [1, '#e7d6f4']]);
        // soft floating clothes in bg
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        for (let i = 0; i < 8; i++) {
          const bx = (i * 200 - cam.x * 0.2) % (W + 200);
          const by = 80 + (i % 3) * 60 + Math.sin(t + i) * 10;
          Util.roundRect(ctx, (bx + W + 200) % (W + 200) - 100, by, 70, 40, 12); ctx.fill();
        }
        hills(ctx, cam, 0.25, 380, 40, 500, 'rgba(195,178,214,0.6)');
        break;

      case 'caverns':
        sky(ctx, [[0, '#1a1530'], [0.6, '#251d44'], [1, '#140f28']]);
        // glowing floating notifications in bg
        for (let i = 0; i < 10; i++) {
          const bx = ((i * 170 - cam.x * 0.25) % (W + 200) + W + 200) % (W + 200) - 100;
          const by = 60 + (i % 4) * 90 + Math.sin(t * 0.8 + i) * 14;
          ctx.globalAlpha = 0.35;
          Util.roundRect(ctx, bx, by, 120, 40, 10);
          ctx.fillStyle = i % 2 ? 'rgba(120,90,220,0.8)' : 'rgba(90,140,230,0.8)';
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        break;

      case 'paris':
        sky(ctx, [[0, '#2b3a67'], [0.5, '#5a4a7a'], [1, '#a76b8e']]);
        // moon + halo
        sun(ctx, W * 0.2, 100, 'rgba(255,245,220,0.5)');
        ctx.fillStyle = 'rgba(255,245,220,0.95)';
        ctx.beginPath(); ctx.arc(W * 0.2, 100, 34, 0, Math.PI * 2); ctx.fill();
        clouds(ctx, cam, t, 0.05, 'rgba(90,80,120,0.45)', 4, 130);
        buildings(ctx, cam, 0.18, GY, '#332f4e', 150, 160, true);
        buildings(ctx, cam, 0.25, GY, '#2e2b46', 130, 130, true);
        buildings(ctx, cam, 0.45, GY, '#241f38', 100, 95, true);
        break;
    }
  }

  function sun(ctx, x, y, color) {
    const g = ctx.createRadialGradient(x, y, 6, x, y, 120);
    g.addColorStop(0, color); g.addColorStop(0.3, color); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 120, 0, Math.PI * 2); ctx.fill();
  }

  // soft drifting clouds (parallax) — adds atmospheric depth
  function clouds(ctx, cam, t, factor, color, count, yBase) {
    ctx.fillStyle = color;
    const period = W + 260;
    for (let i = 0; i < count; i++) {
      const seed = i * 211.7;
      let x = (i * 360 - cam.x * factor - t * 8) % period;
      x = (x % period + period) % period - 130;
      const y = yBase + (Math.sin(seed) * 40) + Math.sin(t * 0.3 + i) * 6;
      const s = 0.7 + (Math.abs(Math.sin(seed)) * 0.7);
      ctx.beginPath();
      ctx.ellipse(x, y, 50 * s, 22 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 38 * s, y + 6, 38 * s, 18 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 38 * s, y + 6, 34 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function gull(ctx, x, y) {
    ctx.strokeStyle = 'rgba(60,60,80,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 10, y); ctx.quadraticCurveTo(x - 4, y - 6, x, y);
    ctx.quadraticCurveTo(x + 4, y - 6, x + 10, y); ctx.stroke();
  }

  // foreground weather/light overlays
  function overlay(ctx, theme, cam, t) {
    if (theme === 'paris') {
      // soft rain
      ctx.strokeStyle = 'rgba(200,220,255,0.25)'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 90; i++) {
        const x = (i * 53 + (t * 600) % 53 * 0 + Math.sin(i) * 200 - cam.x * 0.1) % W;
        const yy = ((i * 137 + t * 700) % H);
        ctx.beginPath();
        ctx.moveTo((x + W) % W, yy);
        ctx.lineTo((x + W) % W - 4, yy + 14);
        ctx.stroke();
      }
      // warm lamp glow vignette
      const g = ctx.createRadialGradient(W / 2, H, 50, W / 2, H, W);
      g.addColorStop(0, 'rgba(255,200,120,0.08)'); g.addColorStop(1, 'rgba(20,12,30,0.35)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else if (theme === 'caverns') {
      const g = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, W * 0.8);
      g.addColorStop(0, 'rgba(120,90,220,0.0)'); g.addColorStop(1, 'rgba(10,6,24,0.6)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else if (theme === 'beach') {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(255,250,220,0.12)'); g.addColorStop(1, 'rgba(255,250,220,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  }

  function groundPalette(theme) { return GROUND[theme] || GROUND.campus; }

  return { draw, overlay, groundPalette };
})();
