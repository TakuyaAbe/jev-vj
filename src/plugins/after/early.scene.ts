import type { RenderInput } from '../../types';
import { bars, gothic, grotesk, imprint, ink, mincho, paper } from '../press/composition';
import { tribute } from './tribute';

type Pen = CanvasRenderingContext2D;
const tau = 2 * Math.PI;

// A cover whose five columns trade space, but never change the outer measure.
function cover(c: Pen, input: RenderInput) {
  const { w, h, palette, bass, intensity, beatPulse } = input;
  const u = Math.min(w, h), margin = u * .046, measure = w - 2 * margin;
  const t = bars(input) * Math.PI;
  c.fillStyle = '#ff8aab';
  c.fillRect(0, 0, w, h);
  c.globalAlpha = .09 + .12 * bass;
  c.fillStyle = palette.a;
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 1;
  c.translate(margin, margin);
  const tall = h - margin * 2;
  const thick = 'bold 300px ' + grotesk;
  const heading = Math.min(tall * .19, measure * .13);
  imprint(c, 'MeMe', thick, 0, 0, heading * 3.5, heading, ink);
  imprint(c, '桃の節句', '800 130px ' + mincho, measure * .55, heading * .07, measure * .19, heading * .32, ink);
  imprint(c, '春　季　号', '600 100px ' + gothic, measure * .55, heading * .65, measure * .19, heading * .27, ink);
  imprint(c, '03', thick, measure - heading * 1.49, 0, heading * 1.49, heading, paper);

  const top = heading + margin * .74;
  const bottom = tall - Math.min(tall * .16, measure * .14);
  c.fillStyle = ink;
  c.fillRect(0, top, measure, .006 * u);
  c.fillRect(0, bottom, measure, .006 * u);
  c.fillStyle = 'rgba(104,20,21,.35)';
  for (let i = 1; i < 16; i++) c.fillRect(0, top + (bottom - top) * i / 16, measure, 1);
  // Long-format covers use a vertical text block with upright letterforms.
  const vertical = h > w * 1.07;
  const gap = u * (.013 + .024 * beatPulse * intensity);
  const along = vertical ? bottom - top - .062 * u : measure;
  const across = vertical ? measure : bottom - top - .088 * u;
  let x = 0;
  for (let i = 0; i < 5; i++) {
    const weight = 1 + (.21 + .28 * intensity) * Math.sin(t + tau * i / 5);
    const width = (along - gap * 4) * weight / 5;
    const a = (vertical ? 0 : x), b = top + (vertical ? x + .031 * u : .044 * u);
    imprint(c, 'ひなまつり'[i]!, '900 300px ' + gothic, a, b,
      vertical ? across : width, vertical ? width : across, i === 2 ? paper : ink);
    c.fillStyle = 'rgba(104,20,21,.5)';
    if (vertical) c.fillRect(0, b - 1, across, 1);
    else c.fillRect(a, top, 1, bottom - top);
    x += width + gap;
  }
  const cap = (tall - bottom) * .55;
  const label = 'HINAMATSURI';
  for (let i = 0; i < label.length; i++) {
    const cell = measure / label.length;
    const width = cell * (label[i] === 'I' ? .21 : .72);
    imprint(c, label[i]!, thick, i * cell + (cell - width) / 2, tall - cap, width, cap, ink);
  }
}

