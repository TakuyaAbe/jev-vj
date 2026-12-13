import type { RenderInput } from '../types';

type C = CanvasRenderingContext2D;
const ink='#211317', blush='#ffe2e1', vermilion='#fa5840', leaf='#00ef55';
const {PI,sin,cos}=Math;
const tau=2*PI;
function stroke(c:C,d:string,fill?:string){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p)}
  c.stroke(p);
}
function disc(c:C,x:number,y:number,w:number,h:number,fill?:string,border=true){
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
  if(fill){c.fillStyle=fill;c.fill()}
  if(border)c.stroke();
}
function plum(c:C,x:number,y:number,r:number,angle:number){
  c.save();c.translate(x,y);c.rotate(angle);
  c.lineWidth=Math.min(3.4,r*.17);
  for(let i=0;i<5;i++){
    disc(c,0,-.62*r,r*.39,r*.46,blush);
    c.rotate(tau/5);
  }
  disc(c,0,0,r*.41,r*.41,vermilion);c.restore();
}
function stamp(c:C,x:number,text:string,stretch:number){
  c.save();c.translate(x,116);c.scale(1,stretch);
  c.lineWidth=3.3;disc(c,0,0,390,77);
  c.font='900 90px "Hiragino Mincho ProN","Yu Mincho",serif';
  c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
  const pitch=590/text.length;
  for(let i=0;i<text.length;i++){
    c.save();c.translate((i-(text.length-1)/2)*pitch,2);
    c.scale(pitch/108,.92);
    c.fillText(text[i]!,0,0);c.strokeText(text[i]!,0,0);c.restore();
  }
  c.restore();
}
function robe(c:C,x:number,mirror:number){
  c.save();c.translate(x,694);c.scale(mirror,1);
  stroke(c,'M-303 240 Q-251 4 -74 0 L0 160 L82 -1 Q231 7 291 217',blush);
  stroke(c,'M-75 0 L-43 -6 L-28 -134 H25 L48 -7 L82 -1 M-43 -6 L0 95 L48 -7',blush);
  c.lineWidth=9;c.strokeStyle=mirror>0?leaf:vermilion;
  stroke(c,'M-59 -2 L0 126 L64 -3');c.restore();
}
// The left hand holds an earcup. The right one scrubs the platter.
function groom(c:C,t:number,kick:number,drop:number,blink:number){
  c.save();c.translate(342,587);
  c.rotate(-.058*cos(t)+.11*drop);c.translate(0,7*sin(t*2)+12*kick);
  stroke(c,'M-96 -162 Q-120 -161 -97 -116 M94 -162 Q115 -162 95 -116');
  stroke(c,'M-93 -213 Q-81 -318 36 -365 L92 -214Z',blush);
  stroke(c,'M-93 -213 C-110 -90 -62 43 -37 54 Q-7 74 31 56 C77 32 108 -122 92 -213Z',blush);
  stroke(c,'M-93 -205 C-119 -64 -80 85 5 83 Q100 76 93 -211');
  stroke(c,'M-54 -143 l31 -8 M22 -151 l29 7 M5 -116 l-15 92 q1 15 23 2');
  for(const x of [-36,33])disc(c,x+9*drop,-119,5,7-blink*6,ink);
  stroke(c,'M-15 18 l34 -5');
  // The earcups slip in perfect unison after the record drops.
  const y=-130+162*drop;
  c.save();c.translate(0,y);
  stroke(c,'M-103 0 Q-95 111 0 113 Q98 111 103 0');
  for(const x of [-104,104]){
    disc(c,x,0,18,32,leaf);disc(c,x,0,8,18,blush);
  }
  c.restore();
  stroke(c,`M-183 158 Q-345 ${y+86} -136 ${y+5}`);
  disc(c,-134,y+5,20,17,blush);
  c.restore();
}
function bride(c:C,t:number,kick:number,drop:number,blink:number){
  c.save();c.translate(1258,593);
  c.rotate(.07*sin(t)-.078*drop);c.translate(0,7*cos(t*2)+10*kick);
  for(let i=0;i<4;i++){
    const x=i*9;
    stroke(c,`M-73 -186 Q${-106-x} -135 ${-96-x+12*cos(t)} 194 M73 -186 Q${109+x} -121 ${106+x+12*cos(t)} 194`);
  }
  stroke(c,'M-57 -263 L-38 -303 L-19 -264 L1 -304 L20 -264 L38 -303 L58 -258');
  stroke(c,'M-78 -196 Q-76 -266 0 -264 Q83 -264 79 -193 C100 -25 43 60 12 61 C-79 74 -84 -140 -78 -196Z',blush);
  stroke(c,'M-25 -211 Q-9 -225 15 -225 M-48 -157 l29 -7 M17 -165 l32 9 M0 -116 l-13 92 q2 9 24 0');
  for(const x of [-32,32]){
    disc(c,x,-129,26,27);
    stroke(c,`M${x-13} -128 q13 ${9*(1-blink)} 26 0`);
    disc(c,x*1.59,-60,13,8,vermilion,false);
  }
  stroke(c,'M-6 -129 q6 -5 12 0');
  disc(c,0,17,9+6*drop,11+7*kick,blush);
  c.restore();
}
function record(c:C,angle:number,bass:number){
  c.save();c.translate(800,788);
  disc(c,0,9,442,87,blush);disc(c,0,0,442,87,blush);
  c.save();c.scale(1,87/442);c.rotate(angle);
  for(let i=0;i<10;i++){
    c.lineWidth=i%3===0?5:2;
    c.beginPath();c.arc(0,0,140+28*i+6*bass,i*.28,5.53+i*.28);c.stroke();
  }
  c.fillStyle=leaf;c.beginPath();c.arc(0,0,420,-.17,.15);c.lineTo(135,20);c.lineTo(135,-22);c.fill();
  c.restore();
  disc(c,0,0,109+12*bass,23,vermilion);
  stroke(c,'M-6 -1 V-27 H6 V-1',blush);disc(c,0,-27,6,3,ink);
  c.restore();
}
function ease(x:number){
  const u=Math.min(1,Math.max(0,x));return u*u*(3-2*u);
}
export function drawNeedle(c:CanvasRenderingContext2D,b:number,a:RenderInput){
  const t=b*tau/8, p=b%32;
  const lift=ease((p-9)/4)-ease((p-25)/3);
  const touch=ease((p-14)/2)-ease((p-24)/1.2);
  const slip=ease((p-16)/1.5)-ease((p-22)/2);
  const blink=Math.exp(-((b%8-5.5)**2)*38);
  c.fillStyle=blush;c.fillRect(0,0,1600,900);
  c.strokeStyle=ink;c.lineCap='round';c.lineJoin='round';c.lineWidth=5;
  const squeeze=.04*sin(t)+a.bass*.09;
  stamp(c,421,'電子音楽',1+squeeze);stamp(c,1179,'映像大宴会',1-squeeze);
  for(let i=0;i<7;i++){
    const x=[111,560,680,850,1025,1462,1490][i]!;
    const y=[305,551,310,619,289,392,622][i]!;
    plum(c,x+24*cos(t/4+i),y+27*sin(t/2+i*3),16+5*sin(i+t)+7*a.high,t*.5+i);
  }
  robe(c,342,1);robe(c,1258,-1);
  groom(c,t,a.bass,slip,blink);bride(c,t,a.bass,touch,blink);
  const scratch=touch*.69*sin(4*t);
  record(c,t*2+scratch,a.bass);
  const handX=620+32*sin(t)+69*scratch,handY=747-33*(1-touch)*(1+cos(t));
  stroke(c,`M473 729 Q503 581 ${handX} ${handY}`);
  disc(c,handX,handY,25,19,blush);
  stroke(c,`M${handX-8} ${handY+7} v10 m14 -9 v10`);
  // A ceremonial fan turns upside down to become the cartridge.
  const x=921+56*sin(t/2)*(1-lift)+lift*(65-50*touch);
  const y=516+26*cos(t)*(1-lift)+lift*(121+64*touch);
  stroke(c,`M1145 730 Q${963-78*lift} ${780-58*lift} ${x} ${y}`);
  c.save();c.translate(x,y);c.rotate(-PI*lift+.085*sin(t)*(1-lift));
  stroke(c,'M-12 -9 L-37 -53 V-135 H37 V-53 L12 -9Z',blush);
  c.fillStyle=vermilion;c.fillRect(-34,-112,68,56);
  stroke(c,'M0 -13 V-53 M-15 -48 L-5 -12 M15 -48 L5 -12');
  disc(c,0,-135,37,9,ink);
  stroke(c,'M0 -140 V-157');disc(c,0,0,26,18,blush);
  c.restore();
}
