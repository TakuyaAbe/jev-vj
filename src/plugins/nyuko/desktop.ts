import {mark} from './marks';
import { box, cursor, dot, label } from './desk';
import { ease } from '../press/composition';
import { doll } from './portrait';
import { applyArtwork } from './artwork';
import type { RenderInput } from '../../types';

type C=CanvasRenderingContext2D;
const {sin,cos,PI}=Math;
const move=(v:number,l:number,r:number)=>ease((v-l)/(r-l));
const ink='#151635', white='#fffaf2';
const skyColors=['#050612','#141226','#442138','#932537','#ea513b'];
function gradient(c:C,y0:number,y1:number,colors:string[]) {
  const g=c.createLinearGradient(0,y0,0,y1);
  colors.forEach((color,k)=>g.addColorStop(k/(colors.length-1),color));
  return g;
}
function shape(c:C,path:string,color:string|CanvasGradient) {
  c.fillStyle=color; c.fill(new Path2D(path));
}
function card(c:C,x:number,y:number,w:number,h:number,r:number,fill:string) {
  c.save(); c.shadowColor='#1000214a'; c.shadowBlur=22; c.shadowOffsetY=9;
  box(c,x,y,w,h,fill,r); c.restore();
}
function sheet(w:number,h:number) {
  const el=document.createElement('canvas');
  el.width=w; el.height=h;
  return el;
}
let landscape:HTMLCanvasElement | undefined;
// A print made for the fake desktop. Each contour is a second impression of
// the same mountain, stepped further towards the viewer.
function wallpaper() {
  if (landscape) return landscape;
  landscape=sheet(1920,1080);
  const c=landscape.getContext('2d')!;
  c.scale(1.2,1.2);
  c.fillStyle=gradient(c,0,667,skyColors); c.fillRect(0,0,1600,900);
  const glow=c.createRadialGradient(765,411,140,765,411,692);
  glow.addColorStop(0,'#e9563261'); glow.addColorStop(1,'#f952a900');
  c.fillStyle=glow; c.fillRect(0,0,1600,700);
  dot(c,765,419,264,'#ff3e21');
  c.save(); c.clip();
  c.fillStyle=gradient(c,154,615,['#ffb985','#ff5136','#a21836']); c.fillRect(490,145,542,553);
  for(let k=0;k<42;k++) box(c,493,344+k*8,540,k*.105,'#f95b50b3');
  c.restore();
  for (const [d,colors] of [
    ['M0 277 C342 251 405 550 854 499 S1278 241 1600 320', ['#a12c34','#4c1528','#2b1825']],
    ['M0 524 C392 449 402 704 984 489 S1395 311 1600 278', ['#79162a','#490c28','#1a1023']],
    ['M0 309 C235 359 519 665 895 621 S1445 349 1600 367', ['#59162d','#35162a','#130f23']],
    ['M0 424 C522 613 635 962 1301 538 Q1484 414 1600 441', ['#24204c','#161637','#0d101e']],
    ['M0 648 C396 474 709 944 1232 745 S1459 622 1600 571', ['#202c65','#11173c','#0b101c']],
    ['M0 687 C386 549 864 1087 1600 662', ['#12172a','#0b0e16','#04050b']],
  ] as const) {
    const path=new Path2D(d);
    shape(c,d+' L1600 940H0Z',gradient(c,302,912,[...colors]));
    for(let j=0;j<32;j++){
      c.save(); c.translate(0,j*(3+j*.11));
      c.strokeStyle=j===0?'#ffdfaf88':'#ff9d911c'; c.lineWidth=j? .78:2;
      c.stroke(path); c.restore();
    }
  }
  // Seeded grain stays fixed when the beat moves the foreground.
  const grain=sheet(192,180), g=grain.getContext('2d')!, px=g.createImageData(192,180);
  let seed=303;
  for(let i=0;i<px.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    px.data[i]=px.data[i+1]=px.data[i+2]=seed&256?0:255; px.data[i+3]=seed>>>28;
  }
  g.putImageData(px,0,0); c.resetTransform();
  c.fillStyle=c.createPattern(grain,'repeat')!; c.fillRect(0,0,1920,1080);
  return landscape;
}

