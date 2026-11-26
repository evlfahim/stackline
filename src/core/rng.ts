// Seeded RNG utilities (pure, no DOM).

export interface Rng {
  (): number;
  /** Capture the internal state (32-bit) for snapshot/restore. */
  getState(): number;
  /** Restore a previously captured state. */
  setState(s: number): void;
}

/** mulberry32: small deterministic PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  const fn = function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  } as Rng;
  fn.getState = () => a >>> 0;
  fn.setState = (s: number) => { a = s >>> 0; };
  return fn;
}

/** Hash a string to a 32-bit unsigned integer (FNV-1a). */
export function hashString(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Deterministic integer in [min, max] inclusive. */
export function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Deterministic float in [min, max). */
export function randFloat(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}
