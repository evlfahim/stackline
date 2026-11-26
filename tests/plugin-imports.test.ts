import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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

  it('every import path in the README resolves to a real module with named exports', async () => {
    const readme = readFileSync(resolve(__dirname, '../README.md'), 'utf8');
    const importRe = /import\s*\{([^}]+)\}\s*from\s*'(\.\/src\/core\/[^']+)'/g;
    const matches = [...readme.matchAll(importRe)];
    expect(matches.length).toBeGreaterThanOrEqual(4);
    for (const m of matches) {
      const names = m[1].split(',').map(s => s.trim()).filter(Boolean);
      const modPath = resolve(__dirname, '..', m[2]);
      const mod = await import(modPath);
      for (const name of names) {
        expect(typeof mod[name], `${m[2]} exports ${name}`).toBe('function');
      }
    }
  });
});
