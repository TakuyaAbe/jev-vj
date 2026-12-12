import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { defineThreeScene, THREE } from '../api';
import { mincho, gothic, grotesk, imprint } from '../press/composition';
import { cycle } from './score';

function proof() {
  const page=document.createElement('canvas');
  page.width=1680;
  page.height=1050;
  const c=page.getContext('2d')!;
  const ink='#151628';
  c.fillStyle='#faf4e7';
  c.fillRect(0,0,1680,1050);
  c.fillStyle=ink;
  for(const x of [55,1625])for(const y of [55,995]){
    c.fillRect(x-26,y,52,2);
    c.fillRect(x,y-26,2,52);
    c.beginPath(); c.arc(x,y,11,0,6.284);
    c.strokeStyle=ink; c.lineWidth=2; c.stroke();
  }
  imprint(c,'花','900 560px '+mincho,90,104,718,764,ink);
  imprint(c,'桃','900 560px '+mincho,852,104,738,764,ink);
  c.fillStyle=ink;
  c.fillRect(90,898,1500,5);
  imprint(c,'M O M O','bold 96px '+grotesk,90,923,317,53,ink);
  imprint(c,'桃の節句','700 100px '+gothic,713,931,220,41,ink);
  imprint(c,'03 / 03','bold 100px '+grotesk,1380,923,210,53,ink);
  const tex=new THREE.CanvasTexture(page);
  tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}

