// Emberfield Derby — the game loop: input, the controlled player, the shot
// charge, possession, and the frame that ties the world, the AI, the match
// and the renderer together.

import { BALL, DIFFICULTY, GOAL, PALETTE, PITCH, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { mulberry32, clamp, dist } from './random.js';
import { bestPassTarget, stepAI } from './ai.js';
import { clockText, createMatch, PHASE_FULLTIME, PHASE_GOAL, PHASE_PLAY, PHASE_TITLE, possessionPercent, startMatch, stepMatch } from './match.js';
import { dribble, kickBall, movePlayer, nearestToBall, stepBall } from './physics.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { opponentGoalX } from './teams.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const debugEl = document.getElementById('debug');

const query = new URLSearchParams(location.search);
const seed = Number(query.get('seed') || '20261207');
// ?clock= starts the first match near a given minute (a playtest hook);
// it is consumed by that first start, so a rematch starts from 0'.
let startClock = query.has('clock') ? Number(query.get('clock')) : null;

function consumeStartClock() {
  const value = startClock ?? 0;
  startClock = null;
  return value;
}
const random = mulberry32(seed);
const audio = createAudio();
const input = createInput(canvas);

let difficultyId = 'pro';
const state = createMatch(seed, difficultyId);
const shotScene = applyShot(state, query);

const particles = [];
let time = 0;
let controlled = null;
let charge = 0;
let chargeStart = 0;
let lastTime = performance.now();

function resize() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.width = 1280;
  canvas.height = 720;
  canvas.style.width = `${1280 * scale}px`;
  canvas.style.height = `${720 * scale}px`;
}
window.addEventListener('resize', resize);
resize();

function spawnConfetti(x, y) {
  for (let i = 0; i < 90; i += 1) {
    particles.push({
      x: x + (random() - 0.5) * 120,
      y: y + (random() - 0.5) * 40,
      vx: (random() - 0.5) * 320,
      vy: -120 - random() * 260,
      rot: random() * Math.PI * 2,
      vr: (random() - 0.5) * 12,
      color: PALETTE.confetti[i % PALETTE.confetti.length],
      life: 1.6 + random() * 0.8,
    });
  }
}

function stepParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.vy += 520 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    p.life -= dt;
    if (p.life <= 0 || p.y > 720) particles.splice(i, 1);
  }
}

function pickControlled() {
  const ball = state.ball;
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== 'foxes' || p.role === 'GK') continue;
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function shoot(controlledPlayer) {
  const goalX = opponentGoalX('foxes');
  const cy = PITCH.y + PITCH.height / 2;
  const mouse = input.mouse();
  const aimY = clamp(cy + (mouse.y - cy) * 0.35, cy - GOAL.halfWidth, cy + GOAL.halfWidth);
  const angle = Math.atan2(aimY - controlledPlayer.y, goalX - controlledPlayer.x);
  const power = BALL.shootPower * (0.55 + 0.45 * charge);
  kickBall(state.ball, angle, power, charge > 0.45, controlledPlayer);
  state.stats.shots.foxes += 1;
  state.stats.onTarget.foxes += 1;
  audio.kick(Math.min(1, charge + 0.3));
  charge = 0;
}

function pass(controlledPlayer) {
  const target = bestPassTarget(controlledPlayer, state.players);
  if (!target) return;
  const angle = Math.atan2(target.y - controlledPlayer.y, target.x - controlledPlayer.x);
  kickBall(state.ball, angle, BALL.passPower, false, controlledPlayer);
  state.stats.passes.foxes += 1;
  audio.kick(0.4);
}

