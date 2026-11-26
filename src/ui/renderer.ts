// Canvas renderer for the Stackline game. Pure rendering: reads GameState, draws.
import type { GameState, Tile } from '../core/tower';
import { BASE_WIDTH } from '../core/tower';

export interface RenderOptions {
  tileHeight: number;
  worldScale: number; // canvas px per world unit
  baseY: number; // canvas y of the base tile bottom
  cameraY: number; // world y offset of the camera (0 = base visible)
}

const PALETTE = ['#5eead4', '#93c5fd', '#fca5a5', '#fcd34d', '#c4b5fd', '#86efac', '#f9a8d4', '#fdba74'];

export function tileColor(index: number): string {
  return PALETTE[index % PALETTE.length];
}

export function drawGame(ctx: CanvasRenderingContext2D, state: GameState, opts: RenderOptions, timeMs: number): void {
  const { tileHeight, worldScale, baseY, cameraY } = opts;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.clearRect(0, 0, W, H);

  // Background grid
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let y = 0; y < H; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  const worldToCanvasX = (x: number) => W / 2 + x * worldScale;
  const worldToCanvasY = (worldY: number) => baseY - (worldY - cameraY) * tileHeight;

  // Tiles (index 0 = base)
  for (let i = 0; i < state.tiles.length; i++) {
    const t = state.tiles[i];
    const y = worldToCanvasY(i);
    if (y + tileHeight < -tileHeight || y > H + tileHeight) continue;
    drawTile(ctx, t, worldToCanvasX, y, tileHeight, worldScale, tileColor(i), i === 0);
  }

  // Falling tile with wobble
  if (state.falling && state.status === 'playing') {
    const f = state.falling;
    const wobble = Math.sin(timeMs / 180) * f.wobble;
    const y = worldToCanvasY(state.tiles.length);
    const t: Tile = { x: f.x + wobble, width: f.width };
    drawTile(ctx, t, worldToCanvasX, y, tileHeight, worldScale, '#ffffff', false, true);
  }
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  t: Tile,
  xFn: (x: number) => number,
  y: number,
  tileHeight: number,
  worldScale: number,
  color: string,
  isBase: boolean,
  isFalling = false
): void {
  const x = xFn(t.x);
  const w = t.width * worldScale;
  ctx.save();
  if (isFalling) {
    ctx.shadowColor = 'rgba(255,255,255,0.6)';
    ctx.shadowBlur = 12;
  }
  ctx.fillStyle = color;
  ctx.globalAlpha = isFalling ? 0.95 : 1;
  const r = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, tileHeight - 2, r);
  ctx.fill();
  ctx.globalAlpha = 1;
  // subtle top highlight
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x + 2, y + 2, Math.max(0, w - 4), 3);
  if (isBase) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x, y + tileHeight - 6, w, 4);
  }
  ctx.restore();
}

export { BASE_WIDTH };
