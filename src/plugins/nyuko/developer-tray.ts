import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { RenderInput } from '../../types';
import { sentence } from './negative';
import { mincho } from '../press/composition';

const {PI,cos,sin}=Math,tau=PI*2;
const step=(v:number,l:number,h:number)=>T.MathUtils.smoothstep(v,l,h);

// A contact print. Veins radiate from the throat of each petal and the anthers
// lie above the petal plane, so their contact shadows are slightly out of focus.
function negative() {
  let seed=8754;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const canvas=document.createElement('canvas');
  const w=canvas.width=2048,h=canvas.height=1200;
  const g=canvas.getContext('2d')!;
  g.fillStyle='#080808';g.fillRect(0,0,w,h);
  g.save();g.translate(566,654);g.rotate(-.31);
  for(let j=0;j<5;j++){
    g.rotate(tau/5);
    g.save();g.rotate((rand()-.5)*.12);g.scale(.95+rand()*.12,.92+rand()*.15);
    const petal=new Path2D('M 0 0 C -107 -87 -363 -201 -337 -429 C -331 -571 -159 -695 -44 -679 C 4 -672 8 -643 48 -661 C 206 -730 402 -477 276 -276 Q 206 -150 0 0');
    const light=g.createRadialGradient(-67,-46,105,0,-36,642);
    for(const [p,v] of [[0,'#212121'],[.38,'#767676'],[.76,'#dedede'],[1,'#ffffff']] as const)light.addColorStop(p,v);
    g.fillStyle=light;g.fill(petal);g.clip(petal);
    for(let i=0;i<580;i++){
      const x=rand()*1170-585;
      g.beginPath();g.moveTo(x*.04,0);
      g.bezierCurveTo(x*.32,-285,x*.91-65*rand(),-415,x,-630-rand()*170);
      g.lineWidth=.56+5.2*rand();
      g.strokeStyle=i%5?'#12121213':'#ffffff38';g.stroke();
    }
    g.restore();
  }
  for(let i=0;i<67;i++){
    g.save();g.rotate(i*2.39996);
    const l=23+Math.sqrt(rand())*284,x=rand()*94-47;
    g.shadowBlur=7;g.shadowColor='#000b';g.shadowOffsetX=-8;g.shadowOffsetY=6;
    g.lineWidth=rand()*3+1.6;g.strokeStyle='#eee';
    g.beginPath();g.moveTo(0,-34);g.quadraticCurveTo(6,-l*.71,x,-l);g.stroke();
    g.fillStyle=i%4?'#fff':'#111';
    g.beginPath();g.ellipse(x,-l,11,6,rand()*PI,0,tau);g.fill();
    g.restore();
  }
  g.restore();
  const plate=g.getImageData(0,0,w,h),data=plate.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(x+y*w)*4;
    const ink=data[i]!/255;
    const screen=(cos(.72*x+.28*y)+cos(.72*y-.28*x))*.26;
    const tone=ink*.45+.55*step(ink+screen,.36,.63);
    data[i]=data[i+1]=data[i+2]=255*tone+28*(rand()-.5);
  }
  g.putImageData(plate,0,0);
  g.font='500 128px '+mincho;g.textBaseline='middle';g.textAlign='center';g.fillStyle='#fffaee';
  for(const [j,s] of [sentence.slice(0,5),sentence.slice(5,9),sentence.slice(9)].entries()){
    for(const [i,ch] of [...s].entries()){
      const x=1760-j*197,y=217+j*124+i*154;
      if(ch==='、'||ch==='。')g.fillText(ch,x+72,y-77);
      else g.fillText(ch,x,y);
    }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// Sweep one closed perimeter through the basin wall, the rolled lip and the return.
function basin() {
  const xyz:number[]=[],triangles:number[]=[],n=52;
  const section=[
    [0,.01],[.15,.014],[.25,.073],[.29,.164],[.373,.603],[.397,.662],[.47,.68],
    [.568,.675],[.61,.64],[.608,.575],[.572,.56],[.525,.589],[.47,.58],[.381,.048],[.26,-.092],
  ] as const;
  for(const [i,[r,y]] of section.entries()){
    for(let j=0;j<n;j++){
      const side=Math.floor(j/13),phi=(side+j%13/12)*PI/2;
      const x=(side===0||side===3?1:-1)*4.57,z=(side<2?1:-1)*2.51;
      xyz.push(x+(.36+r)*cos(phi),y,z+(.36+r)*sin(phi));
      if(i){
        const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;
        triangles.push(a,b,a+n,b,b+n,a+n);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setIndex(triangles);
  geo.computeVertexNormals();
  return geo;
}

function forceps(chrome:T.Material) {
  const grip=new T.Group();
  const tip=new T.MeshStandardMaterial({color:0x1b1110,roughness:.35});
  // Both jaws are formed from one folded strip of spring steel.
  const edge=new T.Shape();
  edge.moveTo(-.07,.055);edge.lineTo(.1,.055);edge.lineTo(1.18,.945);
  edge.bezierCurveTo(1.42,1.1,2.45,1.43,2.81,1.48);
  edge.bezierCurveTo(3.19,1.535,3.39,1.08,2.94,1.04);
  edge.lineTo(1.38,.67);edge.lineTo(.09,-.047);edge.lineTo(-.07,-.047);
  edge.lineTo(-.07,-.093);edge.lineTo(.105,-.093);edge.lineTo(1.41,.614);
  edge.lineTo(2.97,.983);edge.bezierCurveTo(3.45,1.028,3.28,1.61,2.8,1.54);
  edge.bezierCurveTo(2.44,1.49,1.39,1.15,1.15,.99);edge.lineTo(.08,.1);edge.lineTo(-.07,.1);
  edge.closePath();
  const spring=new T.ExtrudeGeometry(edge,{depth:.265,bevelSize:.01,bevelThickness:.012,bevelSegments:3});
  grip.add(new T.Mesh(spring.translate(0,0,-.1325),chrome));
  for(const s of [-1,1]){
    const jaw=new T.Mesh(new RoundedBoxGeometry(.34,.112,.312,3,.04),tip);
    jaw.position.set(-.046,.071*s,0);grip.add(jaw);
  }
  return grip;
}

export function developerTray(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,16/9,.1,60);
  const chrome=new T.MeshStandardMaterial({color:0xdfdfdc,roughness:.21,metalness:.94});
  const enamel=new T.MeshStandardMaterial({color:0x6a5955,roughness:.245,metalness:.46});
  const floor=new T.MeshStandardMaterial({color:0x171616,roughness:.64});
  const ribs=[new RoundedBoxGeometry(10.38,.143,6.25,2,.066).translate(0,-.065,0)];
  for(let i=-12;i<=12;i++)ribs.push(new RoundedBoxGeometry(.126,.196,5.45,3,.062).translate(.394*i,.017,0));
  const bottom=new T.Mesh(mergeGeometries(ribs),enamel);
  const tub=new T.Mesh(basin(),enamel);
  const bench=new T.Mesh(new T.BoxGeometry(32,.13,22),floor);
  bench.position.y=-.215;
  scene.add(bench,bottom,tub);
  for(const offset of [-1,1]){
    const neighbor=tub.clone();neighbor.position.x=offset*11.37;scene.add(neighbor);
  }

  const clock={value:0},density={value:0};
  const silver=new T.MeshStandardMaterial({map:negative(),roughness:.6,side:T.DoubleSide,envMapIntensity:.034});
  silver.onBeforeCompile=shader=>{
    shader.uniforms.density=density;
    shader.uniforms.clock=clock;
    shader.fragmentShader='uniform float density, clock;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vMapUv;
      float fog=sin(p.x*8.+p.y*3.+clock)+.54*sin(p.y*14.-p.x*2.-clock);
      float depth=smoothstep(.02,.8,density-.28*(1.-p.x)+.06*fog);
      vec2 margin=min(p,1.-p)*vec2(1.707,1.);
      float exposed=smoothstep(.035,.037,min(margin.x,margin.y));
      vec3 emulsion=texture2D(map,p).rgb;
      float grain=fract(52.982*fract(dot(floor(p*vec2(2200.,1290.)),vec2(.06711,.00584))));
      diffuseColor.rgb=mix(vec3(.73,.62,.57),.001+.88*emulsion,depth*exposed)*(.91+.16*grain);
    `).replace('#include <opaque_fragment>',`
      outgoingLight*=vec3(.96,.24,.093)+depth*emulsion*emulsion*vec3(.09,.23,.07);
      #include <opaque_fragment>
    `);
  };
  const paper=new T.Mesh(new T.PlaneGeometry(8.48,4.97,72,42).rotateX(-PI/2),silver);
  const grip=forceps(chrome);
  paper.add(grip);grip.rotation.y=.41;
  scene.add(paper);
  scene.traverse(obj=>{
    if(obj instanceof T.Mesh)obj.castShadow=obj.receiveShadow=true;
  });

  const liquid=new T.MeshPhysicalMaterial({color:0xffdfca,roughness:.062,transmission:.985,
    ior:1.336,thickness:.45,specularIntensity:1.26,envMapIntensity:.074});
  // Two narrow fluorescent safelights, reflected only where a wavelet catches them.
  liquid.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eyeRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      vec3 surface=(vec4(-vViewPosition,1.)*viewMatrix).xyz+cameraPosition;
      vec2 ceiling=surface.xz+eyeRay.xz*(3.85-surface.y)/max(.03,eyeRay.y);
      float strip=abs(ceiling.x+.11*ceiling.y+3.67);
      float glow=(1.-smoothstep(.04,.17,strip))+.17*exp(-strip*1.8);
      float edge=abs(ceiling.y-.12*ceiling.x+5.1);
      outgoingLight+=glow*vec3(.47,.068,.019)*(1.-smoothstep(2.2,3.2,abs(ceiling.y+1.64)));
      outgoingLight+=vec3(.195,.026,.007)*(1.-smoothstep(.02,.17,edge));
      #include <opaque_fragment>
    `);
  };
  const bath=new T.Mesh(new T.PlaneGeometry(10.47,6.36,144,90).rotateX(-PI/2),liquid);
  scene.add(bath);
  const bead=new T.InstancedMesh(new T.SphereGeometry(1,10,7),new T.MeshStandardMaterial({
    color:0x29100a,roughness:.13,metalness:.53,
  }),106);
  scene.add(bead);
  const dummy=new T.Object3D();
  const safety=new T.SpotLight(0xff2204,56,22,.91,.72);
  safety.position.set(-3.7,5.5,1.8);safety.target.position.set(.7,.04,-.26);
  safety.castShadow=true;safety.shadow.mapSize.set(1024,1024);
  safety.shadow.normalBias=.013;safety.shadow.bias=-.0002;
  const bounce=new T.PointLight(0xff490f,14,13);bounce.position.set(3.5,3.2,-2.7);
  const kicker=new T.PointLight(0xff2603,8,11);kicker.position.set(-4.25,2.6,-3.4);
  scene.add(safety,safety.target,bounce,kicker);
  const deflect=(geo:T.BufferGeometry,fn:(x:number,z:number)=>number)=>{
    const pos=geo.attributes.position!;
    for(let i=0;i<pos.count;i++)pos.setY(i,fn(pos.getX(i),pos.getZ(i)));
    pos.needsUpdate=true;geo.computeVertexNormals();
  };
  return {scene,camera,update(b:number,a:RenderInput) {
    const t=b*tau/16,roll=sin(2*t),tilt=cos(t);
    const reveal=step(b,.25,6.8)*(1-step(b,13.4,15.97));
    const lift=step(b,9.4,12.8)*(1-step(b,12.8,15.9));
    density.value=reveal*1.13;clock.value=t;
    safety.intensity=31+8*(a.bass??0)+5*sin(t);
    bounce.intensity=11+4*(a.high??0);
    const sheet=(x:number,z:number)=>.246+.018*sin(2*x-t*3)+.014*cos(3*z-t*4)
      +.01*x*roll+(.13+.59*lift)*step(x-z,1.4,6.43);
    deflect(paper.geometry,sheet);
    grip.position.set(4.072,sheet(4.072,-2.124),-2.124);
    paper.rotation.y=-.05+.053*roll;
    paper.position.set(-.13+.21*cos(t),0,.19*sin(t));
    const wave=(x:number,z:number)=>{
      const r=Math.hypot(x-3.81,z+1.9);
      return .397+(.019+.013*(a.bass??0))*sin(x*2.7+z*1.16-4*t)
        +.011*cos(z*3.51-x*.79+6*t)+(.013+.009*lift)*sin(7.4*r-8*t)/(1+.33*r);
    };
    deflect(bath.geometry,wave);
    for(let j=0;j<bead.count;j++){
      const x=4.73*sin(j*13.51)+.07*cos(t+j),z=(j%2?1:-1)*(2.78+.268*cos(j*11.47)+.054*sin(3*t-j));
      const r=.013+.036*(.5+.5*sin(j*74))**4;
      dummy.position.set(x,wave(x,z),z);dummy.scale.set(r,r*.6,r);dummy.updateMatrix();
      bead.setMatrixAt(j,dummy.matrix);
    }
    bead.instanceMatrix.needsUpdate=true;
    const close=step(Math.abs(b-8),4.1,8),detail=step(b,5.1,8.3)-step(b,8.6,11.54);
    camera.position.set(1.16*roll+2.55*close,7.71+.65*tilt-5.68*close-3.62*detail,4.72-.46*roll-3.97*close-2.67*detail);
    camera.lookAt(-.17+3.83*close-1.96*detail,.28,.19-2.03*close+.11*detail);
  }};
}
