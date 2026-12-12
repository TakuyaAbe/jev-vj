import * as T from 'three';
import type { RenderInput } from '../../types';
import { box, cursor, dot, label } from './desk';
import { ramp, sculpt } from './blender-objects';
import { applyArtwork } from './artwork';
import { festival } from './blender-festival';
import { doll } from './portrait';
import { modelNames, modelSkies, nightModels } from './after-space-model';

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
  ['組紐','Curve','Bevel Depth','Twist','Resolution','Stretch','Fill Caps'],
  ['青磁','Screw','Angle','Screw','Steps','Calculate Order','Merge'],
  ['吹き抜け','Array','Count','Relative Offset','Rotation','Object Offset','Merge'],
  ['染め布','Cloth','Field Weight','Air Viscosity','Quality Steps','Pin Group','Self Collisions'],
  ['花弁','Simple Deform','Angle','Origin','Offset','Relative','Limit'],
  ['餅ピザ','Extrude','Offset','Elasticity','Layers','Stretch','Individual Faces'],
  ['ひな壇','Armature','Influence','Rotation','Levels','Preserve Volume','Vertex Groups'],
  ['ぼんぼり','Emission','Strength','Radius','Samples','Cast Shadow','Contact Shadows'],
  ...modelNames.map((name,j)=>[name,['Curve','Wave','Array','Screw','Hook','Displace','Mirror','Array','Cast','Wave'][j]!,
    'Factor','Offset','Iterations','Relative','Merge']),
];
const surfaceNames=['Gold Thread','Celadon','Limestone','Silk','Anodized','Rice Cake','Gold Leaf','Washi',
  'Silk','Blue Steel','Ivory','Vermilion','Petal','Enamel','Ice','Lacquer','Nacre','Brocade'];
const backgrounds=['#433341','#193553','#433029','#303a4f','#231649','#572438','#321324','#200d28',...modelSkies];
function progress(i:number,b:number) {
  if(i===6)return ramp(b,5,8)-ramp(b,9,12);
  if(i===7)return .2+.7*(ramp(b,0,4)-ramp(b,12,16))+.08*Math.cos(b*Math.PI*2);
  if(i===5)return ramp(b,4,9)-ramp(b,12,15.6);
  const from=[0,0,0,4,1][i]!,to=[5,4,5,9,8][i]!;
  return ramp(b,from,to)-ramp(b,[14,13,14,11,11][i]!,[16,16,16,15,16][i]!);
}
function amount(i:number,t:number){
  if(i>=6)return (t*(i===7?6:1)).toFixed(3);
  if(i===5)return (t*2.3).toFixed(2)+' m';
  return [(t*.32).toFixed(3)+' m',Math.round((.28+.72*t)*360)+'°',String(Math.floor(161+t*91)),
    (t*9.5).toFixed(2)+' m/s',Math.round(-61+t*71)+'°'][i]!;
}

let renderer:T.WebGLRenderer|undefined;
let failed=false;
const assets=new Map<number,ReturnType<typeof sculpt>>();
let night:ReturnType<typeof nightModels>|undefined;

