import type { RenderInput } from '../../types';
import { applyArtwork } from './artwork';
import { box, cursor, dot, label } from './desk';
import { ease, grotesk, imprint } from '../press/composition';
import { doll } from './raster';

type C = CanvasRenderingContext2D;
const {cos, sin, PI} = Math;
const cream='#fff6d9', ice='#62beff', white='#ecedef', dim='#abadb6', bed='#242427', acid='#d6ff39';
const colors=['#ff8088','#f9cc71','#bda2fb','#83ccea','#79e7ad','#f892cf','#88a5ff','#f4f2bf'];
const names=['女雛.psd','位置','スケール','回転','複製 03','複製 02','複製 01','緋色の背景'];
const comps=['女雛_モーション','跳ね返り_修正','宇宙_ほんとに最終'];
const start=320, width=1250;
const step=(b:number,s:number,e:number)=>ease((b-s)/(e-s));
const num=(x:number)=>String(Math.floor(x)).padStart(2,'0');
const time=(b:number)=>'0:00:'+num(b*60/128)+':'+num((b*60/128%1)*24);
function segment(c:C,x:number,y:number,u:number,v:number,col:string,w=1){
  c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.lineWidth=w;c.strokeStyle=col;c.stroke();
}
function key(c:C,x:number,y:number,r:number,col:string) {
  c.beginPath(); c.moveTo(x-r,y); c.lineTo(x,y-r); c.lineTo(x+r,y); c.lineTo(x,y+r);
  c.closePath(); c.fillStyle=col; c.fill();
}
function title(c:C,x:number,y:number,t:string){
  label(c,t,x,y+17,14,white,600);
  box(c,x,y+31,c.measureText(t).width,2,'#9999cb');
}
function field(c:C,x:number,y:number,w:number,str:string) {
  box(c,x,y,w,23,'#141417',3);
  label(c,str,x+7,y+12,13,dim);
}

