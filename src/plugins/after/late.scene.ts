import { tribute } from './tribute';
import { bars, ease, gothic, grotesk, imprint, ink, mincho, paper } from '../press/composition';

const tau = Math.PI * 2;
type Context = CanvasRenderingContext2D;

function dot(c: Context, x: number, y: number, radius: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, radius, 0, tau);
  c.fill();
}

// One stop per bar. The station names stay on the sign while the route
// moves underneath it, with a second line branching off at the interchange.
const stops = [
  ['梅ヶ枝', 'Umegae'], ['花桃', 'Hanamomo'], ['雛祭', 'Hinamatsuri'],
  ['右近橘', 'Ukontachibana'], ['左近桜', 'Sakonzakura'],
] as const;
const wayfinding = tribute(7, (c, input) => {
  const { w,h,beatPulse,intensity,palette,bass } = input;
  const t = bars(input)+2, station = Math.floor(t)%stops.length;
  const [kanji,roman] = stops[station]!;
  const move = ease((t%1-.55)/.45);
  const sea = '#013f39', rose = '#ff7498', face = 'bold 180px '+grotesk;
  c.fillStyle = sea;
  c.fillRect(0,0,w,h);
  const narrow = w/h < 1.15;
  const r = Math.min(w*.138,h*.235), x = w*.18, y = h*(narrow ? .22 : .355);
  const kick = beatPulse*intensity;
  dot(c,x,y,r,rose);
  dot(c,x,y,r*(.819-kick*.052),sea);
  imprint(c, '0'+(station+1), face, x-.64*r,y-.42*r,1.28*r,.84*r,paper);
  const left = w*(narrow ? .07 : .365), top = h*(narrow ? .405 : .146);
  const width = w*(narrow ? .86 : .395);
  const size = Math.min(width/kanji.length,h*(narrow ? .16 : .25));
  imprint(c,kanji,'900 220px '+gothic,left,top,width,size,paper);
  imprint(c,roman,face,left,top+size+h*.046,width*(.76+.18*bass+.05*Math.sin(t*3)),
    Math.min(h*(narrow ? .066 : .113),width*.23),paper);
  c.save();
  c.translate(w*(narrow ? .72 : .88)+r*.09*kick,y-r*.09*kick);
  c.scale(r*.64,r*.64);
  c.beginPath();
  c.moveTo(-1,.96); c.lineTo(.93,-.97);
  c.moveTo(-.73,-.97); c.lineTo(.93,-.97); c.lineTo(.93,.69);
  c.strokeStyle = paper;
  c.lineWidth = .38;
  c.stroke();
  c.restore();

  const stride = w/(narrow ? 2.55 : 4.95), rail = h*.821;
  c.strokeStyle = rose;
  c.lineWidth = h*.032;
  c.beginPath(); c.moveTo(0,rail); c.lineTo(w,rail); c.stroke();
  const radius = Math.min(stride*.105,h*.04);
  for (let j = -3; j <= 4; ++j) {
    const pos = w*.5+stride*(j-move);
    const stop = (station+j+stops.length)%stops.length;
    const arrival = Math.max(0,1-Math.abs(j-move));
    if (stop === 2) {
      c.strokeStyle = palette.b;
      c.lineWidth = h*.016;
      c.beginPath(); c.moveTo(pos,rail); c.lineTo(pos+h*.097,rail-h*.097); c.lineTo(pos+w,rail-h*.097); c.stroke();
    }
    dot(c,pos,rail,radius*(1+.43*arrival),sea);
    dot(c,pos,rail,radius*(.64+.28*arrival),arrival>.6 ? rose : paper);
    const name = stops[stop]![0], fs = Math.min(stride*.155,h*.048);
    imprint(c,name,'700 70px '+gothic,pos-name.length*fs*.5,rail+h*.083,name.length*fs,fs,paper);
  }
});

