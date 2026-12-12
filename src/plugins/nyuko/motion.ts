import {mark} from './marks';
import type { RenderInput } from '../../types';
import { applyArtwork } from './artwork';
import { box, cursor, dot, label } from './desk';
import { ease, grotesk, imprint } from '../press/composition';
import { doll } from './raster';

type C = CanvasRenderingContext2D;
const {cos, sin, PI, floor} = Math;
const cream='#fff6d9', ice='#62beff', white='#ecedef', dim='#abadb6', bed='#242427', acid='#d6ff39';
const colors=['#ff8088','#f9cc71','#bda2fb','#83ccea','#79e7ad','#f892cf','#88a5ff','#f4f2bf'];
const names=['女雛.psd','Position','Scale','Rotation','Copy 03','Copy 02','Copy 01','Red Solid'];
const comps=['女雛_モーション','跳ね返り_修正','宇宙_ほんとに最終'];
const start=320, width=1250;
const step=(b:number,s:number,e:number)=>ease((b-s)/(e-s));
const num=(x:number)=>String(Math.floor(x)).padStart(2,'0');
const time=(b:number)=>'0:00:'+num(b*60/128)+':'+num((b*60/128%1)*24);
function segment(c:C,x:number,y:number,u:number,v:number,col:string,w=1){
  c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.lineWidth=w;c.strokeStyle=col;c.stroke();
}
function key(c:C,x:number,y:number,r:number,col:string) {
  c.beginPath(); c.moveTo(x-r,y); c.lineTo(x,y-r); c.lineTo(x+r,y); c.lineTo(x,y+r);
  c.closePath(); c.fillStyle=col; c.fill();
}
function title(c:C,x:number,y:number,t:string){
  label(c,t,x,y+17,11.5,white,500);
  box(c,x,y+29,c.measureText(t).width,1.3,'#d6d6d9');
}
function field(c:C,x:number,y:number,w:number,str:string) {
  box(c,x,y,w,23,'#141417',3);
  label(c,str,x+7,y+12,11.5,dim);
}

