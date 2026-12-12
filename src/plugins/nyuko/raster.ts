import type { RenderInput } from '../../types';
import { ease, gothic, grotesk, imprint, mincho } from '../press/composition';
import { cursor } from './desk';
import { doll, silhouette } from './portrait';
export { doll } from './portrait';

type C = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const sumi = '#171325', beni = '#f32f37', momo = '#ff9cab', paper = '#fff2d9';
const foil = '#f5be48', jade = '#219885', blue = '#364495';
const mix = (x: number, y: number, t: number) => x + (y - x) * t;

function dot(c: C, x: number, y: number, r: number, color: string, ry = r) {
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, tau);
  c.fillStyle = color;
  c.fill();
}

function blossom(c: C, x: number, y: number, r: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  for (let j = 0; j < 5; j++) {
    dot(c, 0, -.54, .404, color, .46);
    c.rotate(tau / 5);
  }
  for (let j = 0; j < 10; j++) {
    dot(c, 0, -.34, .047, sumi);
    c.rotate(tau / 10);
  }
  dot(c, 0, 0, .19, foil);
  c.restore();
}

function canvas(w: number, h: number, paint: (c: C) => void) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  paint(el.getContext('2d')!);
  return el;
}
let grain: HTMLCanvasElement | undefined;

function texture(c: C) {
  grain ??= canvas(312, 248, g => {
    const d = g.createImageData(312, 248);
    let z = 92929;
    for (let j = 0; j < d.data.length; j += 4) {
      z = (Math.imul(1664525, z) + 1013904223) >>> 0;
      d.data[j] = d.data[j + 1] = d.data[j + 2] = z & 128 ? 255 : 0;
      d.data[j + 3] = (z >>> 27) * .74;
    }
    g.putImageData(d, 0, 0);
  });
  for (let x = 0; x < 1248; x += 312) {
    for (let y = 0; y < 744; y += 248) c.drawImage(grain, x, y);
  }
}

function page(c: C, level: number, b: number, kick: number) {
  c.fillStyle = level >= 1 ? paper : '#fff';
  c.fillRect(0, 0, 1248, 744);
  if (level >= 2) dot(c, 624, 341, 319 + 8 * kick, momo);
  if (level >= 3) dot(c, 624, 354, 277 + 6 * kick, beni);
  if (level >= 4) {
    c.fillStyle = blue;
    c.fillRect(0, 539, 1248, 205);
  }
  if (level >= 5) {
    for (let j = 0; j < 24; j++) {
      c.beginPath();
      for (let x = -5; x < 1260; x += 6) {
        c.lineTo(x, 536 + 10 * j + 10 * Math.sin(x * .021 - b * .8 + j * .16));
      }
      c.strokeStyle = j % 4 === 0 ? momo : '#7386cd';
      c.lineWidth = 1.5;
      c.stroke();
    }
  }
  if (level >= 6) {
    for (let j = 0; j < 16; j++) {
      const x = 288 + j * 223 % 686, y = 48 + j * 199 % 411;
      c.save();
      c.translate(x, y);
      c.rotate(b * .12 + j);
      blossom(c, 0, 0, 8 + j * 17 % 23 + kick * 3, j % 2 ? paper : foil);
      c.restore();
    }
  }
  if (level >= 8) {
    for (const [i, ch] of Array.from('雛祭').entries()) {
      imprint(c, ch, '800 220px ' + mincho, 990, 56 + i * 235, 208, 219, sumi);
    }
  }
  if (level >= 9) {
    imprint(c, '03', '900 210px ' + grotesk, 38, 57, 204, 149, sumi);
    imprint(c, '03', '900 210px ' + grotesk, 38, 225, 204, 149, beni);
  }
  if (level >= 10) {
    imprint(c, '桃 の 節 句', '700 36px ' + gothic, 42, 411, 197, 32, sumi);
    imprint(c, 'H I N A M A T S U R I', '700 24px ' + grotesk, 43, 462, 195, 16, sumi);
  }
  if (level >= 11) {
    for (const x of [965, 936]) {
      c.fillStyle = sumi;
      c.fillRect(x, x === 965 ? 36 : 57, 1, 418);
    }
    c.fillStyle = beni;
    c.fillRect(919, 459, 53, 53);
    imprint(c, '桃', '700 45px ' + mincho, 926, 465, 39, 41, paper);
  }
}

