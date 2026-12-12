import { defineThreeScene, THREE } from '../api';

// Two printing plates in a single atlas. Red carries the type, green carries
// the five-petal ornament. Fit to the ink bounds rather than the font em.
function plates() {
  const paper = document.createElement('canvas');
  paper.width = 4096;
  paper.height = 768;
  const c = paper.getContext('2d')!;
  c.fillStyle = '#000';
  c.fillRect(0,0,paper.width,paper.height);
  function stamp(text: string, x: number, y: number, width: number, japanese = false) {
    c.font = japanese
      ? '900 340px "Hiragino Sans", "Yu Gothic", "Noto Sans JP", sans-serif'
      : '900 384px "Helvetica Neue", Arial, sans-serif';
    const m = c.measureText(text);
    c.save();
    c.translate(x,y+46);
    c.scale(width/(m.actualBoundingBoxRight+m.actualBoundingBoxLeft),292/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent));
    c.fillStyle = '#f00';
    c.fillText(text,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent);
    c.restore();
  }
  function blossom(x: number, y: number) {
    c.save();
    c.translate(x,y+192);
    c.fillStyle = '#0f0';
    for (let i = 0; i<5; ++i) {
      c.beginPath();
      c.ellipse(0,-83,59,79,0,0,Math.PI*2);
      c.fill();
      c.rotate(Math.PI*2/5);
    }
    c.fillStyle = '#000';
    c.beginPath();
    c.arc(0,0,25,0,Math.PI*2);
    c.fill();
    c.restore();
  }
  stamp('HINA',12,0,1236);
  stamp('MATSURI',1310,0,1980);
  blossom(3520,0);
  blossom(3900,0);
  stamp('MeMe',12,384,1436);
  blossom(1660,384);
  stamp('桃の節句',1870,384,1784,true);
  blossom(3880,384);
  const texture = new THREE.CanvasTexture(paper);
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

export default defineThreeScene({
  id: 'ribbon_type',
  name: '活字螺旋',
  group: 'press',
  description: '「HINA MATSURI」と「MeMe 桃の節句」を刷った二本の帯が逆向きに流れる。低音で螺旋がうねり、拍に合わせて字面が迫る。',
  short: '紅白の螺旋を駆ける大見出し。軽快なドロップ・ビルド',
  fov: 36,
  setup({ scene, camera, uniforms }) {
    const spin = { value: 0 }, lift = { value: 0 };
    const bands = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1,512,12), new THREE.ShaderMaterial({
      uniforms: { ...uniforms, spin, lift, ink: { value: plates() } },
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        uniform float spin, lift;
        varying float lane;
        varying vec2 st;
        varying vec3 p;
        void main(){
          lane = float(gl_InstanceID);
          float turn = (uv.x-.5)*5.;
          float a = turn*6.2831853;
          float y = (turn+.5*lane-.25)*2.72;
          float twist = .38*sin(2.*a-spin+.65*y)+.12*lift;
          float r = 3.46 + .23*sin(a*3.+spin+.41*y)
                   + .25*cos(y*1.2-spin) + position.y*sin(twist);
          p = vec3(r*sin(a), y + position.y*1.18*cos(twist), r*cos(a));
          p.x += .75*sin(y*.72+spin*.57);
          p.y += .19*sin(a*2.+spin) + .18*cos(a*3.-spin*.62);
          st = vec2(turn*2.+.185+(lane<.5 ? spin*.174 : -spin*.136),uv.y);
          gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float spin, uHigh, lift;
        uniform vec3 uColA,uColB,uColC,uColBg;
        uniform sampler2D ink;
        varying float lane;
        varying vec2 st;
        varying vec3 p;
        void main() {
          vec2 mask = texture2D(ink,vec2(st.x,(st.y+1.-lane)*.5)).rg;
          vec3 vermilion = mix(vec3(1.,.004,.115),uColA,.12);
          vec3 ivory = mix(vec3(1.,.95,.83),uColC,.17);
          vec3 soot = uColBg*.19;
          vec3 paper = mix(vermilion,ivory,lane);
          vec3 blossom = mix(ivory,vermilion,lane);
          vec3 n = normalize(cross(dFdx(p),dFdy(p)));
          vec3 eye = normalize(cameraPosition-p);
          float facing = max(0.,dot(n,eye));
          float stripe = 1.-smoothstep(.002,.006,abs(abs(st.y-.5)-.47));
          vec3 col = mix(paper,soot,max(mask.r,stripe));
          col = mix(col,blossom,mask.g);
          if (!gl_FrontFacing) col = mix(soot,paper*.21,mask.r+mask.g);
          float shine = pow(abs(dot(reflect(-eye,n),normalize(vec3(-.61,.31,.88)))),18.);
          col *= .28+.72*facing+.16*lift;
          col += shine*(.18+uHigh*.3)*ivory;
          col += .13*pow(1.-min(facing,1.),3.)*uColB;
          col = mix(col,uColBg,.72*(1.-smoothstep(-3.,2.,p.z)));
          gl_FragColor = vec4(col,1.);
          #include <colorspace_fragment>
        }
      `,
    }), 2);
    bands.frustumCulled = false;
    scene.add(bands);
    return {
      update({ dt, bass, intensity, bpm, beatPulse }) {
        const delta = Math.min(dt,.1);
        lift.value += ((beatPulse*.65+.35*bass)*intensity-lift.value)*(1.-Math.exp(-delta*11));
        spin.value += delta*(bpm>60 ? bpm/60 : 2)*(.19+.38*intensity+.29*lift.value);
        bands.rotation.set(.1*Math.cos(spin.value*.4),.16*Math.sin(spin.value*.63),-.37+.24*Math.sin(spin.value*.41));
        camera.position.z = (10.6-.66*lift.value)/Math.min(1,camera.aspect/1.4);
      },
      reset() { spin.value = lift.value = 0; },
    };
  },
});
