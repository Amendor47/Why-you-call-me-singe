/* Headless smoke test: stub canvas/DOM, load game modules as ONE script
   (mirrors how the browser shares lexical scope across <script> tags),
   drive through title -> all 5 levels -> ending. Dev-only. */
'use strict';
const fs = require('fs');
const vm = require('vm');

function makeCtx() {
  const grad = { addColorStop() {} };
  return new Proxy({}, {
    get(t, k) {
      if (k === 'measureText') return () => ({ width: 60 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => grad;
      if (k === 'canvas') return { width: 960, height: 540 };
      if (k in t) return t[k];
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
}
const canvas = {
  width: 960, height: 540, style: {},
  getContext: () => makeCtx(), addEventListener() {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }),
};
const sandbox = {
  console, Math, Date, JSON, performance: { now: () => Date.now() },
  requestAnimationFrame: () => 0, setTimeout: () => 0, clearTimeout: () => {},
  document: { getElementById: (id) => (id === 'game' ? canvas : null) },
  window: { addEventListener() {}, removeEventListener() {} },
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

const files = ['util', 'input', 'audio', 'particles', 'dialogue', 'sprites', 'backgrounds', 'entities', 'levels', 'game'];
let combined = files.map(f => fs.readFileSync(`js/${f}.js`, 'utf8')).join('\n;\n');

// driver appended into the SAME script scope so it can see Game/Input/etc.
combined += `
;(function () {
  const ctx = (${makeCtx.toString()})();
  const game = new Game(ctx);
  window.__test = { game, Input };
})();
`;

vm.runInContext(combined, sandbox, { filename: 'bundle.js' });

const { game, Input } = sandbox.window.__test;

let frame = 0;
let hold = { right: true };
Input.held = (a) => !!hold[a];
Input.consume = (a) => {
  if (a === 'jump' && frame % 25 === 0) return true;
  if (a === 'confirm' && frame % 4 === 0) return true;
  return false;
};

const dt = 1 / 60;
let lastWorld = -1, totalSinge = 0;

game._updateTitle = function () {};
game.startGame();

const MAX = 60 * 60 * 3;
for (frame = 0; frame < MAX; frame++) {
  game.update(dt);
  game.render();
  if (game.level && game.level.meta.world !== lastWorld) {
    lastWorld = game.level.meta.world;
    console.log(`-> world ${lastWorld} (${game.level.meta.title}) state=${game.state}`);
  }
  if (game.state === 'play' && game.lou) {
    // keep her grounded (harness can't platform) and march toward the goal
    game.lou.y = game.level.spawn.y;
    game.lou.vy = 0;
    game.lou.x += 8;
    if (game.lou.singeTimer > 0) totalSinge++;
  }
  if (game.state === 'ending') {
    console.log(`-> ENDING: ${game.endingType} (catches=${game.stats.catches}, chickens=${game.stats.chickens})`);
    for (let k = 0; k < 300; k++) { game.update(dt); game.render(); if (!game.dialogue) break; }
    break;
  }
}

if (game.state !== 'ending' && lastWorld < 5) {
  console.error(`FAIL: never finished. world=${lastWorld} state=${game.state}`);
  process.exit(1);
}
console.log(`OK: reached world ${lastWorld}, state=${game.state}, singeFrames=${totalSinge}. No runtime errors.`);
