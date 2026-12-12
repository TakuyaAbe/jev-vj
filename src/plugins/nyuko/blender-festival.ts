import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { RenderInput } from '../../types';
import { ramp } from './blender-objects';

const {sin,cos,PI,pow,abs,max,sqrt}=Math;
const tau=2*PI;
type Obj=T.Object3D;
type Mat=T.Material;
type C=CanvasRenderingContext2D;
type V=T.Vector3;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
function piece<TObj extends Obj>(parent:Obj,m:TObj,x=0,y=0,z=0) {
  m.position.set(x,y,z);parent.add(m);return m;
}
function group(parent:Obj,x=0,y=0,z=0){return piece(parent,new T.Group(),x,y,z)}
function mesh(parent:Obj,g:T.BufferGeometry,m:Mat,x=0,y=0,z=0){return piece(parent,new T.Mesh(g,m),x,y,z)}
function oval(o:Obj,m:Mat,x:number,y:number,z:number,rx:number,ry=rx,rz=rx){
  const s=mesh(o,new T.SphereGeometry(1,16,10),m,x,y,z);s.scale.set(rx,ry,rz);return s;
}
function block(o:Obj,m:Mat,x:number,y:number,z:number,w:number,h:number,d:number){
  return mesh(o,new T.BoxGeometry(w,h,d),m,x,y,z);
}
function ring(o:Obj,m:Mat,r:number,y:number,th=.018){
  const s=mesh(o,new T.TorusGeometry(r,th,7,64),m,0,y);s.rotation.x=PI/2;return s;
}
function stroke(o:Obj,m:Mat,points:V[],r:number,n=12){
  const curve=new T.CatmullRomCurve3(points);
  return mesh(o,new T.TubeGeometry(curve,n,r,6,false),m);
}
function lathe(o:Obj,m:Mat,profile:number[][]){
  return mesh(o,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x!,y!)),48),m);
}
function sheet(o:Obj,m:Mat,n:number,h:number,f:(u:number,w:number)=>V){
  const g=new T.PlaneGeometry(1,1,n,h);
  const pos=g.getAttribute('position'),uv=g.getAttribute('uv');
  for(let k=0;k<pos.count;k++){
    const p=f(uv.getX(k),uv.getY(k));pos.setXYZ(k,p.x,p.y,p.z);
  }
  g.computeVertexNormals();
  return mesh(o,g,m);
}
function texture(w:number,h:number,paint:(c:C)=>void){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  paint(el.getContext('2d')!);
  const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return t;
}
function pigment(color:number,spec=0x241514,map:T.Texture|null=null,emission=0){
  return new T.MeshPhongMaterial({color,specular:spec,shininess:45,side:T.DoubleSide,map,emissive:emission});
}
// Merge rigid parts per material; the bowing figures and the moving lights keep their own pivots.
function bake(o:T.Group){
  const parts=new Map<Mat,T.BufferGeometry[]>();
  o.updateWorldMatrix(false,true);
  const local=o.matrixWorld.clone().invert();
  o.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return;
    const g=(obj.geometry as T.BufferGeometry).applyMatrix4(local.clone().multiply(obj.matrixWorld));
    const batch=parts.get(obj.material)??[];
    batch.push(g);parts.set(obj.material,batch);
  });
  o.clear();
  for(const [material,geos] of parts){
    const merged=mergeGeometries(geos);
    if(merged)mesh(o,merged,material);
    for(const g of geos)g.dispose();
  }
}
function blossom(c:C,x:number,y:number,r:number,color:string){
  c.save();c.translate(x,y);c.rotate(x*5.3);
  for(let j=0;j<5;j++){
    c.rotate(tau/5);c.beginPath();c.ellipse(0,-r*.56,r*.38,r*.59,0,0,tau);
    c.fillStyle=color;c.fill();
  }
  c.beginPath();c.arc(0,0,r*.22,0,tau);c.fillStyle='#de9d36';c.fill();
  c.restore();
}
function plum(c:C,ink:string){
  const stem=(x:number,y:number,a:number,len:number,depth:number)=>{
    const end=x+cos(a)*len,top=y+sin(a)*len;
    c.strokeStyle=ink;c.lineWidth=max(1,depth**2*1.34);c.lineCap='round';
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+end)/2+16,(y+top)/2+13,end,top);c.stroke();
    if(depth>0){
      stem(end,top,a+.55+.21*sin(x),len*.74,depth-1);
      stem(end,top,a-.62+.25*cos(y),len*.68,depth-1);
    }
    if(depth<3)for(let j=0;j<5;j++){
      blossom(c,end+39*sin(x+3*j),top+36*cos(y+2*j),8+12*abs(sin(y+j)),['#fb4555','#ffafaf','#fff5d2'][j%3]!);
    }
  };
  stem(-12,950,-1.08,285,5);
  stem(1037,800,-2.15,248,4);
}
function paper(grain:boolean){
  return texture(1024,1024,c=>{
    const bg=c.createLinearGradient(0,0,0,1024);
    bg.addColorStop(0,grain?'#eb9871':'#b67718');bg.addColorStop(.44,grain?'#ffffdd':'#ffe470');
    bg.addColorStop(1,grain?'#ff9f7d':'#d89128');c.fillStyle=bg;c.fillRect(0,0,1024,1024);
    if(!grain)for(let i=0;i<128;i++){
      c.fillStyle=i%2?'#fffecc26':'#58210416';c.fillRect((i*397)%1024,114*i%1024,98,83);
    }
    let seed=303;
    for(let i=0;i<14000;i++){
      seed=Math.imul(seed,1664525)+1013904223|0;
      const x=seed&1023,y=seed>>>12&1023;
      c.fillStyle=i%2?'#fff8ca82':'#6b22174a';
      c.fillRect(x,y,1+i%4,grain?1:3);
    }
    plum(c,grain?'#431428':'#7f3119');
  });
}
function brocade(base:string){
  return pigment(0xffffff,0x2d1a17,texture(768,256,c=>{
    c.fillStyle=base;c.fillRect(0,0,768,256);
    for(let j=0;j<7;j++)for(let k=-1;k<10;k++){
      const x=k*96+j%2*48,y=j*43;
      for(let r=5;r<47;r+=7){
        c.strokeStyle='#ffc858aa';c.lineWidth=1.4;c.beginPath();c.arc(x,y,r,PI,tau);c.stroke();
      }
      if((j+k)%3===0)blossom(c,x,y-18,14,'#ffecd3');
    }
  }));
}
function portrait(){
  return pigment(0xffffff,0x161012,texture(768,384,c=>{
    c.fillStyle='#fff6e3';c.fillRect(0,0,768,384);
    c.save();c.translate(384,192);c.scale(1,1.14);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      const blush=c.createRadialGradient(81,32,5,81,32,60);
      blush.addColorStop(0,'#fc524589');blush.addColorStop(1,'#ff4e3300');
      c.fillStyle=blush;c.fillRect(18,-38,139,145);
      c.fillStyle='#26132d';
      c.fill(new Path2D('M17 0Q48 13 78 -4Q48 23 17 0M14 -30Q32 -60 62 -39Q35 -49 14 -30'));
      c.fillStyle='#cc3644';c.fill(new Path2D('M43 7Q69 4 87 -13Q79 3 43 7'));
      c.restore();
    }
    c.fillStyle='#dc233b';c.fill(new Path2D('M-14 54Q-4 48 0 51Q5 47 14 54Q0 74 -14 54'));
    c.restore();
  }));
}
function palette(){
  const gold=pigment(0xffbc42,0xffd890,null,0x482000);
  return {
    gold,lacquer:pigment(0x140e20,0x80788b),hair:pigment(0x0e0715,0x2a1e36),
    red:pigment(0xcd0b30),white:pigment(0xffefca),green:pigment(0x1b8375),
    face:portrait(),robes:['#ae0728','#14224c','#8e2349','#136058'].map(brocade),
    shadow:new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.66,side:T.DoubleSide,
      map:texture(128,128,c=>{
        const g=c.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'#1a0211');g.addColorStop(1,'#1a021100');
        c.fillStyle=g;c.fillRect(0,0,128,128);
      })}),
  };
}
type Palette=ReturnType<typeof palette>;
function figure(m:Palette,kind:number){
  const o=new T.Group(),female=kind===1||kind===2,royal=kind<2;
  const silk=m.robes[royal?1-kind:kind]!;
  const layers=[m.gold,m.red,m.white,m.green,m.white,m.gold,silk];
  // Each mantle is a flared surface running to the back, with fluted hems.
  layers.forEach((fabric,j)=>{
    sheet(o,fabric,56,10,(u,w)=>{
      const t=(u-.5)*tau,d=sin(7*t)*.025;
      const width=(1.22-j*.061)*pow(1-w,.82)+.16+d;
      return v(width*sin(t),.031+j*.045+w*(.48+(j*.037))+.04*cos(4*t)*(1-w),width*.62*cos(t));
    });
  });
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      // Folded, open sleeves return to the wrists in front.
      sheet(o,[m.white,m.red,m.gold,silk][j]!,24,10,(u,w)=>{
        const t=u*PI, r=.49+.49*(1-w)-.034*j;
        return v(s*(.24*w+r*sin(t)+.074),.24+j*.043+w*(.74-j*.027)-.092*sin(2*t),.46*cos(t)*(1-.62*w)+.122);
      });
      const collar=block(o,[m.gold,m.red,m.white,silk][j]!,s*(.184-.035*j),.918,.24+.015*j,.135,.622,.048);
      collar.rotation.z=-s*.53;
    }
    oval(o,m.white,s*.252,.631,.652,.13,.074,.081);
  }
  if(female){
    const fan=group(o,0,.495,.742);
    fan.rotation.x=-.21;
    sheet(fan,m.gold,36,4,(u,w)=>{
      const t=(u-.5)*2.27,r=.067+w*.576;
      return v(sin(t)*r,cos(t)*r,.025*cos(18*PI*u));
    });
    for(let j=0;j<=12;j++){
      const t=(j/12-.5)*2.27;
      stroke(fan,m.red,[v(0,0,.03),v(.654*sin(t),.654*cos(t),.03)],.008,2);
    }
    oval(fan,m.red,0,.394,.062,.166,.166,.026);
  }else if(royal){
    const staff=block(o,m.white,.123,.817,.715,.116,.796,.047);
    staff.rotation.z=-.17;staff.rotation.x=-.32;
  }else{
    const drum=mesh(o,new T.CylinderGeometry(.27,.27,.39,24),m.red,0,.69,.806);
    drum.rotation.z=PI/2;
    for(const s of [-1,1])oval(o,m.gold,.21*s,.69,.806,.043,.287,.287);
  }
  oval(o,m.hair,0,1.485,-.125,.674,.662,.552);
  sheet(o,m.face,52,32,(u,w)=>{
    const a=(u-.5)*tau,h=(w-.5)*PI;
    const r=cos(h)*(.567+.087*sin(h));
    return v(sin(a)*r,1.461+.55*sin(h),.016+r*cos(a)+.038*Math.exp(-160*a*a-90*(h+.15)**2));
  });
  sheet(o,m.hair,48,20,(u,w)=>{
    const t=(u-.5)*tau,h=w*PI/2+(1-w)*(.72-1.22*ramp(abs(t),.65,1.48));
    return v(.672*sin(t)*cos(h),1.476+.653*sin(h),.608*cos(t)*cos(h));
  });
  if(female){
    for(const s of [-1,1]){
      stroke(o,m.hair,[v(.48*s,1.84,.22),v(.548*s,1.47,.269),v(.592*s,1.086,.203),v(.706*s,.604,.15)],.098);
      oval(o,m.hair,.42*s,1.923,-.04,.286,.242,.314);
    }
    ring(o,m.gold,.448,1.989,.049);
    for(let j=-4;j<=4;j++){
      const t=j*.25;
      const x=.47*sin(t),z=.47*cos(t),h=(royal?.339:.13)+.123*cos(t*2);
      stroke(o,m.gold,[v(x,1.963,z),v(x*1.35,1.985+h,z)],.021,2);
      oval(o,j%2?m.red:m.gold,x*1.35,1.985+h,z,.059,.094,.053);
    }
    if(royal)for(const s of [-1,1]){
      stroke(o,m.gold,[v(0,2.13),v(s*.754,2.209),v(s*.772,1.463,.115)],.018);
      for(let j=0;j<6;j++)oval(o,j%2?m.red:m.gold,s*.766,2.185-j*.139,.07,.053);
    }
  }else{
    lathe(o,m.lacquer,[[0,1.944],[.434,1.944],[.468,2.035],[.256,2.18],[.178,2.465],[.117,2.494],[0,2.5]]);
    ring(o,m.gold,.46,2.031,.016);
    if(royal){
      sheet(o,m.hair,10,15,(u,w)=>v((u-.5)*.33,2.05+.87*w,-.11-.6*w*w+.08*sin(PI*u)));
      stroke(o,m.gold,[v(-.535,2.136),v(.535,2.136)],.027,2);
    }
  }
  bake(o);return o;
}
function dais(world:T.Group,camera:T.PerspectiveCamera,m:Palette){
  const decor=group(world);
  const screen=pigment(0xffffff,0xceb374,paper(false));
  const felt=pigment(0xc10724,0x130705);
  for(let j=0;j<3;j++){
    block(decor,felt,0,-1.66+.389*j,.9-1.03*j,8.18,.762+j*.778,2.07);
    block(decor,m.gold,0,-1.361+j*.778,1.937-1.03*j,8.18,.037,.012);
    block(decor,m.lacquer,0,-1.718+j*.778,1.939-1.03*j,8.18,.084,.012);
  }
  const screenZ=(j:number)=>-1.912+(j%2)*.386;
  for(let j=0;j<8;j++){
    const x=j-4;
    const panel=sheet(decor,screen,2,2,(u,w)=>v(x+u,.22+3.03*w,(1-u)*screenZ(j)+u*screenZ(j+1)));
    const uv=panel.geometry.getAttribute('uv');
    for(let k=0;k<uv.count;k++)uv.setX(k,(uv.getX(k)+j)/8);
    block(decor,m.lacquer,x,1.734,screenZ(j),.042,3.131,.047);
    for(const y of [.231,3.278])stroke(decor,m.lacquer,[v(x,y,screenZ(j)),v(x+1,y,screenZ(j+1))],.046,2);
  }
  block(decor,m.lacquer,4,1.734,screenZ(8),.044,3.13,.047);
  const templates=Array.from({length:4},(_,k)=>figure(m,k));
  const people:{pivot:T.Group,delay:number,x:number,z:number}[]=[];
  for(let tier=0;tier<3;tier++){
    const count=[2,3,5][tier]!,size=[.94,.62,.469][tier]!;
    for(let j=0;j<count;j++){
      const k=tier===0?j:tier+1;
      const x=(j-(count-1)*.5)*[2.78,2.41,1.545][tier]!;
      const z=[-.858,.144,1.286][tier]!,y=.286-.778*tier;
      const pivot=group(world,x,y,z);pivot.scale.setScalar(size);
      pivot.add(templates[k]!.clone());
      const delay=(abs(j-(count-1)/2)+tier)*.35;
      people.push({pivot,delay,x,z});
      const matW=size*2.86;
      block(decor,m.lacquer,x,y-.05,z,matW,.102,size*1.68);
      block(decor,m.gold,x,y-.04,z+size*.839,matW,.031,.014);
      const shade=mesh(decor,new T.PlaneGeometry(matW,1.53*size),m.shadow,x,y+.007,z);
      shade.rotation.x=-PI/2;
    }
  }
  for(const s of [-1,1]){
    const stand=group(decor,s*3.39,.265,-.762);
    lathe(stand,m.lacquer,[[0,0],[.304,0],[.32,.096],[.117,.21],[.046,1.153],[.276,1.24],[0,1.25]]);
    const light=pigment(0xffe198,0x332100,null,0xff842b);
    oval(stand,light,0,1.665,0,.376,.49,.376);
    for(let j=0;j<10;j++){
      const t=j*tau/10;
      stroke(stand,m.hair,Array.from({length:11},(_,n)=>{
        const a=(n/10-.5)*2.55;
        return v(.38*cos(a)*cos(t),1.665+.49*sin(a),.38*cos(a)*sin(t));
      }),.012);
    }
    ring(stand,m.gold,.214,2.076,.031);
    oval(stand,m.lacquer,0,2.116,0,.264,.064,.264);
  }
  bake(decor);
  return (b:number,a:RenderInput)=>{
    const p=a.bass*.6+a.beatPulse*.4;
    for(const {pivot,delay,x,z} of people){
      const bow=ramp(b,5+delay,7.6+delay)-ramp(b,8.4+delay,11+delay);
      pivot.rotation.x=.385*bow+.018*p;
      const slide=1-ramp(b,0,3.8-delay)+ramp(b,13.2+delay*.26,16);
      pivot.position.x=x+sin(x*2.1)*slide*.276;
      pivot.position.z=z+.092*slide*cos(x*4);
      pivot.rotation.y=-.08*x*(1+slide)+.035*sin(PI*b/2+delay);
    }
    const close=ramp(b,3,7.4)-ramp(b,10,14);
    const t=.34*sin(PI*b/8),d=10.54-close*4.17-.23*p;
    camera.position.set(d*sin(t),2.69+.97*cos(PI*b/4),d*cos(t));
    camera.lookAt(0,.33+1.03*close,0);
  };
}

