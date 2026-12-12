import type { RenderInput } from '../../types';
import { applyArtwork } from './artwork';
import {extraDrums,primeSorts} from './after-drums';
import { box, dot, ellipse, fill, gothic, grotesk, label, line, mincho, points, ramp, TAU, type, type C } from './print-tools';

export const risoFiles = [
  ['白桃標本','果皮の粒と葉脈を、異なる角度の二枚の網点で刷り出す。'],
  ['のびる餅','片方の版だけ紙送りが止まり、餅のように顔と手足が伸びる。'],
  ['うなり','極細の周回線がすれ違い、刷っていない縞が現れる。'],
  ['三月の折本','裁ち落とした花、日記、数字が八つの紙面を渡り歩く。'],
  ['低音印刷','レコードの溝と極太の活字が重なったダンスフロアのポスター。'],
] as const;
const {sin, cos, PI, floor, sqrt} = Math;
const W=1600,H=900, pink='#ff337d',blue='#1853db';
const colors=[pink,blue];
const hash=(v:number)=>{const z=sin(78.125*v+29.9)*53786.314;return z-floor(z)};
const pulse=(t:number)=>Math.exp(-6*(t%1));
type Plate=(c:C,k:number,b:number,a:RenderInput,col:string)=>void;
function surface(w:number,h:number) {
  const el=document.createElement('canvas');el.width=w;el.height=h;
  return el.getContext('2d')!;
}

// A 256 px tile fits an integer number of rows at each screen angle. Dropped
// grains are punched out of the ink, exposing the other separation underneath.
function screen(c:C,k:number) {
  const g=surface(256,256),pix=g.createImageData(256,256);
  let seed=303+k*103;
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const m=4*(x+y*256),v=rand();
    if(k===2) {
      const t=rand();
      pix.data[m]=pix.data[m+1]=pix.data[m+2]=v>.42?44:255;
      pix.data[m+3]=t>.995?96:Math.round(26*t);
    }else{
      const u=(x*41+y*(k?31:11))/256,w=(y*41-x*(k?31:11))/256;
      const hole=Math.max(0,(cos(TAU*u)+cos(TAU*w)-1.42));
      pix.data[m+3]=Math.round(Math.min(245,5+20*v+hole*143+(rand()<.028?rand()*188:0)));
    }
  }
  g.putImageData(pix,0,0);
  if(k===2){
    for(let j=0;j<440;j++){
      const x=rand()*256,y=rand()*256;
      points(g,[x,y,x+2+rand()*7,y+rand()*3-1.5],j%3?'#45221117':'#ffffff75',.5);
    }
  }
  return c.createPattern(g.canvas,'repeat')!;
}

// Render the peach once per ink. Two intersecting lobes, a furrow and a pit
// form a height map. The light direction controls the size of each printed dot.
const fruit:HTMLCanvasElement[]=[];
function halftone(k:number,col:string) {
  if(fruit[k])return fruit[k]!;
  const c=surface(900,800);
  const theta=k?.29:1.04;
  const cp=cos(theta),sp=sin(theta);
  c.fillStyle=col;
  for(let j=-102;j<=102;j++) {
    c.beginPath();
    for(let i=-102;i<=102;i++){
      const x=(i*cp-j*sp)*6.5,y=(i*sp+j*cp)*6.5;
      const u=x/401,v=y/350;
      const offset=.08*sin(3*v+1.2)-.045;
      const furrow=Math.abs(u-offset);
      const shoulder=.18*Math.exp(-furrow*7)*Math.max(0,-v);
      const h=1-(u*(1.02+.21*v))**2-(v-.038+Math.abs(u)*.078)**2-shoulder;
      if(h<=0)continue;
      const z=sqrt(h),crease=Math.exp(-furrow*31)*(.64-.55*v);
      const l=.51*z-.56*u-.65*v-.34*crease;
      const fleck=hash(i+j*206)*.22-.11;
      const spec=Math.exp(-((u+.53)**2+(v+.42)**2)*39);
      const tone=k?Math.max(0,.31-l*.62+fleck-.1*z+.37*crease):.81-.29*l+fleck-.39*spec;
      const r=Math.min(4.75,Math.max(0,tone*5));
      if(r<.23)continue;
      c.moveTo(x+450+r,y+400); c.arc(x+450,y+400,r,0,TAU);
    }
    c.fill();
  }
  fruit[k]=c.canvas;
  return c.canvas;
}