const petals=new Path2D('M0 0 Q-17 -18 -4 -28 L0 -24 L3 -28 Q15 -17 0 0');
function spring(c:C,b:number,treble=0) {
  for(let j=0;j<63;j++){
    const t=(b/32+j*.193)%1;
    const y=-22+968*t,x=(j*367+208*sin(7*t+j)+1700+340*t)%1700-50;
    c.save(); c.translate(x,y); c.rotate(j+5.6*t+treble*sin(j)*.65);
    const scale=(.16+(j%9)*.073)*(1+treble);
    c.scale(scale,scale*cos(15*t+j)); c.fillStyle=j%2?'#fff1d6da':'#ffcee5cd'; c.fill(petals);
    c.restore();
  }
}
let blueFolder:HTMLCanvasElement | undefined;
function folder(c:C,x:number,y:number,w:number) {
  if(!blueFolder){
    blueFolder=sheet(180,150);
    const g=blueFolder.getContext('2d')!;
    shape(g,'M0 132 V18 Q0 5 13 5 H64 L82 19 H167 Q180 19 180 32 V132Z','#1e85dd');
    box(g,6,26,168,60,'#fff',6);
    g.beginPath(); g.roundRect(0,34,180,113,11);
    g.fillStyle=gradient(g,34,147,['#cdf5ff','#6bd3ff','#2bb4ff','#2097f6']); g.fill();
    box(g,11,34,158,2,'#fff');
  }
  c.drawImage(blueFolder,x-w/2,y-w*.42,w,w*.84);
}
const menuHeight=26;
const menus=[
  {name:'Scene',x:123}, {name:'Audio',x:179},
  {name:'View',x:230}, {name:'Help',x:276},
] as const;
const fileX=1536;
const fileY=(i:number)=>73+i*100;
const files=['卒業制作_最終','女雛.psd','全員が編集中.fig','ほんとに最終.aep','入稿前夜.mov'];
function file(c:C,j:number,x:number,y:number) {
  c.save(); c.translate(x,y); c.scale(.66,.66);
  fileIcon(c,j); c.restore();
}
function fileIcon(c:C,j:number) {
  if(j===0) folder(c,0,0,74);
  else {
    box(c,-29,-35,58,70,white,5);
    if(j===1) doll(c,0,-31,.086);
    else if(j===4){
      box(c,-26,-27,52,54,ink,2); dot(c,0,0,20,'#f05261');
      shape(c,'M-6 -11 l18 11 -18 11Z','white');
    } else {
      box(c,-25,-29,50,45,j===2?'#1a1a23':'#05034b',3);
      mark(c,j===2?4:5,0,-6,25);
      label(c,j===2?'FIG':'AEP',0,25,13,ink,750,'center');
    }
  }
}
export const apps=['Files','Pixels','Paths','Layout','Interface','Motion','Model','Print','Call','Type','Generate','Develop','MacVJ','Trash'];
const dockY=857, pitch=54, divider=12, iconSize=42;
const dockWidth=(apps.length-1)*pitch+divider+68;
const dockLeft=(1600-dockWidth)/2;
const dockX=(i:number)=>dockLeft+34+i*pitch+(i>=12?divider:0);

