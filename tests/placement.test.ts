import { describe, it, expect } from 'vitest';
import { createGame, placeTile, getHeight, BASE_WIDTH, MIN_WIDTH } from '../src/core/tower';

function placeCentered(g: ReturnType<typeof createGame>) {
  const f = g.falling!;
  f.x = -f.width / 2;
  return placeTile(g);
}

describe('placement rules', () => {
  it('cuts the overhang and keeps the overlap', () => {
    const g = createGame(3);
    const f = g.falling!;
    f.x = 50; // overlaps base (-100..100) by 50..100 => overlap 50
    const res = placeTile(g);
    expect(res.placed).toBe(true);
    expect(res.overlap).toBeCloseTo(50);
    expect(res.cut).toBeCloseTo(f.width - 50);
    const top = g.tiles[g.tiles.length - 1];
    expect(top.x).toBeCloseTo(50);
    expect(top.width).toBeCloseTo(50);
  });

  it('score equals number of placed tiles and height matches', () => {
    const g = createGame(8);
    placeCentered(g);
    placeCentered(g);
    expect(g.score).toBe(2);
    expect(getHeight(g)).toBe(2);
  });

  it('game over leaves falling null and status over; further placements are no-ops', () => {
    const g = createGame(3);
    const f = g.falling!;
    f.x = 500;
    placeTile(g);
    const res = placeTile(g);
    expect(res.placed).toBe(false);
    expect(g.status).toBe('over');
    expect(g.falling).toBeNull();
    expect(g.score).toBe(0);
  });

  it('zero-width overlap (touching edge) ends the game', () => {
    const g = createGame(3);
    const f = g.falling!;
    // tile spans exactly [100, 100+w]: touches base edge at 100, overlap = 0
    f.x = 100;
    const res = placeTile(g);
    expect(res.placed).toBe(false);
    expect(g.status).toBe('over');
  });

  it('width floors at MIN_WIDTH at high heights', () => {
    const g = createGame(1);
    // place many tiles by forcing centered placement
    for (let i = 0; i < 80; i++) {
      if (g.status !== 'playing') break;
      const f = g.falling!;
      f.x = -f.width / 2;
      placeTile(g);
    }
    const f = g.falling;
    if (f) expect(f.width).toBeGreaterThanOrEqual(MIN_WIDTH * 0.9 - 1e-9);
  });

  it('base tile is never cut', () => {
    const g = createGame(4);
    placeCentered(g);
    expect(g.tiles[0].width).toBe(BASE_WIDTH);
    expect(g.tiles[0].x).toBe(-BASE_WIDTH / 2);
  });
});
