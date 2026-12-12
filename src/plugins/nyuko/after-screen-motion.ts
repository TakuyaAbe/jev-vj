import type {RenderInput} from '../../types';
import {motionDesk,type Composition} from './motion';
import {applyArtwork} from './artwork';
import {box,dot,points,type,ellipse,mincho,fade,grain,TAU,black,paper,lacquer,peach,ice,lime,
  seed,frac,crop,stroke,ring,score,type Study,type C} from './after-screen-score';

export const motionNames=['映写機の胃','放電する三絃','夜凧','潮汐と月','銀の結び目',
  '攪拌する二重螺旋','時雨の交差点','絞り羽根','夜の走者','東風の抜き型'] as const;
const planes=['35mm','Wire','Silk','Tide','Chrome','Cells','Shower','Iris','Skin','Type'];
const films:Composition[]=motionNames.map((name,i)=>({
  name,length:64,swatch:[lacquer,lime,peach,ice,paper][i%5]!,
  tracks:[planes[i]+'.ai','Rotation','Scale','Amplitude','Mask / L','Mask / R','Camera 01','Black Solid'],
}));
const {sin,cos,PI,abs,floor}=Math;

// A travelling, perforated film gate. The key line between the two rails bends
// with the leader until the entire negative rolls over on its side.
const leader:Study=(c,{b,t,grow,turn,ghost,tap})=>{
  c.rotate(PI*turn+.28*sin(2*t));
  const count=15;
  const f=frac(b*.5+.08*tap);
  for(let j=0;j<count;j++){
    const v=(j+f)/count,scale=.073*Math.pow(26,v);
    const n=j-floor(b*.5);
    c.save();c.translate(95*grow*cos(6*v+t*3),63*grow*sin(5*v+t*4));
    c.rotate(v*(.2+grow*1.59)+.2*sin(5*t+v*2));c.scale(scale,scale);
    const ink=n%4?paper:lacquer;
    c.lineWidth=8;c.strokeStyle=ink;c.strokeRect(-412,-240,824,480);
    for(const side of [-1,1]){
      box(c,side*373-32,-240,64,480,ink);
      for(let k=-3;k<=3;k++)box(c,side*373-21,k*67-18,42,36,black,4);
    }
    if(j%3===0&&ghost>.15)ring(c,0,0,178,peach,9);
    c.restore();
  }
  dot(c,95*grow*cos(3*t),63*grow*sin(4*t),17+tap*14,lacquer);
};

const wire:Study=(c,{t,grow,turn,ghost,tap,high})=>{
  const bed=fade(c.createRadialGradient(0,0,0,0,0,525),'#233840','#080812');
  c.fillStyle=bed;c.fillRect(-464,-261,928,522);
  for(let k=-1;k<=1;k++){
    const h=116*k;
    box(c,-464,h-1,928,2,'#93c5ba');
    for(let n=0;n<13;n++){
      c.beginPath();
      for(let x=0;x<=128;x++){
        const p=x/128;
        const notes=2+2*grow+4*turn;
        const r=sin(p*PI)*(32+58*tap+23*high+62*turn);
        const jitter=(seed(x+331*n)-.5)*16*high;
        const y=h+r*sin(p*PI*notes+t*8+k*.9+n*.09)*cos(t*5-p*9+n*.3)+jitter;
        c.lineTo(-464+928*p,y);
      }
      stroke(c,n%6?'#6bd4bd72':k?ice:lime,n%6?1.2:2.9);
    }
    const x=440*cos(t*3+k);
    ring(c,x,h,9+ghost*32,lime,2);dot(c,x,h,5,paper);
  }
};

const kite:Study=(c,{t,grow,turn,tap,ghost})=>{
  c.fillStyle=fade(c.createLinearGradient(0,-261,0,261),'#0d0b21','#63234c','#f0875b');c.fillRect(-464,-261,928,522);
  dot(c,-211+267*sin(t),-38,95+21*tap,'#ffcc8b');
  for(let j=0;j<8;j++){
    const p=t*3+j*.81;
    const x=(j-3.5)*119+grow*80*sin(p*.5+j),y=-41+110*sin(p)+53*cos(t*9+j);
    c.beginPath();c.moveTo(390,320);c.quadraticCurveTo(110+445*turn,280,x,y);
    stroke(c,'#f2c2a2',1.4);
    c.save();c.translate(x,y);c.rotate(-.46+.33*sin(p*2)+turn*1.4);
    const z=.4+.93*seed(j)+.3*ghost;
    c.scale(z,z);
    points(c,[0,-81,53,-21,0,78,-53,-21],j%2?lacquer:black);
    points(c,[0,-80,37,-19,0,47],j%2?peach:'#865069');
    for(let k=0;k<9;k++){
      c.translate(11*sin(p+k*.4),k?19:89);c.rotate(.11*sin(p+k*.42));
      points(c,[-11,-7,10,8,13,-6,-11,7],paper);
    }
    c.restore();
  }
};

