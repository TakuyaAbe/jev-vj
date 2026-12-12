import {type C,TAU,box,points,dot,ellipse,fade,grain,type,mincho,ramp} from './print-tools';
import type {Plate} from './after-print';

const {PI,sin,cos,min,max,abs,sqrt,floor}=Math;
const W=1248,H=744;
const dark='#080717',chalk='#fff4dc';
const unit=(i:number)=>((Math.imul(i^7147,16805539)^(i*91841))>>>0)%1531/1531;
function coat(c:C,ink:string|CanvasGradient){
  c.fillStyle=ink;c.fillRect(0,0,W,H);
}
function spot(c:C,x:number,y:number,r:number,...colors:string[]){
  ellipse(c,x,y,r,r,fade(c.createRadialGradient(x,y,0,x,y,r),...colors));
}

// The red and indigo plates are printed through dot and line screens.
// The pearl appears in the unprinted paper between them.
const pearl:Plate=(c,{t,rise,peak,kick,low,air})=>{
  coat(c,'#100b24');
  c.save();c.translate(624,366);c.rotate(-.136+.12*sin(2*t));
  c.scale(1+.42*peak,1+.42*peak);
  const gap=14+rise*(98+40*sin(4*t))+18*low+kick*5;
  const x=230*sin(2*t),y=gap*.27;
  spot(c,x,y,9+min(95,gap*.83),'#ffffea','#ffc3bb','#8baefa','#4a4392','#172042');
  dot(c,x-gap*.28,y-gap*.36,3+gap*.07,'white');
  c.globalCompositeOperation='lighter';
  for(let k=0;k<2;k++){
    const dx=k?11+24*air+19*sin(t*3):0;
    c.fillStyle=k?'#00478f':'#f22443';
    for(let j=-24;j<26;j++){
      const v=j*11;
      c.beginPath();
      for(let i=-48;i<=48;i++){
        const u=(i+(j%2)*.5)*11, f=u/520, q=max(0,1-f*f);
        const fold=16*cos(f*PI*2)*q+32*f*f;
        const ridge=143+43*sin(abs(f)*7);
        const outer=(v<fold?ridge:173)*q;
        const lip=v-fold, inner=gap*q*(v<fold?.62:.88);
        const depth=(abs(lip)-inner)/outer;
        if(depth<0||depth>1||q===0)continue;
        const light=sin(PI*depth)*(.7-.33*sin(i*2+sin(j*.4)+t))+.21;
        const r=max(.6,min(7.3,light*6+(k?2:0)));
        if(k)c.rect(u+dx-1,v+7,r*.71,11);
        else {c.moveTo(u+r,v);c.arc(u,v,r,0,TAU)}
      }
      c.fill();
    }
  }
  c.restore();grain(c,.12);
};

const cyan:Plate=(c,{t,rise,peak,air,kick})=>{
  coat(c,fade(c.createLinearGradient(0,0,W,H),'#050e33','#1235a5','#072370','#040522'));
  c.save();
  c.translate(401+rise*115,H+42);
  c.rotate(.25-.25*sin(t*2));
  c.globalCompositeOperation='lighter';
  for(let j=0;j<4;j++){
    c.save();c.rotate((j-1.5)*(.58-.31*peak)+.09*sin(t*4+j));
    const len=800-j*61;
    c.fillStyle=j===1?'#8ed9d5':'#3076a8';
    c.beginPath();c.moveTo(-3,0);c.quadraticCurveTo(-88,-len*.54,4,-len);
    c.quadraticCurveTo(-78,-len*.54,3,0);c.fill();
    for(let n=0;n<24;n++)for(const sign of [-1,1]){
      const p=(n+.5+sign*.21)/25;
      const r=(16+147*sin(PI*p))*(.84+.11*sin(n*36)+.16*air);
      c.save();c.translate(-164*p*(1-p),-p*len);
      c.scale(sign,1);c.rotate(-.51-.22*p+.16*sin(5*t+p*8)+kick*.025);
      c.globalAlpha=.48+.29*sin(n*.7+t*3)+.11*rise;
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(r*.32,-3,r*.76,-34,r,-15);
      c.quadraticCurveTo(r*.65,7,0,0);c.fill();
      c.strokeStyle='#c2f2d0';c.lineWidth=.9;c.beginPath();c.moveTo(0,0);
      c.quadraticCurveTo(.69*r,-9,r,-15);c.stroke();c.restore();
    }
    c.restore();
  }
  c.restore();
  const x=624+587*cos(t*2);
  c.globalCompositeOperation='difference';
  box(c,x,0,3+320*peak,H,'#bf8d65');
  c.globalCompositeOperation='source-over';grain(c,.18);
};

