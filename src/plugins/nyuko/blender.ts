import * as T from 'three';
import type { RenderInput } from '../../types';
import { box, cursor, dot, label } from './desk';
import { ramp, sculpt } from './blender-objects';
import { applyArtwork } from './artwork';

type C=CanvasRenderingContext2D;
export const blenderCues = [
  ['曲線・組紐','細いパスに三色の撚り糸が走り、ひとつの結び目になる'],
  ['回転体・青磁','轆轤から立ち上がる青磁の壺。口を真上から覗くと花が咲く'],
  ['配列・螺旋階段','一段から連なる金の手すり。視点が吹き抜けへ落ちる'],
  ['クロス・風の屏風','風を強めて三枚の染め布をねじり、文字を立体にする'],
  ['展開・金属の花','五層の金属板の角度を変えると、硬い蕾が開花する'],
] as const;

const width=1280,height=686,blue='#4579bd',line='#161719',bar='#303135',fg='#dddfe2', orange='#ffa63a';
const settings=[
  ['組紐','カーブ','ベベル深度','撚り','分割数','曲線に沿って','フィルキャップ'],
  ['青磁','スクリュー','角度','溝の深さ','ステップ数','法線を計算','端点をマージ'],
  ['吹き抜け','配列','数','相対オフセット','回転角度','オブジェクト','マージ'],
  ['染め布','クロス','風の強さ','空気抵抗','品質','固定グループ','自己衝突'],
  ['花弁','シンプル変形','曲げ角度','開始位置','軸オフセット','原点を使用','制限'],
  ['餅ピザ','押し出し','持ち上げ','粘り','餅の層数','チーズを伸ばす','切り口を分離'],
];
const surfaceNames=['金糸','青磁釉','白い石','紗','玉虫色','桜餅・菱餅'];
const backgrounds=['#433341','#193553','#433029','#303a4f','#231649','#572438'];
function progress(i:number,b:number) {
  if(i===5)return ramp(b,4,9)-ramp(b,12,15.6);
  const from=[0,0,0,4,1][i]!,to=[5,4,5,9,8][i]!;
  return ramp(b,from,to)-ramp(b,[14,13,14,11,11][i]!,[16,16,16,15,16][i]!);
}
function amount(i:number,t:number){
  if(i===5)return (t*2.3).toFixed(2)+' m';
  return [(t*.32).toFixed(3)+' m',Math.round((.28+.72*t)*360)+'°',String(Math.floor(161+t*91)),
    (t*9.5).toFixed(2)+' m/s',Math.round(-61+t*71)+'°'][i]!;
}

let renderer:T.WebGLRenderer|undefined;
let failed=false;
const assets=new Map<number,ReturnType<typeof sculpt>>();

export function disposeBlender(){
  for(const asset of assets.values()) asset.dispose();
  assets.clear();
  if(renderer){
    renderer.dispose();
    renderer.forceContextLoss();
    renderer=undefined;
  }
  window.removeEventListener('pagehide',disposeBlender);
}

// A low-cost diagram of the same construction when WebGL2 is unavailable.
function diagram(c:C,i:number,b:number,a:RenderInput) {
  const {cos,sin,PI}=Math;
  const p=progress(i,b),t=PI*b/8;
  c.save();c.translate(width/2,height/2);
  if(i===5){
    c.scale(1,.69);c.rotate(.6);
    for(let k=7;k>=0;k--){
      c.save();c.rotate(PI*k/4);
      if(!k)c.translate(-143*p,-181*p);
      c.beginPath();c.moveTo(0,0);c.arc(0,0,329,-.38,.38);c.closePath();
      c.fillStyle='#ffbc42';c.fill();c.strokeStyle='#b45318';c.lineWidth=11;c.stroke();
      c.beginPath();c.arc(0,0,312,-.38,.38);c.strokeStyle='#e68c19';c.lineWidth=29;c.stroke();
      dot(c,112,0,29,'#ee3519');
      if(k%2){
        dot(c,217,0,52,'#ffadc0');
        c.fillStyle='#466018';c.beginPath();c.ellipse(231,0,25,64,.4,0,2*PI);c.fill();
      } else for(let j=0;j<3;j++){
        c.save();c.translate(240-12*j,0);c.rotate(.785);
        box(c,-44,-44,88,88,['#64ab40','#fff7e3','#ff8ba0'][j]!,5);c.restore();
      }
      c.restore();
    }
    c.restore();return;
  }
  for(let k=0;k<42;k++){
    const v=k/41;
    c.beginPath();
    for(let j=0;j<=112;j++){
      const f=j/112,u=f*2*PI,h=2*PI*v;
      let x,y;
      switch(i){
        case 0:{
          const r=176+61*cos(3*u)+26*cos(20*u+h);
          x=r*sin(2*u+t);y=r*cos(2*u+t)+19*sin(20*u+h);
          if(f>.21+.79*p)continue;
          break;
        }
        case 1:{
          const r=(116-58*cos(v*PI*2)+47*sin(v*PI*2))*(1+.15*p*sin(12*u+t));
          x=r*cos(u);y=v*469-212+r*.39*sin(u);
          break;
        }
        case 2:{
          const r=32+v*464,theta=t+7*v;
          x=r*sin(theta+f*.7);y=r*cos(theta+f*.7)*(p*.6+.4)+130*(1-p)*(v-.5);
          break;
        }
        case 3:{
          x=f*751-376+15*sin(h+t+u*2);y=429*v-224+(.47+p)*53*sin(t*3+u*2+h);
          break;
        }
        default:{
          const r=(25+v*219)*(1+.3*cos(9*u+t*3)*p);
          x=r*cos(u);y=r*sin(u)*(.52+.48*p);
        }
      }
      c.lineTo(x,y);
    }
    c.strokeStyle='hsl('+(i*73+v*107+314)+' 92% '+(55+a.bass*14)+'%)';
    c.lineWidth=k%6===0?3:1.5;c.stroke();
  }
  c.restore();
}
function viewport(c:C,i:number,b:number,a:RenderInput) {
  const g=c.createRadialGradient(645,247,47,645,247,809);
  g.addColorStop(0,backgrounds[i]!);g.addColorStop(1,'#090a14');
  c.fillStyle=g;c.fillRect(0,0,width,height);
  if(!failed){
    try {
      if(!renderer){
        const canvas=document.createElement('canvas');
        const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
        if(!gl)throw Error('WebGL2 unavailable');
        renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
        renderer.setSize(width,height,false);
        renderer.setClearColor(0,0);
        window.addEventListener('pagehide',disposeBlender);
      }
      const scene=assets.get(i)??sculpt(i);
      assets.set(i,scene);
      if(!renderer.getContext().isContextLost()){
        scene.move(b,a);
        renderer.render(scene.scene,scene.camera);
        c.drawImage(renderer.domElement,0,0);
        return;
      }
    } catch(e) {
      console.warn('3D viewport',e);
      failed=true;
      disposeBlender();
    }
  }
  diagram(c,i,b,a);
}