const tide:Study=(c,{t,grow,turn,tap,ghost})=>{
  const x=238*sin(3*t),y=103*cos(t*5),r=110+42*tap+70*grow;
  dot(c,x,y,r,ice);
  c.globalCompositeOperation='difference';
  for(let j=-25;j<=25;j++){
    c.beginPath();
    for(let k=0;k<=105;k++){
      const xx=k*9-469,yy=j*13;
      const d=Math.hypot(x-xx,y-yy);
      const strength=Math.exp(-d*.004);
      const amount=(32+61*turn)*strength;
      c.lineTo(xx+ghost*43*sin(d*.05-t*10),yy+amount*sin(d*.05+t*9)+10*cos(xx*.016+t*3));
    }
    stroke(c,j%6?ice:paper,j%6?3:7);
  }
};

// Sample a torus knot and paint its cross sections back-to-front. A gradient
// on each ring picks up the same hard light irrespective of orbit.
const knot:Study=(c,{t,grow,turn,ghost,tap})=>{
  const count=218;
  const size=31+10*tap+15*ghost;
  const gloss=fade(c.createRadialGradient(-14,-16,0,2,3,45),paper,'#a8becd','#17223a','#6798bf','#060817');
  const beads=Array.from({length:count},(_,n)=>{
    const p=TAU*n/count;
    const r=146+(59+39*grow)*cos(3*p+t*3);
    const x=r*cos(2*p+t),y=r*sin(2*p+t),z=102*sin(p*3+t*3);
    const rot=t*3+turn*PI/2;
    return {x,y:y*cos(rot)-z*sin(rot),z:z*cos(rot)+y*sin(rot)};
  });
  beads.sort((a,b)=>a.z-b.z);
  for(const p of beads){
    const z=760/(790-p.z);
    c.save();c.translate(p.x*z,p.y*z);c.scale(z,z);
    ellipse(c,0,0,size,size,gloss);
    c.restore();
  }
};

const cells:Study=(c,{t,grow,turn,tap,ghost,high})=>{
  c.rotate(.26+.38*turn);
  for(let j=-31;j<=31;j++){
    const theta=j*.29+5*t;
    const radius=116+45*grow+33*cos(j*.16+6*t);
    const y=31*sin(j*.12+3*t);
    const x=j*18;
    const a=cos(theta)*radius;
    const d=27*sin(theta)*turn;
    points(c,[x-d,y+a,x+d,y-a],'#6c3753',2);
    for(const side of [-1,1]){
      const z=1+side*sin(theta)*.51;
      const col=side>0?'#fa5251':'#7394ef';
      const u=x-d*side,v=y+a*side;
      dot(c,u,v,(9+tap*4)*z,col);
      dot(c,u-3*z,v-3*z,3*z,paper);
      if(j%4===0)ring(c,u,v,16*z+ghost*22+high*18,col);
    }
  }
};

const junction:Study=(c,{b,t,grow,turn,tap,ghost})=>{
  const asphalt=fade(c.createLinearGradient(0,-261,0,261),'#170c10','#464364','#100f14');
  c.fillStyle=asphalt;c.fillRect(-464,-261,928,522);
  c.save();c.rotate(.32+turn*PI*.5);
  for(let j=-10;j<=10;j++)box(c,j*78,-227,46,454,'#c3b7ad63');
  for(let j=0;j<37;j++){
    const sign=j%2?1:-1,x=-536+frac(j*.6217+t/PI)*1072;
    const y=sign*(680*frac(j*.548+t/PI)-340);
    const r=12+10*seed(j)+5*tap;
    ellipse(c,x+21,y+33,16,44,'#0908158f',-.6);
    dot(c,x,y,r,j===15?lacquer:j%5?black:peach);
    points(c,[x-r,y,x,y-r,x+r,y,x,y+r],'#b5b6c635');
  }
  c.restore();
  for(let n=0;n<232;n++){
    const x=seed(n)*1000-500;
    const y=frac(seed(n+301)+b*(.25+.125*(n%2)))*580-290;
    points(c,[x,y,x-5-12*grow,y+13+ghost*21],'#c2d1ea66',1.5);
  }
};

