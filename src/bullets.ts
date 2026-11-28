import { H, W, wrap } from './constants';

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export function createBullet(x: number, y: number, angle: number, speed: number, life: number, vx = 0, vy = 0): Bullet {
  return { x, y, vx: Math.cos(angle) * speed + vx, vy: Math.sin(angle) * speed + vy, life };
}

/** Moves every bullet and drops the expired ones, in place. */
export function updateBullets(list: Bullet[]): void {
  let n = 0;
  for (const b of list) {
    b.x = wrap(b.x + b.vx, W);
    b.y = wrap(b.y + b.vy, H);
    if (--b.life > 0) list[n++] = b;
  }
  list.length = n;
}