// Logical pixels in the 1600 × 900 program. Keep the pointer, animation
// endpoints and the drawn controls on the same grid.
export function desktopHit(x:number,y:number){
  const hovered=y>=dockY-38&&y<=dockY+32?apps.findIndex((_,i)=>Math.abs(x-dockX(i))<pitch/2):-1;
  const selected=files.findIndex((_,i)=>{
    const dy=y-fileY(i);
    return dy>=-29&&dy<=50&&Math.abs(x-fileX)<(dy>29?57:30);
  });
  const menu=y>=0&&y<menuHeight&&x>=0&&x<302
    ? menus.find(({x:cx},i)=>x<(cx+(menus[i+1]?.x??330))/2)?.name
    : undefined;
  return {hovered,selected,menu};
}
function icon(c:C,j:number) {
  const base=['#143a5e','#062849','#47281c','#4c1731','#183930','#281d4f','#3c302b','#4a173a','#223828','#30302c','#521d23','#0c304a','#ed3342','#e5ebf5'][j]!;
  box(c,-34,-34,68,68,base,16);
  c.lineWidth=1.2;c.strokeStyle='#ffffff20';c.stroke();
  if(j<12)mark(c,j,0,0,43);
  else if(j===12) {
    dot(c,0,0,25,white); shape(c,'M-7 -13L14 0L-7 13Z',base);
  } else if(j===13){
    shape(c,'M-21 -16 L-15 25H15L21 -16Z','#65718a');
    box(c,-24,-21,48,4,ink,2); box(c,-7,-25,14,4,ink,1);
    for(let k=-1;k<=1;k++) box(c,8*k-1,-11,2,30,'#dae8f9');
  }
}
function dock(c:C,b:number,hover:number) {
  const top=dockY-31;
  c.save();c.shadowColor='#06031155';c.shadowBlur=12;c.shadowOffsetY=3;
  box(c,dockLeft,top,dockWidth,64,'#202029cc',18);c.restore();
  c.strokeStyle='#fffdff46'; c.lineWidth=1; c.stroke();
  box(c,(dockX(11)+dockX(12))/2,top+10,1,44,'#ffffff45');
  for(let j=0;j<apps.length;j++){
    const active=hover===j, x=dockX(j);
    const scale=iconSize/68*(active?1.18:1);
    c.save();c.translate(x,dockY-(active?7:0));c.scale(scale,scale);
    icon(c,j);c.restore();
    if(active){
      const w=apps[j]!.length*6.5+23;
      box(c,x-w/2,top-34,w,24,'#20202af2',7);
      label(c,apps[j]!,x,top-21,12,white,500,'center');
    }
  }
  dot(c,dockX(0),dockY+27,1.9,white);
  dot(c,dockX(12),dockY+27,1.6+.7*Math.exp(-5*(b%1)),white);
}

type AudioBands=Pick<RenderInput,'sub'|'bass'|'mid'|'high'>;
export function home(c:C,b:number,hover=-1,selected=-1,levels?:AudioBands) {
  const bloom=levels?(.06*levels.sub+.07*levels.bass):0;
  // Only the mountains breathe. Dock and file hit targets stay in place.
  c.drawImage(wallpaper(),-765*bloom,-418*bloom,1600*(1+bloom),900*(1+bloom));
  spring(c,b,levels?.high);
  applyArtwork(c,0,menuHeight,1600,900-menuHeight);
  box(c,0,0,1600,menuHeight,'#100c235c');
  // Peach blossom in the system menu.
  c.save(); c.translate(21,13);c.scale(.76,.76);
  for(let j=0;j<5;j++){c.rotate(PI*.4); dot(c,0,-6,4.5,white);}
  dot(c,0,0,3,'#503269'); c.restore();
  label(c,'MacVJ',44,13.5,12.5,white,600);
  for(const {name,x} of menus)label(c,name,x,13.5,12,white,400,'center');
  for(let j=0;j<14;j++) {
    const band=levels?(j<3?levels.sub:j<7?levels.bass:j<11?levels.mid:levels.high):0;
    const h=levels?3+band*(14+6*Math.abs(sin(j*.39+b*1.12))):4+13*Math.abs(sin(j*.39+b*1.12))*Math.exp(-.75*(b%1));
    box(c,1404+j*4,13-.35*h,2,.7*h,'#ffe6d8',1);
  }
  label(c,'Mar 3     7:03 PM',1580,13.5,12,white,440,'right');
  files.forEach((name,j)=>{
    const y=fileY(j);
    if(selected===j) box(c,fileX-30,y-29,60,58,'#16131d65',7);
    file(c,j,fileX,y);
    c.save(); c.shadowColor='#090712ed';c.shadowBlur=3;c.shadowOffsetY=1;
    if(selected===j) box(c,fileX-56,y+31,112,18,'#166bdf',4);
    label(c,name,fileX,y+40,11.5,white,500,'center'); c.restore();
  });
  dock(c,b,hover);
}