// The time ruler, transform readout and blue playhead all use the same beat.
export interface Composition {
  name:string;
  tracks:string[];
  swatch:string;
}
function chrome(c:C,i:number,file?:Composition) {
  const name=file?.name??comps[i]!;
  const layers=file?.tracks??names;
  box(c,0,0,1600,900,'#111114');
  box(c,0,0,1600,30,'#303033');
  ['#ff625b','#ffbc41','#60ca55'].forEach((col,k)=>dot(c,19+k*22,15,6,col));
  label(c,(file?.name??'三月三日_最終_修正')+'.aep  *',800,16,14,white,500,'center');
  box(c,0,31,1600,30,'#222225');
  label(c,'↖    ✋︎    ⚲    ⟳     │     □     ✒︎     T     ◩    •••',14,46,17);
  label(c,'コンポジション　　レイヤー　　エフェクト　　アニメーション',356,46,13);
  label(c,'初期設定　　　標準　　　アニメーション　　　エフェクト　　　≫',1575,46,13,dim,500,'right');
  box(c,0,64,281,600,bed); box(c,285,64,996,600,bed); box(c,1285,64,315,600,bed);
  title(c,12,64,'プロジェクト'); label(c,'エフェクトコントロール',114,81,12,dim);
  title(c,300,64,'▣   コンポジション　'+name);
  label(c,'×',1258,81,18,dim);
  box(c,320,104,928,522,'#000');
  label(c,'50 %   ⌄      ◉     ⌘       フル画質   ⌄    ｜    アクティブカメラ   ⌄       1 画面    ⌄',320,645,14,dim);
  label(c,'RGB　　◫　　  +0.0',1245,645,14,dim,500,'right');
  box(c,11,109,102,66,file?.swatch??'#ff968e');
  if(!file)doll(c,62,111,.099);
  label(c,name,124,121,13,white,600);
  label(c,'1920 × 1080',124,143,13,dim); label(c,'24.00 fps',124,162,13,dim);
  field(c,10,190,260,'検索');
  label(c,'名前　　　　　　　　　　　種類',15,234,13,dim);
  const sources=file?[layers[0]!,layers[4]!,layers[5]!,layers[6]!]:['女雛.psd','扇子.ai','背景.ai','赤 平面 1'];
  const list=[name, '桃の節句','桃の節句 レイヤー',...sources,'カメラ 1','ヌル 1','調整レイヤー 1','プリコンポーズ 01'];
  list.forEach((t,j)=>{
    const y=262+j*25;
    if(!j) box(c,5,y-11,271,23,'#48484c');
    box(c,11,y-6,12,12,colors[j%8]!);
    label(c,j===2?'⌄  '+t:t,j>2&&j<6?50:33,y,13);
    label(c,['コンポ','コンポ','フォルダー','PSD','AI','AI','平面','カメラ','ヌル','調整','コンポ'][j]!,195,y,12,dim);
  });
  label(c,'◫　  ▰　  ◩　    16 bpc                ×',12,643,15,dim);
  title(c,1299,64,'情報'); label(c,'オーディオ',1363,81,13,dim);
  for(let j=0;j<2;j++){
    const y=112+j*27;
    label(c,j?'Y　540.0':'X　960.0',1299,y+8,14,dim);
    box(c,1418,y,163,14,'#141416');
  }
  box(c,1286,178,314,2,'#131313');
  title(c,1299,183,'プレビュー');
  label(c,'   |◀　　 ◀　　 ▶　　 ▶|　　 ▰　　 ♫',1299,243,16,white);
  field(c,1298,265,286,'スペースキー　　　　　　　　  ⌄');
  box(c,1286,308,314,2,'#131313');
  title(c,1299,310,'エフェクト＆プリセット');
  field(c,1298,355,286,'検索');
  ['アニメーションプリセット','カラー補正','キーイング','シミュレーション','スタイライズ','ディストーション','トランジション','ブラー＆シャープ','描画','時間'].forEach((t,j)=>label(c,'›　 '+t,1302,399+j*26,14,dim));
  box(c,0,668,1600,232,bed);
  title(c,12,668,i===2?'レンダーキュー':'▣　'+name);
  label(c,i===2?name:'レンダーキュー',229,685,13,dim);
  if(i===2)return;
  const grid=316;
  box(c,grid,700,1268,193,'#18181a');
  for(let j=0;j<65;j++){
    const x=start+j*width/64;
    box(c,x,723-(j%4?6:11),1,j%4?6:182,'#51515a');
    if(j%4===0&&j<64)label(c,time(j*.25).slice(5),x+3,708,12,dim);
  }
  layers.forEach((t,j)=>{
    const y=738+j*21;
    if(j!==1&&j!==2&&j!==3){
      label(c,'◉   •   ▫',12,y,12,dim);
      box(c,82,y-6,12,12,colors[j]!); label(c,t,106,y,14);
      box(c,start+(j%4)*70,y-9,width-(j%4)*70,18,colors[j]!);
    }else{
      label(c,'‹  ◆  ›     ◴   '+t,78,y,13,ice);
    }
    box(c,0,y+10,1576,1,'#444448');
  });
}

