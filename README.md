# Emberfield Derby

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/4orky/best-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/4orky/best-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A 5-a-side soccer game for the [make.fun "Make the best soccer game" bounty](https://make.fun/bounty/best-soccer-game-20261207-1600): the **Ember Foxes** meet the **Tide Herons** in a floodlit derby at Emberfield — two invented clubs, original art, original synthesized sound, no licensed anything.

## Play it

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit http://localhost:8080). No network requests, no build step.

- **Move:** WASD or arrow keys — you always control the Fox nearest the ball, marked with a gold ring
- **Sprint:** hold Shift (drains stamina; tired players slow down)
- **Shoot:** hold Space to charge, release to shoot — aim with the mouse, high charge lifts the ball
- **Pass:** X or left-click passes to the teammate in the best lane
- **Pause:** P · **Mute:** M · **Difficulty:** 1 Amateur / 2 Pro / 3 Legend
- A full match is 2 real minutes, shown as a 90′ clock; when it hits 90′ the full-time screen shows the score, shots, passes and possession, and Enter starts a rematch.

## What's in the game

- 5v5 with formations, pressing AI, a diving goalkeeper, tackles and interceptions
- Passing lanes, charged rising shots, stamina that shapes when you sprint
- A crowd that murmurs, swells and jumps when a goal goes in, confetti, a goal banner, and synthesized whistle / kick / cheer / horn sounds (WebAudio, no audio files)
- Kickoffs after every goal, goal kicks when the ball goes behind, and a full-time whistle

## Layout

- `game/` — the playable game as static files (`index.html` + `src/*.js`, one job per file)
- `game/src/config.js` — tuning numbers and colours
- `game/src/random.js` — seeded RNG
- `game/src/audio.js` — synthesized sound
- `game/src/input.js` — keyboard and mouse
- `game/src/teams.js` — the two squads and formations
- `game/src/physics.js` — ball and player movement, kicks, goals
- `game/src/ai.js` — teammates, opponents and goalkeepers
- `game/src/match.js` — phases, clock, goals, full-time stats
- `game/src/render.js` — pitch, crowd, players, scoreboard, banners
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|play|goal|end`)
- `game/src/main.js` — the game loop
- `screenshots/` — real renders of the game's own code
- `main.ts` — the hand-in program (Node 22), copies `game/` + `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `serve.ts` — a tiny static server for local play (`node serve.ts`)

## License

MIT — see `LICENSE`.
