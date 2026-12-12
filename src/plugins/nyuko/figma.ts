import {mark} from './marks';
import type { RenderInput } from '../../types';
import { applyArtwork } from './artwork';
import { box, cursor, dot, label } from './desk';
import { shell } from './shell';
import { ease, gothic, grotesk, imprint } from '../press/composition';

type C = CanvasRenderingContext2D;
const blue = '#0b99ff', plum = '#9543f4', black = '#14111d', paper = '#fff5df';
const tau = Math.PI * 2;
const { cos, sin, floor } = Math;
const mix = (x:number,y:number,t:number) => x + (y-x)*t;
const step = (b:number,f:number,t:number) => ease((b-f)/(t-f));
const inks = ['#ed2554','#255bfa','#9c36f3','#f17900','#008373','#dd266f','#5951de','#be3032'];
const names = ['女雛','男雛','白酒','左大臣','ひし餅','右大臣','ぼんぼり','笛'];
const titles = ['Multiplayer','Auto layout','Prototype'];
const toolIcons = [
  'M4 2 L21 17 L13 16 L9 24 Z',
  'M7 2V24 M18 2V24 M2 7H23 M2 18H23',
  'M3 4H22V22H3Z',
  'M3 22L8 6L16 4L22 10L20 18Z M3 22L13 12 M12 12a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0',
  'M4 7V4H21V7 M12 4V22 M9 22H16',
  'M5 3H21V15L15 21H5Z M15 21V15H21',
  'M12 2C-1 2 -1 17 5 19L4 23L12 21C27 21 27 2 12 2Z',
  'M12 3L3 12L12 21L21 12Z M16 3L25 12L16 21',
].map(x=>new Path2D(x));

function stroke(c:C,p:Path2D,color:string,w=1.6) {
  c.strokeStyle=color; c.lineWidth=w; c.stroke(p);
}
function node(c:C,x:number,y:number,col:string,r=5) {
  box(c,x-r,y-r,2*r,2*r,col);
  box(c,x-r+2,y-r+2,2*r-4,2*r-4,'#fff');
}
export function bounds(c:C,x:number,y:number,w:number,h:number,col:string,title:string) {
  c.strokeStyle=col; c.lineWidth=1.4; c.strokeRect(x,y,w,h);
  label(c,title,x-1,y-13,12,col,450);
  for(const xx of [x,x+w]) for(const yy of [y,y+h]) node(c,xx,yy,col);
}
function field(c:C,x:number,y:number,w:number,str:string) {
  box(c,x,y,w,27,'#3b3b3d',5);
  label(c,str,x+9,y+14,11.5,'#fff',400);
}

