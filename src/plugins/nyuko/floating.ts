import * as T from 'three';
import { GlContext } from '../../gl/context';
import type { RenderInput } from '../../types';
import { seaVertex } from '../three/lowpoly-sea.scene';

type P=[number,number,number];
const {cos,sin,PI}=Math, tau=PI*2;
const gold=0xffc562, cream=0xfff1d2, black=0x121325, red=0xeb1429, wine=0x770e24;
const brass=0xbc702a, jade=0x078892, indigo=0x293b95, pink=0xff97b6;
const sides=[-1,1];
const night='#060c23';

// Both sides of folded sheets are visible. Keep them unindexed to preserve
// a sharp normal at every crease, including on the pleats of the gold fan.
class Paper {
  private xyz:number[]=[];
  private colors:number[]=[];
  face(tint:number,a:P,b:P,c:P,d?:P){
    const r=(tint>>16)/255,g=((tint>>8)&255)/255,v=(tint&255)/255;
    this.xyz.push(...a,...b,...c);
    for(let j=0;j<3;j++)this.colors.push(r,g,v);
    if(d)this.face(tint,a,c,d);
  }
  block(tint:number,x:number,y:number,z:number,w:number,h:number,d:number){
    const p=(s:number,t:number,u:number):P=>[x+w*s/2,y+h*t/2,z+d*u/2];
    for(const k of sides){
      this.face(tint,p(k,-1,-1),p(k,1,-1),p(k,1,1),p(k,-1,1));
      this.face(tint,p(-1,k,-1),p(1,k,-1),p(1,k,1),p(-1,k,1));
      this.face(tint,p(-1,-1,k),p(1,-1,k),p(1,1,k),p(-1,1,k));
    }
  }
  ring(tint:number,x:number,y:number,z:number,r:number,h:number,top:number,n=8,depth=1){
    const p=(j:number,k:number):P=>{
      const a=tau*(j+.5)/n,w=k?top:r;
      return [x+w*sin(a),y+h*k,z+depth*w*cos(a)];
    };
    for(let j=0;j<n;j++){
      this.face(tint,p(j,0),p(j+1,0),p(j+1,1),p(j,1));
      if(top)this.face(tint,[x,y+h,z],p(j,1),p(j+1,1));
    }
  }
  geometry(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    return geo;
  }
}

