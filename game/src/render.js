// Neon Orbit Pinball — canvas rendering in a neon-on-dark style.
// All art is drawn in code: glowing walls, lit bumpers, a starfield, the
// ramp arc and the ball's trail. No images are loaded.
import { TABLE, WALLS, BUMPERS, ROLLOVERS, SLINGSHOTS, DROP_TARGETS, SPINNER, RAMP } from './config.js';
import { flipperTip } from './physics.js';
import { mulberry32 } from './config.js';

const STARS = (() => {
  const rand = mulberry32(20261209);
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rand() * TABLE.width, y: rand() * TABLE.height, r: 0.6 + rand() * 1.6, a: 0.25 + rand() * 0.55 });
  }
  return stars;
})();

function neonLine(ctx, points, color, width, glow) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.stroke();
  ctx.restore();
}

function neonCircle(ctx, x, y, r, color, fill, glow) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = fill;
  ctx.lineWidth = 3;
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, TABLE.height);
  g.addColorStop(0, '#0a0a2e');
  g.addColorStop(0.55, '#070716');
  g.addColorStop(1, '#12081f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, TABLE.width, TABLE.height);
  for (const s of STARS) {
    ctx.globalAlpha = s.a;
    ctx.fillStyle = '#cfe6ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWalls(ctx) {
  neonLine(ctx, [[40, 1010], [40, 210], [58, 128], [118, 72], [205, 44], [360, 34], [515, 44], [602, 72], [662, 128], [680, 210], [680, 1010]], '#37e6ff', 4, 14);
  neonLine(ctx, [[40, 880], [150, 1002]], '#37e6ff', 4, 12);
  neonLine(ctx, [[152, 828], [152, 952]], '#37e6ff', 4, 12);
  neonLine(ctx, [[620, 320], [620, 880], [522, 1002]], '#37e6ff', 4, 12);
  neonLine(ctx, [[568, 828], [568, 952]], '#37e6ff', 4, 12);
  neonLine(ctx, [[680, 1010], [600, 1010]], '#37e6ff', 4, 12);
  // Plunger lane divider cap and the launch arrow.
  neonLine(ctx, [[620, 320], [648, 300], [676, 320]], '#37e6ff', 3, 10);
}

function drawRamp(ctx, rampState) {
  const path = RAMP.path;
  ctx.save();
  ctx.strokeStyle = rampState.flash > 0 ? '#ffe14d' : '#b06bff';
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.shadowColor = rampState.flash > 0 ? '#ffe14d' : '#b06bff';
  ctx.shadowBlur = rampState.flash > 0 ? 26 : 14;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(path[0][0], path[0][1]);
  for (let i = 1; i < path.length; i++) ctx.lineTo(path[i][0], path[i][1]);
  ctx.stroke();
  ctx.restore();
  neonCircle(ctx, RAMP.mouth.x, RAMP.mouth.y, RAMP.mouth.r, '#b06bff', 'rgba(176,107,255,0.12)', 12);
  ctx.save();
  ctx.fillStyle = '#e9d5ff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RAMP', RAMP.mouth.x, RAMP.mouth.y + 4);
  ctx.restore();
}

function drawRollovers(ctx, rollovers) {
  for (const lane of rollovers) {
    const lit = lane.lit;
    neonCircle(ctx, lane.x, lane.y, lane.r, lit ? '#ffe14d' : '#3a3a6e', lit ? 'rgba(255,225,77,0.35)' : 'rgba(58,58,110,0.25)', lit ? 18 : 6);
    ctx.save();
    ctx.fillStyle = lit ? '#fff3a0' : '#8a8ab8';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lane.letter, lane.x, lane.y + 1);
    ctx.restore();
  }
}

function drawBumpers(ctx, bumpers) {
  for (const bumper of bumpers) {
    const flash = bumper.flash > 0 ? bumper.flash : 0;
    const color = flash > 0 ? '#ff5da2' : '#ff2e88';
    neonCircle(ctx, bumper.x, bumper.y, bumper.r, color, flash > 0 ? 'rgba(255,93,162,0.55)' : 'rgba(255,46,136,0.28)', flash > 0 ? 30 : 16);
    neonCircle(ctx, bumper.x, bumper.y, bumper.r * 0.45, '#ffd7ea', 'rgba(255,215,234,0.5)', 10);
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('100', bumper.x, bumper.y + bumper.r + 16);
    ctx.restore();
  }
}

function drawSlingshots(ctx, slings) {
  for (const sling of slings) {
    const flash = sling.flash > 0;
    const color = flash ? '#ffe14d' : '#ff9f1c';
    const [x1, y1, x2, y2] = sling.seg;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    neonLine(ctx, [[x1, y1], [x2, y2]], color, 7, flash ? 22 : 12);
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('50', mx, my - 12);
    ctx.restore();
  }
}

function drawDropTargets(ctx, drops) {
  for (const target of drops) {
    const y = target.down ? target.y + 16 : target.y;
    neonCircle(ctx, target.x, y, target.r, target.down ? '#2c2c54' : '#4dff88', target.down ? 'rgba(44,44,84,0.3)' : 'rgba(77,255,136,0.35)', target.down ? 4 : 14);
  }
  ctx.save();
  ctx.fillStyle = '#b8ffd2';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TARGETS', 76, 440);
  ctx.restore();
}

