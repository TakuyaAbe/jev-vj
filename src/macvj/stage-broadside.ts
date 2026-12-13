import type { RenderInput } from '../types';

type C = CanvasRenderingContext2D;
const { PI, sin, cos } = Math;
const paper = '#f8defb', green = '#00f446', pink = '#ff26cf', black = '#24111d';
const planes = [pink,'#fffefe',green];
const mix = (x:number,y:number,t:number) => x+(y-x)*t;
function ease(x:number){
  const t=Math.min(1,Math.max(0,x));
  return t*t*t*(10+t*(-15+6*t));
}
function hold(b:number,from:number,to:number,ramp=2.5){
  return ease((b-from)/ramp)-ease((b-to)/ramp);
}

// Three round-ended pieces of lettering. Keep the counters open even at
// the narrowest point in the turn from vertical to horizontal setting.
const words = [
  new Path2D('M25 6Q20 15 4 21 M18 15Q33 13 44 15L43 36Q42 45 31 40 M14 22L13 32L33 31L33 21 M24 19Q27 38 10 44 M24 48Q18 56 4 60 M17 55L44 55L42 78Q41 84 31 80 M13 64L13 73L33 71L33 63 M24 62Q25 81 10 94 M64 6Q60 21 47 29 M78 6L72 21 M56 22L55 94 M55 23L95 23 M56 44L92 44 M56 65L92 65 M57 87Q77 86 96 88 M74 25L74 85'),
  new Path2D('M31 5Q24 14 10 23 M26 13L45 15Q40 39 4 55 M15 30L24 37 M25 22L34 29 M55 16L63 6 M65 11Q93 7 78 30 M54 17Q70 40 96 52 M37 45L64 45 M13 60L87 60 M51 61Q53 102 37 91 M30 72Q26 82 12 91 M70 73Q77 86 88 90'),
  new Path2D('M24 12C22 33 17 76 36 60 M74 8C81 48 76 84 36 94'),
];

let fibre:HTMLCanvasElement|undefined;
function stock(){
  if(fibre)return fibre;
  const tile=document.createElement('canvas');
  tile.width=tile.height=257;
  const g=tile.getContext('2d')!;
  let seed=216;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<4200;i++){
    g.fillStyle=i%2?'#fff9ef28':'#671f4713';
    g.fillRect(257*random(),257*random(),.8+random(),.7+random());
  }
  return fibre=tile;
}

// The two outlines are printing guides until the bottom diamond opens.
// Each ideograph has its own advance so the short line can fill its oval.
function caption(c:C,label:string,x:number,y:number,w:number,h:number,turn:number,ink=black){
  c.save();
  c.translate(x,y);c.rotate(turn);
  c.lineWidth=ink==='#fff'?9:2.6;
  c.strokeStyle=ink;
  c.beginPath();c.ellipse(0,0,w/2,h/2,0,0,2*PI);c.stroke();
  c.fillStyle=ink;
  c.textAlign='left';c.textBaseline='alphabetic';
  c.font='900 128px "Hiragino Mincho ProN", "YuMincho", serif';
  const advance=.81*w/label.length;
  for(let i=0;i<label.length;i++){
    const ch=label[i]!, m=c.measureText(ch);
    c.save();
    c.translate((i-(label.length-1)/2)*advance,0);
    c.scale(advance*.77/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight||128),
      h*.51/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent||128));
    const left=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)*.5;
    const top=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5;
    c.fillText(ch,left,top);
    if(ink==='#fff'){c.lineWidth=3;c.strokeText(ch,left,top)}
    c.restore();
  }
  c.restore();
}

export function banquetLogo(){
  const mark=document.createElement('canvas');
  mark.width=1800;mark.height=326;
  const c=mark.getContext('2d')!;
  caption(c,'電子音楽',455,163,893,306,0,'#fff');
  caption(c,'映像大宴会',1345,163,893,306,0,'#fff');
  return mark;
}

