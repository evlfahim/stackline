// Core tower model: tile spawn, placement, overlap cut, score, height.
// Pure ESM, no DOM imports.
import { mulberry32, randFloat } from './rng';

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

export interface GameState {
  seed: number;
  tiles: Tile[]; // index 0 is the base tile
  falling: FallingTile | null;
  score: number;
  status: GameStatus;
  rng: () => number;
}

export const BASE_WIDTH = 200;
export const BASE_SPEED = 140; // world units / second
export const MIN_WIDTH = 40;
export const WIDTH_DECAY = 2.2; // per height level
export const SPEED_INCREMENT = 9; // per height level
export const WOBBLE_INCREMENT = 1.5; // per height level
export const MAX_WOBBLE = 14;

function difficulty(height: number) {
  return {
    width: Math.max(MIN_WIDTH, BASE_WIDTH - height * WIDTH_DECAY),
    speed: BASE_SPEED + height * SPEED_INCREMENT,
    wobble: Math.min(MAX_WOBBLE, height * WOBBLE_INCREMENT),
  };
}

function spawnFalling(state: GameState): FallingTile {
  const height = state.tiles.length - 1;
  const d = difficulty(height);
  const width = d.width * randFloat(state.rng, 0.9, 1.0);
  const dir: 1 | -1 = state.rng() < 0.5 ? -1 : 1;
  // Spawn at the edge opposite to direction of travel so it sweeps across.
  const x = dir === 1 ? -BASE_WIDTH / 2 - width : BASE_WIDTH / 2;
  return { x, width, dir, speed: d.speed, wobble: d.wobble };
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

export function getScore(state: GameState): number {
  return state.score;
}

export function getHeight(state: GameState): number {
  return state.tiles.length - 1; // number of placed tiles above the base
}
