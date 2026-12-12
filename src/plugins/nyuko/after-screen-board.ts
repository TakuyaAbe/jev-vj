import type {RenderInput} from '../../types';
import {bounds,figBoard,remote,type FigFile} from './figma';
import {box,dot,points,type,label,mincho,fade,TAU,black,paper,lacquer,peach,ice,lime,
  seed,frac,crop,stroke,ring,score,type Study,type Score,type C} from './after-screen-score';

export const boardNames=['午前零時の発車標','あやとり','正負の曲線','満ち欠け予約帳','深夜便 76.8',
  '半券の束','残響室','南門の格子','分光器','一輪挿し'] as const;
const groups=['Departures','Thread','Type specimen','Calendar','Radio','Tickets','Returns','Signage','Swatches','Vessel'];
const colors=['#ffd155',lime,peach,ice,lacquer,lime,'#e98348',paper,'#7656ee',peach];
const boards:FigFile[]=boardNames.map((title,i)=>({
  title,pages:[groups[i]!,'Components','Archive'],size:[960,678],swatch:colors[i]!.slice(1),
  layers:['Desktop',groups[i]!,...Array.from({length:6},(_,k)=>groups[i]+' / 0'+(6-k)),'Guide','Background']
}));
const {sin,cos,PI,floor,abs}=Math;
const newBlue='#0b99ff';
const id=(n:number)=>String(n).padStart(2,'0');

const flaps:Study=(c,{b,t,grow,ghost,tap})=>{
  const words=['23:58 UENO','00:03 UME ','00:12 ODC ','00:27 HINA','00:43 EDO ','01:00 GATE'];
  label(c,'DEPARTURES',20,36,20,paper,760);label(c,'EAST ENTRANCE',936,36,14,paper,500,'right');
  // Two passes through the entire timetable per loop. The destination
  // and its time change together, when the flap is exactly edge-on.
  for(let j=0;j<6;j++)for(let k=0;k<10;k++){
    const x=18+93*k,y=72+98*j;
    const cycle=b*12/64+.27-j*.025-k*.006;
    const v=Math.min(1,frac(cycle)*12);
    const f=abs(cos(v*PI));
    const page=floor(cycle)-(v<.5?1:0),index=(j+page)%6;
    const takeover=page>=6&&page<10;
    const glyph=(takeover?'MINAMIMON ':words[index]!)[k]!;
    c.save();c.translate(x+42,y+45);c.rotate(ghost*.72*sin((j+k)*.9+4*t));
    box(c,-42,-45,84,90,'#1b1b22',5);
    c.scale(1,Math.max(.02,f));
    const yellow=takeover?j%2===0:k<5||grow>.9&&index===1;
    box(c,-42,-45,84,90,yellow?'#fcc43e':'#2b2a2a',5);
    label(c,glyph,0,3,74+6*tap,yellow?black:paper,800,'center');
    box(c,-42,-1,84,3,black);c.restore();
  }
};

function anchors({t,grow,tap}:Score){
  return Array.from({length:8},(_,i)=>{
    const p=i*PI/4+t;
    const r=1+.17*sin(i+t*6)+.06*tap;
    const x=(i%2?1:-1)*(335+36*cos(t*3+i));
    return [(x*(1-grow)+328*cos(p)*grow)*r,((-220+146*floor(i/2))*(1-grow)+246*sin(p)*grow)*r] as const;
  });
}
const cradle:Study=(c,s)=>{
  const {t,turn,ghost,tap}=s;
  c.translate(480,339);
  const hands=anchors(s);
  for(let k=0;k<24;k++){
    const [x,y]=hands[k%8]!,[u,v]=hands[(k*3+1)%8]!;
    const d=(k-11.5)*(3+14*turn);
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(d,256*cos(t*7+k),-d,-256*cos(t*7+k),u,v);
    stroke(c,[peach,'#3268ff',lime][k%3]!,2+4*tap+ghost*3);
  }
};

