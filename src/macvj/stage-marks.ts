import type { RenderInput } from '../types';

export const markNames = ['Nickel', 'Spool', 'Soundings', 'Overprint', 'Lenticular'] as const;
type Ctx = CanvasRenderingContext2D;
type Image = HTMLCanvasElement;
const tau = Math.PI * 2;
const { sin, cos } = Math;

function plate(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return canvas.getContext('2d')!;
}

function fit(img: Image, w: number, h: number) {
  const s = Math.min(w / img.width, h / img.height);
  return [s * img.width, s * img.height] as const;
}

function ink(mask: Image, color: string, maxSize = 1024) {
  const c = plate(...fit(mask, maxSize, maxSize));
  c.drawImage(mask, 0, 0, c.canvas.width, c.canvas.height);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = color;
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  return c.canvas;
}

// Extract ink from flat paper-backed uploads so the foil, dots and reverse
// print still describe the symbol. Leave the original intact for Overprint.
function makeMask(logo: Image) {
  const c = plate(...fit(logo, 1280, 1024));
  const { width: w, height: h } = c.canvas;
  c.drawImage(logo, 0, 0, w, h);
  const pixels = c.getImageData(0, 0, w, h);
  const p = pixels.data;
  for (let i = 3; i < p.length; i += 4) {
    if (p[i]! < 32) return c.canvas;
  }
  const corners = [0, (w - 1) * 4, (h - 1) * w * 4, p.length - 4];
  const paper = [0, 1, 2].map(k => corners.reduce((v, i) => v + p[i + k]!, 0) / 4);
  let coverage = 0;
  for (let i = 0; i < p.length; i += 4) {
    const diff = Math.max(Math.abs(p[i]! - paper[0]!), Math.abs(p[i + 1]! - paper[1]!), Math.abs(p[i + 2]! - paper[2]!));
    p[i + 3] = (diff - 5) * 1.7;
    coverage += p[i + 3]!;
  }
  if (coverage > 0.25 * p.length) c.putImageData(pixels, 0, 0);
  return c.canvas;
}

function prepare(logo: Image) {
  const mask = makeMask(logo);
  const shadow = ink(mask, '#090710');
  const light = ink(mask, '#e2ecff');
  const pink = ink(mask, '#ef5899');
  const gold = ink(mask, '#fff4a8');
  const edge = ink(mask, '#4355e7', 600);
  const face = plate(mask.width, mask.height);
  const [w, h] = fit(mask, 152, 76);
  const grid = plate(w, h);
  grid.drawImage(mask, 0, 0, grid.canvas.width, grid.canvas.height);
  const dots = grid.getImageData(0, 0, grid.canvas.width, grid.canvas.height);
  return { mask, shadow, edge, light, face, dots, pink, gold, logo };
}
type Plates = ReturnType<typeof prepare>;
const prepared = new WeakMap<Image, Plates>();

// A stack of die-cut mirrors. The front reflection stays in world space as
// the stack pivots, fans open and seats itself back on the registration pins.
function nickel(c: Ctx, b: number, a: RenderInput, p: Plates) {
  const t = tau * b / 16;
  const fan = sin(t) * (0.75 + 0.25 * cos(t / 4)) * (1 + a.bass * 0.17);
  const [w, h] = fit(p.mask, 1200, 565);
  const plateW = w * (1 - 0.21 * fan ** 2);
  const { face, mask } = p;
  const center = mask.height * (0.5 + 0.39 * sin(2 * t + 0.6 * sin(t / 4)));
  const r = mask.height * 0.77;
  const g = face.createLinearGradient(0, center - r, r * 0.34 * cos(t), center + r);
  g.addColorStop(0, '#415393');
  g.addColorStop(0.19, '#effaff');
  g.addColorStop(0.44, '#7788bb');
  g.addColorStop(0.48, '#e8ffff');
  g.addColorStop(0.5, '#fcffff');
  g.addColorStop(0.51, '#101437');
  g.addColorStop(0.57, '#3b4dbf');
  g.addColorStop(0.68, '#cadcff');
  g.addColorStop(0.89, '#f6fdff');
  g.addColorStop(1, '#848eaa');
  face.globalCompositeOperation = 'source-over';
  face.fillStyle = g;
  face.fillRect(0, 0, mask.width, mask.height);
  face.globalCompositeOperation = 'destination-in';
  face.drawImage(mask, 0, 0);

  c.translate(800, 450);
  c.rotate(-0.11 * cos(t / 2));
  c.transform(1, 0.13 * fan, -0.27 * fan, 1 - 0.08 * fan ** 2, 0, 0);
  const dx = 37 * fan;
  const dy = 6 + 17 * (1 - cos(t)) + a.mid * 4;
  for (let i = 10; i >= 0; --i) {
    const s = 1 - i * 0.016;
    const x = (i - 4) * dx - plateW * s / 2;
    const y = (i - 4.5) * dy - h * s / 2;
    c.globalAlpha = 1 - i * 0.056;
    c.drawImage(i % 2 === 0 ? p.light : p.edge, x, y + 2.8, plateW * s, h * s);
    c.drawImage(i === 0 ? face.canvas : p.shadow, x, y, plateW * s, h * s);
  }
}

