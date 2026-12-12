import * as T from 'three';
import type { RenderInput } from '../../types';
import { all, casting, scale, surface } from './phototype-body';
import { composingPanel } from './composing-panel';
import { TAU, ramp } from './print-tools';

const {sin,cos,PI}=Math;

// Opaque masks stop at the edge of the 16:9 aperture. Only the moving light,
// the falloff under the frame and reflections in the cover glass cross the art.
function glass(){
  const canvas=document.createElement('canvas');
  canvas.width=1600;canvas.height=900;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  const position={value:0},intensity={value:1},color={value:new T.Color()};
  const material=new T.MeshBasicMaterial({map,toneMapped:false});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{scanX:position,scanLight:intensity,scanColor:color});
    shader.fragmentShader='uniform float scanX,scanLight; uniform vec3 scanColor;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        vec2 p=(vMapUv-.5)*vec2(16.,-9.);
        vec2 gap=vec2(8.,4.5)-abs(p);
        float d=min(gap.x,gap.y);
        float falloff=.965-.25*exp(-d*4.)-.19*exp(-d*26.);
        float tooth=fract(52.982*fract(dot(floor(vMapUv*vec2(1600.,900.)),vec2(.06711,.00584))));
        outgoingLight*=falloff*(1.+.045*(tooth-.5));
        // Intersect the reflected camera ray with the strip lights overhead.
        vec2 uv=p+(p-cameraPosition.xz)*6./cameraPosition.y;
        float tube=abs(uv.y-.195*uv.x+6.76);
        float gloss=.032*(1.-smoothstep(.037,.114,tube))+.009*exp(-tube*1.2);
        gloss*=1.-smoothstep(4.,6.,abs(uv.x-3.1));
        outgoingLight+=gloss*vec3(.8,.89,1.);
        float slit=abs(p.x-scanX);
        float spill=.018*exp(-slit*2.8)+.055*exp(-slit*17.);
        float core=.082*(1.-smoothstep(.008,.023,slit));
        float bloom=.62*exp(-6.*length(vec2(slit,gap.y)));
        outgoingLight+=scanColor*scanLight*(spill+core+bloom);
        #include <opaque_fragment>
      `);
  };
  const mesh=new T.Mesh(new T.PlaneGeometry(16,9).rotateX(-PI/2),material);
  return {canvas,mesh,map,position,intensity,color};
}

function frame(){
  const {enamel,graphite,brass,chrome,rubber,silver}=all();
  const s=casting(),car=casting();
  const lamp=new T.MeshStandardMaterial({color:0xffecbf,roughness:.2,emissive:0xffab35});
  s.box(rubber,0,-.93,0,31,.18,22);
  s.box(graphite,0,-.52,0,19.1,.58,11.55,.2);
  s.box(silver,0,-.265,0,19.01,.094,11.45,.04);
  s.box(enamel,0,-.14,0,19.08,.22,11.54,.09);
  s.box(rubber,0,-.018,0,16.16,.03,9.16);
  const ruler=scale(16.3,240);
  for(const d of [-1,1]){
    const rod=d===1?4.998:-4.873;
    s.box(graphite,d*8.055,.022,0,.111,.128,9.1,.022);
    s.box(chrome,d*8.094,.091,0,.012,.013,8.97);
    s.box(graphite,0,.053,d*4.597,16.04,.149,.192,.026);
    s.box(brass,0,.133,d*4.537,16,.018,.021);
    s.cylinder(chrome,0,.153,rod,.087,16.86,'x');
    s.cylinder(brass,0,.15,rod+.16*d,.037,16.9,'x');
    if(d===1){
      s.box(silver,0,.079,4.77,16.32,.103,.302,.03);
      s.put(ruler.m,ruler.geo,0,.132,4.76);
    }else{
      s.cylinder(silver,0,.167,-4.75,.067,16.8,'x');
      for(let i=-4;i<=4;i++){
        const x=i*1.8;
        s.cylinder(rubber,x,.17,-4.75,.112,1.37,'x');
        for(const edge of [-1,1]){
          s.cylinder(brass,x+edge*.66,.17,-4.75,.118,.029,'x');
          s.cylinder(graphite,x+edge*.551,.17,-4.75,.114,.044,'x');
        }
      }
    }
    for(const side of [-1,1]){
      const x=8.27*side;
      s.box(graphite,x,.144,4.85*d,.56,.36,.625,.07);
      s.screw(x,.327,4.82*d,.098);
      s.cylinder(silver,x+.3*side,.15,rod,.192,.12,'x');
    }
    s.box(enamel,8.53,.026,d*2.99,.766,.12,3.04,.049);
    for(let j=0;j<13;j++)s.box(rubber,8.53,.083,d*(2.79+.114*j),.532,.035,.052,.014);
    for(const h of [1.63,4.34])s.screw(8.53,.09,d*h,.061);
    s.turn(chrome,8.53,.085,2.15*d,[[.289,0],[.289,.07],[.24,.093],[0,.093]]);
    s.turn(graphite,8.53,.161,2.15*d,[[.23,0],[.23,.183],[.193,.206],[0,.206]]);
    for(let j=0;j<32;j++){
      const phi=TAU*j/32;
      s.box(rubber,8.53+.219*sin(phi),.278,2.15*d+.219*cos(phi),.017,.161,.035,0,phi);
    }
    s.cylinder(d>0?lamp:brass,8.53,.371,d*2.15,.104,.012);
    // Each optical slit has a pair of brass bearings and a lamp at either end.
    car.cylinder(brass,0,.153,rod,.152,.731,'x');
    car.box(graphite,0,.272,d*4.794,.534,.23,.66,.045);
    car.box(silver,0,.395,d*4.774,.419,.057,.506,.02);
    car.box(rubber,0,.422,d*4.72,.15,.019,.41);
    car.box(lamp,0,.434,d*4.71,.045,.018,.39);
    car.box(lamp,0,.263,d*4.468,.064,.269,.038,.014);
    for(const x of [-.15,.15])car.screw(x,.43,d*4.914,.035);
  }
  // Vertical bed with two guide rods and a vernier along the left-hand edge.
  s.box(rubber,-8.543,0,0,.808,.04,8.96);
  for(const x of [-8.23,-8.79])s.cylinder(chrome,x,.094,0,.062,9.4,'z');
  const rail=scale(8.98,140);
  s.put(rail.m,rail.geo.rotateY(PI/2),-8.509,.03,0);
  const badge=surface(1024,128,g=>{
    g.fillStyle='#191a19';g.fillRect(0,0,1024,128);
    g.fillStyle='#dfd5bc';g.font='500 64px Helvetica';g.fillText('M  –  13     /     P R O O F',512,66);
  });
  s.put(new T.MeshStandardMaterial({map:badge,metalness:.29,roughness:.4}),
    new T.PlaneGeometry(3,.375).rotateX(-PI/2),0,.002,5.361);
  return {object:s.build(),carriage:car.build(),lamp};
}

function loupe(){
  const {graphite,brass,silver,blue,rubber,ivory}=all(),s=casting();
  s.box(graphite,0,.188,0,.83,.235,1.42,.08);
  for(const d of [-1,1]){
    s.cylinder(brass,.28*d,.114,0,.113,1.498,'z');
    for(const z of [-.593,.593])s.screw(d*.28,.318,z,.055);
  }
  s.turn(silver,0,.31,0,[[.411,0],[.411,.083],[.361,.119],[0,.119]]);
  s.turn(graphite,0,.41,0,[[.37,0],[.37,.132],[.345,.162],[.265,.162],[.248,.11],[0,.11]]);
  s.turn(brass,0,.53,0,[[.263,0],[.27,.034],[.255,.049],[.235,.049],[.231,0]]);
  s.turn(blue,0,.54,0,[[.236,0],[.236,.021],[.202,.047],[.115,.069],[0,.076]]);
  for(let j=0;j<60;j++){
    const phi=j*TAU/60;
    s.box(j%5?rubber:ivory,.309*sin(phi),.575,.309*cos(phi),.009,.007,j%5?.03:.064,0,phi);
  }
  return s.build();
}

export function lightTable(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,16/9,.1,50);
  camera.up.set(0,0,-1);
  const proof=glass(),bed=frame(),lens=loupe(),panel=composingPanel();
  panel.object.position.set(8.527,-.023,0);panel.object.scale.setScalar(.455);
  const key=new T.DirectionalLight(0xffd399,2.41);
  key.position.set(-6.4,8,3.24);key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.012;key.shadow.bias=-.00016;
  Object.assign(key.shadow.camera,{left:-11,right:11,bottom:-9,top:9,near:.2,far:30});
  const rim=new T.DirectionalLight(0xaccfff,2.83);rim.position.set(6.9,3.6,-4.65);
  const lamp=new T.PointLight(0xff974e,1,2.46);
  scene.add(bed.object,bed.carriage,panel.object,lens,proof.mesh,key,rim,lamp);
  return {scene,camera,canvas:proof.canvas,update(b:number,a:RenderInput,i:number){
    const t=b*TAU/16;
    const travel=ramp(b,.32,7.42)*(1-ramp(b,13.11,15.92));
    const u=i===5?travel:i===3?.5+.5*cos(t):.5-.5*cos(t);
    const x=15.80*(u-.5),kick=a.beatPulse??0;
    const strength=.51+.39*sin(PI*u)+.33*kick;
    const color=i===7?0xff4019:i===4?0xb6e0ff:0xffb55e;
    proof.map.needsUpdate=true;
    proof.color.value.setHex(color);proof.intensity.value=strength;proof.position.value=x;
    bed.carriage.position.x=x;
    bed.lamp.emissive.setHex(color);bed.lamp.emissiveIntensity=strength*2.9;
    lamp.position.set(x,.73,4.76);lamp.color.setHex(color);lamp.intensity=1.7*strength;
    lens.position.set(-8.51,0,3.66*sin(t+.43*i));
    panel.update(b,kick,13*u);
    // Return from an oblique detail to the entire aperture for the developed proof.
    const close=i===6?1-ramp(b,.06,3):ramp(Math.abs(b-8),5.15,8);
    const focus=i===3?5.12:i===4?-3.17:i===5?-6.45:i===6?.06:4.34;
    const tx=focus*close,tz=(i===4?-1.82:i===6?2.43:.29)*close;
    camera.position.set(tx+.84*sin(t+i)-1.56*close,15.96+.08*cos(t)-7.29*close,tz+1.37+.53*cos(t+i)+3.23*close);
    camera.lookAt(tx,0,tz);
    camera.rotateZ(.009*sin(t*2)+.096*close*(i%2?1:-1));
  }};
}