export default defineThreeScene({
  id:'c03', name:'赤入れの春', group:'etude', fov:32,
  description:'花桃のポスターが校正の丸印で埋まる。紙を引き抜くと赤い線だけが立ち上がり、一本の桃の木に。',
  short:'赤鉛筆が空中に残す針金の桃の木。ビルドから開花へ',
  setup({scene,camera,uniforms}){
    const V = THREE.Vector3;
    scene.background=new THREE.Color(0x0b113c);
    const poster=new THREE.Mesh(new THREE.PlaneGeometry(12,7.5),new THREE.MeshBasicMaterial({map:proof()}));
    poster.position.z=-.19;
    scene.add(poster);
    const start={value:0},unfurl={value:0};
    let seed=2742;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const wires:THREE.BufferGeometry[]=[];
    // Each red line retains its own arc length and drawing order as the
    // pencil mark leaves the sheet and becomes a cylindrical piece of wire.
    function stroke(points:THREE.Vector3[],width:number,delay:number,petal=0) {
      const path=new THREE.CatmullRomCurve3(points);
      const geom=new THREE.TubeGeometry(path,points.length*2,width,6,false);
      const n=geom.attributes.position!.count;
      const timing=new Float32Array(n*2);
      for(let i=0;i<n;++i){
        timing[i*2]=delay+geom.attributes.uv!.getX(i)*(petal?.043:.087);
        timing[i*2+1]=petal;
      }
      geom.setAttribute('drawAt',new THREE.BufferAttribute(timing,2));
      wires.push(geom);
    }
    function mark(pos:THREE.Vector3, delay:number) {
      const r=.23+rand()*.35;
      const lean=rand()*.9-.45;
      const points:THREE.Vector3[]=[];
      const phase=rand()*6.28;
      for(let i=0;i<=40;++i) {
        const u=i/40, t=u*9.6+phase;
        const radius=r*(1+.1*Math.sin(t*2.3)+.12*u);
        points.push(new V(
          radius*(Math.cos(t)+lean*Math.sin(t)),
          radius*(.81+.1*Math.sin(phase))*Math.sin(t),
          radius*(.54*Math.sin(phase)*Math.cos(t)+.56*Math.sin(t))-u*.26
        ).add(pos));
      }
      stroke(points,.021+rand()*.014,delay,1);
      const petals:THREE.Vector3[]=[];
      for(let i=0;i<=80;i++){
        const t=i*Math.PI/40;
        const d=r*(.42+.29*Math.cos(5*t));
        petals.push(new V(Math.cos(t)*d,Math.sin(t)*d,.16*Math.sin(t*5)).add(pos));
      }
      stroke(petals,.017,delay+.025,2);
    }
    function twig(base:THREE.Vector3,len:number,angle:number,azimuth:number,n:number,delay:number) {
      const end=base.clone().add(new V(len*Math.sin(angle),len*Math.cos(angle),len*azimuth));
      const pts=[];
      for(let k=0;k<=9;k++){
        const u=k/9;
        const sway=Math.sin(Math.PI*u);
        const pt=base.clone().lerp(end,u);
        pt.x+=sway*(.09*Math.cos(k*.89+angle)-.11*len*Math.cos(angle));
        pt.y+=sway*.11*len*Math.sin(angle);
        pt.z+=sway*.14;
        pts.push(pt);
      }
      stroke(pts,.016+n*n*.003,delay);
      if(n<2 && (n===0 || rand()>.52))mark(end,rand()*.334);
      if(n>0) {
        twig(end,len*(.71+rand()*.18),angle-.18+rand()*.43,rand()*1.4-.7,n-1,delay+.033);
        twig(end,len*.69,angle+(angle>0?-1:1)*(.55+rand()*.82),rand()*1.8-.9,n-1,delay+.029);
      }
    }
    const joint=new V(-.76,-2.42,0);
    stroke([new V(-.38,-3.56,0),new V(-.67,-3.28,.05),new V(-.51,-2.93,.16),joint],.117,.304);
    twig(joint,1.77,.24,-.34,4,.28);
    twig(joint,1.53,-1.02,.23,4,.29);
    twig(joint,1.75,1.12,.26,4,.27);
    twig(new V(-.54,-2.91,.16),1.11,-1.4,-.38,3,.29);
    const geo=mergeGeometries(wires);
    for(const wire of wires)wire.dispose();
    const sculpture = new THREE.Mesh(geo,new THREE.ShaderMaterial({
      uniforms:{...uniforms,start,unfurl},
      vertexShader:`
        uniform float start,unfurl,uBeatPulse,uHigh;
        attribute vec2 drawAt;
        varying vec2 timing;
        varying vec3 N,P;
        void main(){
          timing=drawAt;
          vec3 point=position;
          point.z*=.025+.975*unfurl;
          point.x+=.13*sin(point.y*1.6+unfurl*5.)*unfurl*(.15+uHigh);
          point.y+=.085*unfurl*sin(point.x*1.8)*uBeatPulse;
          N=normalMatrix*normal;
          vec4 view=modelViewMatrix*vec4(point,1.);
          P=view.xyz;
          gl_Position=projectionMatrix*view;
        }
      `,
      fragmentShader:`
        uniform float start,unfurl;
        varying vec2 timing;
        varying vec3 N,P;
        void main(){
          if(timing.x>start || (timing.y>1.5 && unfurl<.2))discard;
          vec3 n=normalize(N), eye=normalize(-P);
          vec3 key=normalize(vec3(.3,.6,.8));
          float rim=pow(1.-max(dot(eye,n),0.),2.);
          float shine=pow(max(dot(n,normalize(eye+key)),0.),18.);
          vec3 paint=vec3(.96,.11,.015);
          vec3 tint=timing.y>1.5 ? vec3(1.,.72,.50) : vec3(1.,.108,.052);
          vec3 wire=tint*(.69+.42*max(dot(n,key),0.)) + rim*vec3(.72,.19,.29) + shine*vec3(1.,.85,.67);
          gl_FragColor=vec4(mix(paint,wire,unfurl),1.);
        }
      `,
    }));
    scene.add(sculpture);
    const plinth=new THREE.Mesh(new THREE.CylinderGeometry(1.14,1.28,.37,72),new THREE.MeshStandardMaterial({
      color:0x302562,roughness:.47,metalness:.48,
    }));
    plinth.position.set(-.38,-3.66,0);
    const key=new THREE.DirectionalLight(0xffb59e,4);
    key.position.set(3,6,7);
    scene.add(plinth,key,new THREE.HemisphereLight(0xffe3da,0x485ba4,1.4));
    const s=THREE.MathUtils.smoothstep;
    return {update(input){
      const p=cycle(input);
      const fold=s(p,.401,.56)-s(p,.791,.919);
      const sweep=s(p,.39,.525)-s(p,.851,.966);
      start.value=Math.min(p,(1-p)*3);
      unfurl.value=fold;
      poster.position.set(.93*sweep, -13.8*sweep,-.19-5*sweep);
      poster.rotation.z=.242*sweep;
      sculpture.rotation.y=(s(p,.406,.843)*6.2831853);
      sculpture.scale.setScalar(1-.111*fold);
      plinth.visible=fold>.05;
      plinth.scale.setScalar(fold);
      plinth.position.y=-3.66+.375*fold;
      camera.position.set(0,fold*.8,15.42/Math.min(1,camera.aspect/1.54));
      camera.lookAt(0,0,0);
    }};
  },
});