const canal:Plate=(c,{t,rise,peak,kick,low})=>{
  const horizon=411+91*sin(t*2);
  coat(c,fade(c.createLinearGradient(0,0,0,horizon),'#100c43','#57228c','#ff205a','#ff993a'));
  dot(c,632+430*cos(t),211+128*cos(2*t),136+peak*87,'#fff896');
  for(let i=0;i<62;i++){
    const x=((i*29+t*1800/TAU)%1798)-155;
    const h=34+unit(i)*221;
    box(c,x,horizon-h,38,h,dark);
    for(let j=0;j<h-16;j+=13)if(sin(i*j)>0)
      box(c,x+7,horizon-h+j+3,13,3,j%3?'#ff254c':'#fbc17d');
  }
  for(let i=0;i<3;i++){
    const x=((t*2/TAU*1764+588*i)%1764)-344;
    box(c,x,horizon-478,21,478,dark);
    for(let k=0;k<4;k++){
      c.beginPath();c.moveTo(x,horizon-440+9*k);
      c.quadraticCurveTo(x+294,horizon-380+24*k,x+588,horizon-440+9*k);
      c.strokeStyle=dark;c.lineWidth=3;c.stroke();
    }
  }
  const edge=floor(horizon);
  c.save();c.translate(0,edge);
  // Capture the upper half once so ripples never recursively sample a reflection.
  const sky=strip(W,edge);
  const m=c.getTransform();
  sky.drawImage(c.canvas,m.e,m.f-edge*m.a,W*m.a,edge*m.a,0,0,W,edge);
  box(c,0,0,W,H-edge,dark);
  c.globalAlpha=.83;
  for(let i=0;i<=H-edge;i+=5){
    const d=i/(H-edge);
    const off=sin(11*t+i*.23+3*sin(6*t+d*21))*d*(33+134*rise+41*low);
    c.drawImage(sky.canvas,0,max(0,edge-5-i*.62),W,4,off-6,i,1260,4.4);
  }
  c.restore();
  if(peak>0){
    c.globalCompositeOperation='difference';box(c,0,edge-peak*234,W,peak*(330+kick*20),'#cefffc');
    c.globalCompositeOperation='source-over';
  }
  grain(c,.12);
};
let scratch:C|undefined;
function strip(w:number,h:number){
  if(!scratch){
    const canvas=document.createElement('canvas');
    canvas.width=W;canvas.height=H;
    scratch=canvas.getContext('2d')!;
  }
  scratch.clearRect(0,0,w,h);
  return scratch;
}

const eclipse:Plate=(c,{t,rise,peak,kick,low})=>{
  coat(c,'#03060c');
  const x=568+101*cos(t),y=364+54*sin(3*t);
  const radius=232+109*rise+12*low;
  c.save();c.translate(x,y);c.rotate(t);
  c.globalCompositeOperation='lighter';
  for(let i=0;i<191;i++){
    const r=radius*(1.02+.15*sin(i*33))+unit(i)*230*(1+peak);
    c.rotate(TAU/191);
    box(c,0,0,r,1+unit(i)*1.8,i%6?'#5f341f':'#ef6222');
  }
  spot(c,0,0,radius*1.64,'#e45d16','#f2470e','#ef1b0400');
  c.restore();
  dot(c,x,y,radius,'#fff997');
  c.save();c.clip();
  for(let i=0;i<202;i++)dot(c,x+(unit(i)-.5)*700,y+(unit(i+300)-.5)*700,3+unit(507+i)*22,'#f574161a');
  c.restore();
  const dx=radius*(.87-.80*rise)*cos(2*t),dy=radius*(.8-.76*rise)*sin(2*t);
  dot(c,x+dx,y+dy,radius*.97,'#060915');
  const theta=t*6;
  c.globalCompositeOperation='lighter';
  const lx=x+radius*cos(theta),ly=y+radius*sin(theta);
  spot(c,lx,ly,128+kick*75,'#ffcb5a','#73209400');
  ellipse(c,lx,ly,334,2+6*low,fade(c.createLinearGradient(lx-334,0,lx+334,0),'#cc221100','#ffffeb','#cc221100'));
  c.globalCompositeOperation='source-over';grain(c,.098);
};

