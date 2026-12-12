import {type C, TAU, box, dot, ellipse, fade, fill, grain, label, line, points, ramp, type} from './print-tools';
import {pizza,hishi,sakura} from './mochi';

const {sin,cos,PI}=Math;
let plate:HTMLCanvasElement|undefined;
// A spring landscape with a reflected print in the lake and a backlit canopy.
export function springPrint(){
  if(plate)return plate;
  const el=document.createElement('canvas');el.width=1200;el.height=720;
  const c=el.getContext('2d')!;
  let seed=903;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  c.fillStyle=fade(c.createLinearGradient(0,0,0,497),'#213e8f','#7895cf','#fdb3a8','#ffeec6');
  c.fillRect(0,0,1200,720);
  const glow=c.createRadialGradient(438,282,45,438,282,328);
  glow.addColorStop(0,'#fff1a5ed');glow.addColorStop(1,'#ffb66100');
  c.fillStyle=glow;c.fillRect(0,0,1024,590);
  dot(c,438,282,130,'#fffad1');
  for(let k=0;k<128;k++)ellipse(c,rand()*1200,120+rand()*287,rand()*253,rand()*4,'#fff8cc40');
  for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(0,490);
    for(let x=0;x<1205;x+=4)c.lineTo(x,367+j*42+44*sin(x/98+j*2)+13*cos(x/41)+rand()*9);
    c.lineTo(1200,490);c.fillStyle=['#c0849d','#ac7893','#7e5d83'][j]!;c.fill();
  }
  fill(c,'M108 470 Q435 377 605 222L627 195 649 190 677 194 687 191 714 197Q919 396 1200 444V500H108Z',
    fade(c.createLinearGradient(702,190,680,484),'#383464','#635981','#aa7590'));
  fill(c,'M664 191L714 197Q919 396 1200 444L1200 491L856 454L690 282L776 395L673 253L609 368Z','#24387685');
  fill(c,'M507 304L627 195 649 190 677 194 687 191 714 197 843 314 749 252 769 288 703 233 717 279 674 226 630 307 645 243 586 316 602 257Z','#ffeeda');
  for(let j=0;j<50;j++){
    const x=625+rand()*86;
    line(c,'M'+x+' '+(197+rand()*11)+' l'+((x-664)*rand()*3)+' '+(20+rand()*75),j%3?'#fffbe470':'#a6b1e257',rand()*5);
  }
  fill(c,'M0 377Q223 418 376 443T765 451Q920 440 1200 341V490H0Z','#3c3969');
  for(let j=0;j<532;j++){
    const x=1200*rand(),y=463-69*cos(x*.005)+rand()*24;
    const h=8+rand()*24;
    points(c,[x-8,y+h,x,y-h,x+8,y+h],'#3c3969');
  }
  box(c,0,470,1200,20,'#242944');
  // Reflect only rows above the waterline, never a recursive copy.
  for(let y=490;y<720;y+=2){
    const dx=rand()*38-19;
    c.drawImage(el,0,486-(y-490)*1.54,1200,3,dx-23,y,1246,2);
  }
  c.fillStyle=fade(c.createLinearGradient(0,490,0,720),'#374c90a1','#88a4e07a','#172243ad');c.fillRect(0,490,1200,230);
  for(let j=0;j<460;j++)box(c,1200*rand(),492+rand()*229,1+rand()*90,.7+rand()*1.2,'#ffdcbb72');
  for(let j=0;j<137;j++)box(c,434+104*(rand()-rand()),490+rand()*219,4+rand()*63,rand()*4,'#fff4bbbf');
  // Small ferry in silhouette.
  fill(c,'M595 567H784L757 580H623Z','#171a35');
  line(c,'M674 516V572M670 519L618 563M676 528L744 562','#181832',3);
  fill(c,'M680 522 L742 559H681Z','#fff0c3');
  for(let j=0;j<9;j++){
    const x=253+rand()*292,y=118+rand()*112;
    line(c,'M'+x+' '+y+'q8 -4 13 3q7 -8 15 -8','#292754',2);
  }
  fill(c,'M0 710 Q108 559 111 328Q123 241 170 181L214 43L136 0Q80 336 0 351Z','#251a3a');
  line(c,'M1205 682Q1159 384 1097 273L992 203L847 149','#362037',17);
  function blossom(x:number,y:number,r:number,col:string) {
    c.save();c.translate(x,y);c.rotate(x+y);
    for(let k=0;k<5;k++){
      c.rotate(TAU/5);ellipse(c,0,-r*.58,r*.36,r*.55,col);
    }
    dot(c,0,0,r*.23,'#ffd980');c.restore();
  }
  for(let k=0;k<20;k++){
    const side=k%2?1:-1;
    const h=rand()*318,w=132+rand()*356,root=side===1?0:1200;
    const tip=root+side*w;
    line(c,'M'+root+' '+(h+214)+'Q'+(root+side*83)+' '+(h+41)+' '+tip+' '+(h-63),'#2d1937',3+rand()*11);
    for(let j=0;j<90;j++){
      const t=rand(),x=root+side*(w*t+rand()*161-80),y=h-65+110*(1-t)+63*(rand()-rand());
      if(y<0||x<0||x>1200)continue;
      blossom(x,y,2+rand()*14,['#d03264','#ff6a86','#ffb2b5','#fff4e1','#e84575'][j%5]!);
    }
  }
  for(let j=0;j<98;j++)ellipse(c,1200*rand(),720*rand(),2+rand()*4,4+rand()*6,'#ffd4dccf',TAU*rand());
  grain(c,.13);
  return plate=el;
}

let poster:HTMLCanvasElement|undefined;
function menuBackdrop(){
  const el=document.createElement('canvas');el.width=1200;el.height=720;
  const c=el.getContext('2d')!;
  box(c,0,0,1200,720,'#ed353b');
  for(let k=0;k<12;k++)for(let j=0;j<7;j++)if((k+j)%2)box(c,k*100,j*110,100,110,'#ff7452');
  dot(c,879,354,327,'#fff2bf');
  const cream='#fff6da';
  box(c,31,31,511,658,'#c52032');
  label(c,'S P R I N G     /     S P E C I A L             03 . 03',59,71,17,cream,690);
  for(const [k,s] of ['OKACHI','DOMINO','CLUB'].entries())type(c,s,59,110+k*138,449,124,cream);
  hishi(c,158,609,147);sakura(c,388,607,144);
  grain(c,.11);
  return el;
}
export function menuPrint(c:C,b:number,p:number,photo?:CanvasImageSource,pw=1,ph=1){
  c.drawImage(poster??=menuBackdrop(),0,0);
  if(photo){
    const s=Math.max(1200/pw,720/ph);
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=.48;
    c.drawImage(photo,(1200-pw*s)*.5,(720-ph*s)*.5,pw*s,ph*s);c.restore();
  }
  const lift=ramp(b,3.5,5.25)-ramp(b,11.4,13.25);
  const cross=ramp(b,5,8.25)-ramp(b,9,11.75);
  c.save();c.translate(869,363);
  c.rotate(-PI/2*(1-ramp(b,0,3.5))+1.5*PI*ramp(b,13.25,16));
  pizza(c,0,0,596+p*34,lift,{
    x:-lift*(147+36*p)-468*cross,
    y:lift*(-104-70*p+112*cross+87*sin((b-8)*.83)),
    angle:.54*lift*sin((b-8)*.85),
    scale:1+lift*(.12+.56*cross+.3*p),
  });
  c.restore();
}
