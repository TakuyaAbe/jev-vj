import type {RenderInput} from '../../types';
import {type C,TAU,ink,paper,vermilion,mincho,box,label,type,line,dot,points,grain,ramp,cursor} from './print-tools';

export const vectorFiles=[
  ['線のいぬ','ひと筆の犬。しっぽの拍が遅れて届く。アンカーを引くと胴だけがのびる'],
  ['山の印','三本の折り扇を閉じると山の字が残る。山上の小さな劇場のための印'],
  ['花暦','十二枚の花弁を一日一目盛ずつ積む。暦が一年分の花火になる'],
  ['茶箱','紙の展開図をかぶせ蓋に折り上げる。帯の模様は角をまたいでつながる'],
  ['全員こっち見た','一本の曲線をつまみ上げたら、いっせいに目が合った'],
] as const;
const {cos,sin,PI,abs}=Math;
type P=[number,number];

// Resample one unbroken pen path at an uneven 8 drawings per second.
// The loose tail remembers the preceding beat after the snout has stopped.
function dog(c:C,b:number,a:RenderInput) {
  const step=Math.floor(b*4),t=step/4;
  const nose=213+128*sin(PI*t/4)-85*a.bass, tail=867+83*sin((t-.72)*PI/4);
  const x=nose,y=375-74*abs(sin(PI*t*.5))-a.beatPulse*26;
  const run=sin(PI*t), h=584;
  const wag=58*sin((t-.42)*PI);
  const p:P[]=[
    [x-43,y-1],[x+62,y+9],[x+90,y-101],[x+153,y-123],[x+203,y-93],
    [x+206,y+17],[x+148,y+45],[x+149,y-92],[x+245,y-64],
    [x+264,y-46],[tail-149,300-37*run],[tail-28,320],[tail+51,307],[tail+91+wag,198],
    [tail+74+wag,124],[tail+52+wag,203],[tail+104,352],[tail+80,452],
    [tail+140-61*run,h],[tail+23-61*run,h],[tail-24,442],
    [tail-91,434],[tail-84+56*run,h-70],[tail-171+56*run,h-61],[tail-136,436],
    [tail-243,480],[x+314,438],[x+373-74*run,h-23],[x+265-72*run,h-12],[x+265,428],
    [x+211,444],[x+195+68*run,h+6],[x+108+65*run,h],[x+169,427],
    [x+163,y+69],[x+97,y+48],[x+52,y+67],[x-29,y+50],[x-43,y-1],
  ];
  box(c,0,0,1248,744,'#fdfcf7');
  c.lineJoin='round';c.lineCap='round';
  const path=new Path2D();path.moveTo(p[0]![0],p[0]![1]);
  for(let j=1;j<p.length;j++){
    const [x0,y0]=p[j-1]!, [x1,y1]=p[j]!;
    const n=Math.max(3,Math.floor(Math.hypot(x1-x0,y1-y0)/12));
    for(let k=1;k<=n;k++){
      const u=k/n;
      path.lineTo(x0+(x1-x0)*u+sin(8*u+j*.8+step)*1.7,y0+(y1-y0)*u+sin(9*u+j+step)*2.2);
    }
  }
  c.lineWidth=5+.9*sin(t);c.strokeStyle='#171412';c.stroke(path);
  dot(c,x+112,y-41,5,ink);dot(c,x-40,y+3,12,ink);
  if(b<5||b>=13){
    const blue='#0c61ff';
    c.lineWidth=1.4;c.strokeStyle=blue;c.stroke(path);
    for(const [x0,y0] of p)box(c,x0-4,y0-4,8,8,blue);
    line(c,'M'+(x-43)+' '+(y-1)+' l-43 -45',blue,2);
    cursor(c,x-86,y-46,true);
  }else if(b>8&&b<11.3){
    const red='#ff3304';
    for(let k=0;k<3;k++){
      const r=33+15*k+21*a.beatPulse;
      points(c,[x-88-r,y-24*(k-1),x-77-2*r,y-63*(k-1)+3*run],red,4);
    }
  }
  grain(c,.072);
}
function hill(c:C,b:number,a:RenderInput){
  const progress=ramp(b,1,9)*(1-ramp(b,13,16));
  const warm='#df4825',black='#2c2522';
  box(c,0,0,1248,744,'#f6f0df');
  c.save();c.translate(624,376-63*progress);
  const shrink=1-.26*progress;c.scale(shrink,shrink);
  for(let j=0;j<3;j++){
    const height=j===1?508:344;
    const f=1-ramp(progress,.11*j,.74+.11*j);
    c.save();c.translate((j-1)*213,219);
    const open=f*(.53+.06*a.bass);
    for(let k=-10;k<=10;k++){
      const angle=open*k/10;
      points(c,[0,0,height*sin(angle)-31,-height*cos(angle),height*sin(angle+.075*open)+31,-height*cos(angle+.075*open)],k%2===0?warm:'#ffbb5e');
    }
    c.restore();
  }
  box(c,-244,155,488,64,warm);
  c.restore();
  c.save();c.globalAlpha=ramp(progress,.5,1);
  type(c,'山 上 劇 場',418,555,409,54,black,mincho,650);
  label(c,'Y A M A G A M I     T H E A T R E',624,658,19,black,650,'center');
  c.restore();
  label(c,'VI   /   01',40,44,15,black,550);
  label(c,'基本形　　朱一色',1208,44,15,black,500,'right');
  grain(c,.105);
}
function calendar(c:C,b:number,a:RenderInput){
  const indigo='#101332',mint='#eaffb7';
  box(c,0,0,1248,744,indigo);
  const open=ramp(b,0,9)*(1-ramp(b,13.5,16)),m=Math.floor(11.999*open);
  const shade=['#80c4ff','#d5d2fb','#ff7f9a','#ffc4ac','#a5e194','#77cbb2','#4b8edc','#ffd517','#fdad53','#ed6239','#c983bb','#ece0c3'];
  type(c,String(m+1).padStart(2,'0'),38,48,240,163,shade[m]!);
  type(c,'花　暦',48,266,202,72,paper,mincho,500);
  for(let k=0;k<12;k++){
    box(c,46+k%4*46,511+Math.floor(k/4)*49,39,41,shade[k]!);
    label(c,String(k+1),66+k%4*46,533+Math.floor(k/4)*49,18,indigo,k===m?850:450,'center');
  }
  label(c,'BOTANICAL CALENDAR',47,688,16,mint,500);
  c.save();c.translate(789,371);c.rotate(-open*TAU);
  for(let k=0;k<365;k++){
    const j=Math.floor(k*12/365),t=TAU*k/365;
    c.save();c.rotate(t);
    const f=ramp(open*365+27,k,k+26);
    const r=112+f*(150-45*cos(t*12)+24*sin(t*5)+a.bass*31);
    box(c,-.85,42,1.7,r-42,f?shade[j]!:'#454767');
    dot(c,0,r,1.5+f*2.2,shade[j]!);
    if(k%5===0)box(c,-1,342,2,11,mint);
    c.restore();
  }
  dot(c,0,0,34+11*a.beatPulse,shade[m]!);
  c.restore();
}
function packageTea(c:C,b:number,a:RenderInput){
  const fold=ramp(b,3,9)*(1-ramp(b,12,16)),dark='#172d20',green='#b4cb5e';
  box(c,0,0,1248,744,'#e8e2d1');
  const theta=fold*(.65+.32*sin(b*PI/4)),cs=cos(theta),sn=sin(theta);
  const dep=fold*.43,height=360,ww=295;
  c.save();c.translate(617-60*fold,368-40*fold);c.scale(1+fold*.33,1+fold*.33);
  const panel=(x:number,y:number,xx:number,xy:number,yx:number,yy:number,w:number,h:number,id:number)=>{
    c.save();c.transform(xx,xy,yx,yy,x,y);
    c.beginPath();c.rect(0,0,w,h);c.clip();
    box(c,0,0,w,h,id===0?paper:id===1?'#78944f':dark);
    for(let k=0;k<27;k++){
      c.beginPath();c.arc(32,w*.94,53+7*k+a.bass*13,0,TAU);
      c.strokeStyle=id===0?green:'#e7fca0';c.lineWidth=k%4===0?4:1.5;c.stroke();
    }
    if(id===0){
      box(c,119,0,60,h,dark);
      for(let j=0;j<4;j++)label(c,'春摘煎茶'[j]!,149,41+j*34,27,paper,600,'center');
      dot(c,149,302,17,vermilion);
      label(c,'葉',149,303,19,paper,600,'center');
    }else if(id===1)label(c,'葉  04',w/2,37,16,paper,500,'center');
    if(fold<.3){c.setLineDash([11,6]);c.lineWidth=3;c.strokeStyle='#e9558a';c.strokeRect(0,0,w,h)}
    c.restore();
  };
  const x=-ww*cs/2,y=-height/2-ww*sn*dep/2;
  const wing=146;
  if(fold<1){
    panel(x-(1-fold)*wing,y,1-fold,0,0,1,wing,height,-1);
    panel(x,y+height,cs,sn*dep,0,1-fold,ww,143,-1);
  }
  panel(x,y,cs,sn*dep,sn*fold,-cs*dep*fold-(1-fold),ww,146,2);
  panel(x+ww*cs,y+ww*sn*dep,(1-fold)+sn*fold,-dep*cs,0,1,wing,height,1);
  panel(x,y,cs,sn*dep,0,1,ww,height,0);c.restore();
  label(c,'03　紙器設計　／　山の茶',37,46,19,dark,550);
  label(c,'FOLD     '+Math.round(fold*90)+'°',1205,699,20,dark,600,'right');
  grain(c,.13);
}
// One editable curve, repeated across the artboard. Each copy opens and
// follows the handle a fraction later. Only one eye refuses to look away.
function stare(c:C,b:number,a:RenderInput){
  const black='#0b0c13', blue='#135bff', red='#ff2e14', white='#ffffec';
  box(c,0,0,1248,744,'#191727');
  const t=b*TAU/16;
  const face=ramp(b,7.5,8)*(1-ramp(b,13.5,15.1));
  const close=ramp(b,9,11.7)*(1-ramp(b,12.1,14.5));
  const zoom=1+3.7*close;
  const drag=ramp(b,.3,2.8)*(1-ramp(b,6.5,7.7));
  const hx=53+42*sin(t*3)*drag,hy=-26-95*drag+21*sin(t*6);
  const mx=624+hx+503*sin(t*3)*(1-drag),my=372+hy+235*sin(t*4)*(1-drag);
  c.save();c.translate(624,372);c.scale(zoom,zoom);
  c.lineJoin='round';c.lineCap='round';
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
    const x=248*i+(j%2)*124,y=153*j;
    const main=i===0&&j===0,d=Math.hypot(x,y)/247;
    const delay=d*.47;
    const open=ramp(b-delay,.7,2.6)*(1-ramp(b-delay*.26,13.25,15.1));
    const blink=1-Math.max(0,1-abs(b-6-delay*.38)*3.5);
    const look=main?face:ramp(b,7.5+d*.035,8.1)*(1-ramp(b,13.5,15.1));
    const skew=(1-look)*23*sin(3*t+d+i*3);
    const lift=73*open*blink+4;
    const bend=(1-open)*39*sin(t*4+d*2-1.6);
    c.save();c.translate(x,y);c.rotate(.18*(1-look)*sin(t*4+i+j));
    const left=-58+skew;
    const right=main?53+(hx-53)*drag:58+skew;
    const peak=main?-lift+bend+(hy+78)*drag:-lift+bend;
    const upper='M-111 0 C'+left+' '+(-lift+bend)+' '+right+' '+peak+' 111 0';
    const lower=' C'+right+' '+(lift+bend)+' '+left+' '+(lift+bend)+' -111 0Z';
    const mask=new Path2D(upper+lower);
    c.fillStyle=white;c.fill(mask);
    c.save();c.clip(mask);
    const targetX=mx-624-x,targetY=my-372-y,dist=Math.hypot(targetX,targetY,115);
    const u=targetX/dist*64*(1-look),v=targetY/dist*29*(1-look)+bend*.72;
    const r=38+look*6+4*a.beatPulse;
    dot(c,u,v,r,main?red:black);
    if(main){
      for(let n=0;n<29;n++){
        const phi=TAU*n/29+t;
        points(c,[u+22*cos(phi),v+22*sin(phi),u+(r-3)*cos(phi),v+(r-3)*sin(phi)],black,1.1);
      }
      dot(c,u,v,20+6*a.bass,black);
    }
    dot(c,u-8,v-12,7,white);c.restore();
    line(c,upper+lower,'#070610',8);line(c,upper,open<.32?'#d2423b':black,10+9*open+6*a.bass);
    if(main&&b<7.8){
      const control=[-111,0,left,-lift+bend,right,peak,111,0];
      points(c,control.slice(0,4),blue,2);points(c,control.slice(4),blue,2);
      line(c,upper,blue,1.65);dot(c,left,-lift+bend,5,blue);dot(c,right,peak,5,blue);
      for(const k of [-111,111]){box(c,k-6,-6,12,12,blue);box(c,k-4,-4,8,8,white)}
      cursor(c,right+(mx-624-right)*(1-drag),peak+(my-372-peak)*(1-drag),drag>.3);
    }
    c.restore();
  }
  c.restore();
}
export const pathFiles=[dog,hill,calendar,packageTea,stare];