function drawSpinner(ctx, spinner) {
  neonCircle(ctx, spinner.x, spinner.y, spinner.r + 4, '#37e6ff', 'rgba(55,230,255,0.12)', 10);
  ctx.save();
  ctx.translate(spinner.x, spinner.y);
  ctx.rotate(spinner.angle);
  ctx.strokeStyle = '#e6fbff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.shadowColor = '#37e6ff';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, -spinner.r - 2);
  ctx.lineTo(0, spinner.r + 2);
  ctx.stroke();
  ctx.restore();
}

function drawFlipper(ctx, flipper) {
  const tip = flipperTip(flipper);
  ctx.save();
  ctx.strokeStyle = flipper.side === 'left' ? '#ff5da2' : '#4dff88';
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.shadowColor = flipper.side === 'left' ? '#ff5da2' : '#4dff88';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(flipper.pivot.x, flipper.pivot.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.restore();
  neonCircle(ctx, flipper.pivot.x, flipper.pivot.y, 9, '#ffffff', '#ffffff', 8);
}

function drawBall(ctx, ball) {
  if (!ball) return;
  // Fading trail from the ball's recent positions.
  for (let i = 0; i < ball.trail.length; i++) {
    const p = ball.trail[i];
    const a = (i / ball.trail.length) * 0.45;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = '#9beaff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, ball.r * (0.4 + 0.6 * (i / ball.trail.length)), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.shadowColor = '#aef3ff';
  ctx.shadowBlur = 22;
  const g = ctx.createRadialGradient(ball.x - 3, ball.y - 4, 1, ball.x, ball.y, ball.r + 2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.5, '#b8f4ff');
  g.addColorStop(1, '#37a6ff');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlunger(ctx, charge, ballInLane) {
  // Spring gauge beside the plunger lane.
  const x = 664;
  const top = 830;
  const height = 150;
  ctx.save();
  ctx.strokeStyle = '#3a3a6e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(x, top + height);
  ctx.stroke();
  const filled = height * charge;
  ctx.strokeStyle = charge > 0.66 ? '#ff5da2' : '#4dff88';
  ctx.lineWidth = 6;
  ctx.shadowColor = charge > 0.66 ? '#ff5da2' : '#4dff88';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(x, top + height);
  ctx.lineTo(x, top + height - filled);
  ctx.stroke();
  ctx.restore();
  if (ballInLane) {
    ctx.save();
    ctx.fillStyle = '#e6fbff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOLD SPACE', 360, 700);
    ctx.fillText('RELEASE TO LAUNCH', 360, 720);
    ctx.restore();
  }
}

function drawHud(ctx, game) {
  const { state } = game;
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#e6fbff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${state.score.toLocaleString('en-US')}`, 52, 1080 - 62);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = state.multiplier > 1 ? '#ffe14d' : '#8a8ab8';
  ctx.fillText(`MULTIPLIER x${state.multiplier}`, 52, 1080 - 30);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e6fbff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`HIGH ${Math.max(state.highScore, state.score).toLocaleString('en-US')}`, 668, 1080 - 62);
  // Balls left as small orbs.
  for (let i = 0; i < state.ballsLeft; i++) {
    neonCircle(ctx, 640 - i * 26, 1080 - 20, 8, '#9beaff', '#b8f4ff', 8);
  }
  ctx.restore();
  // Transient centre message (RAMP!, JACKPOT!, BALL SAVE...).
  if (state.message && game.now < state.messageUntil) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillStyle = '#ffe14d';
    ctx.shadowColor = '#ffe14d';
    ctx.shadowBlur = 24;
    ctx.fillText(state.message, 360, 640);
    ctx.restore();
  }
}

function overlay(ctx, title, lines, accent = '#37e6ff') {
  ctx.save();
  ctx.fillStyle = 'rgba(4,4,18,0.72)';
  ctx.fillRect(0, 0, TABLE.width, TABLE.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 26;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(title, 360, 330);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e6fbff';
  ctx.font = '20px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, 360, 430 + i * 34));
  ctx.restore();
}

export function render(ctx, game) {
  const { state, ball, flippers, plunger } = game;
  drawBackground(ctx);
  drawRamp(ctx, state.ramp);
  drawWalls(ctx);
  drawRollovers(ctx, state.rollovers);
  drawBumpers(ctx, state.bumpers);
  drawSlingshots(ctx, state.slings);
  drawDropTargets(ctx, state.drops);
  drawSpinner(ctx, state.spinner);
  drawFlipper(ctx, flippers.left);
  drawFlipper(ctx, flippers.right);
  drawBall(ctx, ball);
  drawPlunger(ctx, plunger.charge, game.phase === 'plunger' && ball !== null);
  drawHud(ctx, game);

  if (game.phase === 'title') {
    overlay(ctx, 'NEON ORBIT', [
      'PINBALL',
      '',
      'Z / ←  left flipper      /  or  →  right flipper',
      'Hold SPACE to charge the plunger, release to launch',
      'Light N-E-O for a bigger multiplier — hit the ramp at x5 for the jackpot',
      '',
      'Press SPACE or click to start',
    ]);
  } else if (game.phase === 'gameover') {
    const isHigh = state.score > 0 && state.score >= state.highScore;
    overlay(ctx, 'GAME OVER', [
      `Final score: ${state.score.toLocaleString('en-US')}`,
      isHigh ? 'NEW HIGH SCORE!' : `High score: ${state.highScore.toLocaleString('en-US')}`,
      '',
      'Press R to play again',
    ], '#ff5da2');
  } else if (game.phase === 'paused') {
    overlay(ctx, 'PAUSED', ['Press P to resume'], '#ffe14d');
  }
}