function figure(m:Paper,id:number,x:number,y:number,z:number,k:number) {
  const woman=id>=1&&id<=4, royal=id<2;
  const turn=-.062*x,cs=cos(turn),sn=sin(turn);
  const p=(u:number,v:number,w:number):P=>[x+k*(u*cs+w*sn),y+k*v,z+k*(w*cs-u*sn)];
  const color=[indigo,red,pink,cream,pink,jade,indigo,red,jade,indigo,black,red,cream,jade,cream][id]!;
  const lining=woman?red:gold;
  const hem=royal?[cream,red,gold,black,lining,color]:[black,lining,color];
  m.ring(wine,x,y+.004,z,k*1.27,.01,k*1.27,8,.5);
  for(const s of sides){
    // Layers fan outward at the sleeves and meet at a mountain fold.
    hem.forEach((tint,j)=>{
      const f=1-j*.055, e=j*.041+.03;
      const tip=p(1.27*s*f,e,.21),crease=p(.73*s*f,e,.69),back=p(.88*s*f,e,-.5);
      const a=p(.22*s,.84,-.08),b=p(.31*s,.82,.1);
      m.face(tint,a,b,tip,back);
      m.face(tint,b,crease,tip);
      m.face(tint,b,p(0,e,.59),crease);
      m.face(tint,back,p(0,e,-.61),a);
    });
    const u=p(s*.55,.22,.67),v=p(s*.19,.91,.03),w=p(s*.2,.25,.64);
    m.face(color,v,u,w);
    m.face(color,v,w,p(-s*.38,.24,.57));
    // Collar, with alternating narrow folds of dyed and undyed washi.
    for(let j=0;j<4;j++){
      const e=.043*j;
      m.face([cream,red,gold,color][j]!,p(s*(.13+e),.93,.075),p(s*(.19+e),.91,.09),
        p(-s*(.2-e),.39,.55),p(-s*(.26-e),.39,.55));
    }
    if(woman){
      m.face(black,p(s*.18,1.29,0),p(s*.29,1.09,-.09),p(s*.51,.12,-.56),p(s*.15,.24,-.29));
      m.face(black,p(s*.23,1.24,.17),p(s*.29,1.12,.07),p(s*.38,.82,.12),p(s*.21,.82,.2));
    }
    // Gold diamond inlays at the cuffs.
    for(let j=0;j<3;j++){
      const d=.26+.09*j;
      m.face(gold,p(s*d,.37,.62),p(s*(d+.05),.43,.615),p(s*d,.49,.61),p(s*(d-.05),.43,.615));
    }
  }
  m.ring(cream,x,y+.81*k,z,.107*k,.19*k,.12*k,8);
  m.ring(black,x,y+.96*k,z-.074*k,.246*k,.37*k,.265*k,8,.93);
  m.ring(black,x,y+1.33*k,z-.021*k,.281*k,.09*k,.13*k);
  m.ring(black,x,y+1.215*k,z,.244*k,.116*k,.287*k);
  // A pointed mask split down the nose, with narrow brows and vermilion lips.
  const chin=p(0,.883,.18), bridge=p(0,1.112,.279),top=p(0,1.292,.259);
  for(const s of sides){
    const temple=p(s*.219,1.244,.21),jaw=p(s*.18,1.004,.2);
    m.face(cream,chin,bridge,jaw);
    m.face(cream,bridge,temple,jaw);m.face(cream,bridge,top,temple);
    m.face(red,p(s*.101,1.128,.27),p(s*.192,1.148,.234),p(s*.121,1.114,.266));
    m.face(black,p(s*.038,1.105,.282),p(s*.17,1.133,.244),p(s*.118,1.093,.258));
    m.face(black,p(s*.056,1.181,.274),p(s*.161,1.211,.24),p(s*.073,1.207,.273));
  }
  m.face(red,p(-.05,.989,.242),p(0,1.006,.251),p(.05,.989,.242),p(0,.966,.238));
  if(!woman){
    m.ring(black,x,y+1.4*k,z,.14*k,k*(royal?.51:.28),.082*k,5);
    m.ring(gold,x,y+1.416*k,z,.155*k,.037*k,.144*k);
    if(royal)m.face(black,p(-.052,1.83,0),p(.053,1.83,0),p(.071,2.18,-.37),p(-.064,2.18,-.37));
  }else if(royal){
    for(let j=-3;j<=3;j++){
      const h=1.94-.097*Math.abs(j),q=.103*j;
      m.face(gold,p(q*.52-.047,1.37,.13),p(q*.52+.047,1.37,.13),p(q,h,.08));
      const [u,v,w]=p(q,h-.01,.08);
      m.ring(gold,u,v,w,.042*k,.055*k,.022*k,5);
    }
    m.ring(gold,x,y+1.325*k,z,.28*k,.07*k,.243*k);
    for(const s of sides){
      m.face(gold,p(s*.18,1.39,.11),p(s*.47,1.53,.13),p(s*.26,1.29,.13));
      for(let j=0;j<3;j++){
        const [u,v,w]=p(s*(.29+.05*j),1.29-.08*j,.15);
        m.block(gold,u,v,w,.018*k,.32*k,.015*k);
      }
    }
  }
  if(id===1||id===9){
    const fan=(j:number,r:number):P=>{
      const q=(j/16-.5)*2.06;
      return p(r*sin(q),.242+r*cos(q),.77+.052*(j%2));
    };
    for(let j=0;j<16;j++){
      m.face(j%2?gold:0xffe196,fan(j,.035),fan(j,.594),fan(j+1,.594),fan(j+1,.035));
      m.face(red,fan(j,.535),fan(j,.56),fan(j+1,.56),fan(j+1,.535));
    }
    for(let j=0;j<10;j++){
      const r=(i:number)=>p(.095*sin(i*tau/10),.618+.095*cos(i*tau/10),.83);
      m.face(red,p(0,.618,.83),r(j),r(j+1));
    }
  }else if(id>=2&&id<=4){
    m.ring(gold,x,y+.42*k,z+.74*k,.1*k,.2*k,.28*k);
    m.ring(cream,x,y+.62*k,z+.74*k,.28*k,.036*k,.28*k);
  }else if(id>=5&&id<=7){
    const r=(.38-.052*(id-5))*k;
    m.ring(gold,x,y+.22*k,z+.76*k,r,.32*k,r);
    m.ring(black,x,y+.25*k,z+.76*k,r+.008,.26*k,r);
    m.ring(cream,x,y+.54*k,z+.76*k,r,.018,r);
    for(const s of sides)m.face(gold,p(s*.14,.56,.81),p(s*.185,.56,.81),p(s*.45,.87,.72));
  }else if(id===8){
    m.face(gold,p(-.11,.952,.4),p(-.11,1.002,.4),p(.82,.87,.49),p(.82,.82,.49));
  }else {
    m.face(gold,p(-.092,.245,.79),p(.043,.245,.79),p(.181,.885,.57),p(.087,.903,.57));
  }
}

