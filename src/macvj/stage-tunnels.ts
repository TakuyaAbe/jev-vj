import type { RenderInput } from '../types';

export const tunnelNames = ['Tide', 'Lacquer', 'Jacquard', 'Afterimage', 'Axis'] as const;
type Ctx = CanvasRenderingContext2D;
const { sin, cos, PI, abs, pow, floor, max, min } = Math;
const tau = PI * 2;
const sat = (x: number) => min(1, max(0, x));
const wave = (x: number) => .5 + .5 * cos(x);
const ramp = (from: number[], to: number[]) => Array.from({ length: 128 }, (_, i) =>
  'rgb(' + from.map((v, j) => Math.round(v + (to[j]! - v) * i / 127)).join(',') + ')');
const water = ramp([41, 63, 241], [119, 231, 255]);
const edge = ramp([90, 10, 26], [255, 92, 49]);
const face = ramp([12, 7, 14], [83, 25, 25]);
const gilt = ramp([223, 35, 20], [255, 223, 146]);
const steel = ramp([22, 26, 43], [194, 220, 240]);

// Project a series of sections through a buckling membrane. The light moves
// against the flow. At the crest of the phrase the cross-section turns inside.
function tide(c: Ctx, b: number, a: RenderInput) {
  const p = tau * b / 64, travel = 2 * b;
  const crest = pow(wave(p - PI), 5);
  const vx = 240 * sin(2 * p), vy = 105 * cos(3 * p);
  const light = c.createRadialGradient(vx, vy, 0, vx, vy, 950);
  light.addColorStop(0, '#00000b');
  light.addColorStop(.3, '#06135f');
  light.addColorStop(1, '#030411');
  c.fillStyle = light;
  c.fillRect(-800, -450, 1600, 900);
  const count = 112;
  for (let i = count; i >= 0; --i) {
    const n = floor(travel) + i;
    const z = 4 + n - travel;
    const r = 8100 / z;
    const bend = tau * n / 64 - p;
    const x = vx + 64 * sin(bend) - .168 * r * sin(2 * p);
    const y = vy + 40 * cos(bend) - .12 * r * cos(3 * p);
    const twist = .72 * sin(bend) + p + z * .014;
    const pinch = .14 + .14 * wave(2 * bend + 3 * p) + .115 * crest;
    const flare = pow(wave(n * tau / 16 + 16 * p), 7);
    const amp = r * (1 + a.bass * .07 * cos(bend) + .06 * sin(3 * bend));
    const steps = 96;
    c.beginPath();
    for (let j = 0; j < steps; ++j) {
      const t = j * tau / steps;
      const d = amp * (1 + pinch * cos(3 * t) + .074 * sin(5 * t + bend) + .038 * cos(9 * t - p * 4));
      c.lineTo(x + d * cos(t + twist), y + d * sin(t + twist));
    }
    c.closePath();
    c.globalAlpha = sat((count + 4 - z) / 24) * sat(z - 3) * (.65 + .32 * flare);
    const core = sat((z - 56) / 31);
    c.strokeStyle = n % 8 === 0 ? '#f4fbff' : water[floor(127 * (flare + (1 - flare) * .17 * core))]!;
    c.lineWidth = (.53 + r * .0036 + .68 * core) * (1 + flare * (1.3 + a.mid));
    c.stroke();
  }
}

