import type { RenderInput } from '../../types';
import { applyArtwork } from './artwork';
import { springPrint, menuPrint } from './lightroom-print';
import { type C, box, cursor, dot, fade, label } from './print-tools';

export const lightroomFiles = [
  ['露光量・銀残し','低音が光を増幅する。色を抑えて黒を締めた銀残しのルック'],
  ['カラーグレーディング・夜桜','影を群青に、ハイライトを桜色に染め分ける'],
  ['白黒・赤フィルター','赤い光を通し、音の強弱で空と肌の濃度を変える'],
  ['マスク・虹の光漏れ','レンズに入り込んだ虹色の光が、リズムに乗って横切る'],
  ['トーンカーブ・反転','階調を折り返し、印画紙のポジとネガを行き来する'],
] as const;
type Photo=HTMLCanvasElement|HTMLImageElement|HTMLVideoElement;
let input:Photo|null=null;
let fileName='';
let source:C|undefined,probe:C|undefined,menu:C|undefined,proof:C|undefined;
const previews:C[]=[];
const bins=[new Float32Array(104),new Float32Array(104),new Float32Array(104)];
const looks=['銀残し','夜桜','赤フィルター','虹の光漏れ','反転','餅ピザ現像'];
const {sin,cos,PI,min,max,round,floor}=Math;
const white='#efefef',light='#b8b8ba',body='#313133',grey='#212123',black='#151516';
export function setLightroomPhoto(photo:Photo|null,name:string):void{
  if(!photo&&!input){fileName=name;return}
  input=photo;fileName=name;
  // Native frames arrive as distinct Image objects. Reuse the buffers until
  // the fitted dimensions change, even if every frame has its own file name.
  if(!photo){
    source=proof=undefined;
    previews.length=0;
  }
}
function sheet(w:number,h:number){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  return el.getContext('2d',{willReadFrequently:true})!;
}
function dimensions(photo:Photo){
  if(photo instanceof HTMLVideoElement)return photo.readyState<2?[0,0] as const:[photo.videoWidth,photo.videoHeight] as const;
  if(photo instanceof HTMLImageElement)return [photo.naturalWidth,photo.naturalHeight] as const;
  return [photo.width,photo.height] as const;
}
function getPhoto(i:number,b:number,p:number){
  if(i===5){
    menu??=sheet(1200,720);
    menuPrint(menu,b,p);
    return menu.canvas;
  }
  if(input){
    const [w,h]=dimensions(input);
    if(w&&h)return input;
  }
  return springPrint();
}
const lut=[new Uint8ClampedArray(256),new Uint8ClampedArray(256),new Uint8ClampedArray(256)] as const;
function intensity(i:number,b:number,a:RenderInput){
  const v=.5+.5*sin(b*PI/(i===4?4:2));
  return min(1,.06+.43*v+.22*a.bass+.11*a.mid+.08*a.high+.1*a.beatPulse);
}
// Channel curves in sRGB. The plot uses the same tables as the developed print.
function curves(i:number,p:number,b:number){
  for(let j=0;j<256;j++){
    const x=j/255;
    for(let k=0;k<3;k++){
      let v=x;
      switch(i){
        case 0:v=((x-.44)*1.46+.41)*Math.pow(2,p*1.74-.85);break;
        case 1:{
          const hue=(1-x)*[.035,.01,.22][k]!+x*[1,.43+.41*p,.76][k]!;
          v=.17*x+.93*hue+(k===2?.24:-.11)*(1-x)*p;
          break;
        }
        case 2:v=(x-.46)*(1+p*1.46)+.45+.11*p;break;
        case 3:v=(x-.5)*1.09+.52;break;
        case 4:{
          const inv=.5-.5*cos(PI*b/4);
          const solar=.5-.5*cos((x*2+.32*k+b*.25)*PI);
          v=(x*(1-inv)+(1-x)*inv)*.64+solar*(.28+.34*p);
          break;
        }
        default:v=(x-.5)*1.13+.54+[.06,.02,-.09][k]!*p;
      }
      lut[k]![j]=255*v;
    }
  }
}
function leak(c:C,w:number,h:number,b:number,p:number){
  const x=w*(.5+.76*sin(PI*b/4)),r=w*(.28+.22*p);
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.42+p*.58;
  c.fillStyle=fade(c.createLinearGradient(x-r,0,x+r,h*.26),'#ff043000','#fc2515','#ffad38','#fffecc','#429efa','#b44aff00');
  c.fillRect(0,0,w,h);
  c.fillStyle=fade(c.createRadialGradient(x,h*.32,1,x,h*.32,r),'#fff8bed4','#f91c5f00');
  c.fillRect(0,0,w,h);c.restore();
}
function develop(c:C,i:number,b:number,p:number){
  const {width:w,height:h}=c.canvas;
  const pix=c.getImageData(0,0,w,h),d=pix.data;
  const [r,g,bv]=lut;
  if(i===0||i===1||i===2){
    const saturation=i===0?.26:i===1?.21:0;
    const red=i===2?.5+p*.43:.255,green=i===2?.97-red:.69;
    for(let k=0;k<d.length;k+=4){
      const rr=d[k]!,gg=d[k+1]!,bb=d[k+2]!;
      const l=(rr*red+gg*green+bb*(1-red-green))*(1-saturation);
      d[k]=r[(l+rr*saturation)|0]!;
      d[k+1]=g[(l+gg*saturation)|0]!;
      d[k+2]=bv[(l+bb*saturation)|0]!;
    }
  }else{
    for(let k=0;k<d.length;k+=4){d[k]=r[d[k]!]!;d[k+1]=g[d[k+1]!]!;d[k+2]=bv[d[k+2]!]!}
  }
  c.putImageData(pix,0,0);
  if(i===3)leak(c,w,h,b,p);
}
function histogram(c:C,photo:HTMLCanvasElement){
  probe??=sheet(97,60);probe.drawImage(photo,0,0,97,60);
  const d=probe.getImageData(0,0,97,60).data;
  const cols=['#e34246','#35a55a','#346cd7'];
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.68;
  for(let k=0;k<3;k++){
    const row=bins[k]!;row.fill(0);
    for(let j=k;j<d.length;j+=4){
      const n=1+floor(d[j]!*.396);
      row[n-1]=row[n-1]!+1;row[n]=row[n]!+2;row[n+1]=row[n+1]!+1;
    }
    c.beginPath();c.moveTo(1304,200);
    for(let j=0;j<104;j++)c.lineTo(1304+j*2.6,200-min(96,Math.sqrt(row[j]!)*2.7));
    c.lineTo(1572,200);c.closePath();c.fillStyle=cols[k]!;c.fill();
  }
  c.restore();
}
function header(c:C,x:number,w:number,y:number,title:string){
  box(c,x,y,w,34,grey);box(c,x,y,w,1,'#525254');
  label(c,'▼',x+14,y+17,12,light);label(c,title,x+w-14,y+17,16,white,620,'right');
}
function fit(c:C,photo:Photo,x:number,y:number,w:number,h:number){
  const [pw,ph]=dimensions(photo);
  const scale=min(w/pw,h/ph),sw=pw*scale,sh=ph*scale;
  c.drawImage(photo,x+(w-sw)/2,y+(h-sh)/2,sw,sh);
}
function navigator(c:C,photo:Photo,name:string,i:number,p:number){
  box(c,0,49,223,675,body);
  header(c,0,223,50,'ナビゲーター');
  box(c,10,94,203,134,grey);fit(c,photo,12,96,199,130);
  label(c,'全体      フィット      100%   ▾',16,249,14,light);
  header(c,0,223,269,'プリセット');
  label(c,'▾   ユーザープリセット',13,323,15,white);
  looks.forEach((name,j)=>{
    const y=358+31*j;
    if(i===j)box(c,4,y-15,215,30,'#68686c');
    label(c,'◈',27,y,13,i===j?white:light);
    label(c,'0'+(j+1)+'    '+name,52,y,15,i===j?white:light,520);
  });
  header(c,0,223,545,'スナップショット');
  header(c,0,223,579,'ヒストリー');
  label(c,'現像設定     '+round(100*p)+' %',24,638,15);
  label(c,name.slice(0,20),24,671,14,light);
  box(c,12,688,198,28,'#444447',3);label(c,'読み込み …',111,702,15,white,550,'center');
}
function controls(c:C,i:number,p:number,b:number,photo:HTMLCanvasElement,hasInput:boolean){
  box(c,1286,49,314,675,body);header(c,1286,314,50,'ヒストグラム');
  box(c,1304,95,269,106,'#18181a');
  for(let j=1;j<5;j++)box(c,1304+j*54,95,1,105,'#333');
  histogram(c,photo);
  label(c,'◩',1308,105,15,light);label(c,'◪',1556,105,15,light);
  label(c,hasInput?'オリジナル     RGB     フィット':'プレビュー     RGB     フィット',1310,218,14,light);
  label(c,'☷      ◫      ◒      ⊙      ◌      ⚙',1311,253,23);
  header(c,1286,314,275,'基本補正');
  label(c,'プロファイル',1301,332,14,light);label(c,looks[i]!,1571,332,15,white,540,'right');
  const values=[i===5?p:i===1?.42-.33*p:.51,i===1?.63+.35*p:.51,i===0?p:.52,
    i===2?.5+p*.45:.6,.58-.14*p,.37+.16*p,i===4?.2+.31*p:.48,.62-.21*p,
    i===3?p:(.46+.09*cos(b*PI/2)),[.13,.61,0,.77,.8,.65][i]!];
  const active=[2,1,3,8,6,0][i]!;
  let knob=0;
  const names=['色温度','色かぶり補正','露光量','コントラスト','ハイライト','シャドウ','白レベル','黒レベル','明瞭度','彩度'];
  names.forEach((title,k)=>{
    const y=366+24*k,v=values[k]!;
    label(c,title,1398,y,13,k===active?white:light,490,'right');
    if(k<2)c.fillStyle=fade(c.createLinearGradient(1408,0,1523,0),k?'#60d581':'#308fff',k?'#ef67c1':'#ffd52b');
    else c.fillStyle='#17171a';
    c.fillRect(1408,y-2,115,4);
    box(c,1465,y-5,1,10,'#999');
    const x=1408+v*115;
    dot(c,x,y,6,black);dot(c,x,y,4.6,k===active?'#97c9ff':white);
    if(k===active)knob=x;
    const val=k===0?String(round(2700+5400*v)):k===2?((v-.5)*1.74).toFixed(2):String(round(v*200-100));
    label(c,val,1579,y,13,white,500,'right');
  });
  header(c,1286,314,602,'トーンカーブ');
  box(c,1304,641,269,74,'#161619');
  for(let j=1;j<4;j++){box(c,1304+j*67,641,1,74,'#464648');box(c,1304,641+j*18,269,1,'#464648')}
  for(let k=0;k<3;k++){
    c.beginPath();
    for(let x=0;x<256;x+=2)c.lineTo(1304+x*1.05,713-lut[k]![x]!*70/255);
    c.lineWidth=1.8;c.strokeStyle=['#fa696d','#58dc8e','#8dc5ff'][k]!;c.stroke();
  }
  cursor(c,knob,367+active*24,b%1<.23);
}
function film(c:C,photo:HTMLCanvasElement,developed:HTMLCanvasElement,name:string,i:number,b:number,p:number){
  box(c,0,724,1600,176,black);
  label(c,'▦     ◫     ◀    ▶        すべての写真      /      1 枚を選択       /       '+name.slice(0,40),19,743,15,white,530);
  label(c,'フィルター   ｜   ★ ★ ★ ★ ★    ◇     ⌄',1570,743,15,light,400,'right');
  // Reuse the small navigator proof across all presets. This avoids repeatedly
  // sampling a live video source while a new frame is arriving.
  for(let k=0;k<5;k++){
    const mini=previews[k]??=sheet(116,77);
    mini.fillStyle=black;mini.fillRect(0,0,116,77);
    fit(mini,photo,0,0,116,77);
    curves(k,p,b);develop(mini,k,b,p);
  }
  for(let j=0;j<12;j++){
    const x=12+j*132,on=j===i+3;
    box(c,x,761,130,118,on?'#d7d7d7':'#4d4d50');
    box(c,x+6,775,118,79,'#191919');
    if(on)fit(c,developed,x+7,776,116,77);
    else if(j%6===5)fit(c,photo,x+7,776,116,77);
    else c.drawImage(previews[j%6]!.canvas,x+7,776);
    label(c,String(j+1),x+5,768,10,on?black:light);
    label(c,j%4?'★★★':'★★★★★',x+10,867,11,on?black:light);
    box(c,x+109,862,9,9,['#ef474a','#5d9eff','#85ca72','#ffc328'][j%4]!);
  }
  box(c,14,887,1570,5,body,2);box(c,14+160*i,887,682,5,'#8d8d91',2);
}
export function drawLightroomFile(c:C,i:number,b:number,a:RenderInput):void{
  b=(b%16+16)%16;
  const p=intensity(i,b,a),photo=getPhoto(i,b,p),[w,h]=dimensions(photo);
  const name=i===5?'OKACHI_DOMINO_CLUB_0303.jpg':photo===input?fileName:'桃の節句_富士と湖.jpg';
  const s=min(1030/w,595/h),dw=max(1,round(w*s)),dh=max(1,round(h*s));
  if(!source||source.canvas.width!==dw||source.canvas.height!==dh)source=sheet(dw,dh);
  source.fillStyle='#171719';source.fillRect(0,0,dw,dh);source.drawImage(photo,0,0,dw,dh);
  const z=min(201/dw,128/dh),pw=max(1,round(dw*z)),ph=max(1,round(dh*z));
  if(!proof||proof.canvas.width!==pw||proof.canvas.height!==ph)proof=sheet(pw,ph);
  proof.drawImage(source.canvas,0,0,pw,ph);
  curves(i,p,b);develop(source,i,b,p);
  c.save();
  box(c,0,0,1600,900,black);box(c,223,50,1063,630,'#252527');
  const x=round(754-dw/2),y=round(365-dh/2);
  c.drawImage(source.canvas,x,y);
  applyArtwork(c,x,y,dw,dh);
  box(c,16,6,37,37,'#001d39',6);label(c,'LrC',34,25,19,'#2eb8ff',700,'center');
  label(c,'Lightroom Classic',68,25,19,white,560);
  label(c,'ライブラリ     ｜',861,25,19,light);
  label(c,'現像',1010,25,20,white,710);
  label(c,'｜  マップ   ｜  ブック   ｜  スライドショー  ｜  プリント  ｜  Web',1065,25,16,light);
  box(c,223,680,1063,44,body);
  label(c,'▣     Y|Y      ▾        □  ソフト校正',245,702,17);
  label(c,'⌕     フィット    ▾       ━━━●━━━       '+round(p*100)+'%',1261,702,15,white,500,'right');
  navigator(c,proof.canvas,name,i,p);controls(c,i,p,b,source.canvas,photo===input);
  film(c,proof.canvas,source.canvas,name,i,b,p);
  c.restore();
}
