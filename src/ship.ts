import { H, TAU, W, rand, wrap } from './constants';
import type { Input } from './input';

export const SHIP_R = 9;
const TURN = TAU / 80;
const THRUST = 0.13;
const MAX_SPEED = 8;
const DRAG = 0.991;
const HYPER_STEPS = 36;

/** Outline in local coordinates, nose along +x. */
export const SHIP_LINES: number[][][] = [
  [[12, 0], [-9, -8]],
  [[12, 0], [-9, 8]],
  [[-5.5, -6.7], [-5.5, 6.7]],
];
export const FLAME: number[][] = [[-5.5, -3.5], [-14, 0], [-5.5, 3.5]];

export class Ship {
  x = W / 2;
  y = H / 2;
  vx = 0;
  vy = 0;
  angle = -Math.PI / 2;
  thrusting = false;
  /** Steps left in hyperspace; the ship is invisible and untouchable meanwhile. */
  hyper = 0;

  get visible(): boolean {
    return this.hyper === 0;
  }

  update(input: Input): void {
    if (this.hyper > 0) {
      this.thrusting = false;
      if (--this.hyper === 0) {
        this.x = rand(60, W - 60);
        this.y = rand(60, H - 60);
        this.vx = this.vy = 0;
      }
      return;
    }
    if (input.left) this.angle -= TURN;
    if (input.right) this.angle += TURN;
    this.thrusting = input.thrust;
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST;
      this.vy += Math.sin(this.angle) * THRUST;
      const s = Math.hypot(this.vx, this.vy);
      if (s > MAX_SPEED) {
        this.vx *= MAX_SPEED / s;
        this.vy *= MAX_SPEED / s;
      }
    }
    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx, W);
    this.y = wrap(this.y + this.vy, H);
  }

  jump(): void {
    if (this.hyper === 0) this.hyper = HYPER_STEPS;
  }

  noseX(): number {
    return this.x + Math.cos(this.angle) * 12;
  }

  noseY(): number {
    return this.y + Math.sin(this.angle) * 12;
  }
}