// Measure a real face at the chosen size. The red measuring bars stay attached
// to the advances as the specimen expands, including native kerning.
function specimen(c: Pen, input: RenderInput) {
  const { w, h, intensity, bass, beatPulse, palette } = input;
  c.fillStyle = '#102b2a';
  c.fillRect(0, 0, w, h);
  c.fillStyle = palette.bg;
  c.globalAlpha = .3;
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 1;
  c.translate(w / 2, h / 2);
  if (h > w) c.rotate(-Math.PI / 2);
  const unit = Math.min(Math.max(w, h) / 1000, Math.min(w, h) / 438);
  c.scale(unit, unit);
  const b = bars(input);
  const text = Math.floor(b / 2) % 2 === 0 ? 'Matsuri' : 'Hina';
  const red = '#ff644b';
  const font = '"Baskerville", "Times New Roman", "Noto Serif", serif';
  c.font = 'italic 265px ' + font;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.fontKerning = 'normal';
  const width = c.measureText(text).width;
  const tracker = 7 + 6 * Math.sin(b * Math.PI) + beatPulse * intensity * 6;
  const factor = Math.min(1.13, 897 / (width + 16 * (text.length - 1)));
  const left = -(width + tracker * (text.length - 1)) * factor / 2;
  const hot = Math.floor(b * 2) % (text.length - 1);
  const base = 88;
  for (const [i, mark] of ['M', 'a', '', 'p'].entries()) {
    const m = c.measureText(mark);
    const y = base + factor * (i < 2 ? -m.actualBoundingBoxAscent : m.actualBoundingBoxDescent);
    c.fillStyle = i === 2 ? red : '#628477';
    c.fillRect(-475, y, 950, 1.4);
  }
  for (let i = 0; i < text.length; i++) {
    const letter = text[i]!;
    const advance = c.measureText(text.slice(0, i + 1)).width - c.measureText(letter).width;
    const x = left + factor * (advance + tracker * i);
    c.save();
    c.translate(x, base);
    c.scale(factor, factor);
    c.fillStyle = i === hot + 1 ? red : paper;
    c.fillText(letter, 0, 0);
    c.restore();
    c.fillStyle = i === hot + 1 ? red : '#82aa99';
    c.fillRect(x, -139, 1, 277);
    c.fillRect(x - 4, -135, 9, 1);
    c.fillRect(x - 4, 134, 9, 1);
    if (i === hot) c.fillRect(x, 137, c.measureText(letter).width * factor, 3 + bass * 4);
  }
  imprint(c, text.slice(hot, hot + 2), 'italic 80px ' + font, -466, -203, 48, 36, red);
  imprint(c, 'LETTER SPACING', '500 90px ' + grotesk, -397, -185, 146, 13, paper);
  imprint(c, 'PEACH BLOSSOM FESTIVAL', '500 90px ' + grotesk, 238, 171, 228, 12, paper);
}

let foil: HTMLCanvasElement | undefined;

// Two screens on different plates. Keep the same ink registration while
// shifting only the angle of the highlights and the spacing of the lines.
function metallic(c: Pen, input: RenderInput) {
  const { w, h, intensity, bass, beatPulse, t, palette } = input;
  const size = Math.min(w, h) * .93;
  c.fillStyle = '#090909';
  c.fillRect(0, 0, w, h);
  c.translate(w / 2, h / 2);
  c.scale(size / 600, size / 600);
  const phase = t * .72;
  c.lineWidth = 1.3;
  const angle = .34 * Math.sin(phase);
  for (let n = -1; n <= 1; n += 2) {
    c.save();
    c.rotate(n * angle);
    c.scale(Math.max(1, w / h), Math.max(1, h / w));
    c.strokeStyle = n < 0 ? palette.b : '#ffca6d';
    c.globalAlpha = .31 + bass * .15;
    c.beginPath();
    for (let y = -510; y < 510; y += 6) {
      const a = 155 * Math.cos(phase + y * .009 + n);
      c.moveTo(-540, y);
      c.bezierCurveTo(-110, y - a, 110, y + a, 540, y);
    }
    c.stroke();
    c.restore();
  }
  foil ??= document.createElement('canvas');
  const px = Math.min(1600, Math.ceil(size));
  if (foil.width !== px || foil.height !== px) foil.width = foil.height = px;
  const f = foil.getContext('2d')!;
  f.save();
  f.setTransform(px / 600, 0, 0, px / 600, 0, 0);
  f.clearRect(0, 0, 600, 600);
  const shift = 160 * Math.sin(phase) + 80 * beatPulse * intensity;
  const metal = f.createLinearGradient(-120 + shift, 80, 710 + shift, 420);
  const stops = ['#573814','#f4bc47','#fffcea','#704623','#efd788','#fffcdd','#a8a8a4','#eae9e6','#62522d','#ffe090','#fff3c6'];
  stops.forEach((s, i) => metal.addColorStop(i / (stops.length - 1), s));
  f.font = '900 560px ' + mincho;
  f.fillStyle = metal;
  f.textAlign = 'center';
  f.textBaseline = 'middle';
  f.fillText('桃', 300, 316);
  f.globalCompositeOperation = 'source-atop';
  f.translate(300, 300);
  f.rotate(-angle * .6);
  f.fillStyle = 'rgba(18,9,0,.66)';
  for (let j = -455; j < 455; j += 4.4 + bass * .7) f.fillRect(-455, j, 910, 1.4);
  f.restore();
  c.drawImage(foil, -300, -300, 600, 600);
}