// Four mitred beams per gate, each with its own return, lacquer and gilt lip.
// All surfaces live in the same plane as the join, so rotate the frame once.
function lacquer(c: Ctx, b: number, a: RenderInput) {
  const p = b * tau / 64;
  const travel = b * .75, plunge = pow(wave(p - PI), 6);
  const vx = sin(2 * p) * 230, vy = sin(p * 3) * 130;
  const sky = c.createRadialGradient(vx, vy, 3, vx, vy, 705);
  sky.addColorStop(0, '#fff4bf');
  sky.addColorStop(.12, '#fa5837');
  sky.addColorStop(.55, '#44121a');
  sky.addColorStop(1, '#0c080c');
  c.fillStyle = sky;
  c.fillRect(-800, -450, 1600, 900);
  c.translate(vx, vy);
  const dx = -.39 * sin(2 * p), dy = .33 * cos(2 * p);
  for (let i = 30; i >= 0; --i) {
    const n = floor(travel) + i;
    const z = 1.45 + n - travel;
    const yaw = .38 * sin(n * tau / 24 - p) + .09 * cos(4 * p) + (n - travel) * PI / 8 * plunge;
    const r = 2530 / z, back = 2530 / (z + .46);
    const aperture = .79 - .12 * sin(n * tau / 8 - 3 * p) - a.bass * .054;
    const width = r * aperture, rear = back * aperture;
    c.save();
    c.translate(dx * r, dy * r);
    c.rotate(yaw);
    c.globalAlpha = sat((31.45 - z) / 8) * sat((z - .45) * 3);
    for (let j = 0; j < 4; j++) {
      const angle = yaw + j * PI / 2;
      const u = (back - r) * (dx * cos(angle) + dy * sin(angle));
      const v = (back - r) * (dy * cos(angle) - dx * sin(angle));
      const glint = wave(angle + p * 2 - .6 + n * PI / 8);
      c.beginPath();
      c.moveTo(-width, -width);
      c.lineTo(width, -width);
      c.lineTo(u + rear, v - rear);
      c.lineTo(u - rear, v - rear);
      c.closePath();
      c.fillStyle = edge[floor(glint * 127)]!;
      c.fill();
      c.beginPath();
      c.moveTo(-r, -r);
      c.lineTo(r, -r);
      c.lineTo(width, -width);
      c.lineTo(-width, -width);
      c.closePath();
      c.fillStyle = j === 1 && n % 4 === 0 ? '#f8411d' : face[floor(glint ** 3 * 127)]!;
      c.fill();
      c.fillStyle = gilt[floor(glint ** 4 * 127)]!;
      c.fillRect(-width, -width - .009 * r, width * 2, .009 * r);
      c.fillStyle = '#060406';
      c.fillRect(-r * .8, -r + .017 * r, 1.6 * r, .009 * r);
      c.rotate(PI / 2);
    }
    c.restore();
  }
}

// Three interleaved warp threads. Batch the entire halftone by ink so even
// the densest part of the weave takes only three fills.
const inks = ['#ec3872', '#e8e1dc', '#c1ee55'];
function jacquard(c: Ctx, b: number, a: RenderInput) {
  c.fillStyle = '#0c0810';
  c.fillRect(-800, -450, 1600, 900);
  const p = tau * b / 64, travel = 1.5 * b;
  const open = pow(wave(p * 2 + .4), 4);
  const vx = 290 * sin(3 * p + .5), vy = 130 * cos(2 * p);
  const pitch = .026 + .058 * sin(2 * p);
  for (let ink = 0; ink < 3; ++ink) {
    c.fillStyle = inks[ink]!;
    c.beginPath();
    for (let i = 0; i < 90; ++i) {
      const n = floor(travel) + i;
      const z = 5 + n - travel;
      const scale = 6900 / z;
      const bend = n * tau / 96 - p * 2;
      const x = vx + 116 * sin(bend) - .22 * scale * sin(3 * p + .5);
      const y = vy + 85 * cos(bend) - .12 * scale * cos(2 * p);
      const q = .25 * sin(bend * 2) + z * pitch + p * 2;
      const fade = sat((94 - z) / 13) * sat(z - 4);
      for (let j = 0; j < 30; ++j) {
        const t = (j * 3 + ink) * tau / 90;
        const s = t + q;
        const seam = wave(t * 6 + n * tau / 24 - 4 * p);
        const fold = sin(t * 4 + bend * 3);
        const r = scale * (1 - .22 * fold + open * .26 * cos(2 * s) + .08 * a.bass * seam);
        const u = x + r * cos(s), v = y + r * sin(s);
        if (abs(u) > 875 || abs(v) > 525) continue;
        const pattern = wave(t * 3 + ink * tau / 3 - bend * 2);
        const dot = scale * fade * (.004 + (.029 + .01 * a.mid) * seam * pattern + .008 * (1 - fold));
        if (dot < .44) continue;
        c.moveTo(u + dot, v);
        c.arc(u, v, dot, 0, tau);
      }
    }
    c.fill();
  }
}

