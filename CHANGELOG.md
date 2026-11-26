# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-11-26

### Added
- Seeded daily run derived from the local date (mulberry32 RNG), with shareable seed string (`stackline-YYYY-MM-DD`) and seed-string parsing
- Core tower model: tile spawn, placement with overhang cut, score, height, and difficulty ramp (speed, tile width, wobble increase with height)
- One undo per run plus reset
- Local leaderboard in `localStorage` (per-day and all-time, top 10), with injected `StorageLike` for plugin reuse
- Canvas 2D rendering with tile colors/patterns and smooth fall animation
- Result card / share text for daily runs
- Pure core logic in `src/core` (no DOM imports) for plugin reuse
- Vitest suite covering RNG, daily seed, placement, undo, leaderboard, share, difficulty, and plugin import-path resolution
