import type { RenderInput } from '../../types';
import { applyArtwork } from './artwork';
import { box, cursor, dot, label } from './desk';
import { motionDesk, type Composition } from './motion';
import { ease, gothic, grotesk, mincho, imprint } from '../press/composition';
import { pizza, hishi, sakura } from './mochi';

type C=CanvasRenderingContext2D;
const {cos,sin,PI,floor}=Math;
const tau=2*PI,cream='#fff6d9',ink='#100d1a',red='#fb3524',aqua='#37fbdd';
const hash=(i:number)=>{ const x=sin(i*390.3)*8174.3;return x-floor(x); };
const step=(b:number,x:number,y:number)=>ease((b-x)/(y-x));
export const motionFiles=[
  ['花冷えの夜','夜汽車が横切り、雨の街に映画の題字が浮かぶ。'],
  ['折り目の記憶','紙の扇をひと折りずつ起こすコマ撮り。扇がほどけて日の丸になる。'],
  ['春のマット','一文字の中に印刷の波を閉じ込めたトラックマット。'],
  ['波形の花','音の輪郭を重ねたスペクトラムがタイムラインを突き抜ける。'],
  ['ロトの渡り鳥','手描きの鳥を切り抜くと、線画の群れがツールごと持ち去る。'],
] as const;
const sources=[
  ['夜汽車.psd','Position','Opacity','Particles','花冷えの夜.ai','遠景.ai','Red Solid','雨'],
  ['折紙_連番','Time Remap','Amount','Rotation','扇骨.ai','地紙.ai','Red Solid','紙の繊維'],
  ['春.psd','Mask','Scale','Path','版画.ai','波線.ai','Blue Solid','見当'],
  ['録音 L','Frequency','Amplitude','Rotation','Spectrum','録音 R','Black Solid','Glow'],
  ['鳥_連番','Brush','Feather','Edge','鳥の群れ','手書き.ai','White Solid','Stroke'],
];
const files:Composition[]=motionFiles.map(([name],i)=>({name,tracks:sources[i]!,swatch:[red,'#ffc648','#3030dd',aqua,'#edff29'][i]!}));
files.push({name:'OKACHI_ID_03',tracks:['菱餅ピザ','Rotation','Stretch','Position','桜餅.psd','菱餅.psd','局ロゴ.ai','集中線'],swatch:'#ffdb35'});
files.push(
  {name:'組み上がる雛段',tracks:['活字_連番','Position','Scale','Rotation','緋毛氈.ai','Paper','Ink','Shadow'],swatch:'#f83920'},
  {name:'点灯リレー',tracks:['灯り.ai','Lightness','Intensity','Depth','Glass','Spot Light','Camera 1','Glow'],swatch:'#ff7185'}
);
function line(c:C,x:number,y:number,u:number,v:number,col:string,w=1) {
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}

