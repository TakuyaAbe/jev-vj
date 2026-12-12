import type { RenderInput } from '../../types';
import { type C, TAU, ramp, fill, fade, box, type, ink, paper, gothic, mincho, label, dot, line, ellipse, grain } from './print-tools';
import { column, minamimon } from './layout-type';
import { applyArtwork } from './artwork';
import { pizza } from './mochi';

export const shashokuFiles = [
  ['採字窓','文字盤を滑らせて一字ずつ拾う。採字窓から黒い文字の海へ'],
  ['変形レンズ','回転するレンズの切り替えで文字が長体、平体に伸び縮みする'],
  ['暗室の春','赤い安全灯の下で印画紙を揺らすと、銀の粒から春が現れる'],
  ['一歯詰め','送りを詰めるたびに minamimon が組み上がり、印画紙を埋め尽くす'],
  ['写植指定','赤鉛筆の指定に沿って原稿の文字が太り、詰まり、踊り出す'],
] as const;

const {sin,cos,PI}=Math;
const dark='#101513', enamel='#424f4d', orange='#ff5a14', brass='#f6d698';
const silver=['#262b29','#575e5c','#edece0','#848f8e','#353d3c','#bdc3bd','#545850','#171918'];
const pulse=(t:number)=>Math.exp(-6*(t%1));
function metal(c:C,x:number,y:number,w:number,h:number,vertical=false,colors=silver) {
  c.fillStyle=fade(c.createLinearGradient(x,y,x+(vertical?w:0),y+(vertical?0:h)),...colors);
  c.fillRect(x,y,w,h);
}
function disc(c:C,x:number,y:number,r:number,colors=silver) {
  ellipse(c,x,y,r,r,fade(c.createLinearGradient(x-r,y-.5*r,x+r,y+.4*r),...colors));
}
function bolt(c:C,x:number,y:number,r=10) {
  dot(c,x,y+2,r+2,'#0009'); disc(c,x,y,r);
  c.save(); c.translate(x,y); c.rotate((x+y)*.109);
  box(c,-.82*r,-.12*r,r*1.64,r*.24,dark); c.restore();
}
function plate(c:C,x:number,y:number,w:number,h:number,col=enamel) {
  box(c,x+5,y+11,w,h,'#030506b0',13);
  box(c,x,y,w,h,'#a9b0a6',13); box(c,x+2,y+3,w-4,h-5,col,12);
  for(const xx of [x+17,x+w-17])for(const yy of [y+17,y+h-17])bolt(c,xx,yy,7);
}
function marks(c:C,x:number,y:number,n:number,pitch:number,col:string) {
  for(let j=0;j<n;j++){
    box(c,x+j*pitch,y,1.3,j%10===0?22:j%5===0?16:9,col);
    if(j%10===0)label(c,String(j/10),x+j*pitch,y+32,11,col,450,'center');
  }
}
function base(c:C,col=dark) {
  metal(c,0,0,1600,900,false,[col,'#101212',col]);
  c.save();c.scale(1.29,1.22);grain(c,.07);c.restore();
}
function zoom(c:C,x:number,y:number,z:number) {
  c.translate(x,y); c.scale(z,z); c.translate(-x,-y);
}
function dial(c:C,x:number,y:number,r:number,t:number,text:string) {
  c.save();c.translate(x,y);c.scale(r/100,r/100);
  dot(c,3,9,105,'#0009');disc(c,0,0,101);dot(c,0,0,97,dark);
  c.save();c.rotate(t);
  for(let j=0;j<72;j++){
    c.rotate(TAU/72); box(c,-.8,-95,1.6,j%6===0?16:7,paper);
    if(j%6===0)label(c,String(j/6),0,-69,12,brass,470,'center');
  }
  disc(c,0,0,57);dot(c,0,0,51,'#202523');
  for(let j=0;j<56;j++){
    c.rotate(TAU/56);box(c,-1,-54,2,8,'#101413');
  }
  box(c,-2,-45,4,18,orange); c.restore();
  label(c,text,0,3,text.length>8?11:13,paper,460,'center');
  fill(c,'M-8 -110L8 -110L0 -97Z',orange);
  c.restore();
}
function key(c:C,x:number,y:number,b:number) {
  disc(c,x,y,69);dot(c,x,y,59,'#040505');
  const d=y-7+9*pulse(b);
  dot(c,x,d+6,49,'#641808');
  ellipse(c,x,d,49,49,fade(c.createRadialGradient(x-15,d-21,4,x,d,50),'#ff8655','#d13212','#91180b'));
  label(c,'EXPOSE',x,d,15,paper,520,'center');
}
function tag(c:C,x:number,y:number,w:number,name:string) {
  box(c,x,y,w,48,'#0b110f',3);
  label(c,name,x+w/2,y+24,13,brass,470,'center');
  bolt(c,x+12,y+24,4); bolt(c,x+w-12,y+24,4);
}