const peach:Plate=(c,k,b,a,col)=>{
  if(!k){
    type(c,'白',114,107,246,247,col,mincho,800);
    type(c,'桃',98,372,267,273,col,mincho,800);
    label(c,'植　物　図　譜',101,710,31,col,700);
    label(c,'03  /  03',1490,108,52,col,750,'right');
  } else {
    for(let j=0;j<3;j++)label(c,['PRUNUS PERSICA','ROSACEAE','PLATE  III'][j]!,1491,710+j*32,20,col,600,'right');
    points(c,[107,663,355,663],col,2);
    for(let j=0;j<7;j++)box(c,121+j*36,653,2,22,col);
    box(c,105,730,261,76,col);
    c.save();c.globalCompositeOperation='destination-out';type(c,'MOMO',113,739,245,57,col,grotesk,900);c.restore();
  }
  c.save();c.translate(862,462+22*sin(b*PI/4));
  const size=.94+.04*a.bass+.022*pulse(b);
  c.scale(size,size);
  c.rotate(.11*cos(PI*b/8)-.14);
  c.drawImage(halftone(k,col),-450,-400);
  c.save();c.translate(-18,-268);c.rotate(.09*sin(PI*b/2)+.09*a.mid);
  if(k) {
    fill(c,'M0 0 Q182 -126 537 37 Q298 160 0 0',col);
    c.globalCompositeOperation='destination-out';
    line(c,'M0 0 Q240 10 528 37',col,5);
    for(let j=0;j<19;j++){
      const x=24+j*24;
      points(c,[x+96,-79,x,2+x*.057,x+63,133],col,2.8);
    }
  }else{
    fill(c,'M-27 9 Q-30 -32 -7 -88 L11 -84 Q-16 -29 -13 12',col);
    line(c,'M-6 2 Q241 -37 549 40',col,4);
    for(let j=0;j<8;j++)dot(c,144+j*42,-2+j*3,4,col);
  }
  c.restore();c.restore();
};

function waver(c:C,pts:number[],col:string,weight:number,f:number){
  c.beginPath(); c.moveTo(pts[0]!,pts[1]!);
  for(let k=2;k<pts.length;k+=2) {
    const x=pts[k-2]!,y=pts[k-1]!,dx=pts[k]!-x,dy=pts[k+1]!-y;
    const n=Math.ceil(Math.hypot(dx,dy)/15);
    for(let j=1;j<=n;j++){
      const h=hash(k*711+j+f*41)-.5;
      c.lineTo(x+dx*j/n+7*h,y+dy*j/n+13*h);
    }
  }
  c.strokeStyle=col;c.lineWidth=weight;c.lineCap='round';c.lineJoin='round';c.stroke();
}
const mochi:Plate=(c,k,b,a,col)=>{
  const f=floor(4*b),t=f/4;
  const stretch=ramp(t,2,6)-ramp(t,11,15);
  const sign=k?1:-1;
  c.save();c.translate(800+sign*(255-214*stretch),452);
  c.rotate(sign*(.18+.11*cos(t*PI/2)));
  const length=210+236*stretch+58*a.beatPulse;
  const top=-168-53*sin(t*PI/2+k);
  const l=-length,r=length;
  const p=[l,90,l-45,15,l-14,top+103,l+62,top+17,l+112,top,l+182,top+22,r-110,top-10,r-21,top+28,r+23,-32,r,100,r-98,169,33,154,l+69,174,l,90];
  waver(c,p,col,13,f);
  if(k){
    c.save(); c.globalAlpha=.75;
    c.fillStyle=col;c.fill();
    c.restore();
  }
  for(const side of [-1,1]){
    c.globalCompositeOperation='source-over';
    const x=side*101,y=top+96;
    const bump=104*sin(t*PI+side);
    waver(c,[side*length,25,side*(length+101),bump+16,side*(length+158),bump-41,side*(length+175),bump-9,side*(length+122),bump-2],col,14,f);
    waver(c,[x,156,x+19,235+bump*.43,x-45,281,x+43,289],col,18,f);
    if(k)c.globalCompositeOperation='destination-out';
    ellipse(c,x,y,24,44+12*a.mid,col,-.27*side);
  }
  waver(c,[-47,top+168,1,top+182+24*cos(t*PI),51,top+159],col,13,f);
  c.restore();
  if(k){
    type(c,'のびる',91,82,385,86,col,gothic,900);
    for(let j=0;j<6;j++)waver(c,[1241+j*43,157,1270+j*43,73],col,9,f);
  }else{
    type(c,'餅',1295,606,206,196,col,gothic,900);
    waver(c,[84,782,127,747,176,782,210,738,259,765,315,757],col,14,f);
  }
};

