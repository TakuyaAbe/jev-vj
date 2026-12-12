import * as T from 'three';
import type { RenderInput } from '../../types';

const {sin, cos, PI, pow} = Math;
const turn = 2 * PI;
const V = T.Vector3;
const gold = 0xffb33c, red = 0xe30e36, ivory = 0xfff1cf, black = 0x19152f;
export function ramp(b:number, l:number, h:number) {
  const x = Math.max(0,Math.min(1,(b-l)/(h-l)));
  return x*x*(3-2*x);
}
export type Motion = (b:number, a:RenderInput) => void;
type Rig = { world:T.Group, camera:T.PerspectiveCamera };
function view(camera:T.PerspectiveCamera,x:number,y:number,z:number, target=0) {
  camera.position.set(x,y,z);
  camera.lookAt(0,target,0);
}
function power(b:number,a:RenderInput){
  return .54*a.bass+.26*a.beatPulse+.2*Math.exp(-5*(b%1));
}

// A studio reflected in the surface: two long light boxes and a warm horizon.
// The same lighting program handles the instanced ornaments and the silk maps.
function surface(hex:number, shine=.38, map:T.Texture|null=null) {
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    defines:map ? {PRINTED:1} : {},
    uniforms:{pigment:{value:new T.Color(hex)},gloss:{value:shine},printMap:{value:map}},
    vertexShader:`
      varying vec3 N,P;
      varying vec2 st;
      void main(){
        vec3 n=normal;
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
          n=mat3(instanceMatrix)*n;
        #endif
        N=normalMatrix*n;
        st=uv;
        vec4 eye=modelViewMatrix*p;
        P=eye.xyz;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec3 N,P;
      varying vec2 st;
      uniform vec3 pigment;
      uniform float gloss;
      uniform sampler2D printMap;
      void main(){
        vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
        vec3 view=normalize(-P);
        vec3 refl=reflect(-view,n);
        vec3 base=pigment;
        #ifdef PRINTED
          base*=texture2D(printMap,st).rgb;
        #endif
        float edge=pow(1.-max(0.,dot(view,n)),3.);
        float key=max(0.,dot(n,normalize(vec3(-.62,.87,.55))));
        float rim=max(0.,dot(n,normalize(vec3(.65,.32,-.7))));
        float strip=1.-smoothstep(.035,.14,abs(refl.y+.19*refl.x-.53));
        float band=1.-smoothstep(.02,.11,abs(refl.x-.34*refl.y+.63));
        float spot=pow(max(0.,dot(refl,normalize(vec3(-.58,.31,.68)))),33.);
        vec3 sky=mix(vec3(.19,.18,.29),vec3(.61,.57,.54),n.y*.5+.5);
        vec3 color=base*(sky+key*.94+rim*.54);
        color+=gloss*(.6*strip+.45*band+spot*1.1)*mix(base,vec3(1.),.65);
        color+=edge*(vec3(.32,.58,.94)*gloss+.12*base)+pow(rim,4.)*.46*vec3(1.,.56,.38);
        color=mix(color,vec3(.009,.007,.024),smoothstep(10.,37.,length(P))*.95);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
}
function solid(parent:T.Object3D, geo:T.BufferGeometry, shade:T.Material) {
  const m = new T.Mesh(geo,shade);
  parent.add(m);
  return m;
}

// UV patches share vertices. Live deformations reuse their index and normal buffers.
type Patch = (u:number,v:number,out:T.Vector3) => void;
function patch(cols:number,rows:number,sculpt:Patch) {
  const g = new T.BufferGeometry();
  const points = new T.BufferAttribute(new Float32Array((cols+1)*(rows+1)*3),3);
  const uv = new T.BufferAttribute(new Float32Array(points.count*2),2);
  const indices:number[]=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const id=j*(cols+1)+i;
    uv.setXY(id,i/cols,j/rows);
    if(i<cols&&j<rows)indices.push(id,id+1,id+cols+1,id+1,id+cols+2,id+cols+1);
  }
  g.setIndex(indices);g.setAttribute('position',points);g.setAttribute('uv',uv);
  const temp=new V();
  function alter(){
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      sculpt(i/cols,j/rows,temp);
      points.setXYZ(j*(cols+1)+i,temp.x,temp.y,temp.z);
    }
    points.needsUpdate=true;
    g.computeVertexNormals();
  }
  alter();
  return {g,alter};
}

function tube(path:T.Vector3[], n:number, thickness:number, closed=false, sides=8) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(path,closed),n,thickness,sides,closed);
}

// Three bundles of hand-laid filaments orbit a moving frame on a closed trefoil.
function knot({world,camera}:Rig): Motion {
  const bands:T.BufferGeometry[]=[];
  const thread=[surface(red,.38),surface(ivory,.22),surface(0x1cbab7,.32)];
  const gilt=surface(gold,.95);
  function center(t:number) {
    const r=1.62+.68*cos(t*3);
    return new V(r*sin(2*t),r*cos(2*t),.84*sin(t*3));
  }
  const frame=Array.from({length:420},(_,j)=>{
    const t=j/420*turn, o=center(t);
    const d=center(t+.001).sub(center(t-.001)).normalize();
    const n=new V(-d.y,d.x,0).normalize();
    return {t,o,n,m:new V().crossVectors(d,n)};
  });
  for(let k=0;k<3;k++)for(let wire=0;wire<5;wire++){
    const path=frame.map(({t,o,n,m})=>{
      const phase=t*20+k*turn/3, fine=t*49+wire*turn/5;
      return o.clone().addScaledVector(n,.238*cos(phase)+.096*cos(fine))
        .addScaledVector(m,.238*sin(phase)+.096*sin(fine));
    });
    const strand=tube(path,630,wire===0?.062:.094,true,7);
    bands.push(strand);
    solid(world,strand,wire===0?gilt:thread[k]!);
  }
  // Bézier cage becomes the last spinning thread.
  const cage = new T.LineLoop(new T.BufferGeometry().setFromPoints(frame.map(f=>f.o)),
    new T.LineDashedMaterial({color:0xff9222,dashSize:.09,gapSize:.06}));
  cage.computeLineDistances();world.add(cage);
  return (b,a)=>{
    const p=power(b,a),r=ramp(b,0,5)-ramp(b,14,16);
    for(let j=0;j<bands.length;j++){
      const end=Math.floor((.21+.79*ramp(r,.006*j,1))*630);
      bands[j]!.setDrawRange(0,end*7*6);
    }
    const orbit=ramp(b,4,14);
    world.rotation.set(.23+.37*sin(b*PI/4),turn*orbit,.2*sin(b*PI/2)+turn*b/16);
    world.scale.setScalar(1+p*.064);
    view(camera,0,.6,8.9-3.15*pow(sin(PI*orbit),6));
  };
}

function print(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  paint(canvas.getContext('2d')!);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}

// The lathe profile folds over at the lip and runs back down the INSIDE.
// A gold seam and cobalt waves follow the surface as the flutes open.
function porcelain({world,camera}:Rig):Motion {
  const enamel=print(1024,1024,c=>{
    const glaze=c.createLinearGradient(0,0,0,1024);
    glaze.addColorStop(0,'#081549');glaze.addColorStop(.32,'#196992');
    glaze.addColorStop(.5,'#96f6dd');glaze.addColorStop(1,'#04678d');
    c.fillStyle=glaze;c.fillRect(0,0,1024,1024);
    for(let k=0;k<20;k++) {
      c.beginPath();
      for(let x=0;x<=1024;x+=2)c.lineTo(x,702+k*10+55*sin(x/1024*turn*6+k*.13));
      c.lineWidth=3;c.strokeStyle=k%6?'#c4ffff':'#ffda74';c.stroke();
    }
    for(let j=0;j<24;j++){
      const t=j*1024/24;
      c.save();c.translate(t,498);c.scale(1,j%2?1:-1);
      c.beginPath();c.moveTo(0,77);c.quadraticCurveTo(-35,0,0,-83);
      c.quadraticCurveTo(35,0,0,77);
      c.fillStyle=j%2?'#072264':'#fff4b9';c.fill();c.restore();
    }
    c.fillStyle='#ffcd56';
    for(const y of [58,334,360,382,600,929,961])c.fillRect(0,y,1024,y===334?24:8);
  });
  const profile=new T.CatmullRomCurve3([
    [0,-2],[.94,-2],[.96,-1.85],[.76,-1.78],[1.35,-1.28],[1.73,-.59],
    [1.69,.14],[1.33,.73],[.82,1.01],[.65,1.48],[.95,1.92],[1.12,2],
    [1.05,2.06],[.89,2.01],[.55,1.5],[.61,1],[1.44,.15],[1.46,-.71],[.85,-1.42],[0,-1.57],
  ].map(([x,y])=>new V(x!,y!,0)));
  const rows=96, rings=144;
  const trace=profile.getPoints(rows);
  let unfold=0,turning=0;
  const vessel=patch(rings,rows,(u,v,out)=>{
    const p=trace[Math.round(v*rows)]!, t=-u*turn;
    const lobe=cos(t*12+.82*p.y+turning);
    const r=p.x*(1+unfold*.17*lobe);
    out.set(r*sin(t),p.y+unfold*Math.max(0,p.y-1)*.24*lobe,r*cos(t));
  });
  solid(world,vessel.g,surface(0xffffff,.39,enamel));
  const lines = solid(world,vessel.g,new T.MeshBasicMaterial({color:0xff9d2d,wireframe:true,
    transparent:true,opacity:.5,depthWrite:false}));
  const rim = solid(world,new T.CylinderGeometry(1.37,1.47,.18,96),surface(black,.24));
  rim.position.y=-2.1;
  return (b,a)=>{
    const p=power(b,a), spin=ramp(b,0,4)-ramp(b,13,16);
    unfold=(.46+p*.58+.21*sin(turn*b/4))*spin;
    turning=turn*b/4;
    vessel.alter();
    const reveal=.28+.72*spin;
    vessel.g.setDrawRange(0,Math.ceil(reveal*rows)*rings*6);
    lines.visible=spin<.93;
    world.rotation.y=b*PI/4;
    const top=ramp(b,5,10)-ramp(b,11,14);
    view(camera,0,1.7+top*3.63,7.15-7.04*top);
  };
}

function repeat(parent:T.Group,geo:T.BufferGeometry,material:T.Material,n:number,
                set:(dummy:T.Object3D,i:number)=>void){
  const m=new T.InstancedMesh(geo,material,n),dummy=new T.Object3D();
  for(let i=0;i<n;i++){set(dummy,i);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)}
  m.instanceMatrix.needsUpdate=true;parent.add(m);
  return m;
}

// A spiral of cantilevered wedge treads. Balusters and both handrails follow
// exactly the pitch of the array so they remain attached during the build.
function staircase({world,camera}:Rig):Motion {
  const steps=36,total=252,da=turn/steps,rise=.122, inner=1.95,outer=4.15;
  const mat=surface(ivory,.22),brass=surface(gold,.75),lacquer=surface(red,.42);
  const shape=new T.Shape();
  shape.moveTo(inner,0);shape.lineTo(outer,0);
  shape.absarc(0,0,outer,0,da*.94,false);
  shape.lineTo(inner*cos(da*.94),inner*sin(da*.94));
  shape.absarc(0,0,inner,da*.94,0,true);
  const geo=new T.ExtrudeGeometry(shape,{depth:.084,bevelThickness:.012,bevelSize:.012,bevelSegments:1,curveSegments:3});
  geo.rotateX(PI/2);
  const base=-20;
  const stairs=repeat(world,geo,mat,total,(d,i)=>{
    d.rotation.y=-i*da; d.position.y=base+i*rise;
  });
  const posts=repeat(world,new T.CylinderGeometry(.021,.033,.96,6),brass,total*2,(d,k)=>{
    const i=k>>1,r=k%2?outer:inner;
    d.position.set(r*cos(i*da),base+i*rise+.42,r*sin(i*da));
  });
  const rails:T.BufferGeometry[]=[];
  for (const [r,y,w] of [[inner,.92,.058],[outer,.92,.067],[inner,-.2,.11],[outer,-.2,.11]] as const){
    const nodes=Array.from({length:total},(_,i)=>new V(r*cos(i*da),base+i*rise+y,r*sin(i*da)));
    const g=tube(nodes,total*2,w);
    rails.push(g);
    solid(world,g,y<0?lacquer:brass);
  }
  // The gilt oculus at the very bottom is also the rail's vanishing point.
  for(let k=0;k<7;k++){
    const ring=solid(world,new T.TorusGeometry(1.8-k*.23,.06,6,60),brass);
    ring.position.y=base-.45;ring.rotation.x=PI/2;
  }
  return (b,a)=>{
    const p=power(b,a), build=ramp(b,0,5)-ramp(b,14,16);
    const count=Math.floor(161+91*build);
    stairs.count=count;posts.count=count*2;
    for(const g of rails) g.setDrawRange(0,count*2*8*6);
    const dive=ramp(b,3.5,8)-ramp(b,12.5,16);
    const height=4.1+9.5*dive-16*(ramp(b,8,12.25)-ramp(b,12.25,15.65));
    const distance=13.8*(1-dive)+.29;
    camera.position.set(distance*sin(b*PI/8),height,distance*cos(b*PI/8));
    camera.lookAt(0,height-5.7-dive*4,0);
    camera.rotateZ(dive*(b*.38+.08*p));
    world.rotation.y=turn*b/16;
  };
}

function fabric({world,camera}:Rig):Motion {
  const panels:ReturnType<typeof patch>[]=[];
  let phase=0, wind=0, curl=0;
  for (let j=0;j<3;j++){
    const map=print(512,1024,c=>{
      const light=j===1?'#17102a':'#ffeec8';
      c.fillStyle=['#df1137','#fff2d1','#152a9c'][j]!;c.fillRect(0,0,512,1024);
      c.strokeStyle=light;c.lineWidth=3;c.strokeRect(26,26,460,972);
      c.lineWidth=1;c.strokeRect(38,38,436,948);
      c.fillStyle=light;c.font='900 388px "Hiragino Mincho ProN",serif';
      c.textAlign='center';c.textBaseline='middle';c.fillText('桃雛春'[j]!,256,417);
      c.font='bold 30px "Helvetica Neue",sans-serif';
      c.fillText('0'+(j+1)+'      /      H I N A',256,99);
      c.fillStyle=j===1?'#ff123e':'#ffb929';c.beginPath();c.arc(256,815,120,0,turn);c.fill();
      c.lineWidth=4;
      for(let k=0;k<16;k++){
        c.beginPath();
        for(let x=29;x<486;x+=3)c.lineTo(x,730+10*k+43*sin(x/68+k*.13));
        c.stroke();
      }
    });
    const sheet=patch(52,78,(u,v,out)=>{
      const dy=1-v,dx=u-.5, free=Math.sqrt(dy);
      const flow=phase+1.1*j+dx-.22*dy;
      const wav=sin(12*dy+flow)+.43*cos(19*dx-3*phase+dy*5);
      const edge=free*(1+wind);
      let x=(j-1)*2.53+dx*2.47+.8*edge*sin(flow+dy*7);
      let z=.14*cos(dx*34)+edge*(wav*.78+.3*dx);
      const theta=curl*(dy*5.2-1.3+phase*.23);
      const y=(v-.5)*5.13+edge*(.22*wav+.28*dy);
      out.set(x*cos(theta)-z*sin(theta),y,z*cos(theta)+x*sin(theta));
    });
    const m=solid(world,sheet.g,surface(0xffffff,.18,map));
    m.frustumCulled=false;
    panels.push(sheet);
  }
  return (b,a)=>{
    const p=power(b,a);
    phase=-turn*b/4;
    wind=.1+p*.42;
    curl=ramp(b,4,9)-ramp(b,11,15);
    for(const cloth of panels) cloth.alter();
    world.rotation.y=.32*sin(PI*b/4)+turn*ramp(b,5,13);
    view(camera,0,.57+curl*3.1,8.78-3.8*curl);
  };
}

// Each petal is a double-curved folded plate hinged at its narrow root. Its
// polished rim follows the same surface equation, not a screen-space outline.
function iris({world,camera}:Rig):Motion {
  const layers:T.Group[][]=[];
  const foil=surface(gold,.92);
  const colors=[0x385fea,0x00dca6,0x9b3fff,0xff2b6a,0xff6d1f];
  for(let k=0;k<5;k++){
    const count=18-2*k;
    const length=2.76-k*.39;
    const petal:Patch=(u,v,out)=>{
      const t=2*u-1;
      const width=pow(sin(PI*v),.64)*(.46+.34*v);
      out.set(width*t*(1-k*.09)+.18*v*v,
        .15*v+.53*v*v+width*(.37*t*t+.12*t+.05*cos(turn*u*6)),
        length*v);
    };
    const plate=patch(20,28,petal);
    const material=surface(colors[k]!,.8);
    const edge=tube(Array.from({length:56},(_,j)=>{
      const p=new V();petal(j<28?0:1,j<28?j/28:2-j/28,p);return p;
    }),64,.019,true,5);
    const tier:T.Group[]=[];
    for(let j=0;j<count;j++){
      const hinge=new T.Group();
      const theta=(j+.49*k)*turn/count;
      hinge.rotation.order='YXZ';hinge.rotation.y=theta;
      hinge.position.set(.31*sin(theta),-.29+.12*k,.31*cos(theta));
      solid(hinge,plate.g,material);solid(hinge,edge,foil);
      world.add(hinge);tier.push(hinge);
    }
    layers.push(tier);
  }
  const jewel=solid(world,new T.OctahedronGeometry(.48,1),surface(0xffedaa,.94));
  jewel.position.y=.58;
  const pins=repeat(world,new T.ConeGeometry(.039,.93,5),foil,70,(d,i)=>{
    const t=i*turn/70;
    d.position.set(.52*sin(t),.66+.07*cos(t*10),.52*cos(t));
    d.rotation.set(.47*cos(t),0,-.47*sin(t));
  });
  return (b,a)=>{
    const p=power(b,a);
    for(let k=0;k<layers.length;k++){
      const tier=layers[k]!;
      for(let j=0;j<tier.length;j++){
        const theta=j*turn/tier.length;
        const drift=.58*sin(theta*3);
        const open=ramp(b,1+k*.61+drift,5+k*.63+drift)-ramp(b,11+k*.51+drift,13.3+k*.54+drift);
        const hinge=tier[j]!;
        hinge.rotation.x=-1.07+k*.031+open*(1.24-k*.132+.19*sin(4*theta+PI*b*.5)+.09*p);
        hinge.rotation.z=.12+.24*open*sin(PI*b*.25+k);
      }
    }
    jewel.scale.setScalar(.89+.25*p);
    world.rotation.y=turn*b/16;
    pins.rotation.y=-turn*b/4;
    const crown=ramp(b,1,8)-ramp(b,10,16);
    const d=7.1+1.7*crown-.4*p;
    view(camera,0,d*sin(.41+1.12*crown),d*cos(.41+1.12*crown),1.04-crown);
  };
}

// A cut runs through the dough, sauce, cheese, and the blistered rim. Keep the
// garnish attached to its own eighth so the slice can lift in a single pivot.
function pizza({world,camera}:Rig):Motion {
  const eighth=turn/8;
  let seed=303;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  function mottled(bread:boolean) {
    return print(512,512,c=>{
      const g=c.createLinearGradient(0,0,0,512);
      const colors=bread?
        ['#b75b14','#e79434','#d48935','#efad51','#f9bf63','#bd5814','#dc7c21','#ffbd53','#b75b14']:
        ['#a02509','#df4715','#ffc550','#ffe598','#ffc955','#fff2b2','#ffbc48'];
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      c.fillStyle=g;c.fillRect(0,0,512,512);
      for(let i=0;i<1400;i++){
        const x=512*random(),y=512*random(),hot=random();
        const r=1+pow(random(),5)*(bread?16:36);
        const dark=hot>.78;
        const spot=c.createRadialGradient(x,y,0,x,y,r);
        spot.addColorStop(0,dark?(bread?'#5e1f08ef':'#cb3b0dcd'):'#fff5b78c');
        spot.addColorStop(1,dark?'#93320d00':'#ffed8100');
        c.fillStyle=spot;c.fillRect(x-r,y-r,2*r,2*r);
      }
      if(!bread)for(const [x,y,w] of [[256,143,189],[299,314,102]] as const){
        const shade=c.createRadialGradient(x,y,0,x,y,w);
        shade.addColorStop(0,'#571500ee');shade.addColorStop(.56,'#9b30069f');shade.addColorStop(1,'#88240000');
        c.fillStyle=shade;c.fillRect(x-w,y-w,2*w,2*w);
      }
    });
  }
  const crust=surface(0xffffff,.055,mottled(true)), cheese=surface(0xffffff,.12,mottled(false));
  const crumb=print(256,256,c=>{
    c.fillStyle='#efb55e';c.fillRect(0,0,256,256);
    for(let j=1;j<540;j++){
      const x=128+127*sin(j*713.411),y=128+127*cos(j*98.327),r=1+pow(sin(j*12.22),8)*7;
      c.fillStyle='#ffdb82';c.beginPath();c.ellipse(x,y+1.9,r,r*.79,j,0,turn);c.fill();
      c.fillStyle='#ae5b185b';c.beginPath();c.ellipse(x,y,r,r*.79,j,0,turn);c.fill();
    }
  });
  crumb.wrapS=crumb.wrapT=T.RepeatWrapping;
  const bread=surface(0xffffff,.04,crumb),sauce=surface(0xc6380e,.1),stretch=surface(0xffdf89,.16);
  const layers=[surface(0x69b942,.09),surface(0xfff5df,.06),surface(0xff86a3,.09)];
  const pink=surface(0xff9bae,.14);
  const diamond=new T.Shape();
  diamond.moveTo(-.59,0);diamond.lineTo(0,.41);diamond.lineTo(.59,0);diamond.lineTo(0,-.41);diamond.closePath();
  const cake=new T.ExtrudeGeometry(diamond,{depth:.092,bevelThickness:.036,bevelSize:.036,bevelSegments:4});
  cake.rotateX(-PI/2);
  const ball=new T.SphereGeometry(1,30,20),rice=new T.SphereGeometry(1,7,5);
  const slice=new T.Shape();
  const half=eighth*.493;
  slice.moveTo(0,0);slice.lineTo(-2.85*sin(half),2.85*cos(half));
  slice.absarc(0,0,2.85,PI/2+half,PI/2-half,true);slice.closePath();
  const base=new T.ExtrudeGeometry(slice,{depth:.183,curveSegments:12,bevelThickness:.015,bevelSize:.009,bevelSegments:2});
  base.rotateX(PI/2);
  const cutPoints=base.getAttribute('position');
  for(let j=0;j<cutPoints.count;j++){
    const y=Math.abs(base.getAttribute('normal').getY(j))>.8?cutPoints.getX(j):cutPoints.getY(j);
    base.getAttribute('uv').setXY(j,cutPoints.getZ(j)*1.8,y*1.8);
  }
  const cherry=surface(0xdf2312,.16);
  const cut=surface(0xffffff,.14,print(256,256,c=>{
    c.fillStyle='#e3270d';c.fillRect(0,0,256,256);
    c.translate(128,128);
    for(let j=0;j<3;j++){
      c.rotate(turn/3);
      c.beginPath();c.moveTo(0,-18);c.arc(0,0,100,-2.47,-.66);c.closePath();c.fillStyle='#ff9261';c.fill();
      c.beginPath();c.moveTo(0,-26);c.arc(0,0,91,-2.35,-.78);c.closePath();c.fillStyle='#bc2413';c.fill();
      for(let k=0;k<7;k++){
        const t=-.61+k*.2,r=55+24*random();
        c.beginPath();c.ellipse(sin(t)*r,-cos(t)*r,4,9,t,0,turn);c.fillStyle='#ffbd54';c.fill();
      }
    }
  }));
  const disk=new T.CircleGeometry(.268,36);disk.rotateX(-PI/2);
  const tomato=new T.CylinderGeometry(.273,.29,.106,36);
  function leafMap(wrap:boolean){
    return surface(0xffffff,.085,print(256,512,c=>{
      const g=c.createLinearGradient(0,0,256,0);
      g.addColorStop(0,wrap?'#30390b':'#10520f');g.addColorStop(.5,wrap?'#859337':'#85db33');
      g.addColorStop(1,wrap?'#343c0c':'#0e7a15');c.fillStyle=g;c.fillRect(0,0,256,512);
      c.strokeStyle='#ecf47190';c.lineWidth=2;
      for(let k=0;k<12;k++)for(const side of [-1,1]){
        const y=42+k*44;
        c.beginPath();c.moveTo(128,y);c.quadraticCurveTo(128+side*90,y-44,128+side*129,y-124);c.stroke();
      }
      c.fillStyle='#d5ed74';c.fillRect(125,0,6,512);
    }));
  }
  const wrap=leafMap(true),greens=leafMap(false);
  const basil=patch(18,28,(u,v,out)=>{
    const w=2*u-1, r=pow(sin(v*PI),.73);
    out.set(.176*w*r,.052*r*(1-w*w)+.11*v+.023*sin(w*7+v*9),.66*v);
  }).g;
  // The salt-cured cherry leaf encircles the rice from below and curls at its tip.
  const leaf=patch(22,58,(u,v,out)=>{
    const t=v*4.35-2.61, w=2*u-1;
    const x=.337*w*pow(sin(PI*v),.68)*(1+.036*sin(v*turn*22));
    const r=Math.sqrt(1-x*x/.31);
    out.set(x+.062*sin(4*t)*v,.438*r*cos(t)+.067*pow(v,8),.452*r*sin(t)+.29*pow(v,8));
  }).g;
  const pieces:T.Group[]=[];
  const bubbles=surface(0xf8bf57,.077);
  for(let k=0;k<8;k++){
    const root=new T.Group();root.rotation.y=k*eighth;world.add(root);
    const part=new T.Group();root.add(part);pieces.push(part);
    solid(part,base,bread).position.y=.025;
    const tomatoSauce=solid(part,base,sauce);tomatoSauce.scale.y=.36;tomatoSauce.position.y=.093;
    const top=patch(40,46,(u,v,out)=>{
      const t=(u*2-1)*half, r=.008+2.631*v;
      const x=r*sin(t),z=r*cos(t);
      const bumps=.022*sin(x*17+k)*cos(11*z)+.017*sin(z*22+5*x+k)+.008*sin(41*x+31*z);
      out.set(x,.157+bumps-.047*pow(Math.abs(u*2-1),20),z);
    });
    const points=top.g.getAttribute('position');
    for(let j=0;j<points.count;j++)top.g.getAttribute('uv').setXY(j,.5+points.getX(j)*.47,points.getZ(j)*.382);
    solid(part,top.g,cheese);
    const rim=patch(54,28,(u,v,out)=>{
      const t=(u*2-1)*half,f=t+eighth*k;
      const noise=.038*sin(f*17)+.018*cos(f*38)+.009*sin(f*49+v*22);
      const r=2.776+(.303+noise)*cos(v*turn)+.014*sin(f*22);
      out.set(r*sin(t),.114+(.266+noise)*sin(v*turn),r*cos(t));
    });
    solid(part,rim.g,crust);
    for(const side of [-1,1]){
      const end=solid(part,ball,bread);
      end.position.set(side*2.776*sin(half),.114,2.776*cos(half));
      end.rotation.y=side*half;end.scale.set(.017,.262,.295);
    }
    repeat(part,rice,bubbles,42,(d,j)=>{
      const phi=(random()-.5)*.67,r=.48+random()*1.93;
      const size=.03+.061*random();
      d.position.set(r*sin(phi),.15+.013*sin(j),r*cos(phi));d.scale.set(size,size*.41,size*.78);
    });
    const garnish=new T.Group();garnish.position.set(.08,.206,.958+.09*sin(k*3));
    garnish.rotation.set(.03,k*1.65,.06);part.add(garnish);
    solid(garnish,tomato,cherry);solid(garnish,disk,cut).position.y=.054;
    for(let j=0;j<3;j++){
      const herb=solid(part,basil,greens);
      herb.position.set(j===2?.41:-.13,.21,j===2?1.42:1.24);
      herb.rotation.set(-.11,j===2?.63:2.53+j*1.22+.2*sin(k),-.16);
      herb.scale.setScalar(j===2?.82:1);
    }
    if(!(k%2)){
      for(let j=0;j<3;j++){
        const mochi=solid(part,cake,layers[j]!);
        mochi.rotation.y=.15*sin(k*4)+.043*(j-1);
        mochi.position.set(0,.185+j*.165,1.882);
      }
    }else{
      const sakura=new T.Group();
      sakura.position.set(0,.527,1.887);sakura.rotation.y=.32*sin(k*2)+.32;part.add(sakura);
      solid(sakura,ball,pink).scale.set(.51,.361,.389);
      repeat(sakura,rice,pink,319,(d,j)=>{
        const t=2.399963*j,y=1-2*j/319,r=Math.sqrt(1-y*y);
        d.position.set(.504*r*sin(t)+.014*sin(j*9),.36*y+.017*sin(j*6.57),.385*r*cos(t)+.016*cos(j*9));
        d.rotation.set(.3*sin(t),t,.21*cos(j));
        d.scale.set(.059,.046,.043);
      });
      solid(sakura,leaf,wrap);
    }
  }
  const lifted=pieces[0]!;
  const strings=Array.from({length:11},(_,j)=>{
    const r=.18+2.11*pow(j/10,1.1)+.112*cos(7.3*j),t=j%2?half:-half;
    const anchor=new V(r*sin(t)+Math.sign(t)*.077,.046,r*cos(t)),tip=anchor.clone(),temp=new V();
    const strand=patch(7,15,(u,v,out)=>{
      const width=.008+.004*(j%4)+(.11+.054*cos(j))*pow(Math.abs(v*2-1),7)+.022*pow(sin(v*PI),3)*(j%3===0?1:0);
      out.lerpVectors(anchor,tip,v);
      out.x+=width*sin(u*turn)+sin(v*PI)*(.09*cos(j*2)+.045*sin(v*PI*2));
      out.z+=width*cos(u*turn)-(.06+.15*sin(j*4))*sin(v*PI);
      out.y-=.08*sin(PI*v);
    });
    const m=solid(world,strand.g,stretch);m.frustumCulled=false;
    return ()=>{
      temp.copy(anchor).multiplyScalar(1+.22*sin(j*4.73));
      temp.x-=Math.sign(t)*.102;temp.y=.098;
      tip.copy(temp).applyMatrix4(lifted.matrix);
      m.visible=tip.y>anchor.y;
      if(m.visible)strand.alter();
    };
  });
  return (b,a)=>{
    const pulse=power(b,a),pull=ramp(b,4,9)-ramp(b,12,15.6);
    const loft=pull*(2.25+.12*pulse+.11*sin(b*PI/2));
    const rise=ramp(b,0,3.25)-ramp(b,14,16);
    world.scale.y=.32+.68*rise;
    world.rotation.y=-2.04+2.89*ramp(b,0,6)+.7*ramp(b,6,12)+(turn-3.59)*ramp(b,12,16);
    lifted.position.set(.08*pull,loft,.53*pull);
    lifted.rotation.set(.08*pull,.06*pull,-.33*pull);
    lifted.updateMatrix();for(const stretch of strings)stretch();
    const angle=.77+.22*cos(PI*b/8)-.24*pull;
    const dist=8.72-.68*pull-.13*pulse;
    view(camera,0,dist*sin(angle)+.84*pull,dist*cos(angle),-.12+1.01*pull);
  };
}

const sculpts=[knot,porcelain,staircase,fabric,iris,pizza];
export function sculpt(i:number){
  const world=new T.Group(),scene=new T.Scene();
  const camera=new T.PerspectiveCamera(40,1280/686,.05,80);
  const grid = new T.GridHelper(48,48,0x8896bd,0x7881a3);
  grid.position.y=i===2?-20.8:-2.67;
  grid.material.transparent=true;
  grid.material.opacity=.26;
  const axes = new T.AxesHelper(8);
  axes.position.y=grid.position.y;
  for (const mat of [axes.material].flat()) {
    mat.transparent=true;
    mat.opacity=.66;
  }
  scene.add(grid,axes,world);
  const move=sculpts[i]!({world,camera});
  const dispose=()=>{
    const buffers=new Set<T.BufferGeometry>();
    const materials=new Set<T.Material>();
    scene.traverse(obj=>{
      if(obj instanceof T.InstancedMesh)obj.dispose();
      if(obj instanceof T.Mesh || obj instanceof T.Line){
        buffers.add(obj.geometry);
        for(const m of [obj.material].flat()) materials.add(m);
      }
    });
    for (const m of materials) {
      if(m instanceof T.ShaderMaterial)m.uniforms.printMap?.value?.dispose();
      m.dispose();
    }
    for (const g of buffers) g.dispose();
    scene.clear();
  };
  return {scene,camera,move,dispose};
}
