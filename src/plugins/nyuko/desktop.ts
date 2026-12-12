import { box, cursor, dot, label } from './desk';
import { ease } from '../press/composition';
import { doll } from './portrait';
import { applyArtwork } from './artwork';
import type { RenderInput } from '../../types';

type C=CanvasRenderingContext2D;
const {sin,cos,PI}=Math;
const move=(v:number,l:number,r:number)=>ease((v-l)/(r-l));
const ink='#151635', white='#fffaf2';
const skyColors=['#372083','#964fb3','#fc7186','#ffab6f','#fff5bc'];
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
  glow.addColorStop(0,'#ffdf8bbd'); glow.addColorStop(1,'#f952a900');
  c.fillStyle=glow; c.fillRect(0,0,1600,700);
  dot(c,765,419,264,'#ffe699');
  c.save(); c.clip();
  c.fillStyle=gradient(c,154,615,['#fff7d6','#ffe69d','#f39b79']); c.fillRect(490,145,542,553);
  for(let k=0;k<42;k++) box(c,493,344+k*8,540,k*.105,'#f95b50b3');
  c.restore();
  for (const [d,colors] of [
    ['M0 277 C342 251 405 550 854 499 S1278 241 1600 320', ['#ffb659','#ff3d47','#951485']],
    ['M0 524 C392 449 402 704 984 489 S1395 311 1600 278', ['#ec4e61','#c61b59','#640956']],
    ['M0 309 C235 359 519 665 895 621 S1445 349 1600 367', ['#fa2972','#6a2583','#242080']],
    ['M0 424 C522 613 635 962 1301 538 Q1484 414 1600 441', ['#533be1','#54339d','#26105c']],
    ['M0 648 C396 474 709 944 1232 745 S1459 622 1600 571', ['#5d75f8','#2024ba','#281864']],
    ['M0 687 C386 549 864 1087 1600 662', ['#232c91','#111052','#100c33']],
  ] as const) {
    const path=new Path2D(d);
    shape(c,d+' L1600 940H0Z',gradient(c,302,912,[...colors]));
    for(let j=0;j<32;j++){
      c.save(); c.translate(0,j*(3+j*.11));
      c.strokeStyle=j===0?'#ffdfaf88':'#ffdaca2e'; c.lineWidth=j? .78:2;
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
export const files=['卒業制作_最終','女雛.psd','全員が編集中.fig','ほんとに最終.aep','入稿前夜.mov'];
function file(c:C,j:number,x:number,y:number) {
  if(j===0) folder(c,x,y,74);
  else {
    card(c,x-29,y-35,58,70,5,white);
    if(j===1) doll(c,x,y-31,.086);
    else if(j===4){
      box(c,x-26,y-27,52,54,ink,2); dot(c,x,y,20,'#f05261');
      shape(c,'M'+(x-6)+' '+(y-11)+' l18 11 -18 11Z','white');
    } else {
      box(c,x-25,y-29,50,45,j===2?'#1a1a23':'#05034b',3);
      label(c,j===2?'Fg':'Ae',x,y-6,24,j===2?'#67e1a7':'#af9cfd',650,'center');
      label(c,j===2?'FIG':'AEP',x,y+25,12,ink,750,'center');
    }
  }
}
export const apps=['Finder','Photoshop','Illustrator','InDesign','Figma','After Effects','Blender','RISO','Google Meet','写植機','Firefly','Lightroom','MacVJ','ゴミ箱'];
export const dockX=(i:number)=>246+i*84+(i>=12?16:0);
function icon(c:C,j:number) {
  const base=['#168bff','#001e42','#381303','#51072e','#16161a','#130952','#233141','#fff2cd','#fafafa','#232827','#ff5934','#061f35','#ed3342','#e5ebf5'][j]!;
  card(c,-34,-34,68,68,16,base);
  if(j===0){
    shape(c,'M1 -34H20Q34 -34 34 -17V17Q34 34 17 34H5Q1 22 2 6H-7Q-6 -14 1 -34','#e1f4ff');
    box(c,-20,-18,3,12,ink,1); box(c,14,-18,3,12,ink,1);
    c.strokeStyle=ink; c.lineWidth=2.7; c.stroke(new Path2D('M-20 11Q0 25 21 11'));
  } else if(j===4) {
    ['#ff6247','#ff9a8c','#b367ff','#3cbaff','#4ad7a5'].forEach((color,k)=>{
      const x=k%2?9:-9,y=-18+Math.floor(k/2)*18;
      dot(c,x,y,9,color); if(k<3) box(c,k%2?0:-9,y-9,9,18,color);
    });
  } else if(j===6) {
    const orange='#ff8720';
    shape(c,'M-31 9 L-15 -5 H-26 L-22 -11 H-4 L-12 -21 L-4 -23 L22 -6 L12 2 H-12 L-26 15Z',orange);
    dot(c,7,4,19,orange);dot(c,7,4,12,'white');dot(c,7,4,9,'#1576cf');
  } else if(j===7) {
    dot(c,-7,-5,19,'#ff3871');c.globalCompositeOperation='multiply';
    dot(c,7,6,18,'#184dd4');c.globalCompositeOperation='source-over';
  } else if(j===8) {
    box(c,-25,-17,34,34,'#2684f7',6);box(c,-25,-17,13,13,'#ffbb00',4);
    shape(c,'M9 -5L24 -16V16L9 5Z','#13a05c');
    box(c,-12,-8,12,16,'#fafafa',1);box(c,0,-17,9,14,'#e84935');
    shape(c,'M9 5V17H-12V8H0V-3Z','#0b9554');
  } else if(j===9) {
    for(let k=0;k<9;k++)box(c,-24+k*6,-26,1,k%4?4:8,'#e8bd88');
    label(c,'写',0,6,36,'#faf4d6',650,'center');
  } else if(j===10) {
    for(let k=0;k<8;k++){
      c.rotate(PI/4); shape(c,'M0 -27Q0 0 7 0Q0 0 0 27Q0 0 -7 0Q0 0 0 -27',k%2?'#ffeaa1':'#fff');
    }
    dot(c,0,0,7,'white');
  } else if(j===11) {
    label(c,'Lr',0,3,36,'#46bcff',650,'center');
  } else if(j===12) {
    dot(c,0,0,25,white); shape(c,'M-7 -13L14 0L-7 13Z',base);
  } else if(j===13){
    shape(c,'M-21 -16 L-15 25H15L21 -16Z','#65718a');
    box(c,-24,-21,48,4,ink,2); box(c,-7,-25,14,4,ink,1);
    for(let k=-1;k<=1;k++) box(c,8*k-1,-11,2,30,'#dae8f9');
  } else label(c,['','Ps','Ai','Id','','Ae'][j]!,0,3,36,['','#4ebaff','#ffa12b','#ff5291','','#b7a4ff'][j]!,650,'center');
}
function dock(c:C,b:number,hover:number) {
  card(c,189,776,1222,104,28,'#f9ebff43');
  c.strokeStyle='#fffdff66'; c.lineWidth=1.5; c.beginPath();c.roundRect(189,776,1222,104,28);c.stroke();
  box(c,1220,791,1,70,'#ffffff56');
  for(let j=0;j<apps.length;j++){
    const active=hover===j, x=dockX(j);
    c.save(); c.translate(x,826-(active?13:0)); if(active)c.scale(1.22,1.22);
    icon(c,j); c.restore();
    if(active){
      const w=apps[j]!.length*9+35;
      box(c,x-w/2,721,w,36,'#161421ed',10); label(c,apps[j]!,x,740,16,white,600,'center');
    }
  }
  dot(c,dockX(0),869,2.8,white);
  dot(c,dockX(12),869,2.3+1.1*Math.exp(-5*(b%1)),white);
}

type AudioBands=Pick<RenderInput,'sub'|'bass'|'mid'|'high'>;
export function home(c:C,b:number,hover=-1,selected=-1,levels?:AudioBands) {
  const bloom=levels?(.06*levels.sub+.07*levels.bass):0;
  // Only the mountains breathe. Dock and file hit targets stay in place.
  c.drawImage(wallpaper(),-765*bloom,-418*bloom,1600*(1+bloom),900*(1+bloom));
  spring(c,b,levels?.high);
  applyArtwork(c,0,36,1600,864);
  box(c,0,0,1600,36,'#1b104165');
  // Peach blossom in the system menu.
  c.save(); c.translate(26,18);
  for(let j=0;j<5;j++){c.rotate(PI*.4); dot(c,0,-6,4.5,white);}
  dot(c,0,0,3,'#503269'); c.restore();
  label(c,'MacVJ',52,19,18,white,720);
  for(const [j,t] of ['シーン','音源','表示','ヘルプ'].entries()) label(c,t,141+j*80,19,16,white,550);
  for(let j=0;j<14;j++) {
    const band=levels?(j<3?levels.sub:j<7?levels.bass:j<11?levels.mid:levels.high):0;
    const h=levels?3+band*(14+6*Math.abs(sin(j*.39+b*1.12))):4+13*Math.abs(sin(j*.39+b*1.12))*Math.exp(-.75*(b%1));
    box(c,1291+j*5,18-h/2,3,h,'#ffe6d8',2);
  }
  label(c,'3月3日　金　 19:03',1569,19,17,white,600,'right');
  files.forEach((name,j)=>{
    const y=102+133*j;
    if(selected===j) box(c,1467,y-44,93,87,'#1e1a435a',9);
    file(c,j,1514,y);
    c.save(); c.shadowColor='#231021f0';c.shadowBlur=4;c.shadowOffsetY=1;
    if(selected===j) box(c,1436,y+45,155,26,'#166bdf',6);
    label(c,name,1514,y+59,15,white,600,'center'); c.restore();
  });
  dock(c,b,hover);
}

function finder(c:C,n:number){
  const x=-482,y=-292;
  card(c,x,y,964,584,20,'#f9f8fa'); box(c,x,y,204,584,'#e3e1eb',20); box(c,x+178,y,26,584,'#e3e1eb');
  ['#ff5f57','#ffbd2e','#28c840'].forEach((color,j)=>dot(c,x+28+j*25,y+32,7.5,color));
  label(c,'よく使う項目',x+22,y+85,14,'#79788a',600);
  box(c,x+13,y+155,177,39,'#cccbd9',8);
  ['最近の項目','デスクトップ','書類','ダウンロード','音楽','ピクチャ'].forEach((name,i)=>{
    folder(c,x+36,y+128+46*i,21); label(c,name,x+58,y+129+46*i,17,ink);
  });
  label(c,'‹   ›',x+226,y+30,37,'#78788d');
  label(c,'卒業制作'+['_最終','_最終2','_最終_修正','_最終_修正_最終'][n%4]!,x+299,y+33,20,ink,650);
  box(c,x+204,y+64,760,1,'#c9c8d4');
  const names=['提出用','未使用','素材','修正前','修正後','これを提出','入稿用','本当の最終','卒業制作_最終','旧','念のため','印刷所','確認中','複製','その他'];
  names.forEach((name,j)=>{
    const x=-194+j%5*148,y=-136+Math.floor(j/5)*155;
    folder(c,x,y,90);
    if(j===8)box(c,x-65,y+48,130,26,'#1678ff',5);
    label(c,name,x,y+61,16,j===8?'white':ink,500,'center');
  });
}

function recursion(c:C,b:number) {
  const open=move(b,2,3.6), fly=Math.max(0,b-5);
  if(open){
    for(let j=0;j<1+Math.floor(fly);j++){
      const u=fly-j, z=open*Math.pow(1.76,u);
      if(z>15)continue;
      c.save(); c.translate(800+714*(1-open),450-348*(1-open));c.scale(z,z);c.rotate(.23*sin(u*1.2));
      finder(c,j); c.restore();
    }
  }
  const x=966+(1514-966)*move(b,0,1.88)-447*move(b,2,4.5);
  cursor(c,x,523-413*move(b,0,1.88)+351*move(b,2,4.5),b>2&&b<2.4||b>4.8&&b%1<.2);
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
  for(let j=0;j<18;j++) {
    const f=move(b-j*.11,.15,5);
    if(f>0&&f<1)file(c,1,1514-f*(1514-dockX(13)),235+f*596-288*sin(PI*f));
  }
  if(b>=5&&b<8){
    card(c,546,310,508,212,21,'#f7f7fb');
    label(c,'「女雛.psd」を削除しますか？',800,370,25,ink,700,'center');
    box(c,585,434,201,55,'#dedee9',12);box(c,808,434,201,55,'#e62c3a',12);
    label(c,'キャンセル',684,462,20,ink,600,'center');label(c,'削除',908,462,20,white,600,'center');
  }
  if(b>=8){
    for(let j=0;j<28;j++) {
      const t=(b*.9+j*2.4), r=(.5+j%5*.27)*295*reveal*(1+.1*a.bass);
      doll(c,773+(dockX(13)-773)*(1-reveal)+r*cos(t),814-reveal*466+r*.72*sin(t)-48,.16);
    }
    const s=1.16*reveal;
    doll(c,773+(dockX(13)-773)*(1-reveal),812-738*reveal,s,move(b,12,12.3));
  }else cursor(c,1514-(1514-dockX(13))*pull-(dockX(13)-908)*bounce,235+581*pull-350*bounce-275*sin(PI*pull),b<5||b>=7.7);
}

export function desktop(c:C,i:number,b:number,a:RenderInput) {
  home(c,b,i===2&&b>4&&b<5?13:-1,i===0&&b>1.8&&b<3.6?0:-1);
  if(i===0)recursion(c,b);
  if(i===1)folders(c,b,a);
  if(i===2)trash(c,b,a);
}
