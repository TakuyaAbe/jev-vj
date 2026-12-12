import {setArtworkFilter} from '../plugins/nyuko/artwork';
import {risograph} from './riso';
import type {RenderInput} from '../types';

export const effects=[['U','Duotone'],['A','Bass Zoom'],['S','Mirror'],['D','Invert'],['G','Quad']] as const;
export const inks=[['Y','Auto'],['J','Fluo Pink'],['K','Blue'],['I','Register'],['N','Offset']] as const;

export class Rack {
  active=new Set<string>();
  pass=0;
  toggle(key:string){
    if(this.active.has(key))this.active.delete(key);
    else this.active.add(key);
  }
  reset(){this.active.clear();this.pass=0}
}

const area=document.createElement('canvas');
const art=area.getContext('2d',{alpha:false})!;
// White stock becomes a dark ink bed on the press. Keep book pages positive
// and preserve specular detail in photographs and lit objects.
export type Grade='original'|'paper'|'book'|'stage'|'film';
function grade(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,look:Grade) {
  if(look==='original')return;
  if(look==='paper'){
    c.globalCompositeOperation='difference';
    c.fillStyle='#fffffe'; c.fillRect(x,y,w,h);
    c.globalCompositeOperation='hue';
    c.drawImage(area,x,y);
  }
  c.globalCompositeOperation='multiply';
  if(look==='stage'||look==='film'){
    c.globalAlpha=look==='film'?.2:.63;
    c.drawImage(area,x,y);
    c.globalAlpha=1;
  }
  c.fillStyle=look==='book'?'#b9b0a1':look==='stage'?'#c5c4d0':look==='film'?'#f4f3ff':'#e7e6fa';
  c.fillRect(x,y,w,h);
}
export function setFilters(stage:CanvasRenderingContext2D,rack:Rack,sound:RenderInput,b:number,printed:boolean,live:boolean,look:Grade){
  const fx=rack.active;
  // The press originals already have two plates. Send their ink controls
  // to the originals directly; never screen a halftone a second time.
  const print=fx.has('U')&&!printed;
  const zoom=1+(live ? .03*sound.bass+.009*sound.mid : 0)
    +(fx.has('A') ? .22*sound.bass+.12*sound.beatPulse : 0);
  const n=fx.has('G')?2:1;
  const plain=!print&&zoom===1&&n===1&&!fx.has('D')&&!fx.has('S');
  if(plain&&look==='original')return setArtworkFilter(stage,undefined);
  setArtworkFilter(stage,(c,x,y,w,h)=>{
    if(area.width!==w||area.height!==h){area.width=w;area.height=h}
    art.drawImage(c.canvas,x,y,w,h,0,0,w,h);
    const image=print?risograph(area,rack.pass,b,sound.bass):area;
    if(!plain){
      const width=w/n,height=h/n;
      for(let j=0;j<n*n;j++){
        c.save();
        c.translate(x+(j%n+.5)*width,y+(Math.floor(j/n)+.5)*height);
        c.beginPath();c.rect(-width/2,-height/2,width,height);c.clip();
        c.scale(zoom,zoom);
        c.drawImage(image,-width/2,-height/2,width,height);
        if(fx.has('S')){
          c.scale(-1,1);c.beginPath();c.rect(-width/2,-height/2,width/2,height);c.clip();
          c.drawImage(image,-width/2,-height/2,width,height);
        }
        c.restore();
      }
    }
    if(look!=='original'){
      if(!plain)art.drawImage(c.canvas,x,y,w,h,0,0,w,h);
      grade(c,x,y,w,h,print?'paper':look);
    }
    if(fx.has('D')){
      c.globalCompositeOperation='difference';c.fillStyle='white';c.fillRect(x,y,w,h);
    }
  });
}