export function disposeBlender(){
  for(const asset of assets.values()) asset.dispose();
  assets.clear();
  night?.dispose();night=undefined;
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
  if(i===6){
    for(let j=0;j<8;j++){
      box(c,-445+j*111,-304,109,354,j%2?'#c98627':'#efbc5f');
    }
    for(let j=0;j<3;j++){
      const n=[2,3,5][j]!,s=[.49,.32,.24][j]!,base=[-8,151,283][j]!;
      box(c,-464,base-22,928,69,'#bc1227');box(c,-464,base+14,928,3,'#ffd078');
      for(let k=0;k<n;k++){
        c.save();c.translate((k-(n-1)*.5)*856/n,base);c.scale(1,1-.14*p);
        doll(c,0,-620*s,s,.72-p*.48);c.restore();
      }
    }
    c.restore();return;
  }
  if(i===7){
    const gl=c.createRadialGradient(0,-87,8,0,-87,337);
    gl.addColorStop(0,'#ffb451');gl.addColorStop(1,'#ed350000');
    c.fillStyle=gl;c.fillRect(-400,-400,800,800);
    box(c,-12,29,24,266,'#191220');box(c,-97,264,194,28,'#2b1821',10);
    c.beginPath();c.ellipse(0,-81,169,194,0,0,2*PI);c.fillStyle=p>.5?'#fff6bd':'#f19353';c.fill();
    c.save();c.clip();
    for(let j=0;j<16;j++){
      const r=sin(t+j*PI/8);
      if(cos(t+j*PI/8)<0)continue;
      c.beginPath();c.moveTo(r*67,-275);c.quadraticCurveTo(r*274,-81,r*67,113);
      c.lineWidth=5;c.strokeStyle='#22131b';c.stroke();
    }
    c.restore();
    for(const y of [-269,76]){
      box(c,-109,y,218,30,'#1c1422',10);box(c,-107,y+9,214,4,'#ffc851');
    }
    c.restore();return;
  }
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
      if(!renderer.getContext().isContextLost()){
        if(i>=8){
          night??=nightModels();
          night.move(i-8,b,a);
          renderer.render(night.scene,night.camera);
        }else{
          const scene=assets.get(i)??(i>=6?festival(i===7):sculpt(i));
          assets.set(i,scene);
          scene.move(b,a);
          renderer.render(scene.scene,scene.camera);
        }
        c.drawImage(renderer.domElement,0,0);
        return;
      }
    } catch(e) {
      console.warn('3D viewport',e);
      failed=true;
      disposeBlender();
    }
  }
  diagram(c,i>=8?(i-8)%5:i,b%16,a);
}

