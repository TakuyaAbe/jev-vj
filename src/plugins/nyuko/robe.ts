// Ink, gold leaf and folded silk. Coordinates are in the doll's 660 × 630 plate.
type C = CanvasRenderingContext2D;
const ink = '#0c0b17', red = '#ed202d', plum = '#8a1029', silk = '#fff4df';
const gold = '#f5c356', light = '#ffe6a2', bronze = '#a06424', blue = '#1c3273';
const turn = 2 * Math.PI;

function path(c: C, d: string, color: string, line = 0) {
  const p = new Path2D(d);
  if (line) {
    c.strokeStyle = color;
    c.lineWidth = line;
    c.stroke(p);
  } else {
    c.fillStyle = color;
    c.fill(p);
  }
  return p;
}

function dot(c: C, x: number, y: number, radius: number, color: string) {
  c.beginPath();
  c.arc(x, y, radius, 0, turn);
  c.fillStyle = color;
  c.fill();
}

function ume(c: C, x: number, y: number, radius: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(radius / 20, radius / 20);
  c.rotate(x * .31);
  for (let k = 0; k < 5; k++) {
    path(c, 'M0 1C-24 -17 -1 -22 0 -18C2 -23 22 -16 0 1', color);
    c.rotate(turn / 5);
  }
  for (let k = 0; k < 10; k++) {
    path(c, 'M0 0L0 -9', plum, .7);
    dot(c, 0, -9, 1.35, plum);
    c.rotate(turn / 10);
  }
  dot(c, 0, 0, 3, gold);
  c.restore();
}

function branch(c: C) {
  path(c, 'M302 500L253 511 219 494 191 474 178 449 133 438 99 390 133 411 174 421 206 453 229 478 245 493Z', ink);
  path(c, 'M299 496L250 487 229 470 198 441 171 427 143 423', gold, 3);
  path(c, 'M222 484L211 443 220 426 201 395M206 456L192 424 159 394M187 467L155 465 117 492 100 490M198 479L161 498 112 535M151 497L161 522 147 557', ink, 5);
  path(c, 'M219 486L209 459 210 447 214 438M111 530L171 490L193 484', gold, 1.6);
  ume(c, 169, 420, 32, gold);
  ume(c, 208, 457, 21, silk);
  ume(c, 195, 391, 14, silk);
  ume(c, 147, 497, 34, silk);
  ume(c, 177, 475, 14, light);
  ume(c, 258, 497, 28, gold);
  ume(c, 227, 418, 11, light);
  ume(c, 166, 514, 14, gold);
  ume(c, 143, 539, 18, light);
}

// Long descending neck, hooked bill and two combs of flight feathers.
function crane(c: C) {
  c.save();
  c.translate(196, 405);
  c.scale(.625,.625);
  c.translate(-181,-435);
  path(c, 'M217 463Q250 460 287 421Q284 461 210 482Z', bronze);
  path(c, 'M187 444Q184 421 177 416L140 357Q216 384 221 459Z', silk);
  for (let j = 0; j < 9; j++) {
    c.save(); c.translate(192, 444); c.rotate(-.65 + j * .115);
    path(c, 'M-1 -11Q-2 -65 -8 -88Q7 -58 1 -12Z', ink); c.restore();
  }
  path(c, 'M237 423L218 464Q224 491 182 479L146 455L174 454Q199 431 210 438Z', silk);
  path(c, 'M218 470Q257 469 260 458Q230 503 184 488Z', gold);
  path(c, 'M207 460Q163 459 150 499Q144 525 188 532Q202 532 199 543L185 548Q182 542 164 538Q130 530 133 503Q139 456 190 446Z', silk);
  // The outer tips run past the edge of the cut fabric.
  for (let j = 0; j < 12; j++) {
    c.save();
    c.translate(197, 455); c.rotate(-.78 + j * .115);
    const span = 109 - j * 1.4;
    path(c, 'M0 -3Q40 -19 '+span+' -7Q50 0 2 15Z', j > 7 ? gold : silk);
    path(c, 'M12 1Q45 -10 '+(span-4)+' -7Q63 -5 12 5Z', ink);
    c.restore();
  }
  path(c, 'M182 464Q201 425 239 421L211 438L247 430L218 449L249 451L203 469Z', silk);
  path(c, 'M177 476Q192 451 212 448', bronze, 1.6);
  path(c, 'M180 540Q198 532 204 543L247 544L200 549Q188 559 179 544Z', silk);
  path(c, 'M200 543L249 544L198 549Z', gold);
  path(c, 'M181 539Q192 530 201 541L193 543Z', red);
  dot(c, 195, 545, 2.3, ink);
  c.restore();
}