// The mock inspector and the frame on the pasteboard derive their numbers
// from one layout. Only the changing fields are drawn outside this cache.
export interface FigFile {
  title:string;
  pages:string[];
  layers:string[];
  size:[number,number];
  swatch:string;
}
const bg='#29292b',dim='#adadb2',text='#efeff0',rule='#404042';
function panelTools(c:C){
  c.lineCap='round';c.lineJoin='round';
  const txt=(s:string,x:number,y:number,col=text,w=400,size=11.5)=>label(c,s,x,y,size,col,w);
  const chevron=(x:number,y:number)=>stroke(c,new Path2D('M'+x+' '+y+'l3 3 3 -3'),dim,1.15);
  const plus=(x:number,y:number)=>{box(c,x-5,y,11,1,text);box(c,x,y-5,1,11,text);};
  return {txt,chevron,plus};
}
function tab(c:C,caption:string){
  const {txt,plus}=panelTools(c);
  box(c,0,0,1600,43,'#18181a');
  ['#ff5e59','#ffbe2e','#2fc841'].forEach((col,j)=>dot(c,20+j*20,21,6,col));
  stroke(c,new Path2D('M85 21l8 -7 8 7v8h-16v-8'),dim,1.4);
  box(c,119,7,264,36,bg,8);box(c,119,27,264,16,bg);
  box(c,134,18,13,13,'#13b68b',3);
  stroke(c,new Path2D('M137 21l7 4-4 1-2 2z'),'white',1);
  txt(caption,155,25,text,450);
  txt('×',360,25,dim,400,15);plus(405,24);
}
function navigation(c:C,i:number,file?:FigFile){
  const {txt,plus,chevron}=panelTools(c);
  const highlight='#134264',purple='#c397ff';
  const title=file?.title??'雛祭_最終の最終',pages=file?.pages??titles;
  box(c,0,43,229,857,bg);box(c,228,43,1,857,rule);
  // Monochrome mark and sidebar toggle at their actual toolbar scale.
  mark(c,4,25,68,17,text);
  chevron(40,67);stroke(c,new Path2D('M191 62h16v13h-16zM197 62v13'),text,1.3);
  txt(title,16,103,text,600,13);chevron(22+c.measureText(title).width,102);
  txt('Drafts',16,124,dim);box(c,56,115,40,17,highlight,4);txt('Free',64,124,blue,500,10.5);
  field(c,10,145,44,'File');txt('Assets',67,159,dim,500);
  stroke(c,new Path2D('M202 161l5 5M193 157a5 5 0 1 0 10 0a5 5 0 1 0-10 0'),dim,1.35);
  box(c,0,183,228,1,rule);txt('Pages',16,203,text,600);plus(203,202);
  pages.forEach((s,j)=>{
    const on=(file?0:i)===j;
    if(on)box(c,9,220+j*27,210,25,rule,5);
    txt('0'+(j+1),19,233+j*27,dim);txt(s,45,233+j*27,text,on?550:400);
  });
  box(c,0,312,228,1,rule);txt('Layers',16,332,text,600);
  stroke(c,new Path2D('M195 332l7 -4 7 4-7 4zM195 335l7 4 7 -4'),dim,1.25);
  const layers=i===0?['Shared frame','Peach blossom','Petal 05','Petal 04','Petal 03','Petal 02','Petal 01','Pollen','Date','ひなまつり','Paper']:
    i===1?['Print','雛祭 / Repeat','Title','Fan','雛祭 / Repeat','ひなあられ','Peach','雛祭 / Repeat','Date','流し雛','Background']:
    ['Flow 1','Cover','Back','Peach blossom','Back','Next','ひなあられ','Back','Next','Start','Back','Next'];
  (file?.layers??layers).forEach((s,j)=>{
    const y=363+26*j,root=j<2||(i!==0&&j%3===0),x=j===0?24:root?43:62;
    if(j===1)box(c,7,y-12,214,25,highlight,5);
    if(root)chevron(x-12,y-2);
    c.save();c.translate(x,y-6);c.scale(.5,.5);
    stroke(c,toolIcons[j===0?1:root?7:j%3===2?4:2]!,root&&j?purple:dim,1.85);c.restore();
    txt(s,x+21,y,root&&j?purple:text,root?500:400);
  });
}
function inspector(c:C,i:number) {
  const {txt,plus,chevron}=panelTools(c);
  const prototypeTab=i===2;
  const heading=(s:string,y:number,add=false)=>{
    box(c,1320,y-18,280,1,rule);
    txt(s,1336,y,text,590,12);
    if(add)plus(1576,y);
  };
  const input=(s:string,x:number,y:number,w:number,menu=false)=>{
    field(c,x,y,w,s);if(menu)chevron(x+w-17,y+12);
  };
  box(c,1320,43,280,857,bg);box(c,1320,43,1,857,rule);
  stroke(c,new Path2D('M1476 64l10 7-10 7z'),text,1.5);chevron(1496,70);
  box(c,1524,56,61,31,blue,7);label(c,'Share',1554,72,12,'white',520,'center');
  box(c,1320,97,280,1,rule);
  field(c,prototypeTab?1398:1331,105,prototypeTab?78:57,prototypeTab?'Prototype':'Design');
  txt(prototypeTab?'Design':'Prototype',prototypeTab?1339:1403,119,dim,450);
  txt('100%',1535,119);chevron(1573,118);
  if(prototypeTab){
    heading('Flow starting point',161,true);
    input('▷     Flow 1',1336,180,248);
    heading('Interactions',240,true);
    input('On click              →      Next frame',1336,260,248,true);
    input('On drag              →      Previous frame',1336,294,248,true);
    heading('Animation',355);
    input('Smart animate',1336,378,248,true);
    input('Ease out',1336,412,121,true);input('300 ms',1463,412,121);
    heading('Scroll behavior',474);
    txt('Position',1337,505,dim);input('Scroll with parent',1422,491,162,true);
    txt('Overflow',1337,539,dim);input('Both directions',1422,525,162,true);
    heading('Prototype settings',586);
    txt('Device',1337,620,dim);input('None',1422,606,162,true);
    txt('Background',1337,654,dim);input('        1D1D20',1422,640,162);box(c,1429,646,15,15,'#1d1d20',3);
    heading('Flows',704,true);txt('▷     Flow 1',1338,737);
  }else{
    heading('Frame',161);txt('◇      ⌗      ⋯',1502,161,dim,450,15);
    heading('Position',200);
    for(let j=0;j<6;j++){
      const x=1336+j*41;
      box(c,x,218,39,26,'#3b3b3d',4);c.save();c.translate(x+19,231);
      if(j>2)c.rotate(tau/4);
      const d=j%3-1;
      box(c,7*d,-7,1,14,text);box(c,-4+2*d,-4,8,3,text);box(c,-3+3*d,1,6,3,text);c.restore();
    }
    input('X      0',1336,251,121);input('Y      0',1463,251,121);
    input('∠     0°',1336,285,121,true);input('↔             ↕',1463,285,121);
    heading(i===1?'Auto layout':'Layout',346,true);
    txt('Dimensions',1337,372,dim,400,11);
    input('W',1336,385,121,true);input('H',1463,385,121,true);
    input(i===1?'↳    Wrap':'↔    Fixed',1336,419,121,true);
    input(i===1?'Gap      2':'↕     Fixed',1463,419,121,true);
    box(c,1337,459,12,12,text,3);stroke(c,new Path2D('M1340 465l2 2 4 -5'),'#242424',1.2);
    txt('Clip content',1358,466);
    heading('Appearance',503);txt('◉       ◇',1531,503,dim);
    input('◐     100%',1336,522,121);input('╭      0',1463,522,121);
    heading('Fill',581,true);
    input('100%',1470,601,61);txt('◉      −',1544,614,dim);
    heading('Stroke',662,true);heading('Effects',706,true);
    input('◒     Drop shadow',1336,726,196,true);txt('◉      −',1544,739,dim);
    heading('Layout guides',786,true);heading('Export',828,true);
    input('1x',1336,848,76,true);input('PNG',1418,848,114,true);txt('⋯      −',1544,861,dim);
  }
}
function toolbar(c:C){
  const {chevron}=panelTools(c);
  c.save();c.shadowColor='#1113';c.shadowBlur=16;c.shadowOffsetY=4;
  box(c,572,828,404,49,bg,13);c.restore();
  toolIcons.forEach((p,j)=>{
    const x=591+j*45;
    if(!j)box(c,579,835,34,35,blue,7);
    c.save();c.translate(x-6,844);c.scale(.68,.68);
    if(!j){c.fillStyle='white';c.fill(p);}
    stroke(c,p,j?text:'white',1.8);c.restore();
    if(j!==4&&j!==7)chevron(x+16,851);
  });
  box(c,935,840,1,25,rule);
  stroke(c,new Path2D('M952 847l-6 5 6 5M961 847l6 5-6 5M955 859l4-14'),text,1.35);
}

