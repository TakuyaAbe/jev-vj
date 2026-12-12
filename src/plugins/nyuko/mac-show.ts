import type { RenderInput } from '../../types';
import { ease } from '../press/composition';
import { desktop, home } from './desktop';
import { figma } from './figma';
import { motion } from './motion';
import { draw } from './show';

// Source indices 1–9 are independently playable. The film borrows three
// work surfaces from the first edition as well, keeping cuts on bar lines.
const film = [1,-2,-8,-11,4,6,7,9];
export function drawMac(c:CanvasRenderingContext2D,a:RenderInput,index:number,b:number) {
  const cue=index || film[Math.floor(b/16)]!;
  const local=b%16;
  if(cue<0) return draw(c,a,-cue,local);
  c.save();
  try {
    c.fillStyle='#14141b'; c.fillRect(0,0,a.w,a.h);
    const s=Math.min(a.w/1600,a.h/900);
    c.translate((a.w-s*1600)/2,(a.h-s*900)/2); c.scale(s,s);
    c.beginPath(); c.rect(0,0,1600,900); c.clip();
    if(cue<4) desktop(c,cue-1,local,a);
    else if(cue<7) figma(c,cue-4,local,a);
    else motion(c,cue-7,local,a);
    if(!index && b>126.5){
      c.globalAlpha=ease((b-126.5)*2);
      home(c,b,12);
    }
  } finally { c.restore(); }
}