function court(){
  const m=new Paper();
  // One sheet turns up at either end of the boat, exposing a gilt reverse.
  m.block(black,0,.07,0,7.8,.62,5.32);
  for(const s of sides){
    const bow:P=[s*5.37,1.43,0],keel:P=[s*3.18,-.44,0];
    for(const j of sides){
      const corner:P=[s*3.92,.38,2.68*j], fold:P=[s*4.61,.29,1.97*j];
      m.face(gold,corner,bow,fold);
      m.face(brass,fold,bow,keel);
      m.face(red,corner,fold,keel,[s*3.67,-.31,2.42*j]);
      m.face(cream,corner,[s*3.79,.3,0],bow);
      m.face(wine,[0,-.31,2.42*j],[s*3.67,-.31,2.42*j],corner,[0,.38,2.68*j]);
    }
    m.block(gold,0,.282,2.67*s,7.85,.053,.05);
  }
  let id=0;
  for(let i=0;i<5;i++){
    const count=[2,3,5,2,3][i]!,h=.46+(4-i)*.54,z=-1.97+i*.99;
    const w=7.66+i*.031,depth=1.24+i*.99;
    const mid=-2.59+depth/2;
    m.block(i%2?0x8b0619:0xad0b20,0,h-.267,mid,w,.534,depth);
    m.block(red,0,h,mid,w+.026,.074,depth+.02);
    m.block(gold,0,h-.028,mid+depth/2,w+.033,.041,.044);
    for(const s of sides)m.block(brass,s*w*.5,h+.02,mid,.058,.05,depth);
    for(let j=0;j<count;j++){
      const x=(j-(count-1)/2)*[2.69,2.01,1.38,4.9,1.97][i]!;
      if(i===0){
        m.block(black,x,h+.071,z,2.44,.136,1.15);
        m.block(gold,x,h+.108,z,2.47,.028,1.16);
      }
      figure(m,id++,x,h+(i===0?.148:.044),z,i===0?.945:i===1?.577:.518);
    }
  }
  // The six panels change from ochre to gold as the camera crosses them.
  for(let j=0;j<6;j++){
    const x=j*.98-2.94;
    const f=(u:number,v:number):P=>[x+u*.98,2.62+v,-2.61+.307*(j%2?u:1-u)];
    m.face(black,f(0,0),f(1,0),f(1,1.84),f(0,1.84));
    const g=(u:number,v:number):P=>{const p=f(u,v);p[2]+=.009;return p};
    m.face(j%2?0xd48b30:0xf1b453,g(.022,.06),g(.978,.06),g(.978,1.8),g(.022,1.8));
    if(j===0||j===5){
      const leaf=(x:number,y:number):P=>{
        const p=g(j===0?x:1-x,y);p[2]+=.022;return p;
      };
      const branch=0xb05c24;
      m.face(branch,leaf(.035,.53),leaf(.035,.62),leaf(.64,1.18),leaf(.41,.89));
      m.face(branch,leaf(.44,.94),leaf(.49,.99),leaf(.89,1.04));
      m.face(branch,leaf(.59,1.12),leaf(.63,1.17),leaf(.50,1.49));
      for(const [u,v] of [[.56,1.21],[.81,1.04],[.44,1.47],[.26,.91],[.64,1.56]] as const){
        for(let i=0;i<5;i++){
          const q=i*tau/5;
          const petal=(t:number,r:number)=>{
            const point=leaf(u+r*sin(q+t),v+r*cos(q+t));point[2]+=.006;return point;
          };
          m.face(0xffd583,petal(0,0),petal(-.43,.09),petal(0,.122),petal(.43,.09));
        }
      }
    }
    for(let k=0;k<4;k++){
      for(let n=0;n<7;n++){
        if(sin(j*13+k*6+n*3)<.32)continue;
        const u=.032+.237*k,v=.08+.24*n;
        const h=(a:number,b:number):P=>{const p=g(a,b);p[2]+=.006;return p};
        m.face(j%2?0xdf933a:0xe8ad52,h(u,v),h(u+.23,v),h(u+.23,v+.235),h(u,v+.235));
      }
    }
  }
  for(const s of sides){
    const x=s*3.28,z=-1.85;
    m.ring(black,x,2.66,z,.33,.11,.24);
    m.ring(black,x,2.77,z,.058,1.07,.047);
    m.ring(gold,x,3.42,z,.097,.1,.095);
    m.ring(black,x,3.56,z,.19,.113,.23);
    m.ring(0xffffb0,x,3.67,z,.209,.202,.342,10);
    m.ring(0xffffb0,x,3.872,z,.342,.228,.342,10);
    m.ring(0xffffb0,x,4.1,z,.342,.201,.209,10);
    m.ring(black,x,4.3,z,.22,.071,.244);
    m.ring(gold,x,4.37,z,.082,.131,.013);
    for(let j=0;j<10;j++){
      const p=(u:number,r:number):P=>[x+r*sin((j+.5)*tau/10),u,z+r*cos((j+.5)*tau/10)];
      const strip=(a:P,b:P)=>m.face(brass,a,b,[b[0]+.015,b[1],b[2]],[a[0]+.015,a[1],a[2]]);
      strip(p(3.67,.218),p(3.872,.35));strip(p(3.872,.35),p(4.1,.35));strip(p(4.1,.35),p(4.3,.218));
    }
    // Peach blossom and tachibana in the outer corners.
    const u=3.36*s;
    m.block(black,u,.65,1.99,.54,.34,.53);
    m.block(gold,u,.809,1.99,.583,.05,.58);
    m.ring(brass,u,.81,1.99,.064,.78,.027);
    for(let j=0;j<19;j++){
      const a=j*2.417, d=.39*(1-j/21);
      const xx=u+d*cos(a),yy=1.18+j*.033,zz=1.99+d*sin(a);
      const leaf=s<0?(j%2?pink:cream):(j%4?0x229774:0xff9629);
      m.face(brass,[u,.92,2],[u,1,1.98],[xx,yy,zz]);
      m.ring(leaf,xx,yy-.076,zz,.01,.077,.128,5);
      m.ring(leaf,xx,yy,zz,.128,.094,.021,5);
    }
  }
  return m.geometry();
}

