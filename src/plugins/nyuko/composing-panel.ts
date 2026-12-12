import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Finish=T.MeshStandardMaterial;
type Profile=[number,number][];
const tau=2*Math.PI;

function engraving(width:number,height:number,paint:(d:CanvasRenderingContext2D)=>void) {
  const sheet=document.createElement('canvas');
  sheet.width=width;sheet.height=height;
  const d=sheet.getContext('2d')!;
  d.textAlign='center';d.textBaseline='middle';
  paint(d);
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// Batch each rigid assembly separately so the two spindles and key can travel.
function assembly() {
  const parts=new Map<Finish,T.BufferGeometry[]>();
  function add(m:Finish,g:T.BufferGeometry,x:number,y:number,z:number) {
    if(!parts.has(m))parts.set(m,[]);
    parts.get(m)!.push((g.index?g.toNonIndexed():g).translate(x,y,z));
  }
  return {
    add,
    block(m:Finish,x:number,y:number,z:number,w:number,h:number,d:number,r=0,angle=0) {
      const g=r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d);
      add(m,g.rotateY(angle),x,y,z);
    },
    turn(m:Finish,x:number,z:number,profile:Profile,segments=64) {
      add(m,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments),x,0,z);
    },
    build() {
      const group=new T.Group();
      for(const [material,gs] of parts){
        const mesh=new T.Mesh(mergeGeometries(gs),material);
        mesh.castShadow=mesh.receiveShadow=true;
        group.add(mesh);
      }
      return group;
    },
  };
}

function scaleRing(values:number[],steps:number) {
  const map=engraving(768,768,d=>{
    d.fillStyle='#171b1c';d.fillRect(0,0,768,768);
    d.translate(384,384);
    d.font='bold 39px "Helvetica Neue",sans-serif';
    for(let i=0;i<values.length*steps;i++) {
      const major=i%steps===0;
      d.fillStyle=i===0?'#ff6c32':'#f7e9c5';
      d.fillRect(major?-3:-1.5,-380,major?6:3,major?39:i%2?16:24);
      if(major)d.fillText(String(values[i/steps]),0,-311);
      d.rotate(tau/(values.length*steps));
    }
    // Shadow of the finger wheel on the recessed dial.
    const shadow=d.createRadialGradient(0,0,255,0,0,310);
    shadow.addColorStop(0,'#020303ed');shadow.addColorStop(1,'#0000');
    d.fillStyle=shadow;d.fillRect(-384,-384,768,768);
  });
  return new T.MeshStandardMaterial({map,roughness:.39,metalness:.16});
}

