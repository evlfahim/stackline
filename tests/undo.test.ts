import { describe, it, expect } from 'vitest';
import { createGame, placeTile, undo, canUndo, reset, getHeight } from '../src/core/tower';

function placeCentered(g: ReturnType<typeof createGame>) {
  const f = g.falling!;
  f.x = -f.width / 2;
  return placeTile(g);
}

describe('undo', () => {
  it('restores tiles, score and falling tile after a placement', () => {
    const g = createGame(11);
    const f = g.falling!;
    f.x = -f.width / 2;
    const before = { tiles: g.tiles.length, score: g.score, falling: { ...f } };
    placeTile(g);
    expect(g.score).toBe(1);
    expect(undo(g)).toBe(true);
    expect(g.score).toBe(before.score);
    expect(g.tiles).toHaveLength(before.tiles);
    expect(g.falling).toEqual(before.falling);
    expect(getHeight(g)).toBe(0);
  });

  it('restores RNG state so the next spawn matches the pre-placement spawn', () => {
    const g = createGame(11);
    const f = g.falling!;
    f.x = -f.width / 2;
    const spawnBefore = { ...f };
    placeTile(g);
    undo(g);
    expect(g.falling).toEqual(spawnBefore);
  });

  it('allows only one undo per run', () => {
    const g = createGame(11);
    placeCentered(g);
    expect(undo(g)).toBe(true);
    expect(undo(g)).toBe(false);
    expect(canUndo(g)).toBe(false);
  });

  it('can undo a game-over placement', () => {
    const g = createGame(11);
    placeCentered(g); // one successful placement
    const f = g.falling!;
    f.x = 500; // force game over
    placeTile(g);
    expect(g.status).toBe('over');
    expect(undo(g)).toBe(true);
    expect(g.status).toBe('playing');
    expect(g.score).toBe(1);
  });

  it('returns false when there is nothing to undo', () => {
    const g = createGame(11);
    expect(undo(g)).toBe(false);
  });
});

describe('reset', () => {
  it('restores a fresh run with the same seed', () => {
    const g = createGame(77);
    placeCentered(g);
    placeCentered(g);
    undo(g);
    reset(g);
    expect(g.seed).toBe(77);
    expect(g.score).toBe(0);
    expect(g.tiles).toHaveLength(1);
    expect(g.status).toBe('playing');
    expect(g.undoUsed).toBe(false);
    expect(g.snapshot).toBeNull();
    const fresh = createGame(77);
    expect(g.falling).toEqual(fresh.falling);
  });

  it('allows a fresh undo after reset', () => {
    const g = createGame(77);
    placeCentered(g);
    undo(g);
    reset(g);
    placeCentered(g);
    expect(canUndo(g)).toBe(true);
    expect(undo(g)).toBe(true);
  });
});
