// The match itself: phases, the clock, goals, restarts and the numbers on
// the full-time screen. It owns no drawing and no input.

import { MATCH_SECONDS, MINUTES_PER_SECOND, PITCH } from './config.js';
import { mulberry32 } from './random.js';
import { makeBall, resetBall } from './physics.js';
import { lineUp, makeTeams } from './teams.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_FULLTIME = 'fulltime';

export function createMatch(seed, difficultyId) {
  const random = mulberry32(seed);
  const players = makeTeams(random);
  const ball = makeBall();
  lineUp(players, 'foxes');
  const state = {
    phase: PHASE_TITLE,
    paused: false,
    players,
    ball,
    random,
    seed,
    difficultyId,
    clock: 0,
    elapsed: 0,
    score: { foxes: 0, herons: 0 },
    lastScorer: null,
    goalTimer: 0,
    countdown: 0,
    kickoffTeam: 'foxes',
    kickoffAt: 0,
    stats: {
      shots: { foxes: 0, herons: 0 },
      onTarget: { foxes: 0, herons: 0 },
      passes: { foxes: 0, herons: 0 },
      tackles: { foxes: 0, herons: 0 },
      possessionTicks: { foxes: 0, herons: 0 },
    },
    banner: null,
    events: [],
  };
  return state;
}

/** Match minutes shown on the clock, 0 to 90, from real seconds played. */
export function matchMinute(state) {
  return Math.min(90, Math.floor(state.elapsed * MINUTES_PER_SECOND));
}

export function clockText(state) {
  const m = matchMinute(state);
  return `${String(m).padStart(2, '0')}'`;
}

export function startMatch(state, startMinute = 0) {
  state.phase = PHASE_PLAY;
  state.countdown = 0;
  state.elapsed = (startMinute / 90) * 120;
  state.score = { foxes: 0, herons: 0 };
  state.kickoffTeam = 'foxes';
  state.kickoffAt = 0;
  state.events = [];
  state.stats = {
    shots: { foxes: 0, herons: 0 },
    onTarget: { foxes: 0, herons: 0 },
    passes: { foxes: 0, herons: 0 },
    tackles: { foxes: 0, herons: 0 },
    possessionTicks: { foxes: 0, herons: 0 },
  };
  lineUp(state.players, 'foxes');
  resetBall(state.ball);
  state.ball.owner = state.players.find((p) => p.team === 'foxes' && p.role === 'FW');
  if (state.ball.owner) state.ball.owner.hasBall = true;
}

function awardGoal(state, teamId) {
  state.score[teamId] += 1;
  state.lastScorer = teamId;
  state.phase = PHASE_GOAL;
  state.goalTimer = 2.8;
  state.banner = teamId === 'foxes' ? 'Ember Foxes strike!' : 'Tide Herons strike!';
  state.events.push({ minute: matchMinute(state), text: `Goal — ${teamId === 'foxes' ? 'Ember Foxes' : 'Tide Herons'}` });
}

/**
 * Advance the clock and phase timers. Returns 'goal-foxes' | 'goal-herons' |
 * 'fulltime' | null so the caller can play the right sound.
 */
export function stepMatch(state, ballResult, dt) {
  if (state.phase === PHASE_PLAY) {
    state.elapsed += dt;
    if (ballResult === 'goal-left') {
      awardGoal(state, 'herons');
      return 'goal-herons';
    }
    if (ballResult === 'goal-right') {
      awardGoal(state, 'foxes');
      return 'goal-foxes';
    }
    if (ballResult === 'out') {
      // Behind the goal, outside the mouth: a goal kick from near that goal.
      const behindLeft = state.ball.x < PITCH.x + PITCH.width / 2;
      resetBall(state.ball);
      state.ball.x = behindLeft ? PITCH.x + 150 : PITCH.x + PITCH.width - 150;
      state.ball.y = PITCH.y + PITCH.height / 2;
    }
    if (state.ball.owner) {
      state.stats.possessionTicks[state.ball.owner.team] += 1;
    }
    if (state.elapsed >= MATCH_SECONDS) {
      state.phase = PHASE_FULLTIME;
      state.banner = null;
      return 'fulltime';
    }
  } else if (state.phase === PHASE_GOAL) {
    state.goalTimer -= dt;
    if (state.goalTimer <= 0) {
      state.kickoffTeam = state.lastScorer === 'foxes' ? 'herons' : 'foxes';
      state.kickoffAt = state.elapsed;
      lineUp(state.players, state.kickoffTeam);
      resetBall(state.ball);
      state.ball.owner = state.players.find(
        (p) => p.team === state.kickoffTeam && p.role === 'FW',
      );
      if (state.ball.owner) state.ball.owner.hasBall = true;
      state.phase = PHASE_PLAY;
      state.banner = null;
    }
  }
  return null;
}

export function possessionPercent(state) {
  const f = state.stats.possessionTicks.foxes;
  const h = state.stats.possessionTicks.herons;
  const total = f + h;
  if (total === 0) return 50;
  return Math.round((f / total) * 100);
}

export function winnerText(state) {
  const { foxes, herons } = state.score;
  if (foxes > herons) return 'Ember Foxes win the derby!';
  if (herons > foxes) return 'Tide Herons take the derby.';
  return 'A derby draw — honours even.';
}
