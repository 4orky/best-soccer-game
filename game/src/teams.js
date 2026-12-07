// The two squads: who they are, where they line up, and how a kickoff
// resets them. Ember Foxes attack right; Tide Herons attack left.

import { FORMATION, PITCH, TEAMS } from './config.js';

const FOX_NAMES = ['Rowan', 'Ash', 'Bram', 'Fenn', 'Kit'];
const HERON_NAMES = ['Marlow', 'Sable', 'Wren', 'Caspian', 'Lark'];
const FOX_NUMBERS = [1, 4, 5, 8, 9];
const HERON_NUMBERS = [1, 3, 6, 7, 10];

export function makePlayer(team, index, random) {
  const shape = FORMATION[index];
  const names = team.id === 'foxes' ? FOX_NAMES : HERON_NAMES;
  const numbers = team.id === 'foxes' ? FOX_NUMBERS : HERON_NUMBERS;
  return {
    team: team.id,
    index,
    role: shape.role,
    name: names[index],
    number: numbers[index],
    homeX: shape.x,
    homeY: shape.y,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    stamina: 100,
    hasBall: false,
    tackleCd: 0,
    aiTimer: random() * 0.3,
    wobble: random() * Math.PI * 2,
  };
}

export function makeTeams(random) {
  const foxes = TEAMS.foxes;
  const herons = TEAMS.herons;
  const players = [];
  for (let i = 0; i < 5; i += 1) players.push(makePlayer(foxes, i, random));
  for (let i = 0; i < 5; i += 1) players.push(makePlayer(herons, i, random));
  return players;
}

/** Where a player stands on the pitch: formation spot, flipped for Herons. */
export function homePosition(player) {
  const fx = player.homeX;
  const fy = player.homeY;
  const x = player.team === 'foxes'
    ? PITCH.x + fx * PITCH.width
    : PITCH.x + (1 - fx) * PITCH.width;
  return { x, y: PITCH.y + fy * PITCH.height };
}

/** Line everyone up for a kickoff; the conceding side takes the ball. */
export function lineUp(players, kickoffTeam) {
  for (const p of players) {
    const home = homePosition(p);
    // Forwards start a touch off the centre spot so the ball is reachable.
    p.x = p.role === 'FW' && p.team === kickoffTeam ? home.x + (p.team === 'foxes' ? -26 : 26) : home.x;
    p.y = home.y;
    p.vx = 0;
    p.vy = 0;
    p.hasBall = false;
    p.stamina = Math.max(p.stamina, 60);
  }
}

export function teamOf(player) {
  return TEAMS[player.team];
}

export function attackDirection(teamId) {
  return teamId === 'foxes' ? 1 : -1;
}

export function goalX(teamId) {
  // The x of the goal a team defends.
  return teamId === 'foxes' ? PITCH.x : PITCH.x + PITCH.width;
}

export function opponentGoalX(teamId) {
  return teamId === 'foxes' ? PITCH.x + PITCH.width : PITCH.x;
}