export function copies(b: number): number {
  return [0, 1, 2, 3, 5, 8, 13, 21, 34, 45, 60, 80, 100, 116, 128, 128][Math.floor(b)] ?? 128;
}

function duplicate(c: C, b: number, kick: number) {
  page(c, 11, b, kick);
  const n = copies(b);
  const align = ease((b - 10) / 4);
  for (let j = 0; j <= Math.min(127, n); j++) {
    const angle = j * 2.39996 + b * .27;
    const r = Math.sqrt(j / Math.max(1, n)) * 520;
    const row = Math.floor(j / 16), col = j % 16;
    const x = mix(624 + Math.cos(angle) * r, 39 + col * 78, align);
    const y = mix(361 + Math.sin(angle) * r * .66, row * 91 + 54, align);
    const s = mix(1.33 / Math.sqrt(n + 2), .16, align) * (1 + .07 * kick);
    doll(c, x, y - 315 * s, s);
  }
  if (n === 128) {
    const s = .16 + .91 * ease((b - 14) / 1.3);
    doll(c, 624, 372 - s * 315, s, .85, .85);
  }
}

function ants(c: C, b: number, high: number) {
  c.lineWidth = 3;
  c.strokeStyle = sumi;
  c.stroke();
  c.setLineDash([8, 8]);
  c.lineDashOffset = -b * 36 - high * 4;
  c.strokeStyle = '#fff';
  c.stroke();
  c.setLineDash([]);
}

function lasso(c: C, b: number, kick: number, a: RenderInput) {
  if (b < 6) page(c, 11, b, kick);
  if (b >= 6) {
    c.fillStyle = sumi;
    c.fillRect(0, 0, 1248, 744);
    for (let j = 0; j < 60; j++) {
      c.beginPath();
      for (let x = 0; x <= 1250; x += 10) {
        const y = 13 * j + 120 * Math.cos(x * .007 + j * .073 + b * .5);
        c.lineTo(x, y);
      }
      c.strokeStyle = j % 6 === 0 ? beni : '#443657';
      c.lineWidth = 2;
      c.stroke();
    }
  }
  const swell = ease((b - 7) / 2.5);
  const tx = 624 + 48 * Math.sin(b * 3) * swell;
  const ty = 52 + 108 * Math.sin(b * 1.6) * swell;
  const trace = silhouette();
  const count = Math.floor((trace.length - 1) * Math.min(1, b / 6));
  for (let j = Math.floor(swell * 20); j >= 0; j--) {
    if (!j) doll(c, tx, ty, 1);
    const f = j / 20;
    const m = 1 + f * 1.18;
    c.beginPath();
    for (let k = 0; k <= count; k += j ? 2 : 1) {
      const [x, y] = trace[k]!;
      const x1 = tx + m * x + f * (103 + 126 * a.bass) * Math.sin(y * .013 + b * 2 - f * 5);
      const y1 = ty + 315 + (y - 315) * m + f * 180 * Math.sin(x * .018 + b * 2 + f * 2.8);
      c.lineTo(x1, y1);
    }
    if (j) c.closePath();
    ants(c, b + j * .12, a.high);
  }
  const [x, y] = trace[count]!;
  cursor(c, tx + x + ease((b - 6) / 2) * 90, ty + y + ease((b - 6) / 2) * 132, b < 6);
}

function rub(t: number): [number,number] {
  return [624 - Math.cos(5 * Math.PI * t) * 604, 2 + 742 * t];
}

