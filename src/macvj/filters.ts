import {setArtworkFilter} from '../plugins/nyuko/artwork';
import {risograph} from './riso';
import type {RenderInput} from '../types';

export const effects=[['U','Duotone'],['A','Bass Zoom'],['S','Mirror'],['D','Invert'],['G','Quad'],
  ['⇧S','Slit'],['⇧D','Split'],['⇧G','Iris']] as const;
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

// A small pool covers the recurring editor sizes. Zooming documents can
// request a different crop every frame, so the pool must stay bounded.
const crops:CanvasRenderingContext2D[]=[];
function surface(w:number,h:number){
  const index=crops.findIndex(({canvas})=>canvas.width===w&&canvas.height===h);
  const target=index>=0?crops.splice(index,1)[0]!:
    crops.length===4?crops.pop()!:document.createElement('canvas').getContext('2d',{alpha:false})!;
  if(target.canvas.width!==w)target.canvas.width=w;
  if(target.canvas.height!==h)target.canvas.height=h;
  crops.unshift(target);return target;
}
// White stock becomes a dark ink bed on the press. Keep book pages positive
// and preserve specular detail in photographs and lit objects.
export type Grade='original'|'paper'|'book'|'stage'|'film';
function grade(c:CanvasRenderingContext2D,area:HTMLCanvasElement,x:number,y:number,w:number,h:number,look:Grade) {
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
  const slit=fx.has('⇧S'),split=fx.has('⇧D'),iris=fx.has('⇧G');
  if(plain&&look==='original'&&!slit&&!split&&!iris)return setArtworkFilter(stage,undefined);
  setArtworkFilter(stage,(c,x,y,w,h)=>{
    const art=surface(w,h),area=art.canvas;
    art.drawImage(c.canvas,x,y,w,h,0,0,w,h);
    const image=print?risograph(area,rack.pass,b,sound.bass):area;
    if(!plain){
      const width=w/n,height=h/n;
      for(let j=0;j<n*n;j++){
        c.save();
        c.translate(x+(j%n+.5)*width,y+(Math.floor(j/n)+.5)*height);
        c.beginPath();c.rect(-width/2,-height/2,width,height);c.clip();
        c.scale(zoom,zoom);
        c.drawImage(image,0,image.height-h,w,h,-width/2,-height/2,width,height);
        if(fx.has('S')){
          c.scale(-1,1);c.beginPath();c.rect(-width/2,-height/2,width/2,height);c.clip();
          c.drawImage(image,0,image.height-h,w,h,-width/2,-height/2,width,height);
        }
        c.restore();
      }
    }
    if(look!=='original'){
      if(!plain)art.drawImage(c.canvas,x,y,w,h,0,0,w,h);
      grade(c,area,x,y,w,h,print?'paper':look);
    }
    if(fx.has('D')){
      c.globalCompositeOperation='difference';c.fillStyle='white';c.fillRect(x,y,w,h);
    }
    // All three operations use the clipped artwork, including when stacked.
    // Keep the app's menu, tools and even the cursor out of the optics.
    const snapshot=()=>{
      c.globalCompositeOperation='source-over';
      art.drawImage(c.canvas,x,y,w,h,0,0,w,h);
    };
    const angle=b*Math.PI/4;
    if(iris){
      snapshot();
      const radius=Math.hypot(w,h)/2+2,s=radius/Math.min(w,h)*2;
      c.save();c.translate(x+w/2,y+h/2);
      for(let j=0;j<8;j++){
        c.save();c.rotate(j*Math.PI/4+.25*Math.sin(angle));
        c.beginPath();c.moveTo(0,0);c.lineTo(radius,-1);c.lineTo(radius,radius+1);c.closePath();c.clip();
        if(j%2){c.rotate(Math.PI/4);c.scale(1,-1)}
        c.rotate(angle+.14*sound.bass);
        c.scale(s,s);c.drawImage(area,-w/2,-h/2);c.restore();
      }
      c.restore();
    }
    if(slit){
      snapshot();
      const n=Math.min(56,h);
      for(let j=0;j<n;j++){
        const top=Math.floor(j*h/n),height=Math.floor((j+1)*h/n)-top;
        const shift=Math.round(w*(.063+.12*sound.bass+.027*sound.beatPulse)*Math.sin(3*angle+j*.24)*Math.cos(angle+j*.11));
        c.drawImage(area,0,top,w,height,x+shift,y+top,w,height);
        if(shift)c.drawImage(area,0,top,w,height,x+shift-Math.sign(shift)*w,y+top,w,height);
      }
    }
    if(split){
      snapshot();
      art.save();art.globalCompositeOperation='multiply';art.fillStyle='#ff0000';art.fillRect(0,0,w,h);art.restore();
      c.globalCompositeOperation='multiply';c.fillStyle='#00ffff';c.fillRect(x,y,w,h);
      c.globalCompositeOperation='lighter';
      const offset=Math.min(w,h)*(.014+.046*sound.bass+.026*sound.beatPulse);
      c.drawImage(area,x+offset*Math.cos(angle),y+offset*Math.sin(angle));
    }
  });
}
