/* =========================================================================
   levels.js — data for the five worlds. Each stage is a long horizontal
   run. Solids = ground segments + floating platforms (AABB rects).
   Design rules (cleanup pass):
     - every pit gap is crossed by exactly one aid (platform / mover / bouncer)
     - platforms are purposeful: a crossing, a perch for a pickup, or a climb
     - no filler / over-layered geometry; clear jump rhythm
     - collectibles sit on or just above a platform; chickens on perches
   ========================================================================= */
'use strict';

const GY = 472;          // ground top (y)
const GROUND_H = 120;

function R(x, y, w, h) { return { x, y, w, h }; }
function ground(x0, x1) { return R(x0, GY, x1 - x0, GROUND_H); }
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
      ground(-40, 1180), ground(1320, 2200), ground(2360, 3200), ground(3360, 4600),
      plat(2230, GY - 80, 150),    // bridge the 2200–2360 gap
      plat(3230, GY - 90, 160),    // bridge the 3200–3360 gap
      plat(1320, GY - 160, 130),   // croissant + chicken perch
      plat(3950, GY - 160, 140),   // hoodie + chicken perch
    ],
    movers: [{ x: 1190, y: GY - 70, w: 140, axis: 'x', range: 60, speed: 1.1 }], // crosses 1180–1320
    bouncers: [{ x: 2520, y: GY, w: 84 }],                                       // launches up to the secret note
    chickens: [{ x: 1340, y: GY - 250 }, { x: 3930, y: GY - 250 }],
    collectibles: [
      { x: 1400, y: GY - 250, kind: 'croissant' },
      { x: 2540, y: GY - 190, kind: 'letter' },   // hidden romantic note, reached by the bounce pad
      { x: 4000, y: GY - 250, kind: 'hoodie' },
    ],
    emojis: [
      { x: 760, y: GY - 60, text: 'Good morning Lou ☀️' },
      { x: 2640, y: GY - 60, text: 'are you awake?' },
      { x: 3520, y: GY - 60, kind: '🥺', w: 56, h: 56 },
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
      ground(-40, 1000), ground(1160, 1900), ground(2060, 2700), ground(2900, 3500), ground(3700, 4800),
      plat(1910, GY - 90, 150),    // bridge 1900–2060
      plat(3540, GY - 90, 150),    // bridge 3500–3700
      plat(1240, GY - 160, 130),   // photo + chicken perch
      plat(2960, GY - 160, 140),   // croissant + chicken perch
      plat(3940, GY - 160, 140),   // ticket perch
    ],
    movers: [
      { x: 1010, y: GY - 70, w: 150, axis: 'x', range: 70, speed: 1.0 },   // crosses 1000–1160
      { x: 2710, y: GY - 80, w: 150, axis: 'x', range: 100, speed: 1.0 },  // crosses 2700–2900
    ],
    bouncers: [{ x: 2300, y: GY, w: 84 }],
    chickens: [{ x: 1240, y: GY - 250 }, { x: 2960, y: GY - 250 }],
    collectibles: [
      { x: 1300, y: GY - 250, kind: 'photo' },
      { x: 3010, y: GY - 250, kind: 'croissant' },
      { x: 3990, y: GY - 250, kind: 'ticket' },
    ],
    emojis: [
      { x: 700, y: GY - 60, text: 'I booked beach 🏖️' },
      { x: 2300, y: GY - 60, kind: '😘', w: 56, h: 56 },
      { x: 3300, y: GY - 60, text: 'one couple photo?' },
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
      ground(-40, 800), ground(980, 1500), ground(1680, 2400), ground(2580, 3300), ground(3500, 4700),
      plat(810, GY - 80, 170),     // bridge 800–980
      plat(1510, GY - 90, 170),    // bridge 1500–1680
      plat(3320, GY - 90, 180),    // bridge 3300–3500
      plat(1280, GY - 150, 120),   // climb step toward the hoodie
      plat(1760, GY - 150, 130),   // base of the optional wall-jump shaft
      plat(2960, GY - 160, 140),   // croissant + chicken perch
    ],
    // OPTIONAL wall-jump shaft (secret); the main route stays clear below it
    walls: [R(1772, GY - 330, 22, 180), R(1858, GY - 330, 22, 180)],
    movers: [{ x: 2410, y: GY - 80, w: 160, axis: 'x', range: 90, speed: 1.2 }], // crosses 2400–2580
    bouncers: [],
    chickens: [{ x: 1280, y: GY - 240 }, { x: 2960, y: GY - 250 }],
    collectibles: [
      { x: 1320, y: GY - 240, kind: 'hoodie' },
      { x: 1815, y: GY - 360, kind: 'letter' },   // reward at the top of the shaft
      { x: 3000, y: GY - 250, kind: 'croissant' },
    ],
    emojis: [
      { x: 600, y: GY - 60, kind: '😔', w: 56, h: 56 },
      { x: 2000, y: GY - 60, text: 'I matched your socks' },
      { x: 3000, y: GY - 60, text: 'by color AND mood' },
    ],
    props: [
      { type: 'laundry', x: 200, y: GY }, { type: 'laundry', x: 500, y: GY },
      { type: 'iron', x: 1700, y: GY }, { type: 'laundry', x: 2700, y: GY },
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
      ground(-40, 700), ground(900, 1300), ground(1500, 2000), ground(2200, 2800), ground(3000, 3600), ground(3850, 4900),
      plat(710, GY - 90, 160),     // bridge 700–900
      plat(2010, GY - 90, 160),    // bridge 2000–2200
      plat(2810, GY - 90, 160),    // bridge 2800–3000
      plat(3610, GY - 100, 140),   // bridge 3600–3850 (step 1)
      plat(3740, GY - 185, 120),   // bridge 3600–3850 (step 2) + photo perch
      plat(1220, GY - 160, 120),   // letter perch
      plat(2780, GY - 190, 120),   // letter perch
    ],
    movers: [{ x: 1310, y: GY - 90, w: 160, axis: 'x', range: 100, speed: 1.2 }], // crosses 1300–1500
    bouncers: [{ x: 2300, y: GY, w: 84 }],
    chickens: [{ x: 1240, y: GY - 250 }, { x: 2800, y: GY - 280 }, { x: 3760, y: GY - 290 }],
    collectibles: [
      { x: 1180, y: GY - 250, kind: 'letter' },
      { x: 2820, y: GY - 280, kind: 'letter' },
      { x: 3770, y: GY - 280, kind: 'photo' },
    ],
    emojis: [
      { x: 500, y: GY - 60, text: 'why you ignore me?' },
      { x: 1350, y: GY - 60, kind: '😭', w: 58, h: 58 },
      { x: 2050, y: GY - 60, text: 'seen 14:02' },
      { x: 3050, y: GY - 60, kind: '😭', w: 58, h: 58 },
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
      ground(-40, 900), ground(1100, 1700), ground(1900, 2500), ground(2700, 3300), ground(3500, 4100), ground(4300, 5300),
      plat(910, GY - 90, 150),     // bridge 900–1100
      plat(1710, GY - 90, 150),    // bridge 1700–1900
      plat(2510, GY - 90, 150),    // bridge 2500–2700 (inside the dream zone)
      plat(3310, GY - 90, 160),    // bridge 3300–3500
      plat(1180, GY - 160, 120),   // ticket perch
      plat(2560, GY - 160, 120),   // croissant perch (dream)
      plat(3880, GY - 160, 130),   // ticket perch
    ],
    movers: [{ x: 4110, y: GY - 90, w: 170, axis: 'x', range: 90, speed: 1.0 }], // crosses 4100–4300
    bouncers: [{ x: 3700, y: GY, w: 84 }],
    // a dreamlike low-gravity stretch where Lou imagines arriving in peace
    dreamZones: [{ x0: 2300, x1: 3300 }],
    chickens: [{ x: 1200, y: GY - 250 }, { x: 2560, y: GY - 250 }, { x: 3900, y: GY - 250 }],
    collectibles: [
      { x: 1210, y: GY - 250, kind: 'ticket' },
      { x: 2580, y: GY - 250, kind: 'croissant' },
      { x: 3890, y: GY - 250, kind: 'ticket' },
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
