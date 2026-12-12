import { defineThreeScene, THREE } from '../api';
import { cycle } from './score';
import { ease, gothic, grotesk, imprint, mincho } from '../press/composition';

// Print first, then divide the single sheet. Every airborne scrap contains
// the same crop it will have on the reclaimed poster.
function rejected(){
  const page=document.createElement('canvas');
  page.width=1920;page.height=1080;
  const g=page.getContext('2d')!;
  const black='#141119', pale='#f6f1de', scarlet='#ff3020';
  g.fillStyle='#dbff00';g.fillRect(0,0,1920,1080);
  g.save();g.translate(955,538);g.rotate(-.16);
  imprint(g,'春','900 850px '+gothic,-811,-557,1672,1141,black);
  g.restore();
  g.fillStyle=pale;g.fillRect(0,0,165,1080);
  for(let i=0;i<6;i++) imprint(g,'卒業制作展案'[i]!,'600 128px '+mincho,28,38+138*i,107,109,black);
  imprint(g,'03','900 180px '+grotesk,25,965,113,76,black);
  g.fillStyle=pale;g.fillRect(1477,45,397,76);
  imprint(g,'MARCH 03','bold 100px '+grotesk,1505,60,338,46,black);
  g.save();g.translate(1240,537);g.rotate(-.28);
  g.strokeStyle=scarlet;g.lineWidth=32;
  g.beginPath();g.arc(0,0,399,0,Math.PI*2);g.stroke();
  g.lineWidth=7;g.beginPath();g.arc(0,0,369,0,Math.PI*2);g.stroke();
  imprint(g,'没','900 550px '+mincho,-252,-253,494,503,scarlet);
  g.restore();
  const tex=new THREE.CanvasTexture(page);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}
export default defineThreeScene({
  id:'c29',group:'etude',name:'紙吹雪の後始末',
  description:'紙吹雪を逆再生すると、ボツにした卒業制作の案が一枚に戻る。最後の拍で紙を裂く。',
  short:'逆再生の紙吹雪から却下の赤い印。ドロップ前',
  fov:38,
  setup({scene,camera}){
    const nx=32, ny=18, count=nx*ny;
    const cell=new THREE.PlaneGeometry(1.001,1.001,4,4);
    const atlas=new Float32Array(2*count);
    const bends=new Float32Array(count);
    cell.setAttribute('origin',new THREE.InstancedBufferAttribute(atlas,2));
    const attr=new THREE.InstancedBufferAttribute(bends,1);
    cell.setAttribute('bend',attr);
    const pieces=new THREE.InstancedMesh(cell,new THREE.ShaderMaterial({
      side:THREE.DoubleSide,uniforms:{page:{value:rejected()}},
      vertexShader:`
        attribute vec2 origin;
        attribute float bend;
        varying vec2 st;
        varying vec3 at;
        void main(){
          vec3 p=position;
          p.z+=bend*sin(position.y*4.+position.x)*.17;
          at=(instanceMatrix*vec4(p,1.)).xyz;
          st=(uv+origin)/vec2(32.,18.);
          gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
        }`,
      fragmentShader:`
        uniform sampler2D page;
        varying vec2 st;
        varying vec3 at;
        void main(){
          vec3 n=normalize(cross(dFdx(at),dFdy(at)));
          float l=.36+.74*max(0.,dot(n,normalize(vec3(-.24,.31,1.))));
          vec3 c=gl_FrontFacing ? texture2D(page,st).rgb : vec3(1.,.54,.72);
          gl_FragColor=vec4(c*l,1.);
          #include <colorspace_fragment>
        }`
    }),count);
    scene.background=new THREE.Color('#2418b7');
    scene.add(pieces);
    pieces.frustumCulled=false;
    let seed=4465;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    const bits=Array.from({length:count},(_,i)=>{
      const x=i%nx,y=Math.floor(i/nx);
      atlas[2*i]=x;atlas[2*i+1]=y;
      return {x:x-15.5,y:y-8.5,tx:(rand()-.5)*41,ty:(rand()-.5)*30,
        z:rand()*25-9,angle:rand()*Math.PI*2,spin:(rand()-.5)*18,wait:(x/32*.46+rand()*.54)*.39};
    });
    const d=new THREE.Object3D();
    return {update(input){
      const t=cycle(input),a=t*Math.PI*2;
      const pop=input.beatPulse*input.intensity;
      const hold=ease((t-.58)/.08)*(1-ease((t-.796)/.084));
      camera.position.set(0,0,(30.8-.42*hold*pop)/Math.min(1,camera.aspect/1.74));
      camera.lookAt(0,0,0);
      pieces.rotation.z=-.052*hold;
      bits.forEach((b,i)=>{
        const seal=(b.x-4.66)**2+b.y**2 < 21;
        const delay=seal ? .33+b.wait*.265 : b.wait*.88;
        const gather=ease((t-.11-delay)/.15);
        const scatter=ease((t-.802-b.wait*.115)/.134);
        const q=1-gather+scatter;
        const swirl=q*(1-q)*4;
        const v=a+b.angle;
        d.position.set(b.x+(b.tx-b.x+3*Math.cos(v)+.8*pop)*q+swirl*5*Math.cos(b.angle),
          b.y+(b.ty-b.y+6*Math.sin(v*2)+pop)*q+swirl*5*Math.sin(b.angle),
          q*(b.z+2*Math.sin(v))+swirl*(5+3*Math.cos(v*2)));
        d.rotation.set(q*(b.spin+2*Math.cos(a)),q*(b.angle+Math.sin(v*2)*2),q*(b.spin*.8+Math.cos(v)));
        d.updateMatrix();
        bends[i]=q*Math.sin(3*v)*1.2;
        pieces.setMatrixAt(i,d.matrix);
      });
      attr.needsUpdate=true;
      pieces.instanceMatrix.needsUpdate=true;
    }};
  },
});