const cinnabar='#f73326';
const arrow=new Path2D('M0 0L8 37L17 21L34 15Z');
export function remote(c:C,x:number,y:number,k:number,scale:number,angle:number,name=false){
  const col=inks[k%8]!;
  c.save(); c.translate(x,y); c.scale(scale,scale);
  c.save(); c.rotate(angle);c.fillStyle=col;c.fill(arrow);stroke(c,arrow,'white',1.8);c.restore();
  if(name) {
    const name=names[k%8]!;
    box(c,23,25,20+14*name.length,26,col,7);
    label(c,name,33,39,13,'#fff',500);
  }
  c.restore();
}
function people(b:number) {
  return Math.min(180,Math.floor(1+179*step(b,0,9)**1.65));
}

// Every pointer ends exactly on a petal. At the last downbeat the cursors
// disappear and leave their negative-space drawing behind.
function shared(c:C,b:number,a:RenderInput) {
  const bloom=step(b,6,12), stamp=step(b,12,12.36), count=people(b);
  const size=280+13*a.beatPulse+18*a.bass;
  bounds(c,430,89,688,688,blue,'#   春   /   Multiplayer');
  box(c,431,90,686,686,stamp>.5?cinnabar:paper);
  c.save();c.translate(774,425);
  const path=new Path2D();
  for(let k=0;k<=180;k++){
    const t=k/180*tau-Math.PI/2, r=size*(.76+.24*cos(5*(t+Math.PI/2)));
    const x=cos(t)*r, y=sin(t)*r;
    if(!k) path.moveTo(x,y); else path.lineTo(x,y);
  }
  if(stamp){
    c.save();c.scale(.6+.4*stamp,.6+.4*stamp); c.fillStyle=paper; c.fill(path);
    c.clip(path);
    for(let k=0;k<35;k++){
      c.rotate(tau/35);
      const r=235+76*cos(k*5*tau/35);
      c.beginPath(); c.moveTo(0,0); c.lineTo(-9,-r); c.lineTo(9,-r); c.closePath();
      c.fillStyle='#ff9eb6'; c.fill();
    }
    c.restore();
  }
  for(let k=0;k<25;k++){
    const t=k*tau/25+b*.07;
    const r=(.68+.32*bloom)*(65+11*sin(6*t+b)+23*a.mid);
    c.save();c.rotate(t);box(c,0,-r,2,r,black);dot(c,0,-r,4,black);c.restore();
  }
  dot(c,0,0,25,black);dot(c,0,0,13,'#ffcc29');
  c.restore();
  const type=stamp>.5?paper:black;
  label(c,'HINA    MATSURI',453,123,16,type,800);
  label(c,'03 / 03',1091,123,19,type,800,'right');
  label(c,'桃　の　節　句',453,745,18,type,700);
  label(c,'M  O  M  O',1091,745,15,type,800,'right');
  if(b>12.5){
    const f=step(b,12.5,13);
    c.save(); c.translate(796,540); c.scale(f,f);
    box(c,0,0,347,107,'#19191c',16);
    label(c,'匿名の女雛',24,28,16,'#ff7b9d',650);
    label(c,'これ、誰が動かした？',24,69,29,'white',700);
    c.restore();
  }
  for(let k=count-1;k>=0;k--){
    const phi=(k*71%180)/180*tau-Math.PI/2;
    const t=phi+b*.48+sin(k*2.7);
    const p=step(b,5.3+(k%12)/5,9.5+(k%6)/4);
    const r=size*(.76+.24*cos(5*(phi+Math.PI/2)))+stamp*1200;
    const arrive=step(b,0,3.75);
    const x=774+mix((103+arrive*266+82*sin(k*7+b))*cos(t),r*cos(phi),p);
    const y=425+mix((92+arrive*186+89*cos(k*3+b))*sin(t),r*sin(phi),p);
    remote(c,x,y,k,mix(1.13,.82+.11*a.high,p),p*(phi-.77),k<9&&b<8);
  }
  if(b>12.6)remote(c,777,489+16*sin(2*b),0,1.1,0);
}

