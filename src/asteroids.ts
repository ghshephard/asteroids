import { H, TAU, W, rand, wrap } from './constants';

export type RockSize = 1 | 2 | 3;

export const ROCK_R: Record<RockSize, number> = { 3: 40, 2: 20, 1: 10 };
export const ROCK_SCORE: Record<RockSize, number> = { 3: 20, 2: 50, 1: 100 };
const SPEED: Record<RockSize, [number, number]> = { 3: [0.6, 1.3], 2: [1, 2.1], 1: [1.5, 3] };
const VERTS = 11;

export interface Rock {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: RockSize;
  r: number;
  /** Radius factor per vertex, giving each rock its own jagged outline. */
  shape: number[];
  angle: number;
  spin: number;
}

export function createRock(size: RockSize, x: number, y: number, speedScale = 1): Rock {
  const dir = Math.random() * TAU;
  const [lo, hi] = SPEED[size];
  const speed = rand(lo, hi) * speedScale;
  const shape: number[] = [];
  for (let i = 0; i < VERTS; i++) shape.push(i % 3 === 0 ? rand(0.6, 0.8) : rand(0.85, 1));
  return {
    x,
    y,
    vx: Math.cos(dir) * speed,
    vy: Math.sin(dir) * speed,
    size,
    r: ROCK_R[size],
    shape,
    angle: Math.random() * TAU,
    spin: rand(-0.012, 0.012),
  };
}

/** A wave's rocks start along the screen edges, away from the ship at the center. */
export function createWave(count: number): Rock[] {
  const rocks: Rock[] = [];
  for (let i = 0; i < count; i++) {
    const alongTop = Math.random() < 0.5;
    const x = alongTop ? rand(0, W) : 0;
    const y = alongTop ? 0 : rand(0, H);
    rocks.push(createRock(3, x, y));
  }
  return rocks;
}

export function splitRock(rock: Rock): Rock[] {
  if (rock.size === 1) return [];
  const size = (rock.size - 1) as RockSize;
  return [0, 1].map(() => {
    const child = createRock(size, rock.x, rock.y);
    child.vx += rock.vx * 0.4;
    child.vy += rock.vy * 0.4;
    return child;
  });
}

export function moveRock(rock: Rock): void {
  rock.x = wrap(rock.x + rock.vx, W);
  rock.y = wrap(rock.y + rock.vy, H);
  rock.angle += rock.spin;
}