const nacre:Plate=(c,{t,peak,low,rise,kick})=>{
  coat(c,'#100b27');
  c.translate(617+42*cos(t),370);
  c.rotate(t);c.scale(1+rise*.85,1+rise*.85);
  for(let j=182;j>=0;j--){
    const p=j/182;
    const r=12+430*p*p;
    const theta=p*13-peak*4*sin(PI*p);
    const x=r*cos(theta),y=r*sin(theta);
    c.save();c.translate(x,y);c.rotate(theta-.78+.26*cos(3*t));
    const h=7+r*(.56+.08*low+.03*kick);
    const sheen=.5+.5*cos(j*.37+7*t);
    ellipse(c,0,0,h*.71,h,fade(c.createLinearGradient(0,-h,0,h),
      '#efe9ca',sheen<.5?'#ce4779':'#f3b6b5','#5c406e','#211839','#358eae','#ffeacb'));
    c.strokeStyle='#10083060';c.lineWidth=1.2;c.stroke();
    c.restore();
  }
};

const train:Plate=(c,{b,t,rise,peak,low,kick})=>{
  coat(c,'#020818');
  const x=605+233*sin(t*2),y=313+104*cos(t*3);
  c.save();c.translate(x,y);c.rotate(.17*sin(t*3)+peak*PI);
  c.globalCompositeOperation='lighter';
  for(let n=0;n<32;n++){
    const p=((n+b*3)%32)/32,d=.055+1.21*p**3;
    c.strokeStyle=n%4?'#10254b':'#2c4466';
    c.lineWidth=.3+d*7;c.beginPath();c.ellipse(0,0,687*d,522*d,0,0,TAU);c.stroke();
    for(const k of [-1,1]){
      const lx=k*(400+152*rise)*d,ly=-(182+60*sin(t*2+n))*d;
      const tint=k<0?'#ff491b':'#2ed5ef';
      const len=d*d*(155+182*low);
      if(n%3)points(c,[lx,ly,lx+k*len,ly-len*.48],tint,2+d*17);
      else spot(c,lx,ly,3+72*d,tint,tint+'00');
    }
  }
  for(const k of [-1,1]){
    points(c,[0,0,k*360,700],'#ff805c',6);
    points(c,[0,0,k*423,700],'#cf99bf',1.4);
  }
  spot(c,0,0,48+121*peak+kick*16,'#efe7d7','#eda553','#351f6200');
  c.restore();grain(c,.13);
};

let thermal:C|undefined,pixels:ImageData|undefined;
const heat:Plate=(c,{t,rise,peak,kick,low})=>{
  const w=208,h=124;
  if(!thermal||!pixels){
    const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
    thermal=sheet.getContext('2d')!;pixels=thermal.createImageData(w,h);
  }
  const rgb=pixels.data;
  const l=14+rise*9+low*2;
  const x0=l*cos(2*t),y0=9*sin(2*t);
  for(let j=0,z=0;j<h;j++)for(let i=0;i<w;i++){
    const y=j-63,x=i-104;
    const a=(x-x0-23)**2+(y-y0)**2;
    const b=(x+x0+23)**2+(y+y0)**2;
    const d=2850/(991+a)+2850/(991+b)-.26*sin(x*.062+3*t)*cos(y*.044+6*t);
    const v=d*(.37+.025*kick)+.05*low;
    const rim=v*(9+peak*6)%1<.083?60:0;
    rgb[z++]=max(0,(v-.48)*710)+rim;
    rgb[z++]=max(0,(v-.81)*627)+rim;
    rgb[z++]=14+217*max(0,1-abs(v-.41)*2.84)+max(0,(v-1)*670)+rim;
    rgb[z++]=255;
  }
  thermal.putImageData(pixels,0,0);
  c.save();c.imageSmoothingEnabled=false;c.drawImage(thermal.canvas,0,0,W,H);c.restore();
  for(let j=0;j<H;j+=6)box(c,0,j,W,1.2,'#03082970');
  grain(c,.15);
};