let panels:HTMLCanvasElement | undefined, last='';
function base(c:C,i:number,b:number,a:RenderInput,file?:Composition){
  const id=file?.name??String(i);
  if(!panels || last!==id){
    panels??=document.createElement('canvas');
    panels.width=2000;panels.height=1125;
    const q=panels.getContext('2d')!;
    q.scale(1.25,1.25); chrome(q,i,file);last=id;
  }
  c.drawImage(panels,0,0,1600,900);
  for(let j=0;j<2;j++){
    const v=Math.min(1,.2+.35*(j?a.mid:a.bass)+.3*a.beatPulse+.23*sin(b*5+j));
    for(let k=0;k<22*v;k++) box(c,1418+7.4*k,112+j*27,6,14,k>18?'#ff4848':k>15?cream:'#58de84');
  }
  label(c,time(b),873,645,15,ice,600);
}
export function motionDesk(c:C,b:number,a:RenderInput,file:Composition,values:string[]) {
  base(c,0,b,a,file);
  readout(c,b);
  for(let j=0;j<3;j++){
    label(c,values[j]!,213,759+j*21,13,ice);
    for(let k=0;k<=(4<<j);k++){
      const beat=k*4/(1<<j);
      key(c,start+width*beat/16,759+j*21,6,beat<=b?ice:'#dddddf');
    }
  }
  head(c,b);
}
function head(c:C,b:number,top=716,bottom=896){
  const x=start+width*b/16;
  box(c,x,top,2,bottom-top,ice);key(c,x,top,10,ice);
}
function readout(c:C,b:number){
  label(c,time(b),16,714,20,ice,600);
  box(c,start,723,width*b/16,3,'#32dc7b');
}
function xy(b:number) {
  return {x:464+316*cos(b*PI/4),y:261+137*sin(b*PI/2)};
}
function dance(c:C,b:number,a:RenderInput) {
  const {x,y}=xy(b);
  const confetti=step(b,10,13)*(1-step(b,15,16));
  const size=.34+.05*a.beatPulse+.036*a.bass;
  c.save(); c.translate(320,104);
  box(c,0,0,928,522,'#fa3055');
  dot(c,464,261,222+30*a.bass,'#ffae6d');
  imprint(c,'03','900 440px '+grotesk,25,30,878,460,cream);
  const qty=2**Math.min(7,Math.floor(b/1.5));
  for(let k=Math.min(24,Math.floor(b*2));k>=0;k--){
    const p=xy(b-.124*k);
    const h=size*(1-.029*k);
    c.globalAlpha=1-.024*k;
    doll(c,p.x,p.y-315*h,h);
  }
  c.globalAlpha=1;
  applyArtwork(c,0,0,928,522);
  const rx=330*size, ry=315*size;
  for(let j=0;j<128;j++){
    const p=xy(j/16);
    if(Math.abs(p.x-x)<rx&&Math.abs(p.y-y)<ry)continue;
    if(j%4===0)key(c,p.x,p.y,7,'#222054');
    else dot(c,p.x,p.y,2,'#15143b');
  }
  c.lineWidth=1.8;c.strokeStyle=ice;c.strokeRect(x-rx,y-ry,2*rx,2*ry);
  for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
    box(c,x+rx*dx-4,y+ry*dy-4,8,8,ice);
  }
  c.restore();
  readout(c,b);
  label(c,Math.round(x*2)+', '+Math.round(y*2),216,759,13,ice);
  label(c,Math.round(size*100)+' %',216,780,13,ice);
  label(c,'0x + 0°',216,801,13,ice);
  for(let row=0;row<3;row++){
    const n=Math.max(1,qty/2**row);
    for(let j=0;j<=n;j++)key(c,start+width*j/n,759+row*21,6.5,j/n<=b/16?ice:'#eee');
  }
  head(c,b);
  if(b<5)cursor(c,start+width*b/16+9,775,b%1<.18);
  if(confetti>0)for(let k=0;k<150;k++){
    const t=(k*.618+b*.42)%1;
    const r=confetti*(5+39*t*t+6*a.high);
    key(c,330+(k*413)%1230-160*t,794-t*950,r,colors[k%8]!);
  }
}

// A speed curve in the panel, then a camera move into the same profile.
// Its successive depth slices inherit the shape of the dragged handle.
function graph(c:C,b:number,a:RenderInput){
  const wave=step(b,3,9), roll=step(b,6,11)*(1-step(b,14,16));
  const tick=b%2/2;
  const u=step(tick,.05+.2*wave,.95-.2*wave);
  box(c,320,104,928,522,'#262ab6');
  const x=384+800*(Math.floor(b/2)%2 ? 1-u :u);
  const rad=36+25*a.beatPulse;
  for(let k=0;k<12;k++){
    const off=(k*80+36*b)%960;
    if(off<928)segment(c,320+off,104,320+off,626,'#6167fa');
  }
  imprint(c,'F9','900 340px '+grotesk,541,171,488,369,cream);
  dot(c,x,365-153*sin(PI*u),rad,acid);
  applyArtwork(c,320,104,928,522);
  readout(c,b);
  const x0=316*(1-roll), span=1260+340*roll, y0=718-roll*718;
  box(c,x0,y0,span,900-y0,'#101025');
  const graphHeight=840-y0;
  const path=(s:number,depth:number)=>{
    const q=4*s+.27*depth+roll*(b*.33+.16*sin(5*depth+b+s*4));
    const p=q-Math.floor(q);
    const amp=Math.pow(Math.max(0,sin(PI*p)),2+22*wave);
    const terrain=1-roll*(.21+.17*sin(7*s+4*depth+b)+.13*cos(16*s-b));
    return 867-graphHeight*(amp*(.68+.23*a.bass)*(1-depth*.59)*terrain+depth*.64);
  };
  c.save();
  c.beginPath();c.rect(x0,y0,span,900-y0);c.clip();
  for(let j=0;j<=32;j++)segment(c,x0+span*j/32,y0,x0+span*j/32,900,'#353757');
  for(let j=1;j<20;j++)segment(c,x0,y0+j*46,x0+span,y0+j*46,'#353757');
  const count=Math.ceil(roll*46);
  for(let j=count;j>=0;j--){
    const d=j/46;
    const p=new Path2D();
    for(let k=0;k<=384;k++){
      const s=k/384;
      p.lineTo(x0+s*span,path(s,d));
    }
    c.strokeStyle=j===0?acid:'hsl('+(186+135*d+b*12)+',100%,68%)';
    c.lineWidth=j===0?4.5:2;c.stroke(p);
    p.lineTo(x0+span,905);p.lineTo(x0,905);
    c.fillStyle='#06072037';c.fill(p);
  }
  for(let k=0;k<=4;k++){
    const sx=x0+span*k/4;
    const sy=path(k/4,0);
    const end=sx+span*(.05+.068*wave);
    key(c,sx,sy,8,acid);
    if(k!==4){
      segment(c,sx,sy,end,sy,acid,1.8);
      dot(c,end,sy,6,acid);
      if(k===1&&b<8) cursor(c,end,sy,b>2);
    }
  }
  label(c,'速度グラフ',x0+19,y0+22,16,white);
  label(c,'影響度　'+Math.round(33+66*wave)+' %',x0+132,y0+22,16,acid,600);
  c.restore();
  head(c,b,y0+4);
}

