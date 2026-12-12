import {setArtworkFilter} from '../plugins/nyuko/artwork';
import {risograph} from './riso';
import type {RenderInput} from '../types';

export const effects=[['U','リソ'],['A','低音ズーム'],['S','ミラー'],['D','色反転'],['G','四分割']] as const;
export const inks=[['Y','自動'],['J','蛍光ピンク'],['K','青'],['I','見当合わせ'],['N','版ずれ']] as const;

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
export function setFilters(stage:CanvasRenderingContext2D,rack:Rack,sound:RenderInput,b:number,printed:boolean,live:boolean){
  const fx=rack.active;
  // The press originals already have two plates. Send their ink controls
  // to the originals directly; never screen a halftone a second time.
  const print=fx.has('U')&&!printed;
  const zoom=1+(live ? .03*sound.bass+.009*sound.mid : 0)
    +(fx.has('A') ? .22*sound.bass+.12*sound.beatPulse : 0);
  const n=fx.has('G')?2:1;
  if(!print&&zoom===1&&n===1&&!fx.has('D')&&!fx.has('S'))return setArtworkFilter(stage,undefined);
  setArtworkFilter(stage,(c,x,y,w,h)=>{
    if(area.width!==w||area.height!==h){area.width=w;area.height=h}
    art.drawImage(c.canvas,x,y,w,h,0,0,w,h);
    const image=print?risograph(area,rack.pass,b,sound.bass):area;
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
    if(fx.has('D')){
      c.globalCompositeOperation='difference';c.fillStyle='white';c.fillRect(x,y,w,h);
    }
  });
}
