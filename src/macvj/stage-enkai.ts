import type { RenderInput } from '../types';

type C = CanvasRenderingContext2D;
const { PI, cos, sin, abs, pow, exp, max, min, floor, sqrt } = Math,
  T = 2 * PI;
const ink = '#1b1019',
  paper = '#ffdfeb',
  white = '#fff9ed',
  pink = '#ff16b7',
  green = '#00ed56',
  red = '#f34931',
  night = '#100a16',
  pale = '#ffe2d9',
  mint = '#41ff8f';
const roman = 'bold 160px "Times New Roman",serif',
  jp = '900 192px "Toppan Bunkyu Midashi Mincho","YuMincho","Hiragino Mincho ProN",serif',
  swiss = 'bold 160px "Helvetica Neue",Arial,sans-serif';
const title = '電子音楽映像大宴会';
const pairs = [title.slice(0, 2), title.slice(2, 4), title.slice(4, 6)];
const captions = [title.slice(0, 4), title.slice(4)];
const layers = [pink, white, green];
const petals = [green, white, pink];

function ease(v: number) {
  const x = min(1, max(0, v));
  return x * x * (3 - 2 * x);
}
function windowAt(t: number, start: number, end: number, ramp: number) {
  return ease((t - start) / ramp) * ease((end - t) / ramp);
}
function group(c: C, x: number, y: number, r: number, fn: () => void) {
  c.save();
  c.translate(x, y);
  c.rotate(r);
  fn();
  c.restore();
}
function ellipse(c: C, x: number, y: number, rx: number, ry: number, f: string | null, s?: string, l = 3, a = 0) {
  c.beginPath();
  c.ellipse(x, y, max(0.01, rx), max(0.01, ry), a, 0, T);
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (s) {
    c.strokeStyle = s;
    c.lineWidth = l;
    c.stroke();
  }
}
function rect(c: C, x: number, y: number, w: number, h: number, col: string) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
function path(c: C, pts: number[], f: string | null, s?: string, l = 3, close = true) {
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i]!, pts[i + 1]!);
  if (close) c.closePath();
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (s) {
    c.lineWidth = l;
    c.strokeStyle = s;
    c.stroke();
  }
}
function dia(c: C, x: number, y: number, w: number, h: number, f: string, s?: string, l?: number) {
  path(c, [x - w, y, x, y - h, x + w, y, x, y + h], f, s, l);
}

function type(c: C, text: string, x: number, y: number, w: number, h: number, col = ink, font = jp, weight = 0) {
  c.font = font;
  const m = c.measureText(text);
  const W = m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
    H = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  if (!W || !H) return;
  c.save();
  c.translate(x, y);
  c.scale(w / W, h / H);
  c.fillStyle = c.strokeStyle = col;
  const X = m.actualBoundingBoxLeft - W / 2,
    Y = m.actualBoundingBoxAscent - H / 2;
  if (weight) {
    c.lineWidth = weight;
    c.lineJoin = 'round';
    c.strokeText(text, X, Y);
  }
  c.fillText(text, X, Y);
  c.restore();
}
function plum(c: C, x: number, y: number, r: number, color: string, middle: string, rot = 0) {
  group(c, x, y, rot, () => {
    for (let j = 0; j < 5; j++) {
      c.rotate(T / 5);
      ellipse(c, 0, -0.58 * r, 0.395 * r, 0.46 * r, color);
    }
    ellipse(c, 0, 0, 0.23 * r, 0.23 * r, middle);
    for (let j = 0; j < 5; j++) {
      c.rotate(T / 5);
      ellipse(c, 0, -r * 0.44, 0.058 * r, 0.058 * r, middle);
    }
  });
}
function doubleOval(c: C, cx: number, cy: number, wide: number, ht: number, col: string, dy = 0) {
  for (let k = 0; k < 2; k++) {
    const dir = k ? 1 : -1;
    group(c, cx + dir * wide * 0.244, cy + dir * dy, 0, () => {
      ellipse(c, 0, 0, 0.255 * wide, ht / 2, null, col, Math.max(2.4, wide / 406));
      const str = captions[k]!,
        step = (wide * 0.39) / str.length;
      [...str].forEach((l, i) =>
        type(c, l, (i - (str.length - 1) / 2) * step, 0, step * 0.77, ht * 0.47, col, jp, 1.6),
      );
    });
  }
}
function folio(c: C, artist: string, b: number, dark: boolean) {
  const col = dark ? paper : ink;
  type(c, '雛祭り', 111, 53, 132, 48, col, jp, 2);
  type(c, 'OKACHI DOMINO CLUB', 800, 54, 304, 27, col, roman);
  type(c, '2027. 2. 27', 1482, 54, 146, 26, col, swiss);
  if (artist) {
    c.font = swiss;
    const width = min(486, c.measureText(artist).width * 0.225);
    type(c, artist, 48 + width / 2, 844, width, 34, col, swiss);
  }
  for (let i = 0; i < 16; i++) {
    const x = 605 + i * 26;
    const hit = floor(b) === i;
    if (hit) plum(c, x, 842, 14, dark ? mint : red, dark ? ink : white, b * 0.3);
    else if (i % 4 === 0) dia(c, x, 842, 8, 5, col);
    else ellipse(c, x, 842, 3, 3, col);
  }
  type(c, 'PUBLIC PUBLIC', 1451, 845, 210, 27, col, roman);
}
// Static paper grain, made only on first use. Share it across all three drawings.
const stocks = new WeakMap<C, CanvasPattern>();
function printGrain(c: C) {
  let paperStock = stocks.get(c);
  if (!paperStock) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 257;
    const g = tile.getContext('2d')!;
    const data = g.createImageData(tile.width, tile.height);
    let seed = 7229;
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < data.data.length; i += 4) {
      const u = random(),
        v = random();
      data.data[i] = data.data[i + 1] = data.data[i + 2] = u > 0.55 ? 255 : 0;
      data.data[i + 3] = v > 0.9993 ? 85 : v * 12;
    }
    g.putImageData(data, 0, 0);
    paperStock = c.createPattern(tile, 'repeat')!;
    stocks.set(c, paperStock);
  }
  c.fillStyle = paperStock;
  c.fillRect(0, 0, 1600, 900);
}