// Narrow display capitals with a high waist and a curved lower terminal.
// Advancing each line by its actual width keeps CLUB on the same grid.
const caps:Record<string,string>={
  O:'M31 0 Q60 0 60 47 Q60 100 30 100 Q1 100 1 52 Q1 0 31 0 M32 5 Q16 6 16 49 Q16 95 30 95 Q45 95 45 50 Q45 5 32 5',
  K:'M0 0H21L18 5V40C37 37 43 17 40 0H60Q53 30 31 41L59 100H41L18 46V96L21 100H0L3 95V6Z',
  A:'M0 100Q0 24 30 0H42Q54 68 63 100H45L35 55H12Q9 83 17 100Z M13 49H34L26 15Q16 29 13 49',
  C:'M58 33Q50 4 35 5Q14 6 17 56Q20 95 40 92Q54 91 60 70Q57 100 34 100Q3 100 1 55Q-1 1 35 0Q46 0 57 6Z',
  H:'M0 0H22L18 6V41H41V6L38 0H60L56 6V94L60 100H38L41 94V47H18V94L22 100H0L3 94V6Z',
  I:'M1 0H22L19 6V94L22 100H0L4 94V6Z',
  D:'M0 0H19Q61 1 61 42Q61 97 0 100L3 94V6Z M18 5V92Q46 84 46 44Q46 5 18 5',
  M:'M0 100L9 0H24L36 67L51 0H64L74 100H57L51 26L33 100H29L13 24L13 100Z',
  N:'M1 100L4 0H17L48 70L45 0H57L55 100H46L12 24L15 100Z',
  L:'M0 0H23L19 6V94Q45 94 52 76L49 100H0L4 95V6Z',
  U:'M0 0H22L18 6V65Q18 95 34 95Q51 95 49 60L46 0H59L57 65Q56 100 30 100Q3 100 3 64V6Z',
  B:'M1 0H29Q56 0 56 19Q56 35 32 41Q59 43 59 67Q59 97 16 100H0L4 94V5Z M18 5V39Q42 39 42 19Q42 3 18 5 M18 45V95Q44 92 44 67Q44 45 18 45',
};
let masthead:HTMLCanvasElement|undefined;
function stacked(){
  if(masthead)return masthead;
  const mark=document.createElement('canvas');
  mark.width=1440;mark.height=1040;
  const c=mark.getContext('2d')!;
  c.scale(3.7,3.27);c.fillStyle=black;
  for(const [i,word] of ['OKACHI','DOMINO','CLUB'].entries()){
    const letters=Array.from(word);
    const advance=(ch:string)=>ch==='I'?30:ch==='M'?80:ch==='L'?56:66;
    let x=(392-letters.reduce((width,ch)=>width+advance(ch),0))/2;
    for(const ch of letters){
      c.save();c.translate(x,2+i*107);
      c.fill(new Path2D(caps[ch]!),'evenodd');
      c.restore();x+=advance(ch);
    }
  }
  return masthead=mark;
}

export function drawBroadside(c:C,b:number,a:RenderInput){
  const brand=stacked();
  const t=PI*b/8;
  const fan=hold(b,3,13), announce=hold(b,17,28,3), spill=hold(b,33,45,3), bow=hold(b,49,59,3);
  c.fillStyle=paper;c.fillRect(0,0,1600,900);
  const bottom=mix(725,470,announce);
  for(let i=0;i<3;i++){
    const drift=sin(t+.55*i);
    const x=800+(i-1)*sin(t)*146*(fan+spill);
    const y=(i===2?bottom:191+262*i)+(18+14*a.bass)*drift;
    const rx=740+(40+18*a.mid)*cos(2*t+i)+spill*341;
    const ry=116+cos(2*t+i)*12+34*a.bass+spill*68+(i===2?announce*170:0);
    c.save();
    c.translate(x,y);
    c.rotate(.115*drift*(fan+bow)+spill*.18*cos(t+1.3*i));
    c.fillStyle=planes[i]!;
    c.beginPath();c.moveTo(-rx,0);c.lineTo(0,-ry);c.lineTo(rx,0);c.lineTo(0,ry);
    c.closePath();c.fill();c.restore();
  }
  const width=706+33*sin(t)+430*spill-346*announce-107*(fan+bow);
  const cx=800+338*bow-345*fan;
  const cy=323+14*cos(t)-167*announce;
  c.drawImage(brand,cx-width/2,cy-width*.358,width,width*.716);
  c.strokeStyle=green;c.lineCap='round';c.lineJoin='round';
  for(let i=0;i<3;i++){
    const j=i-1, u=sin(2*t-.38*i);
    const split=hold(b-.16*i,3,13)-hold(b-.16*i,49,59);
    const across=hold(b-.24*i,17,28,3)+hold(b-.24*i,33,45,3);
    const x=800+split*340+j*across*(481-124*announce)+18*u;
    const y=328+j*203*(1-across)+announce*430+18*cos(t-.36*i);
    const w=345+43*u+168*spill+82*Math.abs(split)-76*announce;
    const h=174-15*u+310*spill+21*a.bass;
    c.save();
    c.translate(x,y);c.rotate(.037*u);
    c.scale(w/100,h/100);c.translate(-50,-50);
    c.lineWidth=i===2?11:8.4;
    if(announce>0){
      c.save();c.translate(1,1);c.globalAlpha=announce;c.strokeStyle=black;
      c.lineWidth+=2.7;c.stroke(words[i]!);c.restore();
    }
    c.stroke(words[i]!);c.restore();
  }
  const link=sin(t)*.028;
  const radius=330+45*announce+13*cos(t);
  const height=115+156*announce+12*sin(2*t)+20*a.bass;
  const y=bottom+15*sin(2*t);
  caption(c,'電子音楽',800-radius*.986,y,radius*2,height,link);
  caption(c,'映像大宴会',800+radius*.986,y,radius*2,height,-link);
  c.fillStyle=c.createPattern(stock(),'repeat')!;
  c.fillRect(0,0,1600,900);
}
