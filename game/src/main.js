// Neon Orbit Pinball — game loop, state machine and wiring.
// Phases: title -> plunger (ball in the launch lane) -> playing ->
// plunger (next ball) or gameover. P pauses, R restarts, S toggles sound.
// The physics runs on a fixed 1/120 s step so a seeded run is exact.
import { TABLE, WALLS } from './config.js';
import { makeBall, makeFlipper, stepFlipper, collideSegment, collideFlipper } from './physics.js';
import { makeTableState, stepFeatures, stepRampRide, flashMessage } from './table.js';
import { makeSound } from './sound.js';
import { makeInput } from './input.js';
import { render } from './render.js';
import { setupShot } from './shots.js';

const FIXED_DT = 1 / 120;
const HIGH_SCORE_KEY = 'neon-orbit-pinball-high-score';

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const sound = makeSound();
  const state = makeTableState();
  try {
    state.highScore = Number(localStorage.getItem(HIGH_SCORE_KEY) || 0) || 0;
  } catch {
    state.highScore = 0;
  }

  const game = {
    canvas,
    ctx,
    sound,
    state,
    ball: null,
    flippers: {
      left: makeFlipper({ x: 258, y: 988 }, 'left', TABLE.flipperLength),
      right: makeFlipper({ x: 462, y: 988 }, 'right', TABLE.flipperLength),
    },
    plunger: { charge: 0, held: false },
    phase: 'title',
    paused: false,
    now: 0,
    rand: Math.random,
  };

  function saveHighScore() {
    if (state.score > state.highScore) {
      state.highScore = state.score;
      try {
        localStorage.setItem(HIGH_SCORE_KEY, String(state.highScore));
      } catch {
        // Storage unavailable (private mode, file://): the score still shows.
      }
    }
  }

  function spawnBall() {
    game.ball = makeBall(TABLE.plungerBallX, TABLE.plungerBallY);
    game.plunger.charge = 0;
    game.plunger.held = false;
    game.phase = 'plunger';
    state.ballSaveUntil = game.now + TABLE.ballSaveSeconds;
  }

  function startGame() {
    state.score = 0;
    state.multiplier = 1;
    state.ballsLeft = 3;
    state.bumpers.forEach((b) => { b.flash = 0; });
    state.rollovers.forEach((r) => { r.lit = false; });
    state.drops.forEach((d) => { d.down = false; });
    state.spinner.spin = 0;
    state.spinner.angle = 0;
    state.ramp.riding = false;
    state.message = '';
    sound.play('start');
    spawnBall();
  }

  function launchBall() {
    const power = game.plunger.charge;
    game.ball.vy = -(520 + 1500 * power);
    game.ball.vx = 0;
    game.plunger.charge = 0;
    game.phase = 'playing';
    sound.play('launch');
  }

  function onDrain() {
    sound.play('drain');
    if (game.now < state.ballSaveUntil) {
      flashMessage(state, 'BALL SAVE!', game.now, 1.6);
      sound.play('save');
      spawnBall();
      return;
    }
    state.ballsLeft -= 1;
    if (state.ballsLeft > 0) {
      spawnBall();
    } else {
      game.phase = 'gameover';
      game.ball = null;
      saveHighScore();
      sound.play('gameover');
    }
  }

  // One fixed physics step: flippers, gravity, walls, features, ramp, drain.
  function stepFixed(dt) {
    game.now += dt;
    state.time = game.now;
    stepFlipper(game.flippers.left, dt, TABLE.flipperUpSpeed, TABLE.flipperDownSpeed);
    stepFlipper(game.flippers.right, dt, TABLE.flipperUpSpeed, TABLE.flipperDownSpeed);

    const ball = game.ball;
    if (!ball) return;

    if (game.phase === 'plunger') {
      // The ball rests in the launch lane; charging the plunger winds the
      // spring, releasing it fires the ball up the lane.
      ball.x = TABLE.plungerBallX;
      ball.y = TABLE.plungerBallY;
      ball.vx = 0;
      ball.vy = 0;
      if (game.plunger.held) {
        game.plunger.charge = Math.min(1, game.plunger.charge + dt * 1.4);
      }
      return;
    }

    if (state.ramp.riding) {
      stepRampRide(state, ball, dt);
      pushTrail(ball);
      return;
    }

    ball.vy += TABLE.gravity * dt;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > TABLE.maxBallSpeed) {
      ball.vx = (ball.vx / speed) * TABLE.maxBallSpeed;
      ball.vy = (ball.vy / speed) * TABLE.maxBallSpeed;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    for (const [x1, y1, x2, y2] of WALLS) collideSegment(ball, x1, y1, x2, y2);
    collideFlipper(ball, game.flippers.left);
    collideFlipper(ball, game.flippers.right);

    const events = [];
    const result = stepFeatures(state, ball, game.now, events);
    for (const name of events) sound.play(name);
    pushTrail(ball);
    if (result === 'drained') onDrain();
  }

  function pushTrail(ball) {
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 14) ball.trail.shift();
  }

  game.stepFixed = stepFixed;

  const input = makeInput(canvas, {
    onFlipper(side, pressed) {
      game.flippers[side].pressed = pressed;
      if (pressed) sound.play('flipper');
      if (game.phase === 'title' && pressed) startGame();
    },
    onPlunger(held) {
      if (game.phase === 'plunger') {
        if (held) {
          game.plunger.held = true;
        } else if (game.plunger.held) {
          game.plunger.held = false;
          launchBall();
        }
      } else if (game.phase === 'title' && held) {
        startGame();
      }
    },
    onPause() {
      if (game.phase === 'paused') {
        game.phase = game.pausedFrom || 'playing';
      } else if (game.phase === 'playing' || game.phase === 'plunger') {
        game.pausedFrom = game.phase;
        game.phase = 'paused';
      }
    },
    onRestart() {
      if (game.phase === 'gameover' || game.phase === 'paused') startGame();
    },
    onSoundToggle() {
      const on = sound.toggle();
      flashMessage(state, on ? 'SOUND ON' : 'SOUND OFF', game.now, 1);
    },
    onConfirm() {
      if (game.phase === 'title') startGame();
      else if (game.phase === 'gameover') startGame();
    },
    onPointerDown() {
      if (game.phase === 'title') startGame();
    },
  });

  let last = performance.now();
  let acc = 0;
  let raf = 0;
  let running = false;

  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    if (game.phase !== 'paused') {
      acc += dt;
      let guard = 0;
      while (acc >= FIXED_DT && guard < 12) {
        stepFixed(FIXED_DT);
        acc -= FIXED_DT;
        guard++;
      }
      if (guard >= 12) acc = 0;
    }
    render(ctx, game);
    raf = requestAnimationFrame(frame);
  }

  game.start = function start() {
    if (running) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  game.stop = function stop() {
    running = false;
    cancelAnimationFrame(raf);
  };

  // Deterministic screenshot mode: ?shot=start|play|ramp|end&seed=N renders
  // one fixed scene and stops — no loop, no sound.
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    const seed = Number(params.get('seed') || 1) || 1;
    setupShot(game, shot, seed);
    render(ctx, game);
    return game;
  }

  game.start();
  return game;
}

// Boot: the canvas is 720 x 1080 table units, scaled by CSS to fit.
const canvas = document.getElementById('game');
if (canvas) {
  canvas.width = TABLE.width;
  canvas.height = TABLE.height;
  window.__game = createGame(canvas);
}