// Fine rain, three speeds of scenery and intermittent railings give the
// title its travelling matte. Frame-locked jitter keeps seeks deterministic.
function cinema(c:C,b:number,a:RenderInput){
  const t=floor(b*12)/12;
  const sky=c.createLinearGradient(0,0,0,522);
  sky.addColorStop(0,'#310d39');sky.addColorStop(.63,'#ed3e49');sky.addColorStop(1,'#fc884a');
  c.fillStyle=sky;c.fillRect(0,0,928,522);
  dot(c,624-b*9,204,127,'#ff9b67');
  for(let d=0;d<3;d++){
    const speed=6+22*d;
    for(let k=0;k<25;k++){
      const xx=((k*72-speed*t+1800)%1800)-90;
      if(xx>928)continue;
      const top=193+67*d+126*hash(d*25+k);
      box(c,xx,top,77,522-top,['#923154','#541d41','#20162c'][d]!);
      box(c,xx+17,top-14,23,15,'#321730');
      if(k%2)line(c,xx+30,top-9,xx+30,top-66,ink,2);
      for(let j=0;j<42;j++)if(hash(k*83+j)>.56)box(c,xx+6+j%6*11,top+11+floor(j/6)*16,6,8,j%2?'#ff9e73':'#faa04c');
    }
  }
  for(let k=0;k<240;k++){
    const x=960*hash(k),y=(t*340+611*hash(k*61+1))%580-45;
    line(c,x,y,x-7,y+31,'#ffcfd247',1);
  }
  c.save();c.translate(hash(t)-.5,hash(1+t)-.5);
  const show=step(b,2,5);
  for(let j=0;j<5;j++){
    const p=step(b,1.5+.45*j,3.7+.45*j);
    if(p>0){
      c.save();c.globalAlpha=p;
      imprint(c,'花冷えの夜'[j]!,'800 160px '+mincho,136+j*133,183+(1-p)*(j%2?60:-60),123,143,cream);
      c.restore();
    }
  }
  if(show>.1)label(c,'A    N I G H T    I N    E A R L Y    S P R I N G',464,370,15,cream,550,'center');
  c.restore();
  for(let k=0;k<4;k++){
    const x=((k*362-121*b+2896)%1448)-32;
    box(c,x,0,15,522,'#100d19e0');
  }
  for(let j=0;j<3;j++)line(c,0,52+j*17,928,133+j*17,'#1b0926',2);
  const passage=step(b,7,13);
  const x=1000-3400*passage;
  if(x<928&&x>-2300) {
    box(c,x,123,2300,340,'#181727');
    box(c,x,144,2300,7,'#ff4d30');
    for(let k=0;k<15;k++) {
      box(c,x+19+k*152,180,126,178,'#ffe3a3',8);
      box(c,x+19+k*152,238,126,6,ink);
      const px=x+76+k*152;
      dot(c,px,287+14*sin(k),26,ink);box(c,px-42,308,84,55,ink,28);
    }
    box(c,x,398,2300,24,red);
  }
  for(let j=0;j<3;j++){
    box(c,0,454+j*15,928,6,ink);
    if(a.beatPulse>.55)box(c,928*hash(3*t+j),0,1,522,'#f6cfd083');
  }
  box(c,0,0,928,51,'#05050b');box(c,0,471,928,51,'#05050b');
  label(c,'弥 生 映 画 製 作 所',36,26,13,'#d6bfc1',500);
  label(c,'第　三　巻',890,493,14,'#d6bfc1',500,'right');
}

let paperFibres:HTMLCanvasElement|undefined;
function fibers(c:C){
  if(!paperFibres){
    paperFibres=document.createElement('canvas');paperFibres.width=928;paperFibres.height=522;
    const g=paperFibres.getContext('2d')!;
    for(let k=0;k<26500;k++){
      const x=hash(k)*928,y=hash(k+30000)*522;
      g.fillStyle=k%3?'#38271320':'#fffbe581';
      g.fillRect(x,y,1+4*hash(k+500),1);
    }
  }
  c.drawImage(paperFibres,0,0);
}
function folding(c:C,b:number,a:RenderInput) {
  const f=floor(4*b),t=f/4;
  box(c,0,0,928,522,'#dfcead');
  for(let j=0;j<12;j++)line(c,82*j,0,82*j-8,522,'#9c623b52');
  const open=step(t,0,7.25),circle=step(t,7,11.5),lift=step(t,11,14.5);
  const s=1+.04*a.beatPulse;
  c.save();c.translate(464+hash(f)*6,433-169*circle+5*hash(f+1));c.scale(s,s);
  c.rotate(-.32*(1-open)+PI*circle);
  const span=.14+2.78*open+3.36*circle;
  for(let j=0;j<32;j++){
    const angle=-span/2+j*span/32;
    const r=401-189*circle-34*lift+2*hash(j+f);
    c.save();c.rotate(angle);
    const w=r*Math.tan(span/32);
    c.shadowColor='#26130658';c.shadowBlur=8;c.shadowOffsetX=5;c.shadowOffsetY=7;
    c.beginPath();c.moveTo(0,0);c.lineTo(0,-r);c.lineTo(w,-r+2);c.closePath();
    c.fillStyle=j%2?'#a73a23':'#ea3425';c.fill();
    c.shadowColor='transparent';c.clip();
    if(lift<1){
      c.globalAlpha=1-lift;
      dot(c,0,0,r*.96,j%2?'#ddb775':'#fff2c2');
      dot(c,0,0,r*.77,j%2?'#a03b34':red);
      dot(c,0,0,r*.46,'#262621');
      line(c,0,0,0,-r,ink,4);
      for(let k=0;k<4;k++)dot(c,w*.3,-r*.52-k*18,4,cream);
    }
    c.restore();
  }
  dot(c,0,0,14,ink);dot(c,0,0,6,cream);
  c.restore();
  if(lift>0)dot(c,467,266,197*lift,red);
  fibers(c);
  if(lift>.5)imprint(c,'三','700 100px '+mincho,356,199,215,134,cream);
  label(c,'折　紙　　連　番',35,32,17,ink,600);
  label(c,String(f+1).padStart(3,'0')+'  / 064',896,488,19,ink,600,'right');
}