// The time ruler, transform readout and blue playhead all use the same beat.
export interface Composition {
  name:string;
  tracks:string[];
  swatch:string;
  length?:number;
}
const toolbar=[
  'M3 1L4 18L8 13L12 20L15 18L11 11L18 10Z',
  'M4 13L2 9Q2 7 4 8L7 11V4Q8 2 9 4V9V2Q10 0 12 2V9V3Q13 1 15 3V10V6Q17 4 18 6L17 15L14 19H8Z',
  'M12 12L19 19M2 8a6 6 0 1 0 12 0a6 6 0 1 0-12 0M5 8H11M8 5V11',
  'M4 6A8 8 0 1 1 3 14M4 1V7H10',
  'M2 5H14V16H2ZM14 9L19 6V15L14 12',
  'M2 10H18M10 2V18M10 2L8 4M10 2L12 4M2 10L4 8M2 10L4 12M10 6A4 4 0 1 0 10.1 6',
  'M2 3H18V17H2Z',
  'M2 18L6 5L17 2L14 13ZM3 17L9 10M10 7a2 2 0 1 0 .1 0',
  'M3 6V3H17V6M10 3V18M7 18H13',
  'M3 18L7 11L16 2Q21 0 18 5L10 14ZM7 11L10 14',
  'M1 14L12 2H16L19 5L7 18H5ZM7 8L13 12M7 18H18',
  'M1 18L8 11L11 12L9 7L15 2L19 6L14 11L17 15L11 13L3 19Z',
].map(d=>new Path2D(d));
function chrome(c:C,i:number,file?:Composition) {
  const name=file?.name??comps[i]!;
  const layers=file?.tracks??names;
  const txt=(s:string,x:number,y:number,col=dim,size=11.5,w=400)=>label(c,s,x,y,size,col,w);
  const path=(d:string,col=dim,w=1.1)=>{c.strokeStyle=col;c.lineWidth=w;c.stroke(new Path2D(d))};
  const search=(x:number,y:number,w:number)=>{
    field(c,x,y,w,'');c.save();c.translate(x+5,y+4);c.scale(.7,.7);
    c.strokeStyle=dim;c.lineWidth=1.6;c.stroke(toolbar[2]!);c.restore();
    txt('Search',x+25,y+12,'#89898f',11);
  };
  c.lineJoin='round';c.lineCap='round';
  box(c,0,0,1600,900,'#101011');box(c,0,0,1600,29,'#343437');
  ['#ff625b','#ffbc41','#60ca55'].forEach((col,k)=>dot(c,17+k*20,15,5.8,col));
  mark(c,5,89,15,16);
  label(c,(file?.name??'三月三日_最終_修正')+'.aep  *',800,15,12,white,450,'center');
  box(c,0,30,1600,31,bed);
  toolbar.forEach((p,j)=>{
    const x=14+27*j+6*floor(j/3);
    if(!j)box(c,x-6,32,26,26,'#141415',3);
    c.save();c.translate(x,37);c.scale(.82,.82);
    c.strokeStyle=j?dim:ice;c.lineWidth=1.45;c.stroke(p);
    if(!j){c.fillStyle=ice;c.fill(p);}
    c.restore();
    if(j%3===2)box(c,x+24,35,1,20,'#454548');
  });
  path('M378 40h10v10h-10zM380 45l2 2 4 -5');txt('Snapping',394,46);
  txt('Default',923,46,white);box(c,922,58,40,1,ice);
  ['Learn','Standard','Small Screen','Animation','Effects','Color','Library','»'].forEach((s,n)=>txt(s,[990,1041,1111,1204,1286,1343,1393,1441][n]!,46));
  search(1458,34,130);
  box(c,0,64,281,600,bed);box(c,285,64,996,600,bed);box(c,1285,64,315,600,bed);
  title(c,12,64,'Project');txt('≡',60,81);txt('Effect Controls',92,81);txt('×',263,81);
  title(c,300,64,'▣   Composition     '+name);txt('×',1258,81);
  box(c,320,104,928,522,'#000');
  txt('50%  ⌄       ◉     ▧     ▤       Full   ⌄       ▦      ◫      RGB    ⌄      +0.0',312,645);
  txt('Active Camera   ⌄         1 View   ⌄       ▣      ⬡',1024,645);
  box(c,11,106,92,56,file?.swatch??'#ff968e');
  if(!file)doll(c,57,107,.086);
  txt(name,114,115,white);txt('1920 × 1080  (1.00)',114,133);txt(time(file?.length??16)+',  24.00 fps',114,150);
  search(8,174,265);
  box(c,5,201,271,20,'#303033');txt('Name',26,211);txt('Type',177,211);txt('Size',243,211);
  const sources=file?[layers[0]!,layers[4]!,layers[5]!,layers[6]!]:['女雛.psd','扇子.ai','背景.ai','Red Solid 1'];
  const list=[name,'桃の節句','桃の節句 Layers',...sources,'Camera 1','Null 1','Adjustment Layer 1','Pre-comp 01','Solids'];
  list.forEach((s,j)=>{
    const y=232+j*20;
    if(!j)box(c,5,y-10,271,19,'#48484c');
    const x=j>2&&j<7?34:18;
    if(j===2||j===11){
      txt(j===2?'⌄':'›',7,y);
      path('M'+x+' '+(y+5)+'v-11h5l2 2h8v9z');
    }else{
      box(c,x,y-5,13,10,colors[j%8]!,1);
      box(c,x+2,y-3,9,6,'#393940');
      if(j<2)box(c,x+4,y-2,5,4,colors[j%8]!);
    }
    txt(s,x+20,y,j?dim:white,11.2);
    const kind=j<2||j===10?'Comp':j===2||j===11?'Folder':s.endsWith('.psd')?'PSD':s.endsWith('.ai')?'AI':j===7?'Camera':j===8?'Null':j===9?'Adjust.':'Solid';
    txt(kind,178,y,dim,10.8);
    if(j>2&&j<7)txt((j*27+1)+' K',242,y,dim,10.5);
    box(c,6,y+9,270,1,'#303033');
  });
  box(c,169,201,1,268,'#414145');box(c,235,201,1,268,'#414145');
  txt('◫      ▰      ◩       16 bpc                ×',13,646);
  title(c,1299,64,'Info');txt('Audio',1353,81);
  for(let j=0;j<2;j++){
    const y=112+j*27;
    txt(j?'Y   540.0':'X   960.0',1299,y+7);
    txt(j?'R':'L',1402,y+7);box(c,1418,y,163,14,'#141416');
  }
  txt('−60           −24           −12          0 dB',1419,165,dim,10);
  box(c,1286,178,314,2,'#131313');
  title(c,1299,180,'Preview');txt('≡',1356,197);
  txt('|◀          ◀          ▶          ▶|          ▣          ♪          ⟳',1310,230,white,12);
  txt('Shortcut',1299,263);field(c,1371,251,212,'Spacebar');txt('⌄',1562,261);
  txt('Range      Work Area       ⌄         Skip     0      ⌄',1299,291);
  box(c,1286,308,314,2,'#131313');
  title(c,1299,309,'Effects & Presets');txt('≡',1408,326);
  search(1295,345,293);
  ['Animation Presets','3D Channel','Audio','Blur & Sharpen','Channel','Color Correction','Distort','Expression Controls','Generate','Keying','Matte','Noise & Grain','Perspective','Simulation'].forEach((s,j)=>{
    const y=382+j*19.7;
    txt('›',1300,y,dim,14);path('M1312 '+(y+4)+'v-9h5l2 2h7v7z');txt(s,1333,y,'#c5c5cb',11.5);
  });
  box(c,0,668,1600,232,bed);
  title(c,12,668,i===2?'Render Queue':'▣   '+name);
  txt(i===2?name:'Render Queue',211,685);
  if(i===2)return;
  search(117,702,156);path('M284 707v14h20M286 719l6-4 5 2 6-9');
  box(c,316,700,1268,193,'#18181a');
  for(let j=0;j<65;j++){
    const x=start+j*width/64;
    box(c,x,723-(j%4?6:11),1,j%4?6:182,'#51515a');
    if(j%4===0&&j<64)txt(time(j*(file?.length??16)/64).slice(5),x+3,708,dim,10.5);
  }
  layers.forEach((s,j)=>{
    const y=738+j*21;
    if(j!==1&&j!==2&&j!==3){
      txt('◉     •    ▫    ›',10,y);box(c,80,y-5,10,10,colors[j]!);
      txt(String(j===0?1:j-2),98,y);txt(s,119,y,white);
      txt('◌   ◇    ◩',251,y);
      box(c,start+(j%4)*70,y-8,width-(j%4)*70,16,colors[j]!);
    }else{
      txt('‹  ◆  ›     ◴',60,y,ice);txt(s,128,y,dim);
    }
    box(c,0,y+10,1576,1,'#404043');
  });
}

