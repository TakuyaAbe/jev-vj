import type { RenderInput } from '../../types';
import { ease, gothic, mincho, grotesk, imprint } from '../press/composition';
import { column, ruby, cell, minamimon } from './layout-type';
import { box as rect, cursor, dot as ring } from './desk';

type C = CanvasRenderingContext2D;
const W = 1248, H = 744, paper = '#fff9e9', ink = '#141212', coral = '#fa3626', blue = '#1754ff';
const tau = 2 * Math.PI;
const step = (b: number, from: number, to: number) => ease((b - from) / (to - from));
const frac = (x: number) => x - Math.floor(x);
const hash = (x: number) => frac(Math.sin(x * 95.5 + 17) * 43758.5453);

function type(c: C, str: string, x: number, y: number, size: number, color = ink, family = gothic, weight = 600) {
  c.fillStyle = color;
  c.font = weight + ' ' + size + 'px ' + family;
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.fillText(str, x, y);
}

function box(c: C, x: number, y: number, w: number, h: number, color: string, width = 1) {
  c.lineWidth = width;
  c.strokeStyle = color;
  c.strokeRect(x, y, w, h);
}

function crop(c: C, x: number, y: number, w: number, h: number) {
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    const xx = x + (i > 0 ? w : 0), yy = y + (j > 0 ? h : 0);
    for (const d of [0, 7]) {
      rect(c, xx + i * d, yy + j * 10, .9, 26 * j, '#201d22');
      rect(c, xx + i * 10, yy + j * d, 26 * i, .9, '#201d22');
    }
  }
}

// A hinge, fixed-length bamboo ribs and two alternating faces of each pleat.
function fan(c: C, x: number, y: number, radius: number, open: number, color: string) {
  c.save();
  c.translate(x, y);
  const half = .055 + 1.375 * open;
  for (let i = 0; i < 18; i++) {
    const a = -half + half * i / 9, b = a + half / 9;
    const point = (t:number,r:number) => c.lineTo(r*Math.sin(t),-r*Math.cos(t));
    for (const [inner,outer,fill] of [
      [.01,.5, i%2 ? ink : '#be8a3c'], [.5,.93, i%2 ? color : '#ff6636'],
      [.93,.946, paper], [.946,1, i%2 ? ink : '#372934'],
    ] as const) {
      c.beginPath();
      point(a, inner*radius); point(a, outer*radius); point(b, outer*radius); point(b, inner*radius);
      c.closePath(); c.fillStyle=fill; c.fill();
    }
    c.beginPath(); point(a,14); point(a,radius*.52);
    c.lineWidth=4; c.strokeStyle=paper; c.stroke();
    const mid=(a+b)/2;
    ring(c,Math.sin(mid)*radius*.8,-Math.cos(mid)*radius*.8,open*6,paper);
  }
  ring(c,0,0,15,ink); ring(c,0,0,6,paper);
  c.restore();
}

export function tracking(b: number) {
  const t = Math.max(0, b - 2);
  return Math.round(110 - Math.min(10, Math.floor(t) + step(frac(t), .63, 1)) * 23.2);
}