function matte(c:C,b:number,a:RenderInput) {
  const fill=step(b,3,10)-step(b,13,16);
  box(c,0,0,928,522,'#1c157d');
  c.save();
  const s=1+.36*fill+2*step(b,8,12)*(1-step(b,12,16));
  c.translate(464,261);c.scale(s,s);
  imprint(c,'春','900 500px '+gothic,-336,-234,672,468,cream);
  c.restore();
  c.save();
  const x=step(b,.5,8)*928;
  c.beginPath();c.rect(0,0,x,522);c.clip();
  const col=['#fc4571','#ffc237','#ff4428','#ffdee3','#211577','#a658f2'];
  for(let j=0;j<65;j++){
    c.beginPath();
    for(let k=-30;k<=960;k+=6){
      const y=-146+j*13+(58+a.bass*54)*sin(k*.011+b*.8+j*.058)+35*cos(k*.028+b*.55);
      c.lineTo(k,y);
    }
    c.lineTo(960,650);c.lineTo(-30,650);c.closePath();
    c.fillStyle=col[floor(j/3)%6]!;c.fill();
  }
  c.globalCompositeOperation='destination-in';
  c.translate(464,261);c.scale(s,s);
  imprint(c,'春','900 500px '+gothic,-336,-234,672,468,cream);
  c.restore();
  c.save();c.globalCompositeOperation='destination-over';box(c,0,0,928,522,'#1c157d');c.restore();
  applyArtwork(c,0,0,928,522);
  c.save();c.globalCompositeOperation='source-over';
  if(b<9){
    line(c,x,0,x,522,'#eaff36',3);
    for(let j=0;j<7;j++)box(c,x-5,7+84*j,10,10,'#eaff36');
    cursor(c,x,274+68*sin(b),b>1);
  }
  c.restore();
  label(c,'TRK MAT',20,25,15,'white',600);label(c,'春　／　波',908,495,18,'white',600,'right');
}

