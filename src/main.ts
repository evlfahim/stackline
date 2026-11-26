// Stackline UI: canvas rendering, game loop, HUD, controls, daily seed badge,
// share result card, and local leaderboard.
import { createGame, tick, placeTile, undo, canUndo, reset, getScore, getHeight, getDifficulty, type GameState } from './core/tower';
import { getDailySeed, getDailySeedString, formatLocalDate } from './core/daily';
import { addEntry, getDayLeaderboard, getAllTimeLeaderboard, type LeaderboardEntry } from './core/leaderboard';
import { buildShareText } from './core/share';
import { drawGame } from './ui/renderer';

const TILE_HEIGHT = 34;
const WORLD_SCALE = 1.6;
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
const shareBox = document.getElementById('share-box')!;
const shareText = document.getElementById('share-text')!;
const btnShare = document.getElementById('btn-share') as HTMLButtonElement;
const playerName = document.getElementById('player-name') as HTMLInputElement;
const btnSave = document.getElementById('btn-save') as HTMLButtonElement;
const shareNote = document.getElementById('share-note')!;
const dayList = document.getElementById('day-list')!;
const allList = document.getElementById('all-list')!;

const today = new Date();
const todayStr = formatLocalDate(today);
const seed = getDailySeed(today);
const seedString = getDailySeedString(today);
seedBadge.textContent = seedString;

let state: GameState = createGame(seed);
let lastTime = performance.now();
let rafId = 0;
let savedThisRun = false;

function cameraY(): number {
  const visible = Math.floor(canvas.height / TILE_HEIGHT) - 2;
  const top = state.tiles.length;
  return Math.max(0, top - visible);
}

function renderLeaderboard(): void {
  const day = getDayLeaderboard(localStorage, todayStr);
  const all = getAllTimeLeaderboard(localStorage);
  fillList(dayList, day, 'No entries yet');
  fillList(allList, all, 'No entries yet');
}

function fillList(el: HTMLElement, entries: LeaderboardEntry[], emptyMsg: string): void {
  el.innerHTML = '';
  if (!entries.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = emptyMsg;
    el.appendChild(li);
    return;
  }
  for (const e of entries) {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = e.name;
    const pts = document.createElement('span');
    pts.className = 'pts';
    pts.textContent = `${e.score} · h${e.height}`;
    li.appendChild(name);
    li.appendChild(pts);
    el.appendChild(li);
  }
}

function updateShareBox(): void {
  const over = state.status === 'over';
  shareBox.classList.toggle('hidden', !over);
  if (!over) return;
  const text = buildShareText({ score: getScore(state), height: getHeight(state), seed: seedString, date: todayStr });
  shareText.textContent = text;
  btnSave.disabled = savedThisRun;
  shareNote.textContent = savedThisRun ? 'Score saved to leaderboard.' : '';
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
  updateShareBox();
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
  if (undo(state)) {
    savedThisRun = false;
    updateHud();
  }
}

function doReset(): void {
  reset(state);
  savedThisRun = false;
  updateHud();
  renderLeaderboard();
}

function doShare(): void {
  const text = buildShareText({ score: getScore(state), height: getHeight(state), seed: seedString, date: todayStr });
  const done = () => { shareNote.textContent = 'Share text copied!'; };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => { shareNote.textContent = text; });
  } else {
    shareNote.textContent = text;
  }
}

function doSave(): void {
  const name = playerName.value.trim() || 'Player';
  addEntry(localStorage, {
    name,
    score: getScore(state),
    height: getHeight(state),
    date: todayStr,
    seed: seedString,
    timestamp: Date.now(),
  });
  savedThisRun = true;
  shareNote.textContent = 'Score saved to leaderboard.';
  btnSave.disabled = true;
  renderLeaderboard();
}

canvas.addEventListener('pointerdown', place);
btnPlace.addEventListener('click', place);
btnUndo.addEventListener('click', doUndo);
btnReset.addEventListener('click', doReset);
btnShare.addEventListener('click', doShare);
btnSave.addEventListener('click', doSave);
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (state.status === 'playing') place();
    else doReset();
  }
});

updateHud();
renderLeaderboard();
rafId = requestAnimationFrame(loop);

(window as unknown as { __stackline: unknown }).__stackline = {
  getState: () => state,
  place, undo: doUndo, reset: doReset,
  stop: () => cancelAnimationFrame(rafId),
};