const interference:Plate=(c,k,b,a,col)=>{
  const t=b*PI/8,split=sin(2*t);
  const shift=split*104+9*a.beatPulse;
  c.save();
  c.translate(800+(k?shift:-shift),450);
  c.rotate((k?1:-1)*(.11*sin(t)+.022*cos(t*3)));
  const fan=sin(t)**2;
  for(let n=0;n<106;n++){
    const z=n/106;
    const delta=TAU*z;
    const wide=75+667*z;
    const high=37+324*z;
    const amp=(24+55*fan+10*a.bass)*z;
    c.beginPath();
    for(let s=0;s<=180;s++){
      const phi=s/180*TAU;
      const o=phi+delta*.14+sin(t)*.47;
      const r=1+.15*sin(3*o+2*t)+.03*a.mid;
      const x=wide*r*cos(phi)+amp*sin(2*phi+t);
      const y=high*r*sin(phi)+amp*cos(3*phi+t+delta*.15);
      c.lineTo(x,y);
    }
    c.closePath();c.strokeStyle=col;c.lineWidth=1.6+.47*cos(t+delta);c.stroke();
  }
  c.restore();
  if(!k) {
    label(c,'α   /   106',79,83,27,col,650);
    label(c,'01   02   03   05   08   13   21',1514,815,18,col,650,'right');
  }else{
    label(c,'β   /   106',1515,83,27,col,650,'right');
    label(c,'う　な　り',79,815,22,col,650);
  }
};
const diary = ['朝、駅の窓から桃の枝を見た。','風はまだ冷たく、春は近かった。','昨日の版を重ねて、紙を折る。','にじんだ指でつまんだ花びら。','青い坂を下って路地を抜けた。','誰かの笛が聞こえてきた。','水面に灯が映り、ほどける。','帰りの電車で、きみのことを。'];

// Print each leaf once and move the finished impressions on the sheet.
const leafCache:HTMLCanvasElement[]=[];
function leaf(k:number,page:number,col:string) {
  const id=k*8+page;
  if(leafCache[id])return leafCache[id]!;
  const c=surface(356,372);
  const cut=new Path2D();cut.moveTo(2,0);
  for(let j=1;j<=44;j++)cut.lineTo(353*j/44,3+6*hash(43*page+j));
  cut.lineTo(354,369);cut.lineTo(2,369);cut.closePath();
  c.clip(cut);
  const reverse=page%2===k;
  if(reverse){
    box(c,-8,-8,371,391,col);
    c.globalCompositeOperation='destination-out';
  }
  if(k===0){
    type(c,'春三月花見帰路夜'[page]!,8,23,326,306,col,mincho,900);
    label(c,'M A R C H   /   0'+(page+1),21,348,18,col,700);
  }else{
    if(page%3===1){
      type(c,'03',3,61,353,251,col,grotesk,900);
      points(c,[0,37,356,37],col,6);
    }else if(page%3===2){
      c.save();c.translate(175,194);c.rotate(.18*page);
      const r=105;
      for(let j=0;j<5;j++){
        c.rotate(TAU/5);
        ellipse(c,0,-93,r*.8,r,col);
      }
      c.globalCompositeOperation=reverse?'source-over':'destination-out';dot(c,0,0,38,col);c.restore();
    }else{
      for(let j=0;j<8;j++){
        const str=diary[(page+j)%8]!;
        label(c,str,15,41+j*39,20,col,700);
      }
    }
  }
  leafCache[id]=c.canvas;
  return c.canvas;
}
const zine:Plate=(c,k,b,a,col)=>{
  for(let n=0;n<8;n++){
    const row=floor(n/4), x=86+(n%4)*357,y=68+row*382;
    c.save();c.translate(x,y);
    const t=ramp(b,n*.54,3.5+n*.54)-ramp(b,11+n*.13,14+n*.16);
    const page=(n+floor(2.7*(ramp(b,0,7)-ramp(b,11,15))))%8;
    c.translate(178,185);
    c.rotate((n%2?1:-1)*(.042+.06*sin(PI*b/2+n)+.045*a.bass)*t);
    c.translate(-178,-185);
    c.drawImage(leaf(k,page,col),0,0);
    c.restore();
  }
};