const rows=[
  'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほ',
  '春夏秋冬東西南北朝昼夕夜山川海原雲霞空雪雨露霜風光星月花鳥風',
  '天地玄黄宇宙洪荒日月盈昃辰宿列張寒来暑往秋収冬蔵閏余成歳律呂',
  '一二三四五六七八九十百千万億兆円年月日曜明治大正昭和平成人令',
  '桜桃梅椿苺柿梨葡萄桐竹笹柳葉花梢枝庭緑紅白金銀青朱若草萌香色',
  '印刷活字版面大中小写植文字書体紙組行間詰校正指定写真現像感光',
  '雛祭姫殿冠髪飾檜扇菱餅盃膳宴鼓笛楽舞歌声調灯明絹衣裳重袂袖襟',
  'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ',
  'まみむめもやゆよらりるれろわをんがぎぐげござじずぜぞだぢづで',
];
let glass:HTMLCanvasElement|undefined;
function matrix() {
  if(glass)return glass;
  glass=document.createElement('canvas'); glass.width=2304; glass.height=1408;
  const d=glass.getContext('2d')!;
  box(d,0,0,2304,1408,'#0a0f10');
  d.font='500 51px '+mincho;d.textAlign='center';d.textBaseline='middle';
  for(let y=0;y<22;y++)for(let x=0;x<36;x++){
    const s=rows[y%rows.length]!;
    d.fillStyle=(x%6===0||y%5===0)?'#d4be90':'#f6eee0';
    d.fillText(s[x%s.length]!,32+x*64,32+y*64);
    if(x%6===0)box(d,x*64,y*64,1.7,64,'#695e48');
    if(y%5===0)box(d,x*64,y*64,64,1.6,'#695e48');
  }
  return glass;
}
function pick(c:C,b:number,a:RenderInput) {
  base(c); const z=ramp(b,3.3,10)*(1-ramp(b,12.9,16));
  const camera=1+3.35*z+.04*a.bass;
  zoom(c,699,446,camera);
  plate(c,10,5,1580,890);
  plate(c,44,84,1309,711,'#172222');
  const glass=matrix(), idx=Math.floor(b)%8;
  const mix=ramp(b%1,.28,.89);
  const points=[[13,10],[16,12],[22,7],[12,15],[15,9],[19,13],[11,14],[21,11]];
  const here=points[idx]!,next=points[(idx+1)%8]!;
  const x=32+64*(here[0]!+(next[0]!-here[0]!)*mix);
  const y=32+64*(here[1]!+(next[1]!-here[1]!)*mix);
  c.save(); c.beginPath();c.rect(74,119,1249,648);c.clip();
  c.drawImage(glass,699-x,446-y);
  const shade=c.createRadialGradient(699,446,74,699,446,682);
  c.fillStyle=fade(shade,'#15130900','#10292043','#040615bd');c.fillRect(74,119,1249,648);
  applyArtwork(c,74,119,1249,648);
  c.restore();
  metal(c,42,62,1313,28);
  marks(c,82,92,154,8,paper);
  metal(c,42,791,1313,25);
  // A fixed optical finder over moving black glass.
  for(const s of [-1,1]){
    metal(c,686,446+s*107,26,245*s,true);
    bolt(c,699,446+s*134,8);
  }
  dot(c,703,453,131,'#000b');disc(c,699,446,124);dot(c,699,446,115,dark);
  disc(c,699,446,105,['#986b2d','#ffecac','#74502a','#cf9d4b']);
  c.save();c.beginPath();c.arc(699,446,98,0,TAU);c.clip();
  // Re-set just the nine visible neighbours at the optical magnification.
  // Magnifying the cached sheet would also magnify its bitmap pixels.
  box(c,598,345,202,202,'#0a0f10');
  c.font='500 132px '+mincho;c.textAlign='center';c.textBaseline='middle';
  for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++) {
    const col=Math.floor(x/64)+j, row=Math.floor(y/64)+k;
    const chars=rows[row%rows.length]!;
    c.fillStyle=col%6===0||row%5===0?'#d4be90':'#f6eee0';
    c.fillText(chars[col%chars.length]!,699+(col*64+32-x)*2.58,446+(row*64+32-y)*2.58);
  }
  const light=fade(c.createRadialGradient(676,395,12,699,446,101),'#8cd6de28','#40ffaa09','#00291dcd');
  c.fillStyle=light;c.fillRect(600,347,198,198);
  box(c,601,446,196,.75,orange);box(c,699,348,.75,196,orange);
  ellipse(c,665,382,33,5,'#eefbff52',-.43);
  box(c,600,348,198,196,'rgba(255,224,168,'+(.38*pulse(b))+')'); c.restore();
  plate(c,1371,80,184,719,'#24302f');
  tag(c,1383,119,160,'M – 33');
  dial(c,1463,279,76,b*.44,'SIZE');dial(c,1463,498,76,-b*.68,'ADVANCE');
  key(c,1463,679,b);
  tag(c,90,829,306,'南門光学    /    PHOTOTYPESETTER');
  metal(c,488,840,808,29);
}

