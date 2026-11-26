import { describe, it, expect } from 'vitest';
import { buildShareText } from '../src/core/share';

describe('buildShareText', () => {
  it('includes date, score, height and seed', () => {
    const t = buildShareText({ score: 7, height: 7, seed: 'stackline-2026-11-26', date: '2026-11-26' });
    expect(t).toContain('2026-11-26');
    expect(t).toContain('score 7');
    expect(t).toContain('height 7');
    expect(t).toContain('stackline-2026-11-26');
  });

  it('floors and clamps negative/fractional values', () => {
    const t = buildShareText({ score: 3.9, height: -2, seed: 's', date: 'd' });
    expect(t).toContain('score 3');
    expect(t).toContain('height 0');
  });
});