// Two halves of a silk-screened loop. Project both the stock and its print
// onto the same sinusoidal centreline. Draw the reverse first.
function spool(c: Ctx, b: number, a: RenderInput, p: Plates) {
  const t = tau * b / 32;
  const rx = 688;
  const ry = 214 + 49 * sin(2 * t) + 20 * a.bass;
  const height = 281 + 44 * cos(t) + 17 * a.mid;
  const copies = Math.min(16, Math.max(3, Math.round(tau * rx / (255 * p.mask.width / p.mask.height + 53))));
  const pitch = tau / copies;
  const [w, h] = fit(p.mask, rx * pitch - 59, height * 0.83);
  const phase = pitch * (b / 4 - sin(4 * t) * 0.19);
  const y = (angle: number) => ry * cos(angle) + 31 * sin(2 * angle - t);
  c.translate(800, 450);
  c.rotate(-0.26 * cos(t / 2));
  for (const back of [true, false]) {
    const start = back ? Math.PI / 2 : -Math.PI / 2;
    const end = start + Math.PI;
    c.beginPath();
    for (let i = 0; i <= 96; ++i) {
      const u = start + Math.PI * i / 96;
      c.lineTo(rx * sin(u), y(u) - height / 2);
    }
    for (let i = 96; i >= 0; --i) {
      const u = start + Math.PI * i / 96;
      c.lineTo(rx * sin(u), y(u) + height / 2);
    }
    c.closePath();
    const g = c.createLinearGradient(-rx, 0, rx, 0);
    g.addColorStop(0, '#4f1118');
    g.addColorStop(0.1, back ? '#711421' : '#ff351b');
    g.addColorStop(0.47 + 0.23 * cos(t), back ? '#370f1a' : '#ff7245');
    g.addColorStop(0.88, back ? '#610f1d' : '#ff351b');
    g.addColorStop(1, '#47091a');
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = '#ff6646';
    c.lineWidth = 1.8;
    c.stroke();

    const img = back ? p.pink : p.shadow;
    const span = w / rx;
    for (let n = Math.floor((start - phase) / pitch); n <= Math.ceil((end - phase) / pitch); ++n) {
      const u = phase + n * pitch - span / 2;
      const stop = Math.min(u + span, end);
      for (let x0 = Math.max(u, start); x0 < stop; ) {
        const x1 = Math.min(stop, x0 + 0.022);
        const jump = rx * (sin(x1) - sin(x0));
        if (Math.abs(jump) > 0.02) {
          c.save();
          c.transform(jump, y(x1) - y(x0), 0, h, rx * sin(x0), y(x0) - h / 2);
          c.drawImage(img, (x0 - u) / span * img.width, 0, (x1 - x0) / span * img.width, img.height,
            0, 0, 1 + 0.58 / Math.max(1, Math.abs(jump)), 1);
          c.restore();
        }
        x0 = x1;
      }
    }
  }
}

