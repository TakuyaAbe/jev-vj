import type {RenderInput} from '../../types';
import {box,cursor,dot,ramp,type C} from './print-tools';

// Drawn at 1000 units/em. The uprights of m, i and n share a 170-unit stem.
const m=new Path2D('M0 0V-560H161V-498C182-548 220-572 279-572C335-572 378-546 396-491C425-550 464-572 527-572C619-572 666-515 666-405V0H496V-382C496-418 484-435 459-435C432-435 418-414 418-369V0H248V-382C248-418 236-435 211-435C184-435 170-414 170-369V0Z');
const i=new Path2D('M0 0V-560H170V0Z');
const tittle=new Path2D('M0-604V-748H170V-604Z');
const n=new Path2D('M0 0V-560H161V-496C185-547 225-572 282-572C371-572 418-515 418-405V0H248V-382C248-418 236-435 211-435C184-435 170-414 170-369V0Z');
const a=new Path2D('M10-378C10-515 76-572 222-572C358-572 418-519 418-397V-90Q418-25 430 0H265L256-56Q222 12 132 12C44 12 0-39 0-151C0-260 44-299 164-328C233-345 252-361 252-404Q252-461 213-461Q169-461 169-389V-378ZM252-278Q240-265 205-250C177-237 166-217 166-171Q166-107 204-107Q252-107 252-203Z');
const o=new Path2D('M227-572C390-572 454-491 454-280C454-69 390 12 227 12C64 12 0-69 0-280C0-491 64-572 227-572Z');
const letters=[m,i,n,a,m,i,m,o,n],widths=[666,170,418,430,666,170,666,454,418];
const pairs=[-40,-40,-57,-46,-40,-40,-58,-58];
const ink='#101012',paper='#f1efe7',blue='#2878ff';

export function kernWordState(beat:number){
  const b=(beat%16+16)%16, pair=Math.min(7,Math.floor(b));
  const release=ramp(b,14.7,15.7);
  const values=pairs.map((tight,j)=>{
    const pull=ramp(b,j+.12,j+.45)*1.07-ramp(b,j+.45,j+.72)*.07;
    return 95+(tight-95)*pull*(1-release);
  });
  const edit=ramp(b,.65,1.65)-ramp(b,11.1,12.2);
  const detail=ramp(b,7.7,8.8)-ramp(b,10.95,12);
  const percent=100+140*edit+335*detail+27*(ramp(b,11.2,12)-release);
  return {kerning:Math.round(values[pair]!),zoom:Math.round(percent),outline:b>=8 && b<10,
    scale:.206*percent/100,values,pair,edit,detail,b};
}

// Pull both sides of the counter apart with the direct selection tool.
function counter(c:C,spread:number,scale:number,handles:boolean,background:string){
  const x=227,y=-280,w=53+spread,h=170,dx=w*.84,dy=h*.82;
  c.beginPath();
  c.moveTo(x,y-h);
  c.bezierCurveTo(x+dx,y-h,x+w,y-dy,x+w,y);
  c.bezierCurveTo(x+w,y+dy,x+dx,y+h,x,y+h);
  c.bezierCurveTo(x-dx,y+h,x-w,y+dy,x-w,y);
  c.bezierCurveTo(x-w,y-dy,x-dx,y-h,x,y-h);
  if(!handles){c.fillStyle=background;c.fill();return}
  c.stroke();
  const px=1/scale;
  for(const sign of [-1,1]){
    const side=x+w*sign,cap=y+h*sign;
    box(c,side-.75*px,y-dy,1.5*px,2*dy,blue);
    box(c,x-dx,cap-.75*px,2*dx,1.5*px,blue);
    for(const end of [-1,1]){
      dot(c,side,y+dy*end,3.5*px,blue);
      dot(c,x+dx*end,cap,3.5*px,blue);
    }
    box(c,side-5*px,y-5*px,10*px,10*px,blue);
    box(c,x-5*px,cap-5*px,10*px,10*px,blue);
    box(c,x-3*px,cap-3*px,6*px,6*px,paper);
  }
  c.save();c.translate(x+w,y);c.scale(.72*px,.72*px);cursor(c,0,0,true);c.restore();
}

export function kernWord(c:C,beat:number,audio:RenderInput):void{
  const {b,values,pair,edit,detail,scale,outline}=kernWordState(beat);
  const xs=[0];
  values.forEach((value,j)=>xs.push(xs[j]!+widths[j]!+76+value));
  const width=xs[8]!+widths[8]!;
  const gap=(j:number)=>(xs[j]!+widths[j]!+xs[j+1]!)/2;
  const caret=gap(pair);
  const focus=caret+(gap(Math.min(pair+1,7))-caret)*ramp(b%1,.65,1);
  const target=width/2+(focus-width/2)*edit*.76;
  const center=target+(xs[7]!+227-target)*detail;
  const start=624-center*scale,base=372+(322-42*detail)*scale;
  const spread=(ramp(b,8.65,9.4)-ramp(b,10.1,10.85))*(84+42*audio.bass);
  c.save();c.beginPath();c.rect(0,0,1248,744);c.clip();
  box(c,0,0,1248,744,outline?paper:ink);
  if(b<12){
    for(const y of [-560,0])box(c,0,base+scale*y,1248,1.5,outline?'#1e87ac99':'#65e0fe99');
  }
  const selected=b>=14&&b<15.8;
  c.translate(start,base);c.scale(scale,scale);
  if(selected)box(c,-18,-792,width+36,896,blue);
  c.lineWidth=2.3/scale;
  c.fillStyle=paper;
  letters.forEach((glyph,j)=>{
    c.save();c.translate(xs[j]!,0);
    c.strokeStyle=glyph===o?blue:ink;
    if(outline)c.stroke(glyph);
    else c.fill(glyph,'evenodd');
    if(glyph===i){
      // The nearest dot jumps when a pair locks; the final setting is still.
      if(pair===j||pair+1===j)c.translate(0,-110*audio.beatPulse*audio.bass);
      if(outline)c.stroke(tittle);else c.fill(tittle);
    }
    if(glyph===o)counter(c,spread,scale,outline,selected?blue:ink);
    c.restore();
  });
  if(b<8){
    const weight=(2.5+3*audio.beatPulse)/scale;
    box(c,caret-weight/2,-788,weight,878,blue);
    for(const y of [-788,90])box(c,caret-8/scale,y,16/scale,2/scale,blue);
  }
  c.restore();
}
