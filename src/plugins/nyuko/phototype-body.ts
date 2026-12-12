import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { composingPanel } from './composing-panel';
import { cols, rows, pitch, negative } from './negative';
import { mincho, TAU, type C } from './print-tools';

export function surface(w:number,h:number,paint:(c:C)=>void){
  const cv=document.createElement('canvas');
  cv.width=w;cv.height=h;
  const c=cv.getContext('2d')!;
  c.textAlign='center';c.textBaseline='middle';
  paint(c);
  const map=new T.CanvasTexture(cv);
  map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
  return map;
}

function finish(color:number,metalness:number,roughness:number,extra:T.MeshStandardMaterialParameters={}){
  return new T.MeshStandardMaterial({color,metalness,roughness,...extra});
}
function finishes(){
  const stipple=surface(256,256,c=>{
    let seed=932;
    const noise=c.createImageData(256,256);
    for(let i=0;i<noise.data.length;i+=4){
      seed=(1664525*seed+1013904223)>>>0;
      noise.data[i]=noise.data[i+1]=noise.data[i+2]=seed>>>24;
      noise.data[i+3]=255;
    }
    c.putImageData(noise,0,0);
  });
  stipple.wrapS=stipple.wrapT=T.RepeatWrapping;
  stipple.repeat.set(6,4);
  return {
    enamel:finish(0x344643,.42,.39,{bumpMap:stipple,bumpScale:.006}),
    graphite:finish(0x18191b,.6,.36,{bumpMap:stipple,bumpScale:.003}),
    silver:finish(0xcdd1d1,.88,.22),chrome:finish(0xe5e4dd,.96,.12),
    brass:finish(0xc3944e,.84,.28),rubber:finish(0x0c0d10,.09,.61),
    ivory:finish(0xe5d6ae,.2,.46),red:finish(0xb52e0e,.1,.26),
    blue:new T.MeshPhysicalMaterial({color:0x102336,metalness:.42,roughness:.11,iridescence:.91,clearcoat:1}),
  };
}

// Merge once per finish, separately for every part that can move.
export function casting(){
  const parts=new Map<T.Material,T.BufferGeometry[]>();
  const put=(m:T.Material,g:T.BufferGeometry,x:number,y:number,z:number)=>{
    if(!parts.has(m))parts.set(m,[]);
    parts.get(m)!.push((g.index?g.toNonIndexed():g).translate(x,y,z));
  };
  const box=(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=0,angle=0)=>
    put(m,(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d)).rotateY(angle),x,y,z);
  const turn=(m:T.Material,x:number,y:number,z:number,points:[number,number][],n=64)=>
    put(m,new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),n),x,y,z);
  const cylinder=(m:T.Material,x:number,y:number,z:number,r:number,h:number,axis='y')=>{
    const g=new T.CylinderGeometry(r,r,h,r>.18?64:24);
    if(axis==='x')g.rotateZ(Math.PI/2);
    if(axis==='z')g.rotateX(Math.PI/2);
    put(m,g,x,y,z);
  };
  const screw=(x:number,y:number,z:number,r=.048,axis='y')=>{
    cylinder(silver,x,y,z,r,r*.34,axis);
    const a=13*x+72*z;
    const slot=new T.BoxGeometry(r*1.6,r*.025,r*.23).rotateY(a);
    if(axis==='z')slot.rotateX(Math.PI/2);
    put(rubber,slot,x,y+(axis==='y'?r*.18:0),z+(axis==='z'?r*.18:0));
  };
  function build(){
    const group=new T.Group();
    for(const [m,geometries] of parts){
      const mesh=new T.Mesh(mergeGeometries(geometries),m);
      mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
    }
    return group;
  }
  const {silver,rubber}=all();
  return {put,box,cylinder,turn,screw,build};
}
let materials:ReturnType<typeof finishes>;
export function all(){return materials??=finishes()}