let panels:HTMLCanvasElement | undefined, last='';
function base(c:C,i:number,b:number,a:RenderInput,file?:Composition){
  const id=file?.name??String(i);
  if(!panels || last!==id){
    panels??=document.createElement('canvas');
    panels.width=2000;panels.height=1125;
    const q=panels.getContext('2d')!;
    q.scale(1.25,1.25); chrome(q,i,file);last=id;
  }
  c.drawImage(panels,0,0,1600,900);
  for(let j=0;j<2;j++){
    const v=Math.min(1,.2+.35*(j?a.mid:a.bass)+.3*a.beatPulse+.23*sin(b*5+j));
    for(let k=0;k<22*v;k++) box(c,1418+7.4*k,112+j*27,6,14,k>18?'#ff4848':k>15?cream:'#58de84');
  }
  label(c,time(b),842,645,11.5,ice,450);
}
export function motionDesk(c:C,b:number,a:RenderInput,file:Composition,values:string[]) {
  base(c,0,b,a,file);
  const position=16*b/(file.length??16);
  readout(c,b,position);
  for(let j=0;j<3;j++){
    label(c,values[j]!,213,759+j*21,11.5,ice);
    for(let k=0;k<=(4<<j);k++){
      const beat=k*4/(1<<j);
      key(c,start+width*beat/16,759+j*21,6,beat<=position?ice:'#dddddf');
    }
  }
  head(c,position);
}
function head(c:C,b:number,top=716,bottom=896){
  const x=start+width*b/16;
  box(c,x,top,2,bottom-top,ice);key(c,x,top,10,ice);
}
function readout(c:C,b:number,position=b){
  label(c,time(b),12,714,15,ice,480);
  box(c,start,723,width*position/16,3,'#32dc7b');
}
function xy(b:number) {
  return {x:464+316*cos(b*PI/4),y:261+137*sin(b*PI/2)};
}
function dance(c:C,b:number,a:RenderInput) {
  const {x,y}=xy(b);
  const confetti=step(b,10,13)*(1-step(b,15,16));
  const size=.34+.05*a.beatPulse+.036*a.bass;
  c.save(); c.translate(320,104);
  box(c,0,0,928,522,'#fa3055');
  dot(c,464,261,222+30*a.bass,'#ffae6d');
  imprint(c,'03','900 440px '+grotesk,25,30,878,460,cream);
  const qty=2**Math.min(7,Math.floor(b/1.5));
  for(let k=Math.min(24,Math.floor(b*2));k>=0;k--){
    const p=xy(b-.124*k);
    const h=size*(1-.029*k);
    c.globalAlpha=1-.024*k;
    doll(c,p.x,p.y-315*h,h);
  }
  c.globalAlpha=1;
  applyArtwork(c,0,0,928,522);
  const rx=330*size, ry=315*size;
  for(let j=0;j<128;j++){
    const p=xy(j/16);
    if(Math.abs(p.x-x)<rx&&Math.abs(p.y-y)<ry)continue;
    if(j%4===0)key(c,p.x,p.y,7,'#222054');
    else dot(c,p.x,p.y,2,'#15143b');
  }
  c.lineWidth=1.8;c.strokeStyle=ice;c.strokeRect(x-rx,y-ry,2*rx,2*ry);
  for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
    box(c,x+rx*dx-4,y+ry*dy-4,8,8,ice);
  }
  c.restore();
  readout(c,b);
  label(c,Math.round(x*2)+', '+Math.round(y*2),216,759,11.5,ice);
  label(c,Math.round(size*100)+' %',216,780,11.5,ice);
  label(c,'0x + 0°',216,801,11.5,ice);
  for(let row=0;row<3;row++){
    const n=Math.max(1,qty/2**row);
    for(let j=0;j<=n;j++)key(c,start+width*j/n,759+row*21,6.5,j/n<=b/16?ice:'#eee');
  }
  head(c,b);
  if(b<5)cursor(c,start+width*b/16+9,775,b%1<.18);
  if(confetti>0)for(let k=0;k<150;k++){
    const t=(k*.618+b*.42)%1;
    const r=confetti*(5+39*t*t+6*a.high);
    key(c,330+(k*413)%1230-160*t,794-t*950,r,colors[k%8]!);
  }
}

