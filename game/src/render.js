// Everything on screen: the stands and crowd, the marked pitch, the goals,
// the players and the ball, and the scoreboard, clock and banners.
// Drawing is the only thing in this file.

import { FIELD, GOAL, PALETTE, PITCH } from './config.js';
import { TEAMS } from './config.js';
import { winnerText } from './match.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrowd(ctx, time, excited) {
  // Four stands of dots around the pitch; on a goal the crowd jumps.
  const dotColors = ['#f4f7fb', '#ffd166', '#7fe3f0', '#ff8fa3', '#9fb0c8', '#e8532f'];
  for (let row = 0; row < 3; row += 1) {
    for (let x = 20; x < FIELD.width - 20; x += 18) {
      const jump = excited ? Math.abs(Math.sin(time * 9 + x * 0.05 + row)) * 7 : 0;
      const yTop = 26 + row * 18 - jump;
      const yBottom = FIELD.height - 26 - row * 18 + jump;
      const color = dotColors[(x / 18 + row * 3) % dotColors.length | 0];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, yTop, 4.5, 0, Math.PI * 2);
      ctx.arc(x, yBottom, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let row = 0; row < 3; row += 1) {
    for (let y = 120; y < FIELD.height - 120; y += 18) {
      const jump = excited ? Math.abs(Math.sin(time * 9 + y * 0.05 + row)) * 7 : 0;
      const color = dotColors[(y / 18 + row * 3) % dotColors.length | 0];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(24 + row * 18 - jump, y, 4.5, 0, Math.PI * 2);
      ctx.arc(FIELD.width - 24 - row * 18 + jump, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPitch(ctx) {
  const { x, y, width, height } = PITCH;
  // Mow stripes.
  for (let i = 0; i < 10; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(x + (width / 10) * i, y, width / 10, height);
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, width, height);
  // Halfway line and centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(x + width / 2, y);
  ctx.lineTo(x + width / 2, y + height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.chalk;
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Boxes, six-yard boxes and penalty spots, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x : x + width;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(bx, bx + dir * 150), y + height / 2 - 150, 150, 300);
    ctx.strokeRect(Math.min(bx, bx + dir * 62), y + height / 2 - 92, 62, 184);
    ctx.beginPath();
    ctx.arc(bx + dir * 108, y + height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    ctx.beginPath();
    ctx.arc(side === 0 ? x : x + width, y, 16, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(side === 0 ? x : x + width, y + height, 16, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : Math.PI * 1.5);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const cy = PITCH.y + PITCH.height / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
    const dir = side === 0 ? -1 : 1;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL.depth), cy - GOAL.halfWidth, GOAL.depth, GOAL.halfWidth * 2);
    ctx.strokeStyle = PALETTE.goalNet;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i += 1) {
      const ny = cy - GOAL.halfWidth + (GOAL.halfWidth * 2 * i) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, ny);
      ctx.lineTo(gx + dir * GOAL.depth, ny);
      ctx.stroke();
    }
    for (let i = 0; i <= 3; i += 1) {
      const nx = gx + (dir * GOAL.depth * i) / 3;
      ctx.beginPath();
      ctx.moveTo(nx, cy - GOAL.halfWidth);
      ctx.lineTo(nx, cy + GOAL.halfWidth);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.fillStyle = PALETTE.goalPost;
    ctx.fillRect(gx - 3, cy - GOAL.halfWidth - 3, 6, 6);
    ctx.fillRect(gx - 3, cy + GOAL.halfWidth - 3, 6, 6);
    ctx.fillRect(gx - 3, cy - GOAL.halfWidth - 3, 6, GOAL.halfWidth * 2 + 6);
  }
}

function drawPlayer(ctx, player, controlled, time) {
  const team = TEAMS[player.team];
  // Shadow.
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 13, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (controlled) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 22 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Body: shirt circle, shorts, head.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.arc(player.x, player.y + 9, 8, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 4, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 1);
  // Stamina tick under tired players.
  if (player.stamina < 30) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(player.x - 14, player.y + 20, 28, 4);
    ctx.fillStyle = '#ffb020';
    ctx.fillRect(player.x - 14, player.y + 20, 28 * (player.stamina / 100), 4);
  }
}

function drawBall(ctx, ball) {
  const lift = ball.z * 0.55;
  const x = ball.x;
  const y = ball.y - lift;
  // Shadow stays on the grass and shrinks as the ball rises.
  const shrink = Math.max(0.45, 1 - ball.z / 220);
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 8, 9 * shrink, 3.5 * shrink, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Panels + a motion trail so the ball reads at speed.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - (ball.vx / speed) * 26, y - (ball.vy / speed) * 26);
    ctx.lineTo(x - (ball.vx / speed) * 6, y - (ball.vy / speed) * 6);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.ballPanel;
  ctx.beginPath();
  ctx.arc(x - 2, y - 2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 3, y + 3, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, state, clock) {
  const cx = FIELD.width / 2;
  ctx.fillStyle = PALETTE.hud;
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, cx - 210, 8, 420, 66, 10);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.foxes.shirt;
  ctx.fillText('EMB', cx - 158, 32);
  ctx.fillStyle = TEAMS.herons.shirt;
  ctx.fillText('TID', cx + 158, 32);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${state.score.foxes}  —  ${state.score.herons}`, cx, 32);
  // Clock sits under the score inside the same board.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(clock, cx, 60);
}

function drawShotMeter(ctx, charge) {
  if (charge <= 0) return;
  const w = 150;
  const x = FIELD.width / 2 - w / 2;
  const y = FIELD.height - 44;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 8, y - 8, w + 16, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#2b3a55';
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = charge < 0.6 ? PALETTE.gold : '#e8532f';
  ctx.fillRect(x, y, w * Math.min(1, charge), 10);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHOT POWER — release SPACE', FIELD.width / 2, y + 22);
}

function drawBanner(ctx, text, sub) {
  ctx.fillStyle = 'rgba(10,18,32,0.72)';
  ctx.fillRect(0, FIELD.height / 2 - 74, FIELD.width, 148);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, FIELD.width / 2, FIELD.height / 2 - 18);
  if (sub) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(sub, FIELD.width / 2, FIELD.height / 2 + 36);
  }
}

function drawConfetti(ctx, particles) {
  for (const p of particles) {
    ctx.fillStyle = p.color;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillRect(-4, -2.5, 8, 5);
    ctx.restore();
  }
}

function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(8,14,26,0.82)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('EMBERFIELD DERBY', FIELD.width / 2, 150);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText('Ember Foxes  vs  Tide Herons — a 5-a-side derby under the lights', FIELD.width / 2, 196);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.foxes.shirt;
  ctx.fillText('◉ EMBER FOXES', FIELD.width / 2 - 180, 250);
  ctx.fillStyle = TEAMS.herons.shirt;
  ctx.fillText('◉ TIDE HERONS', FIELD.width / 2 + 180, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '19px system-ui, sans-serif';
  const lines = [
    'Move: WASD or Arrow keys      Sprint: hold Shift (drains stamina)',
    'Shoot: hold SPACE to charge, release to shoot at goal',
    'Pass: X or left-click toward a teammate      Pause: P      Mute: M',
    'First to the whistle wins — a full match is 2 minutes, shown as 90′.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 310 + i * 32));
  ctx.fillStyle = time % 1 < 0.65 ? PALETTE.gold : PALETTE.muted;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press ENTER to kick off  •  1 Amateur   2 Pro   3 Legend', FIELD.width / 2, 490);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('An original game — no licensed teams, players or grounds.', FIELD.width / 2, 540);
}

function drawFullTime(ctx, state, possession) {
  ctx.fillStyle = 'rgba(8,14,26,0.86)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('FULL TIME', FIELD.width / 2, 130);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`Ember Foxes  ${state.score.foxes} — ${state.score.herons}  Tide Herons`, FIELD.width / 2, 200);
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(winnerText(state), FIELD.width / 2, 248);
  const rows = [
    ['Shots', state.stats.shots.foxes, state.stats.shots.herons],
    ['On target', state.stats.onTarget.foxes, state.stats.onTarget.herons],
    ['Passes', state.stats.passes.foxes, state.stats.passes.herons],
    ['Possession', `${possession}%`, `${100 - possession}%`],
  ];
  ctx.font = '20px system-ui, sans-serif';
  rows.forEach((row, i) => {
    const y = 310 + i * 36;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(String(row[1]), FIELD.width / 2 - 170, y);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(row[0], FIELD.width / 2, y);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(String(row[2]), FIELD.width / 2 + 170, y);
  });
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press ENTER for a rematch', FIELD.width / 2, 500);
}

export function render(ctx, view) {
  const { state, time, controlled, charge, particles, clock } = view;
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.page;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Stands.
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawCrowd(ctx, time, state.phase === 'goal');
  drawPitch(ctx);
  drawGoals(ctx);
  // Players, sorted so lower ones draw on top.
  const players = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of players) drawPlayer(ctx, p, p === controlled, time);
  drawBall(ctx, state.ball);
  drawConfetti(ctx, particles);
  drawScoreboard(ctx, state, clock);
  // Controls hint during play.
  if (state.phase === 'play') {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, 12, FIELD.height - 34, 330, 24, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('WASD move · SPACE shoot · X / click pass · Shift sprint · P pause', 22, FIELD.height - 22);
  }
  drawShotMeter(ctx, charge);
  if (state.phase === 'goal' && state.banner) {
    drawBanner(ctx, 'GOAL!', state.banner);
  }
  if (state.paused && state.phase === 'play') {
    drawBanner(ctx, 'PAUSED', 'Press P to resume');
  }
  if (state.phase === 'title') drawTitle(ctx, state, time);
  if (state.phase === 'fulltime') drawFullTime(ctx, state, view.possession);
}
