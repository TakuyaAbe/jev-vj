import {TAU,type C,box,ramp,points,dot,ellipse,fade,grain} from './print-tools';
import type {Plate} from './after-print';

const {PI,sin,cos,abs,min,max,floor,sqrt}=Math;
const midnight='#090b17',ivory='#f3eed7',orange='#ff471d',pink='#ff76aa',acid='#e9fa33';
const bg=(c:C,col:string)=>box(c,0,0,1248,744,col);
const stroke=(c:C,col:string,w:number)=>{c.lineWidth=w;c.strokeStyle=col;c.stroke()};

// A single closed cord is drawn from back to front in two passes. Crossings
// are carried by the path itself, so the knot can turn without changing sign.
const mizuhiki:Plate=(c,{t,peak,rise,low,kick})=>{
  bg(c,'#1b0c13');c.translate(623,367);
  c.rotate(.22*sin(t*3));c.lineCap='butt';c.lineJoin='round';
  for(let pass=0;pass<2;pass++)for(let j=0;j<6;j++){
    if((j%2)!==pass)continue;
    for(let k=-1;k<9;k++){
      const m=k<0?0:(k-4)*7;
      c.beginPath();
      const start=pass===0?-3:k===-1?5:0;
      for(let l=start;l<=66-start;l++){
        const a=TAU*(j+l/66)/6;
        const d=251-131*cos(a*3)+m+18*low+kick*5;
        const x=1.49*d*sin(a*2)+rise*119*cos(a*3+t*3);
        const y=.88*d*cos(a*2)+peak*61*sin(a*5);
        if(l===start)c.moveTo(x,y);else c.lineTo(x,y);
      }
      stroke(c,k<0?'#1b0c13':k<3?'#ff2d17':k<6?'#f58056':ivory,k<0?69:4.4);
    }
  }
};

const warbler:Plate=(c,{t,rise,peak,low,kick,air})=>{
  const ink='#141e0e',lime='#e4f970';
  bg(c,ink);c.lineCap='round';c.lineJoin='round';
  // The echo has a smaller beak of its own. Anchor both ends of the
  // whistle to the open mouths, including while the second bird hops in.
  function sing(x:number,y:number,size:number,phase:number,col:string){
    const lift=sin(phase)*31-18*kick,beak=28+34*low+22*abs(sin(phase*2));
    c.save();c.translate(x,y);c.scale(size,abs(size));
    for(const side of [-1,1]){
      const p=side*61-72,toe=p-15+25*sin(side*phase);
      points(c,[p,188+lift,toe,305,toe+72,288,toe,305,toe+62,323],col,14);
    }
    c.translate(0,lift);
    c.beginPath();c.moveTo(199,-38);
    c.bezierCurveTo(203,-306,-104,-306,-147,-47);
    c.quadraticCurveTo(-194,24,-422,-102+lift);
    c.quadraticCurveTo(-393,41,-318,88);
    c.bezierCurveTo(-240,316,174,278,199,8);c.closePath();
    c.fillStyle=col;c.fill();
    points(c,[170,-42,304,-21-beak,197,-9,303,-10+beak,170,10],orange);
    const flap=145+68*rise+60*sin(phase+1)+38*air;
    c.beginPath();c.moveTo(-46,70);
    c.quadraticCurveTo(-288,49,-268,-flap);
    c.quadraticCurveTo(-187,-49+lift,-27,-35);
    c.bezierCurveTo(57,-30,48,81,-46,70);
    c.fillStyle=ink;c.fill();stroke(c,col,13);
    c.beginPath();c.moveTo(-201,-83);c.quadraticCurveTo(-168,-12,-78,7);stroke(c,col,9);
    ellipse(c,77,-122,68,66,ivory);
    dot(c,93+9*cos(phase),-122+12*sin(phase),43,midnight);
    c.restore();
    return [x+size*289,y+abs(size)*(lift-16)] as const;
  }
  const [x,y]=sing(492-90*rise,348,1-.23*rise,8*t,lime);
  const [u,v]=sing(1480-465*rise,335+116*sin(3*t),-.36-.14*peak,12*t+PI,ivory);
  for(let j=-1;j<=1;j++){
    c.beginPath();
    for(let i=0;i<=80;i++){
      const p=i/80,arc=sin(p*PI);
      const axis=y+(v-y)*p;
      const r=min(119+98*peak+72*low,axis-55,689-axis)*arc;
      const h=axis+r*sin(p*TAU*(2-peak)-16*t+j*.56)+j*(9+28*arc);
      c.lineTo(x+(u-x)*p,h);
    }
    stroke(c,j?ivory:orange,j?6:15);
  }
  grain(c,.08);
};