// A solar disc cuts a path through an elevated train of mirrors. The slots
// in the tunnel are projected along the camera axis onto both walls.
function afterimage(c: Ctx, b: number, a: RenderInput) {
  const p = b * tau / 64, travel = b * 2;
  const vx = 195 * sin(2 * p), vy = 78 * cos(3 * p);
  const roll = .16 * sin(2 * p) + PI * (1 - cos(p));
  c.translate(vx, vy);
  c.rotate(roll);
  const sun = 68 + 12 * a.bass + 42 * wave(2 * p);
  const glow = c.createRadialGradient(0, 0, sun * .84, 0, 0, 720);
  glow.addColorStop(0, '#f7eee3');
  glow.addColorStop(.105, '#8393ac');
  glow.addColorStop(.36, '#182339');
  glow.addColorStop(1, '#060811');
  c.fillStyle = glow;
  c.fillRect(-1300, -1300, 2600, 2600);
  c.fillStyle = '#ff4613';
  c.beginPath();
  c.arc(0, 0, sun, 0, tau);
  c.fill();
  const offset = .36 * sin(2 * p);
  for (let side = -1; side <= 1; side += 2) {
    c.save();
    c.scale(side, 1);
    for (let i = 59; i >= 0; --i) {
      const n = floor(travel) + i;
      const z = 3 + n - travel;
      const r = 7200 / z;
      const q = n * tau / 64;
      const width = 1 + side * offset + .24 * sin(q * 3 + side * p);
      const x = r * width, rear = x * z / (z + .84);
      const fall = .55 * sin(q * 2 + side * p) + .4 * cos(q * 5);
      const top = r * (-.97 + fall), bottom = r * (.97 + fall);
      const light = wave(q * 11 - p * 6 + side);
      const gap = wave(q * 7 + p * 2);
      c.globalAlpha = sat((62 - z) / 9) * sat((z - 2) * 2);
      c.fillStyle = '#070a11';
      c.fillRect(x, top, 1300 - x, bottom - top);
      c.beginPath();
      c.moveTo(rear, top * rear / x);
      c.lineTo(x, top);
      c.lineTo(x, bottom);
      c.lineTo(rear, bottom * rear / x);
      c.closePath();
      c.fillStyle = steel[floor(light ** 3 * 127)]!;
      c.fill();
      c.fillStyle = n % 4 === 0 ? '#fe461b' : '#e1edff';
      c.fillRect(rear, top * rear / x, max(1, r * .006), (bottom - top) * rear / x);
      c.fillStyle = '#d1ddec';
      for (let k = 1; k < 10; ++k) {
        if ((k + n) % 4 === 0) continue;
        const h = top + r * (.24 + k * .146);
        c.fillRect(x * 1.04, h, r * (.03 + .57 * gap), r * .009);
      }
      if (n % 8 === 0 && side === 1) {
        c.fillStyle = '#070a11';
        c.fillRect(-r * (1 - offset), top, x + r * (1 - offset), .057 * r);
        c.fillStyle = '#d1ddec';
        c.fillRect(-r * (1 - offset), top + .057 * r, x + r * (1 - offset), .008 * r);
      }
    }
    c.restore();
  }
}