function handles({t,tap}:Score){
  return {x:280+210*sin(4*t),y:208+110*cos(6*t)+56*tap,u:680+200*cos(3*t),v:480+144*sin(7*t)};
}
const curves:Study=(c,s)=>{
  const {grow,turn,tap,ghost}=s;
  const {x,y,u,v}=handles(s);
  box(c,0,0,960,678,'#32122d');
  for(let n=0;n<22;n++){
    const f=n/21;
    c.beginPath();c.moveTo(44,557-436*f);
    c.bezierCurveTo(x,y-224*grow+290*f,u,v+196*grow-408*f,916,121+436*f);
    stroke(c,n%4?'#f6bdd5':'#ee4832',2.8+9*turn+2*tap);
  }
  c.globalCompositeOperation='difference';
  type(c,'mm',42,220-150*ghost,876,264+290*ghost,paper);
};
const pathGuides:Study=(c,s)=>{
  const {x,y,u,v}=handles(s);
  points(c,[44,557,x,y,u,v,916,121],newBlue,2);
  for(const [p,q] of [[44,557],[x,y],[u,v],[916,121]] as const){
    dot(c,p,q,9,newBlue);dot(c,p,q,6,paper);
  }
  remote(c,x,y,0,1,0,true);remote(c,u,v,3,.92,0,true);
};

const moons:Study=(c,{t,b,grow,turn,tap,ghost})=>{
  const sky='#121c32';
  box(c,0,0,960,678,sky);
  type(c,'MAR',32,27,198,63,ice);
  label(c,'‹       03     /     03       ›',917,56,20,paper,450,'right');
  for(let j=0;j<28;j++){
    const x=92+j%7*129,y=181+136*floor(j/7);
    const k=frac(j/28+t/TAU);
    const angle=k*TAU;
    const r=42+grow*8+tap*4;
    const col=j===2||j===floor(b*.5)%28?peach:paper;
    c.save();c.translate(x+(480+274*cos(angle)-x)*turn,y+(339+258*sin(angle)-y)*turn);
    c.rotate(ghost*angle);
    dot(c,0,0,r,col);dot(c,(47+43*grow)*sin(angle),0,r-.6,sky);
    ring(c,0,0,r,'#bed0ef63',1);
    label(c,id(1+j),0,1,16,Math.abs(sin(angle))*(47+43*grow)>=r?sky:col,600,'center');
    c.restore();
  }
};

const radio:Study=(c,{t,grow,turn,tap,high,ghost})=>{
  box(c,0,0,960,678,'#210f12');
  type(c,['76.8','83.3','88.8','77.0'][floor(t*4/TAU)]!,31,46,716,198,lacquer);
  type(c,'MHz',773,191,151,53,paper);
  const x=480+275*sin(t*4);
  for(let k=0;k<90;k++){
    const level=64+80*grow*sin(k*.34+t*6)+40*high;
    const h=(k%5?14:32)+abs(level*cos(k*.57+t*5))*(1+turn);
    box(c,33+10*k,424-h*.5,5,h,k%5?paper:lacquer);
  }
  box(c,x-3,273,6,302,lacquer);points(c,[x-18,260,x+18,260,x,284],lacquer);
  label(c,'FM   /   MONO',32,623,17,paper,650);
  for(let j=0;j<6;j++){
    const on=j===floor(frac(t*4/TAU)*6);
    box(c,266+j*110,601,100,45,on?lacquer:'#502931',5);
    label(c,id(j+1),316+110*j,623,16,on?black:paper,500,'center');
  }
  if(ghost>.05)ring(c,x,423,212*ghost+tap*16,'#ff7765',3);
};

const stubs:Study=(c,{t,grow,turn,tap,ghost})=>{
  for(let j=8;j>=0;j--){
    const p=j/8;
    c.save();
    c.translate(480+(p-.5)*403*grow,443+22*cos(5*t+j));
    c.rotate((p-.5)*(1.05+turn*1.6)+.12*cos(t*3)-.35*ghost);
    c.translate(-142,-340+j*(12+6*tap));
    const col=[lime,'#6287ef',paper,peach][j%4]!;
    box(c,-2,-2,290,469,black,12);box(c,0,0,286,465,col,10);
    label(c,'OKACHI',17,28,21,black,830);label(c,'D/C',268,28,21,black,830,'right');
    type(c,id(j+1),16,65,254,211,black);
    box(c,16,297,254,2,black);
    for(let n=0;n<29;n++)box(c,n*10,358,5,2,black);
    label(c,'MAR 03',17,326,17,black,700);label(c,'23:58',268,326,17,black,700,'right');
    for(let n=0;n<50;n++)box(c,18+5*n,378,1+seed(n+j)*3.6,64,black);
    c.restore();
  }
};

