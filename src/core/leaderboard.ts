// Local leaderboard module (per-day and all-time).
// Pure ESM: storage is injected so this works in browsers, tests, or plugins.

export interface LeaderboardEntry {
  name: string;
  score: number;
  height: number;
  /** Local date of the run, YYYY-MM-DD. */
  date: string;
  /** Shareable seed string, e.g. "stackline-2026-11-26". */
  seed: string;
  /** Epoch ms when the entry was recorded. */
  timestamp: number;
}

/** Minimal storage contract (subset of the Web Storage API). */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const MAX_ENTRIES = 10;

const DAY_PREFIX = 'stackline:leaderboard:day:';
const ALL_KEY = 'stackline:leaderboard:all';
const DAYS_KEY = 'stackline:leaderboard:days';

function dayKey(date: string): string {
  return `${DAY_PREFIX}${date}`;
}

function readEntries(storage: StorageLike, key: string): LeaderboardEntry[] {
  try {
    const raw = storage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidEntry);
  } catch {
    return [];
  }
}

function isValidEntry(e: unknown): e is LeaderboardEntry {
  if (typeof e !== 'object' || e === null) return false;
  const o = e as Record<string, unknown>;
  return (
    typeof o.name === 'string' &&
    typeof o.score === 'number' && Number.isFinite(o.score) &&
    typeof o.height === 'number' && Number.isFinite(o.height) &&
    typeof o.date === 'string' &&
    typeof o.seed === 'string' &&
    typeof o.timestamp === 'number' && Number.isFinite(o.timestamp)
  );
}

function writeEntries(storage: StorageLike, key: string, entries: LeaderboardEntry[]): void {
  storage.setItem(key, JSON.stringify(entries));
}

function sortAndCap(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries]
    .sort((a, b) => b.score - a.score || a.timestamp - b.timestamp)
    .slice(0, MAX_ENTRIES);
}

function readDays(storage: StorageLike): string[] {
  try {
    const raw = storage.getItem(DAYS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(d => typeof d === 'string') : [];
  } catch {
    return [];
  }
}

function recordDay(storage: StorageLike, date: string): void {
  const days = readDays(storage);
  if (!days.includes(date)) {
    days.push(date);
    storage.setItem(DAYS_KEY, JSON.stringify(days));
  }
}

/** Add an entry to both the per-day and all-time leaderboards. Returns the updated day list. */
export function addEntry(storage: StorageLike, entry: LeaderboardEntry): LeaderboardEntry[] {
  const clean: LeaderboardEntry = {
    name: entry.name.trim().slice(0, 24) || 'Player',
    score: Math.max(0, Math.floor(entry.score)),
    height: Math.max(0, Math.floor(entry.height)),
    date: entry.date,
    seed: entry.seed,
    timestamp: entry.timestamp,
  };

  const day = sortAndCap([...readEntries(storage, dayKey(clean.date)), clean]);
  writeEntries(storage, dayKey(clean.date), day);
  recordDay(storage, clean.date);

  const all = sortAndCap([...readEntries(storage, ALL_KEY), clean]);
  writeEntries(storage, ALL_KEY, all);

  return day;
}

/** Get the per-day leaderboard (sorted, capped). */
export function getDayLeaderboard(storage: StorageLike, date: string): LeaderboardEntry[] {
  return readEntries(storage, dayKey(date));
}

/** Get the all-time leaderboard (sorted, capped). */
export function getAllTimeLeaderboard(storage: StorageLike): LeaderboardEntry[] {
  return readEntries(storage, ALL_KEY);
}

/** Remove all entries for a given date. */
export function clearDay(storage: StorageLike, date: string): void {
  storage.removeItem(dayKey(date));
  const days = readDays(storage).filter(d => d !== date);
  if (days.length) storage.setItem(DAYS_KEY, JSON.stringify(days));
  else storage.removeItem(DAYS_KEY);
  const all = readEntries(storage, ALL_KEY).filter(e => e.date !== date);
  writeEntries(storage, ALL_KEY, all);
}

/** Remove all leaderboard entries (all days and all-time). */
export function clearAll(storage: StorageLike): void {
  for (const d of readDays(storage)) storage.removeItem(dayKey(d));
  storage.removeItem(DAYS_KEY);
  storage.removeItem(ALL_KEY);
}