function spectrum(c:C,b:number,a:RenderInput) {
  box(c,0,0,928,522,'#02191d');
  const colors=['#27cdb3','#63ffe1','#fbff77'];
  for(let k=0;k<30;k++){
    line(c,32*k,0,32*k,522,'#143432');line(c,0,32*k,928,32*k,'#143432');
  }
  const expand=step(b,3.5,9)-step(b,12,16),phase=b*tau/16;
  const breath=11*Math.exp(-6*(b%1))+31*a.bass+19*a.sub;
  c.save();c.translate(464,261);c.rotate(phase);c.lineJoin='round';
  // The five lobes open on the kick. The faster ripples follow the live
  // waveform while the upper bins pull apart the outer rings.
  for(let j=0;j<10;j++){
    const f=j/9;
    c.beginPath();
    for(let k=0;k<=256;k++){
      const theta=k*tau/256;
      const bin=(a.spectrum[k%256]??0)/255;
      const h=(a.wave[k%256*4]??0);
      const petal=cos(theta*5+phase+j*(.085+.13*expand));
      const r=51+j*(15+28*expand)+breath
        +(18+27*f+breath*.65)*petal+(6+21*a.high)*sin(13*theta-3*phase+j*.12)
        +bin*(14+69*f)+26*h;
      c.lineTo(r*cos(theta),r*sin(theta));
    }
    c.closePath();c.strokeStyle=colors[j%3]!;
    const weight=2.6+1.4*expand+2.5*a.mid+(j%3===2?1.4:0);
    c.globalAlpha=.14;c.lineWidth=weight*3;c.stroke();
    c.globalAlpha=1;c.lineWidth=weight;c.stroke();
  }
  c.restore();
  applyArtwork(c,0,0,928,522);
  for(let k=0;k<2;k++){
    c.save();c.translate(k?867:59,261);
    for(let j=0;j<50;j++){
      const col=j>41?red:j>32?'#fff23a':aqua;
      const amp=(a.spectrum[2+j*2]??0)/255;
      const h=3+amp*81+Math.abs(21*sin(j*.22+phase*3+k));
      box(c,-h*.5,191-8*j,h,5,col);
    }
    c.restore();
  }
  label(c,'L  /  R',24,24,15,aqua,700);
  label(c,'STEREO    48.0 kHz',900,494,15,aqua,600,'right');
}

// Re-sample each line at eight drawings per second. The wing hinges remain
// connected; only the roughness changes from drawing to drawing.
function scratch(c:C,pts:number[],col:string,w:number,frame:number,jitter=3){
  c.beginPath(); c.moveTo(pts[0]!,pts[1]!);
  for(let k=2;k<pts.length;k+=2){
    const x=pts[k-2]!,y=pts[k-1]!,dx=pts[k]!-x,dy=pts[k+1]!-y;
    const n=Math.max(1,Math.round(Math.hypot(dx,dy)/12));
    for(let j=1;j<=n;j++){
      const h=(hash(k*10+frame*467+j)-.5)*jitter;
      c.lineTo(x+dx*j/n+h,y+dy*j/n+h);
    }
  }
  c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke();
}
function goose(c:C,x:number,y:number,s:number,t:number,frame:number,col:string) {
  c.save(); c.translate(x,y);c.scale(s,s);c.rotate(.07*sin(t*2.5));
  const wing=112*sin(t*4.2);
  scratch(c,[-195,-11,-125,-1,-54,-22,-21,-13,15,-8,48,-35,59,-88,64,-136,99,-157,127,-145,139,-120,118,-95,101,-96,99,-58,126,-8,98,26,56,52,21,63,-63,41,-146,14,-195,-11],col,6,frame,6);
  scratch(c,[114,-119,181,-102,114,-103],col,6,frame);
  scratch(c,[-18,-12,-122,-58-wing,-88,-36-wing,-98,-80-wing,-58,-47-wing,-55,-71-wing,-21,-48-wing,7,-1],col,5,frame);
  scratch(c,[-125,19,-195,63,-230,50,-220,61,-245,84],col,5,frame);
  scratch(c,[-142,9,-209,44,-221,38],col,4,frame);
  dot(c,99,-131,9,col);dot(c,96,-134,2,'#fff');
  c.restore();
}
function roto(c:C,b:number,a:RenderInput){
  const frame=floor(b*4),t=frame/4;
  box(c,0,0,928,522,'#faf9e9');
  const end=step(b,5,10);
  const x=433+66*sin(t*.8),y=306+24*cos(t*4.2);
  for(let j=0;j<8;j++){
    const off=(j*233+floor(35*t))%1128-95;
    scratch(c,[off-55,420+j*11,off-21,406+j*11,off,425+j*11,off+25,416+j*11,off+49,429+j*11],ink,2.4,frame);
  }
  if(end<1)goose(c,x,y,1.16+end*.8,t,frame,ink);
  if(end>0){
    const count=floor(24*end);
    for(let j=0;j<count;j++){
      const px=((j*179+t*(103+j*4))%1300)-200,py=115+411*hash(j+2)+44*sin(t+j);
      goose(c,px,py,.32+j%5*.061,t+j,frame,j%4?ink:'#ff210b');
    }
  }
  if(b>11){
    box(c,0,0,928,522,'#e6fd11');
    imprint(c,'鳥','900 400px '+gothic,200,42,528,431,'#fff');
    goose(c,517,357,1.72+.075*a.beatPulse,t,frame,ink);
    scratch(c,[671,132,732,91,756,97,801,48,799,81,895,59],red,11,frame,14);
    label(c,'!?',775,190,109,red,900);
  }
  applyArtwork(c,0,0,928,522);
  if(b<6.2){
    const theta=step(b,0,5.8)*tau;
    c.beginPath(); c.ellipse(x-25,y-55,294,206,0,0,theta);
    c.lineWidth=7;c.strokeStyle='#41d92e';c.stroke();
    cursor(c,x-25+294*cos(theta),y-55+206*sin(theta),true);
  }
}

