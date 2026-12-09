// Neon Orbit Pinball — deterministic screenshot scenes.
// Open the game with ?shot=start|play|ramp|end&seed=1 and it renders one
// fixed scene instead of starting the live game, so the screenshots are
// exact renders of the game's own code, reproducible from the seed.
// Each scene sets the table up by hand and then steps the physics a fixed
// number of fixed steps, so the ball is caught mid-action.
import { mulberry32 } from './config.js';
import { makeBall } from './physics.js';
import { addScore } from './table.js';

const FIXED_DT = 1 / 120;

function stepPhysics(game, steps) {
  for (let i = 0; i < steps; i++) {
    game.stepFixed(FIXED_DT);
  }
}

function baseScene(game, seed) {
  game.phase = 'playing';
  game.now = 0;
  game.state.time = 0;
  game.state.score = 0;
  game.state.multiplier = 1;
  game.state.ballsLeft = 3;
  game.state.ballSaveUntil = 0;
  // A seeded starfield jitter is already fixed in render.js; the seed here
  // drives any scene randomness so the same seed always gives the same shot.
  game.rand = mulberry32(seed);
}

export function setupShot(game, name, seed = 1) {
  baseScene(game, seed);
  const state = game.state;

  if (name === 'start') {
    game.phase = 'title';
    game.ball = null;
    return;
  }

  if (name === 'play') {
    state.score = 12450;
    state.multiplier = 3;
    state.ballsLeft = 2;
    state.rollovers[0].lit = true;
    state.rollovers[1].lit = true;
    state.bumpers[0].flash = 0.7;
    state.bumpers[2].flash = 0.4;
    state.spinner.spin = 12;
    game.ball = makeBall(330, 640);
    game.ball.vx = 260;
    game.ball.vy = -720;
    game.flippers.right.pressed = true;
    stepPhysics(game, 42);
    game.flippers.right.pressed = false;
    return;
  }

  if (name === 'ramp') {
    state.score = 8750;
    state.multiplier = 2;
    state.ballsLeft = 3;
    state.rollovers[0].lit = true;
    state.bumpers[1].flash = 0.9;
    game.ball = makeBall(118, 214);
    state.ramp.riding = true;
    state.ramp.t = 0.45;
    state.ramp.flash = 1;
    addScore(state, 250, 0);
    state.message = 'RAMP! +250';
    state.messageUntil = 999;
    game.now = 0;
    return;
  }

  if (name === 'end') {
    game.phase = 'gameover';
    state.score = 24300;
    state.highScore = 24300;
    state.ballsLeft = 0;
    game.ball = null;
    return;
  }

  // Unknown shot name: fall back to the title screen.
  game.phase = 'title';
  game.ball = null;
}
