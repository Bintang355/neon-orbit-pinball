// Neon Orbit Pinball — table geometry and tuning constants.
// The table is a portrait playfield, 720 x 1080 internal units, drawn on a
// canvas that scales to the browser window. All coordinates are in table units.
export const TABLE = {
  width: 720,
  height: 1080,
  wallLeft: 40,
  wallRight: 680,
  ballRadius: 11,
  gravity: 1500,
  maxBallSpeed: 2600,
  flipperLength: 108,
  flipperRestDeg: 30,
  flipperUpDeg: -32,
  flipperUpSpeed: 26, // radians per second while rising
  flipperDownSpeed: 16, // radians per second while falling
  plungerLaneX: 620, // divider between playfield and plunger lane
  plungerBallX: 650,
  plungerBallY: 1000,
  ballSaveSeconds: 8,
};

// Outer boundary of the playfield as line segments (x1, y1, x2, y2).
// The top is a rounded arc approximated with short segments; the bottom
// guides the ball toward the flippers, with outlanes on both sides.
export const WALLS = [
  // Top arc, left to right.
  [40, 210, 58, 128],
  [58, 128, 118, 72],
  [118, 72, 205, 44],
  [205, 44, 360, 34],
  [360, 34, 515, 44],
  [515, 44, 602, 72],
  [602, 72, 662, 128],
  [662, 128, 680, 210],
  // Left outer wall down to the inlane guide.
  [40, 210, 40, 880],
  [40, 880, 150, 1002],
  // Left outlane divider.
  [152, 828, 152, 952],
  // Right outer wall (plunger lane) down to the bottom.
  [680, 210, 680, 1010],
  [680, 1010, 600, 1010],
  // Plunger lane divider: playfield side of the lane.
  [620, 320, 620, 880],
  [620, 880, 522, 1002],
  // Right outlane divider.
  [568, 828, 568, 952],
];

// Pop bumpers: three round bumpers in the upper table.
export const BUMPERS = [
  { x: 232, y: 332, r: 37, score: 100, key: 'bumper-left' },
  { x: 360, y: 282, r: 37, score: 100, key: 'bumper-top' },
  { x: 488, y: 332, r: 37, score: 100, key: 'bumper-right' },
];

// Rollover lanes spelling N-E-O across the top.
export const ROLLOVERS = [
  { x: 178, y: 132, r: 17, letter: 'N' },
  { x: 360, y: 112, r: 17, letter: 'E' },
  { x: 542, y: 132, r: 17, letter: 'O' },
];

// Slingshots: triangular kickers above each flipper, as two segments each.
// Each entry is [x1, y1, x2, y2] of the face the ball hits, plus the kick.
export const SLINGSHOTS = [
  { seg: [168, 806, 236, 866], kick: { x: 260, y: -520 }, key: 'sling-left' },
  { seg: [552, 806, 484, 866], kick: { x: -260, y: -520 }, key: 'sling-right' },
];

// Drop targets on the left wall: knock all three down for a bonus.
export const DROP_TARGETS = [
  { x: 76, y: 470, r: 15, score: 150, key: 'drop-1' },
  { x: 76, y: 532, r: 15, score: 150, key: 'drop-2' },
  { x: 76, y: 594, r: 15, score: 150, key: 'drop-3' },
];

// Spinner in the middle of the table.
export const SPINNER = { x: 360, y: 560, r: 16, score: 25 };

// The ramp: a glowing arc the ball can ride from the upper left to the
// upper right inlane. The mouth is a sensor circle; entering it fast and
// moving up-left sends the ball on the ride.
export const RAMP = {
  mouth: { x: 118, y: 214, r: 24 },
  minEntrySpeed: 620,
  score: 250,
  jackpotScore: 5000,
  // Path the ball follows while riding, as table points (left to right).
  path: [
    [118, 214], [170, 150], [250, 104], [360, 88],
    [470, 104], [550, 150], [596, 196],
  ],
  exit: { x: 596, y: 200, vx: 120, vy: 340 },
};

// Flipper pivots.
export const FLIPPERS = {
  left: { pivot: { x: 258, y: 988 }, side: 'left' },
  right: { pivot: { x: 462, y: 988 }, side: 'right' },
};

// Scoring values that are not attached to a feature above.
export const SCORES = {
  rollover: 75,
  slingshot: 50,
  allDropTargets: 1000,
  neoComplete: 500,
};

export const MAX_MULTIPLIER = 5;
export const BALLS_PER_GAME = 3;

// Deterministic random: mulberry32, so a shot with a fixed seed always
// plays out the same way.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