// The axis widget follows the perspective, including the roll on the stairwell.
function gizmo(c:C,i:number) {
  const q=(i>=8?night:assets.get(i))?.camera.quaternion.clone().invert();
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

const shapes={
  cube:'M-7 -4L0 -8L7 -4V4L0 8L-7 4ZM-7 -4L0 0L7 -4M0 0V8',
  folder:'M-8 -5H-2L0 -3H8V6H-8ZM-8 -1H8',
  lens:'M4 -1A5 5 0 1 0-6 -1A5 5 0 1 0 4 -1M3 3L8 8',
  eye:'M-8 0Q0 -10 8 0Q0 10 -8 0ZM2 0A2 2 0 1 1-2 0A2 2 0 1 1 2 0',
  render:'M-7 -4H-3L-2 -6H2L3 -4H7V5H-7ZM3 0A3 3 0 1 1-3 0A3 3 0 1 1 3 0',
  camera:'M-6 -4L0 -2V3L-6 6ZM0 -2L7 -6V6L0 3',
  sun:'M4 0A4 4 0 1 0-4 0A4 4 0 1 0 4 0M-8 0H-6M6 0H8M0 -8V-6M0 6V8M-6 -6L-4 -4M4 4L6 6M6 -6L4 -4M-4 4L-6 6',
  mod:'M-6 8L1 1Q-2 -6 5 -7L3 -3L6 -1L8 -5Q10 2 3 3L-4 10Z',
  screen:'M-7 -5H7V4H-7ZM0 4V7M-4 7H4',
  mesh:'M-7 -5H7L0 7ZM-8 -6H-6V-4H-8ZM6 -6H8V-4H6ZM-1 6H1V8H-1Z',
  scene:'M-7 6H0V-1H-7ZM7 5A3 3 0 1 0 1 5A3 3 0 1 0 7 5M-3 -4L0 -8L4 -4Z',
  ball:'M7 0A7 7 0 1 0-7 0A7 7 0 1 0 7 0M-5 5L5 -5',
  select:'M-8 -1V-8H-1M2 -8H8V-2M-8 2V8H-2M0 0V9L3 6L7 10L9 8L5 4L9 2Z',
  move:'M-10 0H10M0 -10V10M-7 -3L-10 0L-7 3M7 -3L10 0L7 3M-3 -7L0 -10L3 -7M-3 7L0 10L3 7',
  rotate:'M-7 6A9 9 0 1 1 8 4M-7 0V6H-1M3 -3L9 3',
  scale:'M-9 2V9H-2ZM-4 3L8 -9H-8M8 -9V7',
  target:'M7 0A7 7 0 1 1-7 0A7 7 0 1 1 7 0M-11 0H11M0 -11V11',
  draw:'M-8 8L-7 3L5 -9L9 -5L-3 7ZM1 -5L5 -1M-2 10H10',
  ruler:'M-7 10L-10 7L7 -10L10 -7ZM-4 1L-1 4M2 -5L5 -2',
  add:'M-7 -4L0 -8L7 -4V2M-7 -4V4L-1 7M-7 -4L0 0L7 -4M0 0V4M5 1V9M1 5H9',
  timeline:'M7 0A7 7 0 1 1-7 0A7 7 0 1 1 7 0M0 -5V0L4 3',
  search:'M4 -1A5 5 0 1 0-6 -1A5 5 0 1 0 4 -1M3 3L8 8M-3 -1H1M-1 -3V1',
};
function glyph(c:C,key:keyof typeof shapes,x:number,y:number,col=fg,size=1){
  c.save();c.translate(x,y);c.scale(size,size);c.lineCap='round';c.lineJoin='round';
  c.lineWidth=1.35;c.strokeStyle=col;c.stroke(new Path2D(shapes[key]));c.restore();
}
function ui(c:C,t:string,x:number,y:number,align:CanvasTextAlign='left',col=fg,size=12){
  label(c,t,x,y,size,col,400,align);
}
function panels(c:C,i:number,b:number,p:number){
  const [title,mod,value,other,detail,first,second]=settings[i]!;
  box(c,1280,30,320,843,line);
  box(c,1283,31,317,244,'#28282b');box(c,1283,31,317,30,bar);
  glyph(c,'scene',1302,46);ui(c,'▾',1315,46);
  glyph(c,'folder',1342,46);ui(c,'▾',1356,46);
  box(c,1381,36,129,20,'#1b1c1f',4);glyph(c,'lens',1393,46,fg,.78);
  ui(c,'Search',1408,46,'left','#9d9da1');glyph(c,'add',1578,46);
  ui(c,'Scene Collection',1315,74);glyph(c,'scene',1299,74);
  const parts=[i===5?'OKACHI DOMINO CLUB':'Collection','Camera',title!,surfaceNames[i]!,mod!,'Light','Point.001','World'];
  const shape=['folder','camera','cube','ball','mod','sun','sun','scene'] as const;
  for(let j=0;j<parts.length;j++){
    const y=96+j*22;
    if(j%2)box(c,1284,y-11,316,22,'#ffffff06');
    if(j===2)box(c,1284,y-11,316,22,'#345880');
    const x=j===0?1302:j===3||j===4?1334:1318;
    box(c,x-6,y-12,1,22,'#ffffff18');
    ui(c,j===0||j===2?'▾':'▸',x,y);
    glyph(c,shape[j]!,x+18,y,j===4?'#6aaff8':j===3?'#fd8b94':orange,.85);
    ui(c,parts[j]!,x+32,y,'left',j===2?'#ffbc6a':fg);
    glyph(c,'eye',1557,y,'#cdced1',.86);glyph(c,'render',1580,y,'#cdced1',.86);
  }
  box(c,1284,278,316,595,'#252629');box(c,1284,278,316,31,bar);
  glyph(c,'scene',1301,293);ui(c,'▾',1315,293);
  box(c,1380,283,130,20,'#1d1d20',4);glyph(c,'lens',1393,293,fg,.78);ui(c,'Search',1407,294,'left','#aaa');
  const icons=['render','screen','scene','sun','cube','mod','draw','timeline','target','mesh','ball'] as const;
  icons.forEach((icon,k)=>{
    const y=330+k*29;
    if(k===5)box(c,1287,y-13,28,26,'#45464b',4);
    glyph(c,icon,1301,y,k<4?fg:k===4?orange:k<9?'#83bafa':k===9?'#6ed4b0':'#f48286',.99);
  });
  box(c,1317,310,283,559,'#39393d');
  glyph(c,'cube',1336,329,orange);ui(c,title!,1351,329);
  glyph(c,'mod',1443,329,'#8dcaff',.85);ui(c,mod!,1458,329);
  box(c,1327,351,264,23,'#57575c',4);
  ui(c,'+   Add Modifier',1458,363,'center');
  box(c,1327,384,264,233,'#444448',5);box(c,1327,384,264,27,'#2c2c30',4);
  ui(c,'▾',1334,397);glyph(c,'mod',1352,397,'#83bcff',.8);ui(c,mod!,1367,397);
  box(c,1500,387,46,21,'#42648c',4);glyph(c,'screen',1511,397,fg,.82);glyph(c,'render',1535,397,fg,.82);
  ui(c,'▾    ×',1553,397);
  const nums=[amount(i,p),(.18+.28*Math.sin(b*.42)).toFixed(3),'3',i===0?'Z':'Y'];
  [value!,other!,detail!,'Axis'].forEach((s,k)=>{
    const y=433+26*k;
    ui(c,s,1435,y,'right');box(c,1444,y-11,136,22,'#292a2e',4);
    if(!k)box(c,1444,y-11,136*p,22,blue,3);
    ui(c,nums[k]!,1512,y,'center');
  });
  [first!,second!].forEach((t,k)=>{
    const y=546+k*24;
    box(c,1444,y-7,14,14,blue,3);
    ui(c,'✓',1451,y,'center');ui(c,t,1466,y);
  });
  ui(c,'▸     Influence',1338,601);
  for(const [k,t] of ['Vertex Groups','Normals','Geometry','Texture Space','Custom Properties'].entries()){
    box(c,1327,626+k*30,264,27,'#303135',4);ui(c,'▸     '+t,1338,640+k*30);
  }
  if(b<6||b>13){
    c.save();c.translate(1448+124*p,433+3*Math.sin(b*3));c.scale(.58,.58);cursor(c,0,0,b<5||b>14);c.restore();
  }
}
function timeline(c:C,b:number){
  const x=57+1188*b/16;
  box(c,0,750,1280,122,'#25262a');box(c,0,750,1280,30,bar);
  glyph(c,'timeline',17,765);
  ui(c,'▾      Playback    Keying    View    Marker',32,765);
  ui(c,'|◀     ◀       II       ▶     ▶|',566,765);
  for(const [j,t] of [String(1+Math.floor(b*22.5)),'Start     1','End    360'].entries()){
    box(c,999+j*92,755,89,20,'#48484d',4);ui(c,t,1044+j*92,765,'center');
  }
  for(let k=0;k<64;k++){
    const l=57+1188*k/64;
    if(k%4===0){
      if(k%16<8)box(c,l,805,74,66,'#ffffff07');
      ui(c,String(Math.round(k*5.625)),l,793,'center','#acadb0',11);
    }
    box(c,l,805,1,64,k%4?'#18181b':'#101011');
    if(k%4===0){
      c.save();c.translate(l,824+k%8*5);c.rotate(Math.PI/4);box(c,-4,-4,8,8,k%16?fg:orange);c.restore();
    }
  }
  box(c,x,795,1.6,77,'#59a0fa');box(c,x-17,783,35,21,blue,4);
  ui(c,String(1+Math.floor(b*22.5)),x,794,'center');
}
function chrome(c:C,i:number,b:number,p:number){
  box(c,0,0,1600,31,'#18191b');
  glyph(c,'cube',17,15,orange);
  ui(c,'File    Edit    Render    Window    Help',38,16);
  box(c,275,4,67,27,bar,4);
  ui(c,'Layout',309,18,'center');
  ui(c,'Modeling      Sculpting      UV Editing      Texture Paint      Shading      Animation      Rendering      Compositing      Geometry Nodes      Scripting     +',353,18);
  for(const [k,name] of ['Scene','ViewLayer'].entries()){
    const x=1266+k*162;
    box(c,x,5,155,21,bar,4);glyph(c,k?'screen':'scene',x+14,16,fg,.84);ui(c,name,x+30,16);ui(c,'▾    ×',x+116,16);
  }
  box(c,0,31,width,32,bar);glyph(c,'cube',18,47);
  box(c,41,36,119,22,'#242529',4);ui(c,'Object Mode         ▾',52,47);
  ui(c,'View     Select     Add     Object',176,47);
  glyph(c,'move',568,47,fg,.76);ui(c,'Global   ▾',584,47);
  glyph(c,'target',661,47,fg,.68);ui(c,'▾',675,47);glyph(c,'rotate',702,47,fg,.77);
  box(c,1125,36,24,22,blue,4);glyph(c,'eye',1137,47);ui(c,'▾',1156,47);
  for(let k=0;k<4;k++){
    const x=1190+k*22;
    if(k===3)box(c,x-11,36,22,22,blue,4);
    if(k===1)dot(c,x,47,7,fg);else glyph(c,k===0?'mesh':k===2?'ball':'sun',x,47,fg,.87);
  }
  ui(c,'User Perspective',62,83);
  ui(c,'('+Math.floor(b*22.5+1)+') Collection | '+settings[i]![0],62,101);
  const tools=['select','target','move','rotate','scale','draw','ruler','add'] as const;
  tools.forEach((key,k)=>{
    const y=76+k*37+(k>1?8:0)+(k>4?8:0);
    box(c,9,y,36,35,k===2?blue:'#222328e3',4);
    glyph(c,key,27,y+17,k===5?'#8ecbff':fg,1.05);
  });
  gizmo(c,i);
  for(const [k,key] of (['search','move','camera','screen'] as const).entries()){
    dot(c,1257,206+k*32,14,'#10101596');glyph(c,key,1257,206+k*32,fg,.91);
  }
  timeline(c,b);panels(c,i,b,p);
  box(c,0,873,1600,27,'#1d1e20');
  ui(c,'Select       •       Rotate View       •       Object Context Menu       |       Shift     Extend Selection',14,887,'left','#c3c4c8',11);
  ui(c,'Scene Collection   |   '+settings[i]![0]+'      |      '+settings[i]![1],1576,887,'right',fg,11);
}

export function drawSculpture(c:C,lamp:boolean,b:number,a:RenderInput):void {
  c.save();
  c.beginPath();c.rect(0,0,width,height);c.clip();
  viewport(c,lamp?7:6,(b%16+16)%16,a);
  c.restore();
}
export function blender(c:C,i:number,b:number,a:RenderInput):void {
  c.save();
  try {
    const longBeat=b;
    b=i>=8?b/4:(b%16+16)%16;
    const p=i>=8?.5-.46*Math.cos(b*Math.PI/2):progress(i,b);
    const dive=ramp(b,5.5,8.4)-ramp(b,12,14.5);
    box(c,0,0,1600,900,line);
    c.beginPath();c.rect(0,0,1600,900);c.clip();
    c.translate(800,450);
    c.scale(1+.32*dive,1+.32*dive);
    c.translate(-800+160*dive,-450+44*dive);
    c.save();c.translate(0,63);
    c.beginPath();c.rect(0,0,width,height);c.clip();
    viewport(c,i,i>=8?longBeat:b,a);
    applyArtwork(c,0,0,width,height);
    c.restore();
    if (dive<1) {
      c.globalAlpha=1-ramp(dive,.3,.96);
      chrome(c,i,b,p);
    }
  } finally { c.restore(); }
}