function station(c:C,b:number,a:RenderInput){
  const yellow='#ffdf18',plum='#250e66',pink='#ff4b95',sky='#41dbed';
  const spin=b*PI/4;
  const cut=step(b,5,8)-step(b,14,16);
  const hit=Math.exp(-5*(b%1))+.42*a.beatPulse;
  box(c,0,0,928,522,cut>.5?pink:sky);
  c.save();c.translate(471,272);c.rotate(.23*spin);
  for(let j=0;j<26;j++){
    c.rotate(tau/26);c.beginPath();c.moveTo(0,0);c.lineTo(702,-36);c.lineTo(702,45);
    c.fillStyle=cut>.5?'#fd9567':'#b8f5d8';c.fill();
  }
  c.restore();
  for(let j=0;j<37;j++){
    const t=spin+j*2.4;
    const r=85+534*((b/4+hash(j))%1);
    c.save();c.translate(464+r*cos(t),261+r*sin(t));c.rotate(t*3);
    const s=4+14*hash(j+40)+4*hit;
    c.beginPath();
    for(let k=0;k<8;k++){
      const u=PI*k/4;
      c.lineTo(s*cos(u)*(k%2?.29:1),s*sin(u)*(k%2?.29:1));
    }
    c.fillStyle=j%2?cream:plum;c.fill();
    c.restore();
  }
  // A tumbling pizza overtakes the camera on the transition to the station ID.
  const fly=Math.sin(PI*step(b,3.6,7));
  const xx=465+217*cut+54*sin(spin);
  c.save();c.translate(xx,274+36*cos(spin*2)-32*hit);c.rotate(spin*1.5+fly*PI);
  pizza(c,0,0,391+959*fly+28*a.bass,.93*(step(b,1,3)-step(b,3,5)+step(b,9,11)-step(b,13,15)));
  c.restore();
  for(let j=0;j<12;j++){
    const u=(b*.25+hash(j))%1;
    const side=j%2?1:-1;
    const x=464+side*1184*(u-.5);
    const y=601-4*u*(1-u)*(184+436*hash(j+50));
    const s=69+76*hash(j+20)+a.mid*15;
    c.save();c.translate(x,y);c.rotate(side*(u*8+j));
    (j%2?hishi:sakura)(c,0,0,s);
    c.restore();
  }
  // Hand-set, offset three-colour title. The three words land on successive hits.
  c.save();c.translate(465-198*cut,258);c.rotate(-.12);c.transform(1,0,-.19,1,0,0);
  ['OKACHI','DOMINO','CLUB'].forEach((word,j)=>{
    const open=step(b,5.4+j*.76,6.1+j*.76)*(1-step(b,14,15.5));
    const w=430-(j===2?76:0);
    const x=-w/2-(1-open)*(j%2?-870:870),y=-159+j*110;
    const h=91+10*hit;
    if(!open)return;
    for(const [depth,color] of [[15,plum],[8,red],[0,yellow]] as const){
      imprint(c,word,'900 164px '+grotesk,x+depth,y+depth,w,h,color);
    }
  });
  c.restore();
  if(b<5||b>15.45){
    box(c,32,28,174,39,plum);
    label(c,'OKACHI   TV',119,48,22,yellow,900,'center');
  }
  box(c,810,26,91,54,plum,10);label(c,'03',855,55,38,cream,900,'center');
  box(c,0,484,928,38,plum);
  for(let j=-1;j<4;j++)label(c,'★   OKACHI DOMINO CLUB     菱餅ピザの時間',j*418-(b*104.5)%418,504,17,cream,800);
  for(let k=1;k<522;k+=4)box(c,0,k,928,1,'#18146420');
}

