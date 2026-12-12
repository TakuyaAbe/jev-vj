import type { RenderInput } from '../../types';

export const mincho = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif';
export const gothic = '"Hiragino Sans", "Yu Gothic", "Noto Sans JP", sans-serif';
export const grotesk = '"Helvetica Neue", Helvetica, Arial, sans-serif';
export const paper = '#fff5de';
export const ink = '#161413';

// Downbeat phase and the beat counter can wrap on different frames. Unwrap
// phase locally so a page never jumps back a whole bar during a transition.
let lastT = -1;
let position = 0;
export function bars({ bpm, t, bar, barPhase }: RenderInput): number {
  if (bpm <= 0) {
    lastT = -1;
    return t / 2.5;
  }
  if (lastT < 0 || t < lastT || t - lastT > .4) {
    position = bar + barPhase;
  } else if (t > lastT) {
    position = Math.max(0, Math.round(position - barPhase) + barPhase);
  }
  lastT = t;
  return position;
}

export function ease(x: number): number {
  x = Math.max(0, Math.min(1, x));
  return x*x*(3-2*x);
}

// Place the ink rectangle, ignoring the face's built-in side bearings.
export function imprint(c: CanvasRenderingContext2D, text: string, font: string,
  x: number, y: number, width: number, height: number, color: string): void {
  c.save();
  c.font = font;
  c.fillStyle = color;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  const m = c.measureText(text);
  c.translate(x, y);
  c.scale(width / Math.max(1, m.actualBoundingBoxLeft + m.actualBoundingBoxRight),
    height / Math.max(1, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
  c.fillText(text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
  c.restore();
}