const motif=['ひ','な','ま','つ','り','扇','三','月','三','日','桃','03','桃','03','桃'];
const palette=['#ffde44','#2020e6','#ff855a','#ff78b6','#fff6e3','#ff421f'];
const layoutKeys=[[0,5,3,913],[2,3,5,503],[4,7,3,964],[6,2,6,337],[8,4,4,683],[10,9,5,986],[12,1,1,490],[14,5,3,913]];
function placement(b:number) {
  const idx=Math.min(6,floor(b/2));
  const [t,cols,rows,width]=layoutKeys[idx]! as [number,number,number,number];
  const [,nx,ny,nw]=layoutKeys[idx+1]! as [number,number,number,number];
  const p=step(b,t+.35,t+1.97);
  return {cols,rows,nx,ny,p,width:mix(width,nw,p)};
}

function reflow(c:C,b:number,a:RenderInput) {
  const {cols,rows,nx,ny,p,width}=placement(b);
  const x=774-width/2,y=113,h=605;
  box(c,x,y,width,h,black);
  const prev=cols*rows,next=nx*ny;
  c.save();
  c.beginPath();c.rect(x,y,width,h);c.clip();
  for(let k=Math.max(prev,next)-1;k>=0;k--){
    const u=ease(p*1.34-.32*k/Math.max(prev,next));
    const px=mix((k%cols+.5)/cols,(k%nx+.5)/nx,u);
    const py=mix((floor(k/cols)+.5)/rows,(floor(k/nx)+.5)/ny,u);
    const w=width*mix(1/cols,1/nx,u),height=h*mix(1/rows,1/ny,u);
    const bg=palette[(k+floor(b/2))%6]!;
    const fg=bg===palette[1]?paper:black;
    const cx=x+px*width,cy=y+py*h;
    if(cy-height/2>y+h)continue;
    box(c,cx-w/2+.9,cy-height/2+.9,w-1.8,height-1.8,bg);
    const size=.77+.09*a.beatPulse;
    const word=motif[k%15]!;
    if(word==='扇'||word==='桃'){
      c.save();c.translate(cx,cy);c.scale(w*size*.46,height*size*.46);
      if(word==='扇'){
        c.translate(0,.61);
        for(let j=0;j<18;j++){
          c.beginPath();c.moveTo(0,0);c.arc(0,0,1.08,Math.PI+j*Math.PI/18,Math.PI+(j+1)*Math.PI/18);
          c.fillStyle=j%2?fg:'#ffba16';c.fill();
        }
      } else {
        for(let j=0;j<5;j++){
          c.rotate(tau/5);dot(c,0,-.51,.47,fg);
        }
        dot(c,0,0,.3,bg);
      }
      c.restore();
    }else imprint(c,word,'900 160px '+(word==='03'?grotesk:gothic),cx-w*size/2,cy-height*size/2,w*size,height*size,fg);
  }
  c.restore();
  bounds(c,x,y,width,h,blue,'#   Auto layout   /   Wrap');
  box(c,x+width/2-44,y+h+10,88,23,blue,5);
  label(c,Math.round(width)+' × 605',774,y+h+22,12,'white',500,'center');
  const end=x+width;
  node(c,end,415,blue,7);
  cursor(c,end,415,p>0&&p<1);
  if(b>11.64&&b<12.95){
    box(c,end-175,459,249,57,black,9);
    label(c,'ここだけ固定幅で',end-50,487,23,'white',600,'center');
  }
}