// Stacked typecases rise one sort at a time. With all five levels locked,
// the enclosing block folds shut to print the final mark.
const sorts=['内裏','三官女','五人囃子','左右大臣','仕丁三人衆'];
function foundry(c:C,b:number,a:RenderInput) {
  const ink='#171024',verm='#fc372a',ivory='#fff4cb';
  box(c,0,0,928,522,ivory);
  for(let j=0;j<30;j++)line(c,0,17*j,928,17*j,'#ac874d36');
  for(let j=0;j<54;j++)line(c,17*j,0,17*j,522,'#ac874d36');
  label(c,'活  字  雛',31,32,18,ink,700);label(c,'TYPE CASE   03 / 03',897,32,13,ink,650,'right');
  const close=step(b,10,12.5)-step(b,14,15.8);
  const lean=sin(PI*b/8)*.11;
  c.save();c.translate(464,265);c.transform(1,lean,-lean*.8,1,0,0);
  let n=0;
  for(let row=4;row>=0;row--){
    const phrase=sorts[row]!;
    const width=323+row*119,y=row*88-178;
    const stepW=(width-10)/phrase.length;
    c.save();c.translate(0,y*(1-close));
    const progress=step(b,(4-row)*1.02,1.5+(4-row)*1.02);
    box(c,-width/2-10,34,(width+20)*(.48+.52*progress),13,ink);
    box(c,-width/2-14,29,(width+28)*(.48+.52*progress),9,verm);
    for(let k=0;k<phrase.length;k++,n++){
      const t=step(b,.275*n,1.8+.275*n);
      const x=(k-(phrase.length-1)/2)*stepW;
      const h=71-13*Math.sin(t*PI)+4*a.beatPulse;
      c.save();c.translate(x*(1-close)+(1-t)*(n%2?120:-120),-6-(1-t)*465-27*sin(t*PI));
      c.rotate((1-t)*(k%2?.75:-.75)+close*PI);
      const face=(row+k)%3===1?ink:verm;
      box(c,-stepW*.48+6,-h*.5+5,stepW*.96,h,ink);
      box(c,-stepW*.48,-h*.5,stepW*.96,h,face);
      imprint(c,phrase[k]!,'900 113px '+(row%2?mincho:gothic),-stepW*.404,-h*.42,stepW*.808,h*.83,ivory);
      c.restore();
    }
    c.restore();
  }
  c.restore();
  if(close>.15){
    const t=step(close,.15,.92);
    c.save();c.translate(464,261);c.rotate((1-t)*1.3-.06);c.scale(.01+t,.01+t);
    box(c,-249,-213,497,425,ink);box(c,-255,-222,498,425,verm);
    c.lineWidth=3;c.strokeStyle=ivory;c.strokeRect(-240,-206,468,393);
    imprint(c,'雛','900 415px '+mincho,-210,-184,410,351,ivory);
    c.restore();
  }
  fibers(c);
}

