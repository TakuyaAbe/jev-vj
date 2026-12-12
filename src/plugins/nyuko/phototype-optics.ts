import * as T from 'three';
import { mirrorY, lensY, filmZ, surface } from './phototype-body';
import { sortAt, sentence, exposure } from './negative';
import { ramp, TAU, mincho } from './print-tools';

// All optical distances are measured from the centre of the negative. Fold
// the image distance at the mirror, keeping the diverging cone continuous.
const distance=mirrorY-lensY+filmZ;
const magnification=distance/lensY;
const sizes=[[1,1],[.62,1],[.43,1],[1,.58],[1,.42],[.82,1]];
const cell=.72;
const vertexShader=`
  varying vec2 vUv;
  varying vec3 world;
  void main(){
    vUv=uv;
    vec4 p=modelMatrix*vec4(position,1.);
    world=p.xyz;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`;

export function optics(scene:T.Scene){
  // Only the live portion of the negative needs to withstand the loupe.
  const cols=10,rows=8,em=272;
  const map=surface(em*cols,em*rows,c=>{
    c.fillStyle='#000';c.fillRect(0,0,c.canvas.width,c.canvas.height);
    c.font='500 '+(.79*em)+'px '+mincho;c.fillStyle='white';
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)
      c.fillText(sortAt(x+11,y+5),em*(x+.5),em*(y+.52));
  });
  map.colorSpace=T.NoColorSpace;
  const gate=new T.Vector2(), warmth=new T.Color(), aspect=new T.Vector2();
  const uniforms={glass:{value:map},gate:{value:gate},matrixSize:{value:new T.Vector2(cols,rows)},
    power:{value:0},lightColor:{value:warmth},aspect:{value:aspect}};
  const shader=`
    varying vec2 vUv;
    varying vec3 world;
    uniform sampler2D glass;
    uniform vec2 gate,matrixSize,aspect;
    uniform vec3 lightColor;
    uniform float power;
    float maskAt(vec2 p,float blur){
      return textureLod(glass,gate+p/matrixSize,blur).r;
    }`;
  const lens=new T.Mesh(new T.CircleGeometry(.325,96),new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader:shader+`
      void main(){
        vec2 p=vUv-.5;
        float r=length(p);
        vec2 sampleAt=p*(1.08+r*r*.67);
        float ink=maskAt(sampleAt,0.);
        float edge=smoothstep(.35,.51,r);
        vec3 col=mix(vec3(.034,.04,.04),vec3(.007,.01,.03),edge);
        col+=lightColor*(.65+.77*power)*pow(ink,.56)*(1.-edge*.7);
        col+=lightColor*(.07+.18*power)*(1.-edge);
        float front=exp(-abs(length((p+vec2(.022,-.024))*vec2(.95,1.04))-.427)*43.);
        col+=vec3(.46,.68,.84)*front*smoothstep(.1,.56,p.y-p.x);
        col+=vec3(.32,.19,.14)*smoothstep(.40,.54,r);
        if(min(abs(p.x),abs(p.y))<.0025 && r>.27)col=vec3(.91,.16,.03);
        gl_FragColor=vec4(col,1.);
      }`,
  }));
  lens.rotation.x=-Math.PI/2;lens.position.y=.178;scene.add(lens);

  // Integrate scattering along the camera ray through the illuminated frustum.
  // The projected strokes soften as the aperture comes into focus at the pupil.
  function shaft(start:number,end:number,r1:number,r2:number,leg:number){
    const h=end-start;
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{...uniforms,segment:{value:new T.Vector4(start,h,r1,r2)},leg:{value:leg}},
      vertexShader,fragmentShader:shader+`
      uniform vec4 segment;
      uniform float leg;
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        vec3 pos=world;
        if(leg>1.5){pos=vec3(pos.x,pos.z,pos.y-${mirrorY});ray=ray.xzy;}
        pos.y-=segment.x;
        float stride=.047/max(.47,length(ray.xz));
        float lum=0.;
        for(int i=0;i<18;i++){
          pos+=ray*stride;
          float f=pos.y/segment.y;
          if(f<0. || f>1.)break;
          float radius=mix(segment.z,segment.w,f);
          vec2 p=pos.xz/(2.*radius);
          if(leg<.5)p.y=-p.y;else p/=aspect;
          float radial=dot(p,p);
          if(radial>.25)break;
          float blur=leg<.5?f:leg<1.5?1.-f*.46:(1.-f)*.54;
          float ink=maskAt(p,1.1+4.5*blur);
          float density=(.18+ink*2.36)*(1.-smoothstep(.08,.25,radial));
          lum+=density*(.14/radius)*stride;
        }
        gl_FragColor=vec4(lightColor*lum*(.06+power*3.46),1.);
      }`});
    const beam=new T.Mesh(new T.CylinderGeometry(r2,r1,h,48,1,false),mat);
    if(leg===2){beam.rotation.x=Math.PI/2;beam.position.set(0,mirrorY,h/2)}
    else beam.position.y=start+h/2;
    scene.add(beam);
  }
  const pupil=.118, negativeRadius=.154, projected=negativeRadius*magnification;
  const fold=pupil+(projected-pupil)*(mirrorY-lensY)/distance;
  shaft(.181,lensY,negativeRadius,pupil,0);
  shaft(lensY,mirrorY,pupil,fold,1);
  shaft(0,filmZ,fold,projected,2);

  const glow=surface(128,128,c=>{
    const g=c.createRadialGradient(64,64,1,64,64,64);
    for(const [i,a] of [1,.53,.24,.11,.05,.021,0].entries())g.addColorStop(i/6,'rgba(255,255,255,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const haloes=[.205,lensY-.558,lensY+.53,mirrorY].map(y=>{
    const s=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));
    s.position.y=y;scene.add(s);return s;
  });
  const source=new T.PointLight(0xffbd72,1,3.8,1.72);source.position.set(.01,.42,.018);scene.add(source);
  const image=new T.PointLight(0xff9e51,1,4,1.72);image.position.set(0,2.51,.06);scene.add(image);
  const specks=new T.BufferGeometry();
  const dust=new T.BufferAttribute(new Float32Array(205*3),3);
  specks.setAttribute('position',dust);
  const motes=new T.Points(specks,new T.PointsMaterial({size:.015,map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  motes.frustumCulled=false;scene.add(motes);
  // Simulated positive proof, seen through the back of a translucent strip.
  // The upper band holds regular forms and the lower band the lens variants.
  const master=surface(256*sentence.length,512,c=>{
    c.fillStyle='black';c.fillRect(0,0,c.canvas.width,512);
    c.fillStyle='white';c.font='500 211px '+mincho;
    for(const [j,letter] of [...sentence].entries())for(const row of [0,1]){
      const [w,h]=sizes[row?j%sizes.length:0]!;
      c.save();c.translate(128+256*j,135+row*256);c.scale(w!,h!);c.fillText(letter,0,0);c.restore();
    }
  });
  master.colorSpace=T.NoColorSpace;
  const strip=new T.ShaderMaterial({
    uniforms:{...uniforms,master:{value:master},feed:{value:0},count:{value:0},variant:{value:0},opacity:{value:1}},
    vertexShader,fragmentShader:shader+`
     uniform sampler2D master;
     uniform float feed,count,variant,opacity;
     void main(){
       float u=world.x/${cell}+feed+.5;
       float v=(world.y-${mirrorY})/${cell}+.5;
       float grain=fract(52.982*fract(dot((world.xy+vec2(feed*${cell},0.))*332.,vec2(.06711,.00584))))-.5;
       float wash=1.-smoothstep(.25,.506,abs(world.y-${mirrorY}));
       float vignette=1.-.24*pow(abs(world.x)/5.,3.);
       float highlight=power*exp(-7.*dot(vec2(world.x,world.y-${mirrorY}),vec2(world.x,world.y-${mirrorY})));
       float ink=0.;
       vec2 coord=vec2(u/${sentence.length}.0,(v+1.-variant)*.5);
       float focus=texture2D(master,coord).r;
       float blur=textureLod(master,coord,3.6).r;
       if(u>=0.&&u<${sentence.length}. && v>0.&&v<1.){
         float amount=smoothstep(0.,.4,count-floor(u));
         ink=mix(blur,focus,amount)*amount*opacity;
       }
       vec3 paper=vec3(.89,.803,.635)*(.57+.43*wash)*vignette;
       vec3 tint=mix(paper,vec3(.075,.047,.046),ink);
       tint+=lightColor*highlight*(.17+.5*ink);
       gl_FragColor=vec4(tint+grain*.055,1.);
     }`});
  const film=new T.Mesh(new T.PlaneGeometry(10.25,1.025),strip);
  film.position.set(0,mirrorY,filmZ);scene.add(film);
  return (b:number,variant:number,bass:number,high:number)=>{
    const {x,y,flash,n}=exposure(b);
    const light=flash*(1+.5*bass);
    gate.set((x-11+.5)/cols,1-(y-5+.5)/rows);
    const dims=sizes[variant?n%sizes.length:0]!;
    aspect.set(dims[0]!,dims[1]!);
    warmth.setRGB(1,.72,.39);
    if(variant)warmth.setRGB(.5,.82,1);
    uniforms.power.value=light;
    for(const [j,s] of haloes.entries()){
      s.material.color.copy(warmth);s.material.opacity=.16+.56*light;
      s.scale.setScalar((j===0?.86:1.28)+light*.41);
    }
    source.color.copy(warmth);image.color.copy(warmth);
    source.intensity=.089+light*.78;image.intensity=.15+light*2.35;
    motes.material.color.copy(warmth);motes.material.opacity=(.14+.7*light+.25*high);
    for(let j=0;j<dust.count;j++){
      const t=TAU*b/16;
      dust.setXYZ(j,.56*Math.cos(3*j+t*2)+.12*Math.sin(j+t),.3+(j*.513+b/4)%3.62,.48*Math.sin(j*37+t));
    }
    dust.needsUpdate=true;
    const back=ramp(b,12.49,13.53);
    strip.uniforms.feed!.value=(Math.min(n+ramp(b%1,.46,.86),sentence.length-1)*(1-back)+(sentence.length-1)*.5*back)*(1-ramp(b,15.48,16));
    strip.uniforms.count!.value=b+.025;
    strip.uniforms.variant!.value=variant;
    strip.uniforms.opacity!.value=1-ramp(b,15.52,15.95);
  };
}