// A speed curve in the panel, then a camera move into the same profile.
// Its successive depth slices inherit the shape of the dragged handle.
function graph(c:C,b:number,a:RenderInput){
  const wave=step(b,3,9), roll=step(b,6,11)*(1-step(b,14,16));
  const tick=b%2/2;
  const u=step(tick,.05+.2*wave,.95-.2*wave);
  box(c,320,104,928,522,'#262ab6');
  const x=384+800*(Math.floor(b/2)%2 ? 1-u :u);
  const rad=36+25*a.beatPulse;
  for(let k=0;k<12;k++){
    const off=(k*80+36*b)%960;
    if(off<928)segment(c,320+off,104,320+off,626,'#6167fa');
  }
  imprint(c,'F9','900 340px '+grotesk,541,171,488,369,cream);
  dot(c,x,365-153*sin(PI*u),rad,acid);
  applyArtwork(c,320,104,928,522);
  readout(c,b);
  const x0=316*(1-roll), span=1260+340*roll, y0=718-roll*718;
  box(c,x0,y0,span,900-y0,'#101025');
  const graphHeight=840-y0;
  const path=(s:number,depth:number)=>{
    const q=4*s+.27*depth+roll*(b*.33+.16*sin(5*depth+b+s*4));
    const p=q-Math.floor(q);
    const amp=Math.pow(Math.max(0,sin(PI*p)),2+22*wave);
    const terrain=1-roll*(.21+.17*sin(7*s+4*depth+b)+.13*cos(16*s-b));
    return 867-graphHeight*(amp*(.68+.23*a.bass)*(1-depth*.59)*terrain+depth*.64);
  };
  c.save();
  c.beginPath();c.rect(x0,y0,span,900-y0);c.clip();
  for(let j=0;j<=32;j++)segment(c,x0+span*j/32,y0,x0+span*j/32,900,'#353757');
  for(let j=1;j<20;j++)segment(c,x0,y0+j*46,x0+span,y0+j*46,'#353757');
  const count=Math.ceil(roll*46);
  for(let j=count;j>=0;j--){
    const d=j/46;
    const p=new Path2D();
    for(let k=0;k<=384;k++){
      const s=k/384;
      p.lineTo(x0+s*span,path(s,d));
    }
    c.strokeStyle=j===0?acid:'hsl('+(186+135*d+b*12)+',100%,68%)';
    c.lineWidth=j===0?4.5:2;c.stroke(p);
    p.lineTo(x0+span,905);p.lineTo(x0,905);
    c.fillStyle='#06072037';c.fill(p);
  }
  for(let k=0;k<=4;k++){
    const sx=x0+span*k/4;
    const sy=path(k/4,0);
    const end=sx+span*(.05+.068*wave);
    key(c,sx,sy,8,acid);
    if(k!==4){
      segment(c,sx,sy,end,sy,acid,1.8);
      dot(c,end,sy,6,acid);
      if(k===1&&b<8) cursor(c,end,sy,b>2);
    }
  }
  label(c,'Speed Graph',x0+19,y0+22,12,white);
  label(c,'Influence   '+Math.round(33+66*wave)+' %',x0+132,y0+22,12,acid,480);
  c.restore();
  head(c,b,y0+4);
}

