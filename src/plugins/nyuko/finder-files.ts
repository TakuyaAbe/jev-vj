import type { RenderInput } from '../../types';
import { home } from './desktop';
import { applyArtwork } from './artwork';
import { type C, box, cursor, dot, ellipse, fade, fill, gothic, ink, label, line, mincho, paper, points, ramp, TAU, type } from './print-tools';

export const finderFiles = [
  ['クイックルック・巡回展','スペースキーで開いたポスターが、拍ごとに手前へせり出す'],
  ['タグ・七色の音階','タグの丸がファイルから離れ、音に合わせて光る譜面になる'],
  ['AirDrop・折り鶴','仲間のアイコンをめがけ、紙の鶴が電波の輪を飛び越える'],
  ['カラム表示・春の短冊','フォルダをたどると列の隙間から雛の字が現れる'],
  ['伸びる猫.zip','ファスナーから一筆描きの猫がのびのびと踊り出す'],
] as const;
const {sin,cos,PI,abs,floor}=Math;
const red='#ff3424',blue='#163bda',pink='#ffa6cb',yellow='#ffea32',black='#191828';
const tagColors=['#ff3b45','#ff852e','#ffcb00','#3dd470','#209bff','#bb5bff','#9398aa'];
const beat=(b:number,a:RenderInput)=>.46*Math.exp(-6*(b%1))+.29*a.beatPulse+.25*a.bass;
const mix=(x:number,y:number,t:number)=>x+t*(y-x);
const span=(b:number,s=2,m=6,e=12,h=16)=>ramp(b,s,m)-ramp(b,e,h);
function ring(c:C,x:number,y:number,r:number,col:string,w:number){
  c.beginPath();c.arc(x,y,r,0,TAU);c.lineWidth=w;c.strokeStyle=col;c.stroke();
}
function frame(c:C,title:string,p:number,night=false){
  const fg=night?'#fff':black;
  c.translate(800,429-22*p);c.scale(1+.48*p,1+.48*p);c.translate(-600,-355);
  c.save();c.shadowColor='#14103277';c.shadowOffsetY=22;c.shadowBlur=56;
  box(c,0,0,1200,710,night?'#201f2bea':'#fbfaff',20);c.restore();
  c.beginPath();c.roundRect(0,0,1200,710,20);c.clip();
  tagColors.slice(0,3).forEach((col,k)=>dot(c,28+k*25,30,8,k===2?'#2ac857':col));
  label(c,'‹   ›',119,26,34,fg);
  label(c,title,190,30,20,fg,720);
  label(c,'▦    ☷    ◫    ⊞      ⌄        ◌        ⌕   検索',1163,30,19,fg,500,'right');
  box(c,0,59,1200,1,night?'#ffffff26':'#dedde8');
  c.beginPath();c.rect(0,60,1200,650);c.clip();
}

// Original prints. The carousel uses the same art at contact-sheet and poster scale.
const prints:HTMLCanvasElement[]=[];
function poster(i:number) {
  if(prints[i])return prints[i]!;
  const cv=document.createElement('canvas');cv.width=840;cv.height=1160;
  const c=cv.getContext('2d')!;c.scale(2,2);
  const bg=[paper,blue,red,yellow,black,pink,blue,paper][i]!;
  const fg=[ink,paper,paper,ink,pink,red,yellow,blue][i]!;
  box(c,0,0,420,580,bg);
  c.save();c.translate(210,270);
  switch(i%4){
    case 0:
      for(let j=0;j<20;j++){
        c.rotate(TAU/20);
        ellipse(c,0,-117,27,108,i?red:'#fa3024');
        ellipse(c,0,-153,9,59,bg);
      }
      dot(c,0,0,98,fg);type(c,i?'春':'雛',-67,-69,134,138,bg,mincho);
      break;
    case 1:
      for(let j=0;j<33;j++){
        c.save();c.rotate(j*.061);
        ring(c,0,92-j*2,183-j*3.8,fg,4);c.restore();
      }
      dot(c,-62,-88,105,i===1?red:blue);
      type(c,'三',-129,-144,134,112,paper,gothic);break;
    case 2:
      type(c,'03',-188,-206,376,448,fg);
      c.rotate(-.42);box(c,-288,-68,576,136,ink);
      type(c,'桃 の 節 句',-167,-46,334,92,paper,mincho);break;
    default:
      for(let j=-3;j<=3;j++)for(let k=-4;k<=4;k++){
        c.save();c.translate(j*56,k*48);c.rotate((k+j)*.43);
        ellipse(c,0,0,12,35,fg);c.restore();
      }
      dot(c,0,0,91,red);type(c,'舞',-59,-62,118,124,paper,mincho);
  }
  c.restore();
  box(c,18,17,384,2,fg);box(c,18,535,384,2,fg);
  label(c,'H I N A    /    M A T S U R I',18,36,15,fg,720);
  label(c,'0'+(i+1)+'   —   08',400,36,16,fg,720,'right');
  label(c,'GRADUATION  EXHIBITION',18,555,15,fg,700);
  label(c,'三 月 三 日',402,555,14,fg,700,'right');
  return prints[i]=cv;
}
function quick(c:C,b:number,a:RenderInput){
  const p=span(b,3,7,12,16),s=floor(b)+ramp(b%1,.51,1),q=beat(b,a);
  const n=Math.round(s)%8;
  frame(c,'ポスター_0'+(n+1)+'.pdf',p,true);
  box(c,0,60,1200,650,'#11111dbf');
  const draw=(j:number)=>{
    const d=j-s, k=abs(d), w=1/(1+k*.3);
    c.save();c.translate(600+Math.sign(d)*(346*k-42*k*k),356+28*p+k*9);
    c.rotate(d*.037);c.scale(w*(1-.50*ramp(k,0,1.6)),w);
    c.transform(1,.16*Math.sign(d)*ramp(k,0,1),0,1,0,0);
    const z=.909+.058*p+.038*q;c.scale(z,z);
    c.drawImage(poster((j+16)%8),-210,-290,420,580);
    box(c,-210,-290,420,580,'rgba(5,4,23,'+Math.min(.77,.29*k)+')');
    c.restore();
  };
  const center=Math.round(s);
  for(let k=3;k>0;k--){draw(center-k);draw(center+k)}
  draw(center);
  applyArtwork(c,0,60,1200,p<.6?573:650);
  if(p<.6)for(let i=0;i<8;i++){
    const x=412+i*48;
    if(i===n)box(c,x-4,633,46,62,'#609bff',5);
    c.drawImage(poster(i),x,637,38,54);
  }
}