function overset(c: C, b: number, a: RenderInput) {
  const fit = b >= 12, reveal = step(b, 12, 12.6), track = tracking(b);
  const space = 126 * (1 + track / 1000);
  rect(c,0,0,W,H,paper);
  rect(c,171,78,2,588,ink);
  column(c,'雛の日',118,78,42,ink,55);
  column(c,'第03号',118,565,24,ink,35);
  column(c,'桃の節句',1119,82,25,coral,35);
  column(c,'03月03日',1119,510,31,ink,38,gothic,800);
  // A single hinge opens in sympathy with the last line of type.
  const open=.43+.12*Math.cos(b*1.57)+.05*a.beatPulse;
  const bloom=step(b,11.9,13.3);
  ring(c,505,302,175+23*a.bass,coral);
  for (let i=0;i<12;i++) {
    const y=445+i*17;
    rect(c,216,y,562,1.6,ink);
    const x=216+((i*141+b*48)%550);
    rect(c,x,y,15,1.6,paper);
  }
  // Tightening one Japanese line spills the Latin setting down the
  // remaining columns, starting at the little red overset port.
  const pitch=153+.27*track, travel=b*86+3*a.bass;
  for(let j=0;j<10;j++){
    const t=b-1.1-j;
    const length=588*step(t,0,.85)*(1-step(b,11.83+j*.085,12.71+j*.085));
    if(length<=0) continue;
    const x=758-57*j;
    const active=t<1.15;
    if(active)rect(c,x-28,78,56,length,ink);
    minamimon(c,x,78,50,length,pitch,j*588-travel,active?paper:ink);
    if(!active) {
      c.save(); c.beginPath(); c.arc(505,302,175+23*a.bass,0,tau); c.clip();
      minamimon(c,x,78,50,length,pitch,j*588-travel,paper);
      c.restore();
    }
  }
  minamimon(c,191,78,17,588,98,-b*24.5,coral);
  fan(c,507,563,287,open+(1-open)*bloom,ink);
  for(let i=0;i<5;i++) {
    const y=602+.9*i*12;
    rect(c,493-i*6,y,28+i*12,4,ink);
  }
  const cy=86+4*space;
  for(let k=0;k<(fit?5:4);k++) {
    const p=k===4 ? 1-reveal : 0;
    imprint(c,'ひなまつり'[k]!, '900 168px '+gothic,835+96*p,86+k*space,192-96*p,105,k===4?coral:ink);
  }
  if(b>=13) return;
  box(c,54,38,1140,668,'#df49a9a8');
  crop(c,54,38,1140,668);
  box(c,820,74,222,580,blue,2);
  for(const x of [820,1042]) for(const y of [74,364,654]) {
    rect(c,x-5,y-5,10,10,paper);
    box(c,x-5,y-5,10,10,blue,2);
  }
  if(!fit) {
    if(frac(b)<.72)rect(c,829,cy-4,204,3,ink);
    const r=18+6*Math.exp(-6*frac(b));
    rect(c,820-r,654-r,2*r,2*r,'#f3261b');
    rect(c,820-r*.7,651,1.4*r,6,'#fff'); rect(c,817,654-r*.7,6,1.4*r,'#fff');
    const px=806+8*Math.sin(b*1.6),py=657+(cy-657)*step(b,0,2);
    rect(c,px-181,py-21,164,38,'#222327');
    type(c,'Tracking     '+(track>0?'+':'')+track,px-99,py,14,'#fff',grotesk,500);
    cursor(c,px,py,frac(b)>.6);
  }
}

const poem = '春春の川面にふたつの影がある。水のながれに身をまかせ、白い襟を重ねてみる。桃のつぼみがほどけて空の青さが増した。金の屏風の向こうから聞こえる笛の音につれて、薄紅色の花びらが庭のむこうを舞った。扇の先に、きみの小さな指がふれた。';
const rose = '#f82873';

// Each column takes exactly one glyph from the next column. The last
// character leaps across the gutter instead of teleporting to its new slot.
function spread(c: C, b: number) {
  rect(c, 0, 0, 1120, 672, paper);
  rect(c, 559, 0, 2, 672, '#ded7ca');
  for (const x of [0, 560]) {
    rect(c, x + 36, 68, 488, 2, ink);
    column(c,'春の川　弥生',x+543,93,14,ink,20);
    type(c,'H A R U    N O    K A W A',x+127,42,14,ink,grotesk);
    type(c, x ? '002' : '003', x + 280, 630, 18, ink, grotesk);
  }
  const col = (j: number) => 1048 - (j % 6) * 83 - 560 * Math.floor(j / 6);
  if (b < 2) rect(c, 1013, 83, 70, 60, blue);
  for (let j = 0; j < 12; j++) {
    const t = b - 2 - j * .38;
    const up = step(t, 0, .33);
    for (let k = 0; k < 8; k++) {
      if (k===0 && (j===0 ? t>=0 : t>.53)) continue;
      const p = k ? up : step(t, -.12, .27);
      const x = col(j) + (!k && j ? (col(j-1) - col(j)) * p + 25 * Math.sin(Math.PI * p) : 0);
      const y = 114 + 64 * (k + (k ? -p : 7*p));
      const fill = !j && !k ? '#fff' : !k || (p > 0 && p < 1) ? rose : ink;
      c.font='500 53px '+mincho; c.fillStyle=fill;
      cell(c,poem[j*8+k]!,x,y,53);
      if (!j && k===3) ruby(c,'かわも',x,y-26,46,118,ink);
    }
    // One line behind the migrating character, a continuous stream
    // replaces the paragraph. The final spread becomes a halftone tile.
    const h=509*step(t,.58,.99);
    if(h>0){
      const active=t<1.2;
      const left=col(j)-39;
      rect(c,left,82,78,h,active?rose:paper);
      minamimon(c,col(j),82,66,h,203,509*j-201*Math.min(8,b),active?paper:j%3?ink:rose);
      if(h<509)rect(c,left,82+h,78,3,rose);
    }
  }
  if (b < 2) cursor(c, 1072, 128 + 20 * (1 - step(b, 0, 1.65)), b > 1.78);
}

