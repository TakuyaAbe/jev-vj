import { defineThreeScene, THREE } from '../api';
import { cycle } from './score';
import { ease, gothic, imprint } from '../press/composition';

// Trace one actual sort. The same piece of type supplies the walls, the
// reverse-reading slug and, after pressure, the right-reading impression.
const face = '800 512px '+gothic;
function outline() {
  const n = 420;
  const mask = document.createElement('canvas');
  mask.width = mask.height = n;
  const g = mask.getContext('2d')!;
  imprint(g,'雛',face,6,6,n-12,n-12,'#fff');
  const ink = g.getImageData(0,0,n,n).data;
  const dark = (k:number)=>ink[k*4+3]!>127;
  // Rows run downwards. Tracing the recto with paper on the left gives
  // clockwise solids after flipping the Y axis for Three.
  const edges = new Map<number,number[]>();
  function add(a:number,b:number) {
    if(!edges.has(a)) edges.set(a,[]);
    edges.get(a)!.push(b);
  }
  const d = new Float32Array(n*n);
  for (let k=0; k<n*n; k++) {
    if(!dark(k)){ d[k]=n; continue; }
    if(!dark(k-n)) add(k,k+1);
    if(!dark(k+1)) add(k+1,k+n+1);
    if(!dark(k+n)) add(k+n+1,k+n);
    if(!dark(k-1)) add(k+n,k);
  }
  // Find a wide negative space inside the strokes, even on fallback fonts.
  for(let k=n;k<n*n;k++) d[k]=Math.min(d[k]!,1+d[k-1]!,1+d[k-n]!);
  let best=0, anchor=0;
  for(let k=n*(n-1)-1;k>0;k--){
    d[k]=Math.min(d[k]!,1+d[k+1]!,1+d[k+n]!);
    const x=k%n/n, y=Math.floor(k/n)/n;
    const score=d[k]!-11*Math.hypot(x-.5,y-.5);
    if(x>.22 && x<.8 && y>.25 && y<.76 && score>best){best=score; anchor=k;}
  }
  const pt=(k:number)=>new THREE.Vector2((k%n/n-.5)*10, (.5-Math.floor(k/n)/n)*10);
  const center=pt(anchor);
  const path=new THREE.ShapePath();
  while(edges.size) {
    const start=edges.keys().next().value!;
    const loop:THREE.Vector2[]=[];
    let k=start;
    while(edges.has(k)) {
      loop.push(pt(k).sub(center));
      const choices=edges.get(k)!;
      const next=choices.pop()!;
      if(!choices.length)edges.delete(k);
      k=next;
      if(k===start) break;
    }
    if(k!==start || loop.length<14) continue;
    // Reduce the staircase of pixel edges without rounding off sharp joins.
    const fit=(a:number,b:number)=>{
      let far=.021, i=-1;
      const p=loop[a]!, q=loop[b]!, len=p.distanceTo(q);
      for(let j=a+1;j<b;j++){
        const v=loop[j]!;
        const dist=Math.abs((v.x-p.x)*(q.y-p.y)-(v.y-p.y)*(q.x-p.x))/len;
        if(dist>far){ i=j; far=dist; }
      }
      if(i<0) path.lineTo(q.x,q.y);
      else {fit(a,i);fit(i,b);}
    };
    const p=loop[0]!;
    path.moveTo(p.x,p.y);
    const mid=loop.length>>1;
    loop.push(p);
    fit(0,mid); fit(mid,loop.length-1);
  }
  const geometry=new THREE.ExtrudeGeometry(path.toShapes(),{
    depth:.185, bevelThickness:.027, bevelSize:.017, bevelSegments:2,
  });
  geometry.scale(-1,1,-1);
  return {geometry,center,r:Math.max(.12,d[anchor]!*10/n)};
}

