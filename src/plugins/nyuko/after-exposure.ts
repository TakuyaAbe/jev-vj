import type {RenderInput} from '../../types';
import {TAU,box,dot,ramp,type,grotesk,type C} from './print-tools';

export const exposureNames=['藍の等高線','六時の密着焼き','薄氷の蛇腹','虹彩の検査','三色分解',
  '夜光虫','糸の走査','廻るネガ','百葉箱','春の検印'] as const;
export const exposureLooks=['Cyan Relief','Proof Sheet','Ice Bellows','Split Diopter','Trichrome',
  'Noctiluca','Filament','Film Gate','Venetian','Rubber Stamp'] as const;
const {sin,cos,PI,round,ceil,min,max,floor}=Math;
function surface(w:number,h:number){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  return el.getContext('2d',{willReadFrequently:true})!;
}
let scan:C|undefined,print:C|undefined,screen:C|undefined;
const tints=[
  ['#05111b','#435a6f','#b5dfe7'],['#191220','#d1654a','#fff2d3'],
  ['#10072a','#456883','#c5fffd'],['#091e23','#ad4728','#ffcca6'],
  ['#0c1627','#766aaa','#ffdcfe'],['#090324','#2f1372','#00fdb8'],
  ['#140b1b','#ff4f76','#fffabc'],['#1d151a','#53735c','#f4e4c8'],
  ['#0e1118','#727876','#edebe0'],['#171316','#d82f1a','#fff4c2'],
];
function sample(g:C,w:number,h:number){
  if(!scan||scan.canvas.width!==w||scan.canvas.height!==h)scan=surface(w,h);
  scan.drawImage(g.canvas,0,0,w,h);
  return scan.getImageData(0,0,w,h).data;
}
function luminance(p:Uint8ClampedArray,j:number){
  return (p[j]!+2*p[j+1]!+p[j+2]!)/1020;
}
const cols=56,rows=20;
const field=new Float32Array(cols*rows),ridge=new Float32Array(cols);
function relief(c:C,negative:C,t:number,breath:number,kick:number){
  const {width:w,height:h}=negative.canvas;
  const pixels=sample(negative,cols,rows);
  const unit=min(w/990,h/595);
  // Low-pass the plate in both directions. Fine grain in a camera frame
  // should not turn every knot in the long contour into a separate peak.
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
    let l=0;
    for(let y=-1;y<=1;y++)for(let x=-2;x<=2;x++){
      const at=max(0,min(rows-1,j+y))*cols+max(0,min(cols-1,k+x));
      l+=(3-Math.abs(x))*(2-Math.abs(y))*luminance(pixels,at*4);
    }
    field[j*cols+k]=l/36;
  }
  box(c,0,0,w,h,'#021429d4');
  c.lineCap='round';c.lineJoin='round';
  const pitch=w/(cols-1),strength=.34+.46*breath+.13*kick;
  // The thick tracing interpolates through the same rows as the fine
  // lines. Its registration points sit on the actual quadratic curve.
  for(let pass=0;pass<=rows;pass++){
    const tracing=pass===rows;
    const row=tracing?9.5+4.5*sin(t*2):pass;
    const j=floor(row),blend=row-j;
    c.beginPath();
    for(let k=0;k<cols;k++){
      const lo=field[j*cols+k]!,hi=field[min(rows-1,j+1)*cols+k]!;
      // Bound highlights so even a light source keeps the moving trace in frame.
      const depth=.25*Math.tanh(4*(lo+(hi-lo)*blend-.28));
      const y=h*((row+.5)/rows-depth*strength);
      ridge[k]=y;
      if(!k)c.moveTo(0,y);
      else c.quadraticCurveTo((k-1)*pitch,ridge[k-1]!, (k-.5)*pitch,(ridge[k-1]!+y)/2);
    }
    c.lineTo(w,ridge[cols-1]!);
    if(tracing){
      c.strokeStyle='#03182e';c.lineWidth=unit*(15+7*kick);c.stroke();
      c.strokeStyle='#f8ead4';c.lineWidth=unit*(7+4*kick);c.stroke();
      for(let k=4;k<cols-1;k+=8){
        const y=(ridge[k-1]!+6*ridge[k]!+ridge[k+1]!)/8;
        const r=unit*(8+5*kick);
        dot(c,k*pitch,y,r+3*unit,'#071931');
        dot(c,k*pitch,y,r,'#ff4e32');
      }
    }else{
      c.strokeStyle=j%4?'#65b6d9':'#c0f1fc';
      c.lineWidth=unit*((j%4?2.15:4.4)+kick*1.4);
      c.stroke();
    }
  }
}
// Apply the current file's own dynamic curve to a fresh, unmodified
// exposure. No feedback, even when a live capture is held and resumed.
export function filmCurve(tables:readonly Uint8ClampedArray[],i:number,p:number,b:number){
  const colors=tints[i]!.map(s=>parseInt(s.slice(1),16));
  const offset=.16*sin(TAU*b/64)-.17*(p-.4);
  for(let j=0;j<256;j++){
    let v=j/255;
    if(i===9)v=v<.52+offset?.03:.98;
    else if(i===5)v=.5-.5*cos((2.6+p*2)*PI*v+b*PI/8);
    else v=min(1,max(0,(v-.48)*(1+.64*p)+.48-offset));
    const low=v<.5?0:1,x=2*v-low;
    for(let n=0;n<3;n++){
      const shift=16-n*8;
      const first=(colors[low]!>>shift)&255,last=(colors[low+1]!>>shift)&255;
      tables[n]![j]=first+(last-first)*x;
    }
  }
}
export function exposeEdition(negative:C,i:number,b:number,a:RenderInput){
  const original=negative.canvas;
  const {width:w,height:h}=original;
  // Source pixels are developed on the CPU. Keep the many translucent
  // exposures and line passes on a separate, composited surface.
  if(!print||print.canvas.width!==w||print.canvas.height!==h){
    const el=document.createElement('canvas');el.width=w;el.height=h;
    print=el.getContext('2d',{alpha:false})!;
  }
  const c=print;
  c.drawImage(original,0,0);
  const t=TAU*b/64,breath=(1-cos(t))*.5,kick=a.beatPulse*.6+.4*a.bass;
  const movement=floor(b/16);
  c.save();
  if(i===0)relief(c,negative,t,breath,kick);
  else if(i===6){
    const n=84,m=48,pixels=sample(negative,n,m);
    box(c,0,0,w,h,'#100815');
    for(let row=1;row<m;row++){
      c.beginPath();
      for(let col=0;col<n;col++){
        const x=col*w/(n-1),y=row*h/m,j=(row*n+col)*4;
        const d=(luminance(pixels,j-4)+2*luminance(pixels,j)+luminance(pixels,Math.min(pixels.length-4,j+4)))/4;
        const z=(d-.25)*h*(.11+.27*breath+.042*kick);
        const strand=sin(col*.9+4*t+row*.14);
        const tip=y-z*(.36+.5*strand);
        c.moveTo(x,y);c.lineTo(x+z*.45*cos(3*t),tip);
      }
      const flare=(row+floor(2*b))%9===0;
      c.lineWidth=flare?5.6:2.6+kick;
      c.strokeStyle=flare?'#fffbc1':['#ff9145','#ff4786','#ffb8a7'][(row+movement)%3]!;
      c.stroke();
    }
  }else if(i===1){
    box(c,0,0,w,h,'#141216');
    const each=[2,3,4,3][movement]!,sw=w/each,sh=h/each,g=min(sw,sh)*.036;
    const lead=floor(b*2)%(each*each);
    for(let j=0;j<each*each;j++){
      const x=sw*(j%each),y=sh*floor(j/each);
      c.globalAlpha=j===lead?1:.32+.19*cos(j*.76-t*8);
      c.drawImage(original,x+g,y+g,sw-2*g,sh-2*g);
      if(j===lead){c.strokeStyle='#ff5839';c.lineWidth=2+3*kick;c.strokeRect(x+g*.46,y+g*.46,sw-g,sh-g)}
      c.globalAlpha=1;
      c.font='bold 10px monospace';c.fillStyle='#e9cf79';c.fillText('0'+(j+1),x+g+6,y+g+14);
    }
    if(b>48){
      const z=ramp(b,48,57),scale=(1+2*z)/3;
      const x=(w-sw)*(1-z),y=(h-sh)*(1-z);
      c.drawImage(original,x,y,w*scale,h*scale);
      c.strokeStyle='#ff5839';c.lineWidth=3;c.strokeRect(x,y,w*scale,h*scale);
    }
  }else if(i===2){
    const n=12+movement*8;
    for(let j=0;j<n;j++){
      const start=round(w*j/n),end=round(w*(j+1)/n);
      if(end===start)continue;
      const z=1.15+breath*.75+.14*sin(j*.56+t*8)+kick*.11;
      const sx=start*(1-.14*breath)+w*.064*breath*(1+cos(6*t+j*.81));
      const sw=min(w-sx,(end-start)/z);
      const sy=(h-h/z)*(.5+.49*sin(5*t+j*.5));
      c.drawImage(original,sx,sy,sw,h/z,start,0,end-start,h);
      box(c,start,0,1,h,'#b4feff99');
    }
  }else if(i===3){
    const x=w*(.5+.22*sin(2*t)),y=h*(.5+.16*cos(3*t));
    for(let j=11;j>=0;j--){
      const r=(j+1)*min(w,h)*(.04+.022*breath+.005*kick);
      const mag=1.02+(12-j)*.123+.074*sin(5*t+j);
      c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();
      c.translate(x,y);c.rotate((12-j)*sin(t*2)*.125);
      c.scale(mag,mag);c.drawImage(original,-x,-y);c.restore();
      c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=j===3?'#e5e08e':'#eaeeff70';c.lineWidth=1;c.stroke();
    }
  }else if(i===4){
    if(!screen||screen.canvas.width!==w||screen.canvas.height!==h)screen=surface(w,h);
    box(c,0,0,w,h,'#03060b');c.globalCompositeOperation='lighter';
    for(let j=0;j<3;j++){
      screen.drawImage(original,0,0);screen.save();
      screen.globalCompositeOperation='multiply';
      box(screen,0,0,w,h,['#ff0000','#00ff00','#0000ff'][j]!);screen.restore();
      const offset=(j-1)*w*(.037+.095*breath+.03*kick);
      c.drawImage(screen.canvas,offset*cos(t*3),offset*sin(t*4));
    }
  }else if(i===5){
    c.globalCompositeOperation='screen';c.globalAlpha=.22;
    for(let j=1;j<=6;j++){
      const z=j*(.006+.04*breath+.008*kick);
      c.drawImage(original,-w*z/2,-h*z/2,w*(1+z),h*(1+z));
    }
  }else if(i===7){
    box(c,0,0,w,h,'#0c1012');
    c.translate(w/2,h/2);
    const z=b/8%1;
    for(let j=0;j<9;j++){
      const scale=2**((z-j)*.64);
      c.save();c.rotate((j-z)*(.14+.29*cos(t*3)+.04*kick));
      c.scale(scale,scale);box(c,-w*.51,-h*.52,w*1.02,h*1.04,'#0c1012');
      c.drawImage(original,-w*.49,-h*.46,w*.98,h*.92);
      for(let n=-9;n<=9;n++)for(const sign of [-1,1])box(c,w*.05*n,sign*h*.485-3,w*.019,6,'#ffe696');
      c.restore();
    }
  }else if(i===8){
    const n=23;
    box(c,0,0,w,h,'#0b1012');
    for(let j=0;j<n;j++){
      const y=h*j/n,sw=h/n,angle=j*.46+6*t;
      const height=max(.5,sw*(.64+.35*cos(angle)));
      const shift=w*.21*(.17+breath+kick*.2)*sin(t*4+j*.23);
      c.drawImage(original,0,y,w,sw,shift,y,w,height);
      if(j%5===movement)box(c,0,y,w,1.5,'#fd6556');
    }
  }else{
    const p=ramp(b,1,25)-ramp(b,42,62);
    const size=ceil(10+16*p+6*kick);
    const mx=ceil(w/size),my=ceil(h/size);
    const data=sample(negative,mx,my);
    box(c,0,0,w,h,'#1a1012');
    c.textAlign='center';c.textBaseline='middle';c.font='900 '+size+'px '+grotesk;
    for(let y=0;y<my;y++)for(let x=0;x<mx;x++){
      const l=luminance(data,(y*mx+x)*4);
      if(l<.16)continue;
      c.fillStyle=l>.62?'#ffdd9e':'#f53f28';
      c.fillText('0303/'[(x+2*y+floor(b/2))%5]!,size*(x+.5),size*(y+.5));
    }
    c.globalCompositeOperation='difference';
    type(c,'03',w*.18,h*.06,w*.64,h*.88,'#ee4810',grotesk,950);
  }
  c.restore();
  return c.canvas;
}
