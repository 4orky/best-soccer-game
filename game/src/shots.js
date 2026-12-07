// Screenshot staging: ?shot=start|play|goal|end&seed=N puts the game into a
// fixed, readable scene with the seed's randomness, so screenshots are real
// renders of this code in a chosen moment of a match.

import { PHASE_FULLTIME, PHASE_GOAL, PHASE_PLAY, PHASE_TITLE, clockText } from './match.js';
import { PITCH } from './config.js';

function placeForShot(state, foxScore, heronScore, minute, ballX, ballY, ownerTeam) {
  state.phase = PHASE_PLAY;
  state.score = { foxes: foxScore, herons: heronScore };
  state.elapsed = (minute / 90) * 120;
  state.ball.x = ballX;
  state.ball.y = ballY;
  state.ball.vx = 260;
  state.ball.vy = -60;
  state.ball.owner = null;
  const owner = ownerTeam
    ? state.players.find((p) => p.team === ownerTeam && p.role === 'FW')
    : null;
  if (owner) {
    owner.x = ballX - 26;
    owner.y = ballY + 10;
  }
  // Pull both teams toward the ball so the scene reads as a live attack.
  for (const p of state.players) {
    if (p === owner) continue;
    p.x += (ballX - (PITCH.x + PITCH.width / 2)) * 0.18;
    p.y += (ballY - (PITCH.y + PITCH.height / 2)) * 0.18;
  }
}

/** Apply a ?shot= scene to a fresh match. Returns the scene name or null. */
export function applyShot(state, query) {
  const shot = query.get('shot');
  if (!shot) return null;
  const cx = PITCH.x + PITCH.width / 2;
  const cy = PITCH.y + PITCH.height / 2;
  if (shot === 'start') {
    state.phase = PHASE_PLAY;
    state.score = { foxes: 0, herons: 0 };
    state.elapsed = 0;
    state.ball.owner = state.players.find((p) => p.team === 'foxes' && p.role === 'FW');
    if (state.ball.owner) {
      state.ball.owner.hasBall = true;
      // The ball sits at the taker's feet, not on the centre spot.
      state.ball.x = state.ball.owner.x;
      state.ball.y = state.ball.owner.y + 14;
    }
    return 'start';
  }
  if (shot === 'play') {
    placeForShot(state, 1, 0, 34, cx + 180, cy - 60, 'foxes');
    return 'play';
  }
  if (shot === 'goal') {
    state.phase = PHASE_GOAL;
    state.goalTimer = 2.4;
    state.score = { foxes: 2, herons: 1 };
    state.elapsed = (67 / 90) * 120;
    state.banner = 'Ember Foxes strike!';
    state.ball.x = PITCH.x + PITCH.width - 30;
    state.ball.y = cy + 8;
    state.ball.vx = 0;
    state.ball.vy = 0;
    return 'goal';
  }
  if (shot === 'end') {
    state.phase = PHASE_FULLTIME;
    state.score = { foxes: 3, herons: 2 };
    state.elapsed = 120;
    state.stats.shots = { foxes: 11, herons: 8 };
    state.stats.onTarget = { foxes: 6, herons: 4 };
    state.stats.passes = { foxes: 42, herons: 37 };
    state.stats.possessionTicks = { foxes: 3720, herons: 3480 };
    state.banner = null;
    return 'end';
  }
  if (shot === 'title') {
    state.phase = PHASE_TITLE;
    return 'title';
  }
  return null;
}

export { clockText };
