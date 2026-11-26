import { describe, it, expect } from 'vitest';
import { createGame, tick, placeTile, getScore, getHeight, BASE_WIDTH } from '../src/core/tower';

describe('tower model', () => {
  it('creates a game with a base tile and a falling tile', () => {
    const g = createGame(123);
    expect(g.tiles).toHaveLength(1);
    expect(g.tiles[0].width).toBe(BASE_WIDTH);
    expect(g.falling).not.toBeNull();
    expect(g.score).toBe(0);
    expect(g.status).toBe('playing');
  });

  it('is deterministic for the same seed', () => {
    const a = createGame(42);
    const b = createGame(42);
    expect(a.falling).toEqual(b.falling);
  });

  it('tick moves the falling tile and bounces at bounds', () => {
    const g = createGame(7);
    const f = g.falling!;
    const x0 = f.x;
    tick(g, 0.1);
    expect(f.x).not.toBe(x0);
    // bounce: force it past the right bound
    f.x = BASE_WIDTH / 2;
    f.dir = 1;
    tick(g, 0.1);
    expect(f.dir).toBe(-1);
  });

  it('places a tile with overlap and cuts the overhang', () => {
    const g = createGame(99);
    const f = g.falling!;
    f.x = -50; // overlapping base (-100..100)
    const res = placeTile(g);
    expect(res.placed).toBe(true);
    expect(res.overlap).toBeGreaterThan(0);
    expect(g.tiles).toHaveLength(2);
    expect(g.score).toBe(1);
    expect(getScore(g)).toBe(1);
    expect(getHeight(g)).toBe(1);
  });

  it('ends the game when there is no overlap', () => {
    const g = createGame(99);
    const f = g.falling!;
    f.x = 500; // way off to the right
    const res = placeTile(g);
    expect(res.placed).toBe(false);
    expect(g.status).toBe('over');
    expect(g.falling).toBeNull();
  });

  it('difficulty ramps: speed increases with height', () => {
    const g = createGame(5);
    const speeds: number[] = [];
    for (let i = 0; i < 3; i++) {
      speeds.push(g.falling!.speed);
      const f = g.falling!;
      f.x = -f.width / 2; // centered, guaranteed overlap
      placeTile(g);
    }
    expect(speeds[1]).toBeGreaterThan(speeds[0]);
    expect(speeds[2]).toBeGreaterThan(speeds[1]);
  });
});