const iris:Study=(c,{t,tap,grow,turn,ghost})=>{
  c.rotate(-t*2);dot(c,0,0,510,peach);
  for(let k=0;k<13;k++){
    c.rotate(TAU/13);
    const r=100+54*cos(t*8)+42*grow+83*turn-34*tap;
    points(c,[r,0,425,-425,761,-321,751,210,r+20,113],k%2?'#202531':'#161820');
    points(c,[r,0,425,-425],ice,2.7);
  }
  dot(c,78*sin(t*3),0,103+44*ghost,black);
  ring(c,0,0,216+31*tap,'#fff9e968',1);
  ring(c,0,0,331,'#ffb0cc46',12);
};

// Fixed-length limbs, sensitised like successive plates on a single negative.
const torso=new Path2D('M-27 9Q-39 -7 -13 -47L1 -98Q4 -116 30 -117L43 -135Q34 -169 60 -171Q81 -174 82 -150L88 -139L82 -136L78 -121L62 -122L55 -101Q67 -86 44 -68L22 -28L30 -1L9 19Z');
const thigh=new Path2D('M-21 -9Q-32 17 -18 51L-10 95L11 96Q32 28 22 4L14 -9Z');
const shin=new Path2D('M-8 -4Q-21 16 -12 43L-7 92L-13 101L30 104L34 99L8 89L10 45L12 3Z');
const run:Study=(c,{t,grow,turn,ghost,tap})=>{
  box(c,-464,207,928,2,paper);
  const heads=9;
  for(let j=heads;j>=0;j--){
    const p=t*24-.44*j;
    c.save();c.translate((3-j)*(66+19*grow)+39*sin(t*3),-5+16*cos(2*p));
    c.rotate(PI*turn*j/heads-.11);
    c.globalAlpha=1-.098*j;
    const col=j===0?paper:j%3?lacquer:peach;
    c.lineCap='round';c.lineJoin='round';
    for(let side=0;side<2;side++){
      const q=p+side*PI;
      const tint=side?col:j?'#961a2d':'#e7ab86';
      c.fillStyle=tint;
      c.save();c.rotate(-.27-.92*sin(q));c.fill(thigh);
      c.translate(0,89);c.rotate(.4+.91*(1+cos(q)));c.fill(shin);c.restore();
      if(side){
        c.fill(torso);
        points(c,[12,-111,-90-80*ghost,-90,0,-99],col);
      }
      c.save();c.translate(27,-98);c.rotate(.22+.99*sin(q));
      points(c,[-14,0,-10,63,11,71,15,0],tint);
      c.translate(0,65);c.rotate(-1.6);
      points(c,[-11,-6,-13,24,-5,64,-9,77,0,86,8,77,6,62,10,-6],tint);
      c.restore();
    }
    if(j===0){box(c,20,-94,30,17,lacquer);dot(c,35,-85,3+tap*4,black)}
    c.restore();
  }
};

const typeMask:Study=(c,{t,b,grow,turn,tap,ghost})=>{
  const glyph=['東','風','解','凍'][floor(b/16)]!;
  for(let j=0;j<12;j++){
    c.save();crop(c,-464+j*78,-261,79,522);
    const d=sin(j*.71+t*6);
    const h=468+174*grow+292*turn;
    const yy=-h*.5+d*(18+78*grow+142*ghost);
    type(c,glyph,-412,yy,824,h,j%3?paper:peach,mincho);
    c.restore();
  }
  c.globalCompositeOperation='difference';
  dot(c,337*sin(t*4),157*sin(t*6),79+112*turn+27*tap,lacquer);
};

const compositions=[leader,wire,kite,tide,knot,cells,junction,iris,run,typeMask];
export function motionScreen(c:C,i:number,b:number,a:RenderInput){
  const s=score(b,a);
  const z=s.turn*(.8+.18*cos(i))+.084*s.grow;
  c.save();
  motionDesk(c,b,a,films[i]!,[Math.round(s.t*180/PI)+'°',Math.round(100+74*z)+' %',Math.round(s.tap*100)+' %']);
  c.translate(784+16*z,365+85*z);c.scale(1+.74*z,1+.74*z);
  crop(c,-464,-261,928,522);box(c,-464,-261,928,522,black);
  c.save();compositions[i]!(c,s);c.restore();
  c.translate(-464,-261);grain(c,.058);
  applyArtwork(c,0,0,928,522);c.restore();
}
