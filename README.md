# NEON SWARM

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/vivivexa/neon-swarm/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/vivivexa/neon-swarm/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

A wave-based neon arena shooter that runs offline in a desktop browser from
plain static files. You pilot a lone interceptor ship against a swarm that
grows denser every wave: chasers, lunging dashers, splitting blobs, armoured
tanks, and a boss core every fifth wave.

## How to play

- **Move** — WASD or arrow keys
- **Aim** — mouse; hold the mouse button (or Space) to fire
- **Dash** — Shift or right mouse button (brief invulnerability, has a cooldown)
- **Pause** — P or Esc · **Mute** — M · **Restart** — Enter on the game-over screen

Kills chain into a combo multiplier (up to ×8) that decays if you stop
shooting. Enemies drop pickups: rapid fire, triple spread, a one-hit shield,
an extra life, and a screen-clearing bomb. The score sits at the top of the
screen, your lives are counted in the top-left corner, and the current wave
is shown in the top-right. When your last life is gone, the game-over screen
shows your final score.

## Run it

```
node serve.ts        # then open http://localhost:8080
```

Hand the entry in with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`,
which copies `game/` and `screenshots/` to the output and writes
`dossier.json` with the vendored make.fun library.

## Layout

- `game/` — the playable game (canvas 2D, no library, no network requests)
  - `game/src/config.js` — arena, palette and tuning constants
  - `game/src/random.js` — seeded deterministic RNG
  - `game/src/input.js` — keyboard and mouse state
  - `game/src/audio.js` — WebAudio-synthesised sound effects and bass loop
  - `game/src/particles.js` — sparks, shockwaves, floating score text
  - `game/src/enemies.js` — enemy types, behaviours and the boss core
  - `game/src/pickups.js` — pickup types, drops and effects
  - `game/src/waves.js` — the wave director (composition and pacing)
  - `game/src/player.js` — the interceptor ship: movement, dash, weapons
  - `game/src/world.js` — game state, simulation step, collisions, combo
  - `game/src/hud.js` — score, lives, wave, combo meter and boss bar
  - `game/src/render.js` — arena, entities, title and game-over screens
  - `game/src/shots.js` — deterministic screenshot scenes (`?shot=`)
  - `game/src/main.js` — boot, fixed-step loop and screen state machine
- `screenshots/` — four renders of the game's own code (first by name is the cover)
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes the dossier)
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged

Licensed under the MIT License.
