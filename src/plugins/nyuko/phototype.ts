import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GlContext } from '../../gl/context';
import type { RenderInput } from '../../types';
import { ramp, TAU, type C } from './print-tools';
import { cols, rows, pitch, exposure } from './negative';
import { phototypeBody } from './phototype-body';
import { optics } from './phototype-optics';
import { lightTable } from './light-table';
import { applyArtwork } from './artwork';
import { developerTray } from './developer-tray';

function machine(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,16/9,.03,75);
  scene.background=new T.Color(0x080809);
  scene.fog=new T.FogExp2(0x100e10,.025);
  scene.environmentIntensity=.32;
  const {carriage,wheel,panel}=phototypeBody(scene);
  const light=optics(scene);
  const key=new T.DirectionalLight(0xffdfad,2.06);
  key.position.set(-5.8,8,4);key.castShadow=true;
  key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{left:-9,right:9,bottom:-8,top:8,near:.3,far:26});
  key.shadow.normalBias=.008;key.shadow.bias=-.00013;
  const edge=new T.DirectionalLight(0xa7dbff,1.68);
  edge.position.set(6,4,-5);
  const lamp=new T.PointLight(0xffc187,7,8);
  lamp.position.set(5,2.7,3);
  scene.add(key,edge,lamp,new T.HemisphereLight(0xf5e1c0,0x99a5b2,.27));
  const aim=(x:number,y:number,z:number,tx:number,ty:number,tz:number,fov:number,roll=0)=>{
    camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);
    camera.rotateZ(roll);camera.fov=fov;camera.updateProjectionMatrix();
  };
  return {scene,camera,update(b:number,a:RenderInput,variant=0){
    const {x,y,advance,flash}=exposure(b);
    carriage.position.set(((cols-1)*.5-x)*pitch,0,((rows-1)*.5-y)*pitch);
    const stop=variant?Math.min(12,Math.floor(b)+ramp(b%1,.52,.94)):0;
    wheel.rotation.y=TAU/6*stop;
    panel.update(b,flash,advance,stop);
    light(b,variant,a.bass,a.high);
    const t=b%4/4, curve=ramp(t,0,1),push=a.bass*.09;
    if(b>=12){
      const wide=ramp(b,12,13.64);
      aim(1.52-1.87*wide,3.86+.47*wide,6.3+4.78*wide,-1.64+1.46*wide,3.86-.99*wide,1,22+10*wide);
    }else if(!variant){
      if(b<4)aim(7.4-5.68*t,6.68-2.49*curve,13.26-2.7*curve,.88,1.74,.43,33-2.65*curve);
      else if(b<8)aim(-.264+.63*t,.785+.08*curve,1.01-.436*curve,0,.14,0,51-7*curve-4*push,-.12+.21*t);
      else aim(4.66-3.27*t,1.06+1.43*t,3.53+.67*t,-.34,1.47+.39*t,0,37-3*curve,.12-.23*t);
    }else{
      if(b<4)aim(-2.28+2.49*t,.34,1.88-.21*curve,-.83,1.37,.07,49-6*curve,.19-.4*t);
      else if(b<6)aim(7.95-1.26*t,3.14+.12*t,2.05,6.92,.24,-.21+2.11*t,34-12*t,.08-.39*t);
      else if(b<8)aim(3.75-3.8*(t-.5),1.77+.49*t,2.39,-.12,2.55,0,42-8*curve,.18-.36*t);
      else aim(-2.1+2.76*t,3.21+.85*t,5.03+.21*curve,-.88,3.61,1,29-9*curve,-.1+.12*t);
    }
  }};
}

type Proof=(c:C,b:number,a:RenderInput)=>void;
function press(){
  const gl=GlContext.get(),{renderer}=gl;
  const env=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
  const studio=pmrem.fromScene(env,.055);
  pmrem.dispose();env.dispose();
  const previousColor=new T.Color();
  let bench:ReturnType<typeof machine>|undefined,tray:ReturnType<typeof developerTray>|undefined;
  let table:ReturnType<typeof lightTable>|undefined;
  return (c:C,i:number,b:number,a:RenderInput,proof?:Proof)=>{
    const shot=proof?(table??=lightTable()):i===2?(tray??=developerTray()):(bench??=machine());
    shot.scene.environment=studio.texture;
    if(i>=2)shot.scene.environmentIntensity=.25;
    if(proof&&table){
      const sheet=table.canvas.getContext('2d')!;
      sheet.save();
      try{proof(sheet,b,a)}finally{sheet.restore()}
      applyArtwork(sheet,0,0,1600,900,c);
    }
    shot.update(b,a,i);
    gl.ensureSize(2134,1200);
    const target=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
    const shadow=renderer.shadowMap.enabled,mode=renderer.shadowMap.type;
    const tone=renderer.toneMapping,exposure=renderer.toneMappingExposure;
    renderer.getClearColor(previousColor);
    try{
      renderer.setRenderTarget(null);
      renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
      renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
      renderer.render(shot.scene,shot.camera);
      c.drawImage(gl.canvas,0,0,1600,900);
      const shade=c.createRadialGradient(800,424,259,800,424,939);
      shade.addColorStop(0,'#07031700');
      shade.addColorStop(1,'#0301088a');
      c.fillStyle=shade;c.fillRect(0,0,1600,900);
      if(!proof)applyArtwork(c,0,0,1600,900);
    }finally{
      renderer.setRenderTarget(target);renderer.setClearColor(previousColor,alpha);
      renderer.shadowMap.enabled=shadow;renderer.shadowMap.type=mode;
      renderer.toneMapping=tone;renderer.toneMappingExposure=exposure;
    }
  };
}
let print:ReturnType<typeof press>|undefined;
export function phototype(c:C,i:number,b:number,a:RenderInput,proof?:Proof){
  (print??=press())(c,i,b,a,proof);
}
