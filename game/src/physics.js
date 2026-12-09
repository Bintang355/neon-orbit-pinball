// Neon Orbit Pinball — small circle physics for the ball.
// The ball is a circle; walls and flippers are line segments; bumpers,
// rollovers and targets are circles. Everything runs on a fixed timestep
// so a seeded run is exactly reproducible.

export function makeBall(x, y) {
  return { x, y, vx: 0, vy: 0, r: 11, trail: [] };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Closest point on segment (x1,y1)-(x2,y2) to point (px,py).
export function closestOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = clamp(t, 0, 1);
  return { x: x1 + t * dx, y: y1 + t * dy, t };
}

// Collide the ball with a static segment. Restitution 0.42 keeps the table
// lively without turning it into a trampoline. Returns true on a hit.
export function collideSegment(ball, x1, y1, x2, y2, restitution = 0.42) {
  const c = closestOnSegment(ball.x, ball.y, x1, y1, x2, y2);
  let nx = ball.x - c.x;
  let ny = ball.y - c.y;
  const dSq = nx * nx + ny * ny;
  const r = ball.r;
  if (dSq >= r * r || dSq === 0) return false;
  const d = Math.sqrt(dSq);
  nx /= d;
  ny /= d;
  ball.x = c.x + nx * r;
  ball.y = c.y + ny * r;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
  }
  return true;
}

// Collide the ball with a static circle (bumper body, target, spinner hub).
// Returns true on a hit; the caller decides the scoring and the kick.
export function collideCircle(ball, cx, cy, cr, restitution = 0.42) {
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  const dSq = nx * nx + ny * ny;
  const minD = ball.r + cr;
  if (dSq >= minD * minD || dSq === 0) return false;
  const d = Math.sqrt(dSq);
  nx /= d;
  ny /= d;
  ball.x = cx + nx * minD;
  ball.y = cy + ny * minD;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
  }
  return true;
}

// Test whether the ball's centre is inside a sensor circle (no push-out).
export function insideCircle(ball, cx, cy, cr) {
  const dx = ball.x - cx;
  const dy = ball.y - cy;
  return dx * dx + dy * dy < cr * cr;
}

// A flipper is a segment from a fixed pivot to a tip that swings between
// its rest angle and its raised angle. The segment's surface moves, so a
// ball touching it picks up the tip's velocity — that is what launches the
// ball up the table when the flipper fires.
export function makeFlipper(pivot, side, length) {
  const rest = side === 'left' ? (30 * Math.PI) / 180 : Math.PI - (30 * Math.PI) / 180;
  const up = side === 'left' ? (-32 * Math.PI) / 180 : Math.PI + (32 * Math.PI) / 180;
  return { pivot, side, length, angle: rest, rest, up, angularVel: 0, pressed: false };
}

export function flipperTip(flipper) {
  return {
    x: flipper.pivot.x + Math.cos(flipper.angle) * flipper.length,
    y: flipper.pivot.y + Math.sin(flipper.angle) * flipper.length,
  };
}

// Advance the flipper toward its target angle for dt seconds.
export function stepFlipper(flipper, dt, upSpeed, downSpeed) {
  const target = flipper.pressed ? flipper.up : flipper.rest;
  const speed = flipper.pressed ? upSpeed : downSpeed;
  const prev = flipper.angle;
  const diff = target - flipper.angle;
  const step = Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
  flipper.angle = prev + step;
  flipper.angularVel = dt > 0 ? (flipper.angle - prev) / dt : 0;
}

// Collide the ball with the flipper segment, including the surface velocity
// at the contact point. Returns true on a hit.
export function collideFlipper(ball, flipper) {
  const tip = flipperTip(flipper);
  const c = closestOnSegment(ball.x, ball.y, flipper.pivot.x, flipper.pivot.y, tip.x, tip.y);
  let nx = ball.x - c.x;
  let ny = ball.y - c.y;
  const dSq = nx * nx + ny * ny;
  const r = ball.r;
  if (dSq >= r * r || dSq === 0) return false;
  const d = Math.sqrt(dSq);
  nx /= d;
  ny /= d;
  ball.x = c.x + nx * r;
  ball.y = c.y + ny * r;
  // Surface velocity at the contact point: omega cross (contact - pivot).
  const rx = c.x - flipper.pivot.x;
  const ry = c.y - flipper.pivot.y;
  const svx = -flipper.angularVel * ry;
  const svy = flipper.angularVel * rx;
  const rvx = ball.vx - svx;
  const rvy = ball.vy - svy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    const restitution = 0.25;
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
  }
  return true;
}
