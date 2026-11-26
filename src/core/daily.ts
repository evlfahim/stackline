// Daily seed derivation from the local date (pure, no DOM).
import { hashString } from './rng';

/** Format a Date as YYYY-MM-DD in local time. */
export function formatLocalDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Derive the deterministic daily seed for a local date.
 * Same date => same seed, regardless of time of day or timezone offset.
 */
export function getDailySeed(date: Date = new Date()): number {
  return hashString(`stackline:${formatLocalDate(date)}`);
}

/** Shareable seed string for a date, e.g. "stackline-2026-11-26". */
export function getDailySeedString(date: Date = new Date()): string {
  return `stackline-${formatLocalDate(date)}`;
}

/** Parse a shareable seed string back into a seed number. Returns null if invalid. */
export function parseSeedString(s: string): number | null {
  const m = /^stackline-(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), day = Number(m[3]);
  if (mo < 1 || mo > 12 || day < 1 || day > 31) return null;
  const d = new Date(y, mo - 1, day);
  if (d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== day) return null;
  return hashString(`stackline:${m[1]}-${m[2]}-${m[3]}`);
}
