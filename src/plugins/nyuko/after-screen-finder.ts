import type { RenderInput } from '../../types';
import { home } from './desktop';
import { frame } from './finder-files';
import { applyArtwork } from './artwork';
import { box,dot,points,type,ellipse,mincho,fade,grain,TAU,black,paper,lacquer,peach,ice,lime,
  seed,frac,crop,stroke,ring,score,type Study,type C } from './after-screen-score';

export const finderNames=['消印のない春.pdf','湖の一秒.raw','雁の便り.mov','震える年輪.tif','橘の断面.eps',
  '群青の魚群.mov','菱の風紋.svg','飛び出す地籍図.pdf','花筏の下.dng','金屏風の裏.tif'] as const;
const {sin,cos,PI,floor}=Math;

// The teeth punched out of each stamp become the registration holes of the next sheet.
const postage:Study=(c,{t,grow,turn,ghost,tap})=>{
  const pitch=450+65*turn;
  c.translate(600,325);c.rotate(-.14+.17*grow-.48*turn);
  for(let k=-2;k<=2;k++){
    const x=(frac(k/5+t/PI)*5-2.5)*pitch;
    const y=32*sin(k*1.7+t*5)+115*sin(k*2+t*3)*grow;
    c.save();c.translate(x,y);c.rotate(.38*turn*sin(t*9+k));
    box(c,-210,-268,420,536,paper);
    for(const d of [-1,1]){
      for(let n=-9;n<=9;n++)dot(c,n*22,268*d,5.8,black);
      for(let n=-11;n<=11;n++)dot(c,210*d,n*22,5.8,black);
    }
    const red=k%2===0;
    box(c,-184,-239,368,478,red?'#c73420':'#183873');
    crop(c,-184,-239,368,478);
    for(let n=0;n<12;n++){
      const theta=n*PI/6+t*2;
      ellipse(c,82*cos(theta),82*sin(theta),85+20*tap,13+15*grow,n%2?paper:black,theta);
    }
    dot(c,0,0,84+52*turn,red?black:peach);
    type(c,'弥生雛遊桃'[k+2]!, -46,-49,92,97,red?paper:black,mincho);
    type(c,'03',-168,161,90,63,paper);
    c.restore();
  }
  c.translate(348*cos(t*5),-113*sin(t*4));c.rotate(.4*sin(t));
  c.globalAlpha=.52+.39*ghost;
  ring(c,0,0,166,black,12);ring(c,0,0,133,black,4);
  for(let k=-2;k<=2;k++)box(c,-266,k*20,532,5,black);
};

const mirror:Study=(c,{t,grow,turn,tap,low,ghost})=>{
  c.fillStyle=fade(c.createLinearGradient(0,0,0,650),'#100f22',turn>.5?'#eb5425':'#74484f','#140f27');c.fillRect(0,0,1200,650);
  const x=600+280*sin(t),y=126+32*grow-64*cos(t*3);
  const r=105+129*turn+10*tap;
  dot(c,x,y,r,'#ffb44c');
  c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();
  dot(c,x+470*(1-grow)+sin(4*t)*r,y-14,r*.98,'#1b121e');c.restore();
  for(let k=0;k<4;k++){
    c.beginPath();c.moveTo(0,341);
    for(let j=0;j<=1200;j+=6){
      const n=j+(k+1)*140*sin(t);
      const h=125+45*k+54*sin(n*.007+k)+14*sin(n*.035)+8*seed(floor(n/5));
      c.lineTo(j,h);
    }
    c.lineTo(1200,341);c.fillStyle=['#452738','#2e1930','#171427','#0a0b18'][k]!;c.fill();
  }
  for(let j=0;j<=310;j+=4){
    const r0=sin(j*.2+t*22)*j*.09*(1+low);
    const yy=341+j;
    box(c,0,yy,1200,4,'#090913');
    box(c,0,yy,1200,1,j%12?'#46445a':'#8b6380');
    const width=(r*.3+110*seed(j)+j*.16)*(.65+.35*sin(j*.39+t*8));
    box(c,x+r0-width*.5,yy,width,2,j%12?'#ea7142':paper);
  }
  if(ghost>0){
    c.globalAlpha=ghost;
    for(let j=0;j<60;j++)dot(c,seed(j)*1200,seed(j+100)*210,1+tap*seed(j),paper);
  }
};

