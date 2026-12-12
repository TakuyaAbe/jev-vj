import type { RenderInput } from '../../types';
import { applyArtwork } from './artwork';
import { box, cursor, dot, label } from './desk';
import { ease, gothic, grotesk, imprint } from '../press/composition';

type C = CanvasRenderingContext2D;
const blue = '#0b99ff', plum = '#9543f4', black = '#14111d', paper = '#fff5df';
const tau = Math.PI * 2;
const { cos, sin, floor } = Math;
const mix = (x:number,y:number,t:number) => x + (y-x)*t;
const step = (b:number,f:number,t:number) => ease((b-f)/(t-f));
const inks = ['#ed2554','#255bfa','#9c36f3','#f17900','#008373','#dd266f','#5951de','#be3032'];
const names = ['女雛','男雛','白酒','左大臣','ひし餅','右大臣','ぼんぼり','笛'];
const titles = ['全員が編集中','オートレイアウト','無限プロトタイプ'];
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
  c.strokeStyle=col; c.lineWidth=2; c.strokeRect(x,y,w,h);
  label(c,title,x-3,y-18,16,col,600);
  for(const xx of [x,x+w]) for(const yy of [y,y+h]) node(c,xx,yy,col);
}
function field(c:C,x:number,y:number,w:number,str:string,dark:boolean) {
  box(c,x,y,w,31,dark?'#424245':'#f3f3f5',6);
  label(c,str,x+11,y+16,14,dark?'#fff':'#353538',500);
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
function panels(c:C,i:number,file?:FigFile) {
  const dark=i===2, bg=dark?'#29292c':'#fff', dim=dark?'#c6c6cc':'#77777c';
  const text=dark?'#fafafa':'#202025', rule=dark?'#404042':'#e7e7eb';
  const highlight=dark?'#143f62':'#e3f2ff';
  const title=file?.title ?? titles[i]!;
  box(c,0,0,1600,43,dark?'#1d1d20':'#e7e7e9');
  ['#ff5e59','#ffbe2e','#2fc841'].forEach((col,j)=>dot(c,21+j*21,21,6.5,col));
  box(c,112,5,292,38,bg,8); box(c,112,30,292,13,bg);
  label(c,'◇',127,24,21,plum,700);
  label(c,file?title+'　／　'+file.pages[0]:'雛祭_最終の最終　／　'+title,151,24,13,text,550);
  label(c,'×　　 ＋',380,23,18,dim);
  box(c,0,43,229,857,bg); box(c,228,43,1,857,rule);
  box(c,1320,43,280,857,bg); box(c,1320,43,1,857,rule);
  // Independent vector editor mark — four diamonds and a split nib.
  c.save(); c.translate(26,71); c.rotate(Math.PI/4);
  [cinnabar,plum,blue,'#18bb89'].forEach((col,j)=>box(c,-10+11*(j%2),-10+11*floor(j/2),10,10,col,2));
  c.restore();
  label(c,'⌄',47,68,15,dim); label(c,'◧',188,71,21,text);
  label(c,(file?.title ?? '雛祭_最終の最終')+'　⌄',16,117,16,text,650);
  label(c,'共同プロジェクト　／　下書き',16,142,12,dim);
  field(c,10,167,79,'ファイル',dark); label(c,'アセット',104,183,14,dim,550);
  stroke(c,new Path2D('M204 185L210 191M193 181a6 6 0 1 0 12 0a6 6 0 1 0 -12 0'),dim);
  box(c,0,211,228,1,rule);
  label(c,'ページ',16,238,14,text,650); label(c,'＋',192,238,18,text);
  (file?.pages??titles).forEach((name,j)=>{
    if((file?0:i)===j) box(c,9,260+j*33,210,32,rule,6);
    label(c,'0'+(j+1)+'　  '+name,21,276+j*33,14,text,i===j?650:450);
  });
  box(c,0,371,228,1,rule); label(c,'レイヤー',16,396,14,text,650);
  const layers=i===0?['共同編集','桃の花','花弁 05','花弁 04','花弁 03','花弁 02','花弁 01','花粉','日付','ひなまつり','紙']:
    i===1?['入稿用','雛祭 / 繰り返し','タイトル','扇','雛祭 / 繰り返し','ひなあられ','桃','雛祭 / 繰り返し','日付','流し雛','背景']:
      ['フロー 1','表紙','戻る','桃の花','戻る','次へ','ひなあられ','戻る','次へ','振り出し','戻る','次へ'];
  (file?.layers??layers).forEach((name,j)=>{
    const y=434+35*j, root=j===0||j===1||(i!==0&&j%3===0);
    if (j===1) box(c,7,y-16,213,32,highlight,5);
    const x=j===0?19:root?39:61;
    if(root) label(c,'⌄',x-12,y-3,12,dim);
    label(c,j===0?'#':root?'◇':i===2?'↗':'□',x,y,17,root&&j?plum:dim);
    label(c,name,x+25,y+1,13,root&&j?dark?'#cb9aff':'#8328d8':text,root?600:450);
  });
  box(c,1321,103,279,1,rule);
  stroke(c,new Path2D('M1486 65L1499 73L1486 81Z'),text,1.8);
  box(c,1511,55,73,36,blue,8); label(c,'共有',1547,74,15,'white',650,'center');
  field(c,i===2?1414:1335,115,i===2?116:76,i===2?'プロトタイプ':'デザイン',dark);
  label(c,i===2?'デザイン':'プロトタイプ',i===2?1336:1424,131,14,dim,600);
  label(c,'100% ⌄',1531,131,13,text,600);
  box(c,1321,158,279,1,rule);
  label(c,i===2?'インタラクション':i===1?'オートレイアウト':'フレーム',1337,188,15,text,650);
  label(c,'＋',1561,188,20,text);
  if(i===2) {
    field(c,1337,218,244,'クリック　　→　　次の画面　 ⌄',dark);
    field(c,1337,258,244,'ドラッグ　　→　　前の画面　 ⌄',dark);
    field(c,1337,298,244,'スマートアニメート　　  300 ms',dark);
  } else {
    field(c,1337,216,118,'X     0',dark);field(c,1463,216,118,'Y     0',dark);
    field(c,1337,256,118,'W',dark);field(c,1463,256,118,'H',dark);
    field(c,1337,296,118,'∠    0°',dark);field(c,1463,296,118,'⌗    0',dark);
  }
  box(c,1321,350,279,1,rule);
  label(c,i===2?'スクロール動作':'配置',1337,376,15,text,650);
  if (i===2) field(c,1337,404,245,'垂直および水平　　　　　　⌄',dark);
  else for(let j=0;j<6;j++){
    const x=1340+j*42;
    if(i===1&&j===1)box(c,x-3,401,32,33,highlight,4);
    c.save();c.translate(x+12,417);
    if(j>2)c.rotate(tau/4);
    const d=j%3-1;
    box(c,10*d,-11,1,23,text);box(c,-6+4*d,-7,12,5,text);box(c,-9+d,2,18,5,text); c.restore();
  }
  for(let j=0;j<4;j++){
    const y=462+j*111;
    box(c,1321,y,279,1,rule);
    label(c,(dark?['接続','アニメーション','背景','デバイス']:['塗り','線','エフェクト','エクスポート'])[j]!,1337,y+27,15,text,650);
    label(c,'＋',1561,y+27,20,text);
    const swatch=file?.swatch ?? (i===1?'FFDB44':'FF4566');
    const row=(dark?['次のフレーム','イーズアウト','1D1D20','なし 　　　　　　　　　　　 ⌄']:
      ['　　　 '+swatch+'　　　　100 %','中央　　　　　　　　　　　1','ドロップシャドウ　　　　　 ⌄','1x　　　　　PNG　　　　　 ⌄'])[j]!;
    field(c,1337,y+53,244,row,dark);
    if(!dark&&!j) box(c,1344,y+59,20,20,'#'+swatch,4);
  }
  // Floating toolbar stays screen-fixed while the board rushes past.
  c.save();c.shadowColor='#1113';c.shadowBlur=24;c.shadowOffsetY=6;
  box(c,529,814,484,65,bg,16);c.restore();
  c.lineJoin='round'; c.lineCap='round';
  toolIcons.forEach((p,j)=>{
    const x=555+j*54;
    if(!j)box(c,x-17,825,46,43,blue,9);
    c.save(); c.translate(x-6,834);
    if(!j){c.fillStyle='white';c.fill(p);}
    stroke(c,p,j?text:'white',1.8);c.restore();
    if(j!==4&&j!==7)label(c,'⌄',x+23,842,11,j?dim:'white');
  });
  box(c,970,826,1,42,rule); label(c,'❖',982,847,22,plum);
}

const cinnabar='#f73326';
const arrow=new Path2D('M0 0L8 37L17 21L34 15Z');
export function remote(c:C,x:number,y:number,k:number,scale:number,angle:number,name=false){
  const col=inks[k%8]!;
  c.save(); c.translate(x,y); c.scale(scale,scale);
  c.save(); c.rotate(angle);c.fillStyle=col;c.fill(arrow);stroke(c,arrow,'white',1.8);c.restore();
  if(name) {
    const name=names[k%8]!;
    box(c,23,25,25+17*name.length,31,col,7);
    label(c,name,35,41,16,'#fff',650);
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
  bounds(c,430,89,688,688,blue,'#　春　／　共同編集');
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
  bounds(c,x,y,width,h,blue,'#　自動レイアウト　／　折り返し');
  box(c,x+width/2-58,y+h+15,116,31,blue,6);
  label(c,Math.round(width)+' × 605',774,y+h+31,16,'white',600,'center');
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
      if(spread<.3)label(c,'0'+(k+1)+' / フレーム',-w*.5,-h*.5-18,14,'white',600);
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

let chrome:HTMLCanvasElement | undefined;
let cached='';
export function figBoard(c:C,i:number,b:number,draw:()=>void,file?:FigFile) {
  c.save();
  const dark=i===2;
  box(c,0,0,1600,900,dark?'#141416':'#ededf0');
  const id=file?.title ?? String(i);
  if(!chrome||cached!==id){
    chrome??=document.createElement('canvas');
    chrome.width=2000;chrome.height=1125;
    const g=chrome.getContext('2d')!;g.scale(1.25,1.25);panels(g,i,file);cached=id;
  }
  c.save();c.beginPath();c.rect(229,43,1091,857);c.clip();
  draw();
  applyArtwork(c,229,43,1091,857);
  c.restore(); c.drawImage(chrome,0,0,1600,900);
  const num=file?2:i===0?people(b):i===1?3:2;
  for(let k=0;k<Math.min(num,4);k++) {
    const x=1350+k*25;
    dot(c,x,73,17,dark?'#29292c':'#fff');dot(c,x,73,15,inks[k]!);
    label(c,num>4&&k===3?'+'+(num-3):names[k]![0]!,x,74,num>4&&k===3?10:14,'white',650,'center');
  }
  if(!dark){
    label(c,file?String(file.size[0]):i===0?'688':String(Math.round(placement(b).width)),1376,272,14,'#25252a');
    label(c,file?String(file.size[1]):i===0?'688':'605',1502,272,14,'#25252a');
  }
  c.restore();
}
export function figma(c:C,i:number,b:number,a:RenderInput) {
  figBoard(c,i,b,()=>[shared,reflow,prototype][i]!(c,b,a));
}
