import { defineThreeScene } from '../api';
import { cycle } from './score';

// One painting, shared by twelve rigid leaves. Coordinates stay in the painting's
// plane while the branches run around the corners and along both corridor walls.
function painting() {
  const canvas = document.createElement('canvas');
  canvas.width = 4096;
  canvas.height = 1024;
  const c = canvas.getContext('2d')!;
  let seed = 1984;
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const tau = Math.PI * 2;
  function ellipse(x:number, y:number, a:number, b:number, angle:number, colour:string) {
    c.beginPath();
    c.ellipse(x,y,a,b,angle,0,tau);
    c.fillStyle = colour;
    c.fill();
  }
  ellipse(2048,474,262,262,0,'#e42b16');
  c.lineCap = 'round';
  for (let i=0; i<43; ++i) {
    c.beginPath();
    const x = rand()*4608-380, y = rand()*1060;
    c.moveTo(x,y);
    c.lineTo(x+110+rand()*590,y);
    c.lineWidth = rand()**2*12+.8;
    c.strokeStyle = i%7 ? '#ffe39775' : '#74151645';
    c.stroke();
  }
  const buds:[number,number,number][] = [];
  function bough(x:number,y:number,a:number, length:number, thick:number, depth:number) {
    let angle = a;
    for (let i=0; i<7; ++i) {
      angle += (rand()-.5)*.82 + (a-angle)*.28;
      const dx = Math.cos(angle)*length/7, dy = Math.sin(angle)*length/7;
      const r = thick*(1-i*.082);
      c.beginPath();
      c.moveTo(x,y); c.lineTo(x+dx,y+dy);
      c.lineWidth = Math.max(1.45,r);
      c.strokeStyle = '#191517';
      c.stroke();
      for (let j=0;j<r/7;++j) {
        const off = (rand()-.5)*r*.88;
        c.beginPath(); c.moveTo(x,y+off);
        c.lineTo(x+dx*rand(),y+off+dy*.36);
        c.lineWidth = rand()*2.8;
        c.strokeStyle = '#dcb67355';
        c.stroke();
      }
      x+=dx; y+=dy;
      if(depth>0 && (i===2 || i===4 || i===6)) {
        const tilt = i===6 ? .16 : i===4 ? -.87 : .99;
        bough(x,y,angle+tilt+(rand()-.5)*.7,length*(i===6?.69:.44),
          r*(i===6?.94:.53),depth-1);
      }
      if(depth<=1 && rand()<.23) buds.push([x,y,6+rand()**2*32]);
    }
  }
  bough(-70,981,-.52,824,94,4);
  bough(338,1100,-.78,480,36,3);
  bough(4270,930,3.73,856,107,4);
  bough(3220,1130,4.16,620,55,3);
  for(const [x,y,r] of buds) {
    c.save();
    c.translate(x,y); c.rotate(rand()*tau);
    const colour = rand()<.26 ? '#CB1C23' : rand()<.38 ? '#ffb5a6' : '#fff9e9';
    for(let k=0;k<5;++k){
      c.rotate(tau/5);
      ellipse(r*.53,0,r*.54,r*.4,.08,colour);
    }
    ellipse(0,0,r*.19,r*.19,0,'#8e2719');
    for(let k=0;k<12;++k){
      c.rotate(tau/12);
      ellipse(r*(.28+rand()*.17),0,r*.047,r*.04,0,colour==='#CB1C23'?'#ffec95':'#db631e');
    }
    c.restore();
  }
  return canvas;
}

