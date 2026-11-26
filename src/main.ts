// Stackline UI: canvas rendering, game loop, HUD, controls, daily seed badge.
import { createGame, tick, placeTile, undo, canUndo, reset, getScore, getHeight, getDifficulty, type GameState } from './core/tower';
import { getDailySeed, getDailySeedString } from './core/daily';
import { drawGame } from './ui/renderer';

const TILE_HEIGHT = 34;
const WORLD_SCALE = 1.6; // canvas px per world unit
const BASE_Y = 600;

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const seedBadge = document.getElementById('seed-badge')!;
const hudScore = document.getElementById('hud-score')!;
const hudHeight = document.getElementById('hud-height')!;
const hudUndo = document.getElementById('hud-undo')!;
const hudSpeed = document.getElementById('hud-speed')!;
const statusLine = document.getElementById('status-line')!;
const btnPlace = document.getElementById('btn-place') as HTMLButtonElement;
const btnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
const btnReset = document.getElementById('btn-reset') as HTMLButtonElement;

const today = new Date();
const seed = getDailySeed(today);
const seedString = getDailySeedString(today);
seedBadge.textContent = seedString;

let state: GameState = createGame(seed);
let lastTime = performance.now();
let rafId = 0;

function cameraY(): number {
  const visible = Math.floor(canvas.height / TILE_HEIGHT) - 2;
  const top = state.tiles.length;
  return Math.max(0, top - visible);
}

function updateHud(): void {
  hudScore.textContent = String(getScore(state));
  hudHeight.textContent = String(getHeight(state));
  const d = getDifficulty(getHeight(state));
  hudSpeed.textContent = `${Math.round(d.speed)} u/s`;
  const undoReady = canUndo(state);
  hudUndo.textContent = undoReady ? 'ready' : 'used';
  btnUndo.disabled = !undoReady;
  btnPlace.disabled = state.status !== 'playing';
  btnReset.disabled = false;
  if (state.status === 'over') {
    statusLine.textContent = `Run over — score ${getScore(state)}`;
  } else {
    statusLine.textContent = '';
  }
}

function loop(now: number): void {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (state.status === 'playing') tick(state, dt);
  drawGame(ctx, state, { tileHeight: TILE_HEIGHT, worldScale: WORLD_SCALE, baseY: BASE_Y, cameraY: cameraY() }, now);
  updateHud();
  rafId = requestAnimationFrame(loop);
}

function place(): void {
  if (state.status !== 'playing') return;
  placeTile(state);
}

function doUndo(): void {
  if (undo(state)) updateHud();
}

function doReset(): void {
  reset(state);
  updateHud();
}

canvas.addEventListener('pointerdown', place);
btnPlace.addEventListener('click', place);
btnUndo.addEventListener('click', doUndo);
btnReset.addEventListener('click', doReset);
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (state.status === 'playing') place();
    else doReset();
  }
});

updateHud();
rafId = requestAnimationFrame(loop);

// Expose for debugging / plugin embedding
(window as unknown as { __stackline: unknown }).__stackline = {
  getState: () => state,
  place, undo: doUndo, reset: doReset,
  stop: () => cancelAnimationFrame(rafId),
};