function stepPlay(dt, freshInput) {
  const ball = state.ball;
  // The human always controls the Fox nearest the ball; the keeper is AI.
  if (!controlled || controlled.team !== 'foxes') controlled = pickControlled();
  else if (ball.owner && ball.owner.team === 'foxes' && ball.owner !== controlled && ball.owner.role !== 'GK') {
    controlled = ball.owner;
  }

  const move = input.move();
  const sprinting = input.sprint();
  if (controlled) {
    movePlayer(controlled, move.x, move.y, sprinting, dt);
    if (ball.owner === controlled) {
      dribble(ball, controlled);
      if (input.shootHeld()) {
        charge = Math.min(1, charge + dt / 0.9);
      } else if (freshInput && input.shootReleased() && charge > 0.08) {
        shoot(controlled);
      } else if (freshInput && input.shootReleased()) {
        charge = 0;
      }
      if (freshInput && input.passPressed()) pass(controlled);
    } else {
      charge = 0;
    }
  }

  // A loose ball is claimed by the first player who reaches it — anyone
  // except the player who just kicked it, while their kick is still fresh.
  if (!ball.owner) {
    const taker = nearestToBall(state.players, ball, 26);
    if (taker && !(ball.kickCooldown > 0 && taker === ball.lastKicker)) {
      ball.owner = taker;
      taker.hasBall = true;
      ball.lastTouch = taker.team;
    }
  }

  stepAI(state.players, ball, controlled, dt, DIFFICULTY[difficultyId], random,
    state.elapsed - (state.kickoffAt ?? 0) > 3.0);

  let result = null;
  if (ball.owner) {
    dribble(ball, ball.owner);
  } else {
    result = stepBall(ball, dt);
  }
  const event = stepMatch(state, result, dt);
  if (event === 'goal-foxes' || event === 'goal-herons') {
    audio.cheer(true);
    audio.whistle(false);
    spawnConfetti(event === 'goal-foxes' ? PITCH.x + PITCH.width - 40 : PITCH.x + 40, PITCH.y + PITCH.height / 2);
    audio.setCrowd(0.16);
  } else if (event === 'fulltime') {
    audio.whistle(true);
    audio.setCrowd(0.05);
  }
  if (state.phase === PHASE_PLAY) {
    audio.setCrowd(0.045 + Math.min(0.05, Math.hypot(ball.vx, ball.vy) / 20000));
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  time += dt;

  if (input.wasPressed('KeyM')) {
    audio.setMuted(!audio.isMuted());
  }
  if (input.wasPressed('KeyP') && (state.phase === PHASE_PLAY || state.paused)) {
    state.paused = !state.paused;
  }
  if (input.wasPressed('Digit1')) difficultyId = 'amateur';
  if (input.wasPressed('Digit2')) difficultyId = 'pro';
  if (input.wasPressed('Digit3')) difficultyId = 'legend';

  if (state.phase === PHASE_TITLE && input.wasPressed('Enter')) {
    audio.unlock();
    audio.whistle(false);
    startMatch(state, consumeStartClock());
    controlled = pickControlled();
  } else if (state.phase === PHASE_FULLTIME && input.wasPressed('Enter')) {
    audio.unlock();
    startMatch(state, consumeStartClock());
    controlled = pickControlled();
  }

  if (!state.paused && state.phase === PHASE_PLAY) {
    let remaining = dt;
    let firstStep = true;
    while (remaining > 0) {
      const step = Math.min(STEP, remaining);
      stepPlay(step, firstStep);
      firstStep = false;
      remaining -= step;
    }
  } else if (state.phase === PHASE_GOAL) {
    stepMatch(state, null, dt);
    stepParticles(dt);
  } else if (state.phase === PHASE_TITLE || state.phase === PHASE_FULLTIME) {
    stepParticles(dt);
  }

  render(ctx, {
    state,
    time,
    controlled: state.phase === PHASE_PLAY ? controlled : null,
    charge,
    particles,
    clock: clockText(state),
    possession: possessionPercent(state),
  });

  statusEl.textContent = state.phase === PHASE_PLAY
    ? `Ember Foxes ${state.score.foxes}, Tide Herons ${state.score.herons}, ${clockText(state)}`
    : state.phase === PHASE_FULLTIME
      ? `Full time. Ember Foxes ${state.score.foxes}, Tide Herons ${state.score.herons}.`
      : 'Emberfield Derby. Press Enter to kick off.';

  // Machine-readable state for playtesting (the page's scripts and the
  // test harness run in different JS realms in some browsers, so the game
  // mirrors its state into the DOM instead of relying on window globals).
  debugEl.textContent = JSON.stringify({
    phase: state.phase,
    paused: state.paused,
    score: state.score,
    clock: clockText(state),
    elapsed: Math.round(state.elapsed * 100) / 100,
    ball: {
      x: Math.round(state.ball.x),
      y: Math.round(state.ball.y),
      vx: Math.round(state.ball.vx),
      vy: Math.round(state.ball.vy),
      owner: state.ball.owner ? `${state.ball.owner.team}:${state.ball.owner.role}` : null,
    },
    controlled: controlled ? { x: Math.round(controlled.x), y: Math.round(controlled.y) } : null,
    stats: state.stats,
  });

  input.endFrame();
  requestAnimationFrame(frame);
}

// A still screenshot scene: run the world a few ticks so the ball and the
// players settle, then freeze on it (no input, no clock).
if (shotScene) {
  for (let i = 0; i < 12; i += 1) {
    if (state.phase === PHASE_PLAY && !state.ball.owner) stepBall(state.ball, STEP);
  }
  if (shotScene === 'goal') {
    for (let i = 0; i < 3; i += 1) spawnConfetti(PITCH.x + PITCH.width - 40, PITCH.y + PITCH.height / 2);
    stepParticles(0.35);
  }
  render(ctx, {
    state,
    time: 1.2,
    controlled: shotScene === 'play'
      ? state.players.find((p) => p.team === 'foxes' && p.role === 'FW')
      : null,
    charge: shotScene === 'play' ? 0.62 : 0,
    particles,
    clock: clockText(state),
    possession: possessionPercent(state),
  });
} else {
  requestAnimationFrame(frame);
}

// Test and debug handle: the playtest harness reads state through this.
window.__boot = 'main-evaluated';
window.__game = {
  state,
  get phase() { return state.phase; },
  get score() { return { ...state.score }; },
  get clock() { return clockText(state); },
  get controlled() { return controlled; },
  skipToMinute(minute) {
    state.elapsed = (minute / 90) * 120;
  },
  start() {
    startMatch(state, consumeStartClock());
    controlled = pickControlled();
  },
};
