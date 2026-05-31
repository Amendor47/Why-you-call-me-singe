/* =========================================================================
   main.js — bootstrap: canvas scaling (letterbox), fixed-ish game loop.
   ========================================================================= */
'use strict';

(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const loading = document.getElementById('loading');

  // crisp-ish scaling: keep internal 960x540, scale CSS to fit viewport
  function resize() {
    const aspect = W / H;
    let cw = window.innerWidth, ch = window.innerHeight;
    if (cw / ch > aspect) cw = ch * aspect; else ch = cw / aspect;
    canvas.style.width = cw + 'px';
    canvas.style.height = ch + 'px';
  }
  window.addEventListener('resize', resize);
  resize();

  Input.bindTouch(canvas);
  // unlock audio on first pointer interaction too (mobile)
  function unlockOnce() { Audio2.unlock(); window.removeEventListener('pointerdown', unlockOnce); }
  window.addEventListener('pointerdown', unlockOnce);

  const game = new Game(ctx);
  if (loading) loading.style.display = 'none';

  let last = performance.now();
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05;          // clamp big stalls (tab switch)
    if (dt < 0) dt = 0;

    game.update(dt);
    game.render();

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // expose for debugging in console
  window.__game = game;
})();