function record(c: C, x: number, y: number, rad: number, l: string, fill: string, angle: number, hop: number) {
  group(c, x, y, -0.065 * hop, () => {
    c.scale(1, 1 - 0.115 * abs(hop));
    ellipse(c, 0, 13, rad, rad, fill, ink, 4);
    ellipse(c, 0, 0, rad, rad, ink);
    for (let j = 0; j < 21; j++)
      ellipse(
        c,
        0,
        0,
        rad - 10 - j * 4.3,
        rad - 10 - j * 4.3,
        null,
        j % 6 ? '#fff3fa4c' : '#fff3fa8c',
        j % 6 ? 1 : 2,
      );
    group(c, 0, 0, angle, () => {
      for (let i = 0; i < 2; i++) {
        c.rotate(PI);
        for (let j = 0; j < 14; j++) {
          c.beginPath();
          c.arc(0, 0, rad - 7 - j * 7, 0, 0.15 + 0.38 * pow(sin(j * 0.34), 2));
          c.strokeStyle = j % 2 ? '#fff5ec90' : '#fff5ec66';
          c.lineWidth = 3;
          c.stroke();
        }
      }
      ellipse(c, 0, 0, rad * 0.695, rad * 0.695, fill);
      ellipse(c, 0, 0, rad * 0.657, rad * 0.657, null, ink, 2);
      for (let a = 0; a < 4; a++) {
        c.rotate(PI / 2);
        plum(c, 0, -rad * 0.615, 7.6, ink, fill, 0);
      }
    });
    const k = rad * (0.87 + 0.09 * abs(hop));
    group(c, 0, 0, 0.19 * hop, () => {
      type(c, l, 4, 5, k, k, white, jp, 4);
      type(c, l, 0, 0, k, k, ink, jp, 4);
    });
  });
}
function arm(c: C, x: number, y: number, dir: number, amount: number) {
  group(c, x, y, -0.067 * amount * dir, () => {
    c.scale(dir, 1);
    ellipse(c, 0, 0, 33, 33, white, ink, 5);
    ellipse(c, 0, 0, 13, 13, ink);
    path(c, [0, 0, 7, 250, 68, 338], null, ink, 20, false);
    path(c, [0, 0, 7, 250, 68, 338], null, white, 11, false);
    group(c, 67, 337, -0.64, () => {
      rect(c, -20, -31, 43, 78, ink);
      rect(c, -16, -27, 35, 68, red);
      rect(c, -11, 19, 25, 11, white);
    });
  });
}
// Two beats per pair of characters. The last three land together.
function scratch(c: C, b: number, phrase: number, a: RenderInput) {
  rect(c, 0, 0, 1600, 900, paper);
  const p = b % 8,
    phase = floor(p / 2),
    st = p % 2;
  const open = windowAt(p, 0, 6, 0.44),
    kick = exp(-5 * (p % 1)) * (1 + 0.25 * a.bass),
    pull = windowAt(st, 0.49, 1.15, 0.29),
    hit = windowAt(st, 1.21, 1.94, 0.24);
  const angle = st * T * 0.25 - pull * (0.92 + 0.32 * a.mid) + hit * 0.42;
  if (phase !== 3) {
    const w = 755 + kick * 50;
    dia(c, 800, 276 - 38 * open, w, 144, pink);
    dia(c, 800, 460, w, 166, white);
    dia(c, 800, 645 + 22 * open, w, 144, green);
    for (let j = 0; j < 2; j++) {
      const d = j ? 1 : -1;
      const hop = j ? pull * (1 + 0.2 * a.high) - hit * 0.54 : kick - 0.53 * pull;
      const x = 800 + d * (336 + 32 * hop),
        y = 450 + d * 23 - 41 * hop;
      const rad = 312 + 11 * hop;
      record(c, x, y, rad, pairs[phase]![j]!, j === phrase % 2 ? pink : green, angle + d * hop, hop);
      arm(c, 800 + d * 664, 224, -d, hop);
    }
  } else {
    const pulse = 1 + kick * 0.052;
    for (let j = 0; j < 3; j++) dia(c, 800, 225 + j * 225, (782 - j * 35) * pulse, 138, petals[j]!);
    for (let j = 0; j < 3; j++) {
      const punch = exp(-7 * max(0, st - j * 0.15)),
        dy = (j === 1 ? -1 : 1) * pull * 42;
      group(c, 800 + (j - 1) * 456, 445 + dy, 0.052 * (j - 1) * (1 + kick), () => {
        const h = (448 + 69 * punch) * pulse;
        type(c, title[6 + j]!, 12, 14, 416, h, white, jp, 5);
        type(c, title[6 + j]!, 0, 0, 416, h, ink, jp, 5);
      });
    }
  }
  if (b < 1.03 || b > 14.95) {
    const f = b < 2 ? 1 - ease((b - 0.81) / 0.22) : ease((b - 14.95) / 0.25);
    c.save();
    c.globalAlpha = f;
    rect(c, 0, 0, 1600, 900, paper);
    for (let j = 0; j < 3; j++) dia(c, 800, 218 + j * 230, 745 + kick * 25, 134, layers[j]!);
    doubleOval(c, 800, 446, 1478, 220, ink, 10 * sin(T * b) * (1 - f));
    c.restore();
  }
}