const swallow:Plate=(c,{t,rise,peak,low,kick})=>{
  coat(c,fade(c.createLinearGradient(0,0,0,H),'#161221','#430d2a','#df3e35'));
  c.save();c.translate(613,351);c.rotate(.4*sin(2*t));
  c.globalCompositeOperation='lighter';
  for(let j=32;j>=0;j--){
    const p=j/32,u=4*t-p*(1.6+rise*3);
    const x=345*cos(u),y=173*sin(2*u+peak);
    c.save();c.translate(x,y);c.rotate(.45*cos(u));
    const s=1.24-.97*p+low*.27;
    c.scale(s,s);
    const a=149*sin(3*u)+kick*7;
    c.beginPath();c.moveTo(102,0);
    c.quadraticCurveTo(49,-19,17,-17);
    c.quadraticCurveTo(-13,-46-a,-153,-118-a);
    c.quadraticCurveTo(-70,-57,-19,-6);
    c.lineTo(-184,-16);c.lineTo(-118,2);c.lineTo(-173,23);c.lineTo(-16,9);
    c.quadraticCurveTo(-54,57,-151,125-a);c.quadraticCurveTo(24,73-a,37,17);
    c.fillStyle=j?j%4?'#342103':'#132976':'#fff7dd';c.fill();c.restore();
  }
  c.restore();grain(c,.15);
};

const tape:Plate=(c,{t,rise,peak,low,kick})=>{
  coat(c,dark);c.translate(624,372);c.rotate(.27*sin(t*2));
  for(const sign of [-1,1]){
    const x=sign*302;
    const r=182+75*sign*sin(t*3);
    c.save();c.translate(x,0);c.rotate(sign*8*t);
    dot(c,0,0,262,'#201a31');
    for(let j=0;j<15;j++){
      c.beginPath();c.arc(0,0,r-j*2,0,TAU);c.lineWidth=2;
      c.strokeStyle=j%2?'#e9e2d9':'#463548';c.stroke();
    }
    for(let j=0;j<3;j++){c.rotate(TAU/3);ellipse(c,44,0,30,23,dark)}
    c.restore();
  }
  for(let i=0;i<41;i++){
    const f=i/40;
    const y=(f-.5)*(27+194*rise)+16*low;
    const amp=420*(1+peak*.5)*sin(t*6+f*1.6);
    c.beginPath();c.moveTo(-859,232+y);
    c.bezierCurveTo(-312,-819*peak-85+y,352,amp+y,772,-259+y);
    c.bezierCurveTo(329,450+y,-295,amp*.91+y,-800,-306+y);
    c.lineWidth=2+kick;c.strokeStyle=i%9===0?chalk:`hsl(${214+112*f+56*sin(3*t)},88%,${43+21*sin(i*.57+t*7)}%)`;
    c.stroke();
  }
};

const scan:Plate=(c,{t,act,rise,peak,local,kick,low})=>{
  const page=strip(W,H);
  const colors=['#ffa6cc','#ff4534','#ffcee2','#c6fe8a'];
  const glyph='桃色夜行'[act]!;
  coat(c,dark);
  type(page,glyph,148,22,952,700,colors[act]!,mincho,700);
  const latch=ramp(local,4,10)*(1-ramp(local,13,16));
  const head=369+333*cos(t*4);
  c.globalCompositeOperation='lighter';
  for(let i=0;i<186;i++){
    const y=i*4;
    const wave=sin(y*.018+t*8+sin(i*.16+2*t)*peak);
    const dx=(12+rise*111+kick*6+low*71)*wave;
    const sy=max(0,min(739,y+(head-y)*latch*.81));
    c.drawImage(page.canvas,0,sy,W,4,dx,y,W,3.7);
    if(i%3===1)c.drawImage(page.canvas,0,y,W,2,-dx*1.4,y,W,1.6);
  }
  c.globalCompositeOperation='source-over';box(c,0,head,W,1.3,colors[act]!);grain(c,.09);
};
export const negatives=[pearl,cyan,canal,eclipse,nacre,train,heat,swallow,tape,scan] as const;