const paperVertex=/*glsl*/`
varying vec3 tint, world;
void main(){
  tint=color;
  world=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`;
const paperFragment=/*glsl*/`
varying vec3 tint,world;
uniform float flash;
void main(){
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  vec3 v=normalize(cameraPosition-world);
  vec3 L=normalize(vec3(-.58,.78,.63));
  float key=max(dot(n,L),0.);
  float edge=pow(1.-abs(dot(n,v)),3.);
  float metal=step(.68,tint.r)*step(.4,tint.g)*(1.-step(.45,tint.b));
  float foil=pow(max(dot(n,normalize(v+L)),0.),15.);
  vec3 lamp=vec3(abs(world.x)-3.28,world.y-4.,world.z+1.85);
  float warmth=(.52+.23*flash)/(1.+2.*dot(lamp,lamp));
  vec3 col=tint*(vec3(.35,.35,.49)+vec3(.71,.68,.59)*key+vec3(1.,.43,.08)*warmth);
  col+=vec3(.21,.39,.63)*edge*.6 + vec3(.92,.75,.35)*foil*(.08+.57*metal);
  col*=.69+.31*smoothstep(.27,1.1,world.y);
  col*=1.-.25*abs(n.x);
  if(tint.r>.91 && tint.g>.88 && tint.b>.8)col+=.09;
  if(tint.r>.99 && tint.g>.99)col=vec3(1.,.86,.53)+.22*max(n.z,0.)+.17*flash;
  float fleck=fract(sin(dot(floor(world.xy*192.),vec2(51.5,17.4)))*13982.27);
  gl_FragColor=vec4(col+(.028+.055*metal)*(fleck-.5),1.);
}
`;