const blossom:Plate=(c,{t,act,rise,peak,kick,low})=>{
  bg(c,'#181139');
  const size=124+191*rise;
  const rows=Math.ceil(744/size);
  c.save();c.translate(624,372);c.rotate(t*.5);
  for(let j=-rows;j<=rows;j++)for(let i=-rows;i<=rows;i++){
    const x=size*i,y=size*j;if(x*x+y*y>880*880)continue;
    const theta=(i+j)*.34+4*t;
    c.save();c.translate(x,y);c.rotate(.45*sin(theta)+.2*kick*low);
    for(let n=0;n<4;n++){
      c.rotate(PI/2);
      const f=18*cos(theta+n*PI),w=size*(.21+.081*peak+.041*low),h=size*.51;
      points(c,[0,0,-w,-h*.67,0,-h-f],(n+i+act)%2?pink:'#ff412d');
      points(c,[0,0,w,-h*.67,0,-h-f],(n+j)%2?'#822fbd':'#ffad4d');
      points(c,[0,0,f,-h*.56,w*.36,-h*.5],'#fcf5ed');
    }
    c.restore();
  }
  c.restore();
};

// A length of bent tube folds into a row of seats. The ends meet on
// the floor, even as the seats turn in opposite directions.
const chair:Plate=(c,{t,rise,peak,kick,low})=>{
  bg(c,'#0c1b39');c.translate(624,365);
  c.lineJoin='round';c.lineCap='round';
  let last:[number,number]|undefined;
  for(let i=-1;i<=1;i++){
    const a=.64+(i?-4:4)*t+i*.59;
    const angle=.43+sin(t*3)*.15;
    const size=i?.58-.04*peak:.95-.23*rise;
    const offset=i*(1010-630*rise);
    const project=(x:number,y:number,z:number):[number,number]=>{
      const X=x*cos(a)-z*sin(a),Z=z*cos(a)+x*sin(a);
      const scale=size*1450/(1450-Z*cos(angle)+y*sin(angle));
      return [X*scale+offset,(y*cos(angle)+Z*sin(angle))*scale];
    };
    const leg=206+19*kick,seat=171+29*low;
    const back=216+98*peak+21*sin(8*t+i);
    const bend=63+rise*56;
    const corners=[
      [-189,leg,-seat],[-189,leg,seat],[-189,0,seat],[-189,0,-seat],
      [-189,-back,-seat-bend],[189,-back,-seat-bend],[189,0,-seat],
      [189,0,seat],[189,leg,seat],[189,leg,-seat],
    ] as const;
    const wire=corners.map(([x,y,z])=>project(x,y,z)).flat();
    if(last){
      const [x,y]=last,[u,v]=project(-189,leg,-seat);
      c.beginPath();c.moveTo(x,y);
      c.bezierCurveTo(x,313,u,313,u,v);stroke(c,'#4e8dff',11);
    }
    last=project(189,leg,-seat);
    points(c,wire,ivory,19*size);
    const slats=(backrest:boolean)=>{
      const panel=(x:number,p:number)=>backrest?project(x,-back*p,-seat-bend*p):project(x,0,seat*(2*p-1));
      const start=backrest?.54:0,col=backrest?acid:i?pink:orange;
      points(c,[...panel(-189,start),...panel(189,start),...panel(189,1),...panel(-189,1)],col);
      for(let j=1;j<8;j++){
        const p=start+(1-start)*j/8;
        points(c,[...panel(-189,p),...panel(189,p)],'#0c1b39',3*size);
      }
    };
    slats(cos(a)>0);slats(cos(a)<=0);
    for(let j=0;j<wire.length;j+=2){
      box(c,wire[j]!-9,wire[j+1]!-9,18,18,'#3388ff');
      box(c,wire[j]!-5,wire[j+1]!-5,10,10,ivory);
    }
  }
};

