/* =========================================================================
   input.js — keyboard + touch input. Exposes edge-detection ("pressed")
   and held state. Designed so the game loop polls each frame.
   ========================================================================= */
'use strict';

const Input = (() => {
  const held = {};       // currently down
  const pressed = {};    // went down this frame (consumed by consume())
  const released = {};

  const MAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
    ArrowDown: 'down', KeyS: 'down',
    Enter: 'confirm', NumpadEnter: 'confirm',
    Escape: 'pause',
    KeyM: 'mute',
    KeyR: 'restart',
    KeyJ: 'banana', KeyF: 'banana',
    ShiftLeft: 'dash', ShiftRight: 'dash', KeyK: 'dash',
    KeyL: 'joke', KeyX: 'joke',
    Digit1: 'opt1', Digit2: 'opt2', Digit3: 'opt3',
  };

  function setAction(action, down) {
    if (down) {
      if (!held[action]) pressed[action] = true;
      held[action] = true;
    } else {
      if (held[action]) released[action] = true;
      held[action] = false;
    }
  }

  window.addEventListener('keydown', (e) => {
    const a = MAP[e.code];
    if (a) { setAction(a, true); e.preventDefault(); }
  }, { passive: false });

  window.addEventListener('keyup', (e) => {
    const a = MAP[e.code];
    if (a) { setAction(a, false); e.preventDefault(); }
  }, { passive: false });

  // Touch controls: left half = move (tap left/right), right half = jump.
  // Also a small on-screen control scheme handled in main via zones.
  function bindTouch(canvas) {
    const zones = []; // {x0,x1,action} in canvas-relative fraction
    function touchAt(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      const fx = (clientX - r.left) / r.width;
      return fx;
    }
    function handle(e, down) {
      e.preventDefault();
      // reset directional holds, recompute from active touches
      if (down) {
        for (const t of e.touches) {
          const fx = touchAt(t.clientX, t.clientY);
          if (fx < 0.18) setAction('left', true);
          else if (fx < 0.36) setAction('right', true);
          else setAction('jump', true);
        }
      }
      if (e.touches.length === 0) {
        setAction('left', false); setAction('right', false); setAction('jump', false);
      } else {
        // recompute which are held
        let l = false, r = false, j = false;
        for (const t of e.touches) {
          const fx = touchAt(t.clientX, t.clientY);
          if (fx < 0.18) l = true; else if (fx < 0.36) r = true; else j = true;
        }
        setAction('left', l); setAction('right', r); setAction('jump', j);
        setAction('confirm', j);
      }
    }
    canvas.addEventListener('touchstart', (e) => handle(e, true), { passive: false });
    canvas.addEventListener('touchmove', (e) => handle(e, true), { passive: false });
    canvas.addEventListener('touchend', (e) => handle(e, false), { passive: false });
    canvas.addEventListener('touchcancel', (e) => handle(e, false), { passive: false });
  }

  return {
    bindTouch,
    held(a) { return !!held[a]; },
    // consume a press edge (returns true once per physical press)
    consume(a) { if (pressed[a]) { pressed[a] = false; return true; } return false; },
    consumeReleased(a) { if (released[a]) { released[a] = false; return true; } return false; },
    // call at end of frame to clear edge buffers not consumed
    endFrame() { for (const k in pressed) pressed[k] = false; for (const k in released) released[k] = false; },
  };
})();
