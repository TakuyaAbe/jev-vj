import type {RenderInput} from '../../types';
import {box,dot,ellipse,fill,gothic,grotesk,mincho,points,ramp,TAU,type,type C} from './print-tools';

// Knockouts are cut from the current master only. The other drum can still
// print through a hole. The file names belong to the control strip.
export const drumNames=['三月の抜き糸','花筏の鯉','水の指紋','南門の向こう','散らし活字',
  '金環の窓','十二単の影','寄り道の花器','菱の参道','御徒町、午前零時'] as const;
type Drum=(c:C,k:number,b:number,a:RenderInput,col:string)=>void;
const {cos,sin,PI,floor}=Math;
const wave=(b:number)=>TAU*b/64;
const rand=(n:number)=>{const v=sin(n*37.8+.95)*3583.5;return v-floor(v)};
function out(c:C){c.globalCompositeOperation='destination-out'}
function stroke(c:C,col:string,w:number){c.strokeStyle=col;c.lineWidth=w;c.stroke()}

// Two orthogonal wefts. As one is pulled out, the calendar is readable only
// where the backing fabric had been. The other plate keeps its elastic warp.
const sampler:Drum=(c,k,b,a,col)=>{
  const t=wave(b),pull=(1-cos(t))*.5;
  c.save();c.translate(800,450);c.rotate(k?PI/2:0);
  c.beginPath();
  for(let i=-77;i<=77;i++){
    const y=i*12,xc=(k?100:240)*cos(2*t);
    for(let x=-960;x<=960;x+=18){
      const u=(x-xc)/350,v=y/760;
      const dye=(62+230*pull+43*a.bass)*Math.exp(-u*u-v*v);
      const z=y+dye*sin(y*.008+t*2)+5*sin(7*t+i*.12+x*.004);
      if(x===-960)c.moveTo(x,z);else c.lineTo(x,z);
    }
  }
  stroke(c,col,3.2+3*pull+1.4*a.beatPulse);c.restore();
  out(c);
  const rise=73*sin(t*2+k*.75);
  type(c,'03',135+60*k*sin(t),103+rise,1330,688,col,grotesk,900);
  c.globalCompositeOperation='source-over';
  for(let i=0;i<9;i++)box(c,93+i*180,72+k*750,7,8+32*Math.max(0,sin(2*t-i)),col);
};

// The fish bends at the gill, not at the centre of its bounding box.
const koi:Drum=(c,k,b,a,col)=>{
  const t=wave(b),side=k?-1:1,dive=.5-.5*cos(t);
  c.translate(800,450);c.rotate(.29*sin(3*t)+k*PI);
  const pass=ramp(b,15.5,16.5)-ramp(b,19,23);
  c.translate(148*sin(2*t),-122+side*60*sin(3*t)+65*cos(2*t)+pass*(k?83:254));
  const size=.86+.44*dive+.06*a.bass;c.scale(size,size);
  c.save();c.translate(-256,0);c.rotate(.33*sin(10*t+k)+.09*a.beatPulse);
  fill(c,'M60 -31 Q-148 -48 -366 -223 Q-339 -81 -241 0 Q-342 63 -370 234 Q-178 90 60 36 Z',col);
  out(c);for(let i=-5;i<=5;i++)points(c,[-12,0,-395,36*i],col,4);c.restore();
  fill(c,'M-353 0 Q-42 -93 39 -194 Q115 -244 270 -151 C553 -127 653 52 397 136 Q163 240 -353 0Z',col);
  fill(c,'M-90 43 Q-74 201 209 269 Q101 113 182 76Z',col);
  out(c);dot(c,392,-36,44,col);
  c.save();c.beginPath();c.ellipse(65,-1,270,125,0,0,TAU);c.clip();
  c.beginPath();
  for(let j=-3;j<=3;j++)for(let i=0;i<9;i++){
    const x=210-i*52+(j%2)*21,y=j*53;
    c.moveTo(x,y-29);c.quadraticCurveTo(x-54-19*sin(6*t+i*.45),y,x,y+29);
  }
  stroke(c,col,6);c.restore();
  c.globalCompositeOperation='source-over';dot(c,405,-37,24,col);
  for(let j=0;j<8;j++){
    const q=(b/16+j/8)%1;
    c.beginPath();c.arc(500+q*225,-94-225*q,8+31*q,0,TAU);stroke(c,col,3);
  }
};