function queue(c:C,b:number,a:RenderInput) {
  const done=b>=12, release=step(b,12,14);
  const percent=done?100:Math.min(99,Math.floor(100*(1-(1-b/7)**3)));
  const stopped=b>=5.5&&b<12;
  const left=stopped?1+Math.floor((b-5.5)**4*4):Math.max(1,Math.ceil(6-b));
  const eta=done?'完了':left>60?'残り '+Math.floor(left/60)+'分 '+left%60+'秒':'残り '+left+'秒';
  const t=stopped?5.5:b;
  box(c,319,104,930,522,'#070626');
  box(c,10,711,1567,31,'#414146');
  label(c,'✓　　 コンポジション',21,727,15,white);
  label(c,'ステータス',380,727,15,white);
  label(c,'経過時間',654,727,15,white);
  label(c,'残り時間',840,727,15,white);
  label(c,'✓　　 '+comps[2],21,762,17,white);
  label(c,done?'完了':'レンダリング中',380,762,17,white);
  label(c,time(b),654,762,16,ice);
  label(c,eta,840,762,16,ice);
  field(c,1324,751,240,done?'レンダリング':'レンダリングを停止');
  label(c,'⌄　レンダリング設定　　　最良設定　　　　出力モジュール　　　ロスレス圧縮　　　出力先　　宇宙_完成.mov',35,807,15,dim);
  box(c,25,846,1550,21,'#101018',3);
  box(c,25,846,1550*percent/100,21,done?acid:ice,3);
  c.save();
  const z=1+.75*release;
  c.translate(784+16*release,365+85*release); c.scale(z,z);
  c.beginPath();c.rect(-464,-261,928,522);c.clip();
  box(c,-464,-261,928,522,'#0a0726');
  for(let k=0;k<580;k++){
    const r=((k*.741413+t*.18)%1)**2;
    const angle=k*2.4+t*.053;
    const dx=cos(angle)*670,dy=sin(angle)*670;
    const tip=r*(1+.47*release+.08*a.bass*release);
    segment(c,dx*r,dy*r,dx*tip+1.8,dy*tip,colors[k%8]!,1+1.6*r);
  }
  if(!done){
    const offset=stopped ? 2*sin(12*b) : 0;
    imprint(c,percent+'%','900 280px '+grotesk,-315+offset,-141,630,207,cream);
    label(c,eta,0,145,50,stopped?'#ff547a':ice,700,'center');
  } else {
    for(let k=36;k>=0;k--){
      const angle=k*PI/11+b;
      const r=(33+k*15)*release;
      const scale=.055+.009*k;
      c.save();c.translate(r*cos(angle),r*sin(angle));c.rotate(angle+PI/2);
      doll(c,0,-315*scale,scale);c.restore();
    }
    dot(c,0,0,144+15*a.beatPulse,'#ff304f');
    imprint(c,'完了','900 166px "Hiragino Sans", sans-serif',-109,-57,218,111,cream);
  }
  applyArtwork(c,-464,-261,928,522);
  c.restore();
  if(stopped)cursor(c,1331+Math.sin(b*12)*5,769+Math.sin(b*16)*3);
}

export function motion(c:C,i:number,b:number,a:RenderInput):void{
  c.save();
  base(c,i,b,a);
  if(i===0)dance(c,b,a); else if(i===1)graph(c,b,a); else queue(c,b,a);
  c.restore();
}