function tags(c:C,b:number,a:RenderInput){
  const p=span(b),q=beat(b,a),u=span(b,5,9,12,15);
  frame(c,'すべてのタグ',p,true);
  box(c,0,60,1200,650,'#111021');
  const names=['赤','オレンジ','イエロー','グリーン','ブルー','パープル','グレー'];
  c.save();c.globalAlpha=1-p;
  box(c,0,60,231,650,'#353442');
  label(c,'タグ',28,102,16,'#aaaabb',600);
  names.forEach((t,k)=>label(c,t,79,151+k*74,19));
  label(c,'名前',315,103,16);label(c,'タグ',908,103,16);
  for(let j=0;j<14;j++){
    const y=148+j*39;
    if(j%2===0)box(c,243,y-19,949,38,'#ffffff09',7);
    box(c,275,y-13,20,26,paper,2);box(c,277,y-9,16,17,tagColors[j%7]!);
    label(c,'色校正_第'+(j+1)+'稿.pdf',315,y,17);
    label(c,(j*61+104)+' KB',1154,y,15,'#aaaabb',400,'right');
  }
  c.restore();
  for(let k=0;k<7;k++){
    const col=tagColors[k]!;
    const freq=[a.sub,a.bass,a.bass,a.mid,a.mid,a.high,a.high][k]!;
    for(let j=-1;j<14;j++){
      const v=(j+1)/15,t=v*TAU+TAU*b/8+k*.19;
      const r=60+38*k+15*freq+q*25+17*sin(5*t+b*PI*.5);
      const wave=sin(7*v+b*PI/2+k*.45);
      const x=mix(j<0?46:914+21*k,mix(214+772*v,600+r*cos(t),u),p);
      const y=mix(j<0?151+74*k:148+j*39,mix(379+(k-3)*(41+19*freq)+wave*74,369+r*sin(t),u),p);
      const rad=mix(j<0?12:9,(13+7*wave+q*5+9*freq)*(1-u*.47*(1-k/6)),p);
      dot(c,x,y,rad+1,'#141326');dot(c,x,y,rad,col);
      if(p>.6)ring(c,x,y,rad+3+q*8,col+'66',1.4);
    }
  }
  // While the file list is visible the dots still belong to Finder's UI.
  if(p===1)applyArtwork(c,0,60,1200,650);
  if(p<.35)cursor(c,46,151+444*ramp(b,0,2.7),true);
}
function crane(c:C,x:number,y:number,r:number,angle:number,flap:number,col:string){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);
  const a=67+flap*54;
  points(c,[-42,6,-90,-21,-18,-12,0,9],col);
  points(c,[-9,-12,72,-a*.8,19,12],paper);
  points(c,[-9,-12,72,-a*.8,19,12],'#171f6940');
  points(c,[-45,5,4,-11,36,-5,4,23],col);
  points(c,[7,23,52,-47,70,-35,50,-36,29,4],col);
  points(c,[-42,6,-68,-a,13,2,4,23],paper);
  points(c,[-68,-a,13,2,4,23],'#20266e45');
  points(c,[13,2,4,23,-42,6],col);
  c.restore();
}
function drop(c:C,b:number,a:RenderInput){
  const p=span(b,3,7,12,16),q=beat(b,a);
  frame(c,'AirDrop',p,true);
  c.fillStyle=fade(c.createLinearGradient(0,60,0,710),'#060f4a','#1742cb','#55c9fc');c.fillRect(0,60,1200,650);
  for(let i=0;i<11;i++){
    const r=((i+b/2)%11)*66;
    ring(c,600,422,r,'#b5f3ff60',1+q*2);
  }
  const angle=(j:number)=>(j+.5)*TAU/6+p*b*PI/8;
  for(let k=0;k<32;k++){
    const f=(b/4+k/32)%1;
    if(k>6+25*p)continue;
    const t=k*2.4+f*1.23+b*PI/8,r=83+595*f*f;
    const z=(.15+1.1*f*f+.16*q)*sin(PI*f)**.4;
    crane(c,600+r*cos(t),395+r*.65*sin(t),z,Math.atan2(sin(t),cos(t))+.48,sin(b*PI*2+k),[yellow,pink,red,paper][k%4]!);
  }
  const f=b%1,dir=angle(floor(b)%6);
  crane(c,600+364*cos(dir)*f,393+219*sin(dir)*f-57*sin(f*PI),
    (.74+.82*p)*sin(PI*f),dir,cos(f*TAU),yellow);
  applyArtwork(c,0,60,1200,650);
  for(let j=0;j<6;j++){
    const theta=angle(j);
    const x=600+364*cos(theta),y=384+219*sin(theta);
    const color=tagColors[j]!;
    dot(c,x,y,43,paper);dot(c,x,y,40,color);
    dot(c,x,y-9,14,paper);ellipse(c,x,y+19,24,13,paper);
    dot(c,x-5,y-10,1.65,ink);dot(c,x+5,y-10,1.65,ink);
    if(j%2)ellipse(c,x+2,y-21,14,6,black,.2*sin(j));
    if(j%3===0){ring(c,x-6,y-10,4,black,1.3);ring(c,x+6,y-10,4,black,1.3)}
    if((floor(b)%6)===j)ring(c,x,y,49+q*7,paper,4);
    label(c,['製本室','図書室','印刷所','編集部','同級生','先生'][j]!,x,y+62,16,'#fff',640,'center');
  }
  ring(c,600,393,82,'#d5f3ff',2);
  dot(c,600,393,66,'#fff');
  for(let j=0;j<4;j++){
    c.beginPath();c.arc(600,390,11+11*j,.71*PI,2.29*PI);c.strokeStyle=blue;c.lineWidth=5;c.stroke();
  }
  fill(c,'M600 410l-17 25h34Z',blue);
  label(c,'送信中…',600,504,20,'#fff',650,'center');
}

