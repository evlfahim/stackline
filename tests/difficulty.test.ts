import { describe, it, expect } from 'vitest';
import { getDifficulty, createGame, placeTile, getHeight, BASE_WIDTH, MIN_WIDTH, MAX_WOBBLE, BASE_SPEED } from '../src/core/tower';

describe('difficulty ramp', () => {
  it('speed increases with height', () => {
    expect(getDifficulty(0).speed).toBe(BASE_SPEED);
    expect(getDifficulty(5).speed).toBeGreaterThan(getDifficulty(0).speed);
  });

  it('width decreases with height and floors at MIN_WIDTH', () => {
    expect(getDifficulty(0).width).toBe(BASE_WIDTH);
    expect(getDifficulty(10).width).toBeLessThan(getDifficulty(0).width);
    expect(getDifficulty(1000).width).toBe(MIN_WIDTH);
  });

  it('wobble increases with height and caps at MAX_WOBBLE', () => {
    expect(getDifficulty(0).wobble).toBe(0);
    expect(getDifficulty(5).wobble).toBeGreaterThan(0);
    expect(getDifficulty(1000).wobble).toBe(MAX_WOBBLE);
  });

  it('spawned falling tile reflects current difficulty', () => {
    const g = createGame(11);
    const d = getDifficulty(0);
    expect(g.falling!.speed).toBe(d.speed);
    expect(g.falling!.wobble).toBe(d.wobble);
    expect(g.falling!.width).toBeLessThanOrEqual(d.width);
    expect(g.falling!.width).toBeGreaterThanOrEqual(d.width * 0.9);
  });

  it('spawned speed/width/wobble grow as the tower grows', () => {
    const g = createGame(3);
    const speeds: number[] = [];
    const wobbles: number[] = [];
    for (let i = 0; i < 4; i++) {
      speeds.push(g.falling!.speed);
      wobbles.push(g.falling!.wobble);
      const f = g.falling!;
      f.x = -f.width / 2;
      placeTile(g);
    }
    for (let i = 1; i < speeds.length; i++) {
      expect(speeds[i]).toBeGreaterThan(speeds[i - 1]);
      expect(wobbles[i]).toBeGreaterThanOrEqual(wobbles[i - 1]);
    }
    expect(getHeight(g)).toBe(4);
  });
});
