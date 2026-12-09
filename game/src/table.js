// Neon Orbit Pinball — the table's scoring features and game state.
// This module owns everything the ball can hit for points: pop bumpers,
// rollover lanes (N-E-O), slingshots, drop targets, the spinner and the
// ramp, plus the score, the multiplier, the balls left and the ball save.
import {
  BUMPERS,
  ROLLOVERS,
  SLINGSHOTS,
  DROP_TARGETS,
  SPINNER,
  RAMP,
  SCORES,
  MAX_MULTIPLIER,
  BALLS_PER_GAME,
  TABLE,
} from './config.js';
import { collideCircle, collideSegment, insideCircle } from './physics.js';

export function makeTableState() {
  return {
    score: 0,
    highScore: 0,
    multiplier: 1,
    ballsLeft: BALLS_PER_GAME,
    ballSaveUntil: 0,
    bumpers: BUMPERS.map((b) => ({ ...b, flash: 0 })),
    rollovers: ROLLOVERS.map((r) => ({ ...r, lit: false })),
    slings: SLINGSHOTS.map((s) => ({ ...s, flash: 0 })),
    drops: DROP_TARGETS.map((d) => ({ ...d, down: false })),
    spinner: { ...SPINNER, angle: 0, spin: 0, cooldown: 0 },
    ramp: { riding: false, t: 0, flash: 0 },
    message: '',
    messageUntil: 0,
    time: 0,
  };
}

export function addScore(state, base, now) {
  const gained = base * state.multiplier;
  state.score += gained;
  return gained;
}

export function flashMessage(state, text, now, seconds = 1.6) {
  state.message = text;
  state.messageUntil = now + seconds;
}

function allRolloversLit(state) {
  return state.rollovers.every((r) => r.lit);
}

// Resolve every feature the ball touches this step. `events` collects
// sound names the caller should play (bumper, sling, rollover, target,
// spinner, ramp, jackpot, drain). Returns 'drained' when the ball fell
// out of the bottom of the table.
export function stepFeatures(state, ball, now, events) {
  // Pop bumpers: a firm kick away from the bumper plus points.
  for (const bumper of state.bumpers) {
    if (bumper.flash > 0) bumper.flash -= 1 / 60;
    if (collideCircle(ball, bumper.x, bumper.y, bumper.r, 0.9)) {
      const dx = ball.x - bumper.x;
      const dy = ball.y - bumper.y;
      const d = Math.hypot(dx, dy) || 1;
      const speed = Math.max(620, Math.hypot(ball.vx, ball.vy) * 0.9);
      ball.vx = (dx / d) * speed;
      ball.vy = (dy / d) * speed;
      bumper.flash = 1;
      addScore(state, bumper.score, now);
      events.push('bumper');
    }
  }

  // Rollover lanes: light the letter, and completing N-E-O raises the
  // multiplier by one (up to x5) and relights the lanes.
  for (const lane of state.rollovers) {
    if (!lane.lit && insideCircle(ball, lane.x, lane.y, lane.r + 6)) {
      lane.lit = true;
      addScore(state, SCORES.rollover, now);
      events.push('rollover');
      if (allRolloversLit(state)) {
        state.multiplier = Math.min(MAX_MULTIPLIER, state.multiplier + 1);
        addScore(state, SCORES.neoComplete, now);
        flashMessage(state, `N-E-O! MULTIPLIER x${state.multiplier}`, now, 2);
        for (const other of state.rollovers) other.lit = false;
        events.push('neo');
      }
    }
  }

  // Slingshots: a kick away from the face plus points.
  for (const sling of state.slings) {
    if (sling.flash > 0) sling.flash -= 1 / 60;
    const [x1, y1, x2, y2] = sling.seg;
    if (collideSegment(ball, x1, y1, x2, y2, 0.6)) {
      ball.vx += sling.kick.x;
      ball.vy += sling.kick.y;
      sling.flash = 1;
      addScore(state, SCORES.slingshot, now);
      events.push('sling');
    }
  }

  // Drop targets: knock one down for points; all three down pays a bonus
  // and pops them back up.
  for (const target of state.drops) {
    if (!target.down && collideCircle(ball, target.x, target.y, target.r, 0.3)) {
      target.down = true;
      addScore(state, target.score, now);
      events.push('target');
      if (state.drops.every((d) => d.down)) {
        addScore(state, SCORES.allDropTargets, now);
        flashMessage(state, 'ALL TARGETS DOWN! +1000', now, 2);
        for (const other of state.drops) other.down = false;
        events.push('targets-all');
      }
    }
  }

  // Spinner: each hit spins the vane faster and scores.
  const spinner = state.spinner;
  if (spinner.cooldown > 0) spinner.cooldown -= 1 / 60;
  if (spinner.cooldown <= 0 && collideCircle(ball, spinner.x, spinner.y, spinner.r, 0.55)) {
    spinner.spin = Math.min(24, spinner.spin + 7);
    spinner.cooldown = 0.12;
    addScore(state, spinner.score, now);
    events.push('spinner');
  }
  spinner.angle += spinner.spin * (1 / 60);
  spinner.spin *= 0.985;

  // Ramp mouth: entering fast while moving up-left sends the ball on the
  // ride. At multiplier x5 the ramp pays the jackpot instead.
  const ramp = state.ramp;
  if (ramp.flash > 0) ramp.flash -= 1 / 60;
  if (!ramp.riding && insideCircle(ball, RAMP.mouth.x, RAMP.mouth.y, RAMP.mouth.r)) {
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > RAMP.minEntrySpeed && ball.vy < -120) {
      ramp.riding = true;
      ramp.t = 0;
      ramp.flash = 1;
      if (state.multiplier >= MAX_MULTIPLIER) {
        addScore(state, RAMP.jackpotScore, now);
        flashMessage(state, 'JACKPOT! +5000', now, 2.2);
        events.push('jackpot');
      } else {
        addScore(state, RAMP.score, now);
        flashMessage(state, 'RAMP! +250', now, 1.4);
        events.push('ramp');
      }
    }
  }

  // Drained when the ball falls below the table.
  if (ball.y - ball.r > TABLE.height + 20) return 'drained';
  return 'ok';
}

// Advance a ball that is riding the ramp along its path. Returns true
// while the ride continues; on arrival the ball is released at the exit
// with the exit velocity.
export function stepRampRide(state, ball, dt) {
  const ramp = state.ramp;
  if (!ramp.riding) return false;
  ramp.t += dt / 0.9;
  const path = RAMP.path;
  if (ramp.t >= 1) {
    ramp.riding = false;
    ball.x = RAMP.exit.x;
    ball.y = RAMP.exit.y;
    ball.vx = RAMP.exit.vx;
    ball.vy = RAMP.exit.vy;
    return false;
  }
  const scaled = ramp.t * (path.length - 1);
  const i = Math.floor(scaled);
  const f = scaled - i;
  const a = path[i];
  const b = path[Math.min(i + 1, path.length - 1)];
  ball.x = a[0] + (b[0] - a[0]) * f;
  ball.y = a[1] + (b[1] - a[1]) * f;
  ball.vx = 0;
  ball.vy = 0;
  return true;
}
