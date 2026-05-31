/* =========================================================================
   levels.js — data for the five worlds. Each level is a long horizontal
   stage. Solids = ground segments + floating platforms (AABB rects).
   Pits are gaps in the ground. Props are background narrative details.
   ========================================================================= */
'use strict';

const GY = 472;          // ground top (y)
const GROUND_H = 120;

// helper: a solid rect
function R(x, y, w, h) { return { x, y, w, h }; }
// helper: a ground segment from x0..x1
function ground(x0, x1) { return R(x0, GY, x1 - x0, GROUND_H); }
// floating platform; y is top
function plat(x, y, w) { return R(x, y, w, 20); }

const LEVELS = [
  // ===================================================================
  // 1 — CAMPUS OF DOOM
  {
    meta: { world: 1, title: 'Campus of Doom', subtitle: 'College of Europe — last month' },
    theme: 'campus',
    spawn: { x: 80, y: GY - 56 },
    goalX: 4300,
    worldEndX: 4600,
    solids: [
      ground(-40, 1180),
      ground(1320, 2200),
      ground(2360, 3200),
      ground(3360, 4600),
      plat(1180, GY - 110, 140),
      plat(1330, GY - 170, 120),
      plat(2210, GY - 120, 150),
      plat(2520, GY - 200, 120),
      plat(2820, GY - 150, 120),
      plat(3210, GY - 110, 150),
      plat(3700, GY - 170, 140),
      plat(4000, GY - 240, 120),
    ],
    chickens: [{ x: 1360, y: GY - 210 }, { x: 4020, y: GY - 280 }],
    movers: [{ x: 1180, y: GY - 90, w: 110, axis: 'x', range: 90, speed: 1.1 }],
    collectibles: [
      { x: 1335, y: GY - 250, kind: 'croissant' },
      { x: 2540, y: GY - 250, kind: 'letter' },     // hidden romantic note up high
      { x: 4030, y: GY - 320, kind: 'hoodie' },
    ],
    emojis: [
      { x: 900, y: GY - 60, text: 'Good morning Lou ☀️' },
      { x: 2600, y: GY - 250, text: 'are you awake?' },
      { x: 3500, y: GY - 60, kind: '🥺', w: 56, h: 56 },
    ],
    props: [
      { type: 'locker', x: 300, y: GY }, { type: 'locker', x: 360, y: GY },
      { type: 'vending', x: 650, y: GY },
      { type: 'bike', x: 1500, y: GY }, { type: 'bike', x: 1560, y: GY },
      { type: 'locker', x: 2900, y: GY }, { type: 'locker', x: 2960, y: GY },
      { type: 'vending', x: 3300, y: GY },
    ],
    chase: { enabled: true, startX: -260, speed: 188 },
    intro: [
      { who: 'narrator', text: 'Bruges. The last month of studies. The plan was simple: beach, croissants, peace.' },
      { who: 'elias', text: 'Lou! I folded your hoodie. And ironed it. And labeled it.' },
      { who: 'lou', text: 'Elias… it was ONE hoodie. You are doing too much.' },
      { who: 'elias', text: 'I can do more. I WILL do more.' },
      { who: 'lou', text: 'Okay. New plan. I run to Paris.' },
    ],
    outro: { line: 'Lou… why you run from destiny?' },
  },

  // ===================================================================
  // 2 — BEACH EPISODE
  {
    meta: { world: 2, title: 'Beach Episode', subtitle: 'an absurd North Sea afternoon' },
    theme: 'beach',
    spawn: { x: 80, y: GY - 56 },
    goalX: 4500,
    worldEndX: 4800,
    solids: [
      ground(-40, 1000),
      ground(1160, 1900),
      ground(2060, 2700),
      ground(2900, 3500),
      ground(3700, 4800),
      plat(1000, GY - 120, 130),
      plat(1240, GY - 190, 120),
      plat(1900, GY - 130, 130),
      plat(2700, GY - 140, 130),
      plat(2980, GY - 210, 120),
      plat(3260, GY - 150, 120),
      plat(3520, GY - 120, 150),
      plat(3950, GY - 200, 130),
    ],
    chickens: [{ x: 1270, y: GY - 230 }, { x: 3000, y: GY - 250 }],
    movers: [
      { x: 1040, y: GY - 150, w: 110, axis: 'y', range: 70, speed: 1.3 },
      { x: 2760, y: GY - 160, w: 110, axis: 'x', range: 110, speed: 1.0 },
    ],
    collectibles: [
      { x: 1280, y: GY - 270, kind: 'photo' },
      { x: 2990, y: GY - 290, kind: 'croissant' },
      { x: 3970, y: GY - 280, kind: 'ticket' },
    ],
    emojis: [
      { x: 700, y: GY - 60, text: 'I booked beach 🏖️' },
      { x: 2300, y: GY - 60, kind: '😘', w: 56, h: 56 },
      { x: 3300, y: GY - 200, text: 'one couple photo?' },
    ],
    props: [
      { type: 'umbrella', x: 250, y: GY }, { type: 'towel', x: 450, y: GY },
      { type: 'sandcastle', x: 850, y: GY }, { type: 'umbrella', x: 2200, y: GY },
      { type: 'towel', x: 3000, y: GY }, { type: 'sandcastle', x: 4100, y: GY },
    ],
    chase: { enabled: true, startX: -280, speed: 196 },
    intro: [
      { who: 'narrator', text: 'The beach. Grey water. Brave swimmers. A seagull eyeing your fries.' },
      { who: 'elias', text: 'I booked beach. For us. I also booked sunset. And a violinist.' },
      { who: 'lou', text: 'You booked… the sunset?' },
      { who: 'elias', text: 'Backup sunset too. In case first one is shy.' },
    ],
    outro: { line: 'I made sandwich for us…' },
  },

  // ===================================================================
  // 3 — LAUNDRY HELL
  {
    meta: { world: 3, title: 'Laundry Hell', subtitle: 'he folded everything. EVERYTHING.' },
    theme: 'laundry',
    spawn: { x: 80, y: GY - 56 },
    goalX: 4400,
    worldEndX: 4700,
    solids: [
      ground(-40, 800),
      ground(980, 1500),
      ground(1680, 2400),
      ground(2580, 3300),
      ground(3500, 4700),
      // towers of folded clothes act as stepped platforms
      plat(800, GY - 100, 140),
      plat(1040, GY - 170, 110),
      plat(1300, GY - 240, 120),
      plat(1560, GY - 150, 120),
      plat(2000, GY - 120, 130),
      plat(2300, GY - 210, 120),
      plat(2620, GY - 160, 130),
      plat(2950, GY - 250, 120),
      plat(3250, GY - 140, 130),
      plat(3800, GY - 200, 130),
      plat(4080, GY - 280, 120),
    ],
    chickens: [{ x: 1330, y: GY - 280 }, { x: 2980, y: GY - 290 }],
    // OPTIONAL wall-jump shaft above the ground (secret); main route stays clear
    walls: [R(1772, GY - 330, 22, 180), R(1858, GY - 330, 22, 180)],
    movers: [{ x: 2300, y: GY - 130, w: 100, axis: 'y', range: 90, speed: 1.4 }],
    collectibles: [
      { x: 1335, y: GY - 320, kind: 'hoodie' },
      { x: 1820, y: GY - 372, kind: 'letter' },      // reward at the top of the shaft
      { x: 2990, y: GY - 330, kind: 'croissant' },
    ],
    emojis: [
      { x: 600, y: GY - 60, kind: '😔', w: 56, h: 56 },
      { x: 1900, y: GY - 60, text: 'I matched your socks' },
      { x: 3400, y: GY - 60, text: 'by color AND mood' },
    ],
    props: [
      { type: 'laundry', x: 200, y: GY }, { type: 'laundry', x: 500, y: GY },
      { type: 'iron', x: 1750, y: GY }, { type: 'laundry', x: 2700, y: GY },
      { type: 'iron', x: 3600, y: GY }, { type: 'laundry', x: 4200, y: GY },
    ],
    chase: { enabled: true, startX: -260, speed: 204 },
    intro: [
      { who: 'narrator', text: 'Mountains of laundry. All folded. All labeled. All… with little notes.' },
      { who: 'elias', text: 'I matched your socks. By color. And by mood.' },
      { who: 'lou', text: 'Socks do not have moods, Elias.' },
      { who: 'elias', text: 'Yours do. The blue ones are melancholic.' },
    ],
    outro: { line: 'You don’t understand my love language…' },
  },

  // ===================================================================
  // 4 — THE CRINGE DM CAVERNS
  {
    meta: { world: 4, title: 'The Cringe DM Caverns', subtitle: '147 unread messages' },
    theme: 'caverns',
    spawn: { x: 80, y: GY - 56 },
    goalX: 4600,
    worldEndX: 4900,
    solids: [
      ground(-40, 700),
      ground(900, 1300),
      ground(1500, 2000),
      ground(2200, 2800),
      ground(3000, 3600),
      ground(3850, 4900),
      plat(700, GY - 110, 120),
      plat(960, GY - 190, 110),
      plat(1220, GY - 260, 110),
      plat(1480, GY - 150, 120),
      plat(1820, GY - 220, 110),
      plat(2120, GY - 130, 120),
      plat(2480, GY - 210, 110),
      plat(2780, GY - 280, 110),
      plat(3120, GY - 150, 120),
      plat(3460, GY - 230, 110),
      plat(3760, GY - 300, 110),
      plat(4100, GY - 180, 130),
    ],
    chickens: [{ x: 1240, y: GY - 300 }, { x: 2800, y: GY - 320 }, { x: 3780, y: GY - 340 }],
    movers: [
      { x: 1480, y: GY - 150, w: 96, axis: 'y', range: 100, speed: 1.5 },
      { x: 3120, y: GY - 150, w: 96, axis: 'x', range: 120, speed: 1.2 },
    ],
    collectibles: [
      { x: 1240, y: GY - 340, kind: 'letter' },
      { x: 2800, y: GY - 360, kind: 'letter' },
      { x: 3780, y: GY - 380, kind: 'photo' },
    ],
    emojis: [
      { x: 500, y: GY - 60, text: 'why you ignore me?' },
      { x: 1350, y: GY - 60, kind: '😭', w: 58, h: 58 },
      { x: 2050, y: GY - 60, text: 'seen 14:02' },
      { x: 2900, y: GY - 60, kind: '😭', w: 58, h: 58 },
      { x: 3650, y: GY - 60, text: 'k.' },
    ],
    props: [
      { type: 'notif', x: 300, y: GY - 230 }, { type: 'notif', x: 1100, y: GY - 320 },
      { type: 'notif', x: 2400, y: GY - 260 }, { type: 'notif', x: 3300, y: GY - 360 },
    ],
    chase: { enabled: true, startX: -240, speed: 212 },
    intro: [
      { who: 'narrator', text: 'A cave made of notifications. They glow. They judge. They are unread.' },
      { who: 'elias', text: 'Why you ignore me? I sent you 41 good-mornings.' },
      { who: 'lou', text: 'It is 9pm, Elias.' },
      { who: 'elias', text: 'Good morning for tomorrow. Efficiency.' },
    ],
    outro: { line: 'You laughed at me… was that irony?' },
  },

  // ===================================================================
  // 5 — ESCAPE TO PARIS
  {
    meta: { world: 5, title: 'Escape to Paris', subtitle: 'the last train, the rain, the tower' },
    theme: 'paris',
    spawn: { x: 80, y: GY - 56 },
    goalX: 5000,
    worldEndX: 5300,
    solids: [
      ground(-40, 900),
      ground(1100, 1700),
      ground(1900, 2500),
      ground(2700, 3300),
      ground(3500, 4100),
      ground(4300, 5300),
      plat(900, GY - 120, 150),
      plat(1180, GY - 200, 120),
      plat(1700, GY - 130, 140),
      plat(1980, GY - 210, 120),
      plat(2280, GY - 150, 120),
      plat(2560, GY - 230, 120),
      plat(2860, GY - 160, 120),
      plat(3160, GY - 240, 120),
      plat(3560, GY - 140, 140),
      plat(3860, GY - 220, 120),
      plat(4140, GY - 160, 130),
    ],
    chickens: [{ x: 1200, y: GY - 240 }, { x: 2580, y: GY - 270 }, { x: 3880, y: GY - 260 }],
    movers: [
      { x: 1700, y: GY - 150, w: 110, axis: 'x', range: 120, speed: 1.0 },
      { x: 2700, y: GY - 170, w: 100, axis: 'y', range: 90, speed: 1.3 },
    ],
    // a dreamlike low-gravity stretch where Lou imagines arriving in peace
    dreamZones: [{ x0: 2280, x1: 3300 }],
    collectibles: [
      { x: 1210, y: GY - 280, kind: 'ticket' },
      { x: 2580, y: GY - 310, kind: 'croissant' },
      { x: 3890, y: GY - 300, kind: 'ticket' },
    ],
    emojis: [
      { x: 600, y: GY - 60, text: 'wait for me ❤️' },
      { x: 2000, y: GY - 60, kind: '😭', w: 58, h: 58 },
      { x: 3000, y: GY - 60, text: 'I have 200 roses' },
      { x: 4000, y: GY - 60, kind: '🥺', w: 58, h: 58 },
    ],
    props: [
      { type: 'train', x: 350, y: GY }, { type: 'metro', x: 1400, y: GY },
      { type: 'metro', x: 2900, y: GY }, { type: 'lamp', x: 3700, y: GY },
      { type: 'lamp', x: 4500, y: GY },
    ],
    chase: { enabled: true, startX: -220, speed: 220 },
    intro: [
      { who: 'narrator', text: 'Gare. Rain on the platforms. One train left for Paris. One.' },
      { who: 'elias', text: 'Lou! I bought a ticket. And the seat next to you. And the two behind. Just in case.' },
      { who: 'lou', text: 'I just want croissant and peace.' },
      { who: 'elias', text: 'I packed croissant. And peace. In a small jar.' },
    ],
    outro: { line: 'Why you call me singe?' },
    isFinal: true,
  },
];