export const finderBarHeight=46;
export function finderBar(c:C,title:string,dark=false){
  const color=dark?'#e2e2e6':'#49494c';
  c.save();c.lineCap='round';c.lineJoin='round';
  ['#ff5f57','#ffbd2e','#28c840'].forEach((v,j)=>dot(c,21+j*18,finderBarHeight/2,5.5,v));
  c.translate(0,finderBarHeight/2);
  function symbol(x:number,d:string){
    c.save();c.translate(x,0);c.strokeStyle=color;c.lineWidth=1.55;c.stroke(new Path2D(d));c.restore();
  }
  symbol(87,'M3 -7L-4 0L3 7');symbol(116,'M-3 -7L4 0L-3 7');
  label(c,title,144,.5,13,color,550);
  c.translate(192,0);c.scale(.84,.84);
  box(c,769,-15,38,30,dark?'#ffffff17':'#0001',6);
  symbol(788,'M-8 -8H-2V-2H-8ZM2 -8H8V-2H2ZM-8 2H-2V8H-8ZM2 2H8V8H2Z');
  symbol(827,'M-8 -6H-7M-8 0H-7M-8 6H-7M-3 -6H8M-3 0H8M-3 6H8');
  symbol(866,'M-10 -7H10V7H-10ZM-4 -7V7M4 -7V7');
  symbol(905,'M-9 -8H9V3H-9ZM-9 7H-6M-2 7H2M6 7H9');
  symbol(970,'M-7 -2H-3M-7 2H-3M2 -2H6M2 2H6M-8 -7H7M-8 7H7M15 -2L18 1L21 -2');
  symbol(1035,'M-4 -6L0 -10L4 -6M0 -10V3M-4 -3H-7V9H7V-3H4');
  symbol(1074,'M-9 -8H-2L9 3L2 10L-9 -1ZM-5 -5L-5 -4');
  symbol(1118,'M9 0A9 9 0 1 1-9 0A9 9 0 1 1 9 0M-5 0H-4M0 0H.5M4 0H5');
  symbol(1168,'M4 -2A7 7 0 1 1-10 -2A7 7 0 1 1 4 -2M2 3L8 9');
  c.restore();
}
function finder(c:C,n:number){
  const x=-482,y=-292;
  card(c,x,y,964,584,20,'#242634'); box(c,x,y,204,584,'#34374a',20); box(c,x+178,y,26,584,'#34374a');
  c.strokeStyle='#65687b';c.lineWidth=1;c.beginPath();c.roundRect(x,y,964,584,20);c.stroke();
  ['#ff5f57','#ffbd2e','#28c840'].forEach((color,j)=>dot(c,x+24+j*21,y+29,6.5,color));
  label(c,'Favorites',x+22,y+85,12,'#babdd6',600);
  box(c,x+13,y+155,177,39,'#50556e',8);
  ['Recents','Desktop','Documents','Downloads','Music','Pictures'].forEach((name,i)=>{
    folder(c,x+36,y+128+46*i,21); label(c,name,x+58,y+129+46*i,13.5,white);
  });
  label(c,'‹   ›',x+226,y+30,37,'#babdd6');
  label(c,'卒業制作'+['_最終','_最終2','_最終_修正','_最終_修正_最終'][n%4]!,x+299,y+33,15,white,580);
  box(c,x+204,y+64,760,1,'#50556e');
  const names=['提出用','未使用','素材','修正前','修正後','これを提出','入稿用','本当の最終','卒業制作_最終','旧','念のため','印刷所','確認中','複製','その他'];
  names.forEach((name,j)=>{
    const x=-194+j%5*148,y=-136+Math.floor(j/5)*155;
    folder(c,x,y,68);
    if(j===8)box(c,x-65,y+48,130,26,'#1678ff',5);
    label(c,name,x,y+61,13,j===8?'white':'#e1e6fc',500,'center');
  });
}