function columns(c:C,b:number,a:RenderInput){
  const p=span(b,2,7,12,16),q=beat(b,a),u=span(b,4,8,11,15);
  frame(c,'卒業制作　›　出力　›　分版　›　短冊',p);
  box(c,0,60,1200,650,blue);
  dot(c,600,389,220+q*35,red);
  type(c,'雛',368,174,464,412,paper,mincho);
  for(const x of [227,973])type(c,x===227?'桃':'花',x-60,324,120,130,paper,mincho);
  if(p>0)applyArtwork(c,0,60,1200,650);
  const titles=['色見本','本文','写真','雛祭り','書体','出力','分版','短冊','旧版','網点','切抜き','色校正','卒業制作','版下','装丁','索引'];
  for(let j=0;j<24;j++){
    const group=floor(j/6);
    const t=j*PI/8+b*PI/2;
    const w=50*(1-p*(.5+(.37-.32*u)*sin(t)+u*.48));
    if(w<1)continue;
    const x=j*50+(50-w)/2;
    c.save();c.beginPath();c.rect(x,60,w+.3,650);c.clip();
    c.translate(group*300,0);
    const y=p*sin(t)*121;
    box(c,0,60,300,650,j%2&&u>.2?'#d1e4ff':'#fafbff');
    box(c,299,60,1,650,'#c3c1cb');
    for(let k=-3;k<20;k++){
      const top=83+k*40+y;
      if(top<40||top>730)continue;
      const selected=(k+16)%16===(group*2+floor(b))%16;
      if(selected)box(c,8,top-18,284,36,group===3?'#007aff':'#d6dbec',6);
      box(c,22,top-11,13,7,'#198bff',2);
      box(c,22,top-8,27,18,'#40baff',3);
      if(j%6===0||j%6===5)label(c,'›',273,top,25,black);
      if(j%6>0&&j%6<4)label(c,titles[(k+group*3+16)%16]!,63,top,18,selected&&group===3?'white':black);
    }
    c.restore();
  }
  if(p<.5)cursor(c,144+300*(floor(b*2)%4),85+40*(floor(b)+2*(floor(b*2)%4)),true);
}

