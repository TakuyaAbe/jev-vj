import { defineThreeScene, THREE } from '../api';
import { cycle } from './score';

function rule(){
  const c=document.createElement('canvas');
  c.width=4096;c.height=240;
  const g=c.getContext('2d')!;
  const fill=g.createLinearGradient(0,0,0,240);
  ['#929797','#fff6d8','#bdb9ad','#ebe4d2','#555b55'].forEach((ink,i)=>fill.addColorStop(i/4,ink));
  g.fillStyle=fill; g.fillRect(0,0,4096,240);
  g.fillStyle='#1c2629';
  for(let i=0;i<300;i++){
    const x=i*13.5+20;
    g.fillRect(x,0,i%10===0?3:2,i%10===0?82:i%5===0?64:43);
    g.fillRect(x,240,2,i%10===0?-56:-28);
    if(i%10===0){
      g.font='bold 48px Helvetica,Arial,sans-serif';
      g.fillText(String(i/10),x-10,143);
    }
  }
  return new THREE.CanvasTexture(c);
}

export default defineThreeScene({
  id:'b17', group:'etude', name:'切り傷の街', fov:43,
  short:'製図台の傷が高層ビルに。定規が落とす日食',
  description:'薄く刻まれた切り跡から紙の街が隆起する。街灯がともる頃、真上を横切る定規が夜を連れてくる。',
  setup({scene,camera,uniforms}){
    let seed=702;
    function rand(){return ((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
    const guide={value:-12},night={value:0};
    const fragment = `
      uniform float guide,night,uBeatPulse,uHigh;
      varying vec3 pos;
      float hash(vec2 q){vec3 a=fract(q.xyx*vec3(.109,.147,.168)); a+=dot(a,a.yzx+26.36); return fract((a.x+a.y)*a.z);}
      float shade(){
        float d=pos.z-.18*pos.x-guide-(6.95-pos.y)*.85;
        return 1.-smoothstep(1.33,1.62,abs(d));
      }
      vec3 finish(vec3 day,vec3 dark) {
        return mix(day,dark,night)*(1.-.72*shade()) + .017*(hash(gl_FragCoord.xy)-.5);
      }
    `;
    const mat = document.createElement('canvas');
    mat.width=mat.height=2048;
    const c=mat.getContext('2d')!;
    c.fillStyle='#073f3b'; c.fillRect(0,0,2048,2048);
    for(let i=0;i<96;i++){
      const x=Math.round(i*2048/96);
      c.fillStyle=i%4===0?'#a1d5b7':'#367467';
      c.fillRect(x,0,i%4===0?2:1,2048); c.fillRect(0,x,2048,i%4===0?2:1);
      if(i%4===0) {
        c.font='12px Helvetica';c.fillText(String(i/4),x+4,17);
        c.fillText(String(i/4),4,x+17);
      }
    }
    for(let i=0;i<360;i++) {
      c.save();
      const x=rand()*2048,y=rand()*2048;
      c.translate(x,y); c.rotate(Math.round(rand()*4)*Math.PI/4+.07*rand());
      const width=20+rand()**4*1300;
      c.globalAlpha=.2+.42*rand();
      c.fillStyle='#071d21'; c.fillRect(0,1,width,2.5);
      c.fillStyle='#e2e5bc'; c.fillRect(0,0,width,.85);
      c.restore();
    }
    const towns:{x:number;z:number;h:number;w:number;d:number;when:number}[]=[];
    for(let row=-3;row<=3;row++) for(let col=-8;col<=8;col++) {
      if(col===0||rand()<.17)continue;
      const x=col*1.04+Math.sign(col)*.05, z=row*1.21;
      const h=.4+rand()**1.65*5.5*Math.exp(-.023*(x*x+z*z))*(1-.13*row);
      const w=.52+rand()*.43, d=.48+rand()*.5;
      const when=.07+.12*rand()+.14*Math.abs(x)/9+.08*(z+4)/8;
      towns.push({x,z,h,w,d,when});
      const k=2048/24;
      c.strokeStyle='#011b1e';c.lineWidth=5;
      c.strokeRect(1024+(x-w/2)*k,1024+(z-d/2)*k,w*k,d*k);
      c.strokeStyle='#dcebbb';c.lineWidth=1.4;
      c.strokeRect(1024+(x-w/2)*k,1024+(z-d/2)*k,w*k,d*k);
    }
    c.fillStyle='#fb5738'; c.fillRect(1021,20,6,2008);
    for(let j=0;j<5;j++) c.fillRect(990,490+j*14,68,7);
    const texture=new THREE.CanvasTexture(mat);
    texture.anisotropy=4;
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    const common={...uniforms,guide,night};
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(180,180),new THREE.ShaderMaterial({
      uniforms:{...common,grid:{value:texture}},
      vertexShader:`
        varying vec3 pos;
        void main(){pos=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}
      `,
      fragmentShader:fragment+`
        uniform sampler2D grid;
        void main(){
          vec3 g=texture2D(grid,vec2(.5)+vec2(pos.x,-pos.z)/24.).rgb;
          vec3 col=finish(g,g*vec3(.49,.58,.78)) * (1.-smoothstep(7.,32.,length(pos.xz)));
          gl_FragColor=vec4(col,1.);
        }`
    }));
    floor.rotation.x=-Math.PI/2; scene.add(floor);
    const blocks=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.ShaderMaterial({
      uniforms:common,
      vertexShader:`
        varying vec3 pos,n,st;
        varying float idx;
        void main(){
          pos=(instanceMatrix*vec4(position,1.)).xyz;
          n=normal; st=position+.5;
          idx=float(gl_InstanceID);
          gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
        }`,
      fragmentShader:fragment+`
        varying vec3 n,st; varying float idx;
        void main(){
          float salt=hash(vec2(idx,2.));
          vec3 stock=salt>.84 ? vec3(.98,.27,.09):vec3(.97,.912,.728);
          float lit=.68+.24*n.y+.23*n.x+.1*n.z;
          vec3 col=finish(stock*lit,vec3(.035,.086,.15)*lit);
          if(n.y<.5){
            vec2 q=vec2(abs(n.x)>.5?st.z:st.x,pos.y);
            vec2 cell=q*vec2(4.,4.5);
            vec2 edge=abs(fract(cell)-.5);
            float pane=(1.-smoothstep(.249,.29,edge.y))*(1.-smoothstep(.29,.34,edge.x));
            float light=hash(floor(cell)+idx*.57);
            float power=step(.42-.14*uBeatPulse,light)*night;
            vec3 warm=mix(vec3(1.,.29,.024),vec3(1.,.92,.47),light);
            col=mix(col,vec3(.036,.091,.106)+power*warm*(.89+.2*uHigh),pane);
            col*=.69+.31*smoothstep(0.,.43,pos.y);
          }else{
            float border=max(abs(st.x-.5),abs(st.z-.5));
            col*=1.-.44*step(.44,border);
            if(salt>.64 && border<.15) col=vec3(.96,.18,.04);
          }
          gl_FragColor=vec4(col,1.);
        }`
    }),towns.length);
    const shadows=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),
      new THREE.MeshBasicMaterial({color:0x010a15,transparent:true,opacity:.6,depthWrite:false}),towns.length);
    shadows.frustumCulled=blocks.frustumCulled=false;
    scene.add(blocks,shadows);
    const ruler = new THREE.Mesh(new THREE.BoxGeometry(31,.14,1.8),new THREE.MeshBasicMaterial({map:rule()}));
    ruler.rotation.y=-Math.atan(.18); scene.add(ruler);
    const o = new THREE.Object3D();
    const S=THREE.MathUtils.smoothstep;
    return {update(input){
      const p=cycle(input);
      const pull=S(p,.04,.56)-S(p,.80,1.);
      guide.value=p>.91?-19:-19+34*S(p,.49,.855);
      night.value=S(p,.5,.68)-S(p,.8,.93);
      ruler.visible=p<.89;
      ruler.position.set(0,6.95,guide.value);
      for(const [i,a] of towns.entries()){
        const growth=S(p,a.when,a.when+.13)-S(p,.74+a.when*.24,.87+a.when*.21);
        const height=Math.max(.002,growth*a.h*(1+.046*input.beatPulse));
        o.position.set(a.x,height/2-.006,a.z);
        o.rotation.set(0,0,0); o.scale.set(a.w,height,a.d);
        o.updateMatrix(); blocks.setMatrixAt(i,o.matrix);
        o.position.set(a.x,.003,a.z+.425*height);
        o.rotation.x=-Math.PI/2;
        o.scale.set(a.w,.85*height,1);
        o.updateMatrix(); shadows.setMatrixAt(i,o.matrix);
      }
      blocks.instanceMatrix.needsUpdate=shadows.instanceMatrix.needsUpdate=true;
      const azimuth=.55*Math.sin(2*Math.PI*p)*pull;
      const scale=Math.max(1,1.64/camera.aspect);
      camera.position.set(Math.sin(azimuth)*13.8*scale,5+5.8*pull*scale,
                          1.1+pull*(14*scale*Math.cos(azimuth)-1.1));
      camera.lookAt(0,pull*1.55,0);
    }};
  }
});
