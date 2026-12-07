// The AI: teammates hold their shape and press, opponents hunt the ball,
// and each goalkeeper guards their line and dives at close shots.
// A player the human controls is skipped; the human's side still needs its
// other four outfielders to play like a team.

import { AI, GOAL, PITCH, PLAYER } from './config.js';
import { angleTo, clamp, dist } from './random.js';
import { attackDirection, goalX, homePosition, opponentGoalX } from './teams.js';
import { kickBall, movePlayer, tryTackle } from './physics.js';

function steer(player, tx, ty, speedScale, dt) {
  const d = dist(player.x, player.y, tx, ty);
  if (d < 6) { movePlayer(player, 0, 0, false, dt); return; }
  movePlayer(player, (tx - player.x) / d, (ty - player.y) / d, false, dt);
  const v = Math.hypot(player.vx, player.vy);
  const cap = PLAYER.walkSpeed * speedScale;
  if (v > cap) {
    player.vx = (player.vx / v) * cap;
    player.vy = (player.vy / v) * cap;
  }
}

function keeperThink(player, ball, dt, difficulty) {
  const gx = goalX(player.team);
  const cy = PITCH.y + PITCH.height / 2;
  const dir = player.team === 'foxes' ? 1 : -1;
  const ballComing = (player.team === 'foxes' ? ball.vx < -120 : ball.vx > 120)
    && Math.abs(ball.y - cy) < GOAL.halfWidth + 90
    && dist(ball.x, ball.y, gx, cy) < AI.keeperRange * 2.4;
  let tx = gx + dir * 26;
  let ty = cy + (ball.y - cy) * 0.42;
  if (ballComing) {
    tx = ball.x + dir * 10;
    ty = ball.y;
  }
  steer(player, tx, clamp(ty, cy - GOAL.halfWidth - 30, cy + GOAL.halfWidth + 30), 1.05 * difficulty.keeper, dt);
  // A keeper smothers a ball that reaches them — unless they just kicked it.
  if (dist(player.x, player.y, ball.x, ball.y) < PLAYER.radius + 12 && !ball.owner
    && !(ball.kickCooldown > 0 && ball.lastKicker === player)) {
    ball.owner = player;
    player.hasBall = true;
    ball.lastTouch = player.team;
  }
}

function outfieldThink(player, ball, players, dt, difficulty, random, pressAllowed) {
  const myGoal = goalX(player.team);
  const theirGoal = opponentGoalX(player.team);
  const dir = attackDirection(player.team);
  const home = homePosition(player);
  const ballOwnedByMe = ball.owner && ball.owner.team === player.team;
  const ballOwnedByThem = ball.owner && ball.owner.team !== player.team;
  const ballLoose = !ball.owner;

  // The carrier's job: drive at goal, shoot in range, pass under pressure.
  if (ball.owner === player) {
    const goalDist = dist(player.x, player.y, theirGoal, PITCH.y + PITCH.height / 2);
    const nearestFoe = players
      .filter((p) => p.team !== player.team)
      .reduce((best, p) => Math.min(best, dist(p.x, p.y, player.x, player.y)), 9999);
    player.aiTimer -= dt;
    if (player.aiTimer <= 0) {
      player.aiTimer = AI.reaction + random() * 0.15;
      if (goalDist < AI.shootRange && random() < 0.55) {
        const cy = PITCH.y + PITCH.height / 2;
        const aim = Math.atan2(cy + (random() - 0.5) * GOAL.halfWidth * 1.4 - player.y, theirGoal - player.x);
        kickBall(ball, aim, 700 + random() * 220, random() < 0.4, player);
        return;
      }
      if (nearestFoe < 46 && random() < 0.6) {
        const mate = bestPassTarget(player, players);
        if (mate) {
          kickBall(ball, angleTo(player.x, player.y, mate.x, mate.y), 520, false, player);
          return;
        }
      }
    }
    // Dribble: toward goal, but swing wide of the nearest defender.
    let tx = theirGoal - dir * 40;
    let ty = PITCH.y + PITCH.height / 2;
    const foe = players
      .filter((p) => p.team !== player.team)
      .sort((a, b) => dist(a.x, a.y, player.x, player.y) - dist(b.x, b.y, player.x, player.y))[0];
    if (foe && dist(foe.x, foe.y, player.x, player.y) < 90) {
      ty = player.y + (player.y < foe.y ? -70 : 70);
    }
    steer(player, tx, clamp(ty, PITCH.y + 30, PITCH.y + PITCH.height - 30), 0.98 * difficulty.aiSpeed, dt);
    return;
  }

  // Someone on my team has it: spread out, offer a lane, stay onside-ish.
  if (ballOwnedByMe) {
    const shift = (ball.x - (PITCH.x + PITCH.width / 2)) * 0.28 * dir;
    const tx = clamp(home.x + shift, PITCH.x + 40, PITCH.x + PITCH.width - 40);
    const ty = clamp(home.y + (ball.y - home.y) * 0.18, PITCH.y + 30, PITCH.y + PITCH.height - 30);
    steer(player, tx, ty, 0.85 * difficulty.aiSpeed, dt);
    return;
  }

  // They have it or it is loose: the nearest two press, the rest hold shape.
  const pressers = players
    .filter((p) => p.team === player.team && p.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
  const pressing = pressAllowed && (pressers[0] === player || pressers[1] === player);
  if (pressing && dist(player.x, player.y, ball.x, ball.y) < AI.pressRadius * 2.2) {
    const targetX = ball.owner ? ball.owner.x : ball.x;
    const targetY = ball.owner ? ball.owner.y : ball.y;
    steer(player, targetX, targetY, 1.0 * difficulty.aiSpeed * difficulty.aiPress, dt);
    if (ballOwnedByThem) tryTackle(player, ball, ball.owner);
    return;
  }
  const shift = (ball.x - (PITCH.x + PITCH.width / 2)) * 0.22 * dir;
  const tx = clamp(home.x + shift, PITCH.x + 40, PITCH.x + PITCH.width - 40);
  const ty = clamp(home.y + (ball.y - home.y) * 0.15, PITCH.y + 30, PITCH.y + PITCH.height - 30);
  steer(player, tx, ty, 0.8 * difficulty.aiSpeed, dt);
}

/** The teammate a pass should find: ahead of the carrier, in space. */
export function bestPassTarget(carrier, players) {
  const dir = attackDirection(carrier.team);
  let best = null;
  let bestScore = -Infinity;
  for (const p of players) {
    if (p.team !== carrier.team || p === carrier || p.role === 'GK') continue;
    const ahead = (p.x - carrier.x) * dir;
    const d = dist(p.x, p.y, carrier.x, carrier.y);
    if (d < 40 || d > 520) continue;
    const foeNear = players
      .filter((q) => q.team !== carrier.team)
      .reduce((m, q) => Math.min(m, dist(q.x, q.y, p.x, p.y)), 9999);
    const score = ahead * 0.8 + foeNear * 1.4 - d * 0.3;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}

/** Step every AI-controlled player for one tick. pressAllowed is false for a
 *  moment after each kickoff, so the taking side can play the ball. */
export function stepAI(players, ball, controlled, dt, difficulty, random, pressAllowed = true) {
  for (const p of players) {
    if (p === controlled) continue;
    if (p.tackleCd > 0) p.tackleCd -= dt;
    if (p.role === 'GK') keeperThink(p, ball, dt, difficulty);
    else outfieldThink(p, ball, players, dt, difficulty, random, pressAllowed);
  }
}
