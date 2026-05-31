/* =========================================================================
   dialogue.js — typewriter dialogue boxes with little portraits.
   A Dialogue is a queue of lines: { who:'lou'|'elias'|'narrator', text }.
   The game pauses gameplay while a Dialogue is active. Advance with confirm.
   ========================================================================= */
'use strict';

class Dialogue {
  constructor(lines, onDone) {
    this.lines = lines || [];
    this.i = 0;
    this.charTimer = 0;
    this.shown = 0;
    this.onDone = onDone || (() => {});
    this.done = false;
    this.cps = 42; // chars per second
  }

  get current() { return this.lines[this.i]; }

  update(dt) {
    if (this.done) return;
    const line = this.current;
    if (!line) { this.finish(); return; }
    if (this.shown < line.text.length) {
      this.charTimer += dt;
      const adv = Math.floor(this.charTimer * this.cps);
      if (adv > 0) {
        this.charTimer -= adv / this.cps;
        this.shown = Math.min(line.text.length, this.shown + adv);
        if (this.shown % 3 === 0) Audio2.sfx('select');
      }
    }
    if (Input.consume('confirm') || Input.consume('jump')) {
      if (this.shown < line.text.length) {
        this.shown = line.text.length; // reveal all
      } else {
        this.next();
      }
    }
  }

  next() {
    this.i++;
    this.shown = 0;
    this.charTimer = 0;
    if (this.i >= this.lines.length) this.finish();
  }

  finish() {
    if (this.done) return;
    this.done = true;
    this.onDone();
  }

  render(ctx, W, H) {
    const line = this.current;
    if (!line) return;

    const boxH = 132;
    const m = 24;
    const y = H - boxH - m;
    const x = m;
    const w = W - m * 2;

    // soft dim
    ctx.fillStyle = 'rgba(20,12,30,0.28)';
    ctx.fillRect(0, 0, W, H);

    // portrait bubble on the left
    const who = line.who || 'narrator';
    const portraitR = 46;
    const px = x + portraitR + 14;
    const py = y + boxH / 2;

    // panel — like an intimate notebook / messaging card
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    Util.roundRect(ctx, x, y, w, boxH, 22);
    ctx.fillStyle = '#fbf6ee';
    ctx.fill();
    ctx.restore();

    // accent strip color by speaker
    const accent = who === 'lou' ? '#ff5d8f' : who === 'elias' ? '#4aa3ff' : '#9b7bd4';
    Util.roundRect(ctx, x, y, 10, boxH, 5);
    ctx.fillStyle = accent;
    ctx.fill();

    // portrait
    if (who !== 'narrator') {
      ctx.save();
      ctx.translate(px + 8, py);
      ctx.beginPath();
      ctx.arc(0, 0, portraitR, 0, Math.PI * 2);
      ctx.fillStyle = who === 'lou' ? '#ffe3ec' : '#e3f0ff';
      ctx.fill();
      ctx.clip();
      if (who === 'lou') Sprites.louFace(ctx, 0, 6, 1.1);
      else Sprites.eliasFace(ctx, 0, 6, 1.1);
      ctx.restore();
      // ring
      ctx.beginPath();
      ctx.arc(px + 8, py, portraitR, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    const textX = who === 'narrator' ? x + 28 : px + portraitR + 28;
    const textW = (x + w - 24) - textX;

    // name
    ctx.textAlign = 'left';
    ctx.fillStyle = accent;
    ctx.font = '800 18px Nunito, system-ui, sans-serif';
    const name = who === 'lou' ? 'LOU' : who === 'elias' ? 'ELIAS' : '';
    if (name) ctx.fillText(name, textX, y + 34);

    // text (wrapped, typewriter)
    ctx.fillStyle = '#3a2f44';
    ctx.font = (who === 'narrator' ? 'italic ' : '') + '600 22px Nunito, system-ui, sans-serif';
    const shownText = line.text.slice(0, this.shown);
    this._wrap(ctx, shownText, textX, y + (name ? 62 : 46), textW, 28);

    // prompt
    if (this.shown >= line.text.length) {
      const blink = (Math.sin(performance.now() / 250) > 0);
      if (blink) {
        ctx.fillStyle = accent;
        ctx.font = '700 16px Nunito, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('▶ enter', x + w - 18, y + boxH - 14);
      }
    }
  }

  _wrap(ctx, text, x, y, maxW, lh) {
    const words = text.split(' ');
    let line = '';
    let yy = y;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, yy);
        line = word;
        yy += lh;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, yy);
  }
}