const skyVertex=/*glsl*/`
varying vec3 ray;
void main() {
  ray=position;
  gl_Position=(projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.)).xyww;
}
`;
const skyFragment=/*glsl*/`
varying vec3 ray;
uniform vec3 moon;
uniform float phase;
float random(vec2 p){return fract(sin(dot(p,vec2(317.84,849.77)))*6583.4);}
void main(){
  vec3 v=normalize(ray);
  vec2 sky=v.xy/max(.1,-v.z);
  vec3 col=mix(vec3(.008,.016,.074),vec3(.22,.36,.60),exp(-abs(v.y)*12.));
  float r=distance(v,moon);
  col+=vec3(.12,.21,.29)*exp(-6.*r)+vec3(.38,.41,.39)*exp(-46.*abs(r-.047));
  vec2 grid=sky*88.;
  float seed=random(floor(grid));
  float dotInSky=1.-smoothstep(.004,.088,length(fract(grid)-vec2(seed,fract(seed*19.))));
  col+=step(.91,seed)*dotInSky*(.65+.31*sin(seed*292.+phase*3.));
  float shadow=0.;
  for(int i=0;i<3;i++){
    float x=sky.x*float(27+i*6);
    float h=mix(random(vec2(floor(x),float(i))),random(vec2(floor(x)+1.,float(i))),fract(x));
    shadow+=h*(.014-float(i)*.003);
  }
  col=mix(col,vec3(.1,.165,.31),1.-smoothstep(shadow-.042,shadow-.040,sky.y));
  col=mix(col,vec3(1.,.965,.833),1.-smoothstep(.046,.047,r));
  gl_FragColor=vec4(col,1.);
}
`;