let thumbnail: HTMLCanvasElement | undefined;
function chase(c: C, b: number, a: RenderInput) {
  if (!thumbnail) {
    thumbnail = document.createElement('canvas');
    thumbnail.width = 448; thumbnail.height = 269;
    const t = thumbnail.getContext('2d')!;
    t.scale(.4,.4);
    spread(t, 8);
  }
  rect(c, 0, 0, W, H, '#353439');
  const zoom = step(b, 1.5, 5.5);
  const scale = (3 - 2.02 * zoom) * Math.pow(.058, step(b, 5.3, 12));
  c.save();
  c.translate(624,372);
  c.scale(scale,scale);
  c.translate(-560 - 355*(1-zoom), -336 + 130*(1-zoom));
  const n = Math.floor(.55 / scale + .55);
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    if (!i && !j && b < 9) { spread(c, b); continue; }
    const r = Math.hypot(i, .93*j);
    const x = i * 1196, y = j * 740;
    const p = b - 6 - .59 * r;
    const ang = Math.atan2(-i, -j);
    const flower = r < 6 + Math.cos(5 * ang) * (1.9 + .8*a.bass) && r > 1.4;
    c.drawImage(thumbnail, x, y, 1120, 672);
    if (p > 0) {
      const d = step(p, 0, .35);
      c.globalAlpha = (1 - step(p, .44, 1.82)) * .94;
      rect(c, x, y, 1120, 672, rose);
      c.globalAlpha = 1;
      if (flower) rect(c, x + 1120*(1-d), y, d*1120, 672, '#f82873d8');
    }
  }
  c.restore();
}

// The blue rules have a magnetic field. Release it, turn the whole sheet,
// and make the type hit the opposite edge with staggered rebounds.
const lines = ['水面を渡る風がささやくほど近くに春は来ている','光る川をゆっくり遡る','重力','上下左右天地','花びらをすくいあげる','たゆたうふたりをのせて春の夜がふけてゆく'];
function gravity(c:C,b:number,a:RenderInput) {
  const turn=step(b,7,10);
  rect(c,0,0,W,H,'#1824b2');
  c.save(); c.translate(624,372); c.rotate(turn*Math.PI); c.translate(-624,-372);
  for(let j=-8;j<44;j++) rect(c,12+j*36,-480,1.25,H+960,j%2?'#4662fe':'#75b5ff');
  for(const [j,line] of lines.entries()) {
    const base=[1164,1020,696,372,192,84][j]!;
    const size=[31,65,329,108,66,34][j]!;
    for(let k=0;k<line.length;k++) {
      const seed=hash(j*100+k);
      const loose=1-step(b,.85+4*k/line.length,2+4*k/line.length);
      const time=b-9.5-seed*1.7;
      const flight=Math.min(1,Math.max(time,0)**2/2);
      const bounce=Math.max(0,time-Math.sqrt(2));
      const wave=Math.sin(seed*19+b*2)*(67+110*a.mid);
      const x=base+loose*wave+flight*((seed-.5)*220+(j===2?96:0));
      const at=36+672*(k+.5)/line.length;
      const y=at+(size*.55+seed*130-at)*flight
        +Math.abs(Math.sin(6*bounce))*117*Math.exp(-2*bounce)+26*a.beatPulse*flight;
      c.save(); c.translate(x,y); c.rotate((loose+flight*2)*(seed-.5));
      c.textAlign='center'; c.textBaseline='middle';
      c.font='800 '+size+'px '+gothic;
      c.fillStyle=j===2?'#ff927e':'#f9fbfc';
      cell(c,line[k]!,0,0,size); c.restore();
    }
  }
  c.restore();
  if(b>=12)for(let k=0;k<3;k++) {
    const p=step(b,12+k*.23,13.1+k*.23);
    const left=805+16*Math.sin(b*2+k)+a.mid*18;
    imprint(c,'無重力'[k]!, '800 220px '+mincho,left+480*(1-p),24+177*k,338,167,'#eff5ff');
  }
}