const club:Plate=(c,k,b,a,col)=>{
  const t=b*PI/8,stomp=17*pulse(b)+11*a.bass;
  if(!k){
    box(c,68,60,1464,780,col);
    c.save();c.globalCompositeOperation='destination-out';
    type(c,'BASS',92,84,1416,314+stomp,col,grotesk,900);
    type(c,'CLUB',92,440+stomp,1416,372-stomp,col,grotesk,900);
    c.restore();
  } else {
    const u=sin(t)*354, v=60*sin(2*t);
    c.save();
    c.translate(800+u,451+v);c.rotate(t*4);c.scale(1+stomp/222,1+stomp/222);
    dot(c,0,0,337,col);
    c.globalCompositeOperation='destination-out';
    dot(c,0,0,131,col);
    for(let j=0;j<41;j++){
      c.beginPath();c.arc(0,0,136+4.7*j,0,TAU);c.lineWidth=j%9===0?4:1.75;c.strokeStyle=col;c.stroke();
    }
    for(let j=0;j<3;j++){
      c.rotate(TAU/3);
      fill(c,'M-18 -145 L-68 -325 L36 -329 L18 -145Z',col);
    }
    c.globalCompositeOperation='source-over';
    dot(c,0,0,15,col);
    type(c,'33',-69,-100,138,66,col,grotesk,900);
    label(c,'R P M',0,67,32,col,900,'center');
    c.restore();
    for(const sign of [-1,1]){
      c.save(); c.translate(sign<0?105:1495,450);c.rotate(sign*PI*.5);
      box(c,-373,-29,746,58,col);
      c.globalCompositeOperation='destination-out';
      label(c,'03 / 03　　　　低　音　印　刷　　　　OPEN  22:00',0,2,26,col,800,'center');
      c.restore();
    }
  }
};

