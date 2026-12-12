import { defineThreeScene, THREE } from '../api';

const tau = Math.PI * 2;

// Paint a pair of mirrored miniatures on the concave inner walls.
function miniature() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 768;
  const c = canvas.getContext('2d')!;
  const ink = '#351832', gold = '#ffe4a2', red = '#df3451';
  function dot(x: number, y: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath(); c.arc(x,y,r,0,tau); c.fill();
  }
  const sky = c.createLinearGradient(0,0,0,520);
  sky.addColorStop(0,'#c57a3f'); sky.addColorStop(.72,gold); sky.addColorStop(1,'#fff6e0');
  c.fillStyle = sky;
  c.fillRect(0,0,768,768);
  dot(330,335,117,red);
  for (let row=0; row<3; row++) {
    c.fillStyle = ['#b37457','#7b454e',ink][row]!;
    c.beginPath();
    for (let x=0; x<=768; x++) {
      const y = 395+row*50 + 51*Math.sin(x*.012+row*2.7)+12*Math.sin(x*.03+row)+3*Math.sin(x*.21+row);
      c.lineTo(x,y);
    }
    c.lineTo(768,768); c.lineTo(0,768); c.fill();
  }
  c.lineWidth = 2;
  c.strokeStyle = gold;
  for (let row=0; row<10; row++) {
    for(let x=(row%2)*36; x<815; x+=72) {
      const y = 571+row*24;
      dot(x,y,36,'#224853');
      for (let r=5; r<=36; r+=6) {
        c.beginPath(); c.arc(x,y,r,Math.PI,tau); c.stroke();
      }
    }
  }
  c.fillStyle=gold;
  for (const [x,y,w] of [[84,324,187],[137,310,94],[283,373,274],[352,362,131],[168,478,289],[359,490,133]] as const) {
    c.fillRect(x,y,w,6);
  }
  c.strokeStyle = ink;
  c.lineCap='round';
  for(const [x,y,m,n,a,b,width] of [
    [740,507,575,506,528,278,18],[563,392,536,264,362,222,10],
    [534,285,502,211,537,117,7],[624,451,536,381,446,407,7],
    [507,272,451,249,392,261,5],[657,478,599,341,634,270,6],
  ] as const) {
    c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(m,n,a,b); c.lineWidth=width; c.stroke();
  }
  for(const [x,y,r] of [
    [388,222,34],[441,249,23],[509,196,51],[556,232,28],[539,291,35],[569,346,24],
    [600,380,46],[641,338,28],[506,419,35],[455,399,22],[641,433,29],[508,330,16],
  ] as const) {
    for(let i=0; i<5; i++) {
      const a = i*tau/5+x;
      const px = x+.58*r*Math.cos(a), py = y+.58*r*Math.sin(a);
      dot(px,py,r*.46,gold);
      dot(px,py,r*.42,x%2 ? '#f37891':'#fff6ef');
    }
    dot(x,y,r*.25,red);
    for(let i=0; i<8; i++) dot(x+r*.19*Math.cos(i*tau/8), y+r*.19*Math.sin(i*tau/8), r*.05,gold);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Sweep outwards from the painted centre, around the lip and back underneath.
// The ribs follow rays from the hinge rather than the centre of the valve.
function valve() {
  const p: number[] = [], uv: number[] = [], faces: number[] = [];
  const rows = 54, cols = 232;
  for (let j=0; j<=2*rows+1; j++) {
    const outer = j>rows;
    const r = (outer ? 2*rows+1-j : j)/rows;
    for(let i=0; i<=cols; i++) {
      const a = i*tau/cols, x = 1+r*Math.cos(a);
      const y = 1.33*r*Math.sin(a)*(.68+.32*x);
      const rib = Math.cos(42*Math.atan2(y,.11+x));
      const relief = (.5+.5*rib)*(.022+.005*Math.cos(70*x));
      const z = -.57*(1-r*r) + (outer ? -.057-relief : .009*rib*r*r);
      p.push(x*1.13,y*(1+relief*r*r),z);
      uv.push(r,outer ? 1 : 0);
      const k = p.length/3-1;
      if (j && i) faces.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}

export default defineThreeScene({
  id:'kaiawase', name:'貝合わせ', group:'hina',
  description:'漆の闇に浮かぶ一対の貝が音に合わせて開く。金地に描いた桃と朝日の絵が向かい合い、高音で箔がきらめく。',
  short:'金箔の貝が開き桃の細密画が現れる。静かなイントロ・間奏',
  fov:38,
  setup({scene,camera,uniforms}) {
    const time = { value: 0 };
    const u = { ...uniforms, time, printMap:{ value:miniature() } };
    const finish = new THREE.ShaderMaterial({
      uniforms:u, side:THREE.DoubleSide,
      vertexShader: `
        varying vec3 p, n, eye;
        varying vec2 detail;
        void main(){
          p = position;
          detail = uv;
          n = normalMatrix*normal;
          vec4 v = modelViewMatrix*vec4(position,1.);
          eye = -v.xyz;
          gl_Position = projectionMatrix*v;
        }`,
      fragmentShader: `
        uniform sampler2D printMap;
        uniform vec3 uColA,uColB,uColC;
        uniform float time, uHigh, uBeatPulse;
        varying vec3 p,n,eye;
        varying vec2 detail;
        void main(){
          vec3 N=normalize(n);
          vec3 V=normalize(eye);
          vec3 R=reflect(-V,N);
          float sheen=pow(.5+.5*cos(R.x*6.+R.y*2.+time),9.);
          float fresnel=1.-min(1.,abs(dot(V,N)));
          vec3 pearl=mix(vec3(.92,.58,.53),uColB,.31+.23*sin(p.x*13.+4.*R.y));
          vec3 gold=vec3(.98,.57,.115)+.15*uColC;
          vec3 col=pearl*(.36+.27*N.y)+.44*sheen*uColC+fresnel*.36;
          if(detail.y<.5) {
            vec2 v=vec2(p.x/2.26,.5+p.y*.345);
            vec3 paint=texture2D(printMap,v).rgb;
            col=mix(paint*(.91+.15*N.y)+sheen*.055,col,smoothstep(.80,.835,detail.x));
          }else{
            float lines=sin(length(p.xy)*133.+sin(p.y*16.));
            col*=.88+.12*lines;
          }
          float r=detail.x;
          if(r>.962 || abs(r-.82)<.012 || abs(r-.87)<.005)
            col=gold*(.51+sheen+.44*uHigh+.25*uBeatPulse);
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`,
    });
    const right = new THREE.Mesh(valve(),finish), left = right.clone();
    left.scale.x=-1;
    const pair = new THREE.Group();
    pair.add(left,right);
    scene.add(pair);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      uniforms:u,depthWrite:false,
      vertexShader:`void main(){gl_Position=vec4(position.xy,.999,1.);}`,
      fragmentShader:`
        uniform vec2 uRes;
        uniform vec3 uColBg, uColA, uColC;
        uniform float time,uHigh;
        void main(){
          vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;
          vec2 cell = 21.*p+vec2(time*.17,time*.31);
          float seed = fract(sin(dot(floor(cell),vec2(43.,89.)))*321.2);
          vec2 q = abs(fract(cell)-.5);
          float leaf=step(.81,seed)*(1.-smoothstep(.014,.047,max(q.x,q.y)));
          float gleam = .46+.42*sin(time*3.+seed*92.)+.12*uHigh;
          vec3 lacquer = uColBg*.58 + (vec3(.12,.003,.007)+.025*uColA)*exp(-5.*dot(p,p));
          lacquer += (vec3(1.,.61,.24)+uColC*.18)*leaf*gleam;
          gl_FragColor=vec4(lacquer,1.);
          #include <colorspace_fragment>
        }`,
    }));
    ground.frustumCulled=false;
    ground.renderOrder=-1;
    scene.add(ground);
    let lift=0;
    return {
      update({dt,bass,intensity,beatPulse,bpm}){
        time.value += Math.min(.1,dt)*(bpm>60?bpm/60:2)*(.27+.31*intensity);
        lift+=((.33*bass+.67*beatPulse)*intensity-lift)*(1-Math.exp(-8*dt));
        const t = time.value;
        const hinge=.12+1.37*(.5+.5*Math.sin(.85*t-1.25))**3-.115*lift;
        left.rotation.y=hinge;
        right.rotation.y=-hinge;
        pair.rotation.set(-.23+.16*Math.sin(.79*t),.47*Math.sin(.61*t+.33),.25*Math.cos(.47*t));
        pair.position.z=-.2-.74*Math.sin(hinge)+.16*lift;
        camera.position.z=5.28/Math.min(1,camera.aspect/1.54);
      },
      reset(){time.value=lift=0;},
    };
  },
});
