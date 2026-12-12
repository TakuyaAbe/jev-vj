import { defineThreeScene, THREE } from '../api';

const sans = '"Helvetica Neue", Arial, "Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif';
const serif = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif';
const black = '#1b1819', ivory = '#fff9e9', red = '#ed302f';

// Four original double-page prints. Store the whole run as a single atlas,
// so all three visible paper surfaces use the same texture and material.
function signatures() {
  const page = document.createElement('canvas');
  page.width = 1280;
  page.height = 880*4;
  const g = page.getContext('2d')!;
  function type(text: string, x: number, y: number, size: number, ink: string, font = sans, weight = 700) {
    g.font = weight+' '+size+'px '+font;
    g.fillStyle = ink;
    g.fillText(text,x,y);
  }
  function disk(x: number,y: number,r: number,ink: string) {
    g.fillStyle = ink;
    g.beginPath();
    g.arc(x,y,r,0,Math.PI*2);
    g.fill();
  }
  for (let i=0; i<4; ++i) {
    g.save();
    g.translate(0,i*880);
    g.beginPath();
    g.rect(0,0,1280,880);
    g.clip();
    const dark = i===2;
    const ink = dark ? ivory : black;
    g.fillStyle = dark ? black : ivory;
    g.fillRect(0,0,1280,880);
    type('桃の節句',50,65,24,ink);
    type('HINA MATSURI',1035,65,24,ink);
    g.fillStyle = ink;
    g.fillRect(50,85,1180,2);
    if (i===0) {
      type('春',58,620,505,black,serif,500);
      disk(962,426,246,red);
      type('は',887,400,148,ivory,serif);
      type('る',887,556,148,ivory,serif);
    } else if (i===1) {
      // Fold line bisects the largest blossom.
      for (const [x,y,r] of [[232,448,172],[640,448,215],[1048,448,172]] as const) {
        for (let k=0; k<5; ++k) {
          const a = k*Math.PI*.4-.5*Math.PI;
          disk(x+r*.57*Math.cos(a),y+r*.57*Math.sin(a),r*.43,x===640?black:red);
        }
        disk(x,y,r*.18,ivory);
      }
      type('MoMo',49,204,105,black);
      type('花 桃',1056,740,69,black,serif);
    } else if (i===2) {
      for (let k=0; k<3; k++) {
        type('HINA',50,310+206*k,213,k===1?red:ivory);
        type('雛祭',725,322+206*k,195,k===1?ivory:red);
      }
    } else {
      for (let k=0; k<3; k++) {
        g.beginPath();
        g.moveTo(82,355+k*105);
        g.lineTo(321,224+k*105);
        g.lineTo(560,355+k*105);
        g.lineTo(321,486+k*105);
        g.fillStyle = k===1?black:red;
        g.fill();
      }
      type('三月',730,414,225,black,serif,500);
      type('三日',730,658,225,red,serif,500);
    }
    g.fillStyle = ink;
    g.fillRect(50,790,1180,2);
    type('0'+(i*2+1),50,837,26,ink);
    type('0'+(i*2+2),1194,837,26,ink);
    type(['SPRING','PEACH BLOSSOM','DOLLS','MARCH'][i]!,706,837,26,ink);
    g.restore();
  }
  const texture = new THREE.CanvasTexture(page);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export default defineThreeScene({
  id: 'flipbook', name: '春の折丁', group: 'press',
  description: '春の文字と雛の図案を刷った本。テンポに合わせて紙がしなり、見開きが次々に変わる。',
  short: '紅と墨の見開きが音でめくれる。穏やかなイントロ・ブレイク',
  fov: 32,
  setup({ scene, camera, uniforms }) {
    const turn = { value: 0 };
    const leaf = new THREE.PlaneGeometry(1,1,64,12);
    const book = new THREE.InstancedMesh(leaf,new THREE.ShaderMaterial({
      uniforms: { ...uniforms, atlas: {value: signatures()}, turn },
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        uniform float turn, uBass, uIntensity;
        varying vec2 st;
        varying float layer;
        varying vec3 world;
        void main(){
          layer = float(gl_InstanceID);
          st = uv;
          float f = fract(turn);
          float t = smoothstep(.18,.97,f);
          float arc = sin(t*3.14159265);
          float a = layer==0. ? 3.14159265 : 0.;
          if(layer>1.5) a = t*3.14159265+arc*(.73-.25*uv.y);
          // Integrate a paper strip with linearly changing tangent angle.
          float bend = layer>1.5 ? arc*(1.35+.18*uBass*uIntensity) : 0.;
          float halfAngle = .5*bend*uv.x;
          float lengthAlong = uv.x*3.2*(halfAngle>.0001 ? sin(halfAngle)/halfAngle : 1.);
          world = vec3(lengthAlong*cos(a-halfAngle), 4.4*(uv.y-.5), lengthAlong*sin(a-halfAngle));
          world.z += .15*(1.-exp(-uv.x*12.)) + (layer>1.5 ? .012 : 0.);
          gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 st;
        varying float layer;
        varying vec3 world;
        uniform sampler2D atlas;
        uniform float turn, uHigh;
        void main(){
          bool verso = layer<.5 || (layer>1.5 && !gl_FrontFacing);
          float page = floor(turn)+(layer<.5 || (layer>1.5 && !verso) ? 0. : 1.);
          vec2 p = clamp(st,vec2(.002),vec2(.998));
          p.x = .5+(verso ? -.5 : .5)*p.x;
          p.y = (3.-mod(page,4.)+p.y)*.25;
          vec3 col = texture2D(atlas,p).rgb;
          vec3 n = normalize(cross(dFdx(world),dFdy(world)));
          float light = .56+.52*dot(n,normalize(vec3(-.42,.36,1.)));
          float t = smoothstep(.18,.97,fract(turn));
          float shade = abs(world.x-3.2*cos(3.14159265*t));
          if (layer<1.5) light *= 1.-.48*sin(3.14159265*t)*exp(-shade*1.8);
          light *= 1.-.5*exp(-st.x*16.);
          gl_FragColor = vec4(col*light+vec3(.06*uHigh*max(0.,n.x)),1.);
          #include <colorspace_fragment>
        }
      `,
    }),3);
    book.frustumCulled = false;
    scene.add(book);
    const table = new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshBasicMaterial());
    table.position.z = -.4;
    scene.add(table);
    const jacket = new THREE.Mesh(new THREE.BoxGeometry(6.58,4.59,.1),new THREE.MeshBasicMaterial({color:0x1d0f16}));
    jacket.position.z = -.26;
    scene.add(jacket);
    const stack = new THREE.Mesh(new THREE.BoxGeometry(6.43,4.43,.22),new THREE.MeshBasicMaterial({color:0xb89d80}));
    stack.position.z = -.12;
    scene.add(stack);
    return {
      update({ dt, bpm, intensity, bass, beatPulse }) {
        turn.value = (turn.value+dt*(bpm>60 ? bpm/60 : 2)*(.18+.13*intensity+.15*beatPulse*intensity))%4;
        table.material.color.copy(uniforms.uColA.value).lerp(uniforms.uColBg.value,.48+.11*bass);
        const lift = Math.sin(Math.PI*THREE.MathUtils.smoothstep(turn.value%1,.18,.97));
        camera.position.set(.65*Math.sin(turn.value*Math.PI*.5),-1.45,
          (9.9+1.65*lift)/Math.min(1,camera.aspect/1.34));
        camera.lookAt(0,0,.1);
        camera.rotateZ(.06*Math.cos(turn.value*Math.PI*.5));
      },
      reset() { turn.value = 0; },
    };
  },
});