const consoleDesk:Study=(c,{t,tap,grow,turn,ghost,low})=>{
  box(c,0,0,960,678,'#15151c');
  c.translate(480,339);
  // Each channel pivots around the same axle. At maximum feedback the
  // eight tiny gain knobs surround one oversized master knob.
  for(let j=0;j<8;j++){
    const theta=sin(t*6-j*.83),level=Math.min(1,.53+.34*theta+.19*tap+.1*low);
    const col=j%2?'#ff8846':'#ffd170';
    const side=j-3.5,depth=1-.69*turn;
    c.save();
    c.translate(116*side*(1-turn)**2.3,0);
    c.rotate(turn*(side*PI/4+1.7*sin(t*3)*turn));
    c.translate(0,-224*turn+ghost*theta*9);
    c.scale(1-.17*turn,depth);c.translate(0,-339);
    box(c,-54,18,108,640,black,8);
    label(c,id(j+1),0,48,20,paper,700,'center');
    c.save();c.translate(0,121-18*grow*level);
    c.scale(1-.43*turn,1+.47*turn);
    dot(c,0,0,44,col);dot(c,0,0,35,'#25242a');
    points(c,[0,0,37*sin(theta*2),-37*cos(theta*2)],paper,9);
    c.restore();
    for(let k=0;k<21;k++){
      const pos=551-k*18;
      const fill=k>16?lacquer:col;
      box(c,-46,pos,41,13,k<level*21?fill:'#302c30',2);
      box(c,5,pos,41,13,k<(level*.84+.14*tap)*21?fill:'#302c30',2);
    }
    const y=560-373*level;
    box(c,-51,y-24,102,48,paper,5);
    box(c,-51,y-4,102,8,black);
    box(c,-42,593,84,46,ghost>.4||level>.7?lacquer:'#40404a',6);
    label(c,'M',0,617,23,paper,740,'center');
    c.restore();
  }
  if(turn>0){
    c.scale(turn,turn);
    dot(c,0,0,127,black);
    const angle=sin(t*5)*2.1+.3*tap;
    for(let j=-10;j<=10;j++){
      const a=j*.246;
      points(c,[105*sin(a),-105*cos(a),122*sin(a),-122*cos(a)],a<angle?lacquer:paper,9);
    }
    dot(c,0,0,91,paper);dot(c,0,0,73,'#26252c');
    points(c,[0,0,95*sin(angle),-95*cos(angle)],lacquer,17);
    dot(c,0,0,18+14*tap,lacquer);
  }
};

// A bitmap stencil separates into independently sized auto-layout cells.
const tiles:Study=(c,{t,tap,grow,turn,ghost})=>{
  const rows=['111101111','100101001','111101111','100101001','111101111','100000001','100000001','100000011'];
  for(let j=0;j<8;j++)for(let k=0;k<9;k++){
    const on=rows[j]![k]==='1';
    const phase=t*6+j*.6+k*.74;
    const x=112+k*92+32*sin(phase)*grow;
    const y=87+72*j+30*cos(phase)*turn;
    const v=.83+.16*sin(phase)+.12*tap;
    c.save();c.translate(x,y);c.rotate(turn*PI*.5*cos(phase));
    box(c,-41*v,-30*v,82*v,60*v,on?ghost>.38?peach:paper:'#2f243e',2+grow*26);
    if(!on)dot(c,0,0,5+tap*9,'#d271fb');
    c.restore();
  }
};