// A lantern is a turned lacquer stand carrying a bowed lattice. The flame's
// local position drives the transmission through the washi and the gold rims.
function bonbori(world:T.Group,camera:T.PerspectiveCamera,m:Palette){
  const o=group(world),stand=group(o);
  lathe(stand,m.lacquer,[[0,-2.78],[.85,-2.78],[.96,-2.709],[.967,-2.623],[.83,-2.575],
    [.731,-2.474],[.59,-2.409],[.35,-2.381],[.31,-2.29],[.277,-2.245],[.362,-2.135],
    [.357,-2.08],[.15,-1.967],[.113,-1.876],[.088,-.939],[.301,-.852],[.32,-.759],
    [.185,-.694],[.38,-.617],[.802,-.609],[.864,-.486],[.796,-.427],[0,-.427]]);
  for(const [r,y] of [[.956,-2.685],[.942,-2.621],[.357,-2.148],[.288,-2.286],[.157,-1.958],
    [.118,-1.806],[.123,-.939],[.32,-.793],[.824,-.558],[.862,-.502],[.81,-.444]] as const)ring(stand,m.gold,r,y,.016);
  for(let k=0;k<12;k++){
    const t=k*tau/12;
    const badge=group(stand,.699*sin(t),-2.453,.699*cos(t));
    badge.rotation.set(-.91,t,0,'YXZ');
    for(let j=0;j<5;j++){
      const a=j*tau/5;
      oval(badge,m.gold,.045*sin(a),.045*cos(a),0,.028,.031,.014);
    }
  }
  const crown=group(o);
  lathe(crown,m.lacquer,[[0,2.137],[.745,2.137],[.856,2.185],[.86,2.26],[.776,2.323],
    [.594,2.345],[.302,2.435],[.135,2.45],[.112,2.494],[0,2.497]]);
  for(const [r,y] of [[.853,2.257],[.846,2.172],[.596,2.35],[.188,2.444]] as const)ring(crown,m.gold,r,y,.017);
  lathe(crown,m.gold,[[0,2.49],[.13,2.49],[.173,2.609],[.122,2.679],[.072,2.73],[0,2.87]]);
  const lattice=group(o);
  const profile=(u:number,w:number)=>{
    const a=tau*u,t=2*w-1;
    const r=.694+.514*pow(cos(t*1.34),.78)-.066*t*t;
    return v(r*sin(a),-.47+w*2.71,r*cos(a));
  };
  for(let j=0;j<14;j++){
    const path=Array.from({length:31},(_,k)=>profile(j/14,k/30));
    stroke(lattice,m.hair,path,.029,34);
    if(j%2===0)stroke(lattice,m.gold,path.map(q=>v(q.x*1.026,q.y,q.z*1.026)),.007,32);
    for(const w of [.041,.955]){
      const q=profile(j/14,w);
      oval(lattice,m.gold,q.x,q.y,q.z,.045,.107,.045);
    }
  }
  for(const w of [.039,.055,.931,.956]){
    const q=profile(0,w);
    ring(lattice,w===.055||w===.931?m.gold:m.hair,q.z,q.y,.014);
  }
  const fiber=paper(true);
  const shade=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{ink:{value:fiber},strength:{value:1},flame:{value:v(0,.7,0)}},
    vertexShader:`
      varying vec3 point;
      varying vec2 st;
      void main(){
        st=uv;point=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 point;
      varying vec2 st;
      uniform sampler2D ink;
      uniform float strength;
      uniform vec3 flame;
      void main(){
        vec3 base=texture2D(ink,st).rgb;
        float edge=abs(st.y*2.-1.);
        float folds=abs(sin(43.9823*st.x));
        float bands=1.-.15*pow(.5+.5*cos(376.99*st.y),25.);
        vec3 q=point-flame;
        float power=strength*(1.-.81*pow(edge,2.8))/(.08+.63*dot(q,q));
        vec3 col=base*mix(vec3(.98,.19,.068),vec3(1.,.68,.35),clamp(power*.6,0.,1.));
        col*=pow(power+.1,1.53)*(.68+.32*pow(folds,.32))*bands;
        col+=vec3(.089,.017,.024)*power+base*.033;
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  sheet(o,shade,14*12,62,(u,w)=>{
    const q=profile(u,w),scale=.993-.026*pow(sin(PI*u*14),2)-.003*cos(tau*w*60);
    return v(q.x*scale,q.y,q.z*scale);
  });
  const glowMap=texture(256,256,c=>{
    const g=c.createRadialGradient(128,128,11,128,128,127);
    g.addColorStop(0,'#ffbf72e0');g.addColorStop(.32,'#ff602653');g.addColorStop(1,'#ef154300');
    c.fillStyle=g;c.fillRect(0,0,256,256);
  });
  const aura=new T.SpriteMaterial({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const halo=piece(o,new T.Sprite(aura),0,.78);
  halo.scale.set(6.9,7.6,1);
  const pool=mesh(world,new T.PlaneGeometry(9.7,8),new T.MeshBasicMaterial({
    map:glowMap,transparent:true,depthWrite:false,opacity:.71,blending:T.AdditiveBlending}),0,-2.783);
  pool.rotation.x=-PI/2;
  const contact=mesh(world,new T.PlaneGeometry(3.9,3.9),m.shadow,0,-2.779);
  contact.rotation.x=-PI/2;
  const fire=piece(world,new T.PointLight(0xff8c43,6,8),0,.76);
  bake(lattice);bake(stand);bake(crown);
  // Small, asymmetrical petals drift in front of and behind the lamp.
  const petals=new T.InstancedMesh(new T.SphereGeometry(1,9,5),pigment(0xff9a92,0xffa78d),97);
  const tmp=new T.Object3D();world.add(petals);petals.frustumCulled=false;
  return (b:number,a:RenderInput)=>{
    const pulse=.52*a.bass+.31*a.beatPulse+.17*(a.high??0);
    const t=b*PI/8,lit=ramp(b,.15,3.8)-ramp(b,12.5,16);
    const flicker=1+.043*sin(t*29)+.067*sin(t*7);
    const f=shade.uniforms.flame!.value as V;
    f.set(.24*sin(t*3),.741+.281*cos(t*2)+.08*pulse,.22*sin(t*5));
    fire.position.copy(f);fire.intensity=(1+8*lit+2.2*pulse)*flicker;
    shade.uniforms.strength!.value=(.31+lit*1.64+pulse*.71)*flicker;
    aura.opacity=.25+.64*lit;
    const close=ramp(b,3.3,7)-ramp(b,9.85,13.8);
    const d=8.9-close*4.98-.17*pulse,angle=t+.16*sin(3*t);
    camera.position.set(sin(angle)*d,.88+1.38*cos(2*t),cos(angle)*d);
    camera.lookAt(0,.82*close,0);
    for(let j=0;j<petals.count;j++){
      const theta=2.39*j+t*.69,r=2.3+1.34*(1+sin(j*11));
      const h=(j*.176+b/16)%1;
      tmp.position.set(r*sin(theta)+.2*sin(t*4+j),3.78-h*6.71,r*cos(theta));
      tmp.scale.set(.053,.086,.011).multiplyScalar((.64+.33*cos(j))*sin(PI*h));
      tmp.rotation.set(t*7+j,t*4+j,t+2*j);tmp.updateMatrix();petals.setMatrixAt(j,tmp.matrix);
    }
    petals.instanceMatrix.needsUpdate=true;
  };
}
export function festival(lamp:boolean){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1280/686,.05,80);
  const world=group(scene);
  piece(scene,new T.HemisphereLight(lamp?0xffbc9a:0xffeed3,0x716590,lamp?.59:1.57));
  piece(scene,new T.DirectionalLight(0xfff0da,lamp?1.26:2.12),-4,6,5);
  piece(scene,new T.DirectionalLight(0xff9e73,1.97),4,3,-4);
  const m=palette();
  const move=lamp?bonbori(world,camera,m):dais(world,camera,m);
  function dispose(){
    const materials=new Set<T.Material>([m.red,m.white,m.hair,m.shadow,m.gold,m.green,m.lacquer,m.face,...m.robes]);
    const buffers=new Set<T.BufferGeometry>();
    const textures=new Set<T.Texture>();
    scene.traverse(obj=>{
      if(obj instanceof T.InstancedMesh)obj.dispose();
      if(obj instanceof T.Mesh||obj instanceof T.Sprite){
        materials.add(obj.material);
        if(obj instanceof T.Mesh)buffers.add(obj.geometry);
      }
    });
    for(const material of materials){
      if(material instanceof T.ShaderMaterial)textures.add(material.uniforms.ink!.value);
      if('map' in material&&material.map instanceof T.Texture)textures.add(material.map);
      material.dispose();
    }
    textures.forEach(t=>t.dispose());buffers.forEach(g=>g.dispose());scene.clear();
  }
  return {scene,camera,move,dispose};
}