// The sampled weight of each letter is its height above a sounding table.
// A pressure front lifts the rows one at a time, exposing the relief.
function soundings(c: Ctx, b: number, a: RenderInput, p: Plates) {
  const t = tau * b / 16;
  const { width: w, height: h, data } = p.dots;
  const tilt = 0.43 + 0.36 * sin(t + 0.1);
  const sweep = (b % 8) / 8 * 275 - 137.5;
  const relief = 122 + 37 * a.bass + 25 * sin(t * 4);
  c.translate(800, 450 + tilt * 58);
  c.rotate(0.11 * sin(t / 2));
  const red = new Path2D(), amber = new Path2D(), white = new Path2D();
  for (let i = -84; i <= 84; ++i) {
    const wave = Math.exp(-(((i - sweep) / 18) ** 2));
    const x = i * 9;
    const col = i + Math.floor(w / 2);
    for (let j = -42; j <= 42; ++j) {
      const row = j + Math.floor(h / 2);
      const ink = col >= 0 && col < w && row >= 0 && row < h ? data[4 * (row * w + col) + 3]! / 255 : 0;
      // The raised strokes ride together while the gaps break into waves.
      const crest = Math.min(1, ink * 3.5);
      const swell = (102 + a.mid * 104) * wave * sin(0.086 * j - t)
        + 19 * sin(0.099 * i + 0.14 * j - 2 * t) + 10 * sin(0.1 * i - 0.2 * j + t);
      const z = crest * relief + (1 - 0.72 * crest) * swell;
      const scale = 1500 / (1500 - 9 * j * sin(tilt) - z * cos(tilt));
      const sx = (x + z * 0.48 * sin(t * 0.75)) * scale;
      const sy = (9 * j * cos(tilt) - z * sin(tilt)) * scale;
      const r = (0.64 + ink * 2.61 + wave * 1.17) * scale;
      const path = ink < 0.25 && wave < 0.38 ? red : (z > 133 || (ink > 0.4 && wave > 0.34)) ? white : amber;
      path.rect(sx - r, sy - r, 2 * r, 2 * r);
    }
  }
  c.fillStyle = '#a03118'; c.fill(red);
  c.fillStyle = '#ff6520'; c.fill(amber);
  c.fillStyle = '#ffefbd'; c.fill(white);
}

// A wall of overlapping proofs. The hot plate slips out of register as
// adjacent rows feed in opposite directions, then returns for a full reading.
function overprint(c: Ctx, b: number, a: RenderInput, p: Plates) {
  const t = tau * b / 16;
  const spread = (1 - cos(t)) / 2;
  const block = fit(p.logo, 1260 - 865 * spread, 585 - 338 * spread);
  const key = fit(p.logo, 1260 - 210 * spread, 585 - 154 * spread);
  const lead = Math.max(block[1] * 1.18, 111);
  const margin = (key[1] - block[1]) * 0.59;
  c.translate(800, 450);
  c.rotate(0.22 * sin(t * 0.5));
  const n = Math.ceil(690 / lead);
  for (let row = -n; row <= n; ++row) {
    const [w, h] = row === 0 ? key : block;
    const pitch = Math.max(w * 1.074, 180);
    const m = Math.ceil(1024 / pitch);
    const split = (0.02 + 0.058 * a.bass + 0.068 * sin(2 * t) ** 2) * w * (row === 0 ? 0.38 : 1);
    const dy = h * 0.084 * sin(5 * t);
    const turn = row % 2 === 0 ? 1 : -1;
    const feed = row === 0 ? 0.1 * sin(t) : turn * (b / 8 - sin(t) / Math.PI) + 0.45 * sin(row * 1.68) * spread;
    const y = lead * row + Math.sign(row) * margin - h / 2;
    for (let col = -m; col <= m; ++col) {
      const x = pitch * (col + feed - Math.round(feed)) - w / 2;
      if (x + w < -1030 || x > 1030 || y + h < -680 || y > 680) continue;
      c.drawImage(turn > 0 ? p.pink : p.gold, x + turn * split, y + dy, w, h);
      c.drawImage(row === 0 ? p.logo : turn > 0 ? p.gold : p.pink, x, y, w, h);
    }
  }
}

