import { describe, it, expect } from 'vitest';
import { mulberry32, hashString, randInt, randFloat } from '../src/core/rng';
import { formatLocalDate, getDailySeed, getDailySeedString, parseSeedString } from '../src/core/daily';

describe('mulberry32', () => {
  it('is deterministic for the same seed', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });

  it('produces values in [0, 1)', () => {
    const rng = mulberry32(123);
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('differs across seeds', () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    expect(seqA).not.toEqual(seqB);
  });
});

describe('hashString', () => {
  it('is deterministic and 32-bit unsigned', () => {
    expect(hashString('stackline:2026-11-26')).toBe(hashString('stackline:2026-11-26'));
    const h = hashString('hello');
    expect(h).toBeGreaterThanOrEqual(0);
    expect(h).toBeLessThanOrEqual(0xffffffff);
  });
});

describe('randInt / randFloat', () => {
  it('stays within range', () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 500; i++) {
      const r = randInt(rng, 3, 9);
      expect(r).toBeGreaterThanOrEqual(3);
      expect(r).toBeLessThanOrEqual(9);
      expect(Number.isInteger(r)).toBe(true);
      const f = randFloat(rng, 1.5, 2.5);
      expect(f).toBeGreaterThanOrEqual(1.5);
      expect(f).toBeLessThan(2.5);
    }
  });
});

describe('daily seed', () => {
  it('formats local date as YYYY-MM-DD', () => {
    expect(formatLocalDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(formatLocalDate(new Date(2026, 11, 31))).toBe('2026-12-31');
  });

  it('is stable regardless of time of day', () => {
    const morning = new Date(2026, 10, 26, 0, 1);
    const evening = new Date(2026, 10, 26, 23, 59);
    expect(getDailySeed(morning)).toBe(getDailySeed(evening));
  });

  it('differs across dates', () => {
    expect(getDailySeed(new Date(2026, 10, 26))).not.toBe(getDailySeed(new Date(2026, 10, 27)));
  });

  it('round-trips through the shareable string', () => {
    const d = new Date(2026, 10, 26);
    const s = getDailySeedString(d);
    expect(s).toBe('stackline-2026-11-26');
    expect(parseSeedString(s)).toBe(getDailySeed(d));
  });

  it('rejects invalid seed strings', () => {
    expect(parseSeedString('nope')).toBeNull();
    expect(parseSeedString('stackline-2026-13-01')).toBeNull();
  });
});