function launch(c:C,r:number) {
  dot(c,0,0,r,blue);
  c.fillStyle='white';
  c.beginPath(); c.moveTo(-r*.28,-r*.5);c.lineTo(r*.51,0);c.lineTo(-r*.28,r*.5);c.fill();
}

function wire(c:C,x:number,y:number,u:number,v:number,r:number){
  c.beginPath(); c.moveTo(x,y);
  const d=Math.hypot(x-u,y-v);
  c.bezierCurveTo(x-y*.51,y+x*.51,u+v*.51,v-u*.51,u,v);
  c.strokeStyle=blue;c.lineWidth=Math.max(1,Math.min(3,d*.03));c.stroke();
  dot(c,x,y,r,blue);dot(c,x,y,r*.58,'white');
  const ang=Math.atan2(u,-v);
  c.save();c.translate(u,v);c.rotate(ang);
  c.beginPath();c.moveTo(-11,-6);c.lineTo(0,0);c.lineTo(-11,6);
  c.strokeStyle=blue;c.lineWidth=2.5;c.stroke();
  c.restore();
}

function prototype(c:C,b:number,a:RenderInput) {
  const spread=step(b,.5,6.2),fall=step(b,9,14),reset=step(b,14,16);
  const rings=1+floor(4*spread),n=4+floor(spread*10);
  c.save();c.translate(774,423);
  for(let j=rings-1;j>=0;j--){
    const radius=(245+j*123)*Math.pow(1.4,j*.18)*(1-.98*step(fall,0,.78+j*.055));
    const r=radius*(1+.038*a.beatPulse+.027*sin(b*3+j));
    const turn=b*.09 + spread*b*.08 + 9*fall + j*.39;
    const w=(1-spread)*112+mix(66,20,fall)+9*j;
    for(let k=0;k<n;k++){
      const t=k/n*tau+turn, p=t+tau/n*(1+Math.round(spread*(j+3)));
      const x=r*cos(t),y=r*sin(t);
      const u=(r+w*.44)*cos(p),v=(r+w*.44)*sin(p);
      wire(c,x,y,u,v,5);
      c.save(); c.translate(x,y); c.rotate((t+Math.PI/2)*spread);
      const h=w*1.27;
      const color=palette[(k+j)%6]!,ink=color===palette[1]?paper:black;
      box(c,-w*.5,-h*.5,w,h,color);
      if(spread<.3)label(c,'0'+(k+1)+' / Frame',-w*.5,-h*.5-12,12,'white',450);
      const s=w*.37;
      if(k%2===0) {
        for(let z=0;z<5;z++) {
          c.save(); c.rotate(z*tau/5);dot(c,0,-s*.51,s*.47,ink);c.restore();
        }
        dot(c,0,0,s*.29,color);
      } else {
        c.lineWidth=w*.08;c.strokeStyle=ink;c.beginPath();c.arc(0,0,w*.32,0,tau);c.stroke();
        dot(c,0,0,w*.13,ink);
      }
      for(let z=0;z<4;z++)box(c,-w*.4,-w*.54+.02*w*z,w*.8,w*.01,ink);
      box(c,-w*.4,w*.48,w*.56,.055*w,ink);
      box(c,w*.23,w*.48,w*.17,.055*w,ink);
      c.strokeStyle=blue;c.lineWidth=2;c.strokeRect(-w*.5,-h*.5,w,h);
      dot(c,w*.5,0,5,blue);dot(c,w*.5,0,2,'white');
      c.restore();
    }
  }
  const r=(54+10*a.bass+12*a.beatPulse)*(1-fall*.82)+800*step(b,13,14)*(1-reset);
  launch(c,r);
  if(b<2)cursor(c,35+208*(1-step(b,0,1)),20+124*(1-step(b,0,1)),b>1&&b<1.38);
  if(b>14.35){
    box(c,-202,-49,404,98,black,17);
    label(c,'開始地点に戻る',0,1,46,'white',800,'center');
    cursor(c,114,32,b>15.7);
  }
  c.restore();
}

