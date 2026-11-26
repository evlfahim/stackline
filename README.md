# Stackline

A browser stacker where every day is a deterministic seeded run with one undo and a local leaderboard — players compare the same challenge instead of random luck.

> **Screenshots:** none yet — the game is canvas-rendered and can be run locally (`npm run dev`). Screenshots will be added under `docs/screenshots/` once captured.

## Why Stackline is better

| Alternative | What it lacks | Stackline |
| --- | --- | --- |
| Generic stackers (random every run) | No shared daily challenge | Deterministic daily seed from the local date — everyone plays the same tower |
| GameZone-style collections | No game-specific persistence | Per-day and all-time local leaderboard, saved locally |
| PixelStacker-style visual tools | No competitive loop | Score, height, undo, share text, and a leaderboard built in |
| Hardware/LED stackers | Not browser-playable | Runs in any browser, no install, no backend |

## Features

- Seeded daily run derived from the local date (mulberry32 RNG), with a shareable seed string (`stackline-YYYY-MM-DD`)
- One undo per run plus reset
- Local leaderboard in `localStorage` (per-day and all-time, top 10)
- Difficulty ramp: speed, tile width, and wobble increase with height
- Canvas 2D rendering with tile colors/patterns and smooth fall animation
- Result card / share text for daily runs
- Pure core logic in `src/core` (no DOM imports) for plugin reuse

## Install and run

```sh
npm install
npm run dev        # start the dev server
```

Then open the printed URL (default http://localhost:5173).

Other scripts:

```sh
npm test           # run the Vitest suite
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + production build to dist/
npm run preview    # preview the production build
```

## Tests

```sh
npm test
```

The suite covers RNG determinism, daily-seed derivation and parsing, placement rules, undo/reset, leaderboard add/sort/clear, share text, difficulty ramp, and plugin import-path resolution.

## How to play

- Click the canvas, press **Space**, or press **Place** to drop the falling tile.
- The tile overhang is cut; the tower grows. One **Undo** per run, plus **Reset**.
- When the run ends, save your score to the leaderboard and copy the share text.

### Result card / share box after undo

The result card (share text, Save score button) is shown only while the run is in the `over` state. If you undo the game-over placement, the run returns to `playing`: the result card hides, the falling tile is restored, and the run can continue. The single undo is consumed by that undo, so no further undo is available. If you had already saved your score before undoing, the save is not rolled back — the leaderboard entry stands (the UI re-enables the Save button after undo, so saving again would add a duplicate entry; treat the first save as final). Reset always starts a fresh run with the same seed and clears the saved-this-run flag.

## Project layout

```
src/core/      Pure ESM game logic (no DOM)
  rng.ts         mulberry32 RNG, hashString, randInt/randFloat
  daily.ts       Local-date seed derivation and seed-string parsing
  tower.ts       Tower model: spawn, tick, placeTile, undo, reset, difficulty
  leaderboard.ts localStorage-backed per-day and all-time leaderboards
  share.ts       Share-text builder for daily runs
src/ui/        Canvas renderer
src/main.ts    UI wiring (controls, HUD, leaderboard panel, result card)
tests/         Vitest suite (RNG, daily seed, placement, undo, leaderboard, share, difficulty)
```

## Plugin wrapping

The core is a pure ESM module with no DOM imports, so it can be embedded in any host page or game shell:

```ts
import { createGame, tick, placeTile, undo, canUndo, reset, getScore, getHeight } from './src/core/tower';
import { getDailySeed, getDailySeedString } from './src/core/daily';
import { addEntry, getDayLeaderboard, getAllTimeLeaderboard } from './src/core/leaderboard';
import { buildShareText } from './src/core/share';
```

Usage sketch:

```ts
const seed = getDailySeed();           // deterministic for today's local date
const game = createGame(seed);

// in your rAF loop:
tick(game, dt);                         // advance the falling tile

// on input:
placeTile(game);                        // cut overhang, grow tower
if (canUndo(game)) undo(game);          // one undo per run
reset(game);                            // fresh run, same seed

// leaderboard (inject any StorageLike, e.g. window.localStorage):
addEntry(storage, { name: 'You', score: getScore(game), height: getHeight(game), date: '2026-11-26', seed: getDailySeedString(), timestamp: Date.now() });
getDayLeaderboard(storage, '2026-11-26');
getAllTimeLeaderboard(storage);

// share text:
buildShareText({ seed: getDailySeedString(), score: getScore(game), height: getHeight(game), date: '2026-11-26' });
```

To ship as a plugin/embed:

1. Keep `src/core` untouched — it has no DOM or browser globals.
2. Import it from your host page (or bundle it with your own build) and render with your own canvas/DOM.
3. Inject storage (`StorageLike`) into the leaderboard functions rather than touching `localStorage` directly.
4. Drive `tick`/`placeTile` from your own loop and input handling; the core never touches the DOM.

## Determinism

`getDailySeed(date)` derives a 32-bit seed from the local `YYYY-MM-DD` string via `hashString`, so every player on the same local date gets the same tower challenge. The seed string (`stackline-YYYY-MM-DD`) is shareable and parseable via `parseSeedString`.
