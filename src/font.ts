type Stroke = number[][];

/** Vector glyphs on a 4 x 6 grid (y down), drawn as polylines like the arcade's character generator. */
const BOX: Stroke[] = [[[0, 0], [4, 0], [4, 6], [0, 6], [0, 0]]];
const FIVE: Stroke[] = [[[4, 0], [0, 0], [0, 3], [4, 3], [4, 6], [0, 6]]];

const GLYPHS: Record<string, Stroke[]> = {
  '0': BOX,
  '1': [[[2, 0], [2, 6]]],
  '2': [[[0, 0], [4, 0], [4, 3], [0, 3], [0, 6], [4, 6]]],
  '3': [[[0, 0], [4, 0], [4, 6], [0, 6]], [[0, 3], [4, 3]]],
  '4': [[[0, 0], [0, 3], [4, 3]], [[4, 0], [4, 6]]],
  '5': FIVE,
  '6': [[[0, 0], [0, 6], [4, 6], [4, 3], [0, 3]]],
  '7': [[[0, 0], [4, 0], [4, 6]]],
  '8': [[[0, 0], [4, 0], [4, 6], [0, 6], [0, 0]], [[0, 3], [4, 3]]],
  '9': [[[4, 3], [0, 3], [0, 0], [4, 0], [4, 6]]],
  A: [[[0, 6], [0, 2], [2, 0], [4, 2], [4, 6]], [[0, 4], [4, 4]]],
  B: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]], [[0, 0], [3, 0], [4, 1], [4, 2], [3, 3]]],
  C: [[[4, 0], [0, 0], [0, 6], [4, 6]]],
  D: [[[0, 0], [0, 6], [2, 6], [4, 4], [4, 2], [2, 0], [0, 0]]],
  E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3], [3, 3]]],
  F: [[[4, 0], [0, 0], [0, 6]], [[0, 3], [3, 3]]],
  G: [[[4, 1], [4, 0], [0, 0], [0, 6], [4, 6], [4, 3], [2, 3]]],
  H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
  I: [[[0, 0], [4, 0]], [[2, 0], [2, 6]], [[0, 6], [4, 6]]],
  J: [[[4, 0], [4, 6], [2, 6], [0, 4]]],
  K: [[[0, 0], [0, 6]], [[4, 0], [0, 3], [4, 6]]],
  L: [[[0, 0], [0, 6], [4, 6]]],
  M: [[[0, 6], [0, 0], [2, 2], [4, 0], [4, 6]]],
  N: [[[0, 6], [0, 0], [4, 6], [4, 0]]],
  O: BOX,
  P: [[[0, 6], [0, 0], [4, 0], [4, 3], [0, 3]]],
  Q: [[[0, 0], [4, 0], [4, 4], [2, 6], [0, 6], [0, 0]], [[2, 4], [4, 6]]],
  R: [[[0, 6], [0, 0], [4, 0], [4, 3], [0, 3]], [[1, 3], [4, 6]]],
  S: FIVE,
  T: [[[0, 0], [4, 0]], [[2, 0], [2, 6]]],
  U: [[[0, 0], [0, 6], [4, 6], [4, 0]]],
  V: [[[0, 0], [2, 6], [4, 0]]],
  W: [[[0, 0], [0, 6], [2, 4], [4, 6], [4, 0]]],
  X: [[[0, 0], [4, 6]], [[4, 0], [0, 6]]],
  Y: [[[0, 0], [2, 2], [4, 0]], [[2, 2], [2, 6]]],
  Z: [[[0, 0], [4, 0], [0, 6], [4, 6]]],
  '-': [[[1, 3], [3, 3]]],
  '.': [[[2, 5.4], [2, 6]]],
  ':': [[[2, 1.4], [2, 2]], [[2, 4], [2, 4.6]]],
  '/': [[[0, 6], [4, 0]]],
};

const ADVANCE = 6;

export function textWidth(text: string, size: number): number {
  return text.length ? (text.length * ADVANCE - 2) * size : 0;
}

/** Appends the text's strokes to the current path. `size` is the length of one grid unit. */
export function traceText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  align: 'left' | 'center' | 'right' = 'left',
): void {
  if (align === 'center') x -= textWidth(text, size) / 2;
  else if (align === 'right') x -= textWidth(text, size);
  for (const ch of text.toUpperCase()) {
    const glyph = GLYPHS[ch];
    if (glyph) {
      for (const stroke of glyph) {
        stroke.forEach(([gx, gy], i) => {
          const px = x + gx * size;
          const py = y + gy * size;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
      }
    }
    x += ADVANCE * size;
  }
}