const delta:Drum=(c,k,b,a,col)=>{
  const t=wave(b),sgn=k?1:-1;
  c.translate(800+sgn*162*cos(t),450+sgn*69*sin(3*t));
  c.scale(1.52,1);c.rotate(t*sgn);
  const lobes=3+floor(b/16);
  for(let j=0;j<68;j++){
    c.beginPath();
    for(let h=0;h<=152;h++){
      const u=h/152*TAU;
      const r=(25+j*8.2)*(1+.15*sin(lobes*u+2*t+j*.029)+.085*cos(7*u+t*3))+
        (17+30*a.bass)*sin(2*u-j*.104+t*5);
      c.lineTo(r*cos(u),r*sin(u));
    }
    c.closePath();stroke(c,col,1.4+5*(.5+.5*cos(j*.18-t*5)));
  }
};

const south:Drum=(c,k,b,a,col)=>{
  const t=wave(b),opening=ramp(b,14,18)-ramp(b,40,62);
  c.translate(800,450);c.rotate(.06*sin(t*4));
  if(k){
    for(let j=-4;j<=4;j++){
      const d=sin(t*3+j*.94);
      type(c,'minamimon',-940+180*d,111*j-52,1880,98,col,grotesk,j%2?350:900);
    }
    out(c);box(c,-74-410*opening,-450,148+820*opening,900,col);
    c.globalCompositeOperation='source-over';
    type(c,'南',-64-241*opening,-288,128+482*opening,576,col,mincho,800);
  }else{
    for(const s of [-1,1]){
      c.save();c.translate(s*(340*opening+25*a.beatPulse),0);
      c.beginPath();c.rect(s<0?-700:0,-500,700,1000);c.clip();
      type(c,'門',-641,-426,1282,852,col,gothic,900);c.restore();
    }
  }
};

// A tiny raster is sampled once. Each point has its own return path to its
// piece of type, like the loose sorts in a composing case.
const sorts=new Map<string,number[]>();
function glyph(text:string){
  const saved=sorts.get(text);if(saved)return saved;
  const el=document.createElement('canvas');el.width=el.height=76;
  const g=el.getContext('2d')!;
  type(g,text,3,3,70,70,'black',gothic,900);
  const data=g.getImageData(0,0,76,76).data,xy:number[]=[];
  for(let j=0;j<76*76;j++)if(data[j*4+3]!>120)xy.push((j%76-38)*11,(floor(j/76)-38)*11);
  sorts.set(text,xy);return xy;
}
const snow:Drum=(c,k,b,a,col)=>{
  const t=wave(b),line='夜半の春';
  const ch=line[floor(b/16)%4]!;
  const dots=glyph(ch);
  const shape=ramp(b%16,0,5)-ramp(b%16,10,16);
  const gap=1-shape;
  c.translate(800+(k?1:-1)*(92-68*shape)*cos(t*4),450);
  c.fillStyle=col;
  for(let j=0;j<dots.length;j+=2){
    const dx=dots[j]!,dy=dots[j+1]!;
    const x=dx*(1+.33*gap)+gap*550*cos(t*6+j*4)+k*7*a.bass;
    const y=dy*(1-.71*gap)+gap*305*sin(t*3+j*.72+dx*.005);
    c.fillRect(x,y,6+6*k+8*a.beatPulse*gap,10+41*gap*rand(j));
  }
  // A negative sort survives the scattering, shallowly out of register on
  // the two masters. It turns into the same positive character at rest.
  if(gap>0){
    c.translate(-(k?1:-1)*(86-68*shape)*cos(t*4),0);
    out(c);c.globalAlpha=ramp(gap,.24,.76);
    type(c,ch,-369,-385,738,770,col,gothic,900);
  }
};

const eclipse:Drum=(c,k,b,a,col)=>{
  const t=wave(b),slide=cos(t)*518,sign=k?-1:1;
  const r=331+48*sin(3*t)+18*a.bass;
  c.translate(800+slide*sign,450+64*sin(2*t)*sign);
  for(let j=0;j<25;j++){
    c.beginPath();c.arc(0,0,r+12+j*7,0,TAU);stroke(c,col,4-j*.124);
  }
  dot(c,0,0,r,col);out(c);
  dot(c,sign*141*cos(2*t),68*sin(3*t),r*(.61+.21*sin(t*4)),col);
  c.rotate(sign*.44*sin(t*2));
  for(let j=-22;j<=22;j++)box(c,-810,j*24,1620,3+9*(1+sin(j*.27+6*t)),col);
};

