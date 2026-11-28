import { H, W, rand, wrap } from './constants';

export const SAUCER_SCORE = { large: 200, small: 1000 };

/** Outline for the large saucer in local coordinates; the small one is drawn at half scale. */
export const SAUCER_LINES: number[][][] = [
  [[-22, 0], [-9, -7], [9, -7], [22, 0], [9, 7], [-9, 7], [-22, 0], [22, 0]],
  [[-9, -7], [-5, -14], [5, -14], [9, -7]],
];

export class Saucer {
  x: number;
  y: number;
  vx: number;
  vy = 0;
  r: number;
  scale: number;
  fireTimer = 50;
  private turnTimer = 80;

  constructor(readonly small: boolean) {
    this.scale = small ? 0.5 : 1;
    this.r = small ? 10 : 20;
    const fromLeft = Math.random() < 0.5;
    this.x = fromLeft ? -this.r : W + this.r;
    this.y = rand(H * 0.1, H * 0.9);
    this.vx = (small ? 2.6 : 2) * (fromLeft ? 1 : -1);
  }

  /** Returns false once the saucer has crossed the screen. */
  update(): boolean {
    if (--this.turnTimer <= 0) {
      this.turnTimer = Math.floor(rand(60, 140));
      const choice = Math.floor(Math.random() * 3) - 1;
      this.vy = choice * Math.abs(this.vx) * 0.8;
    }
    this.x += this.vx;
    this.y = wrap(this.y + this.vy, H);
    return this.vx > 0 ? this.x < W + this.r : this.x > -this.r;
  }
}