// Four printing blocks, one for each kind of topping in each separation.
const slices:HTMLCanvasElement[]=[];
function triangle(k:number,bean:boolean,col:string){
  const id=2*k+Number(bean);
  if(slices[id])return slices[id]!;
  const c=surface(336,400);c.translate(168,396);
  c.lineJoin='round';c.lineCap='round';
  const wedge='M0 -4L-135 -330 Q-149 -366 -92 -369 Q-11 -392 99 -368 Q148 -358 134 -326Z';
  if(!k){
    fill(c,wedge,col);
    c.globalCompositeOperation='destination-out';
    line(c,'M-131 -326 Q-66 -353 0 -349 Q58 -352 131 -326',col,6);
    for(let j=0;j<200;j++){
      const y=32+hash(j)*317;
      dot(c,(hash(j+313)-.5)*y*.69,-y,hash(j+554)**3*5.6+1,col);
    }
    dot(c,-17,-117,27,col);dot(c,62,-292,35,col);
  } else {
    line(c,wedge,col,7);
    for(let j=0;j<30;j++){
      const x=j*8-116;
      points(c,[x,-344+x*x/690,x+9,-369+x*x/741],col,4);
    }
    dot(c,64,-292,25,col);dot(c,-17,-117,18,col);
    fill(c,'M26 -131Q-12 -172 41 -192Q58 -150 26 -131',col);
    fill(c,'M-56 -306Q-11 -358 10 -285Q-25 -273 -56 -306',col);
  }
  c.translate(-4,-226);c.rotate(bean?.08:-.18);
  if(bean){
    ellipse(c,0,0,72,53,col,-.3);
    if(k)c.globalCompositeOperation='destination-out';
    fill(c,'M-79 -3Q-38 34 77 -45Q60 80 -65 35Z',col);
    if(!k)c.globalCompositeOperation='source-over';
    else c.globalCompositeOperation='destination-out';
    line(c,'M-68 7Q-32 32 61 -31',col,5);
    for(let j=0;j<16;j++)dot(c,90*hash(j)-41,29*hash(j+81)-32,2.7,col);
  }else{
    const block='M-79 -16L0 -50L79 -16L79 23L0 59L-79 23Z';
    fill(c,block,col);
    if(k)c.globalCompositeOperation='destination-out';
    else c.globalCompositeOperation='source-over';
    fill(c,'M-65 -16L0 -43L66 -16L0 11Z',col);
    line(c,'M-75 3L0 37L74 3M0 17V55',col,5);
  }
  slices[id]=c.canvas;
  return c.canvas;
}
const menu:Plate=(c,k,b,a,col)=>{
  const turn=b*PI/4, pop=12*a.beatPulse+8*pulse(b);
  const pull=ramp(b,3,6)-ramp(b,10,14);
  if(k){
    type(c,'OKACHI',78,124,678,174,col,grotesk,900);
    type(c,'CLUB',78,519,477,170+pop,col,grotesk,900);
    label(c,'御　徒　町　　／　　菱　餅　ピ　ザ',82,781,32,col,800);
    label(c,'03 / 03',1517,85,29,col,800,'right');
    for(let j=0;j<15;j++)box(c,764,91+j*50,3,27,col);
  } else {
    type(c,'DOMINO',77,316,663,180,col,grotesk,900);
    label(c,'SPRING SPECIAL     ★     MOCHI PIZZA    /    8 SLICES',80,82,22,col,800);
    c.save();c.translate(656,619);c.rotate(.38+.22*sin(turn));c.scale(.85,.85);
    box(c,-57,-104,114,208,col,10);
    c.globalCompositeOperation='destination-out';box(c,-60,-2,120,5,col);
    for(const side of [-1,1])for(let j=-1;j<=1;j++)dot(c,j*30,side*52+j*26,11,col);
    c.restore();
    for(let j=0;j<14;j++)box(c,823+j*49,799,29,23,col);
  }
  c.save();c.translate(1150,441);
  const s=.84+pop*.0016+.025*a.bass-.06*pull;
  c.scale(s,s);c.rotate(turn*.5+PI/4);
  for(let j=0;j<8;j++){
    c.save();c.rotate(j*PI/4);
    const y=8+pop+pull*(j===0?98:25+14*sin(turn*3+j*2));
    if(j===0&&pull>.05){
      for(const sign of [-1,1])for(let n=1;n<4;n++){
        const x=sign*n*23;
        c.beginPath();c.moveTo(x,-n*56-5);
        c.quadraticCurveTo(x+(35-9*n)*sign,-n*56-.36*y,x,-n*56-y);
        c.strokeStyle=col;c.lineWidth=k?3:8;c.stroke();
      }
    }
    c.drawImage(triangle(k,j%2===1,col),-168,-396-y);
    c.restore();
  }
  c.restore();
};