const wing:Study=(c,{t,grow,turn,tap,ghost})=>{
  c.fillStyle=fade(c.createLinearGradient(0,10,1200,645),'#063b4e','#0e1427','#170f2a');c.fillRect(0,0,1200,650);
  c.translate(600,325);
  for(let k=0;k<9;k++)ring(c,0,0,25+(1+cos(t))*(30+k*24),'#84e6ce41',2);
  for(let i=0;i<34;i++){
    const v=frac(i/34+t/PI),z=.12+v*v*1.9;
    const phase=i*3.9+t*4;
    const x=(540*2*v-540)*(1-grow)+355*cos(phase)*grow;
    const y=(seed(i)-.5)*540*(1-turn)+185*sin(phase*2)*grow+125*sin(t*4+i)*turn;
    c.save();c.translate(x,y);c.rotate(.25*sin(phase)+turn*phase);
    c.scale(z,z);c.globalAlpha=Math.min(1,8*v,8*(1-v));
    const flap=35+31*sin(i+t*24)+35*tap;
    points(c,[-77,5,-20,-flap,25,5,84,-flap*.38,16,15],i%5?ice:lacquer);
    points(c,[-32,6,-20,-flap,14,11,65,-flap*.77,30,6],paper);
    points(c,[61,-flap*.67,94,-flap*.41,52,-flap*.38],ghost>.4?lime:black);
    c.restore();
  }
};

const rings:Study=(c,{t,grow,turn,ghost,low,tap})=>{
  c.translate(600,325);c.scale(1.27,1);
  for(let j=0;j<54;j++){
    const r=11+j*8.4,shove=1+.04*sin(t*6-j*.26)+.03*low;
    c.beginPath();
    for(let k=0;k<=88;k++){
      const p=k*TAU/88;
      const rad=r*shove+Math.min(1,r/80)*(18*sin(3*p+t*2)+6*sin(11*p-t*5)+
        (18*grow+60*turn)*sin(6*p+j*.21+t*7)+tap*9*sin(p*4));
      c.lineTo(rad*cos(p)+j*ghost*3.1,rad*sin(p));
    }
    c.closePath();stroke(c,j%8?j%3?'#b6372a':'#ed7659':paper,j%8?1.6:4);
  }
  dot(c,0,0,25+21*turn,peach);
  c.rotate(-t*2);
  box(c,-530,-2,1060,4,'#c2f88f');dot(c,411,0,11,lime);
};

const citrus:Study=(c,{t,grow,turn,ghost,tap})=>{
  c.translate(600,325);
  for(let j=-1;j<=1;j++){
    c.save();c.translate(j*(517-152*turn),j*99*cos(2*t));c.rotate((j+2)*t);
    const r=210+(j?0:62*turn)+5*tap;
    for(let k=0;k<10;k++){
      c.rotate(TAU/10);
      c.save();c.translate(11+50*grow+ghost*32*cos(k+t*6),0);c.rotate(.3*turn*sin(k+t*4));
      c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-.287,.287);c.closePath();
      c.fillStyle=j?'#aa3115':'#ff9528';c.fill();stroke(c,'#fdce82',5);
      for(let n=-2;n<=2;n++){
        const ang=n*.103;
        ellipse(c,.6*r*cos(ang),.6*r*sin(ang),.3*r,5+tap*2,n%2?'#e74c19':'#ffe9af',ang);
      }
      ellipse(c,41,0,17,6,black,.07);c.restore();
    }
    c.restore();
  }
};

// A single advancing pressure front turns the school. Front and tail reach it at different times.
const school:Study=(c,{t,grow,turn,ghost,tap,high})=>{
  c.translate(600,325);
  const light=fade(c.createRadialGradient(-110,-50,30,-110,-50,650),'#154da4','#08112a','#040513');
  c.fillStyle=light;c.fillRect(-600,-325,1200,650);
  for(let j=0;j<126;j++){
    const p=frac(seed(j+51)+t/PI),v=seed(j+21);
    const phi=p*TAU+t*2,rad=104+264*v+33*tap;
    const x=(p*1640-820)*(1-grow)+grow*rad*cos(phi)*1.45;
    const y=(v-.5)*540*(1-grow)+grow*rad*sin(phi)+44*sin(16*p+t*4);
    const z=.24+1.26*seed(j+301);
    c.save();c.translate(x,y);c.rotate(grow*(phi+PI/2)+.18*sin(t*23+j)+turn*PI);
    c.scale(z,z);
    const col=j%23?j%3?'#50aad0':paper:lacquer;
    points(c,[-21,0,-36,-8,-31,0,-36,8],col);
    ellipse(c,0,0,24,5.2+high,col);
    if(ghost>.05)box(c,-81*ghost,-1,60*ghost,2,'#91feec68');
    dot(c,15,-1,1.7,black);c.restore();
  }
};

const lozenge:Study=(c,{t,grow,turn,ghost,tap})=>{
  c.translate(600,325);c.rotate(.22*sin(2*t)+turn*PI*.25);
  for(let j=-7;j<=7;j++)for(let k=-4;k<=4;k++){
    const x=k*174+(j%2)*87,y=j*54;
    const rot=.6*cos(k*.82+j*.48+t*6);
    const f=(1+rot*grow)*(.55+.4*turn+.09*tap);
    c.save();c.translate(x,y);c.rotate(rot*grow+ghost*j*.1);c.scale(f,f);
    for(let l=2;l>=0;l--){
      const v=l*(9+12*turn)-10;
      points(c,[-76,v,0,-32+v,76,v,0,32+v],[peach,paper,'#46aa82'][l]!);
      points(c,[-76,v,0,32+v,76,v,0,37+v],'#341a34ad');
    }
    c.restore();
  }
};

