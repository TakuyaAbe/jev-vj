import type { RenderInput } from '../../types';
import {home} from './desktop';
import {applyArtwork} from './artwork';
import {type C,TAU,paper,box,label,line,dot,type,cursor,ramp,grain,grotesk,ink} from './print-tools';
import {pizza,sakura,hishi} from './mochi';

export const clubNames=['お花見納品便','餅ピザの広告','円周文字の皿','春の品書き','餅ピザ注文','ピザの番組ID','窯出しピザ','二色のピザ','ピザ会議','ピザの露光','菱餅ピザの惑星','餅ピザ現像'];
export const club='OKACHI DOMINO CLUB';
const {sin,cos,PI}=Math;
const blue='#002ac2',red='#ec2d1c',cream='#fff3d3';
const foods=[sakura,hishi,pizza];

export function delivery(c:C,b:number,a:RenderInput){
  home(c,b,0,-1,a);
  const p=ramp(b,3,7)*(1-ramp(b,13,16));
  c.save();c.translate(800,420);c.scale(1+p*.46,1+p*.46);c.translate(-600,-350);
  c.save(); c.shadowColor='#18022268';c.shadowBlur=52;c.shadowOffsetY=22;
  box(c,0,0,1200,700,'#fffcf4',17);c.restore();
  box(c,1,68,1198,2,'#d7d5d0');
  for(let j=0;j<3;j++)dot(c,28+23*j,33,7,['#ff5c50','#ffbd21','#23c568'][j]!);
  label(c,'‹    ›',139,30,37,'#5d5a5a');label(c,club,214,33,22,ink,700);
  label(c,'アイコン表示　 ⊞　  ｜　　⌕  検索',1168,35,17,ink,450,'right');
  const win=ramp(b,6,10)*(1-ramp(b,12,15));
  // The download indicator is a pizza. Each successful transfer eats one
  // slice of the progress mask, revealing the poster inside the folder.
  box(c,16,79,1168,602,'#faf9f5',9);
  for(let j=0;j<15;j++){
    const x=138+j%5*232,y=163+Math.floor(j/5)*199;
    const k=(j+1)%3;
    c.save();c.translate(x,y);
    const f=1+(.18*a.beatPulse)+.06*cos(b*PI+j*2);
    c.scale(f,f);foods[k]!(c,0,0,k===2?119:143);
    c.restore();
    label(c,['桜餅','三色菱餅','餅ピザ'][k]!+'_'+String(j+1).padStart(2,'0')+'.png',x,y+81,16,ink,550,'center');
  }
  if(win>.001){
    c.save();c.translate(601,381);c.scale(win,win);
    box(c,-479,-260,958,520,blue,11);
    type(c,'OKACHI',-443,-201,427,105,cream);
    type(c,'DOMINO',-443,-67,427,108,cream);
    type(c,'CLUB',-443,72,330,110,cream);
    pizza(c,213,0,404,a.beatPulse*.25);c.restore();
  }
  applyArtwork(c,16,79,1168,602);
  if(win<.96){
    const w=460;
    box(c,370,301,w,112,'#edeef3',15);
    const f=ramp(b,.15,6);
    label(c,'オカチの春.zip を展開中…',399,338,19,ink,640);
    label(c,Math.round(f*100)+'%',800,338,16,ink,500,'right');
    box(c,398,370,404,9,'#d1cfce',5);box(c,398,370,404*f,9,'#157aea',5);
    cursor(c,817-68*f,381+32*sin(b),false);
  }
  c.restore();
}

export function ad(c:C,b:number,a:RenderInput){
  const reveal=ramp(b,3,6)*(1-ramp(b,13,16));
  box(c,0,0,1248,744,red);
  for(let j=0;j<25;j++)for(let k=0;k<2;k++)box(c,j*51,k?719:0,26,25,cream);
  type(c,'OKACHI',35,66,528,124,cream);
  type(c,'DOMINO',35,211,543,125,cream);
  type(c,'CLUB',35,356,390,121,cream);
  c.save();c.translate(893+88*(1-reveal),399-11*a.beatPulse);
  c.rotate(-.33+.25*sin(b*PI/4));
  pizza(c,0,0,545+158*reveal+32*a.bass,ramp(b,8,11)*(1-ramp(b,12,14))*.92);
  c.restore();
  hishi(c,143,596,156);sakura(c,346,593,147);
  label(c,'＋',242,597,38,cream,750,'center');label(c,'＝',466,597,38,cream,750,'center');
  label(c,'03・03　　　桜餅と菱餅のピザ　　　八切れ',44,676,20,cream,690);
  grain(c,.1);
}
function arcText(c:C,message:string,r:number,t:number,col:string,sz:number){
  c.save();c.rotate(t);c.textAlign='center';c.textBaseline='middle';
  c.font='900 '+sz+'px '+grotesk;c.fillStyle=col;
  for(const letter of message){ c.fillText(letter,0,-r);c.rotate(TAU/message.length) }
  c.restore();
}
export function seal(c:C,b:number,a:RenderInput){
  const expand=ramp(b,2,8)*(1-ramp(b,12,16));
  box(c,0,0,1248,744,cream);
  c.save();c.translate(624,372);c.rotate(-PI/12);
  const r=174+121*expand+12*a.bass;
  dot(c,0,0,r+58,blue);dot(c,0,0,r-47,cream);
  arcText(c,(club+' • ').repeat(2),r,b*PI/8,cream,35+13*expand);
  pizza(c,0,0,(r-51)*2,ramp(b,11,12)*(1-ramp(b,13,14))*.56);
  c.lineWidth=2;c.strokeStyle='#4ae5ff';
  if(b<9){
    c.beginPath();c.arc(0,0,r+24,0,TAU);c.stroke();
    for(let k=0;k<4;k++)box(c,-5+(r+24)*cos(k*PI/2),-5+(r+24)*sin(k*PI/2),10,10,'#1285ff');
    cursor(c,r+24,0,true);
  }
  c.restore();
  for(let j=0;j<8;j++){
    const x=j%2?1085:164, y=105+172*Math.floor(j/2);
    c.save();c.translate(x,y);c.rotate(.3*sin(j+b));
    (j%3?hishi:sakura)(c,0,0,137+23*a.beatPulse);c.restore();
  }
}