const prism:Study=(c,{t,tap,grow,turn,ghost})=>{
  c.translate(480,339);
  for(let j=0;j<31;j++){
    const u=j/30,phi=(u-.5)*(1+turn*4.9)+.25*sin(t*4);
    c.save();c.translate((u-.5)*730*(1-turn),75*cos(u*7+3*t)*grow);
    c.rotate(phi);c.translate(0,-66*turn-80*ghost);
    const hue=floor(310*frac(u+t/PI));
    const grad=fade(c.createLinearGradient(0,-178,0,225),'hsl('+hue+' 86% 68%)','hsl('+hue+' 85% 37%)',black);
    box(c,-40,-210,92,410,black,8);c.fillStyle=grad;c.fillRect(-36,-206,84,394);
    box(c,-36,120,84,69,paper);
    label(c,id(hue),-26,140,12,black,550);
    dot(c,0,171,4+3*tap,black);c.restore();
  }
};

const vase:Study=(c,{t,grow,turn,tap,ghost,low})=>{
  const ink='#211329',edge='#ffbdd0';
  box(c,0,0,960,678,ink);
  // As the blossom drinks, the vase shrinks. In the middle of the
  // phrase the flower is big enough to carry the vase upside down.
  c.translate(480,339);c.rotate(PI*turn);
  const zoom=.95-.09*sin(PI*turn)**2-.035*ghost;
  c.scale(zoom,zoom);
  const lip=-47+156*turn;
  const sway=sin(4*t)*95;
  const x=132*cos(3*t)*(1-.55*turn),y=-192+111*turn+9*sin(t*6);
  c.beginPath();c.moveTo(0,lip+20);c.quadraticCurveTo(sway,lip-117,x,y);stroke(c,lime,12);
  const width=237+65*grow+51*cos(t*6)+20*low;
  c.save();c.translate(0,lip);c.scale(1-.58*turn,1-.46*turn);
  for(let j=0;j<9;j++){
    const span=cos(j*.171);
    const neck=(58+19*sin(5*t))*span,r=width*span;
    c.beginPath();c.moveTo(-neck,0);
    c.bezierCurveTo(-28,113,-r,94,-r,193);
    c.bezierCurveTo(-r,285,-82*span,294,-89*span,337);
    c.lineTo(89*span,337);
    c.bezierCurveTo(82*span,294,r,285,r,193);
    c.bezierCurveTo(r,94,28,113,neck,0);c.closePath();
    if(!j){c.fillStyle='#991d55';c.fill()}
    stroke(c,j%3?'#ed648c':edge,j?4+2*tap:10);
  }
  box(c,-86,-10,172,23,edge,9);box(c,-119,326,238,25,edge,8);
  c.restore();
  const r=98+85*turn+10*tap+20*ghost;
  c.translate(x,y);c.rotate(t*2+.27*sin(t*4));
  for(let j=0;j<5;j++){
    c.rotate(TAU/5);
    c.beginPath();c.moveTo(-.13*r,0);
    c.bezierCurveTo(-.94*r,-.76*r,-.26*r,-1.28*r,0,-r);
    c.bezierCurveTo(.24*r,-1.25*r,.91*r,-.77*r,.13*r,0);
    c.fillStyle=j%2?edge:peach;c.fill();
  }
  dot(c,0,0,r*.31,lacquer);dot(c,0,0,r*.135,paper);
};

const designs=[flaps,cradle,curves,moons,radio,stubs,consoleDesk,tiles,prism,vase];
export function boardScreen(c:C,i:number,b:number,a:RenderInput){
  const s=score(b,a);
  const x=294,y=101,w=960,h=678;
  figBoard(c,i%3,b%16,()=>{
    c.save();crop(c,x,y,w,h);c.translate(x,y);
    box(c,0,0,w,h,black);
    designs[i]!(c,s);c.restore();
  },boards[i]!,()=>{
    bounds(c,x,y,w,h,newBlue,'#   '+groups[i]+'   /   01');
    if(i===1){
      c.translate(x+w/2,y+h/2);
      anchors(s).forEach(([u,v],k)=>remote(c,u,v,k,1.45+.2*s.turn,Math.atan2(-v,-u)+2.4,k%2===0));
    }
    if(i===2){c.translate(x,y);pathGuides(c,s)}
  });
}