// A coarse second screen through the fluorescent ink. The dots taper to
// pinpricks on one side and coalesce on the other, like a worn master.
const gradedScreens:HTMLCanvasElement[]=[];
function dots(k:number,col:string){
  if(gradedScreens[k])return gradedScreens[k]!;
  const g=surface(1200,1200);
  g.fillStyle=col;
  const step=9.5,theta=k?-.36:.18;
  for(let row=-90;row<=90;row++){
    g.beginPath();
    for(let j=-90;j<=90;j++){
      const x=step*(j*cos(theta)-row*sin(theta)),y=step*(j*sin(theta)+row*cos(theta));
      if(Math.abs(x)>608||Math.abs(y)>608)continue;
      const w=.55+.43*cos(x*.0074+.72*sin(y*.0042))+.087*(hash(row*180+j)-.5);
      const r=step*w*.614;
      if(r<.38)continue;
      g.moveTo(600+x+r,600+y);g.arc(600+x,600+y,r,0,TAU);
    }
    g.fill();
  }
  return gradedScreens[k]=g.canvas;
}

// Two pleated fans open into a single rosette. Each blade is bounded by the
// same pair of moving curves as its neighbour, even as the fold changes sign.
const folding:Plate=(c,k,b,a,col)=>{
  const t=b*PI/8,s=k?-1:1,q=.54*a.bass+.28*a.beatPulse+.18*pulse(b);
  const open=ramp(b,1.4,7.4)-ramp(b,10.8,15.7);
  const spread=1.15+.36*sin(2*t)+open*1.71+.07*q;
  c.save();c.translate(800-s*(361-327*open),450+111*s*sin(2*t));
  c.rotate(s*1.09*(1-open)+.34*sin(3*t)+open*2*t+(k?PI:0));
  const n=24;
  function vertex(j:number,r:number){
    const a0=(2*j/n-1)*spread;
    const wave=sin(j*.67+t*3+s*.51),kink=j%2?1:-1;
    const d=r*(1+.105*wave+.025*kink);
    const phi=a0+.16*sin(r*.008-t*3+.28*j);
    return [d*sin(phi),-d*cos(phi)] as const;
  }
  const outer=443+17*q-46*open;
  const radius=61+18*sin(3*t);
  for(let j=0;j<n;j++){
    c.save();
    c.beginPath();
    const arc=44;
    for(let v=0;v<=arc;v++)c.lineTo(...vertex(j,radius+(outer-radius)*v/arc));
    for(let v=arc;v>=0;v--)c.lineTo(...vertex(j+1,radius+(outer-radius)*v/arc));
    c.closePath();c.clip();
    if(j%2===k)box(c,-570,-570,1140,1140,col);
    else{
      c.rotate(j*.13+s*t);
      c.drawImage(dots(k,col),-600,-600);
    }
    c.restore();
    c.beginPath();c.moveTo(0,0);
    for(let v=0;v<=arc;v++)c.lineTo(...vertex(j,radius+(outer-radius)*v/arc));
    c.lineWidth=j%2?1.7:4.4;c.strokeStyle=col;c.stroke();
  }
  c.globalCompositeOperation='destination-out';
  const sun=126+58*open+37*sin(t*2);
  dot(c,0,-241+128*open,sun,col);
  c.globalCompositeOperation='source-over';
  dot(c,0,-241+128*open,sun*.63,col);
  dot(c,0,0,27,col);c.globalCompositeOperation='destination-out';dot(c,0,0,11,col);
  c.restore();
};