// Six objectives on a click-stop turret. A change of objective alters
// the projected image, never the shape of the metal barrel.
function turret(c:C,x:number,y:number,r:number,angle:number) {
  c.save(); c.translate(x,y);c.scale(r/400,r/400); c.rotate(angle);
  disc(c,0,0,402); dot(c,0,0,393,'#17191c');disc(c,0,0,378,['#101920','#646962','#292e31','#0b1219']);
  for(let j=0;j<6;j++){
    c.rotate(TAU/6);
    disc(c,0,-244,116);dot(c,0,-244,109,'#111416');
    disc(c,0,-244,91);dot(c,0,-244,86,'#080a0c');
    const glass=fade(c.createRadialGradient(-23,-280,2,0,-244,78),'#120b20','#0c2231','#00484d','#662c50','#130f18');
    ellipse(c,0,-244,78,78,glass);
    ellipse(c,-26,-288,32,11,'#eefbff83',-.56);
    dot(c,38,-212,7,'#ffc277a0');
    label(c,['COND. 1','COND. 2','FLAT 1','FLAT 2','NORMAL','OBLIQUE'][j]!,0,-344,11,brass,480,'center');
    for(let k=-8;k<=8;k++) {
      c.save();c.translate(0,-244);c.rotate(k*.095);box(c,-1,93,2,k%4?6:13,paper);c.restore();
    }
    bolt(c,72,-128,10);
  }
  disc(c,0,0,116); dot(c,0,0,99,dark);disc(c,0,0,79);
  dot(c,0,0,62,'#292829');bolt(c,0,0,39); c.restore();
}
function lens(c:C,b:number,a:RenderInput) {
  const n=Math.floor(b/2), p=ramp(b%2,1.22,1.95), t=n+p;
  const z=ramp(b,2,5)*(1-ramp(b,6,9));
  base(c,'#203538');
  c.save();zoom(c,570,409,1+z*.74);
  turret(c,251,445,519,-t*PI/3+PI/6);
  c.restore();
  plate(c,772,9,798,882,'#252b2c');
  box(c,812,57,719,779,'#050a09');
  const dims=[[.61,1],[.43,1],[1,.66],[1,.45],[1,1],[.73,.94]];
  const factor=(k:number)=>dims[n%6]![k]!*(1-p)+dims[(n+1)%6]![k]!*p;
  const w=571*factor(0),h=573*factor(1);
  c.save();c.translate(1171,439);c.transform(1,0,-.19*Math.max(0,1-Math.abs(t-5)),1,0,0);
  type(c,'桃雛鏡春'[Math.floor(b/4)]!,-w/2,-h/2,w,h,'#c6ffce',mincho);
  c.restore();
  for(const xx of [865,1477])for(const yy of [105,771]){
    box(c,xx-14,yy,28,1,brass); box(c,xx,yy-14,1,28,brass);
  }
  box(c,812,57,719,779,'rgba(187,255,220,'+(.23*a.beatPulse)+')');
  applyArtwork(c,812,57,719,779);
  tag(c,955,829,424,['CONDENSED 1','CONDENSED 2','FLAT 1','FLAT 2','NORMAL','OBLIQUE'][Math.round(t)%6]!+'      /      '+Math.round(w/5.71)+' × '+Math.round(h/5.73)+' %');
  metal(c,746,74,40,740,true);
  metal(c,25,796,703,33);
  fill(c,'M755 431L717 445L755 459Z',orange);
}

