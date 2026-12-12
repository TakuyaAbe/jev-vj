import { defineThreeScene } from '../api';
import { mincho, imprint } from '../press/composition';
import { cycle } from './score';

// The die only modifies the height field. Ink never enters the material.
export default defineThreeScene({
  id:'a14', group:'etude', name:'空押しの返事',
  description:'紙に刻まれた声の震え。光の角度が浅くなると、凹みの影だけで「はい」と読める。',
  short:'白い紙の起伏が光で発声する。余韻・ブレイク',
  setup({scene, THREE, uniforms}){
    let seed = 313;
    const random = () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function surface(w:number,h:number){
      const canvas=document.createElement('canvas');
      canvas.width=w;
      canvas.height=h;
      return canvas.getContext('2d')!;
    }
    const stamp=surface(2048,1024);
    const soft=surface(2048,1024);
    stamp.fillStyle='#000';
    stamp.fillRect(0,0,2048,1024);
    imprint(stamp,'は','700 850px '+mincho,204,110,790,798,'white');
    imprint(stamp,'い','700 850px '+mincho,1110,240,763,592,'white');
    soft.filter='blur(7px)';
    soft.drawImage(stamp.canvas,0,0);

    const pulp=surface(512,512);
    const g=pulp.createImageData(512,512);
    for(let i=0;i<g.data.length;i+=4){
      const v=40+88*(random()+random());
      g.data.set([v,v,v,255],i);
    }
    pulp.putImageData(g,0,0);
    for(let i=0;i<5700;++i){
      const x=random()*512,y=random()*512;
      const l=3+random()**5*38, a=(random()-.5)*3.14;
      const dx=l*Math.cos(a),dy=l*Math.sin(a);
      pulp.lineWidth=.3+random();
      pulp.strokeStyle=random()>.45?'#fff6':'#22181250';
      pulp.beginPath();
      pulp.moveTo(x,y);
      pulp.quadraticCurveTo(x+dx*.52+random()*5,y+dy*.5-2,x+dx,y+dy);
      pulp.stroke();
    }
    const fibre=new THREE.CanvasTexture(pulp.canvas);
    fibre.wrapS=fibre.wrapT=THREE.RepeatWrapping;
    // Project an out-of-focus bough onto the surface from outside the crop.
    const shadow=surface(1024,640);
    shadow.fillStyle='#000';
    shadow.fillRect(0,0,1024,640);
    shadow.fillStyle=shadow.strokeStyle='#fff';
    const bough=(x:number,y:number,a:number,l:number,n:number)=>{
      const u=x+Math.cos(a)*l,v=y+Math.sin(a)*l;
      shadow.lineWidth=1+n*n*.43;
      shadow.beginPath();
      shadow.moveTo(x,y);
      shadow.quadraticCurveTo((x+u)/2+12,(y+v)/2-4,u,v);
      shadow.stroke();
      if(n>0){
        bough(u,v,a+random()*.38-.19,l*.82,n-1);
        bough(u,v,a+(random()>.5?1:-1)*(.3+random()*.9),l*.74,n-1);
      }else{
        const r=4+random()*15;
        for(let j=0;j<5;j++){
          const t=a+j*1.257;
          shadow.beginPath();
          shadow.ellipse(u+r*.6*Math.cos(t),v+r*.6*Math.sin(t),r*.6,r*.45,t,0,6.284);
          shadow.fill();
        }
      }
    };
    bough(-50,584,-.56,130,5);
    bough(1030,60,2.96,144,5);
    const blur=surface(1024,640);
    blur.filter='blur(8px)';
    blur.drawImage(shadow.canvas,0,0);

    const phase={value:0};
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      uniforms:{...uniforms,phase,die:{value:new THREE.CanvasTexture(soft.canvas)},fibre:{value:fibre},twig:{value:new THREE.CanvasTexture(blur.canvas)}},
      vertexShader:`
        varying vec2 st;
        void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
      `,
      fragmentShader:`
        varying vec2 st;
        uniform sampler2D die, fibre, twig;
        uniform vec2 uRes;
        uniform float phase,uBass,uIntensity,uBeatPulse;
        float imprintAt(vec2 p){
          return texture2D(die,p*vec2(.5,1.)+.5).r;
        }
        void main(){
          float time=phase*6.2831853;
          vec2 q=(st-.5)*uRes/min(uRes.x,uRes.y);
          float turn=smoothstep(.305,.53,phase)-smoothstep(.765,.966,phase);
          float angle=.058+.08*cos(time);
          vec2 p=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q;
          if(uRes.y>uRes.x)p=vec2(p.y,-p.x);
          p*=max(1.,1.84*min(uRes.x,uRes.y)/max(uRes.x,uRes.y))*(1.18-.15*turn);
          float grain=texture2D(fibre,p*1.84).r-.5;
          float warp=texture2D(fibre,p*.31).r-.5;
          p+=vec2(grain,warp)*.003;
          float depth=imprintAt(p);
          float rake = turn*(.92+.08*uBass);
          vec2 light = normalize(vec2(-.26+.9*sin(time+.72),.63));
          float x=p.x-.16*sin(time);
          float ring=length(vec2(x+1.,p.y*1.6));
          float wave=cos(115.*ring-100.531*time/6.2831853);
          float band=(ring-2.35*fract(phase*4.))/.28;
          float ridge=exp(-band*band);
          float hum=wave*(.006+.009*uBass)*ridge*(1.-turn);
          float relief=-depth*.052*rake + hum + grain*.00036 + warp*.00055;
          vec2 slope=vec2(dFdx(relief),dFdy(relief))*min(uRes.x,uRes.y);
          vec3 n=normalize(vec3(-slope,1.));
          float illumination=dot(n,normalize(vec3(light,mix(1.38,.29,rake))));
          // Height samples toward the source produce a travelling cast shadow
          // inside each counter and a bright lip on the opposing wall.
          float penumbra=0.;
          for(int i=1;i<=8;i++){
            float d=float(i)*.0065;
            float occlusion=depth-imprintAt(p+light*d);
            penumbra=max(penumbra,occlusion*(1.-d*11.));
          }
          float branch=texture2D(twig,st*.88+.06+vec2(.05*sin(time),.024*cos(time))).r;
          float window=smoothstep(-.2,.05,q.x+q.y*.72-.96*cos(time*2.)+.49);
          vec3 vellum=mix(vec3(.62,.66,.74),vec3(1.,.957,.87),.55+.45*window);
          float tone=.53+.48*illumination+.13*rake - rake*(.65*penumbra+.07*depth);
          tone+=.15*grain+.09*warp+.025*uIntensity*uBeatPulse;
          tone*=1.-branch*.38-.125*dot(q,q);
          gl_FragColor=vec4(vellum*max(.04,tone),1.);
        }
      `,
    }));
    sheet.frustumCulled=false;
    scene.add(sheet);
    return {update(input){phase.value=cycle(input)}};
  },
});