const accordion:Study=(c,{t,grow,turn,ghost,tap})=>{
  c.translate(600,325);c.rotate(-.12+.2*turn);
  for(let j=0;j<20;j++){
    const p=j*PI/6+t*6;
    c.save();c.translate(j*68-680,-268+82*grow*sin(p)+87*turn*sin(p*.5));
    c.transform(1,(j%2?1:-1)*(.23+turn*.37+tap*.08),0,1,0,j%2?16:0);
    crop(c,0,0,68,520);
    box(c,0,0,68,520,j%2?'#d7c4a2':'#908775');
    const ink='#1d2443';
    for(let k=0;k<10;k++)box(c,0,k*52,68,1,ink);
    for(let k=0;k<3;k++)box(c,k*26,0,1,520,ink);
    dot(c,680-68*j+210*sin(t*2),253,172+55*tap,lacquer);
    type(c,ghost>.42?'南門':'町図',50-68*j,56,1240,430,ink,mincho);
    c.restore();
  }
};

const raft:Study=(c,{t,grow,turn,tap,ghost,high})=>{
  const surface=fade(c.createLinearGradient(0,0,300,650),'#283533','#0f111d','#0e172f');
  c.fillStyle=surface;c.fillRect(0,0,1200,650);
  for(let j=0;j<7;j++){
    const f=frac(j/7+t*4/TAU);
    c.save();c.translate(seed(j)*1140,seed(j+55)*650);c.scale(1,.46);
    c.globalAlpha=(1-f)*.65;
    for(let k=1;k<=3;k++)ring(c,0,0,f*270+k*9,ice,1+k*.6);
    c.restore();
  }
  for(let j=0;j<67;j++){
    const v=frac(t/PI+seed(j)),p=t*4+j*.45,z=.5+1.4*seed(j+80);
    const x=(v*1430-115)*(1-turn)+turn*(600+300*cos(p));
    const y=seed(j+42)*650*(1-turn)+turn*(325+180*sin(p))+35*sin(v*TAU+5*t);
    c.save();c.translate(x,y);c.rotate(p+t*4);c.scale(z*(.64+.35*cos(p)),z);
    const count=j%8===0||ghost>.48?5:1;
    for(let l=0;l<count;l++){
      c.rotate(TAU/5);c.beginPath();c.moveTo(0,0);
      const h=29+21*grow+high*8;
      c.bezierCurveTo(-19,-9,-14,-h-10,0,-h+7);c.bezierCurveTo(15,-h-7,19,-10,0,0);
      c.fillStyle=j%4?peach:paper;c.fill();
    }
    if(count>1)dot(c,0,0,4+3*tap,'#ef944c');
    c.restore();
  }
};

const gold:Study=(c,{t,grow,turn,ghost,tap})=>{
  const foil=fade(c.createLinearGradient(0,0,0,650),'#332018','#dfaf54','#fff5c5','#472920','#b88137','#361614');
  c.fillStyle=foil;c.fillRect(0,0,1200,650);
  for(let j=0;j<30;j++){
    const x=j*40,phase=j*.41+t*4;
    c.save();crop(c,x,0,40,650);
    const offset=270*sin(phase)*grow;
    const y=325+135*sin(t*2)+offset;
    dot(c,600+124*sin(t),y,244+tap*10,lacquer);
    box(c,x,0,1,650,'#2a101a');
    box(c,x,0,40,650,j%2?'#fff1c43b':'#2d120a67');
    const shutter=20*(1+cos(phase))+15*turn-14*ghost;
    if(shutter>0)box(c,x,0,shutter,650,black);
    c.restore();
  }
};

const films=[postage,mirror,wing,rings,citrus,school,lozenge,accordion,raft,gold];
// The Quick Look window is the only live document. Its wallpaper stays outside the ink drums.
let still:HTMLCanvasElement|undefined;
export function finderScreen(c:C,i:number,b:number,a:RenderInput){
  if(!still){
    still=document.createElement('canvas');still.width=1600;still.height=900;
    home(still.getContext('2d')!,0,-1);
  }
  const s=score(b,a);
  c.drawImage(still,0,0);
  c.save();frame(c,finderNames[i]!,s.turn*.85+s.grow*.12,true);
  c.translate(0,60);box(c,0,0,1200,650,black);
  c.save();films[i]!(c,s);c.restore();
  if(i!==3&&i!==5)grain(c,.068);
  applyArtwork(c,0,0,1200,650);
  c.restore();
}