function developer(c:C,b:number,a:RenderInput) {
  base(c,'#690d04');
  const rise=ramp(b,.5,7)*(1-ramp(b,13,16));
  const t=b*PI/4;
  const warmth=['#43120e','#cb3918','#ffc48e','#671c11','#1d0805'];
  zoom(c,808,459,1+.37*ramp(b,6,10)*(1-ramp(b,12,16)));
  plate(c,91,29,1418,839,'#9e260d');
  box(c,121,55,1358,790,'#340305',34);
  for(let j=0;j<16;j++)box(c,155+84*j,72,19,753,'#661609',8);
  const x=260+34*sin(t),y=137+10*cos(t);
  box(c,x+9,y+9,1080,627,'#14050996');box(c,x,y,1080,627,'#f8864e');
  c.save();c.translate(x,y);
  c.globalAlpha=rise;
  dot(c,543,315,257,'#411010');
  for(let j=0;j<34;j++) {
    const v=j*TAU/34;
    ellipse(c,536+199*cos(v),311+185*sin(v),170,21,'#641412',v+.9);
  }
  type(c,'春',337,98,414,433,'#ffb974',mincho);
  column(c,'春は、まだか。',992,68,52,'#4f0b04',68);
  column(c,'三月三日　桃の節句',95,163,28,'#4f0b04',39);
  c.globalAlpha=1;
  c.beginPath();c.rect(0,0,1080,627);c.clip();grain(c,.2);c.restore();
  applyArtwork(c,x,y,1080,627);
  c.save();c.beginPath();c.rect(125,58,1349,778);c.clip();
  for(let j=0;j<12;j++){
    const v=TAU*j/12+t*.5;
    const yy=447+399*cos(v);
    line(c,'M122 '+yy+' q350 '+(90*sin(t+j)+41*a.bass)+' 685 0 t725 0','#ffb39145',1+j%4);
  }
  for(let j=0;j<53;j++){
    const k=j*77, bx=143+(k%1300)+22*cos(j+t),by=102+(k*31%691)+14*sin(j+t);
    dot(c,bx,by,2+j%6,'#5f0c0c52');dot(c,bx-1,by-2,1+j%2,'#ffbc817b');
  }
  c.restore();
  // Stainless tongs dip with the paper under the safelight.
  c.save();c.translate(x+1071,y+46);c.rotate(-.65);
  metal(c,-51,-18,568,36,false,warmth);box(c,-42,-24,73,48,'#41100a',8);
  metal(c,25,-25,397,49,false,warmth); bolt(c,72,0,10); c.restore();
}