// Cubic curves from the spine to each fore-edge. A page travelling across
// the gutter exposes a packet of light that continues beyond the trim.
const download = tribute(8, (c, input) => {
  const {w,h,t,high,bass,palette,intensity,beatPulse} = input;
  const size = Math.min(w*.46,h*.84);
  const clock = bars(input);
  c.fillStyle = '#050314';
  c.fillRect(0,0,w,h);
  c.translate(w*.5,h*.846);
  c.scale(size,size);
  c.globalCompositeOperation = 'lighter';
  const cyan = '#51caff', pink = '#fe3ebf';
  for (let i = 0; i < 132; i++) {
    const x = (i-66)*.021;
    const speed = .19 + .33*(1+Math.sin(i*23.33));
    const bottom = -.06 - .28*Math.sin(Math.PI*Math.min(1,Math.abs(x)*.75));
    const y = bottom - (speed*t+i*.393)%1.6;
    c.fillStyle = i%3===0 ? pink : palette.b;
    for (let j=0; j<6; ++j) {
      c.globalAlpha = (.05+high*.2+.37*Math.cos(3*x)**6)/(j+1);
      c.fillRect(x, y-j*.024, .007, .013);
    }
  }
  c.globalAlpha = 1;
  for (const side of [-1,1]) {
    c.save();
    c.scale(side,1);
    for (let i=0; i<29; ++i) {
      const u = i/28;
      const edge = -.125-u*.243+.041*Math.sin(u*6+t*2);
      c.strokeStyle = i%5===0 ? palette.a : (side<0 ? cyan : pink);
      c.lineWidth = .002+.002*bass;
      c.globalAlpha = .29+.4*Math.pow(Math.cos(u*6-clock*4),6);
      c.beginPath();
      c.moveTo(0,.106-.106*u);
      c.bezierCurveTo(.27,-.18-u*.39,.68,edge-.05,1-.14*u,edge);
      c.stroke();
    }
    c.restore();
  }
  for (let i=0; i<18; i++) {
    const a = ((clock*1.4+i/18)%1)*Math.PI;
    const x = .85*Math.cos(a), y = -.33-.42*Math.sin(a);
    c.lineWidth = .003;
    c.globalAlpha = .5+.38*beatPulse*intensity;
    c.strokeStyle = i%3===0 ? paper : palette.a;
    c.beginPath();
    c.moveTo(0,0); c.bezierCurveTo(x*.52,-.4,x*.52,y,x,y);
    c.stroke();
    dot(c,x,y,.004+.006*high,paper);
  }
  c.globalAlpha = 1;
  const titleY = -.99-Math.max(0,h/size-1.2)*.4;
  const title = 'bold 230px "Menlo", "Consolas", monospace';
  for (const offset of [-1,1]) {
    imprint(c,'.spring',title,-.62+offset*(.003+.027*intensity*beatPulse),titleY,1.24,.218,offset===1 ? pink : cyan);
  }
});

// 5–7–5, read from right to left. Every column keeps its own optical centre.
// Kana and kanji have independent pitches instead of sharing a square grid.
const verses = [
  ['桃の花', [.294,.097,.258]],
  ['ひなの頬にも',[.086,.08,.09,.197,.09,.085]],
  ['うす紅を',[.083,.088,.272,.09]],
] as const;
const springPoem = tribute(9, (c, input) => {
  const {w,h,t,intensity,beatPulse,high,palette} = input;
  const unit = Math.min(w/.99,h);
  const line = unit*Math.min(.349,w/h*.248);
  c.fillStyle = '#f7f1e5';
  c.fillRect(0,0,w,h);
  c.translate(w/2,h/2);
  const blush = '#c52540';
  for (let j = 0; j < 22; j++) {
    const x = w*(j*.618%1-.5)+unit*.036*Math.sin(t*.59+j);
    const y = h*((j*.717+t*(.018+.003*(j%7)))%1-.5);
    c.save();
    c.translate(x,y);
    c.rotate(j+t*.31);
    c.globalAlpha = .19+high*.32;
    c.fillStyle = j%3 ? '#ed7395' : palette.a;
    const s = unit*(.008+.005*Math.sin(j*3));
    c.beginPath(); c.ellipse(0,0,s,s*.44,0,0,tau); c.fill();
    c.restore();
  }
  for (let i=0; i<verses.length; i++) {
    const [text,points] = verses[i]!;
    const x = (1-i)*line;
    const gap = .032+.012*Math.sin(t*.82+i)+.013*beatPulse*intensity;
    const height = points.reduce((sum,s)=>sum+s,0)+gap*(text.length-1);
    let y = (-height/2+.076*(i-1)+.026*Math.sin(t*.46+i*1.7))*unit;
    for (let j=0; j<points.length; j++) {
      const ch = text[j]!, size = points[j]!*unit;
      imprint(c,ch,'500 260px '+mincho,x-size/2,y,size,size,ch==='紅' ? blush : ink);
      y += size+gap*unit;
    }
  }
});