// A bouquet of paper modules. Each folded petal has a dark reverse, a curved
// outer edge and a crease leading to a shared brass pin.
const flowers = [
  [-.41, -.26, .17, 7], [.39, .23, .235, 5], [.38, -.35, .14, 6],
  [-.39, .28, .27, 4], [.025, .01, .316, 5],
] as const;
function cutouts(c: Pen, input: RenderInput) {
  const { w, h, intensity, beatPulse, palette, t, bass } = input;
  const side = Math.min(w, h);
  const paints = ['#ff3424', '#ffdb37', '#184dd9', '#fc78bd', '#00a379'];
  c.fillStyle = '#ffefce';
  c.fillRect(0, 0, w, h);
  c.translate(w / 2, h / 2);
  if (w < h) c.rotate(Math.PI / 2);
  c.scale(side, side);
  c.lineWidth = .012;
  c.strokeStyle = ink;
  const width = Math.max(w,h) / side;
  for (let i = -4; i < 5; i++) {
    c.beginPath();
    c.moveTo(-width, i * .22 - .24);
    c.lineTo(.09 * Math.sin(t * .27 + i), i * .27 + .15);
    c.lineTo(width, i * .19 - .46);
    c.stroke();
  }
  for (const [i, [x, y, r, count]] of flowers.entries()) {
    const pulse = beatPulse * intensity;
    const time = bars(input) * (i % 2 ? -.94 : 1.13);
    c.save();
    c.translate(x * width * .73 + Math.sin(time) * .045, y + Math.cos(time * 2) * .066);
    c.rotate(time + i + Math.sin(time) * pulse * .17);
    const scale = r * (1 + .13 * pulse + .08 * bass);
    c.scale(scale, scale);
    const flap = .69 + .26 * Math.sin(time * 2 + i);
    for (let j = 0; j < count; j++) {
      c.rotate(tau / count);
      c.save();
      c.scale(Math.sin(Math.PI / count) * flap, 1);
      c.fillStyle = paints[(i + j) % paints.length]!;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(-1, -.52);
      c.bezierCurveTo(-1, -1.16, .88, -1.18, 1, -.62);
      c.lineTo(0, 0);
      c.fill();
      c.fillStyle = j % 2 ? ink : paper;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -1.006);
      c.lineTo(.85, -.61);
      c.closePath();
      c.fill();
      c.restore();
    }
    c.fillStyle = ink;
    c.beginPath();
    c.arc(0, 0, .16, 0, tau);
    c.fill();
    c.fillStyle = palette.c;
    c.beginPath();
    c.arc(0, 0, .072, 0, tau);
    c.fill();
    c.restore();
  }
}

export default [tribute(1, cover), tribute(2, specimen), tribute(3, metallic), tribute(4, cutouts)];
