import { defineThreeScene, THREE } from '../api';
import { cycle } from './score';

const pi=Math.PI;
function ease(t:number, a:number,b:number) {
  const x=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return x*x*(3-2*x);
}

// Paint all six leaves on one piece of foil; the creases will divide them.
function kimpaku() {
  const c=document.createElement('canvas');
  c.width=1728; c.height=1000;
  const g=c.getContext('2d')!;
  const foil=g.createLinearGradient(0,0,1728,1000);
  for(const [u,col] of [[0,'#e1a620'],[.2,'#fff0a4'],[.44,'#bd750b'],[.56,'#ffcf4c'],[.9,'#ffed95'],[1,'#dcac44']] as const) foil.addColorStop(u,col);
  g.fillStyle=foil; g.fillRect(0,0,1728,1000);
  let seed=306;
  const rnd=()=> (seed=Math.imul(48271,seed)>>>0)/4294967296;
  for(let i=0;i<12;i++) for(let j=0;j<8;j++) {
    g.fillStyle='rgba(88,43,0,'+(rnd()*.14)+')'; g.fillRect(i*144,j*144,145,145);
    g.fillStyle='rgba(255,237,150,.32)'; g.fillRect(i*144,j*144,1,145);
  }
  const dot=(x:number,y:number,r:number,color:string)=>{
    g.beginPath(); g.arc(x,y,r,0,pi*2); g.fillStyle=color; g.fill();
  };
  dot(1094,395,269,'#f23524');
  const ink='#22182a';
  function branch(x:number,y:number,t:number,n:number,r:number) {
    const rot=t+.19*(rnd()-.5);
    const u=x+Math.cos(rot)*n, v=y+Math.sin(rot)*n;
    g.lineCap='round';
    g.strokeStyle=ink;
    g.lineWidth=r;
    g.beginPath(); g.moveTo(x,y); g.lineTo(u,v); g.stroke();
    if(r>5) {
      branch(u,v,rot-.48+rnd()*.6,n*.85,r*.73);
      branch(u,v,rot+.36+rnd()*.45,n*.69,r*.57);
    } else if (rnd()<.72) {
      g.save(); g.translate(u,v); g.rotate(rnd()*6);
      const size=12+rnd()*24, face=rnd()<.8?'#fdf0d5':'#ec4d45';
      for(let i=0;i<5;i++){
        dot(size,0,.72*size,face);
        g.rotate(pi*.4);
      }
      dot(0,0,.42*size,ink);
      for(let i=0;i<11;i++){
        dot(size*.44,0,1.85,'#ffc46b');
        g.rotate(2*pi/11);
      }
      g.restore();
    }
  }
  branch(-5,989,-1.17,282,72);
  branch(1755,1058,-1.96,240,49);
  for(let i=0;i<37000;i++) {
    g.fillStyle=i%2?'rgba(130,44,0,.19)':'rgba(255,249,194,.32)';
    g.fillRect(1728*rnd(),1000*rnd(),rnd()*3,rnd()*3);
  }
  for(let i=0;i<6;i++) {
    g.strokeStyle=ink; g.lineWidth=10; g.strokeRect(i*288,0,288,1000);
    g.lineWidth=4; g.strokeRect(i*288+10,10,268,980);
  }
  const texture=new THREE.CanvasTexture(c);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}

