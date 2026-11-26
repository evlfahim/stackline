# Stackline

> A browser stacker where every day is a deterministic seeded run with one undo and a local leaderboard, so players compare the same challenge instead of random luck.

Task: Stackline: browser game where you stack falling tiles to build a tower, with daily seeds and undo; better than generic stackers by adding seeded daily runs and a local leaderboard. #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic stackers with no shared daily challenge
- GameZone-style collections with no game-specific persistence
- PixelStacker-style visual tools without a competitive loop
- Hardware/LED stackers that are not browser-playable

## Features
- Seeded daily run from local date (mulberry32) with shareable seed
- One undo per run plus reset
- Local leaderboard in localStorage (per-day and all-time)
- Difficulty ramp: speed, tile width, and wobble increase with height
- Canvas rendering with tile colors/patterns and smooth fall animation
- Result card/share text for daily runs
- Pure core logic separated from UI for plugin reuse

## Stack
TypeScript + Vite + Canvas 2D + Vitest, localStorage persistence, no backend or paid services

## Becoming a plugin
Core lives in src/core as a pure ESM module (createGame, placeTile, undo, getDailySeed, leaderboard) with no DOM imports; wrap it as a browser plugin/embed by importing the core and rendering it in any host page or game shell.

## Steps
- [x] 1. Set up Vite + TypeScript + Vitest project with npm scripts and a passing smoke test
- [x] 2. Implement seeded RNG and daily seed derivation from the local date
- [x] 3. Implement core tower model: tile spawn, placement, overlap cut, score, height
- [x] 4. Implement undo stack and reset logic in core
- [x] 5. Implement localStorage leaderboard module (per-day and all-time)
- [x] 6. Build canvas UI: falling tile, controls, HUD, daily seed badge
- [x] 7. Add game loop with speed/width/wobble difficulty ramp
- [x] 8. Add undo/reset/share-result UI and wire to core
- [x] 9. Add tests for RNG, daily seed, undo, leaderboard, and placement rules
- [x] 10. Write README with run instructions and plugin-wrapping guide
- [x] 11. Fix README plugin-wrapping snippet to import getDailySeed/getDailySeedString from './src/core/daily' (and re-export or document correctly)
- [x] 12. Add a test or smoke check that the documented plugin import paths resolve
- [ ] 13. Verify result card/share box state after undo-from-game-over and document intended behavior
