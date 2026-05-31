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
code += `;(function(){ window.__t = { game: new Game((${makeCtx.toString()})()), Input, Lou, Elias, Banana, Chicken, Collectible, EmojiHazard, GY, LEVELS, PHYS, moveAndCollide }; })();`;
vm.runInContext(code, sandbox, { filename: 'bundle.js' });

const { game, Input, Banana, Chicken, EmojiHazard, GY, PHYS, moveAndCollide } = sandbox.window.__t;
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

// ===== new-mechanic tests =====
game.startGame(); game.state = 'play'; game.dialogue = null;
const L = game.lou, E = game.elias;

// --- banana throw + cooldown ---
L.bananaCd = 0; L.singeTimer = 0;
const b = L.tryThrowBanana();
check('banana throw returns a Banana', b instanceof Banana);
check('banana sets cooldown', L.bananaCd > 0);
check('banana on cooldown returns null', L.tryThrowBanana() === null);

// --- banana hits Elias -> stun ---
E.x = L.x + 200; E.y = GY - E.h; E.state = 'chase'; E.catchCooldown = 0; E.stateTimer = 0;
const bn = new Banana(E.cx, E.cy, 1); bn.vx = 0; bn.vy = 0; bn.g = 0;
game.bananas = [bn]; game.emojis = []; game.chickens = []; game.collectibles = [];
game._updatePlay(1 / 60);
check('banana hit stuns Elias', E.state === 'stunned');

// --- dash + cooldown ---
L.dashCd = 0; L.singeTimer = 0;
check('dash starts', L.tryDash() === true && L.dashing === true);
check('dash on cooldown blocked', L.tryDash() === false);

// --- double jump bookkeeping ---
L.doJump('ground'); check('ground jump -> 1 jump used, upward vel', L.jumps === 1 && L.vy === PHYS.JUMP);
L.doJump('double'); check('double jump -> 2 jumps used, upward vel', L.jumps === 2 && L.vy === PHYS.DOUBLE);

// --- second degree confuses Elias ---
game.jokeCd = 0; E.state = 'chase'; E.stateTimer = 0; E.x = L.x + 100; E.y = GY - E.h;
const jokesBefore = game.stats.jokes;
game._trySecondDegree();
check('second-degree confuses Elias', E.state === 'confused');
check('second-degree counts + cools down', game.stats.jokes === jokesBefore + 1 && game.jokeCd > 0);

// --- overlove trigger ---
game.overloveTimer = 0; game.overloveCd = 0; game.pressure = 1;
game._triggerOverlove();
check('overlove mode engages', game.overloveTimer > 0);

// --- Lost State capture + recovery ---
game.startGame(); game.state = 'play'; game.dialogue = null;
const L2 = game.lou, E2 = game.elias;
L2.invTimer = 0; L2.dashTimer = 0; L2.recoverGrace = 0; L2.lostState = false;
check('enterLost engages Lost State', L2.enterLost() === true && L2.lostState === true);
check('Lost State shows singe visual', L2.isSinge === true);
check('cannot re-enter Lost State while already lost', L2.enterLost() === false);
game._recoverLou();
check('recovery exits Lost State', L2.lostState === false);
check('recovery grants brief grace', L2.recoverGrace > 0);
check('grace blocks immediate re-capture', L2.enterLost() === false);
L2.recoverGrace = 0;
check('after grace, Lost State can trigger again', L2.enterLost() === true);

// --- one-way platform: pass up through, land on top ---
const plat = { x: 0, y: 100, w: 100, h: 18, oneWay: true };
const up = { x: 40, y: 120, w: 20, h: 20, vx: 0, vy: -1800, onGround: false }; // rising into platform
moveAndCollide(up, [plat], 1 / 60);
check('one-way: rising box passes through', up.y < 118 && !up.onGround);
const down = { x: 40, y: 78, w: 20, h: 20, vx: 0, vy: 1800, onGround: false }; // falling onto platform
moveAndCollide(down, [plat], 1 / 60);
check('one-way: falling box lands on top', down.onGround === true && Math.abs((down.y + down.h) - plat.y) < 1);

// --- moving platform carry ---
const mp = { x: 0, y: 100, w: 100, h: 18, oneWay: true, dx: 7, dy: 0 };
const rider = { x: 40, y: 78, w: 20, h: 20, vx: 0, vy: 1800, onGround: false };
moveAndCollide(rider, [mp], 1 / 60);
check('rider carried by moving platform', rider.onGround && Math.abs(rider.x - 47) < 0.001);

// --- bounce pad launches upward ---
const bp = { x: 0, y: 100, w: 80, h: 16, oneWay: true, bounce: true };
const faller = { x: 30, y: 60, w: 20, h: 20, vx: 0, vy: 1800, onGround: false };
const binfo = moveAndCollide(faller, [bp], 1 / 60);
check('bounce pad launches the faller upward', faller.vy < 0 && binfo.bounced === true && !faller.onGround);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
