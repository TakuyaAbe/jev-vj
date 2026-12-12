import { defineCanvasScene } from '../api';
import { bars, imprint, mincho, paper } from './composition';

const tau = Math.PI * 2;
let grain: CanvasPattern | null = null;
function paperGrain(c: CanvasRenderingContext2D) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 192;
  const brush = tile.getContext('2d')!;
  const image = brush.createImageData(tile.width, tile.height);
  for (let i=0; i<image.data.length; i+=4) {
    const tone = Math.random() * 255;
    image.data[i] = image.data[i+1] = image.data[i+2] = tone;
    image.data[i+3] = 32;
  }
  brush.putImageData(image,0,0);
  return c.createPattern(tile,'repeat')!;
}

// Each ink carries a solid blossom and a second, line-screened impression.
// The flower's heart is punched out so an underlying plate shows through.
function flower(c: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, lines: boolean) {
  c.save();
  c.translate(x,y);
  c.scale(r,r);
  c.rotate(a);
  c.beginPath();
  for (let i=0; i<5; i++) {
    c.moveTo(0,-.17);
    c.bezierCurveTo(-.68,-.64,-.15,-1.17,0,-.95);
    c.bezierCurveTo(.15,-1.17,.68,-.64,0,-.17);
    c.rotate(tau/5);
  }
  if (lines) {
    c.save();
    c.clip();
    c.rotate(-a+.63);
    for (let k=-21; k<=21; k++) c.fillRect(-1.1,k*.05,2.2,.025);
    c.restore();
  } else c.fill();
  c.beginPath();
  c.arc(0,0,.105,0,tau);
  for (let i=0; i<10; ++i) {
    c.rotate(tau/10);
    c.moveTo(0,-.15);
    c.arc(0,-.15,.024,0,tau);
  }
  c.fill();
  c.restore();
}

export default defineCanvasScene({
  id:'register', name:'見当ずれ', group:'press',
  description:'「桃」と五弁の花を朱と青緑の二版で刷る。キックで見当がずれ、色の重なるところが墨色に沈む。',
  short:'二色刷りの桃が拍で版ずれ。鮮烈なポップ・ドロップ',
  render(c,input) {
    const {w,h,t,intensity,bass,beatPulse,high,palette} = input;
    const d = Math.min(w,h);
    const halfX = w/d/2, halfY = h/d/2;
    const phase = bars(input);
    const push = intensity*(.065*beatPulse+.021*bass);
    const angle = phase*1.53+.34*Math.sin(phase*4);
    c.save();
    c.fillStyle = paper;
    c.fillRect(0,0,w,h);
    c.globalAlpha = .05 + .07*high;
    c.fillStyle = palette.c;
    c.fillRect(0,0,w,h);
    c.globalAlpha = 1;
    c.translate(w/2,h/2);
    c.scale(d,d);
    c.globalCompositeOperation = 'multiply';
    for (const side of [-1,1]) {
      c.save();
      c.translate(side*(.012 + push*Math.cos(angle)),side*(.007 + push*Math.sin(angle)));
      const color = side===1 ? '#fa362a' : '#04aeac';
      c.strokeStyle = c.fillStyle = color;
      const drift = Math.sin(t*.57)*.053;
      const x = side*(halfX-.19+drift), y = side*(halfY-.34-drift);
      flower(c,x,y,.305+push,t*.17*side,false);
      flower(c,x+side*.025,-y-side*.15,.19+high*.026,-t*.25*side,true);
      imprint(c,'桃','900 420px '+mincho,-.39,-.406,.78,.812,color);
      c.lineWidth = .0024;
      for (const i of [-1,1]) for (const j of [-1,1]) {
        const px = i*(halfX-.055), py = j*(halfY-.055);
        c.beginPath();
        c.arc(px,py,.022,0,tau);
        c.moveTo(px-.041,py);
        c.lineTo(px+.041,py);
        c.moveTo(px,py-.041);
        c.lineTo(px,py+.041);
        c.stroke();
      }
      c.restore();
    }
    c.restore();
    grain ??= paperGrain(c);
    c.save();
    c.fillStyle = grain;
    c.fillRect(0,0,w,h);
    c.restore();
  },
});
