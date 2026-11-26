import { describe, it, expect, beforeEach } from 'vitest';
import {
  addEntry, getDayLeaderboard, getAllTimeLeaderboard, clearDay, clearAll,
  MAX_ENTRIES, type LeaderboardEntry, type StorageLike,
} from '../src/core/leaderboard';

function memStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: k => (data.has(k) ? data.get(k)! : null),
    setItem: (k, v) => { data.set(k, v); },
    removeItem: k => { data.delete(k); },
  };
}

function entry(over: Partial<LeaderboardEntry> = {}): LeaderboardEntry {
  return {
    name: 'Ada', score: 5, height: 5, date: '2026-11-26',
    seed: 'stackline-2026-11-26', timestamp: 1000, ...over,
  };
}

let storage: ReturnType<typeof memStorage>;
beforeEach(() => { storage = memStorage(); });

describe('leaderboard', () => {
  it('adds and returns sorted day entries', () => {
    addEntry(storage, entry({ name: 'A', score: 3, timestamp: 1 }));
    addEntry(storage, entry({ name: 'B', score: 9, timestamp: 2 }));
    const day = getDayLeaderboard(storage, '2026-11-26');
    expect(day.map(e => e.name)).toEqual(['B', 'A']);
  });

  it('caps day list at MAX_ENTRIES', () => {
    for (let i = 0; i < MAX_ENTRIES + 5; i++) {
      addEntry(storage, entry({ name: `P${i}`, score: i, timestamp: i }));
    }
    const day = getDayLeaderboard(storage, '2026-11-26');
    expect(day).toHaveLength(MAX_ENTRIES);
    expect(day[0].score).toBe(MAX_ENTRIES + 4);
  });

  it('maintains all-time leaderboard across days', () => {
    addEntry(storage, entry({ name: 'A', score: 4, date: '2026-11-25', timestamp: 1 }));
    addEntry(storage, entry({ name: 'B', score: 7, date: '2026-11-26', timestamp: 2 }));
    const all = getAllTimeLeaderboard(storage);
    expect(all.map(e => e.name)).toEqual(['B', 'A']);
  });

  it('breaks score ties by earlier timestamp', () => {
    addEntry(storage, entry({ name: 'Late', score: 5, timestamp: 200 }));
    addEntry(storage, entry({ name: 'Early', score: 5, timestamp: 100 }));
    const day = getDayLeaderboard(storage, '2026-11-26');
    expect(day.map(e => e.name)).toEqual(['Early', 'Late']);
  });

  it('sanitizes entries (trim, floor, default name)', () => {
    addEntry(storage, entry({ name: '   ', score: 3.9, height: 2.5 }));
    const day = getDayLeaderboard(storage, '2026-11-26');
    expect(day[0].name).toBe('Player');
    expect(day[0].score).toBe(3);
    expect(day[0].height).toBe(2);
  });

  it('clearDay removes day entries and all-time entries for that date', () => {
    addEntry(storage, entry({ name: 'A', score: 5, date: '2026-11-26' }));
    addEntry(storage, entry({ name: 'B', score: 6, date: '2026-11-25' }));
    clearDay(storage, '2026-11-26');
    expect(getDayLeaderboard(storage, '2026-11-26')).toEqual([]);
    const all = getAllTimeLeaderboard(storage);
    expect(all.map(e => e.name)).toEqual(['B']);
  });

  it('clearAll removes everything', () => {
    addEntry(storage, entry({ date: '2026-11-26' }));
    addEntry(storage, entry({ date: '2026-11-25' }));
    clearAll(storage);
    expect(getAllTimeLeaderboard(storage)).toEqual([]);
    expect(getDayLeaderboard(storage, '2026-11-26')).toEqual([]);
  });

  it('ignores corrupted storage data', () => {
    storage.setItem('stackline:leaderboard:day:2026-11-26', 'not json');
    storage.setItem('stackline:leaderboard:all', JSON.stringify([{ bogus: true }]));
    expect(getDayLeaderboard(storage, '2026-11-26')).toEqual([]);
    expect(getAllTimeLeaderboard(storage)).toEqual([]);
  });
});