// Six unrolled rectos, never regenerated during camera motion.
const plates = new Map<number, HTMLCanvasElement>();
function plate(i: number) {
  const cached = plates.get(i);
  if (cached) return cached;
  const tile = document.createElement('canvas');
  tile.width = 560; tile.height = 800;
  const c = tile.getContext('2d')!;
  const bg = [paper, coral, blue, '#fd93b7', ink, '#faff62'][i]!;
  const fg = [coral, ink, '#ff99bd', blue, paper, ink][i]!;
  rect(c, 0, 0, 560, 800, bg);
  if (i % 2) {
    // Crop a five-petal rosette at the fore-edge of the page.
    for (let r = 0; r < 16; r++) {
      for (let k = 0; k < 5; k++) {
        const t = tau * k / 5 + i;
        const radius = 211 - 13 * r;
        ring(c, 287 + radius * Math.cos(t), 417 + radius * Math.sin(t), radius * .92, r % 2 ? bg : fg);
      }
    }
    column(c,'03月03日',476,48,38,paper,45,gothic,800);
  } else {
    imprint(c,'春桃雛'[i/2]!, '800 422px '+mincho,205,52,316,684,fg);
    for(let j=0;j<4;j++) column(c,poem.slice(j*28+1,j*28+29),172-30*j,51,21,fg,24);
  }
  box(c, 18, 14, 524, 773, fg, 1);
  column(c,'雛の日　桃の節句',43,51,16,fg,23);
  type(c, '0' + (i + 1), 280, 770, 17, fg, grotesk);
  plates.set(i,tile);
  return tile;
}

// A rolling camera between two concertinas. Each leaf is vertical in 3D,
// so a screen stripe hits a single u at every height. Sample reciprocal
// depth, preserving the type proportions as it passes the near plane.
let runway: HTMLCanvasElement | undefined;
function concertina(dst: C, b: number, a: RenderInput) {
  const open = step(b, 1, 3.5), close = step(b, 13.7, 15.85);
  const z0 = 2.23;
  const stride = 1.3;
  const travel = 18 * stride * step(b, 2.75, 14.75);
  const f = 688 + 11*a.bass;
  const swing = open * (1-close);
  const roll = swing * (.14 * Math.sin(b * .91) + a.bass * .1);
  // Rotate once after projection. Rotating and clipping every texture strip
  // individually makes software rendering several times slower.
  if (!runway) {
    runway = document.createElement('canvas');
    runway.width = 1408; runway.height = 1040;
  }
  const c = runway.getContext('2d', {alpha:false})!;
  rect(c, 0, 0, runway.width, runway.height, '#161319');
  c.save();
  c.translate(704,520);
  for (const side of [-1,1]) {
    c.save();
    c.scale(side,1);
    const project = (k: number) => {
      const z = z0 + k * stride - travel;
      let x = (k % 2 ? .81 : 1.33) + side * swing * .23 * Math.sin(b*.82);
      let depth = z;
      if (k <= 1) {
        x = (1-open) * k * 1.4 + x * open;
        depth -= (1-open) * k * stride;
      }
      if (k >= 18) {
        x = x * (1-close) + close * (19-k) * 1.4;
        depth -= close * (k-18) * stride;
      }
      const h = f/Math.max(.09,depth);
      return {x: x*h, h};
    };
    for (let k = 18; k >= 0; k--) {
      const l = project(k), r = project(k+1);
      const left = Math.min(l.x,r.x), right = Math.min(704, Math.max(l.x,r.x));
      if (right <= left) continue;
      const texture = plate((k + (side < 0 ? 0 : 1)) % 6);
      const count = Math.abs(l.h - r.h) < 0.01 ? 1 : Math.ceil((right-left) / 4);
      const dx = (right-left) / count;
      const sample = (x: number) => {
        const t = (x-l.x)/(r.x-l.x);
        const h = l.h + t*(r.h-l.h);
        const u = t*r.h / h;
        return {h, u: (side*(r.x-l.x) > 0 ? u : 1-u)*560};
      };
      c.save();
      let prev = sample(left);
      if (k < 18) c.globalAlpha *= 1-close;
      c.scale(side,1);
      for (let j = 0; j < count; j++) {
        const x = left + j*dx;
        const next = sample(x + dx);
        const h = Math.round((prev.h + next.h)*.5);
        c.drawImage(texture, Math.min(prev.u,next.u), 0, Math.abs(prev.u-next.u), 800,
          side > 0 ? x : -x-dx, -h, dx+.5, 2*h);
        prev = next;
      }
      const shadow = Math.max(0, .88 - Math.min(l.h,r.h)/210) + (k % 2 ? .2*swing : 0);
      if (shadow > 0) {
        c.scale(side,1);
        c.beginPath();
        c.moveTo(l.x, -l.h); c.lineTo(r.x, -r.h);
        c.lineTo(r.x, r.h); c.lineTo(l.x, l.h);
        c.closePath();
        c.fillStyle = 'rgba(14,0,28,' + Math.min(.92,shadow) + ')';
        c.fill();
      }
      c.restore();
    }
    c.restore();
  }
  c.restore();
  dst.save();
  dst.translate(624,372);
  dst.rotate(roll);
  dst.drawImage(runway, -704, -520);
  dst.restore();
}

