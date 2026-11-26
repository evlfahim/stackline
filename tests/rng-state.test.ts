import { describe, it, expect } from 'vitest';
import { mulberry32 } from '../src/core/rng';

describe('mulberry32 state snapshot', () => {
  it('setState restores the exact sequence', () => {
    const rng = mulberry32(1234);
    rng(); rng(); rng();
    const s = rng.getState();
    const expected = [rng(), rng(), rng()];
    rng.setState(s);
    expect([rng(), rng(), rng()]).toEqual(expected);
  });

  it('getState returns a 32-bit unsigned integer', () => {
    const rng = mulberry32(9);
    const s = rng.getState();
    expect(s).toBeGreaterThanOrEqual(0);
    expect(s).toBeLessThanOrEqual(0xffffffff);
    expect(Number.isInteger(s)).toBe(true);
  });

  it('seed 0 works', () => {
    const rng = mulberry32(0);
    const v = rng();
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThan(1);
  });
});