function sleeve(c: C, side: number) {
  c.save();
  c.scale(side, 1);
  // Each underlying colour peeks out in a longer pointed hem.
  const layers = [ink, gold, blue, silk, red, plum, gold, ink];
  layers.forEach((col, i) => {
    const x = 328 - i * 4, y = 576 - i * 9, hem = 620 - i * 8;
    path(c, 'M36 325L204 379L'+x+' '+y+'Q223 '+(y+34)+' 70 '+hem+'L0 492Z', col);
  });
  const outline = 'M51 313L178 356L236 403L298 507L108 571L29 442Z';
  c.save();
  c.clip(path(c, outline, side < 0 ? red : ink));
  c.strokeStyle = side < 0 ? '#8a10297e' : '#cc9e5386';
  c.lineWidth = 1;
  for (let j = -20; j <= 20; j++) {
    c.beginPath(); c.moveTo(100 + j * 14, 290);
    c.lineTo(300 + j * 14, 580); c.stroke();
  }
  if (side < 0) branch(c);
  else crane(c);
  path(c, 'M103 560L292 489L315 526L89 598Z', '#09061e55');
  path(c, 'M291 515L236 402L182 357L94 326L219 409Z', '#ffcf7a38');
  path(c, 'M157 331L215 401L261 450', gold, 2);
  c.restore();
  path(c, outline, gold, 2.5);
  path(c, 'M82 578L286 515L218 477L124 469Z', ink);
  path(c, 'M85 570L284 515L207 480L87 488Z', gold);
  path(c, 'M89 567L275 515L202 481L90 484Z', plum);
  path(c, 'M93 559L247 512L190 482L85 483Z', red);
  path(c, 'M101 546L225 507L172 477L95 482Z', silk);
  path(c, 'M141 526L222 510L173 494L113 491Z', blue);
  path(c, 'M95 476L141 470L197 493L162 512L107 517Z', gold);
  path(c, 'M97 480L136 473L191 494L164 505L105 511Z', silk);
  path(c, 'M113 507L172 494L124 487Z', '#ef9b78');
  c.restore();
}

// Collar folds cross in a single direction. The wider white fold frames the neck.
function collars(c: C) {
  path(c, 'M-42 302H42V363H-42Z', silk);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    path(c, 'M42 306L165 355L64 548L-8 410Z', ink);
    const stack = [gold, plum, red, silk, red, '#fa8381', gold, blue, ink, gold, red, silk];
    for (let j = 0; j < stack.length; j++) {
      const x = 156 - 10.9 * j, y = 353 - 4 * j;
      const end = 511 - 12 * j;
      path(c, 'M'+x+' '+y+'L-32 '+(end+13)+'L-33 '+(end-6)+'L'+(x-14)+' '+(y-5)+'Z', stack[j]!);
    }
    c.restore();
  }
}

function hiogi(c: C) {
  c.save(); c.translate(0, 556);
  const n = 24, angle = 1.17;
  function fold(k: number, radius: number) {
    const t = angle * (k * 2 / n - 1);
    return [radius * Math.sin(t), -radius * Math.cos(t)] as const;
  }
  const outline = new Path2D();
  outline.moveTo(0, 12);
  for (let k = 0; k <= n; k++) outline.lineTo(...fold(k, k % 2 ? 169 : 177));
  outline.closePath();
  c.lineWidth = 9; c.strokeStyle = ink; c.stroke(outline);
  c.lineWidth = 4; c.strokeStyle = gold; c.stroke(outline);
  c.save(); c.clip(outline);
  c.fillStyle = light; c.fill(outline);
  dot(c, 0, -107, 50, red);
  // Fine horizontal bands of mist break the sun.
  path(c, 'M-171 -114H-61L-74 -110H-38L-50 -105H-171ZM42 -134H130V-126H72L92 -130H29Z', silk);
  path(c, 'M-182 -78H-69L-90 -72H4L-28 -68H-182ZM77 -89H196V-69H58L80 -77H27Z', gold);
  for (let k = 0; k < n; k++) {
    const cell = new Path2D();
    cell.moveTo(0, 0); cell.lineTo(...fold(k, 181)); cell.lineTo(...fold(k+1, 181));
    cell.closePath();
    c.fillStyle = k % 2 ? '#fff4ae30' : '#66211244'; c.fill(cell);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(...fold(k, 181));
    c.lineWidth = .85; c.strokeStyle = '#7440257f'; c.stroke();
    c.beginPath(); c.moveTo(0, 0); c.lineTo(...fold(k, 77)); c.lineTo(...fold(k+1, 77));
    c.fillStyle = k % 2 ? ink : bronze; c.fill();
    c.beginPath(); c.moveTo(0, 0); c.lineTo(...fold(k, 78));
    c.lineWidth = 2; c.strokeStyle = gold; c.stroke();
    dot(c, ...fold(k, 160), 1.65, gold);
  }
  c.restore();
  dot(c, 0, -1, 13, ink);
  dot(c, 0, -1, 9, gold);
  dot(c, 0, -1, 4, red);
  c.restore();
}

export function robe(c: C): void {
  c.save(); c.lineJoin = 'round';
  path(c, 'M-246 489L0 377L246 489L198 581L128 625H-128L-198 581Z', ink);
  for (let j = 0; j < 7; j++) {
    const d = j * 6;
    path(c, 'M-199 570L-135 '+(622-d)+'H135L199 570L0 489Z', [gold, red, plum, silk, blue, gold, ink][j]!);
  }
  for (const side of [-1, 1]) sleeve(c, side);
  collars(c);
  hiogi(c);
  for (const side of [-1, 1]) {
    c.save(); c.scale(side, 1);
    path(c, 'M0 560C38 518 53 570 1 559Q-61 564 -82 606Q-67 568 1 563C65 573 46 505 0 556', red, 3.4);
    path(c, 'M0 568Q63 548 69 600Q59 554 0 565', gold, 1.6);
    c.restore();
  }
  c.restore();
}