const inks = ['#f84121','#ffe111','#7371ff','#97e5b6','#ff68b1'];

// Five separate pieces of paper. An uneven cut, punched holes and a turned
// corner stay attached to each piece as the strip unrolls.
const popUp = tribute(10, (c, input) => {
  const {w,h,beatPulse,bass,high,intensity,palette} = input;
  const portrait = w/h < 1.2;
  const size = portrait ? Math.min(w*.28,h*.32) : Math.min(w*.184,h*.46);
  const t = bars(input)*Math.PI;
  c.fillStyle = '#2121ab';
  c.fillRect(0,0,w,h);
  c.translate(w*.5,h*.5);
  c.scale(size,size);
  for (let i=0; i<27; ++i) {
    c.save();
    const x = (i*.618%1-.5)*w/size;
    const y = ((t*.05+i*.731)%1-.5)*h/size;
    c.translate(x,y);
    c.rotate(t*.6+i);
    c.fillStyle = i%4===0 ? palette.a : inks[i%5]!;
    c.fillRect(-.11,-.035,.22,.07+.04*high);
    c.restore();
  }
  for (let i=0; i<5; ++i) {
    c.save();
    const a = t+i*1.6;
    const x = portrait ? (i<2 ? i-.5 : i-3) : i-2;
    const y = portrait ? (i<2 ? -.73 : .73) : 0;
    const jump = Math.cos(a)*(.13+.13*intensity+.15*beatPulse*intensity);
    c.translate(x*.975,y+jump);
    c.rotate(.16*Math.sin(a)+.13*(i%2-.5));
    c.scale(1,1+.099*Math.sin(a)*bass);
    c.beginPath();
    c.moveTo(-.53,-.67);
    c.lineTo(.28,-.74);
    c.lineTo(.55,-.49);
    c.lineTo(.54,.72);
    for (let j=0; j<=14; j++) c.lineTo(.53-j*.074,.709-.058*(j%2));
    c.closePath();
    for (let j=0; j<5; j++) {
      const cx = j*.146-.42;
      c.moveTo(cx+.03,-.582); c.arc(cx,-.582,.03,0,tau);
    }
    c.fillStyle = inks[i]!;
    c.shadowColor = '#14102e8c';
    c.shadowOffsetX = .025*size;
    c.shadowOffsetY = (.06-jump*.14)*size;
    c.shadowBlur = size*.025;
    c.fill('evenodd');
    c.shadowColor = 'transparent';
    c.clip('evenodd');
    c.fillStyle = '#ffffff59';
    for (let j=0; j<13; j++) {
      if (i%2) c.fillRect(-.58,.11*j-.62,1.2,.012);
      else for (let k=0; k<9; ++k) dot(c,-.49+k*.125,.11*j-.62,.019,'#ffffff70');
    }
    c.fillStyle = paper;
    c.beginPath(); c.moveTo(.28,-.74); c.lineTo(.55,-.49); c.lineTo(.253,-.452); c.fill();
    const letter = 'ひなまつり'[i]!;
    const face = '900 200px '+gothic;
    const drop = .068+.06*Math.abs(jump);
    imprint(c,letter,face,-.425+drop,-.408+drop,.808,.864,paper);
    imprint(c,letter,face,-.425,-.408,.808,.864,ink);
    c.restore();
  }
});

export default [wayfinding, download, springPoem, popUp];