const waterFragment=/*glsl*/`
varying vec3 vPos;
varying float vH;
uniform vec3 moon;
uniform sampler2D reflection;
uniform mat4 reflectedVP;
uniform float uSwellAmp,flash,phase;
void main(){
  vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
  vec3 view=normalize(cameraPosition-vPos);
  vec3 ref=reflect(-view,n);
  float glint=max(dot(ref,moon),0.);
  float d=distance(cameraPosition,vPos);
  float crest=smoothstep(-.4,.8,vH/uSwellAmp);
  vec3 col=mix(vec3(.013,.041,.12),vec3(.096,.238,.412),clamp(.23+.19*crest+n.z*5.7+n.x*1.4,0.,1.));
  col+=vec3(.35,.65,1.)*pow(glint,45.)*.47;
  col+=vec3(.97,.95,.84)*pow(glint,490.)*1.27;
  col=mix(col,vec3(.179,.302,.49),smoothstep(29.,84.,d));
  vec4 clip=reflectedVP*vec4(vPos.x,0.,vPos.z,1.);
  vec2 uv=clip.xy/clip.w*.5+.5;
  uv+=vec2(n.x*.15,n.z*.25-vH*.084);
  vec4 paper=texture2D(reflection,uv);
  float valid=step(.001,uv.x)*step(.001,uv.y)*step(uv.x,.999)*step(uv.y,.999);
  vec2 boat=vec2(vPos.x,vPos.z-2.25);
  col*=.45+.55*smoothstep(1.,5.,length(boat*vec2(.68,1.)));
  col+=valid*.76*paper.rgb*step(.0,clip.w);
  vec2 ripples=vec2(vPos.x*.74,vPos.z);
  float ripple=length(ripples)+n.z*1.87;
  float u=fract(phase*2./3.141593);
  col+=vec3(.13,.32,.56)*exp(-abs(ripple-(2.7+4.5*u))*17.)*(1.-u)*(.3+.33*flash);
  gl_FragColor=vec4(col,1.);
}
`;

const swellDirections=[
  [1,.6,.35,.7,.55],[-.7,1,.52,1.1,.35],[.2,-1,.9,1.6,.18],
] as const;
// Sample the three long waves of seaVertex at the four corners. Choppy
// high-frequency waves are too short to roll the entire hull.
function swell(x:number,z:number,t:number,travel:number,amp:number){
  let y=0;
  for(const [u,v,f,s,h] of swellDirections)y+=h*sin((u*x+v*(z-travel))/Math.hypot(u,v)*f+t*s);
  return amp*y;
}

function glowMap(){
  const image=document.createElement('canvas');
  image.width=image.height=128;
  const ctx=image.getContext('2d')!,g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#fff0bd');g.addColorStop(.22,'#ffc587a1');
  g.addColorStop(.48,'#ff5b3233');g.addColorStop(1,'#d3020100');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  return new T.CanvasTexture(image);
}