// A single elastic stroke, from the tip of the tail to the very last whisker.
function cat(c:C,b:number,a:RenderInput){
  const q=beat(b,a),t=b*PI/2;
  c.save();c.translate(812,466-45*q);c.rotate(.11*sin(t));
  c.transform(1.08-.1*q,0,.19*sin(t),1+.23*q,0,0);
  const tail=-348+92*cos(t);
  const paw=208-85*sin(t);
  const path='M-1030 132 C-642 304 -639 -242 -443 -221 C-214 -197 '+tail+' -8 -423 -62 C-558 -152 -427 -272 -321 -171 C-236 -90 -205 -89 -216 58 '+
    'C-250 210 -385 227 -294 266 C-202 308 -162 156 -124 127 S-119 311 -20 264 Q24 239 -28 213 Q-97 161 -47 121 '+
    'C37 76 96 131 131 108 Q155 102 139 223 C126 307 265 265 203 206 Q182 190 215 81 '+
    'C231 8 356 '+paw+' 387 51 C421 -15 330 41 291 -51 Q431 -67 377 -193 L361 -302 Q344 -333 267 -243 Q175 -266 128 -227 '+
    'Q22 -342 43 -219 Q-30 -111 64 -72 C-106 -222 -341 -26 -220 -52 C-98 -80 172 45 169 -127 C146 -67 207 -72 217 -121 Q221 -145 200 -131 '+
    'Q204 -91 235 -92 C311 -94 242 -140 336 -130 Q696 -75 1030 -219';
  c.lineJoin='round';c.lineCap='round';
  line(c,path,ink,13);
  for(const x of [119,276]){
    ellipse(c,x,-169,10,21*(1-.85*ramp(q,.75,1)),ink);
    ellipse(c,x,-125,25,11,red,.21*sin(t));
  }
  c.restore();
}
function unzip(c:C,b:number,a:RenderInput){
  const p=span(b,1,7,12,16),q=beat(b,a);
  const zoom=span(b,1,3,13,16);
  c.translate(800,415+35*zoom);const z=.31+.7*zoom;c.scale(z,z);c.translate(-800,-450);
  c.save();c.shadowBlur=60;c.shadowColor='#21203a55';box(c,0,0,1600,900,paper,59);c.restore();
  c.save();
  c.beginPath();c.roundRect(0,0,1600,900,59);c.clip();
  box(c,0,0,1600,900,yellow);
  for(let j=0;j<51;j++){
    const t=(j*.193+b/8)%1;
    const x=(j*67+100*sin(t*7+j)+1750)%1750-75,y=1000*t-50;
    c.save();c.translate(x,y);c.rotate(j+t*6);
    for(let k=0;k<5;k++){
      c.rotate(TAU/5);ellipse(c,0,-13,7+q*4,14,j%3?pink:paper);
    }
    dot(c,0,0,5,red);c.restore();
  }
  cat(c,b,a);
  if(p>0)applyArtwork(c,0,0,1600,900);
  const pull=116+1760*p;
  for(const s of [-1,1]){
    c.save();c.translate(800,0);c.scale(s,1);
    const edge=(y:number)=>Math.max(0,pull-y)*(.1+.89*p);
    c.beginPath();c.moveTo(0,970);c.lineTo(0,pull);c.lineTo(edge(-70),-70);c.lineTo(900,-70);c.lineTo(900,970);
    c.closePath();c.fillStyle='#f0f0f5';c.fill();
    c.lineWidth=72;c.strokeStyle=black;c.stroke();
    for(let j=0;j<31;j++){
      const y=j*31+(s<0?15:0);
      box(c,edge(y)-3,y,31,15,paper,3);
    }
    c.restore();
  }
  if(p<.55){
    box(c,721,pull-112,158,180,'#898d9e',28);box(c,748,pull-108,104,240,'#d5d6df',24);
    box(c,771,pull+23,58,77,black,14);
    cursor(c,800,pull+55,true);
  }
  c.restore();
  if(zoom<1){
    c.globalAlpha=1-zoom;
    box(c,488,928,624,107,'#067aff',22);
    label(c,'伸びる猫.zip',800,979,74,'white',680,'center');
  }
}
const pieces=[quick,tags,drop,columns,unzip];
export function drawFinderFile(c:C,i:number,b:number,a:RenderInput):void{
  b=(b%16+16)%16;
  c.save();
  home(c,b,0,-1,a);
  pieces[i]!(c,b,a);
  c.restore();
}