let checker: HTMLCanvasElement | undefined;
function eraser(c: C, b: number, kick: number) {
  page(c, 11, b, kick);
  doll(c, 624, 52, 1);
  const p = Math.min(1, b / 8);
  const [x, y] = rub(p);
  const size = 179 + 2 * kick;
  const sweep = new Path2D();
  for (let j = 0; j <= Math.round(360 * p); j++) sweep.lineTo(...rub(j / 360));
  sweep.lineTo(x, y);
  checker ??= canvas(96, 96, g => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 96, 96);
    g.fillStyle = '#c8c8c8';
    g.fillRect(0, 0, 48, 48);
    g.fillRect(48, 48, 48, 48);
  });
  c.strokeStyle = c.createPattern(checker, 'repeat')!;
  c.lineWidth = size * 2;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke(sweep);
  if (b <= 8) {
    c.beginPath();
    c.arc(x, y, size, 0, tau);
    c.strokeStyle = sumi;
    c.lineWidth = 2;
    c.stroke();
    cursor(c, x, y, true);
    return;
  }
  // Holes spread from the eraser's final contact point. The paper underneath
  // is night sky. A disappearing grey square is the aperture of a new lens.
  c.beginPath();
  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 26; col++) {
      const age = (b - 8) * 7.3 - Math.hypot(25 - col, 15 - row) - (row + col) % 2 * 4;
      const side = 49 * ease(age / 4);
      if (side > 0) c.rect(col * 48 + 24 - side / 2, row * 48 + 24 - side / 2, side, side);
    }
  }
  c.clip();
  c.fillStyle = '#100d27';
  c.fillRect(0, 0, 1248, 744);
  c.translate(624, 372);
  const speed = b * .27;
  for (let j = 0; j < 88; j++) {
    const dist = (j / 88 + speed) % 1;
    const r = dist * dist * 840;
    const angle = j * 2.4 + b * .14;
    const x1 = r * Math.cos(angle), y1 = r * Math.sin(angle);
    c.save();
    c.translate(x1, y1);
    c.rotate(angle * 2 + speed);
    blossom(c, 0, 0, 1 + (68 + 16 * kick) * dist ** 3, [momo, foil, jade, paper][j % 4]!);
    c.restore();
  }
  const moon = 198 + 105 * ease((b - 11) / 4);
  dot(c, 0, 0, moon, '#ffd269');
  dot(c, -moon * .37, -moon * .12, moon * .879, beni);
  const theta = (b - 15) * .61;
  c.rotate(theta);
  const scale = .16 + .49 * ease((b - 10) / 5.5);
  doll(c, 0, -315 * scale, scale, .85, .85);
}

function eyelids(c: C, b: number, kick: number) {
  const sw = (t: number) => ease((b - t) * 5);
  const stare = ease((b - 12) * 2);
  const left = .55 * (1 - sw(2) + sw(6) - sw(8)) + stare;
  const right = .55 * (1 - sw(4) + sw(10)) + .45 * stare;
  const gaze = (10 * Math.sin(.96 * b) + 2) * (1 - stare);
  const zoom = 1.68 + 1.94 * ease((b - .5) / 10) + 1.09 * stare + .045 * kick;
  c.fillStyle = momo;
  c.fillRect(0, 0, 1248, 744);
  doll(c, 624 + 10 * gaze, 351 - zoom * 222, zoom, left, right, gaze);
}

function undo(c: C, b: number, kick: number) {
  const level = b < 8 ? 7 + Math.floor(b) : 14 - Math.floor((b - 8) * 2);
  page(c, level, b, kick);
  if (level >= 7) doll(c, 624, 52, 1);
  if (level >= 12) {
    const count = (level - 11) * 8;
    for (let j = 0; j < count; j++) {
      const x = 40 + (j * 197 % 1160);
      const y = 39 + (j * 387 % 539);
      c.save();
      c.translate(x, y);
      c.rotate(j * 13 + b * .05);
      blossom(c, 0, 0, 46 + j * 17 % 63 + 5 * kick, [foil, momo, jade, beni][j % 4]!);
      c.restore();
    }
  }
  if (b >= 8 && level > 0) {
    c.fillStyle = '#12111bef';
    c.beginPath();
    c.roundRect(523, 577, 202, 108, 16);
    c.fill();
    imprint(c, '⌘ Z', '600 63px ' + grotesk, 560, 600, 130, 58, (b * 2) % 1 < .45 ? foil : paper);
  }
  cursor(c, 783 + 251 * ease((b - 6) / 1.89), 212 + Math.sin(Math.min(8, b)) * 114);
}

export function raster(c: C, i: number, b: number, a: RenderInput): void {
  c.save();
  const kick = .52 * Math.exp(-5 * (b % 1)) + .22 * a.beatPulse + .35 * a.bass;
  if (i === 0) duplicate(c, b, kick);
  else if (i === 1) lasso(c, b, kick, a);
  else if (i === 2) eraser(c, b, kick);
  else if (i === 3) eyelids(c, b, kick);
  else undo(c, b, kick);
  c.restore();
  if (i !== 4 || b < 15) texture(c);
}
