import { H, TAU, W, rand, wrap } from './constants';
import { SHIP_LINES } from './ship';

/** Explosions: dots for rocks and saucers, drifting line segments for the ship. */
export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  len: number;
  life: number;
}

export function burst(sparks: Spark[], x: number, y: number, count: number, speed: number): void {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * TAU;
    const s = rand(0.3, 1) * speed;
    sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: Math.floor(rand(20, 45)) });
  }
}

export function shatterShip(pieces: Piece[], x: number, y: number, angle: number, vx: number, vy: number): void {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (const [[ax, ay], [bx, by]] of SHIP_LINES) {
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    const a = Math.random() * TAU;
    pieces.push({
      x: x + mx * cos - my * sin,
      y: y + mx * sin + my * cos,
      vx: vx * 0.3 + Math.cos(a) * rand(0.3, 1),
      vy: vy * 0.3 + Math.sin(a) * rand(0.3, 1),
      angle: angle + Math.atan2(by - ay, bx - ax),
      spin: rand(-0.06, 0.06),
      len: Math.hypot(bx - ax, by - ay),
      life: Math.floor(rand(90, 130)),
    });
  }
}

export function updateSparks(list: Spark[]): void {
  let n = 0;
  for (const s of list) {
    s.x = wrap(s.x + s.vx, W);
    s.y = wrap(s.y + s.vy, H);
    if (--s.life > 0) list[n++] = s;
  }
  list.length = n;
}

export function updatePieces(list: Piece[]): void {
  let n = 0;
  for (const p of list) {
    p.x = wrap(p.x + p.vx, W);
    p.y = wrap(p.y + p.vy, H);
    p.angle += p.spin;
    if (--p.life > 0) list[n++] = p;
  }
  list.length = n;
}