function init(){
  const gl=GlContext.get(),renderer=gl.renderer;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(30,1200/650,.08,185);
  const reflected=camera.clone();
  reflected.layers.set(1);
  const mirror=new T.WebGLRenderTarget(768,416);
  const reflectedVP={value:new T.Matrix4()};
  const phase={value:0},flash={value:0};
  const moon={value:new T.Vector3(.223,.071,-1).normalize()};
  const sky=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({
    vertexShader:skyVertex,fragmentShader:skyFragment,side:T.BackSide,depthWrite:false,
    uniforms:{phase,moon},
  }));
  sky.frustumCulled=false;
  scene.add(sky);
  const waves={uTime:{value:0},uHigh:{value:0},uBass:{value:0},uIntensity:{value:.34},uSwellAmp:{value:0},uTravel:{value:0}};
  const sea=new T.PlaneGeometry(110,100,132,121);
  sea.rotateX(-PI/2);sea.translate(0,0,-32);
  const surface=new T.Mesh(sea,new T.ShaderMaterial({
    vertexShader:seaVertex,fragmentShader:waterFragment,
    uniforms:{...waves,moon,flash,phase,reflection:{value:mirror.texture},reflectedVP},
  }));
  surface.frustumCulled=false;
  scene.add(surface);
  const boat=new T.Mesh(court(),new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,vertexShader:paperVertex,fragmentShader:paperFragment,uniforms:{flash},
  }));
  boat.layers.enable(1);
  scene.add(boat);
  const bloom=new T.SpriteMaterial({map:glowMap(),blending:T.AdditiveBlending,transparent:true,depthWrite:false});
  for(const s of sides){
    const light=new T.Sprite(bloom);light.position.set(s*3.28,3.98,-1.474);
    light.layers.enable(1);light.scale.set(1.82,1.82,1.82);boat.add(light);
  }
  const flakes=new Paper();
  flakes.face(cream,[0,-.057,0],[-.045,.025,0],[-.01,.073,.036],[0,.044,.025]);
  flakes.face(pink,[0,-.057,0],[.045,.025,0],[.01,.073,.018],[0,.044,.025]);
  const petals=new T.InstancedMesh(flakes.geometry(),new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),107);
  petals.frustumCulled=false;scene.add(petals);
  const leaf=new T.Object3D();
  const oldColor=new T.Color();
  const bg=new T.Color(night);
  const eye=new T.Vector3();
  return (c:CanvasRenderingContext2D,b:number,a:RenderInput)=>{
    // Keep the Finder image at native resolution on the 0.75-scale renderer.
    gl.ensureSize(1600,867);
    const t=b*tau/16, close=Math.pow((1-cos(t))*.5,2.15);
    const bass=a.bass??0,high=a.high??0;
    phase.value=t;flash.value=(a.beatPulse??0)*.6+.4*bass;
    bloom.opacity=.44+.24*flash.value;
    const clock=1.8*sin(t)+.54*sin(2*t);
    const travel=-3.15*cos(t)+1.7*sin(2*t);
    const amp=.287+.092*bass;
    waves.uTime.value=clock;waves.uTravel.value=travel;waves.uSwellAmp.value=amp;
    waves.uBass.value=bass;waves.uHigh.value=.22+.39*high;
    const x=.4*sin(t),z=.24*cos(t*2);
    const l=swell(x-3.5,z,clock,travel,amp),r=swell(x+3.5,z,clock,travel,amp);
    const f=swell(x,z+2.45,clock,travel,amp),q=swell(x,z-2.45,clock,travel,amp);
    const h=(l+r+f+q)*.25;
    boat.position.set(x,h,z);
    boat.rotation.set((q-f)/4.9,.064*sin(2*t),(r-l)/7);
    const orbit=.066+.397*sin(t+.14);
    const dist=16.7-10.4*close;
    const height=3.9+1.96*sin(t)+1.24*close;
    camera.position.set(x+dist*sin(orbit),height,dist*cos(orbit));
    eye.set(x+close*.52,1.89+1.72*close+.54*h,z-1.77*close);
    camera.lookAt(eye);
    camera.fov=29-6.7*close;camera.updateProjectionMatrix();
    for(let j=0;j<petals.count;j++){
      const u=(j*.61803399+b/16)%1;
      leaf.position.set(-9+18*u,5.18+3.82*sin(j*147-t)+.67*sin(4*t+j),-7+13*((j*79)%107)/107+1.15*cos(j*2+t*2));
      leaf.rotation.set(t*4+j,t*3-j*2,t*5+j*7);
      leaf.scale.setScalar(.38+(j%6)*.136);
      leaf.updateMatrix();petals.setMatrixAt(j,leaf.matrix);
    }
    petals.instanceMatrix.needsUpdate=true;
    // Reflect the live camera in the mean water plane. Layer 1 contains
    // only the court and lamps, so the sea never samples its own target.
    reflected.position.copy(camera.position);reflected.position.y*=-1;
    reflected.lookAt(eye.x,-eye.y,eye.z);
    reflected.projectionMatrix.copy(camera.projectionMatrix);
    reflected.updateMatrixWorld();
    reflectedVP.value.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse);
    const previous=renderer.getRenderTarget();
    renderer.getClearColor(oldColor);
    const opacity=renderer.getClearAlpha();
    try{
      renderer.setRenderTarget(mirror);
      renderer.setClearColor(0x000000,0);
      renderer.render(scene,reflected);
      renderer.setRenderTarget(null);
      renderer.setClearColor(bg,1);
      renderer.render(scene,camera);
      c.drawImage(gl.canvas,0,0,1200,650);
    }finally{
      renderer.setRenderTarget(previous);
      renderer.setClearColor(oldColor,opacity);
    }
  };
}
let project:ReturnType<typeof init>|undefined;
export function floating(c:CanvasRenderingContext2D,b:number,a:RenderInput):void{
  (project??=init())(c,b%16,a);
}
