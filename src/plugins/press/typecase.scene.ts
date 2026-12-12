import { defineThreeScene, THREE } from '../api';

// Five ems in the composing stick. Each of the first three rows is a new line
// of type, the other five rows supply the loose sorts surrounding it.
function punches() {
  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = 1024;
  const c = atlas.getContext('2d')!;
  c.fillStyle = '#000';
  c.fillRect(0, 0, 1024, 1024);
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  const rows = ['ひなまつり', '桃の節句', 'HINA', '花春風桃梅柳燕雨', '緋段飾金屏風白酒',
    '流雛三月弥生手毬', '五人囃子笛鼓音色', '春霞若草扇菱餅灯'];
  rows.forEach((row, j) => {
    c.font = j === 2 ? '900 133px "Helvetica Neue", Arial, sans-serif'
      : '700 106px "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif';
    [...row].forEach((letter, i) => {
      const m = c.measureText(letter);
      const y = j*128 + 64 + (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
      c.fillText(letter, i*128+64, y, 108);
    });
  });
  return new THREE.CanvasTexture(atlas);
}

export default defineThreeScene({
  id: 'typecase',
  name: '活字の海',
  group: 'press',
  description: '金属活字が音域ごとにせり上がり、中央に「ひなまつり」「桃の節句」「HINA」を順に組む。',
  short: '銀の活字が波打ち、紅の一行を組む。硬質なビルド・安定',
  fov: 37,
  setup({ scene, camera, uniforms }) {
    const phase = { value: 0 }, pulse = { value: 0 }, line = { value: 0 };
    const sorts = new THREE.InstancedMesh(new THREE.BoxGeometry(.96,.96,3.4), new THREE.ShaderMaterial({
      uniforms: { ...uniforms, typeMap: { value: punches() }, phase, pulse, line },
      vertexShader: /* glsl */ `
        uniform sampler2D uFFT;
        uniform float phase, pulse, line, uIntensity;
        varying vec3 local, n, world;
        varying vec2 cell;
        varying float hero, patina;
        void main() {
          float id = float(gl_InstanceID);
          vec2 xy = vec2(mod(id,33.),floor(id/33.))-16.;
          float distanceToLine = abs(xy.y) + max(0.,abs(xy.x)-2.);
          patina = fract(sin(id*3.177)*4173.27);
          float index = floor(patina*40.);
          cell = vec2(mod(index,8.),3.+floor(index/8.));
          float count = line<.5 ? 5. : 4.;
          hero = float(xy.y==0. && xy.x>=-2. && xy.x<count-2.);
          if (hero>.5) cell = vec2(xy.x+2.,line);
          float wave = .5+.5*sin(length(xy)*1.93-phase*3.3);
          float level = texture2D(uFFT,vec2(.01+.45*patina*patina,.5)).r;
          float rise = (.45*wave+.43*patina+level*(.35+uIntensity)) * smoothstep(.3,2.2,distanceToLine);
          rise += hero*(1.34+.37*pulse+.08*sin(phase*4.+xy.x));
          local = position;
          n = normal;
          world = position + vec3(xy, rise-1.7);
          gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D typeMap;
        uniform vec3 uColA,uColB,uColC,uColBg;
        uniform float pulse,phase,uHigh;
        varying vec3 local,n,world;
        varying vec2 cell;
        varying float hero,patina;
        void main() {
          vec3 view = normalize(cameraPosition-world);
          vec3 ruby = mix(vec3(.79,.006,.086),uColA,.15);
          vec3 alloy = mix(vec3(.39,.385,.36),uColC,.18);
          float key = .5+.5*cos(4.*view.x+phase*.74+patina*.86);
          float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          vec3 col;
          if (n.z>.5) {
            vec2 uv = local.xy/.96 + .5;
            vec2 tile = (vec2(cell.x,7.-cell.y)+uv)/8.;
            // Sample the type face at successive depths along the sightline
            // to reveal the raised shoulder and the shadow below a stroke.
            vec2 slope = view.xy/(8.*max(view.z,.5))*.045;
            float top = texture2D(typeMap,tile+slope).r;
            float mid = texture2D(typeMap,tile+slope*.52).r;
            float base = texture2D(typeMap,tile).r;
            float shadow = texture2D(typeMap,tile+vec2(-.003,.006)).r;
            float bevel = max(0.,top-texture2D(typeMap,tile+slope+vec2(-.001,.0013)).r);
            float d = .48-max(abs(local.x),abs(local.y));
            float edge = 1.-smoothstep(.004,.021,d);
            col = mix(alloy*(.14+.12*key),ruby*(.56+.25*key),hero);
            col *= (1.-shadow*.72) * (.94+.12*grain);
            col += edge*alloy*(.08+.58*key)*smoothstep(0.,.008,d);
            col = mix(col,alloy*.06,max(base,mid));
            vec3 type = mix(alloy*(.28+key*key*1.1+.32*patina),vec3(1.,.93,.76)*(1.+.4*pulse),hero);
            col = mix(col,type,top);
            col += bevel*(.4+uHigh)*uColC;
          } else {
            float x = dot(abs(n.xy),local.yx);
            float rim = smoothstep(.42,.48,abs(x));
            float groove = smoothstep(.012,.022,abs(local.z-1.24));
            float sheen = pow(.5+.5*sin(x*9.+patina*2.+phase*.5),4.);
            col = mix(alloy,ruby,hero*.8)*(.066+.23*sheen+.38*rim)*groove;
            col *= smoothstep(-.75,1.7,local.z)*(.89+.21*grain);
          }
          float vignette = smoothstep(1.6,8.,length(world.xy));
          col = mix(col,uColBg,.75*vignette);
          gl_FragColor = vec4(col,1.);
          #include <colorspace_fragment>
        }
      `,
    }), 33*33);
    sorts.frustumCulled = false;
    scene.add(sorts);
    return {
      update({ dt, beatPulse, bass, intensity, bar, bpm }) {
        const step = Math.min(dt,.1);
        phase.value += step*(.42+.68*intensity+.32*bass);
        pulse.value += ((beatPulse*.76+.24*bass)*intensity-pulse.value)*(1.-Math.exp(-step*13));
        line.value = Math.floor((bpm>0 ? bar : phase.value/2.6)/2)%3;
        const radius = 1.5 + Math.max(4.6,6.7/camera.aspect)/.67 - pulse.value*.34;
        const angle = .51+.112*Math.cos(phase.value*.54);
        camera.position.set(.94*Math.sin(phase.value*.49),-radius*Math.sin(angle),radius*Math.cos(angle));
        camera.lookAt(line.value===0 ? 0 : -.5,0,1.12);
        camera.rotateZ(.14+.13*Math.sin(phase.value*.37));
      },
      reset() { phase.value = pulse.value = line.value = 0; },
    };
  },
});