const needles:Plate=(c,{t,rise,peak,low,kick})=>{
  bg(c,'#0f1017');
  c.lineCap='round';
  // A pressure wave crosses the bed. At the crest every pin in 三
  // retracts, leaving the character cut out of a field of raised pins.
  for(let j=-10;j<=10;j++)for(let i=-18;i<=18;i++){
    const bar=abs(j+7)<2&&abs(i)<13||abs(j)<2&&abs(i)<10||abs(j-7)<2&&abs(i)<17;
    const r=sqrt(i*i+j*j),wave=.5+.5*cos(.61*r-8*t);
    const flip=ramp(peak,.013*r,.72+.013*r);
    const lift=(bar?1-flip:flip)*(.74+.26*wave);
    const x=624+i*31,y=372+j*29+rise*20*sin(.36*i+5*t);
    const dx=lift*(22+13*low)*sin(t*4+j*.11);
    const dy=lift*(39+12*kick+20*rise);
    if(lift>.01)points(c,[x,y+dy*.42,x+dx,y-dy*.58],bar?orange:'#8298e9',16*lift);
    dot(c,x+dx,y-dy*.58,3+lift*(9+2*low),lift>.1?ivory:bar?'#542b2f':'#546087');
  }
};

const fan:Plate=(c,{t,peak,rise,kick,low})=>{
  bg(c,'#1d0d04');
  const half=1.22+.44*sin(t*3)+1.3*rise;
  c.save();c.translate(624,618-peak*249);c.rotate(.21*sin(4*t));
  const size=556-212*peak;
  c.rotate(-half);
  const step=half*2/48;
  for(let i=0;i<48;i++){
    const x=sin(step),y=cos(step),r=size+(i%2?6:0)+13*low;
    const q=i%2?1:.83;
    c.beginPath();c.moveTo(0,-r*.4);c.lineTo(0,-r);
    c.lineTo(r*x,-r*y);c.lineTo(r*x*.4,-r*y*.4);c.closePath();
    c.fillStyle=fade(c.createLinearGradient(0,-r*.4,0,-r),
      i%2?'#a64227':'#ffc471',i%2?'#cf6735':'#f7a142',i%2?'#f3b765':'#fde2a0');c.fill();
    const moon=cos(t*3+(i-24)*step);
    const h=moon>.4?sqrt(moon-.4)*.21:0;
    points(c,[0,-r*(.69-h),0,-r*(.69+h+.012)],'#b81419',step*r*q);
    points(c,[0,0,0,-r*.41],'#de9651',3.2);
    c.rotate(step);
  }
  dot(c,0,0,15+5*kick,ivory);c.restore();grain(c,.075);
};

const vessel:Plate=(c,{t,rise,peak,kick,low})=>{
  bg(c,'#13102b');c.translate(624,365);
  c.lineJoin='round';
  for(let k=22;k>=0;k--){
    const x=114+38*sin(3*t+k*.23)+rise*98+9*k;
    const y=sin(5*t-.17*k)*26;
    c.beginPath();
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      c.moveTo(x+57,-298);
      c.bezierCurveTo(x-42,-281,x+65,-174,x+9,-124);
      c.lineTo(x-53,-40+y);c.lineTo(x+1,-29+y);
      c.quadraticCurveTo(x-28,2+y,x-12,9+y);c.lineTo(x+17*low,25+y+8*kick);
      c.bezierCurveTo(x-49,102,x+86,69,x+100,95);
      c.bezierCurveTo(x+203+94*peak,231,x-111,228,x+42,295);
      c.restore();
    }
    c.moveTo(-x-57,-298);c.lineTo(x+57,-298);
    c.moveTo(-x-42,295);c.lineTo(x+42,295);
    stroke(c,k===0?ivory:k%4?'#685fbe':pink,k===0?7:2.4);
  }
  for(const side of [-1,1]){
    const x=(317+94*rise)*side;
    ellipse(c,x,-95,62,16-11*peak,ivory);dot(c,x-side*28,-95,11,midnight);
  }
};

