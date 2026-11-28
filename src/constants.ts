/** Logical playfield, in the 4:3 shape of the arcade monitor. */
export const W = 1024;
export const H = 768;
export const STEP_MS = 1000 / 60;

export const TAU = Math.PI * 2;

/** Shortest signed distance from a to b on a wrapping axis of the given length. */
export function wrapDelta(a: number, b: number, len: number): number {
  let d = b - a;
  if (d > len / 2) d -= len;
  else if (d < -len / 2) d += len;
  return d;
}

export function wrapDist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(wrapDelta(ax, bx, W), wrapDelta(ay, by, H));
}

export function wrap(v: number, len: number): number {
  return ((v % len) + len) % len;
}

export function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}