export default defineThreeScene({
  id:'b04', group:'etude', name:'廊下を畳む',
  short:'金箔の回廊が十二面の屏風に開く。展開・間奏',
  description:'壁をつたう桃の枝。後ろへ飛び退くと、両側の壁は一枚の絵の続きを描いていた。',
  fov:58,
  setup({THREE,camera,scene,uniforms}) {
    const W=1.96,H=5.88;
    const art = new THREE.CanvasTexture(painting());
    art.anisotropy = 4;
    const phase = {value:0};
    const plane = new THREE.PlaneGeometry(W,H*2);
    scene.background = new THREE.Color('#10090e');
    const shaders = {
      vertexShader:`
        varying vec3 pos, n;
        varying vec2 st;
        void main() {
          pos = (modelMatrix*vec4(position,1.)).xyz;
          n = mat3(modelMatrix)*normal;
          st = uv;
          gl_Position = projectionMatrix*viewMatrix*vec4(pos,1.);
        }
      `,
      fragmentShader:`
        uniform sampler2D art;
        uniform float leaf,phase,uBass,uBeatPulse;
        varying vec3 pos, n;
        varying vec2 st;
        float hash(vec2 x){ vec3 a=fract(x.xyx*vec3(.137,.107,.113)); a+=dot(a,a.yzx+19.19); return fract((a.x+a.y)*a.z); }
        void main(){
          vec2 q=vec2(st.x,abs(st.y*2.-1.));
          float depth=q.y;
          float t=phase*6.283185;
          if(pos.y<0.) q.x+=.012*depth*sin(510.*q.y+5.*sin(37.*q.x)+t*3.);
          vec2 sheet=vec2(q.x+leaf,q.y*3.);
          vec2 tile=sheet*4.;
          vec2 join=min(fract(tile),1.-fract(tile));
          float seam=1.-smoothstep(.001,.011,min(join.x,join.y));
          float cell=hash(floor(tile));
          float dust=hash(floor(sheet*240.))-.5;
          float grain=hash(floor(sheet*580.))-.5;
          vec3 view=normalize(cameraPosition-pos);
          vec3 r=reflect(-view,n);
          float angle=r.x*1.8+r.y*.4+.7*cos(t)+.45*sin(t*2.)+.06*(cell-.5);
          float shine=exp(-5.*angle*angle)+.32*exp(-10.*pow(abs(angle-1.),2.));
          float cloud=.45+.55*sin(sheet.y+sin(sheet.x*1.63+cos(sheet.y*3.))+.7*tan(.7*sin(t)));
          float intensity=.32+.26*cloud+.14*cell+.46*shine+.052*uBeatPulse;
          vec3 gold=mix(vec3(.72,.31,.077),vec3(1.,.94,.68),clamp((intensity-.31)*1.24,0.,1.));
          gold*=.76+.29*intensity+.12*dust+.07*grain-.11*seam;
          vec4 printInk=texture2D(art,vec2(sheet.x/12.,q.y));
          vec3 col=mix(gold,printInk.rgb*(.87+.14*shine)+.03*grain,printInk.a);
          vec2 edge=min(q,1.-q)*vec2(1.,3.);
          float rim=min(min(edge.y,abs(sheet.x)),abs(12.-sheet.x));
          if(rim<.058) col=vec3(.065,.022,.017)+.095*shine;
          if(abs(rim-.071)<.004) col=vec3(1.,.88,.53);
          col*=.64+.36*smoothstep(.0,.095,edge.x);
          if(edge.x<.004) col*=.22;
          if(pos.y<0.) col=mix(vec3(.063,.035,.055),col,(.5+.1*uBass)*exp(-4.1*depth));
          gl_FragColor=vec4(col,1.);
        }
      `
    };
    const leaves = Array.from({length:12},(_,i)=>{
      const m = new THREE.ShaderMaterial({
        ...shaders, uniforms:{...uniforms,art:{value:art},phase,leaf:{value:i}}, side:THREE.DoubleSide,
      });
      const panel = new THREE.Mesh(plane,m);
      scene.add(panel);
      return panel;
    });
    const petals = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1,6,4),new THREE.MeshBasicMaterial({color:'#fff1e1'}),164);
    petals.frustumCulled=false;
    scene.add(petals);
    const m = new THREE.Object3D();
    const smooth = THREE.MathUtils.smoothstep;
    return { update(input) {
      const p = cycle(input), t=p*Math.PI*2;
      phase.value = p;
      const open = smooth(p,.33,.66)-smooth(p,.78,.99);
      for(const side of [-1,1]) {
        let x=0,z=0;
        for(let j=0;j<6;j++) {
          const swing=smooth(p,.325+j*.012,.58+j*.013)-smooth(p,.766+j*.012,.966+j*.006);
          const pleat=.17+(.34+.045*input.beatPulse)*swing;
          const a=(j===0?0:(1-swing)*Math.PI*.5)+(j%2?-1:1)*pleat;
          const dx = side*W*Math.cos(a), dz=W*Math.sin(a);
          const panel = leaves[side>0?6+j:5-j]!;
          panel.position.set(x+dx/2,0,z+dz/2);
          panel.rotation.y=-side*a;
          x+=dx;z+=dz;
        }
      }
      for(let i=0;i<petals.count;i++){
        const f = (i*.618034+p*(1+i%2))%1;
        const w = (.026+.021*Math.sin(i*8)**2)*smooth(Math.min(f,1-f),0,.10);
        m.position.set((Math.sin(i*56.5)+.087*Math.sin(t*3+i))*(1.56+8*open),7.5-f*8,1+8*((i*.5313)%1));
        m.rotation.set(t*4+i,t*3+i,t*2+i);
        m.scale.set(w,w*.18,w*1.65);
        m.updateMatrix();
        petals.setMatrixAt(i,m.matrix);
      }
      petals.instanceMatrix.needsUpdate = true;
      const race = smooth(p,0,.38)-smooth(p,.70,1.);
      const fix=Math.max(1,1.7/camera.aspect);
      camera.position.set(.34*Math.sin(t)+open*2.9*Math.sin(2*t),
        1.34+race*.86+open*(6.7+3*Math.sin(t*2)),
        11.05-6.9*race+(15.45*fix-11.05+6.9*race)*open);
      camera.fov=60-20*open+input.beatPulse*.62;
      camera.updateProjectionMatrix();
      camera.lookAt(0,2.5,0);
    }};
  }
});