function recursion(c:C,b:number,a:RenderInput) {
  const close=move(b,13.5,16),open=move(b,2,3.6)*(1-close);
  const fly=Math.max(0,b-5), size=.86;
  if(open){
    c.save();c.translate(800+(fileX-800)*(1-open),450+(fileY(0)-450)*(1-open));c.scale(open,open);
    for(let j=0;j<1+Math.floor(fly);j++){
      // Each new window unfolds from the highlighted folder of its parent.
      const u=fly-j, unfold=j?move(u,0,.56):1;
      if(!unfold||u>4)continue;
      const z=unfold*size*Math.pow(1.76,u*(1-close))*(1+.16*a.sub*move(fly,0,.5));
      c.save();c.translate(360*(1-unfold),165*(1-unfold));c.scale(z,z);c.rotate(.23*sin(u*1.2));
      finder(c,j); c.restore();
    }
    c.restore();
  }
  const pick=move(b,0,1.88),enter=move(b,2,4.5);
  const x=966+(fileX-966)*pick+(800+250*size-fileX)*enter;
  const y=523+(fileY(0)-523)*pick+(450+19*size-fileY(0))*enter;
  cursor(c,x+(966-x)*close,y+(523-y)*close,b>2&&b<2.4||b>4.8&&b<14&&b%1<.2);
}
function folders(c:C,b:number,a:RenderInput) {
  const u=move(b,.1,4), r=move(b,4,7), lock=move(b,12,15);
  box(c,1450-1319*u,77,1312*u,603*u,'#4aa4ff25');
  c.lineWidth=1.7;c.strokeStyle='#fff';c.strokeRect(1450-1319*u,77,1312*u,603*u);
  for(let j=0;j<128;j++) {
    const t=j/128*2*PI;
    const f=move(u*1.8-j/128,0,.8);
    if(!f)continue;
    const radius=110+360*(.5+.5*cos(5*t+b*.85))*r+64*a.bass;
    const k=r-lock;
    const x=(1380-j%16*77)*(1-k)+780*k+cos(t+b*.37)*radius*k;
    const y=(128+Math.floor(j/16)*71)*(1-k)+395*k+sin(t+b*.37)*radius*k;
    c.save(); c.translate(x,y);c.rotate(k*(t+b*.37));folder(c,0,0,f*(56+22*k*sin(5*t+b)));c.restore();
  }
  cursor(c,1450-1319*u,77+603*u,b<4);
}
function trash(c:C,b:number,a:RenderInput) {
  const pull=move(b,1,5), bounce=move(b,6,7), reveal=move(b,8,12);
  const bin=dockX(apps.length-1), start=fileY(1);
  for(let j=0;j<18;j++) {
    const f=move(b-j*.11,.15,5);
    if(f>0&&f<1)file(c,1,fileX+f*(bin-fileX),start+f*(dockY-start)-288*sin(PI*f));
  }
  if(b>=5&&b<8){
    card(c,616,351,368,150,15,'#f7f7fb');
    label(c,'Permanently delete “女雛.psd”?',800,401,14,ink,600,'center');
    box(c,637,447,158,33,'#dedee9',8);box(c,805,447,158,33,'#df303e',8);
    label(c,'Cancel',716,464,13,ink,460,'center');label(c,'Delete',884,464,13,white,460,'center');
  }
  if(b>=8){
    for(let j=0;j<28;j++) {
      const t=(b*.9+j*2.4), r=(.5+j%5*.27)*295*reveal*(1+.1*a.bass);
      doll(c,773+(bin-773)*(1-reveal)+r*cos(t),dockY-reveal*(dockY-348)+r*.72*sin(t)-48,.16);
    }
    const s=1.16*reveal;
    doll(c,773+(bin-773)*(1-reveal),dockY-(dockY-74)*reveal,s,move(b,12,12.3));
  }else cursor(c,fileX+(bin-fileX)*pull+(884-bin)*bounce,
    start+(dockY-start)*pull+(464-dockY)*bounce-275*sin(PI*pull),b<5||b>=7.7);
}

export function desktop(c:C,i:number,b:number,a:RenderInput) {
  home(c,b,i===2&&b>4&&b<5?13:-1,i===0&&b>1.8&&b<3.6?0:-1);
  if(i===0)recursion(c,b,a);
  if(i===1)folders(c,b,a);
  if(i===2)trash(c,b,a);
}