// The axis widget follows the perspective, including the roll on the stairwell.
function gizmo(c:C,i:number) {
  const q=assets.get(i)?.camera.quaternion.clone().invert();
  const ax=[new T.Vector3(1,0,0),new T.Vector3(0,0,-1),new T.Vector3(0,1,0)];
  const x=1211,y=133;
  c.save();c.lineWidth=3;
  ax.forEach((v,k)=>{
    if(q)v.applyQuaternion(q);
    const color=['#ff577d','#8ac74d','#5399fd'][k]!;
    c.strokeStyle=color;
    c.beginPath(); c.moveTo(x,y);c.lineTo(x+v.x*44,y-v.y*44);c.stroke();
    dot(c,x+v.x*44,y-v.y*44,11,color);
    dot(c,x-v.x*44,y+v.y*44,5,color);
    label(c,'XYZ'[k]!,x+v.x*44,y-v.y*44,13,'#111922',700,'center');
  });
  c.restore();
}

function panels(c:C,i:number,b:number,p:number){
  const [title,mod,value,other,detail,first,second]=settings[i]!;
  box(c,1280,30,320,843,line);
  box(c,1283,31,317,244,'#26272a');
  box(c,1285,34,315,28,bar);
  label(c,'◫   シーンコレクション',1297,47,14);
  box(c,1486,37,103,21,'#1b1c1f',4);
  label(c,'⌕  検索',1493,47,12,'#a2a3a7');
  const parts=[i===5?'OKACHI DOMINO CLUB':'Collection','Camera',title!,surfaceNames[i]!,mod!,'Light','Point.001','World'];
  for(let j=0;j<parts.length;j++){
    const y=78+j*25;
    if(j===2)box(c,1284,y-12,316,24,'#375782');
    const x=j===0?1296:j===3||j===4?1350:1324;
    box(c,x-9,65,1,y-66,'#ffffff2a');
    label(c,j===0||j===2?'⌄':'›',x,y);
    label(c,['▰','▹','▽','◐','◆','✳','✳','◎'][j]!,x+17,y,18,j===4?'#6aaff8':orange,600);
    label(c,parts[j]!,x+46,y,14,j===2?orange:fg);
    label(c,'◉     ▣',1533,y,14);
  }
  box(c,1284,278,316,595,'#252629');
  label(c,'⚙    プロパティ',1301,297,14);
  const icons=['▣','▤','◐','◉','◆','▽','◇','✳','◩','◌','⊕','✥'];
  icons.forEach((icon,k)=>{
    const y=337+k*32;
    if(k===4)box(c,1288,y-15,33,31,'#45464b',4);
    label(c,icon,1304,y,20,k<3?fg:k===4?'#6bacff':k<7?'#ff9d55':'#6ed4b0',650,'center');
  });
  box(c,1321,316,274,553,'#37383c');
  label(c,'▽   '+title+'   ›   ◆   '+mod,1334,341,14);
  box(c,1330,366,256,29,'#55565a',4);
  label(c,'＋   モディファイアーを追加',1456,381,14,fg,500,'center');
  box(c,1330,405,256,308,'#47474b',5);
  box(c,1330,405,256,36,'#303135',4);
  label(c,'⌄    '+mod,1340,423,14);
  label(c,'◉    ▣    ×',1515,423,15,'#7eb8ff');
  const nums=[amount(i,p),(aRound(.18+.28*Math.sin(b*.42))),'3',i===0?'Z':'Y'];
  [value!,other!,detail!,'軸'].forEach((s,k)=>{
    const y=464+39*k;
    label(c,s,1442,y,13,fg,450,'right');
    box(c,1450,y-14,124,28,'#26272b',4);
    if(!k)box(c,1450,y-14,122*p,28,blue,3);
    label(c,nums[k]!,1512,y,14,fg,540,'center');
  });
  [first!,second!].forEach((text,k)=>{
    const y=627+k*35;
    box(c,1372,y-8,17,17,blue,2);
    label(c,'✓',1374,y,15);label(c,text,1400,y,14);
  });
  for(const [k,text] of ['頂点グループ','スムーズシェード','レンダー'].entries()){
    box(c,1330,728+k*40,256,35,'#303135',5);label(c,'›     '+text,1341,746+k*40,14);
  }
  if(b<6||b>13) cursor(c,1454+116*p,465+4*Math.sin(b*3),b<5||b>14);
}
function aRound(x:number){ return x.toFixed(3) }
function timeline(c:C,b:number){
  const x=57+1188*b/16;
  box(c,0,750,1280,122,'#25262a');
  box(c,0,750,1280,31,bar);
  label(c,'◷     再生     キーイング     ビュー     マーカー',14,766);
  label(c,'|◀       ◀       II       ▶       ▶|',563,766);
  label(c,'開始    1        終了    360',1081,766);
  for(let k=0;k<32;k++){
    const l=57+1188*k/32;
    if(k%2===0){
      if(k%8<4)box(c,l,810,74,61,'#ffffff07');
      label(c,String(Math.round(k*11.25)),l,795,12,'#acadb0',400,'center');
    }
    box(c,l,808,1,62,'#111');
    if(k%2===0) {
      c.save();c.translate(l,834+(k%4)*7);c.rotate(Math.PI/4);box(c,-5,-5,10,10,k%8?fg:orange);c.restore();
    }
  }
  box(c,x,796,2,75,'#59a0fa');
  box(c,x-20,783,42,24,blue,4);label(c,String(1+Math.floor(b*22.5)),x,795,14,fg,600,'center');
}
function chrome(c:C,i:number,b:number,p:number){
  box(c,0,0,1600,31,'#18191b');
  label(c,'◉',14,15,22,orange,720);
  label(c,'ファイル    編集    レンダー    ウィンドウ    ヘルプ',48,15);
  box(c,422,4,95,26,bar,4);
  label(c,'Layout      Modeling      Sculpting      UV Editing      Shading      Animation      Rendering',448,17,14);
  label(c,'Scene       |       ViewLayer',1397,16);
  box(c,0,31,width,32,bar);
  label(c,'◈    オブジェクトモード    ⌄      ビュー     選択     追加     オブジェクト',14,47);
  label(c,'◉     グローバル   ⌄      ⊙     ◇     ▽',588,47);
  label(c,'⌖      ◌      ◉      ◍      ◐',1118,47,16);
  label(c,'ユーザー透視投影',74,91,15);
  label(c,'('+Math.floor(b*22.5+1)+')  Collection | '+settings[i]![0],74,115,14,fg);
  ['⬚','⊕','✥','⟳','⤢','◈','✎','⌗','＋'].forEach((s,k)=>{
    const y=83+k*45;
    box(c,9,y,44,44,k===2?blue:'#212226d9',5);
    label(c,s,31,y+21,26,fg,500,'center');
  });
  gizmo(c,i);
  timeline(c,b);panels(c,i,b,p);
  box(c,0,873,1600,27,'#1d1e20');
  label(c,'◉   選択         ◇   視点を回転         ◍   コンテクストメニュー         ｜     Shift      複数選択',13,887,13,'#c3c4c8');
  label(c,'Scene Collection   |   '+settings[i]![0]+'      ◇      '+settings[i]![1],1576,887,13,fg,500,'right');
}

export function blender(c:C,i:number,b:number,a:RenderInput):void {
  c.save();
  try {
    b=(b%16+16)%16;
    const p=progress(i,b);
    const dive=ramp(b,5.5,8.4)-ramp(b,12,14.5);
    box(c,0,0,1600,900,line);
    c.beginPath();c.rect(0,0,1600,900);c.clip();
    c.translate(800,450);
    c.scale(1+.32*dive,1+.32*dive);
    c.translate(-800+160*dive,-450+44*dive);
    c.save();c.translate(0,63);
    c.beginPath();c.rect(0,0,width,height);c.clip();
    viewport(c,i,b,a);
    applyArtwork(c,0,0,width,height);
    c.restore();
    if (dive<1) {
      c.globalAlpha=1-ramp(dive,.3,.96);
      chrome(c,i,b,p);
    }
  } finally { c.restore(); }
}