// The unprinted cores flare as a pair of hanging lights cross. Rib spacing is
// projected from meridians rather than a uniform rectangular hatch.
const lightRings:Plate=(c,k,b,a,col)=>{
  const t=PI*b/8,s=k?-1:1,q=.4*a.beatPulse+.43*a.bass+.17*pulse(b);
  const merge=ramp(b,1,7)-ramp(b,10,15);
  const shift=373*cos(t)+s*15*sin(4*t);
  c.save();c.translate(800+shift*s,447+112*sin(t*2)*s);
  c.rotate(s*.24*sin(t*2)+.07*cos(t*3));
  c.scale(1+.32*merge+.08*q,1-.12*merge);
  const r=266+32*q+22*sin(t*3+s),high=298+17*sin(t*3+s);
  for(let j=-1;j<=1;j+=2){
    box(c,-12,j<0?-858:high,24,843,col);
    ellipse(c,0,j*high,148,33,col);
    box(c,-134,j*high-28,268,56,col);
    for(let h=0;h<3;h++)box(c,-145,j*(high+39+h*8),290,3,col);
  }
  c.save();c.beginPath();c.ellipse(0,0,r,high+29,0,0,TAU);c.clip();
  c.save();c.rotate(s*t);c.drawImage(dots(k,col),-600,-600);c.restore();
  const slices=24;
  const edge=(j:number,h:number)=>{
    const angle=PI*(j/slices-.5);
    const radius=r*sqrt(Math.max(0,1-(h/(high+29))**2));
    return radius*sin(angle+cos(angle)*(.41*sin(4*t+h*.013+s)+.17*sin(2*t)));
  };
  for(let j=0;j<slices;j++){
    c.beginPath();
    for(let y=-336;y<=336;y+=6)c.lineTo(edge(j,y),y);
    for(let y=336;y>=-336;y-=6)c.lineTo(edge(j+1,y),y);
    c.closePath();
    if(j%2===k){c.fillStyle=col;c.fill()}
    else{c.strokeStyle=col;c.lineWidth=1.45;c.stroke()}
  }
  c.globalCompositeOperation='destination-out';
  const x=s*57*sin(2*t),y=59*cos(2*t+s*.4);
  const radius=89+117*merge+33*q;
  dot(c,x,y,radius,col);
  for(let n=0;n<17;n++){
    c.beginPath();c.arc(x,y,radius+5+n*(7+q),0,TAU);
    c.lineWidth=1.5+2.8*(1-n/17);c.strokeStyle=col;c.stroke();
  }
  c.globalCompositeOperation='source-over';
  for(let n=0;n<6;n++){
    c.beginPath();c.arc(x,y,radius-8-10*n,0,TAU);
    c.lineWidth=2.4;c.strokeStyle=col;c.stroke();
  }
  c.restore();c.restore();
};

const designs=[peach,mochi,interference,zine,club,menu,folding,lightRings,...extraDrums];
let plate:C|undefined;
let masks:CanvasPattern[]|undefined;
function marks(c:C,col:string){
  for(const x of [33,1567]) for(const y of [33,867]) {
    points(c,[x-17,y,x+17,y],col,1.5);
    points(c,[x,y-17,x,y+17],col,1.5);
    c.beginPath();c.arc(x,y,10,0,TAU);c.strokeStyle=col;c.lineWidth=1.4;c.stroke();
  }
}

/** Draw the two drum impressions separately. Cutouts and missing grains affect
 * only their own plate; the other colour remains visible through the holes. */
export function drawRisoFile(c:C,i:number,b:number,a:RenderInput,pass=0):void {
  const g=plate??=surface(W,H);
  masks??=[screen(g,0),screen(g,1),screen(c,2)];
  c.save(); box(c,0,0,W,H,'#fff9e9');
  if(i===12&&b===0)primeSorts();
  const f=b%16,feed=ramp(b,0,1.3), drift=ramp(f,11,13)-ramp(f,14,16);
  const slip=pass===4?1:pass===0?.31*drift+.07*pulse(b)+.037*a.bass:0;
  const dy=pass===0?H*(1-feed)**3:0;
  for(let k=0;k<2;k++){
    if(pass===1+k||pass===0||pass>=3){
      const col=colors[k]!;
      g.clearRect(0,0,W,H);g.save();
      designs[i]!(g,k,b,a,col);g.restore();marks(g,col);
      g.save();g.globalCompositeOperation='destination-out';g.fillStyle=masks[k]!;g.fillRect(0,0,W,H);g.restore();
      c.save();c.globalCompositeOperation='multiply';
      const x=k?slip*97:0,y=k?slip*46+dy:0;
      c.translate(x+800,y+450);if(k)c.rotate(-.038*slip);
      c.drawImage(g.canvas,-800,-450);
      if(k&&dy>0)c.drawImage(g.canvas,-800,-1350);
      c.restore();
    }
  }
  c.fillStyle=masks[2]!;c.fillRect(0,0,W,H);c.restore();
  applyArtwork(c,0,0,W,H);
}