// Three layered lozenges unfold into the rings of petals on a banquet table.
function petal(c: C, r: number, w: number, col: string, alpha: number) {
  c.save();
  c.globalAlpha *= alpha;
  c.beginPath();
  c.moveTo(0, 5);
  c.quadraticCurveTo(-w * 0.43, -r * 0.26, -w, -r * 0.59);
  c.quadraticCurveTo(-w * 0.45, -r * 0.81, 0, -r);
  c.quadraticCurveTo(w * 0.45, -r * 0.81, w, -r * 0.59);
  c.quadraticCurveTo(w * 0.43, -r * 0.26, 0, 5);
  c.closePath();
  c.fillStyle = col;
  c.fill();
  c.lineWidth = 2.4;
  c.strokeStyle = ink;
  c.stroke();
  path(c, [0, -r * 0.25, 0, -r * 0.86], null, ink, 1.6, false);
  path(c, [-w * 0.57, -r * 0.59, 0, -r * 0.76, w * 0.57, -r * 0.59], null, ink, 1.8, false);
  ellipse(c, 0, -r * 0.88, 4.6, 4.6, ink);
  c.restore();
}
function bloom(c: C, i: number, b: number, phrase: number, a: RenderInput) {
  const p = b % 8,
    v = p - (phrase % 2 ? 2 - i : i) * 0.43,
    side = i - 1;
  const open = windowAt(v, 0.66, 6.68, 1.74),
    alpha = windowAt(v, 1.05, 6.25, 0.95);
  const breath = sin((b - i * 0.32) * PI),
    push = pow(0.5 + 0.5 * cos(T * (b - i * 0.15)), 4);
  const x = 800 + side * (495 + 3 * open),
    y = 447 + 26 * breath - 23 * (i === 1 ? 1 : -0.45) * open - 14 * push;
  const rad = 236 + open * 53 + push * (9 + 7 * a.bass);
  group(c, x, y, 0, () => {
    ellipse(c, 0, 219 + 38 * open - 23 * breath, 162 - 58 * open, 10 - 4 * open, '#74172853');
    if (open > 0)
      for (let j = 0; j < 3; j++) {
        const turn =
          (j === 1 ? -1 : 1) * (0.11 * b + open * (1.2 + 0.22 * a.mid) + side * 0.54 + (phrase * T) / 4) +
          (PI * j) / 5;
        const n = 5,
          outer = rad * (1 - j * 0.135) * (0.27 + 0.73 * open);
        for (let k = 0; k < n; k++) {
          const angle = (T * k) / n + turn;
          group(c, 0, 0, angle, () =>
            petal(
              c,
              outer * (1 + 0.056 * sin(angle * 2 - b * PI)),
              outer * (0.435 - j * 0.018),
              petals[j]!,
              Math.min(open * 3, 1),
            ),
          );
        }
      }
    const box = 1 - 0.47 * open,
      H = 126 - 42 * open;
    for (let j = 2; j >= 0; j--) {
      const Y = (j - 1) * (48 - 30 * open) + 5 * breath;
      const R = 237 * box,
        depth = 46 - 25 * open;
      path(
        c,
        [-R, Y, 0, Y + H, R, Y, R, Y + depth, 0, Y + depth + H, -R, Y + depth],
        layers[j]!,
        ink,
        3,
      );
      path(c, [0, Y + H, R, Y, R, Y + depth, 0, Y + H + depth], '#3b132033', ink, 2.4);
      dia(c, 0, Y, R, H, layers[j]!, ink, 3);
      if (j === 0) {
        dia(c, 0, Y, R * 0.91, H * 0.91, pale, ink, 2);
        for (const s of [-1, 1]) plum(c, R * 0.71 * s, Y, 10, red, ink, b * 0.6);
      }
    }
    if (alpha < 1) {
      c.save();
      c.globalAlpha = 1 - alpha;
      type(c, pairs[i]!, 0, -48 + 17 * open, 244 * box, 90, ink, jp, 2);
      c.restore();
    }
    if (alpha > 0) {
      const u = (131 + push * 5) * alpha;
      ellipse(c, 0, 0, u, u, white, ink, 3);
      ellipse(c, 0, 0, u * 0.93, u * 0.93, null, red, 2.4);
      type(c, title[6 + i]!, 0, 0, u * 1.35, u * 1.34, red, jp, 3);
    }
  });
}
function garden(c: C, b: number, phrase: number, a: RenderInput) {
  rect(c, 0, 0, 1600, 900, '#ffdfd7');
  for (let i = 0; i < 22; i++) {
    const u = 2 * PI * (b / 16 + i * 0.3323);
    const x = (i * 393 + 1600 + 64 * sin(u)) % 1600,
      y = 156 + ((i * 113) % 580) + 37 * cos(u * 2);
    const h = 8 + 6 * (1 + sin(u));
    plum(c, x, y, h, i % 3 === 1 ? pink : red, white, u);
  }
  for (const i of [0, 2, 1]) bloom(c, i, b, phrase, a);
  if (b > 13.86 || b < 0.63) {
    const cover = b < 1 ? 1 - ease(b / 0.63) : ease((b - 13.86) / 0.68);
    c.save();
    c.globalAlpha = cover;
    rect(c, 0, 0, 1600, 900, '#ffdfd7');
    doubleOval(c, 800, 450, 1460, 205, ink);
    for (let i = 0; i < 9; i++)
      plum(
        c,
        268 + 133 * i,
        450 + (i % 2 ? 1 : -1) * 212,
        30 + 18 * sin(PI * b - i * 0.63),
        [red, green, pink][i % 3]!,
        ink,
        (b * PI) / 8 + i,
      );
    c.restore();
  }
}
// The grooves flatten into a pair of drinking cups.
function pools(c: C, b: number, phrase: number, a: RenderInput) {
  rect(c, 0, 0, 1600, 900, night);
  const t = (b / 16) * T;
  const deep = windowAt(b, 1, 14.6, 3.5),
    bowl = windowAt(b, 8.2, 14.82, 2.1);
  const throb = pow(0.5 + 0.5 * cos(T * b), 3) * (1 + 0.5 * a.bass);
  const y = 450 - 113 * bowl;
  const tilt = (0.47 + 0.09 * a.mid) * deep * sin(t * 1.6 + (phrase * PI) / 2) * (1 - bowl);
  const lens = deep * (1 - bowl);
  const d = 371 - 174 * lens + 4 * bowl;
  const rx = 381 + 166 * lens - 39 * bowl,
    ry = 95 + 220 * lens + 10 * bowl;
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1]) {
    const x = 800 + side * d;
    const col = side < 0 ? '#fc1aae' : '#13de67';
    if (bowl > 0) {
      c.save();
      c.globalAlpha = bowl;
      group(c, x, y, 0, () => {
        for (let j = 0; j < 20; j++) {
          const u = j / 19,
            R = rx * Math.sqrt(1 - u * u * 0.974),
            h = ry * (1 - u * 0.76);
          const baseY = bowl * (246 * u);
          c.beginPath();
          c.ellipse(0, baseY, R, h, 0, 0, PI);
          c.lineWidth = j === 0 || j === 19 ? 5 : 2.5;
          c.strokeStyle = col;
          c.stroke();
        }
        const drop = 246 * bowl;
        for (let j = 0; j < 9; j++)
          ellipse(c, 0, drop + j * 5, 55 + side * 0.1 + j * 6, 15 + j * 2.2, null, col, j === 8 ? 3 : 1.5);
      });
      c.restore();
    }
    const n = 33;
    group(c, x, y, side * tilt, () => {
      for (let j = 0; j < n; j++) {
        const u = (j + (b % 1)) / n;
        const offset = sin(u * 0.33 * n - t * 3);
        const angle = side * (1 - u) * (0.83 + 0.32 * sin(t * 2 + u)) * lens;
        const wx = rx * u,
          wy = ry * u;
        const rip = throb * 14 * sin(22 * u - t * 8) * u * (1 - u);
        const alpha = (0.18 + 0.68 * lens + 0.1 * bowl) * sin(PI * u) ** 0.43 * deep;
        if (alpha < 0.007) continue;
        c.globalAlpha = alpha;
        ellipse(
          c,
          offset * (1 - u) * lens * 55,
          33 * sin(u * 6 + t * 3) * lens,
          wx + rip,
          wy + rip,
          null,
          col,
          2.45 + 1.94 * pow(0.5 + 0.5 * cos(u * 14 - t * 5), 6),
          angle,
        );
      }
      c.globalAlpha = 1;
      ellipse(c, 0, 0, rx, ry, null, col, 5.7);
      ellipse(c, 0, 0, rx - 9 * deep, ry - 4 * deep, null, col, 1.8);
      if (bowl > 0.01) {
        const f = (b / 2 + (side === 1 ? 0.5 : 0)) % 1;
        c.globalAlpha = bowl;
        if (f < 0.44) ellipse(c, 0, -(1 - (f / 0.44) ** 2) * 236, 10, 17, white);
        else {
          const age = (f - 0.44) / 0.56;
          c.globalAlpha = bowl * (1 - age * age);
          ellipse(c, 0, 0, rx * sqrt(age), ry * sqrt(age), null, white, 4);
        }
      }
    });
  }
  c.restore();
  if (lens > 0.01) {
    const turn = PI * 0.5 * sin(t);
    c.save();
    c.globalAlpha = lens;
    const R = 144 + 15 * sin(2 * t);
    group(c, 800, y, 0, () => {
      for (let j = 0; j < 5; j++) {
        ellipse(c, 0, -0.58 * R, 0.43 * R, 0.55 * R, null, '#ffe3ef', 2.5);
        c.rotate(T / 5);
      }
      plum(c, 0, 0, 45 + throb * 11, pale, night, turn);
    });
    c.restore();
  }
  const textAlpha = 1 - ease(lens / 0.43);
  if (textAlpha > 0) {
    c.save();
    c.globalAlpha = textAlpha;
    for (const side of [-1, 1]) {
      const s = side < 0 ? captions[0]! : captions[1]!,
        step = (rx * 1.54) / s.length;
      [...s].forEach((l, i) =>
        type(c, l, 800 + side * d + (i - (s.length - 1) / 2) * step, y, step * 0.72, 82, white, jp, 2.9),
      );
    }
    c.restore();
  }
  if (bowl > 0.66) {
    c.save();
    c.globalAlpha = ease((bowl - 0.66) / 0.34);
    plum(c, 800, 680, 33, red, pale, t * 2);
    c.restore();
  }
}

// The stage supplies continuous beats, including during silence.
// The 64-beat cycle consists of four variations on a 16-beat phrase.
export function drawEnkai(c: CanvasRenderingContext2D, index: number, b: number, a: RenderInput, artist = '') {
  const beat = ((b % 64) + 64) % 64;
  const p = beat % 16,
    phrase = floor(beat / 16);
  c.lineJoin = 'round';
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  if (index === 0) scratch(c, p, phrase, a);
  else if (index === 1) garden(c, p, phrase, a);
  else pools(c, p, phrase, a);
  folio(c, artist.trim(), p, index === 2);
  printGrain(c);
}