export function preflightErrors(b: number) {
  return b >= 12 ? 0 : 1 + Math.round(376 * Math.min(1,b/10)**3);
}

const warnings = ['Missing link', 'Missing font', 'Overset text', 'Image resolution below 300 ppi'];
function preflight(c: C, b: number, a: RenderInput) {
  const bad = preflightErrors(b), t = Math.min(10,b);
  const mint = '#1aff8d';
  rect(c,0,0,W,H,'#767574');
  crop(c, 108, 67, 1032, 610);
  rect(c, 102, 61, 1044, 622, bad ? '#ff90bb' : mint);
  const cols=bad ? ['入稿','前夜'] : ['エラー','なし'];
  for(const [j,line] of cols.entries()) {
    const height=504/line.length, x=640-j*412;
    for(let k=0;k<line.length;k++) {
      const hit=bad ? 0 : 110*(1-step(b,12,12.42+(k+3*j)*.11));
      const y=122+height*k;
      if (line[k]==='ー') rect(c,x+159,y,68,height-12,ink);
      else imprint(c,line[k]!, '900 240px '+gothic,x+hit,y,383-hit,height-15,ink);
    }
  }
  for(const x of [195,1045])rect(c,x,101,7,536,ink);
  column(c,'最終校',1094,103,31,ink,42,gothic,800);
  column(c,'03月03日',1094,490,26,ink,38,gothic,700);
  column(c,'入稿用　見開き',151,105,23,ink,32,gothic,800);
  column(c,'第三版',151,533,21,ink,36,gothic,700);
  if (!bad) {
    const r=32+a.beatPulse*5;
    ring(c,1094,361,r,ink);
    c.lineWidth=7; c.strokeStyle=mint;
    c.beginPath(); c.moveTo(1078,358); c.lineTo(1090,371); c.lineTo(1111,349); c.stroke();
    return;
  }
  box(c,212,109,824,516,blue,2);
  for (let j = 0; j < Math.min(95, bad); j++) {
    const x = j ? 23 + hash(j) * 1200 : 1114, y = j ? hash(j+412)*722 : 518;
    const r = 9 + hash(j + 84)*11 + (b<10 ? a.high*12 : 0);
    rect(c,x-r,y-r,2*r,2*r,'#ed1300');
    rect(c,x-r*.72,y-r*.12,1.44*r,.24*r,'#fff');
    rect(c,x-r*.12,y-r*.72,.24*r,1.44*r,'#fff');
    if (j%3 === 0) {
      const xx = x < 624 ? x+22 : x - 304;
      rect(c, xx,y-18,282,36,'#242324');
      type(c,warnings[j%4]!,xx+141,y,14,paper,grotesk,500);
    }
  }
  // Cascade reports until they obscure the file. Then freeze every pixel.
  const copies = Math.floor(14 * step(t,4,10));
  for (let k = 0; k <= copies; k++) {
    const x = 628 - 30*k, y = 414 - 23*k;
    rect(c,x+8,y+9,536,260,'#13131361');
    rect(c,x,y,536,260,'#383739');
    box(c,x,y,536,260,'#161515',2);
    rect(c,x+1,y+1,534,43,'#252527');
    ring(c,x+24,y+22,8,'#ff6759');
    type(c,'Preflight',x+265,y+22,14,'#eee',grotesk,500);
    type(c,bad+(bad===1?' error':' errors'),x+266,y+100,39,'#ff7069',grotesk,650);
    type(c,'ひなまつり_最終_修正_最終2_入稿用.indd',x+263,y+146,14,'#e9e9e9',gothic,400);
    type(c,'Profile    [Basic] (working)      •      All Pages',x+262,y+170,12,'#bdbdbf',grotesk,400);
    rect(c,x+15,y+193,506,1,'#232324');
    box(c,x+206,y+207,124,31,'#8a8a8d');
    type(c,'View Report',x+268,y+223,13,'white',grotesk,500);
    rect(c,x+343,y+207,149,31,'#276ce2');
    type(c,'Fix All',x+418,y+223,13,'white',grotesk,550);
  }
  const px = 1042 - copies*30, py = 636 - copies*23;
  cursor(c, px + 122*(1-step(t,8,10)), py + 58*(1-step(t,8,10)), t === 10);
}

const spreads = [overset, chase, gravity, concertina, preflight];
export function layout(c: C, i: number, b: number, a: RenderInput): void {
  c.save();
  spreads[i]!(c,b,a);
  c.restore();
}
