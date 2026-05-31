/* Regression test for the "Elias never appears / stops chasing" bug.
   Drives Lou running right at full speed on flat ground and asserts Elias
   stays a bounded, on-screen distance behind her the whole time. Dev-only. */
'use strict';
const fs = require('fs');
const vm = require('vm');

function makeCtx() {
  const grad = { addColorStop() {} };
  return new Proxy({}, { get(t, k) {
    if (k === 'measureText') return () => ({ width: 60 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => grad;
    if (k === 'canvas') return { width: 960, height: 540 };
    if (k in t) return t[k];
    return () => {};
  }, set(t, k, v) { t[k] = v; return true; } });
}
const canvas = { width: 960, height: 540, style: {}, getContext: () => makeCtx(),
  addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) };
const sandbox = { console, Math, Date, JSON, performance: { now: () => Date.now() },
  requestAnimationFrame: () => 0, setTimeout: () => 0, clearTimeout: () => {},
  document: { getElementById: () => canvas }, window: { addEventListener() {}, removeEventListener() {} } };
sandbox.globalThis = sandbox; vm.createContext(sandbox);

const files = ['util', 'input', 'audio', 'particles', 'dialogue', 'sprites', 'backgrounds', 'entities', 'levels', 'game'];
let code = files.map(f => fs.readFileSync(`js/${f}.js`, 'utf8')).join('\n;\n');
code += `;(function(){ window.__t = { game: new Game((${makeCtx.toString()})()), Input, GY, ground }; })();`;
vm.runInContext(code, sandbox, { filename: 'bundle.js' });
const { game, Input, GY, ground } = sandbox.window.__t;

// flat, endless ground; never reach the goal
game.startGame();
game.state = 'play'; game.dialogue = null;
game.solids = [ground(-400, 200000)];
game.movers = []; game.emojis = []; game.chickens = []; game.collectibles = []; game.bananas = [];
game.bouncers = [];
game.level.goalX = 1e9; game.level.worldEndX = 1e9;
game.lou.x = 300; game.lou.y = GY - game.lou.h; game.lou.vx = 0; game.lou.vy = 0;
game.elias.x = 0; game.elias.y = GY - game.elias.h; game.elias.vx = 0; game.elias.vy = 0;
game.elias.spawnGuard = 0;

Input.held = (a) => a === 'right';
let frame = 0;
Input.consume = (a) => (a === 'jump' && frame % 48 === 0);

const dt = 1 / 60;
let pass = 0, fail = 0;
function check(name, cond, extra) { if (cond) { pass++; console.log('  ok  ' + name); } else { fail++; console.error('  FAIL ' + name + (extra ? '  ' + extra : '')); } }

let maxGap = 0, onScreen = 0, settleFrames = 0;
let badNum = false, fellThrough = false, eliasStart = game.elias.x;
const N = 60 * 12; // 12 seconds
for (frame = 0; frame < N; frame++) {
  game.update(dt);
  game.render();
  const e = game.elias, l = game.lou;
  if (!isFinite(e.x) || !isFinite(e.y) || !isFinite(l.x)) badNum = true;
  if (e.y > GY + 120) fellThrough = true;
  if (frame > 120) { // after ~2s settle
    settleFrames++;
    maxGap = Math.max(maxGap, Math.abs(l.cx - e.cx));
    const sx = e.cx - game.cam.x;
    if (sx > -80 && sx < 960 + 80) onScreen++;
  }
}
const visibleFrac = onScreen / settleFrames;
const advanced = game.elias.x - eliasStart;

check('Elias never produces NaN positions', !badNum);
check('Elias never falls through the world', !fellThrough);
check('Elias stays a bounded distance behind Lou', maxGap < 800, `maxGap=${maxGap.toFixed(0)}`);
check('Elias actually chased a long way right', advanced > 2000, `advanced=${advanced.toFixed(0)}`);
check('Elias is on-screen behind Lou ≥85% of the time', visibleFrac >= 0.85, `visible=${(visibleFrac * 100).toFixed(0)}%`);

console.log(`\nmaxGap=${maxGap.toFixed(0)}px  visible=${(visibleFrac * 100).toFixed(0)}%  advanced=${advanced.toFixed(0)}px`);
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