// A soft box above and narrow reflections from the studio's side walls.
// The silver and the folded spring steel share the same room.
function metal(silver:boolean) {
  return new THREE.ShaderMaterial({
    side:THREE.DoubleSide,
    uniforms:{ silver:{value:silver} },
    vertexShader:`
      varying vec3 pos,N;
      void main(){
        pos=(modelMatrix*vec4(position,1.)).xyz;
        N=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }
    `,
    fragmentShader:`
      varying vec3 pos,N;
      uniform bool silver;
      void main(){
        vec3 eye=normalize(cameraPosition-pos);
        vec3 n=normalize(N);
        vec3 r=reflect(-eye,n);
        float edge=pow(1.-abs(dot(n,eye)),3.);
        float top=smoothstep(.15,.4,r.y);
        float soft=exp(-pow(abs(r.x-.4*r.y+.42)*5.,2.));
        float strip=exp(-abs(r.y+.51)*45.)+exp(-abs(r.x-.76)*21.);
        vec3 env=mix(vec3(.23,.14,.16),vec3(.45,.72,.91),top);
        env*=.22+.74*smoothstep(-.25,.2,abs(r.y)-.17);
        env+=vec3(1.,.93,.86)*(soft+strip*1.8+edge*.6);
        env+=vec3(.65,.27,.24)*smoothstep(.54,.95,-r.y);
        vec3 black=vec3(.008,.006,.013)+env*.046+vec3(.20,.23,.30)*(strip+edge);
        gl_FragColor=vec4(silver?env:black,1.);
        #include <colorspace_fragment>
      }
    `,
  });
}

