import type { RenderInput } from '../../types';
import {home,finderBar,finderBarHeight} from './desktop';
import {nocturne} from './nocturne';
import {drawSculpture} from './blender';
import {createBonbori} from '../spring/bonbori.scene';
import {floating} from './floating';
import { applyArtwork } from './artwork';
import { type C, box, cursor, dot, ellipse, fade, fill, gothic, ink, label, line, mincho, paper, points, ramp, TAU, type } from './print-tools';

export const finderFiles = [
  ['クイックルック・巡回展','スペースキーで開いたポスターが、拍ごとに手前へせり出す'],
  ['タグ・七色の音階','タグの丸がファイルから離れ、音に合わせて光る譜面になる'],
  ['折り鶴','仲間のアイコンをめがけ、紙の鶴が電波の輪を飛び越える'],
  ['カラム表示・春の短冊','フォルダをたどると列の隙間から雛の字が現れる'],
  ['夜光標本.tif','波紋を追う一尾。鱗が開き、針先が口元へ吸い込まれる'],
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
export function frame(c:C,title:string,p:number,night=false){
  c.translate(800,429-22*p);c.scale(1+.48*p,1+.48*p);c.translate(-600,-355);
  const top=60-finderBarHeight;
  c.save();c.shadowColor='#14103277';c.shadowOffsetY=22;c.shadowBlur=56;
  box(c,0,top,1200,710-top,night?'#201f2bea':'#fbfaff',14);c.restore();
  c.beginPath();c.roundRect(0,top,1200,710-top,14);c.clip();
  c.save();c.translate(0,top);finderBar(c,title,night);c.restore();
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
  frame(c,'All Tags',p,true);
  box(c,0,60,1200,650,'#111021');
  const names=['Red','Orange','Yellow','Green','Blue','Purple','Gray'];
  c.save();c.globalAlpha=1-p;
  box(c,0,60,231,650,'#353442');
  label(c,'Tags',28,102,16,'#aaaabb',600);
  names.forEach((t,k)=>label(c,t,79,151+k*74,14));
  label(c,'Name',315,103,16);label(c,'Tags',908,103,16);
  for(let j=0;j<14;j++){
    const y=148+j*39;
    if(j%2===0)box(c,243,y-19,949,38,'#ffffff09',7);
    box(c,275,y-13,20,26,paper,2);box(c,277,y-9,16,17,tagColors[j%7]!);
    label(c,'色校正_第'+(j+1)+'稿.pdf',315,y,13.5);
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
  frame(c,'Send Files',p,true);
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
    label(c,['Bindery','Library','Print Lab','Editors','Studio','Tutor'][j]!,x,y+62,13,'#fff',500,'center');
  }
  ring(c,600,393,82,'#d5f3ff',2);
  dot(c,600,393,66,'#fff');
  for(let j=0;j<4;j++){
    c.beginPath();c.arc(600,390,11+11*j,.71*PI,2.29*PI);c.strokeStyle=blue;c.lineWidth=5;c.stroke();
  }
  fill(c,'M600 410l-17 25h34Z',blue);
  label(c,'Sending…',600,504,14,'#fff',500,'center');
}

function columns(c:C,b:number,a:RenderInput){
  const p=span(b,2,7,12,16),q=beat(b,a),u=span(b,4,8,11,15);
  frame(c,'卒業制作　›　出力　›　分版　›　短冊',p,true);
  box(c,0,60,1200,650,blue);
  dot(c,600,389,220+q*35,red);
  type(c,'雛',368,174,464,412,paper,mincho);
  for(const x of [227,973])type(c,x===227?'桃':'花',x-60,324,120,130,paper,mincho);
  if(p>0)applyArtwork(c,0,60,1200,650);
  const titles=['色見本','本文','写真','雛祭り','書体','出力','分版','短冊','旧版','網点','切抜き','色校正','卒業制作','版下','装丁','索引'];
  for(let j=0;j<24;j++){
    const group=floor(j/6);
    const t=j*PI/8+b*PI/2;
    const reveal=.46+(.36-.32*u)*sin(t)+u*.49+.19*a.bass*(1-u);
    const w=50*(1-p*Math.min(1,reveal));
    if(w<1)continue;
    const x=j*50+(50-w)/2;
    c.save();c.beginPath();c.rect(x,60,w+.3,650);c.clip();
    c.translate(group*300,0);
    const y=p*sin(t)*(101+57*a.mid);
    box(c,0,60,300,650,j%2&&u>.2?'#39466a':'#232432');
    box(c,299,60,1,650,'#5f6173');
    for(let k=-3;k<20;k++){
      const top=83+k*40+y;
      if(top<40||top>730)continue;
      const selected=(k+16)%16===(group*2+floor(b))%16;
      if(selected)box(c,8,top-18,284,36,group===3?'#176ae3':'#494e68',6);
      box(c,22,top-11,13,7,'#198bff',2);
      box(c,22,top-8,27,18,'#40baff',3);
      if(j%6===5)label(c,'›',273,top,25,'#bfc2d8');
      if(j%6>0&&j%6<4)label(c,titles[(k+group*3+16)%16]!,63,top,14,selected?'white':'#e1e6fc');
    }
    c.restore();
  }
  if(p<.5)cursor(c,144+300*(floor(b*2)%4),85+40*(floor(b)+2*(floor(b*2)%4)),true);
}

const pieces=[quick,tags,drop,columns];
const corridor=createBonbori(true);
// The fallback is per scene. An unavailable model must not silence the other film.
const unavailable=new Set<number>();
function viewer(c:C,i:number,b:number,a:RenderInput){
  frame(c,i===4?'夜光標本.tif':i===6?'雛の渡し.usdz':'雪洞回廊.mov',span(b,2,7,13,16)*.67,true);
  c.save();c.translate(0,60);
  if(i===4)nocturne(c,b,a);
  else {
    const lamp=i===7;
    if(!unavailable.has(i)){
      c.save();
      try{
        if(lamp)corridor.render(c,{...a,w:1200,h:650,beat:floor(b),beatPhase:b%1,barPhase:b%4/4,
          palette:{bg:'#060311',a:'#ed0d36',b:'#2f178a',c:'#ffdab5'}});
        else floating(c,b,a);
      }catch(e){unavailable.add(i);console.warn('3D preview unavailable',e)}
      finally{c.restore()}
    }
    if(unavailable.has(i)){
      c.save();c.scale(1200/1280,650/686);drawSculpture(c,lamp,b,a);c.restore();
    }
  }
  c.restore();
  applyArtwork(c,0,60,1200,650);
}
export function drawFinderFile(c:C,i:number,b:number,a:RenderInput):void{
  b=(b%16+16)%16;
  c.save();
  home(c,b,0,-1,a);
  if(i>=4)viewer(c,i,b,a);
  else pieces[i]!(c,b,a);
  c.restore();
}