function teeth(c:C,b:number,a:RenderInput) {
  base(c,'#415049');
  const zoomOut=ramp(b,1,9)*(1-ramp(b,13,16));
  const z=3.1-2.1*zoomOut;
  c.save(); zoom(c,878,405,z);
  plate(c,34,12,1531,873);
  metal(c,107,78,1386,729,true);
  box(c,172,110,1256,677,paper);
  const squeeze=ramp(b,2,11)*(1-ramp(b,14,16));
  const pitch=293-143*squeeze;
  for(let j=0;j<22;j++){
    const x=1398-j*57;
    const u=638*j-b*231;
    minamimon(c,x,129,52,637,pitch,u,j%5?'#141521':'#b92318');
  }
  applyArtwork(c,172,110,1256,677);
  for(const yy of [62,767]){
    metal(c,131,yy,1342,66);
    for(let j=0;j<59;j++)box(c,145+22*j,yy+9,4,47,'#1115');
    for(const x of [132,1423])metal(c,x,yy-17,51,100,false);
  }
  c.restore();
  const at=839+372*sin(PI*b/4)*zoomOut;
  metal(c,0,58,1600,52); marks(c,20,66,196,8,dark);
  metal(c,0,777,1600,89);
  plate(c,at-99,698,198,177,'#333a36');
  dial(c,at,783,72,-b*1.7,'ADVANCE');
  fill(c,'M'+(at-18)+' 698l18 -44l18 44Z',orange);
  box(c,at-1,110,2,544,'#e5503b9a');
  tag(c,42,799,316,'CHARACTER PITCH     /     '+(24-8*squeeze).toFixed(1)+' H');
  key(c,1488,798,b);dot(c,1366,814,9+5*a.beatPulse,orange);
}

function specification(c:C,b:number,a:RenderInput) {
  const blue='#355585', red='#d22e17';
  base(c,'#745b46');
  for(let j=0;j<70;j++)box(c,0,j*13,1600,1,'#d5a1721d');
  const t=TAU*b/16;
  const close=ramp(b,1,6)*(1-ramp(b,12,16));
  zoom(c,957,435,1+.37*close);
  box(c,183,51,1213,819,'#0007');
  box(c,175,42,1213,819,'#f6f0da');
  label(c,'写　植　指　定　紙',251,99,27,blue,700);
  label(c,'南門印刷　　原稿 03 — 03　　　　縮尺 100 %',854,104,18,blue,600);
  box(c,245,140,1075,3,blue);
  for(let j=0;j<=20;j++){
    box(c,273+50*j,186,1,550,'#7395aa7b');
    if(j<=11)box(c,273,186+j*50,1000,1,'#7395aa7b');
  }
  const guide=['極太明朝','120 Q','一歯ツメ','天地中央'];
  const block=['春','来','る'];
  const press=ramp(b,4,7)*(1-ramp(b,13,16));
  for(let j=0;j<3;j++){
    const y=209+j*(186-24*press);
    type(c,block[j]!,874-53*press,y,206+106*press,151,ink,mincho,press>.5?800:400);
  }
  column(c,'第03回　桃の節句',1201,215,37,ink,52);
  column(c,'春の訪れをお祝いします。',714,211,26,ink,39);
  column(c,'三月三日　南門会館',654,211,26,ink,39);
  let px=563,py=246;
  for(const [j,s] of guide.entries()){
    const u=ramp(b,j*2,1.65+j*2);
    if(!u)continue;
    const y=252+j*122;
    c.save();c.translate(303,y); c.rotate(-.07);
    c.beginPath();c.rect(-10,-42,293*u,88);c.clip();
    label(c,s,0,0,39,red,600);line(c,'M0 30Q110 17 241 24',red,3);c.restore();
    const v=ramp(b,1.2+j*2,2+j*2);
    if(v>0){
      c.save();c.setLineDash([700*v,900]);
      line(c,'M543 '+y+'Q714 '+(y-71)+' 811 '+(y+25),red,2.8);c.restore();
    }
    px=303+240*u+268*v;py=y-8+33*v-38*sin(v*PI);
  }
  const ok=ramp(b,9,10.25)*(1-ramp(b,14,16));
  if(ok>0){
    c.save();c.translate(505,670);c.rotate(-.23);c.scale(ok,ok);
    c.strokeStyle=red;c.lineWidth=6;c.beginPath();c.arc(0,0,66,0,TAU);c.stroke();
    label(c,'校了',0,2,47,red,800,'center'); c.restore();
  }
  grain(c,.09);
  applyArtwork(c,175,42,1213,819);
  // Finger grip, pencil ferrule and lacquer, laid above the proof.
  c.save();c.translate(px+390*ok,py+102*ok+7*a.beatPulse); c.rotate(.72+.19*cos(4*t));
  fill(c,'M0 0L96 -22L96 22Z','#dbb180');fill(c,'M0 0L30 -7L30 7Z',red);
  metal(c,87,-22,569,44,false,['#831913','#f55b38','#c11617','#740a06']);
  label(c,'M I N A M I    /    0 3',228,0,15,brass,650);
  metal(c,656,-23,73,46);box(c,729,-22,51,44,'#ec9479',4);c.restore();
  metal(c,400,22,779,50);
  for(let x=446;x<1180;x+=177)bolt(c,x,45);
  c.save(); c.translate(84,37); c.rotate(PI/2);
  metal(c,0,-28,845,76);marks(c,31,-24,107,7,dark);c.restore();
}