export default defineThreeScene({
  id:'c07', group:'etude',name:'クリップの求愛',fov:35,
  description:'二つの黒いダブルクリップが銀の脚を広げて踊る。つまんだ一枚の紙が金屏風になる。',
  short:'ダブルクリップの求愛ダンス。合図で金屏風が開く',
  setup({scene,camera}) {
    const black=metal(false), silver=metal(true);
    const dark=new THREE.MeshBasicMaterial({color:0x111019});
    const V=THREE.Vector3;
    // Thin folded plate, viewed through the opening at either end.
    const cross = new THREE.Shape();
    cross.moveTo(-.162,.025); cross.lineTo(-.604,1.254);
    cross.quadraticCurveTo(-.66,1.43,-.44,1.43);
    cross.lineTo(.44,1.43); cross.quadraticCurveTo(.66,1.43,.604,1.254);
    cross.lineTo(.162,.025); cross.lineTo(.113,.045);
    cross.lineTo(.544,1.27); cross.quadraticCurveTo(.58,1.377,.44,1.377);
    cross.lineTo(-.44,1.377); cross.quadraticCurveTo(-.58,1.377,-.544,1.27);
    cross.lineTo(-.113,.045); cross.closePath();
    const body=new THREE.ExtrudeGeometry(cross,{depth:2.32,bevelThickness:.012,bevelSize:.014,bevelSegments:3});
    body.translate(0,0,-1.16); body.rotateY(pi/2);
    // Wire handles approach from inside each split knuckle, then turn
    // through a narrow waist into a broad round loop at the resting end.
    const points=[
      [-1.10,0],[-.51,0],[-.427,-.09],[-.365,-.395],[-.57,-1.42],
      [-.58,-1.735],[-.40,-1.934],[0,-1.991],[.40,-1.934],
      [.58,-1.735],[.57,-1.42],[.365,-.395],[.427,-.09],[.51,0],[1.1,0],
    ].map(([x,y])=>new V(x!,y!,0));
    const wire=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),100,.059,12);
    const hinge=new THREE.CylinderGeometry(.116,.116,.66,32).rotateZ(pi/2);
    const insert=new THREE.CylinderGeometry(.077,.077,.672,32).rotateZ(pi/2);
    const clips=[-1,1].map(s=>{
      const clip=new THREE.Group(); scene.add(clip);
      clip.add(new THREE.Mesh(body,black));
      const legs=[-1,1].map(j=>{
        for(const m of [-1,1]) for(const part of [new THREE.Mesh(hinge,black),new THREE.Mesh(insert,dark)]){
          part.position.set(.826*m,.012,.17*j); clip.add(part);
        }
        const leg=new THREE.Mesh(wire,silver);
        leg.position.z=.17*j; clip.add(leg);
        return leg;
      });
      return {s,clip,legs};
    });
    const texture=kimpaku();
    const gilded=new THREE.MeshStandardMaterial({map:texture,roughness:.63,side:THREE.DoubleSide});
    const leaves=Array.from({length:6},(_,i)=>{
      const geo=new THREE.PlaneGeometry(1.62,5.58);
      const uv=geo.getAttribute('uv');
      for(let j=0;j<4;j++) uv.setX(j,(uv.getX(j)+i)/6);
      const panel=new THREE.Mesh(geo,gilded); scene.add(panel);
      return panel;
    });
    scene.add(new THREE.AmbientLight(0xfff6ef,1.45));
    const key=new THREE.DirectionalLight(0xfffaf2,2.78);
    key.position.set(-5,3,3); scene.add(key);
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(130,130),new THREE.ShaderMaterial({
      uniforms:{ feet:{value:new THREE.Vector2(3,3)}, reveal:{value:0} },
      vertexShader:`varying vec3 P; void main(){
        P=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
      fragmentShader:`
        varying vec3 P;
        uniform vec2 feet;
        uniform float reveal;
        void main(){
          vec2 d=P.xz; d.x-=.52*d.y;
          d.x+=.15; d.y+=.33;
          vec2 a=(d+vec2(feet.x,0.))*vec2(.61,1.31);
          vec2 b=(d-vec2(feet.y,0.))*vec2(.61,1.31);
          float shade=exp(-dot(a,a))+exp(-dot(b,b));
          shade+=reveal*exp(-d.y*d.y*.47)*(1.-smoothstep(3.3,5.1,abs(d.x)));
          vec3 pink=mix(vec3(1.,.64,.63),vec3(.85,.24,.20),smoothstep(1.,16.,length(P.xz*vec2(.7,.32))));
          vec3 c=mix(pink,vec3(.12,.022,.044),min(.83,.62*shade));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }
      `,
    }));
    floor.rotation.x=-pi/2; scene.add(floor);
    scene.background=new THREE.Color(0xed826e);
    return {
      update(input) {
        const beat=cycle(input)*16;
        const meet=ease(beat,1,7.34)-ease(beat,13,15.7);
        const reveal=ease(beat,7.68,10.06)-ease(beat,12.52,14.34);
        const flight=ease(beat,7,8.1)-ease(beat,13.76,15.2);
        const dance=1-flight;
        const angle=1.55-1.18*reveal;
        const width=1.62*Math.cos(angle),depth=1.62*Math.sin(angle);
        for(let i=0;i<6;i++){
          const panel=leaves[i]!;
          panel.visible=reveal>.001;
          panel.rotation.y=(i%2?-1:1)*angle;
          panel.position.set((i-2.5)*width,2.80,.29-depth*.5);
          panel.scale.y=.035+.965*Math.sqrt(reveal);
        }
        const feet=floor.material.uniforms.feet!.value as THREE.Vector2;
        floor.material.uniforms.reveal!.value=reveal;
        for(const {s,clip,legs} of clips) {
          const phrase=beat*pi+(s>0?.5:0);
          const tap=Math.abs(Math.sin(phrase));
          const swing=Math.sin(phrase*2);
          const widthX=3.38-1.99*meet;
          const x=widthX*dance+(3*width+.085)*flight;
          const spread=.36+.59*tap+.12*input.beatPulse*input.intensity;
          const hop=.68*tap**2*(1+.35*input.bass);
          clip.position.set(s*x,(.068+1.99*Math.cos(spread)+hop)*dance+(2.81+.17*Math.sin(beat*pi))*flight,.29);
          clip.rotation.order='ZXY';
          clip.rotation.z=-s*(1.57*flight+dance*(.22*swing-.31*meet));
          clip.rotation.x=.08*swing*dance;
          clip.rotation.y=s*(.47+.37*Math.sin(phrase))*dance;
          legs[0]!.rotation.x=spread*dance+2.3*flight;
          legs[1]!.rotation.x=-spread*dance+2.8*flight;
          if(s<0) feet.x=x; else feet.y=x;
        }
        const orbit=Math.sin(beat*pi/8);
        camera.position.set(2.6*orbit,6.88+1.14*orbit-1.5*reveal,(12.1-2*meet+3.96*reveal)*Math.max(1,1.68/camera.aspect));
        camera.lookAt(0,2.21+.61*reveal,0);
        camera.rotateZ(.046*orbit);
      },
    };
  },
});
