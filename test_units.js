/* Focused tests for interaction paths the brute-force run skips. Dev-only. */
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
code += `;(function(){ window.__t = { game: new Game((${makeCtx.toString()})()), Input, Lou, Elias, Chicken, EmojiHazard, GY, LEVELS }; })();`;
vm.runInContext(code, sandbox, { filename: 'bundle.js' });

const { game, Input, Chicken, EmojiHazard, GY } = sandbox.window.__t;
Input.held = () => false; Input.consume = () => false;
const dt = 1 / 60;
let pass = 0, fail = 0;
function check(name, cond) { if (cond) { pass++; console.log('  ok  ' + name); } else { fail++; console.error('  FAIL ' + name); } }

// --- catch -> singe ---
game.startGame(); game.state = 'play'; game.dialogue = null;
const lou = game.lou, elias = game.elias;
elias.x = lou.x; elias.y = GY - elias.h; elias.catchCooldown = 0; // grounded + overlapping
const before = game.stats.catches;
game._updatePlay(dt);
check('Elias catch increments singe count', game.stats.catches === before + 1);
check('Lou is singe after catch', lou.isSinge === true);

// --- chicken pickup ---
const c = new Chicken(lou.x, lou.y); game.chickens = [c]; game.emojis = [];
lou.singeTimer = 0;
game._updatePlay(dt);
check('chicken taken on overlap', c.taken === true);
check('chicken grants invincibility', lou.invincible === true);

// --- emoji smash while invincible ---
const em = new EmojiHazard(lou.x, lou.y, { kind: '😭', w: 40, h: 40 });
game.emojis = [em]; game.chickens = [];
game._updatePlay(dt);
check('invincible Lou smashes emoji', game.emojis.length === 0);

// --- emoji hurts when vulnerable ---
lou.invTimer = 0; lou.singeTimer = 0; lou.hitFlash = 0;
const em2 = new EmojiHazard(lou.x, lou.y, { kind: '🥺', w: 40, h: 40 });
game.emojis = [em2];
game._updatePlay(dt);
check('vulnerable Lou is hit by emoji wall', lou.hitFlash > 0);

// --- pause toggle ---
game.state = 'play';
Input.consume = (a) => a === 'pause';
game._updatePlay(dt);
check('Esc pauses', game.state === 'paused');
Input.consume = (a) => a === 'pause';
game._updatePaused(dt);
check('Esc resumes', game.state === 'play');
Input.consume = () => false;

// --- ending variants ---
game.stats.catches = 0; game._startEnding();
check('0 catches -> paris ending', game.endingType === 'paris');
game.stats.catches = 3; game._startEnding();
check('few catches -> true ending', game.endingType === 'true');
game.stats.catches = 9; game._startEnding();
check('many catches -> singe ending', game.endingType === 'singe');

// --- render each ending without error ---
for (const c2 of [0, 3, 9]) { game.stats.catches = c2; game._startEnding(); game.dialogue = null; game.render(); }
check('ending screens render', true);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