const tower:Plate=(c,{t,rise,peak,kick,low})=>{
  bg(c,'#10140e');c.translate(620,341);
  const shades=[['#ee417c','#953844','#fc6e9f'],['#e0d9bc','#9f9581','#fff4da'],['#249168','#106453','#54cb82']];
  for(let j=0;j<15;j++){
    const r=273+80*sin(4*t+j*.52)+26*low;
    const angle=.59+2*t+(j-7)*rise*.16;
    const y=(7-j)*(34+12*peak+kick*2);
    const gap=(j-7)*21*sin(3*t)*peak;
    const corners=Array.from({length:4},(_,i)=>[gap+r*cos(angle+i*PI/2),y+r*.31*sin(angle+i*PI/2)] as const);
    const col=shades[j%3]!;
    for(let i=0;i<4;i++){
      const [x1,y1]=corners[i]!,[x2,y2]=corners[(i+1)%4]!;
      if(x1>x2)points(c,[x1,y1,x2,y2,x2,y2+26,x1,y1+26],col[y2>y1?0:1]!);
    }
    points(c,corners.flat(),col[2]!);
    points(c,corners.flatMap(([x0,y0])=>[gap+(x0-gap)*.68,y+(y0-y)*.68]),'#151615');
  }
};

const koi:Plate=(c,{t,peak,rise,low,kick})=>{
  bg(c,'#051b27');
  for(let f=0;f<2;f++){
    c.save();c.translate(624,372);c.rotate(t*2+.36+PI*f);
    c.translate(0,-149+71*rise);
    for(let n=0;n<=72;n++){
      const p=n/72,x=711*(p-.48),y=(1-p)*(91+51*low)*sin(5*p+8*t)+p*p*67*peak;
      const r=24+76*sqrt(max(0,sin(PI*p)))*(.25+p)+9*kick;
      if(!n){
        points(c,[x,y-10,x-162,y-87,x-102,y,x-142,y+77,x,y+7],f?'#e5d59f':orange);
      }
      const color=cos(p*27+f*4)>.26?'#fb4922':f?'#d6e4c7':'#fbebb8';
      ellipse(c,x,y,r*.66,r,color,.23*sin(p*19));
      if(n%3===1){
        c.beginPath();c.ellipse(x-11,y,r*.42,r*.92,.23*sin(p*19),1.9,4.5);
        stroke(c,'#661621',1.7);
      }
      if(n===55){
        for(const sign of [-1,1]){
          points(c,[x,y+sign*r*.65,x-128,y+sign*(r+50),x-69,y+sign*(r-14)],'#ff914c');
        }
      }
      if(n===72)for(const sign of [-1,1]){
        dot(c,x-8,y+sign*37,12,ivory);dot(c,x-4,y+sign*37,8,midnight);
      }
    }
    c.restore();
  }
  grain(c,.08);
};

const softType:Plate=(c,{b,t,rise,peak,kick,low})=>{
  bg(c,'#140f10');
  c.translate(600,372);c.rotate(.2*sin(t*3));
  c.lineJoin='round';c.lineCap='round';
  const wobble=floor(b*3)*PI/8;
  for(let echo=5;echo>=0;echo--){
    let x=-514;
    const y=121+echo*(7+17*rise);
    for(let i=0;i<4;i++){
      c.save();c.translate(x,y+32*sin(wobble+i)+kick*12);
      c.scale(.97+.15*sin(t*4+i),.8+.38*sin(t*5+i)+.21*low);
      const w=30+24*rise;
      c.beginPath();
      if(i%2===0){
        c.moveTo(0,0);c.lineTo(-7,-282);
        c.bezierCurveTo(9,-361,152,-374,148,-220);c.lineTo(151,4);
        c.bezierCurveTo(149,-472,284,-383,284,-218);c.lineTo(292,-13);
      }else{
        c.moveTo(1,-134);c.lineTo(166,-189);
        c.bezierCurveTo(161,-403,-18,-371,3,-132);
        c.bezierCurveTo(12,66,139,28,179,-43);
      }
      stroke(c,echo?echo%2?'#964ad8':'#361e7b':peak>.72?acid:ivory,w);
      c.restore();x+=i%2?242:345;
    }
  }
};
export const paths=[mizuhiki,warbler,blossom,chair,needles,fan,vessel,tower,koi,softType] as const;