function queue(c:C,b:number,a:RenderInput) {
  const done=b>=12, release=step(b,12,14);
  const percent=done?100:Math.min(99,Math.floor(100*(1-(1-b/7)**3)));
  const stopped=b>=5.5&&b<12;
  const left=stopped?1+Math.floor((b-5.5)**4*4):Math.max(1,Math.ceil(6-b));
  const eta=done?'Done':(left>60?Math.floor(left/60)+'m ':'')+(left%60)+'s remaining';
  const t=stopped?5.5:b;
  box(c,319,104,930,522,'#070626');
  box(c,9,706,1582,23,'#38383a');
  for(const [x,title,value] of [[20,'✓      Composition','✓      '+comps[2]],[336,'Status',done?'Done':'Rendering'],[512,'Elapsed',time(b)],[665,'Remaining',eta],[877,'Start','0:00:00:00'],[1026,'End','0:00:07:12']] as const){
    label(c,title,x,718,11.5,dim);label(c,value,x,744,12,white);
  }
  field(c,1304,732,134,done?'Render':'Stop');field(c,1448,732,131,'Pause');
  label(c,'⌄    Render Settings',44,777,12,dim);label(c,'Best Settings',174,777,12,ice);
  label(c,'⌄    Output Module',44,804,12,dim);label(c,'Lossless',174,804,12,ice);
  label(c,'Output To',402,804,12,dim);label(c,'宇宙_完成.mov',474,804,12,ice);
  box(c,25,846,1550,11,'#101018',3);
  box(c,25,846,1550*percent/100,11,done?acid:ice,3);
  c.save();
  const z=1+.75*release;
  c.translate(784+16*release,365+85*release); c.scale(z,z);
  c.beginPath();c.rect(-464,-261,928,522);c.clip();
  box(c,-464,-261,928,522,'#0a0726');
  for(let k=0;k<580;k++){
    const r=((k*.741413+t*.18)%1)**2;
    const angle=k*2.4+t*.053;
    const dx=cos(angle)*670,dy=sin(angle)*670;
    const tip=r*(1+.47*release+.08*a.bass*release);
    segment(c,dx*r,dy*r,dx*tip+1.8,dy*tip,colors[k%8]!,1+1.6*r);
  }
  if(!done){
    const offset=stopped ? 2*sin(12*b) : 0;
    imprint(c,percent+'%','900 280px '+grotesk,-315+offset,-141,630,207,cream);
    label(c,eta,0,145,40,stopped?'#ff547a':ice,500,'center');
  } else {
    for(let k=36;k>=0;k--){
      const angle=k*PI/11+b;
      const r=(33+k*15)*release;
      const scale=.055+.009*k;
      c.save();c.translate(r*cos(angle),r*sin(angle));c.rotate(angle+PI/2);
      doll(c,0,-315*scale,scale);c.restore();
    }
    dot(c,0,0,144+15*a.beatPulse,'#ff304f');
    imprint(c,'完了','900 166px "Hiragino Sans", sans-serif',-109,-57,218,111,cream);
  }
  applyArtwork(c,-464,-261,928,522);
  c.restore();
  if(stopped)cursor(c,1331+Math.sin(b*12)*5,744+Math.sin(b*16)*3);
}

export function motion(c:C,i:number,b:number,a:RenderInput):void{
  c.save();
  base(c,i,b,a);
  if(i===0)dance(c,b,a); else if(i===1)graph(c,b,a); else queue(c,b,a);
  c.restore();
}