function panels(){
  const {canvas,context,strip}=shell(1.25);
  tab(context,'');
  box(context,0,43,229,857,bg);box(context,228,43,1,857,rule);
  box(context,1320,43,280,857,bg);box(context,1320,43,1,857,rule);
  toolbar(context);
  const top=strip(0,0,424,40),left=strip(0,44,232,856),right=strip(1320,44,280,856);
  let active='';
  return (i:number,file?:FigFile)=>{
    const id=file?.title??String(i);
    if(active!==id){
      const caption=(file?.title??'雛祭_最終の最終')+'  /  '+(file?.pages[0]??titles[i]);
      top(id,c=>tab(c,caption));
      left(id,c=>navigation(c,i,file));
      right(String(i),c=>inspector(c,i));
      if(i!==2){
        const swatch=file?.swatch??(i===1?'FFDB44':'FF4566');
        box(context,1334,599,134,31,bg);
        field(context,1336,601,130,'         '+swatch);
        box(context,1342,606,17,17,'#'+swatch,3);
      }
      active=id;
    }
    return canvas;
  };
}
let chrome:ReturnType<typeof panels>|undefined;
export function figBoard(c:C,i:number,b:number,draw:()=>void,file?:FigFile,guides?:()=>void) {
  c.save();
  box(c,0,0,1600,900,'#141416');
  c.save();c.beginPath();c.rect(229,43,1091,857);c.clip();
  draw();
  applyArtwork(c,229,43,1091,857);
  guides?.();
  c.restore(); c.drawImage((chrome??=panels())(i,file),0,0,1600,900);
  const num=file?2:i===0?people(b):i===1?3:2;
  for(let k=0;k<Math.min(num,4);k++) {
    const x=1350+k*25;
    dot(c,x,73,14,'#29292c');dot(c,x,73,12.5,inks[k]!);
    label(c,num>4&&k===3?'+'+(num-3):names[k]![0]!,x,74,num>4&&k===3?9:11,'white',500,'center');
  }
  if(i!==2){
    label(c,file?String(file.size[0]):i===0?'688':String(Math.round(placement(b).width)),1367,399,11.5,'#efeff0');
    label(c,file?String(file.size[1]):i===0?'688':'605',1494,399,11.5,'#efeff0');
  }
  c.restore();
}
export function figma(c:C,i:number,b:number,a:RenderInput) {
  figBoard(c,i,b,()=>[shared,reflow,prototype][i]!(c,b,a));
}