// A sequence of lantern pairs disappears behind the virtual camera. A travelling
// pulse ignites each line of the avenue before it reaches the viewer.
function relay(c:C,b:number,a:RenderInput){
  const t=b/8, turn=step(b,6,11)-step(b,12.5,16);
  const bg=c.createLinearGradient(0,0,0,522);
  bg.addColorStop(0,'#08091b');bg.addColorStop(.52,'#492054');bg.addColorStop(1,'#08091b');
  c.fillStyle=bg;c.fillRect(0,0,928,522);
  c.save();c.translate(464,261);c.rotate(turn*PI);
  dot(c,0,0,77+18*a.bass,'#ea4668');
  for(let j=0;j<20;j++){
    const v=(j/19-.5)*970;
    line(c,v*.18,0,v*1.4,585,'#ad469d55',1.6);
  }
  const rows=Array.from({length:14},(_,k)=>(k/14+t)%1).sort((a,b)=>a-b);
  for(const d of rows){
    const depth=.03+1.65*d**3;
    const hue=d<.56?'#ff9575':'#ff4773';
    const on=.19+.8*(.5+.5*cos(d*12-b*PI))**2;
    line(c,-630*depth,174*depth,630*depth,174*depth,'#e2659f7a',2*depth);
    for(const side of [-1,1]){
      c.save();c.translate(318*depth*side,0);c.scale(depth,depth);
      box(c,-7,-61,14,238,'#110916');
      box(c,-41,158,82,18,'#100919',6);box(c,-27,144,54,16,'#12091c',4);
      c.translate(0,-83);
      const f=c.createRadialGradient(0,0,28,0,0,177);
      f.addColorStop(0,hue+'f2');f.addColorStop(1,hue+'00');
      c.save();c.globalAlpha=on;c.globalCompositeOperation='screen';c.fillStyle=f;c.fillRect(-178,-178,356,356);c.restore();
      c.save();c.scale(.81,1);
      const g=c.createRadialGradient(0,0,0,0,0,90);
      g.addColorStop(0,'#fffdeb');g.addColorStop(.55,'#ffcb84');g.addColorStop(1,hue);
      dot(c,0,0,86,'#432040');c.globalAlpha=on;c.fillStyle=g;c.fill();c.globalAlpha=1;
      for(let j=-3;j<=3;j++){
        c.beginPath();c.ellipse(0,0,Math.abs(j)*26+.1,86,0,0,tau);
        c.strokeStyle='#301536ba';c.lineWidth=2.5;c.stroke();
      }
      c.restore();
      for(const k of [-1,1])box(c,-38,79*k-7,76,14,'#180f28',5);
      dot(c,0,-97,10,'#c99349');c.restore();
    }
  }
  c.restore();
  for(let m=0;m<50;m++){
    const v=(b*.17+hash(m+20))%1;
    const xx=hash(m)*928+84*sin(6*v+m),yy=v*600-46;
    c.save();c.translate(xx,yy);c.rotate(m+b*1.3);
    c.scale(.5+.28*sin(b+m),1);dot(c,0,0,2+6*hash(m+110),'#ff96b7df');c.restore();
  }
}

export function drawMotionFile(c:C,i:number,b:number,a:RenderInput):void {
  const file=files[i]!;
  const zoom=step(b,8,11)*(1-step(b,13,16));
  const pc=Math.round(100*zoom)+' %',db=Math.round(a.bass*60-60)+' dB';
  const values=[
    [String(Math.round(b*150)),pc,db],[String(floor(4*b)),pc,Math.round(180*zoom)+'°'],
    ['春 / α',pc,String(floor(b*100))],[db,Math.round(a.energy*100)+' %',Math.round(b*36)+'°'],
    ['+ 36 px','3 px',pc],[Math.round(b*67.5)+'°',pc,String(Math.round(465+54*sin(b*PI/4)))],
    ['464, 261',pc,Math.round(180*zoom)+'°'],[pc,db,String(floor(b*100))],
  ];
  c.save();
  motionDesk(c,b,a,file,values[i]!);
  const u=zoom*[.16,.24,.36,.95,.79,.94,.55,.98][i]!;
  c.translate(784+16*u,365+85*u);c.scale(1+.74*u,1+.74*u);c.translate(-464,-261);
  c.beginPath();c.rect(0,0,928,522);c.clip();
  [cinema,folding,matte,spectrum,roto,station,foundry,relay][i]!(c,b,a);
  // The track matte, meters and roto brush place tool overlays after filtering.
  if(i!==2&&i!==3&&i!==4)applyArtwork(c,0,0,928,522);
  c.restore();
}
