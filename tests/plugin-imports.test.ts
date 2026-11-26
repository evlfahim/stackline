import { describe, it, expect } from 'vitest';
// Mirrors the documented plugin-wrapping import paths in README.md.
import { createGame, tick, placeTile, undo, canUndo, reset, getScore, getHeight } from '../src/core/tower';
import { getDailySeed, getDailySeedString } from '../src/core/daily';
import { addEntry, getDayLeaderboard, getAllTimeLeaderboard } from '../src/core/leaderboard';
import { buildShareText } from '../src/core/share';

describe('documented plugin import paths', () => {
  it('resolve and are callable', () => {
    const seed = getDailySeed();
    expect(typeof seed).toBe('number');
    expect(getDailySeedString()).toMatch(/^stackline-\d{4}-\d{2}-\d{2}$/);
    const game = createGame(seed);
    expect(typeof tick).toBe('function');
    expect(typeof placeTile).toBe('function');
    expect(typeof undo).toBe('function');
    expect(typeof canUndo).toBe('function');
    expect(typeof reset).toBe('function');
    expect(typeof getScore).toBe('function');
    expect(typeof getHeight).toBe('function');
    expect(typeof addEntry).toBe('function');
    expect(typeof getDayLeaderboard).toBe('function');
    expect(typeof getAllTimeLeaderboard).toBe('function');
    expect(typeof buildShareText).toBe('function');
  });
});
