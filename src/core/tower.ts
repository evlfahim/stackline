// Core tower model: tile spawn, placement, overlap cut, score, height, undo/reset.
// Pure ESM, no DOM imports.
import { mulberry32, randFloat, type Rng } from './rng';

export interface Tile {
  /** Left edge in world units (world is centered on x = 0). */
  x: number;
  width: number;
}

export interface FallingTile {
  x: number;
  width: number;
  dir: 1 | -1;
  /** Horizontal speed in world units per second. */
  speed: number;
  /** Vertical wobble amplitude in world units (visual only). */
  wobble: number;
}

export type GameStatus = 'playing' | 'over';

interface Snapshot {
  tiles: Tile[];
  falling: FallingTile | null;
  score: number;
  status: GameStatus;
  rngState: number;
}

export interface GameState {
  seed: number;
  tiles: Tile[]; // index 0 is the base tile
  falling: FallingTile | null;
  score: number;
  status: GameStatus;
  rng: Rng;
  /** Snapshot taken before the most recent placement (for undo). */
  snapshot: Snapshot | null;
  /** Whether the single undo for this run has been used. */
  undoUsed: boolean;
}

export const BASE_WIDTH = 200;
export const BASE_SPEED = 140; // world units / second
export const MIN_WIDTH = 40;
export const WIDTH_DECAY = 2.2; // per height level
export const SPEED_INCREMENT = 9; // per height level
export const WOBBLE_INCREMENT = 1.5; // per height level
export const MAX_WOBBLE = 14;

export interface Difficulty {
  /** Target tile width in world units at this height. */
  width: number;
  /** Falling tile speed in world units per second. */
  speed: number;
  /** Wobble amplitude in world units (visual only). */
  wobble: number;
}

/** Difficulty ramp for a given tower height (number of placed tiles). */
export function getDifficulty(height: number): Difficulty {
  const h = Math.max(0, height);
  return {
    width: Math.max(MIN_WIDTH, BASE_WIDTH - h * WIDTH_DECAY),
    speed: BASE_SPEED + h * SPEED_INCREMENT,
    wobble: Math.min(MAX_WOBBLE, h * WOBBLE_INCREMENT),
  };
}

function spawnFalling(state: GameState): FallingTile {
  const height = state.tiles.length - 1;
  const d = getDifficulty(height);
  const width = d.width * randFloat(state.rng, 0.9, 1.0);
  const dir: 1 | -1 = state.rng() < 0.5 ? -1 : 1;
  // Spawn at the edge opposite to direction of travel so it sweeps across.
  const x = dir === 1 ? -BASE_WIDTH / 2 - width : BASE_WIDTH / 2;
  return { x, width, dir, speed: d.speed, wobble: d.wobble };
}

function takeSnapshot(state: GameState): Snapshot {
  return {
    tiles: state.tiles.map(t => ({ ...t })),
    falling: state.falling ? { ...state.falling } : null,
    score: state.score,
    status: state.status,
    rngState: state.rng.getState(),
  };
}

function restoreSnapshot(state: GameState, snap: Snapshot): void {
  state.tiles = snap.tiles.map(t => ({ ...t }));
  state.falling = snap.falling ? { ...snap.falling } : null;
  state.score = snap.score;
  state.status = snap.status;
  state.rng.setState(snap.rngState);
}

export function createGame(seed: number): GameState {
  const rng = mulberry32(seed);
  const state: GameState = {
    seed,
    tiles: [{ x: -BASE_WIDTH / 2, width: BASE_WIDTH }],
    falling: null,
    score: 0,
    status: 'playing',
    rng,
    snapshot: null,
    undoUsed: false,
  };
  state.falling = spawnFalling(state);
  return state;
}

/** Advance the falling tile horizontally by dt seconds. Returns the tile (or null if over). */
export function tick(state: GameState, dt: number): FallingTile | null {
  if (state.status !== 'playing' || !state.falling) return null;
  const f = state.falling;
  f.x += f.dir * f.speed * dt;
  // Bounce off the spawn bounds so it keeps sweeping across the tower.
  const left = -BASE_WIDTH / 2 - f.width;
  const right = BASE_WIDTH / 2;
  if (f.dir === 1 && f.x >= right) {
    f.dir = -1;
    f.x = right;
  } else if (f.dir === -1 && f.x <= left) {
    f.dir = 1;
    f.x = left;
  }
  return f;
}

export interface PlaceResult {
  placed: boolean;
  /** Overlap width with the tile below (0 if game over). */
  overlap: number;
  /** Overhang width that was cut away. */
  cut: number;
  score: number;
}

/**
 * Place the falling tile at its current x position.
 * Overlap is computed against the top tile; the overhang is cut away.
 * If there is no overlap, the run ends.
 */
export function placeTile(state: GameState): PlaceResult {
  if (state.status !== 'playing' || !state.falling) {
    return { placed: false, overlap: 0, cut: 0, score: state.score };
  }
  // Snapshot before mutating so undo can restore this exact state.
  state.snapshot = takeSnapshot(state);
  const f = state.falling;
  const top = state.tiles[state.tiles.length - 1];
  const left = Math.max(f.x, top.x);
  const right = Math.min(f.x + f.width, top.x + top.width);
  const overlap = right - left;

  if (overlap <= 0) {
    state.status = 'over';
    state.falling = null;
    return { placed: false, overlap: 0, cut: f.width, score: state.score };
  }

  const cut = f.width - overlap;
  state.tiles.push({ x: left, width: overlap });
  state.score += 1;
  state.falling = spawnFalling(state);
  return { placed: true, overlap, cut, score: state.score };
}

/**
 * Undo the most recent placement. One undo per run.
 * Restores tiles, score, falling tile, status and RNG state.
 * Returns true if an undo happened.
 */
export function undo(state: GameState): boolean {
  if (state.undoUsed || !state.snapshot) return false;
  restoreSnapshot(state, state.snapshot);
  state.snapshot = null;
  state.undoUsed = true;
  return true;
}

/** Whether the run still has an undo available. */
export function canUndo(state: GameState): boolean {
  return !state.undoUsed && state.snapshot !== null;
}

/** Reset the run to a fresh state with the same seed. */
export function reset(state: GameState): GameState {
  const fresh = createGame(state.seed);
  state.tiles = fresh.tiles;
  state.falling = fresh.falling;
  state.score = fresh.score;
  state.status = fresh.status;
  state.rng = fresh.rng;
  state.snapshot = null;
  state.undoUsed = false;
  return state;
}

export function getScore(state: GameState): number {
  return state.score;
}

export function getHeight(state: GameState): number {
  return state.tiles.length - 1; // number of placed tiles above the base
}