const type = defineThreeScene({
  id:'a02', name:'雛のふところ', group:'encore', fov:53,
  description:'金属の峡谷を抜け、鏡文字の活字から朱の一字を刷る。四小節で内部に戻る。',
  short:'金属の隧道が巨大な活字に。朱の一撃、ドロップ',
  setup({scene, camera, uniforms}) {
    scene.background=new THREE.Color('#120a16');
    const {geometry,center,r}=outline();
    const distance={value:0};
    const alloy=new THREE.ShaderMaterial({
      uniforms:{...uniforms,distanceZ:distance},
      vertexShader:`
        varying vec3 P,N;
        void main(){
          vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
          P=p.xyz; N=mat3(modelMatrix*instanceMatrix)*normal;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`
        varying vec3 P,N;
        uniform float distanceZ,uHigh,uBeatPulse;
        float hash(vec2 a){ return fract(52.982*fract(dot(a,vec2(.06711056,.00583715)))); }
        void main(){
          vec3 n=normalize(N), v=normalize(cameraPosition-P), r=reflect(-v,n);
          float s=dot(r,normalize(vec3(-.63,1.,.3)))+.06*sin(distanceZ*3.);
          float k=.5+.5*sin(s*11.+.4*P.z);
          float stripe=pow(k,7.);
          float sheen=exp(-18.*abs(s-.27))+.43*exp(-12.*abs(s+.48));
          float cut=hash(gl_FragCoord.xy)-.5;
          vec3 c=mix(vec3(.017,.019,.03),vec3(.31,.39,.5),k);
          c+=vec3(.8,.97,1.0)*stripe+vec3(1.,.72,.45)*sheen;
          c+=vec3(1.,.03,.003)*(.26+uBeatPulse*.31)*pow(1.-abs(dot(n,v)),2.)*2.2;
          c*=.75+.25*abs(n.z);
          c+=vec3(.54,.012,.002)*pow(.5+.5*cos(P.z*9.+distanceZ*14.),9.)*(.6+uHigh);
          c*=.87+cut*.22+.07*sin(P.y*1115.);
          c=mix(vec3(.032,.003,.015),c,exp(.23*min(P.z-distanceZ+2.,0.)));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    });
    const count=32;
    const sorts=new THREE.InstancedMesh(geometry,alloy,count);
    sorts.frustumCulled=false;
    scene.add(sorts);
    const dummy=new THREE.Object3D();
    const slug=new THREE.Mesh(new THREE.BoxGeometry(10.2,10.2,4.4),new THREE.MeshStandardMaterial({color:0x273248,roughness:.65}));
    scene.add(slug);
    const light=new THREE.DirectionalLight(0xffe7bd,3);
    light.position.set(-5,3,5);
    scene.add(light,new THREE.HemisphereLight(0xe2faff,0x5d2319,.85));
    return {update(input){
      const p=cycle(input);
      const travel=p>.76 ? p-1 : p;
      const emerge=ease((p-.243)/.211)*(1-ease((p-.74)/.13));
      // The roller covers the reset. Match the roll on both sides of zero
      // and ease into a kick so the image never snaps to a new angle.
      const faceOn=ease((p-.392)/.116)*(1-ease((p-.74)/.13));
      const feed=travel-.045*Math.tanh(19*travel);
      const lean=input.beatPulse*Math.sin(Math.PI*input.beatPhase)*1.75;
      const pitch=r*1.34;
      sorts.count=emerge>.54 ? 1 : count;
      const z=THREE.MathUtils.lerp((feed-.229)*pitch*53,11.57/Math.min(1,camera.aspect),emerge);
      distance.value=Math.min(0,z);
      for(let i=0;i<sorts.count;i++) {
        dummy.position.set(0,0,-i*pitch-3.6*emerge*Number(i>0));
        dummy.rotation.z=i*.194+(1-emerge)*(.31*Math.sin(12*travel)-travel*6.28)+.085*lean*(1-emerge);
        dummy.scale.setScalar(1+.065*input.high*(1-emerge)*Math.sin(i*.61+travel*20));
        dummy.updateMatrix();
        sorts.setMatrixAt(i,dummy.matrix);
      }
      sorts.instanceMatrix.needsUpdate=true;
      const x=center.x*emerge, y=-center.y*emerge;
      slug.position.set(center.x,-center.y,-2.44);
      slug.visible=emerge>.54;
      camera.position.set(x+emerge*(1-faceOn)*6,y-emerge*(1-faceOn)*4,z);
      camera.lookAt(x,y,Math.min(-.05,z-1));
      camera.rotateZ(.21*(1-faceOn)+.055*lean);
    }};
  },
});

let paper:HTMLCanvasElement | undefined;
function proof(){
  const c=document.createElement('canvas'); c.width=c.height=1536;
  const g=c.getContext('2d')!;

  imprint(g,'雛',face,98,98,1340,1340,'#ffefc7');
  // Pinholes and flecks are fixed to the impression, independent of the camera.
  g.globalCompositeOperation='source-atop';
  let state=202403;
  function rand(){ state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296; }
  for(let i=0;i<48000;i++) {
    g.fillStyle=i%2?'#ffd4ad55':'#791d1744';
    const s=rand()**7*5+.7;
    g.fillRect(rand()*1536,rand()*1536,s,s*rand());
  }
  return c;
}

export default {
  ...type,
  render(c:CanvasRenderingContext2D, input:Parameters<typeof type.render>[1]){
    const {w,h}=input, p=cycle(input);
    const enter=ease((p-.545)/.106), leave=ease((p-.807)/.107);
    if(enter-leave<1) type.render(c,input);
    if(enter===0 || leave===1)return;
    const d=Math.min(w,h);
    const x=(w+.36*d)*(1-enter)-d*.18, end=(w+.36*d)*(1-leave)-d*.18;
    paper??=proof();
    c.save();
    c.beginPath();c.rect(x,0,end-x,h);c.clip();
    c.fillStyle='#ff361d';c.fillRect(0,0,w,h);
    c.drawImage(paper,(w-d)/2,(h-d)/2,d,d);
    c.restore();
    const roller=leave>0?end:x;
    const grad=c.createLinearGradient(roller-.126*d,0,roller+.115*d,0);
    for(const [u,col] of [[0,'#14020900'],[.17,'#170d10'],[.28,'#372d33'],[.44,'#fce8cf'],[.49,'#8b8376'],[.66,'#282022'],[.9,'#11090b'],[1,'#21060700']] as const)grad.addColorStop(u,col);
    c.fillStyle=grad;c.fillRect(roller-.126*d,0,.241*d,h);
  },
};
