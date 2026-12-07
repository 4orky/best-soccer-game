// Ball and player movement: friction, dribbling, kicks, bounces and goals.
// Nothing here knows about the screen; it only moves numbers.

import { BALL, GOAL, PITCH, PLAYER } from './config.js';
import { clamp, dist } from './random.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.width / 2,
    y: PITCH.y + PITCH.height / 2,
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    owner: null,
    lastTouch: null,
    lastKicker: null,
    kickCooldown: 0,
  };
}

export function resetBall(ball) {
  ball.x = PITCH.x + PITCH.width / 2;
  ball.y = PITCH.y + PITCH.height / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.owner = null;
  ball.lastTouch = null;
}

export function movePlayer(player, mx, my, sprinting, dt) {
  const speed = (sprinting && player.stamina > 0 ? PLAYER.sprintSpeed : PLAYER.walkSpeed)
    * (player.stamina < PLAYER.tiredBelow ? 0.82 : 1);
  player.vx += mx * PLAYER.accel * dt;
  player.vy += my * PLAYER.accel * dt;
  const v = Math.hypot(player.vx, player.vy);
  if (v > speed) {
    player.vx = (player.vx / v) * speed;
    player.vy = (player.vy / v) * speed;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.vx *= Math.pow(PLAYER.friction, dt * 60);
  player.vy *= Math.pow(PLAYER.friction, dt * 60);
  player.x = clamp(player.x, PITCH.x + PLAYER.radius, PITCH.x + PITCH.width - PLAYER.radius);
  player.y = clamp(player.y, PITCH.y + PLAYER.radius, PITCH.y + PITCH.height - PLAYER.radius);
  if (sprinting && v > 40) {
    player.stamina = Math.max(0, player.stamina - PLAYER.sprintDrain * dt);
  } else {
    player.stamina = Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRegen * dt);
  }
}

/** The ball sticks to its owner's feet while they dribble. */
export function dribble(ball, owner) {
  ball.x = owner.x + owner.vx * 0.04;
  ball.y = owner.y + owner.vy * 0.04 + 14;
  ball.vx = owner.vx;
  ball.vy = owner.vy;
  ball.z = 0;
  ball.vz = 0;
}

/** Kick the ball in a direction at a speed; a lofted kick leaves the ground. */
export function kickBall(ball, angle, speed, loft, owner) {
  ball.owner = null;
  if (owner) owner.hasBall = false;
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.z = 0;
  ball.vz = loft ? speed * 0.32 : 0;
  ball.lastTouch = owner ? owner.team : null;
  // The kicker cannot reclaim their own kick until the ball has travelled:
  // without this a pass is claimed back on the very next tick, before it moves.
  ball.lastKicker = owner ?? null;
  ball.kickCooldown = 0.3;
}

/**
 * Step the free ball. Returns 'goal-left' | 'goal-right' | 'out' | null:
 * a goal when it crosses a goal line inside the posts, 'out' when it leaves
 * the pitch anywhere else (the match layer restarts play from the spot).
 */
export function stepBall(ball, dt) {
  if (ball.kickCooldown > 0) ball.kickCooldown -= dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) {
    ball.vz -= 1500 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }
  ball.vx *= Math.pow(BALL.friction, dt * 60);
  ball.vy *= Math.pow(BALL.friction, dt * 60);
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx = (ball.vx / speed) * BALL.maxSpeed;
    ball.vy = (ball.vy / speed) * BALL.maxSpeed;
  }

  const cy = PITCH.y + PITCH.height / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL.halfWidth;
  const leftLine = PITCH.x;
  const rightLine = PITCH.x + PITCH.width;
  if (ball.x < leftLine - GOAL.depth) {
    return inMouth ? 'goal-left' : 'out';
  }
  if (ball.x > rightLine + GOAL.depth) {
    return inMouth ? 'goal-right' : 'out';
  }
  // Side walls: the ball stays in play off the touchlines' boards.
  if (ball.y < PITCH.y + BALL.radius) { ball.y = PITCH.y + BALL.radius; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y > PITCH.y + PITCH.height - BALL.radius) {
    ball.y = PITCH.y + PITCH.height - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  // Behind the goal, outside the mouth: bounce back in.
  if (ball.x < leftLine + BALL.radius && !inMouth && ball.vx < 0) {
    ball.x = leftLine + BALL.radius; ball.vx = Math.abs(ball.vx) * 0.5;
  }
  if (ball.x > rightLine - BALL.radius && !inMouth && ball.vx > 0) {
    ball.x = rightLine - BALL.radius; ball.vx = -Math.abs(ball.vx) * 0.5;
  }
  return null;
}

/** Who, if anyone, is close enough to take a loose ball. */
export function nearestToBall(players, ball, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of players) {
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

/** A defender's tackle: nudge the ball loose if they reach the carrier.
 *  One attempt every 0.9 s, so a press cannot strip the ball on first touch. */
export function tryTackle(defender, ball, carrier) {
  if (!carrier || carrier === defender) return false;
  if (defender.tackleCd > 0) return false;
  if (dist(defender.x, defender.y, carrier.x, carrier.y) > PLAYER.radius * 2 + 4) return false;
  defender.tackleCd = 0.9;
  const angle = Math.atan2(ball.y - defender.y, ball.x - defender.x) + (Math.random() - 0.5) * 0.9;
  kickBall(ball, angle, BALL.passPower * 0.55, false, carrier);
  return true;
}