export function composingPanel(objectives=false){
  const mat=(color:number,metalness:number,roughness:number)=>
    new T.MeshStandardMaterial({color,metalness,roughness});
  const steel=mat(0xd3d2c9,.87,.27),brass=mat(0xc68b4e,.81,.3);
  const cast=mat(0x263b3d,.36,.47),black=mat(0x141518,.08,.26);
  const ink=mat(0x060708,.05,.64),ivory=mat(0xe9dab6,.05,.32);
  const red=mat(0xa81006,.05,.23),pilot=mat(0xe45611,.12,.21);
  pilot.emissive.setHex(0xff6208);
  const base=assembly();
  base.block(ink,0,.044,0,2.13,.088,5.14,.042);
  base.block(cast,0,.116,0,2.16,.154,5.2,.065);
  const face=engraving(768,1920,d=>{
    d.fillStyle='#293e3e';d.fillRect(0,0,768,1920);
    d.translate(384,960);d.scale(384,384);
    for(const z of [-.89,.74]){
      const shadow=d.createRadialGradient(0,z,.695,0,z,.82);
      shadow.addColorStop(0,'#010303');shadow.addColorStop(1,'#02040400');
      d.fillStyle=shadow;d.fillRect(-.82,z-.82,1.64,1.64);
    }
    d.fillStyle='#d4cbad';d.scale(1/384,1/384);
    d.font='500 38px "Hiragino Kaku Gothic ProN",sans-serif';
    for(const [s,x,z] of [[objectives?'レンズ':'級 数',-.74,-1.45],['送 り',-.77,.15],['露 光',.54,2.26]] as const)
      d.fillText(s,x*384,z*384);
    d.font='bold 38px Helvetica,sans-serif';
    d.fillText(objectives?'No.':'Q',305,-128);d.fillText('H',305,485);
    d.fillRect(-348,564,160,2);d.fillRect(188,564,160,2);
  });
  base.add(new T.MeshStandardMaterial({map:face,roughness:.54,metalness:.26}),
    new T.PlaneGeometry(2,5).rotateX(-Math.PI/2),0,.194,0);
  function screw(x:number,y:number,z:number) {
    base.turn(ink,x,z,[[.068,y],[.068,y+.006],[0,y+.006]],20);
    base.turn(steel,x,z,[[.058,y],[.058,y+.014],[.05,y+.022],[0,y+.022]],24);
    base.block(ink,x,y+.022,z,.092,.003,.012,0,x*17+z*9);
  }
  for(const x of [-.91,.91])for(const z of [-2.4,-.08,2.4])screw(x,.194,z);

  function wheel(z:number,values:number[],steps:number) {
    base.turn(steel,0,z,[[.747,.194],[.747,.226],[.725,.251],[.689,.251],[.687,.237],[0,.237]]);
    base.add(scaleRing(values,steps),new T.CircleGeometry(.687,96).rotateX(-Math.PI/2),0,.24,z);
    const spindle=assembly();
    spindle.turn(brass,0,0,[[.485,.243],[.486,.279],[.47,.29],[0,.29]]);
    spindle.turn(black,0,0,[[.438,.288],[.438,.312],[.449,.322],[.449,.515],
      [.444,.534],[.424,.546],[.363,.55],[.358,.544],[.354,.544],[.351,.55],
      [.32,.55],[.305,.538],[.297,.519],[0,.519]]);
    // Straight knurl cut into the circumference. Flat facets break up the reflection.
    const grip=new T.CylinderGeometry(.466,.466,.186,144,1,true);
    const pos=grip.attributes.position!;
    for(let i=0;i<pos.count;i++)if((i%145)%2)pos.setXYZ(i,pos.getX(i)*.96,pos.getY(i),pos.getZ(i)*.96);
    const teeth=grip.toNonIndexed();teeth.computeVertexNormals();
    spindle.add(black,teeth,0,.416,0);
    spindle.turn(steel,0,0,[[.295,.516],[.295,.546],[.282,.558],[.258,.558],[.252,.548],[0,.548]]);
    spindle.turn(z<0?black:ivory,0,0,[[.246,.545],[.246,.554],[.234,.567],[.196,.578],[0,.586]]);
    spindle.block(ivory,0,.55,-.39,.032,.006,.117);
    spindle.block(ivory,0,.418,-.467,.032,.18,.003);
    return spindle.build().translateZ(z);
  }
  const size=objectives?wheel(-.89,[1,2,3,4,5,6],10):
    wheel(-.89,[7,8,9,10,11,12,13,14,16,18,20,24,28,32,36,40,44,50,56,62],3);
  const feed=wheel(.74,[0,2,4,6,8,10,12,14,16,18,20,22],8);

  // Mechanical register. Only the arc between the two lips of the window is visible.
  const rz=-2.03;
  base.block(steel,0,.241,rz,1.58,.095,.59,.04);
  base.block(ink,0,.29,rz,1.53,.066,.54,.031);
  for(const x of [-.64,.64])screw(x,.323,rz);
  for(const s of [-1,1])base.block(black,0,.343,rz+s*.183,1.02,.08,.112,.016);
  const register=engraving(224,2048,d=>{
    d.fillStyle='#121213';d.fillRect(0,0,224,2048);
    d.fillStyle='#f6efd9';d.font='bold 178px "Helvetica Neue",sans-serif';
    for(let i=0;i<10;i++)d.fillText(String(i),112,(i+.5)*204.8);
  });
  const drums=Array.from({length:4},(_,i)=>{
    const map=register.clone();map.wrapT=T.RepeatWrapping;
    const surface=new T.CylinderGeometry(.38,.38,.217,24,1,true,1.5*Math.PI-.35,.7);
    const uv=surface.attributes.uv!;
    for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getY(k),.95-(uv.getX(k)-.5)*.7/tau);
    base.add(new T.MeshStandardMaterial({map,roughness:.43}),surface.rotateZ(-Math.PI/2),(i-1.5)*.235,0,rz);
    return map;
  });

  const key=assembly(),x=-.34,z=1.94;
  base.turn(steel,x,z,[[.466,.194],[.466,.25],[.42,.314],[.36,.314],[.343,.29],[0,.29]]);
  base.turn(ink,x,z,[[.347,.286],[.347,.331],[.32,.336],[0,.336]]);
  key.turn(red,x,z,[[.282,.329],[.282,.498],[.269,.532],[.243,.55],[.193,.549],[.13,.54],[0,.532]]);
  base.turn(brass,.54,z,[[.168,.194],[.168,.258],[.14,.283],[0,.283]],40);
  base.turn(pilot,.54,z,[[.125,.278],[.125,.312],[.11,.359],[.07,.383],[0,.395]],40);
  const shutter=key.build(),object=base.build();
  object.add(size,feed,shutter);
  return {object,update(beat:number,flash:number,advance:number,objective?:number){
    const kick=flash*Math.sin(tau*beat)*.012;
    // The spring detent snaps into the next position between exposures.
    const step=(from:number)=>T.MathUtils.smoothstep(beat,from+.52,from+.91);
    const grade=8+2*(step(2)+step(6)-step(10)-step(14));
    size.rotation.y=objective==null?-grade*tau/20+kick:-objective*tau/6;
    feed.rotation.y=-advance*tau/24-kick;
    shutter.position.y=-.126*flash;
    pilot.emissiveIntensity=.15+flash*3.2;
    for(const [i,map] of drums.entries()){
      const period=10**(3-i);
      const count=Math.floor(advance/period);
      map.offset.y=-(count+Math.max(0,advance%period-period+1))*.1;
    }
  }};
}
