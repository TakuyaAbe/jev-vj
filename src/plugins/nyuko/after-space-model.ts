import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { RenderInput } from '../../types';
import { TAU, ramp } from './print-tools';

const {sin,cos,PI,sqrt,abs}=Math;
const pearl=0xffefd4,rose=0xff407e,ice=0x8fd8fd,coal=0x192338,gold=0xe39938,jade=0x7de5ab;
export const modelNames=['水引暗渠','磯の櫛','象嵌の月','片羽の扇','振子桜','南門式鍵盤','雪の骨格','七段の渦','桃色位相','銀河の織機'] as const;
export const modelSkies=['#37152b','#112940','#273748','#471327','#162235','#372413','#132745','#2c1044','#5d193c','#15322c'];

// A shared stockroom of pressed sheet, pearls and fine wire. Reflections come
// from two strips in the ceiling, a blue side light and a warm floor bounce.
export function nightModels(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1280/686,.05,95);
  const material=new T.ShaderMaterial({
    uniforms:{power:{value:1}},
    vertexShader:`
      varying vec3 n,v,pigment;
      void main(){
        mat3 basis=mat3(instanceMatrix);
        vec3 ns=normal / vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
        n=normalize(basis*ns);
        vec4 p=instanceMatrix*vec4(position,1.);
        v=cameraPosition-p.xyz;
        pigment=instanceColor;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 n,v,pigment;
      uniform float power;
      void main(){
        vec3 N=normalize(n), V=normalize(v), R=reflect(-V,N);
        float key=max(0.,dot(N,normalize(vec3(-.4,.76,.7))));
        float edge=pow(1.-max(0.,dot(N,V)),3.);
        vec3 col=pigment*(.16+.77*key+.18*max(R.y,0.));
        float bar=abs(R.y+.14*R.x-.48);
        float white=1.-smoothstep(.018,.062,bar);
        white+=.48*exp(-7.*bar)+.6*exp(-90.*abs(bar-.136));
        col+=power*(.24+pigment)*white*vec3(1.,.92,.82);
        col+=power*(.08+pigment)*exp(-14.*abs(R.x-.82))*vec3(.15,1.,1.7);
        col+=edge*(.09+pigment)*vec3(.39,.58,.96);
        col+=vec3(.24,.043,.024)*pow(max(0.,-R.y),6.);
        col=mix(col,vec3(.008,.005,.019),smoothstep(14.,47.,length(v)));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  function batch(shape:T.BufferGeometry,count:number){
    const mesh=new T.InstancedMesh(shape,material,count);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;scene.add(mesh);
    mesh.setColorAt(0,new T.Color(1,1,1));
    mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
    return mesh;
  }
  const block=batch(new RoundedBoxGeometry(2,2,2,1,.095),650);
  const bead=batch(new T.SphereGeometry(1,16,12),500);
  const ring=batch(new T.TorusGeometry(1,.014,6,72),80);
  // One atlas and one draw for the key legends. A legend travels in the
  // same local plane as its cap, including when the rows lift off the bed.
  const caps=[
    ['esc','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12','◀','▶'],
    [...'~1234567890-=','⌫'],
    ['⇥',...'QWERTYUIOP[]','＼'],
    ['⇪',...'ASDFGHJKL;\'','↵'],
    ['⇧',...'ZXCVBNM,./','⇧'],
    ['fn','⌥','⌘','minamimon','⌘','⌥','←','→'],
  ].flat();
  const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=384;
  const face=atlas.getContext('2d')!;
  face.fillStyle='white';face.textBaseline='middle';face.textAlign='center';
  caps.forEach((key,i)=>{
    face.font=(key==='minamimon'?'12px':'bold 46px')+' "Helvetica Neue",sans-serif';
    face.fillText(key,32+i%16*64,34+Math.floor(i/16)*64,61);
  });
  const map=new T.CanvasTexture(atlas);
  const enamel=new T.ShaderMaterial({
    uniforms:{atlas:{value:map}},
    vertexShader:`
      varying vec2 st;
      varying vec3 ink;
      void main(){
        float k=float(gl_InstanceID);
        st=(vec2(mod(k,16.),5.-floor(k/16.))+uv)/vec2(16.,6.);
        ink=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec2 st;
      varying vec3 ink;
      void main(){
        float coverage=texture2D(atlas,st).a;
        if(coverage<.03) discard;
        gl_FragColor=vec4(ink,coverage);
        #include <colorspace_fragment>
      }`,transparent:true,depthWrite:false,
  });
  const legends=batch(new T.PlaneGeometry(2,2),caps.length);
  legends.material=enamel;
  const all=[block,bead,ring,legends];
  const node=new T.Object3D(),color=new T.Color();
  function place(mesh:T.InstancedMesh,col:number,x:number,y:number,z:number,w:number,h=w,d=w,rx=0,ry=0,rz=0){
    node.position.set(x,y,z);node.scale.set(w,h,d);node.rotation.set(rx,ry,rz,'YXZ');
    node.updateMatrix();
    mesh.setMatrixAt(mesh.count,node.matrix);
    mesh.setColorAt(mesh.count++,color.setHex(col));
  }
  function aim(x:number,y:number,z:number,roll=0,tx=0,ty=0,tz=0,fov=40){
    camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);
    camera.rotateZ(roll);camera.fov=fov;camera.updateProjectionMatrix();
  }
  function move(i:number,b:number,a:RenderInput){
    for(const mesh of all)mesh.count=0;
    const t=b*TAU/64,beat=a.beatPulse,low=a.bass;
    const part=(at:number)=>ramp(b,at-10,at+2)-ramp(b,at+5,at+16);
    const open=part(16),breakup=part(32),end=part(48);
    material.uniforms.power!.value=.74+.36*a.high+.13*beat;
    switch(i){
      case 0:{
        // Pass between hoops. A collapse on the vertical axis leaves a slit
        // and the three running strands can briefly be seen separately.
        aim(.42*sin(2*t),.26*cos(3*t),1,.52*sin(t*2)+2*PI*end,0,0,-8,73+open*22);
        for(let j=0;j<40;j++){
          const z=(j+b*.625)%40,u=z*PI/8-t*3;
          const x=1.1*sin(z*.28+t)*open+.4*cos(3*t+.35*z),y=.66*cos(.36*z-t)*end;
          const r=2.2+.27*cos(u*2)+.18*low,ry=r*(1-.68*breakup);
          place(ring,j%4?coal:j%8?gold:pearl,x,y,1.7-z,r,ry,r,0,0,0);
          for(let k=0;k<3;k++){
            const q=k*TAU/3+u*.8+cos(z*.49)*open;
            place(bead,[rose,jade,pearl][k]!,x+r*cos(q),y+ry*sin(q),1.7-z,.13,.13,.46,0,0,q);
          }
        }
        break;
      }
      case 1:{
        // A tide of piano wire takes the imprint of a passing wave.
        aim(6*sin(t),3-2*open+6*breakup,9+3*end,.12*sin(3*t));
        for(let j=0;j<53;j++){
          const x=(j-26)*.205;
          for(let k=0;k<6;k++){
            const u=x*1.24+t*6-k*.29;
            const z=k*.41-1+breakup*sin(x*2+t)*1.4;
            const h=1.08+.84*cos(u)+.52*(1+sin(k+x*.74-t*4))*open+.2*low;
            const y=-1.72+h*.5+end*.72*cos(x*1.4+k*.3+t*5);
            place(block,j%11===0?rose:k%2?ice:0x145e9e,x,y,z,.065,h,.155,end*.82*sin(u),0,open*.11*sin(u));
            place(bead,gold,x,y+h+.11,z,.068+.02*beat);
          }
        }
        break;
      }
      case 2:{
        // Three sheets of mochi rise through a gauge. Keep a round negative
        // in their centre so the moon is still visible from overhead.
        aim(6.7*cos(t),6.3+6*breakup,7.5*sin(t)+.2,.1*sin(2*t),0,0,0,49);
        const f=2+open*TAU/4;
        for(let k=0;k<3;k++){
          const y=(k-1)*(.46+1.16*open+.62*end);
          for(let j=-5;j<=5;j++)for(let l=-5;l<=5;l++){
            if(abs(j)+abs(l)>7 || j*j+l*l<4)continue;
            const rot=f+(k-1)*t*2+end*.06*(j*j+l*l);
            const x=(j*cos(rot)-l*sin(rot))*.585,z=(j*sin(rot)+l*cos(rot))*.585;
            const lift=sin(t*6+j*.56+l*.46)*(.08+.68*end);
            place(block,[jade,pearl,rose][k]!,x,y+lift,z,.282,.196,.282,0,-rot);
          }
        }
        place(bead,gold,0,.93+1.5*sin(t*2)+.28*beat,0,.9+.13*low);
        break;
      }
      case 3:{
        aim(3.5*sin(t),.2+4*breakup,11-2*end,.18*sin(2*t));
        for(let j=0;j<73;j++){
          const u=(j-36)/36,r=u*(1.27+open*1.67+.09*sin(4*t));
          const x=sin(r),y=cos(r),w=2.41+.18*sin(17*r+t*3)+.13*low;
          const shift=-1.48*(1-open)+.38*breakup*cos(u*8+t*2);
          const z=.75*sin(r*3+t*3)*(.36+breakup)+u*end*2.4;
          place(block,j%5?0x842031:gold,x*w,y*w+shift,z,.028,w,.036,0,0,-r);
          const mid=w*1.62;
          place(block,j%2?0xc30d29:0xff7455,x*mid,y*mid+shift,z,.113+.053*open,.34*w,.027,.12*sin(r*5),j%2?.45:-.45,-r);
          place(bead,pearl,2*w*x,2*w*y+shift,z,.045+.024*a.high);
        }
        break;
      }
      case 4:{
        aim(2*cos(2*t),-1.6+end*5,10-2*open,.17*sin(t));
        for(let j=0;j<63;j++){
          const u=(j-31)/31,v=t*5+u*PI*(1+open*2);
          const len=3.4+1.15*cos(u*7+t*2)+.2*sin(v*4);
          const r=(.39+.68*breakup+low*.28)*sin(v),x=4.3*u,y=2.51,z=-1.4*cos(u*5+t*2);
          place(block,0xc59989,x+len*.5*sin(r),y-len*.5*cos(r),z,.012,len*.5,.012,0,0,r);
          for(let k=0;k<5;k++){
            const p=TAU*k/5+t+j,s=.13+.13*end+.04*beat;
            place(bead,k%2?rose:0xffb5bd,x+len*sin(r)+s*sin(p),y-len*cos(r)+s*cos(p),z,s*.69,s,s*.43,.47,0,-p);
          }
        }
        break;
      }
      case 5:{
        // Cherry switches. Key widths are in keyboard units. The leading
        // edge of the wave presses a cap and exposes the stem of its neighbour.
        aim(4.1*sin(t)-1.3,7.7-4.5*breakup,8.2+1.9*open,-.13+.39*end,0,0,0,39);
        const at=4.38*sin(5*t),row=1.4*cos(3*t);
        const spacing=.735,tilt=sin(4*t)*.28;
        const wave=(x:number,z:number)=>{
          const d=sqrt((at-x)**2+(row-z)**2);
          return .81*open*sin(x*1.42+z+4*t)+breakup*1.32*sin(x+t*3)+end*.53*cos(z*1.6+t*5)
            +.48*low*sin(d*2.1-8*t)-.23*beat*Math.exp(-d*d);
        };
        place(block,0x34445b,0,-1.2-breakup-open,-.05,5.83,.24,2.5);
        place(block,0x090914,0,-.98-breakup-open,-.05,5.62,.05,2.32);
        const rows=[
          [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
          [1,1,1,1,1,1,1,1,1,1,1,1,1,2],
          [1.5,1,1,1,1,1,1,1,1,1,1,1,1,1.5],
          [1.75,1,1,1,1,1,1,1,1,1,1,1,2.25],
          [2.25,1,1,1,1,1,1,1,1,1,1,2.75],
          [1.25,1.25,1.25,6.25,1.25,1.25,1.25,1.25],
        ];
        rows.forEach((keys,k)=>{
          let left=-7.5;
          keys.forEach((units,j)=>{
            const space=units>6,red=k===0&&!j||k===3&&units>2;
            const x=(left+units*.5)*spacing,z=(k-2.5)*spacing-(k===0?.16:0);
            left+=units;
            const y=wave(x,z)-.33+.16*end*((j+2*k)%4);
            const w=units*spacing*.5-.034;
            const col=red?0xfb2542:space?0xffbea4:k===0||units>1?0x8090a2:pearl;
            const rot=space?0:breakup*tilt*cos(x);
            place(block,0x384354,x,y-.34,z,w,.14,.31);
            place(block,red?pearl:rose,x,y-.19,z,.135,.18,.14);
            place(block,col,x,y,z,w,.145,.327,0,rot);
            place(block,col,x,y+.15,z,w*.9,.034,.29,0,rot);
            const ink=col===pearl||space?0x151627:0xfaf5e5;
            const dx=space?0:-w*.41,dz=space?0:-.079;
            place(legends,ink,x+dx*cos(rot)+dz*sin(rot),y+.19,z-dx*sin(rot)+dz*cos(rot),
              space?.85:.156,space?.75:.156,1,-PI/2,rot);
            if(k===3&&(j===4||j===7))place(block,coal,x,y+.20,z+.16,.107,.015,.03);
          });
        });
        const fly=b%1,dy=wave(at,row)+.46+fly*(1-fly)*(4.6+2*open);
        place(bead,0xff1949,at,dy,row,.49,.47-.055*beat,.49);
        place(block,0x705039,at+.098,dy+.57,row,.024,.341,.024,0,0,-.28);
        place(bead,jade,at+.42,dy+.84,row,.37,.049,.15,0,.4,.24);
        break;
      }
      case 6:{
        aim(3.6*sin(t),2.1*cos(2*t),10-2.9*open,.12*sin(t*3));
        for(let k=0;k<13;k++){
          const z=(k-6)*(.23+.52*breakup),phi=t*2+k*(.025+open*.22);
          const r=2.22+.47*sin(k*.43+t*4)+low*.3;
          for(let j=0;j<6;j++){
            const u=TAU*j/6+phi,y=sin(u),x=cos(u);
            place(block,k%4?ice:pearl,x*r*.6,y*r*.6,z,.021,r*.6,.021,0,0,u-PI/2);
            for(const d of [-1,1]){
              const q=u+d*(.88+end*1.46);
              place(block,j%2?0x3378b3:0x548eaf,x*r+.37*cos(q),y*r+.37*sin(q),z,.032,.39,.024,0,0,q-PI/2);
            }
            place(bead,k%4?0x244489:gold,x*r*1.25,y*r*1.25,z,.095+.034*beat);
          }
        }
        break;
      }
      case 7:{
        const dist=9.66-3.1*breakup;
        aim(dist*cos(t*2),2.1+7.7*open,dist*sin(t*2),.4*breakup);
        for(let j=0;j<196;j++){
          const u=j/195,h=(u-.5)*5.1,q=j*TAU/28-t*3;
          const r=2.12+.78*sin(u*TAU*2+t*3)+.22*low;
          const z=(r+breakup*sin(q*3))*sin(q),x=r*cos(q),y=h*(1-.8*open)+.74*end*cos(4*q+t*2);
          place(block,j%28<2?gold:0xe22e54,x,y,z,.475,.043,.173,0,-q);
          place(bead,j%7?pearl:gold,x+.52*cos(q),y+.26+.11*beat,z+.52*sin(q),.074);
        }
        break;
      }
      case 8:{
        aim(1.84*sin(t*2),1.4*cos(t*3),10-1.8*breakup,PI*2*end);
        for(let j=0;j<424;j++){
          const u=(j+.5)/424,phi=j*2.39996+t*4;
          const r=2.8*sqrt(1-(u*2-1)**2);
          const v=(u-.5)*5.5;
          const q=phi+open*v*.84;
          const envelope=.87+.24*cos(5*q+v+t*3)+low*.11;
          const x=(r*envelope+breakup)*sin(q),z=r*cos(q);
          const y=v*(1-.65*breakup)+end*.9*sin(phi+t);
          const s=(.17+.071*cos(phi*5+v*3+t)+.031*beat)*(1-.35*open);
          place(bead,j%21===0?gold:j%6===0?pearl:rose,x,y,z,s,s*(1+end),s*.73,0,q,q);
        }
        break;
      }
      case 9:{
        aim(-3.4+4.5*sin(t),3.5+4*end,8.4-1.89*open,.26*cos(t));
        for(let j=0;j<34;j++)for(let k=0;k<15;k++){
          const x=(j-16.5)*.295,z=(k-7)*.37;
          const wave=(x:number)=>.92*sin(x*.93+z+t*4)+.8*open*sin(2*x-z+t*6)+breakup*cos(z*2+t)*1.55;
          const y=wave(x)+.1*low;
          const angle=Math.atan2(wave(x+.1)-wave(x-.1),.2);
          place(block,k%4===0?gold:k%2?0x12645d:jade,x,y,z,.188,.039,.164,end*.79,0,angle);
        }
        break;
      }
    }
    for(const mesh of all){
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor!.needsUpdate=true;
    }
  }
  return {scene,camera,move,dispose(){
    for(const item of all){item.geometry.dispose();item.dispose()}
    material.dispose();map.dispose();enamel.dispose();
  }};
}
