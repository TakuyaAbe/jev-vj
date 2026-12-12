import { defineCanvasScene } from '../api';
import { bars, ease, gothic, imprint, mincho, paper } from './composition';

const poems = ['桃', '花', '春', '雛'];
const rows = 43;
type Cell = { x: number; y: number; ink: number; jitter: number };
let prints: Cell[][] | undefined;
let sort: HTMLCanvasElement | undefined;

// A small poem in which 花 is both an individual character and a printing dot.
function typeset() {
  const mask = document.createElement('canvas');
  mask.width = mask.height = rows;
  const c = mask.getContext('2d', { willReadFrequently: true })!;
  sort = document.createElement('canvas');
  sort.width = 64;
  sort.height = 128;
  const face = sort.getContext('2d')!;
  for (let i = 0; i < 2; i++) imprint(face,'花','600 80px '+mincho,2,2+64*i,60,60,i ? paper : '#ff6196');
  prints = poems.map(letter => {
    c.clearRect(0,0,rows,rows);
    imprint(c,letter,'800 144px '+gothic,0,0,rows,rows,paper);
    const pixels = c.getImageData(0,0,rows,rows).data;
    const cells: Cell[] = [];
    for (let i = 0; i < rows*rows; i++) {
      if (pixels[i*4+3]! < 60) continue;
      cells.push({x:i%rows-21, y:Math.floor(i/rows)-21, ink:(i%5===0 ? 1 : 0), jitter:Math.sin(i*52.831)});
    }
    return cells;
  });
}

export default defineCanvasScene({
  id: 'hana_poem', name: '花の活字', group: 'press',
  description: '小さな「花」の群れが一文字の「桃」「春」「雛」を組み上げる。拍でゆらぎ、二小節ごとにほどけて次の字になる。',
  short: '花の字が集まり大きな漢字になる具体詩。間奏・ブレイク',
  render(c,input) {
    if (!prints) typeset();
    const { w,h,beatPulse,intensity,high,t,palette } = input;
    const phase = bars(input)/2;
    const cells = prints![Math.floor(phase)%poems.length]!;
    const scatter = ease((Math.abs(phase%1-.5)-.30)*5);
    const step = Math.min(w,h)*.88/rows;
    c.save();
    c.fillStyle = palette.bg;
    c.fillRect(0,0,w,h);
    c.translate(w/2,h/2);
    c.scale(step,step);
    for (const {x,y,ink,jitter} of cells) {
      const wave = Math.sin(y*.24 + t*1.4 + jitter);
      const a = scatter*(wave*.44 + jitter*.9);
      const r = 1 + scatter*jitter*.75;
      const px = r*(x*Math.cos(a)-y*Math.sin(a)) + scatter*wave*17 + beatPulse*intensity*wave*.61;
      const py = r*(y*Math.cos(a)+x*Math.sin(a)) + scatter*15*jitter;
      const size = .86+.14*wave + high*.23;
      c.drawImage(sort!,0,ink*64,64,64,px-size/2,py-size/2,size,size);
    }
    c.restore();
  },
});