function ease(v: number) {
  const u = Math.min(1, Math.max(0, v));
  return u * u * (3 - 2 * u);
}

// Slats carry a separate crop on each face. Their axles translate only while
// in flight, settling back into a single, optically aligned print at rest.
function lenticular(c: Ctx, b: number, a: RenderInput, p: Plates) {
  const beat = b % 16;
  const t = tau * b / 16;
  const count = 15, pitch = 94, height = 656;
  const [w, h] = fit(p.mask, 1300, 548);
  const zoom = 1 + (1.43 + 0.24 * a.bass) * sin(t / 2) ** 6;
  const pan = 0.18 * w * (zoom - 1) * sin(t + t / 4);
  const glass = c.createLinearGradient(0, -height / 2, 0, height / 2);
  glass.addColorStop(0, '#182225');
  glass.addColorStop(0.38, '#080c0b');
  glass.addColorStop(1, '#11191a');
  const paper = c.createLinearGradient(0, -height / 2, 0, height / 2);
  paper.addColorStop(0, '#deff38');
  paper.addColorStop(1, '#a1c227');
  const reverseWave = Math.floor(b / 16) % 2 === 1;
  c.translate(800, 450);
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * pitch;
    const u = (reverseWave ? count - 1 - i : i) / (count - 1);
    const turn = ease((beat - 0.65 - u * 3.3) / 2.7) + ease((beat - 9 - Math.abs(2 * u - 1) * 3.2) / 2.8);
    const angle = Math.PI * turn + 0.11 * sin(2 * t - i * 0.6);
    const width = (pitch - 2) * Math.abs(cos(angle));
    const back = cos(angle) < 0;
    const depth = 12 * sin(angle) * (back ? -1 : 1);
    const lift = sin(angle) ** 2 * (82 + 52 * a.mid);
    c.save();
    c.translate(x + x * lift * 0.0016, lift * sin(i * 1.2 + t));

    // The only surface left in view at ninety degrees is the polished edge.
    const edge = -Math.sign(depth) * width / 2 - depth / 2;
    c.fillStyle = '#537275';
    c.fillRect(edge, -height / 2, depth, height);
    c.fillStyle = '#d3efea';
    c.fillRect(edge, -height / 2, depth * 0.17, height);
    if (width >= 0.3) {
      c.translate(depth / 2, 0);
      c.scale(width / pitch, 1);
      c.fillStyle = back ? paper : glass;
      c.fillRect(-pitch / 2, -height / 2, pitch, height);
      const img = back ? p.shadow : p.light;
      const z = back ? zoom : 1;
      const left = (back ? pan : 0) - x - w * z / 2;
      const right = Math.min(pitch / 2, left + w * z);
      const start = Math.max(-pitch / 2, left);
      const dh = Math.min(height, h * z);
      if (start < right) {
        const k = img.width / (w * z), sh = img.height * dh / (h * z);
        c.drawImage(img, (start - left) * k, (img.height - sh) / 2, (right - start) * k, sh,
          start, -dh / 2, right - start, dh);
      }
      c.fillStyle = '#040a0c';
      c.globalAlpha = 0.57 * sin(angle) ** 2;
      c.fillRect(-pitch / 2, -height / 2, pitch, height);
      c.fillStyle = '#d1fffe';
      c.globalAlpha = 0.13 * Math.max(0, cos(3 * t - i * 0.67 + angle)) ** 6;
      c.fillRect(-pitch / 2, -height / 2, pitch, height);
    }
    c.restore();
  }
}

export function drawMark(c: Ctx, index: number, b: number, a: RenderInput, logo: HTMLCanvasElement) {
  let p = prepared.get(logo);
  if (!p) {
    p = prepare(logo);
    prepared.set(logo, p);
  }
  c.fillStyle = index === 3 ? '#363b92' : '#070609';
  c.fillRect(0, 0, 1600, 900);
  switch (index) {
    case 1: spool(c, b, a, p); break;
    case 2: soundings(c, b, a, p); break;
    case 3: overprint(c, b, a, p); break;
    case 4: lenticular(c, b, a, p); break;
    default: nickel(c, b, a, p);
  }
}
