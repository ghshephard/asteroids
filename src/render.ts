import { H, TAU, W } from './constants';
import { traceText } from './font';
import type { Game } from './game';
import { SAUCER_LINES } from './saucer';
import { FLAME, SHIP_LINES } from './ship';

/** Offsets at which an object of radius r must also be drawn so it slides smoothly across the wrapping edges. */
function copies(x: number, y: number, r: number): [number, number][] {
  const xs = [0];
  const ys = [0];
  if (x < r) xs.push(W);
  else if (x > W - r) xs.push(-W);
  if (y < r) ys.push(H);
  else if (y > H - r) ys.push(-H);
  const out: [number, number][] = [];
  for (const dx of xs) for (const dy of ys) out.push([dx, dy]);
  return out;
}

function traceShape(
  ctx: CanvasRenderingContext2D,
  lines: number[][][],
  x: number,
  y: number,
  angle: number,
  scale = 1,
): void {
  const cos = Math.cos(angle) * scale;
  const sin = Math.sin(angle) * scale;
  for (const line of lines) {
    line.forEach(([px, py], i) => {
      const tx = x + px * cos - py * sin;
      const ty = y + px * sin + py * cos;
      if (i === 0) ctx.moveTo(tx, ty);
      else ctx.lineTo(tx, ty);
    });
  }
}

export function render(ctx: CanvasRenderingContext2D, game: Game, touch: boolean): void {
  const k = ctx.canvas.width / W;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(k, 0, 0, k, 0, 0);

  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#fff';
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(200, 220, 255, 0.8)';
  ctx.shadowBlur = 5 * k;

  ctx.beginPath();
  for (const rock of game.rocks) {
    for (const [dx, dy] of copies(rock.x, rock.y, rock.r)) {
      const n = rock.shape.length;
      for (let i = 0; i <= n; i++) {
        const a = rock.angle + ((i % n) / n) * TAU;
        const rr = rock.r * rock.shape[i % n];
        const px = rock.x + dx + Math.cos(a) * rr;
        const py = rock.y + dy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    }
  }

  const ship = game.ship;
  if (ship?.visible) {
    for (const [dx, dy] of copies(ship.x, ship.y, 14)) {
      traceShape(ctx, SHIP_LINES, ship.x + dx, ship.y + dy, ship.angle);
      if (ship.thrusting && game.tick % 4 < 2) traceShape(ctx, [FLAME], ship.x + dx, ship.y + dy, ship.angle);
    }
  }

  const s = game.saucer;
  if (s) {
    for (const [dx, dy] of copies(s.x, s.y, s.r + 4)) traceShape(ctx, SAUCER_LINES, s.x + dx, s.y + dy, 0, s.scale);
  }

  for (const p of game.pieces) {
    const hx = (Math.cos(p.angle) * p.len) / 2;
    const hy = (Math.sin(p.angle) * p.len) / 2;
    ctx.moveTo(p.x - hx, p.y - hy);
    ctx.lineTo(p.x + hx, p.y + hy);
  }

  drawHud(ctx, game, touch);
  ctx.stroke();

  for (const b of game.shots) ctx.fillRect(b.x - 1.5, b.y - 1.5, 3, 3);
  for (const b of game.saucerShots) ctx.fillRect(b.x - 1.5, b.y - 1.5, 3, 3);
  ctx.globalAlpha = 0.8;
  for (const sp of game.sparks) ctx.fillRect(sp.x - 1, sp.y - 1, 2, 2);
  ctx.globalAlpha = 1;
}

/** Strokes are added to the frame's path; the caller strokes everything once. */
function drawHud(ctx: CanvasRenderingContext2D, game: Game, touch: boolean): void {
  const blink = Math.floor(game.tick / 30) % 2 === 0;
  const fire = touch ? 'TAP FIRE' : 'PRESS FIRE';

  if (game.state !== 'title') {
    traceText(ctx, String(game.score).padStart(2, '0'), 180, 24, 5, 'right');
    const icons = Math.min(game.lives, 7);
    for (let i = 0; i < icons; i++) traceShape(ctx, SHIP_LINES, 166 - i * 22, 82, -Math.PI / 2, 0.85);
  }
  traceText(ctx, String(game.hiscore).padStart(2, '0'), W / 2, 30, 3, 'center');

  if (game.state === 'title') {
    traceText(ctx, 'ASTEROIDS', W / 2, 250, 13, 'center');
    if (blink) traceText(ctx, `${fire} TO START`, W / 2, 440, 4, 'center');
    traceText(ctx, '20  50  100 PER ROCK   200 / 1000 PER SAUCER', W / 2, 540, 2.5, 'center');
  } else if (game.state === 'gameover') {
    traceText(ctx, 'GAME OVER', W / 2, 320, 8, 'center');
    if (game.stateTime > 90 && blink) traceText(ctx, `${fire} TO PLAY AGAIN`, W / 2, 440, 3.5, 'center');
  }
  if (game.paused) traceText(ctx, 'PAUSED', W / 2, 360, 6, 'center');
}