// The six faces share the vanishing point. A radial strip is the projected
// image of a rail parallel to the axis. Cross braces sit closer to the eye.
const hex = 1 / Math.sqrt(3);
function rail(c: Ctx, u: number, v: number, near: number, far: number, color: string | CanvasGradient) {
  c.beginPath();
  c.moveTo(u * near, -near);
  c.lineTo(v * near, -near);
  c.lineTo(v * far, -far);
  c.lineTo(u * far, -far);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

function axis(c: Ctx, b: number, a: RenderInput) {
  const travel = b * 1.5, p = tau * b / 64;
  c.fillStyle = '#02050e';
  c.fillRect(-800, -450, 1600, 900);
  c.translate(70 * sin(3 * p), 54 * cos(2 * p));
  c.rotate(.23 * sin(2 * p) + PI / 3 * (1 - cos(p)));
  const blue = '#79ccff', warm = '#ffdca7';
  const metal = c.createLinearGradient(-360, 0, 360, 0);
  metal.addColorStop(0, '#060e1e');
  metal.addColorStop(.24, '#6387ac');
  metal.addColorStop(.35, '#1b344d');
  metal.addColorStop(.68, '#09172b');
  metal.addColorStop(.84, '#a6c5db');
  metal.addColorStop(1, '#364c70');
  for (let side = 0; side < 6; ++side) {
    const cold = side % 2 === 0;
    const lamp = cold ? blue : warm;
    const sheen = c.createLinearGradient(-505, 0, 505, 0);
    const gleam = .49 + .28 * sin(3 * p + side * tau / 6);
    sheen.addColorStop(0, '#040710');
    sheen.addColorStop(gleam - .19, '#0c213c');
    sheen.addColorStop(gleam, cold ? '#5899cd' : '#785461');
    sheen.addColorStop(gleam + .14, '#1a3054');
    sheen.addColorStop(1, '#040609');
    rail(c, -hex, hex, 1100, 44, sheen);
    rail(c, -.13, .13, 1100, 44, '#040811');
    for (let k = -1; k <= 1; k += 2) {
      rail(c, k * .31, k * .51, 1100, 44, '#030815');
      rail(c, k * .49, k * .505, 1100, 44, lamp);
      rail(c, k * .316, k * .321, 1100, 44, '#6d85a0');
      rail(c, k * .12, k * .16, 1100, 44, metal);
      rail(c, k * .105, k * .113, 1100, 44, lamp);
    }
    for (let i = 27; i >= 0; --i) {
      const n = floor(travel) + i;
      const z = 2 + n - travel;
      const r = 2050 / z;
      const d = 2050 / (z + .34);
      const phase = n * tau / 8 + side * PI / 3 - p * 2;
      const pulse = wave(phase) ** 5;
      const aperture = .79 + .14 * sin(phase) - .05 * a.bass;
      const light = (.16 + .84 * pulse) * (.78 + .22 * a.mid);
      const inner = r * aperture;
      c.fillStyle = lamp;
      c.globalAlpha = light;
      c.fillRect(-.024 * r, -r, .048 * r, .96 * (r - d));
      c.globalAlpha = 1;
      if (n % 3 === 0) {
        rail(c, -hex, hex, inner, d * aperture, sheen);
        rail(c, -hex, hex, r, inner, '#030711');
        rail(c, -hex, hex, r, r * .961, metal);
        rail(c, -hex, hex, inner * 1.02, inner, lamp);
        const flare = c.createLinearGradient(0, -inner * 1.17, 0, -inner * .93);
        flare.addColorStop(0, '#419bff00');
        flare.addColorStop(.63, cold ? '#0d85ffbb' : '#f08e41aa');
        flare.addColorStop(.7, '#ffffffed');
        flare.addColorStop(1, '#3682ff00');
        rail(c, -hex, hex, inner * 1.17, inner * .93, flare);
        c.fillStyle = '#c2dcfb';
        c.fillRect(-inner * .036, -inner * 1.055, inner * .072, inner * .018);
      } else {
        for (let k = -1; k <= 1; k += 2) {
          rail(c, k * .31, k * hex, r, d, metal);
          rail(c, k * .31, k * hex, r, r * .994, '#b8d7fa');
          rail(c, k * .35, k * .45, .986 * r, d, '#050913');
          c.globalAlpha = light;
          rail(c, k * .37, k * .43, .986 * r, d, lamp);
          c.globalAlpha = 1;
        }
      }
    }
    c.rotate(PI / 3);
  }
  const halo = c.createRadialGradient(0, 0, 0, 0, 0, 265 + 70 * a.bass);
  halo.addColorStop(0, '#ffffff');
  halo.addColorStop(.15, '#bcddff');
  halo.addColorStop(.33, '#608dd395');
  halo.addColorStop(1, '#1c76ef00');
  c.fillStyle = halo;
  c.fillRect(-360, -360, 720, 720);
}

const tunnels = [tide, lacquer, jacquard, afterimage, axis];
export function drawTunnel(c: Ctx, index: number, b: number, a: RenderInput) {
  c.translate(800, 450);
  tunnels[index]!(c, b, a);
}