const sleeves:Drum=(c,k,b,a,col)=>{
  const t=wave(b),sign=k?1:-1;
  c.translate(800+sign*247*cos(2*t)**3,450);
  c.rotate(.14*sin(t*3)*sign);
  for(let i=0;i<12;i++){
    c.save();c.translate(0,-212+i*40);
    c.rotate(sign*(.38+.33*cos(t*4-i*.24)));
    const w=234+i*32+31*a.bass;
    points(c,[-w,80,-98,-154,87,-122,w,46,w*.28,147,-w*.58,149],col);
    out(c);points(c,[-w+42,79,-98,-133,87,-101,w-62,41,w*.26,119,-w*.56,124],col);
    c.restore();
  }
  ellipse(c,0,-295,89,115,col);box(c,-103,-318,206,52,col);
  out(c);ellipse(c,11*sign,-280,51,70,col);
  c.globalCompositeOperation='source-over';ellipse(c,27*sign,-273,12,4,col);
};

const branch:Drum=(c,k,b,a,col)=>{
  const t=wave(b),side=k?-1:1;
  c.translate(800,365);
  const gust=ramp(b,15.5,16.6)-ramp(b,16.6,22);
  c.lineCap='round';
  for(let i=0;i<8;i++){
    const v=side*(i+1)*.204+.37*sin(t*2+i*.56)+.86*gust;
    const h=300+113*sin(i*13+3*t)+41*a.bass;
    const x=sin(v)*h*1.6,y=167-h*cos(v);
    c.beginPath();c.moveTo(0,239);c.bezierCurveTo(86*sin(t+i),-83,x*1.5,352,x,y);stroke(c,col,3+i);
    c.save();c.translate(x,y);c.rotate(i+2*t*side);
    const r=20+28*(.5+.5*cos(i+4*t))+8*a.beatPulse;
    for(let j=0;j<5;j++){
      c.rotate(TAU/5);ellipse(c,r,0,r*.98,r*.52,col,.18);
    }
    out(c);dot(c,0,0,r*.42,col);c.restore();
  }
  c.translate(46*side,0);
  fill(c,'M-100 126H100L83 213C112 262 275 321 140 485H-140C-260 300 -120 246 -83 213Z',col);
  out(c);for(let i=0;i<11;i++)box(c,-211,233+20*i,422,4+4*sin(i+4*t),col);
};

const corridor:Drum=(c,k,b,a,col)=>{
  const t=wave(b),z=(b/8)%1;
  c.translate(800,450);
  for(let j=0;j<19;j++){
    const distance=(j+z)/19;
    const r=26*Math.pow(51,distance);
    c.save();
    c.translate((1-distance)*271*cos(2*t),147*(1-distance)*sin(4*t));
    c.rotate(.39*sin(t*3+5*distance)+k*.17*cos(2*t)+t);
    c.scale(1,.59+distance*.28);
    const q=r*(.93-.08*a.beatPulse-.033*k);
    c.beginPath();
    for(const s of [r,q]){c.moveTo(-s,0);c.lineTo(0,-s);c.lineTo(s,0);c.lineTo(0,s);c.closePath()}
    c.fillStyle=col;c.fill('evenodd');
    for(let l=0;l<4;l++){c.rotate(PI/2);dot(c,r,0,Math.max(1,r*.038),col)}
    c.restore();
  }
};

const finale:Drum=(c,k,b,a,col)=>{
  const t=wave(b),spin=ramp(b,15.5,17)-ramp(b,42,61);
  c.translate(800,450);
  if(k){
    c.rotate(t*.5);c.scale(1+.35*spin,1+.35*spin);
    for(let j=0;j<36;j++){
      c.rotate(TAU/36);
      const r=470+206*cos(6*t+j*PI/3)+65*a.beatPulse;
      points(c,[17,-3,r,-31-r*.038,r,22,55,4],col);
    }
    out(c);dot(c,0,0,103+196*spin,col);
  }else{
    c.rotate(-.14+.27*spin);
    ['OKACHI','DOMINO','CLUB'].forEach((s,j)=>{
      const l=1580-230*sin(3*t+j)-190*spin;
      type(c,s,-l/2,-403+j*270,l,254,col,grotesk,950);
    });
    out(c);
    for(let j=0;j<6;j++)dot(c,535*cos(j*TAU/6+t),239*sin(j*TAU/6+t),56+54*sin(t*4+j),col);
  }
};
export const extraDrums=[sampler,koi,delta,south,snow,eclipse,sleeves,branch,corridor,finale];
export function primeSorts(){for(const ch of '夜半の春')glyph(ch)}