function pie(c:C,b:number,a:RenderInput) {
  base(c,'#28342d');
  const z=ramp(b,4,8)*(1-ramp(b,12.5,16));
  zoom(c,881,442,1+.22*z);
  plate(c,36,29,1528,842);
  box(c,280,79,1228,728,dark);
  box(c,314,106,1160,669,'#ffedc6');
  const progress=ramp(b,.35,7.4)*(1-ramp(b,13.1,16));
  c.save();c.beginPath();c.rect(316,112,1154*progress,646);c.clip();
  for(const [j,text] of ['OKACHI','DOMINO','CLUB'].entries())
    type(c,text,345,149+154*j,505,142,'#bf2217');
  label(c,'南 門 写 植　　／　　三 月 三 日',362,687,24,ink,700);
  type(c,'菱餅ピザ',919,148,253,57,ink,gothic,900);
  c.save(); c.translate(1134,482);c.rotate(.4+.15*sin(TAU*b/4));
  pizza(c,0,0,496+a.bass*28,ramp(b,8,10)*(1-ramp(b,11.87,13)));c.restore();
  c.restore();
  if(progress<.99) {
    const s=316+1154*progress;
    const beam=fade(c.createLinearGradient(s-69,0,s+12,0),'#ffca4400','#ffed88ce','#fffffb','#ff8f1720');
    c.fillStyle=beam;c.fillRect(s-69,113,81,644);
  }
  applyArtwork(c,314,106,1160,669);
  metal(c,283,60,1230,41);marks(c,305,62,147,8,dark);
  metal(c,268,785,1230,67);
  const cx=316+1154*progress;
  plate(c,cx-71,724,142,138,'#1a2320');
  disc(c,cx,782,49);dot(c,cx,782,40,dark);dot(c,cx,782,28,'#ee7206');
  dot(c,cx-7,775,9+7*a.beatPulse,paper);
  plate(c,61,67,183,760,'#27362f');
  tag(c,68,113,170,'ODC　/　03');
  dial(c,150,287,75,b,'SIZE');dial(c,150,511,75,-b,'EXPOSURE');
  key(c,151,707,b);
}

const scenes=[pick,lens,developer,teeth,specification,pie];
export function drawShashokuFile(c:C,i:number,b:number,a:RenderInput):void {
  c.save(); c.beginPath(); c.rect(0,0,1600,900); c.clip();
  scenes[i]!(c,b%16,a);
  c.restore();
}

export const phototypeParts = { base, plate, metal, marks, dial, key, tag, bolt, disc, zoom, turret };