export function scale(w:number,steps:number,front=false){
  const map=surface(3072,96,c=>{
    c.fillStyle=front?'#272727':'#c1bca9';c.fillRect(0,0,3072,96);
    c.fillStyle=front?'#f7e5ce':'#161516';c.font='500 35px Helvetica';
    for(let i=0;i<=steps;i++){
      const x=30+i*3012/steps;
      c.fillRect(x,0,i%10?2:4,i%10===0?41:i%5?18:29);
      if(i%10===0)c.fillText(String(i/10),x,68);
    }
  });
  const geo=new T.PlaneGeometry(w,.24);
  if(!front)geo.rotateX(-Math.PI/2);
  return {geo,m:finish(0xffffff,.32,.45,{map})};
}

// Rotor with six through-bores. A stepped retaining collar, the iris and
// a coated front element sit at either end of each barrel.
function rotor(r:number){
  const disc=new T.Shape();
  disc.absarc(0,0,1.75,0,TAU,false);
  for(let i=0;i<6;i++){
    const a=TAU*i/6,hole=new T.Path();
    hole.absarc(r*Math.cos(a),-r*Math.sin(a),.329,0,TAU,true);
    disc.holes.push(hole);
  }
  return new T.ExtrudeGeometry(disc,{depth:.21,bevelThickness:.034,bevelSize:.027,
    bevelSegments:2,curveSegments:36}).translate(0,0,-.105).rotateX(-Math.PI/2);
}
function objective(number:number){
  const map=surface(512,512,c=>{
    c.translate(256,256);
    const coat=c.createRadialGradient(-66,-125,1,0,0,221);
    for(const [i,color] of ['#bd9eaa','#1a6378','#1f3048','#4e2255','#10483c','#060b10'].entries())
      coat.addColorStop(i/5,color);
    c.fillStyle=coat;c.fillRect(-256,-256,512,512);
    for(let j=0;j<10;j++){
      c.rotate(TAU/10);
      c.fillStyle='#08090f89';c.strokeStyle='#9e98a050';c.lineWidth=1.5;
      c.beginPath();c.moveTo(0,-101);c.lineTo(71,-211);
      c.bezierCurveTo(16,-206,-154,-178,-177,-104);c.lineTo(-61,-82);
      c.closePath();c.fill();c.stroke();
    }
    c.fillStyle='#090b19';c.beginPath();c.arc(0,0,90,0,TAU);c.fill();
    for(const r of [95,142,181,190,208,239,247]){
      c.strokeStyle=r===208?'#a5875d':'#8aa6bc70';c.lineWidth=r===208?3:1.8;
      c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
    }
    c.fillStyle='#bbe4ff91';c.beginPath();c.ellipse(-78,-73,71,10,-.74,0,TAU);c.fill();
    c.fillStyle='#d6b870ab';c.beginPath();c.ellipse(76,72,21,17,0,0,TAU);c.fill();
    c.font='500 19px Helvetica';c.fillStyle='#ffebbb';
    const text='MINAMIMON  ·  '+['1 : 1','C  62','C  43','F  58','F  42','C  82'][number]+'    1 : 2.8    f = 75 mm       № 320'+number+'      ';
    for(let j=0;j<text.length;j++){c.fillText(text[j]!,0,-224);c.rotate(TAU/text.length)}
  });
  return finish(0xffffff,.24,.26,{map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.36});
}
export const mirrorY=3.95, filmZ=1.33, lensY=1.57, wheelRadius=1.26;
export function phototypeBody(scene:T.Scene){
  const {enamel,graphite,silver,chrome,brass,rubber,ivory,red,blue}=all();
  const s=casting(), panel=composingPanel(true);
  // A heavy two-piece plinth sits on four isolating feet.
  s.box(rubber,.76,-1.41,0,60,.35,47,.1);
  s.box(graphite,.76,-.8,0,14.8,.61,8.64,.24);
  s.box(silver,.76,-.53,0,14.58,.11,8.55,.05);
  s.box(enamel,.76,-.37,0,14.78,.3,8.65,.12);
  s.box(rubber,.1,-.203,0,11.94,.028,7.06);
  for(const sign of [-1,1]){
    const x=sign*5.55;
    for(const zz of [-3.42,3.42]){
      s.cylinder(rubber,x,-1.13,zz,.48,.26);
      s.cylinder(silver,x,-1.085,zz,.464,.09);
      s.box(graphite,x,-.03,zz,.95,.45,.63,.084);
      s.screw(x,.199,zz,.09);
    }
    s.cylinder(chrome,0,-.012,3.42*sign,.113,12.05,'x');
    s.cylinder(brass,0,.04,sign*3.74,.042,11.96,'x');
    s.box(silver,0,-.108,sign*3.94,12,.162,.32,.024);
    const gauge=scale(11.91,170);s.put(gauge.m,gauge.geo,0,-.026,sign*3.94);
    s.box(graphite,x,-.11,-1.91,1.24,.34,1.72,.09);
    // Polished uprights and clamping collars support the dark slide.
    for(const z of [-2.35,-1.48]){
      s.cylinder(chrome,x,2.39,z,.166,4.92);
      s.turn(enamel,x,0,z,[[.36,0],[.36,.22],[.32,.26],[.23,.29],[.22,.77],[.18,.8]],32);
      for(const y of [.68,2.47,3.62,4.72])s.cylinder(brass,x,y,z,.205,.112);
    }
    s.box(enamel,x,3.93,-.41,1.06,1.59,4.48,.16);
    s.box(graphite,x,3.91,1.78,.92,1.48,.13,.044);
    for(const y of [3.3,4.5])s.screw(x,y,1.86,.076,'z');
    s.cylinder(silver,x,3.92,1.89,.345,.1,'z');
    s.cylinder(rubber,x,3.92,1.98,.305,.16,'z');
    s.cylinder(brass,x,3.92,2.077,.181,.048,'z');
    for(let j=0;j<9;j++)s.box(rubber,x,3.43+.118*j,-2.653,.66,.034,.022,.008);
    // The fold mirror and the objective bridge are open to the camera.
    s.box(graphite,0,mirrorY+sign*.63,filmZ,10.3,.32,.54,.05);
    s.box(chrome,0,mirrorY+sign*.49,filmZ+.13,10.23,.033,.11,.012);
    s.cylinder(silver,0,mirrorY+sign*.83,filmZ-.2,.058,10.35,'x');
    for(const p of [-4.78,4.78])s.screw(p,mirrorY+sign*.63,filmZ+.277,.061,'z');
  }
  s.box(enamel,0,4.76,-.28,11.68,.36,3.93,.13);
  s.box(graphite,0,3.62,-2.52,10.32,2.12,.25,.067);
  const ruler=scale(9.28,140,true);s.put(ruler.m,ruler.geo,0,3.31,filmZ+.274);
  const badge=surface(2048,120,c=>{
    c.fillStyle='#161718';c.fillRect(0,0,2048,120);
    c.fillStyle='#f5e3c2';c.font='600 72px '+mincho;
    c.fillText('南  門  光  学',320,64);c.font='500 51px Helvetica';
    c.fillText('P H O T O C O M P O S E R      •      M  –  1 3',1338,64);
  });
  s.put(finish(0xffffff,.29,.38,{map:badge}),new T.PlaneGeometry(4.12,.246),0,4.58,filmZ+.275);
  // Plane normal is (0,1,-1) / sqrt(2). A vertical ray leaves along +Z.
  s.put(silver,new T.BoxGeometry(1.3,.075,1.8).rotateX(-Math.PI/4),0,mirrorY+.048,-.048);
  s.put(blue,new T.PlaneGeometry(1.24,1.74).rotateX(Math.PI/4),0,mirrorY,0);
  s.box(enamel,-2.44,lensY-.01,-2.15,6.79,.54,.72,.12);
  s.box(graphite,-wheelRadius,lensY,-1.05,.82,.31,2.36,.08);
  s.box(enamel,-wheelRadius,lensY-.27,-1.04,.78,.17,2.3,.06);
  for(let j=0;j<19;j++)s.box(rubber,-4.45+.133*j,1.574,-1.782,.071,.299,.013);
  // Loupe over the movable glass. Three sections in the profile catch a fine highlight.
  s.turn(graphite,0,0,0,[[.32,.084],[.411,.084],[.435,.113],[.435,.162],[.404,.177],[.32,.177],[.32,.084]]);
  s.turn(brass,0,0,0,[[.324,.126],[.383,.164],[.383,.187],[.329,.194],[.315,.177],[.324,.126]]);
  for(const sign of [-1,1]){
    s.box(silver,0,.117,sign*1.95,.112,.059,3.13,.019);
    s.box(graphite,0,.129,sign*3.48,.36,.19,.4,.043);
    s.screw(0,.233,sign*3.48,.079);
    s.screw(0,.193,sign*.397,.038);
  }
  for(let i=0;i<64;i++){
    const a=TAU*i/64;
    s.box(i%16?rubber:red,.359*Math.sin(a),.191,.359*Math.cos(a),.007,.006,i%4?.022:.046,0,a);
  }
  panel.object.position.set(6.94,-.18,.825);
  scene.add(s.build(),panel.object);
  const plate=casting(),w=cols*pitch,h=rows*pitch;
  plate.box(graphite,0,-.084,0,w+.49,.15,h+.47,.056);
  const map=surface(cols*96,rows*96,c=>negative(c,96));
  plate.put(finish(0xffffff,.22,.27,{map,emissiveMap:map,emissive:0xc8c7bc,emissiveIntensity:.23}),
    new T.PlaneGeometry(w,h).rotateX(-Math.PI/2),0,0,0);
  for(const sign of [-1,1]){
    plate.box(silver,0,-.014,sign*(h/2+.097),w+.44,.096,.194,.022);
    plate.box(brass,0,.026,sign*(h/2+.097),w+.4,.02,.021);
    const x=sign*(w/2+.135);
    plate.box(silver,x,-.022,0,.249,.132,h,.022);
    plate.cylinder(chrome,x+.185*sign,-.045,0,.079,h+.482,'z');
    for(const z of [-h/2+.2,0,h/2-.2])plate.screw(x,.044,z,.064);
    plate.box(enamel,x,-.005,0,.467,.169,.97,.044);
    plate.cylinder(silver,x,.075,0,.185,.06);
    plate.cylinder(rubber,x,.21,0,.148,.242);
    plate.cylinder(rubber,x,.334,0,.226,.11);
    plate.cylinder(silver,x,.393,0,.125,.02);
  }
  const carriage=plate.build();scene.add(carriage);
  const t=casting(),radius=wheelRadius;
  t.put(graphite,rotor(radius),0,0,0);
  t.turn(silver,0,0,0,[[1.772,-.05],[1.794,-.044],[1.794,.044],[1.772,.05]],96);
  t.cylinder(chrome,0,0,0,.52,.412);
  t.cylinder(graphite,0,0,0,.44,.492);
  t.cylinder(brass,0,0,0,.27,.542);
  for(let i=0;i<6;i++){
    const a=i*TAU/6,x=radius*Math.cos(a),z=radius*Math.sin(a);
    const length=[.52,.42,.604,.47,.57,.36][i]!;
    const glass=objective(i),top=length*.86;
    t.turn(graphite,x,0,z,[[.283,-length],[.296,-length-.025],[.357,-length-.025],[.375,-length],[.375,-.236],[.425,-.205],
      [.425,.192],[.389,.218],[.372,.244],[.372,top],[.346,top+.022],[.281,top+.022],[.281,-length]]);
    const pos=.77;
    t.screw(pos*Math.cos(a),.151,pos*Math.sin(a),.068);
    t.screw(pos*Math.cos(a),-.15,pos*Math.sin(a),.068);
    for(const sign of [-1,1]){
      const h=length*(sign===1?.86:1);
      t.cylinder(silver,x,sign*.2,z,.427,.05);
      t.cylinder(brass,x,sign*(h-.056),z,.383,.034);
      t.cylinder(chrome,x,sign*(h-.121),z,.382,.018);
      t.put(glass,new T.CircleGeometry(.288,64).rotateX(-sign*Math.PI/2),x,sign*(h+.006),z);
    }
    for(let j=0;j<48;j++){
      const theta=j*TAU/48;
      t.box(rubber,x+.374*Math.sin(theta),(top-length)/2,z+.374*Math.cos(theta),.02,top+length-.258,.022,0,theta);
    }
    t.box(i===0?red:ivory,1.787*Math.cos(a),0,1.787*Math.sin(a),.053,.116,.05,0,-a);
  }
  const wheel=t.build();wheel.position.set(-radius,lensY,0);scene.add(wheel);
  return {carriage,wheel,panel};
}
