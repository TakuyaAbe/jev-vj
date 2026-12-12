import { defineThreeScene } from '../api';

// Twelve overlapping sleeves. Sample each previous hem at the same x so
// that its contact shadow remains attached while the silk billows.
export default defineThreeScene({
  id: 'kasane', name: '十二単', group: 'hina',
  description: '桃色から若草色へ、金糸を織り込んだ十二枚の絹が波打つ。低音で衣の重なりがほどけ、高音で刺繍がきらめく。',
  short: '十二単の絹のうねりと金糸。優雅なイントロ・ブレイク',
  fov: 38,
  setup({ THREE, scene, camera, uniforms }) {
    const phase = { value: 0 }, swell = { value: 0 }, width = { value: 0 };
    const cloth = new THREE.InstancedBufferGeometry();
    const base = new THREE.PlaneGeometry(1,1,164,26);
    cloth.index = base.index;
    cloth.attributes = base.attributes;
    cloth.instanceCount = 12;
    const mesh = new THREE.Mesh(cloth,new THREE.ShaderMaterial({
      uniforms: { ...uniforms, phase, swell, width },
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        uniform float phase, swell, width;
        varying vec3 world;
        varying vec2 st;
        varying float layer, shadow;
        float hem(float x, float id) {
          float p = phase - .235*id;
          return .455*(id-5.25) + .17*x
            + (.39+swell*.19)*sin(1.12*x+p)
            + .21*sin(1.94*x-.62*phase-.14*id)
            + .15*cos(1.5*id-.57*phase);
        }
        void main(){
          layer = float(gl_InstanceID);
          float x = position.x*width;
          float v = 1. - uv.y;
          // Overscan the outermost two fabrics even on panoramic stages.
          float y = 1.58*v;
          if(layer<.5) y += width*.25*v*v;
          if(layer>10.5) y -= (1.-v)*(1.-v)*width*.25;
          float p = .41*phase+layer*.79;
          float roll = sin(x*2.58-p) + .36*sin(4.15*x+.85*p-y*1.33);
          float z = -.19*layer + (.115+.038*swell)*roll
                    + .03*cos(6.98*x+p+y*3.) - .04*exp(-33.*max(0.,y));
          world = vec3(x,hem(x,layer)-y,z);
          shadow = world.y - hem(x,layer-1.);
          st = vec2(x+.09*sin(2.*x-p)+.19*cos(p),y);
          gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColA, uColB, uColC, uColBg;
        uniform float phase, uIntensity, uHigh;
        varying vec3 world;
        varying vec2 st;
        varying float layer, shadow;
        float line(float d,float w) {
          float aa = max(.0008,fwidth(d)*.7);
          return 1.-smoothstep(w-aa,w+aa,abs(d));
        }
        // Interlocking circles, nested lozenges and quatrefoils, each woven
        // in the sleeve's local coordinates rather than projected in screen space.
        float brocade(vec2 p) {
          vec2 q = abs(fract(p)-.5);
          float r = length(q);
          if(mod(layer,3.)<.5) {
            return max(line(r-.5,.014),line(length(.5-q)-.5,.014));
          }
          if(mod(layer,3.)<1.5) {
            float d = q.x+q.y;
            return max(line(d-.5,.018),max(line(d-.28,.028),line(d-.094,.031)));
          }
          float d = length(vec2(max(q.x,q.y)-.223,min(q.x,q.y)));
          return max(line(d-.154,.019),max(line(r-.071,.03),line(r-.46,.013)));
        }
        void main(){
          vec3 normal = normalize(cross(dFdx(world),dFdy(world)));
          vec3 eye = normalize(cameraPosition - world);
          vec3 light = normalize(vec3(-.61,.74,.55));
          float ndl = max(0.,dot(normal,light));
          vec3 rose = mix(vec3(.97,.071,.19),uColA,.28);
          vec3 grass = mix(vec3(.075,.33,.21),uColB,.23);
          vec3 snow = mix(vec3(1.,.84,.66),uColC,.26);
          vec3 gold = mix(vec3(1.,.59,.16),uColC,.24);
          float stepId = mod(layer,6.);
          vec3 col = mix(grass,rose,step(5.5,layer));
          col = mix(col,snow,pow(stepId/5.,1.84));
          if(stepId<.5) col = mix(uColBg,col,.21);
          float hem = st.y;
          float occlusion = layer<.5 ? 1. : .22+.78*smoothstep(-.012,.156,shadow);
          float weave = brocade(st * vec2(4.3,5.1)+layer*.3);
          float fiber = sin(st.x*692.+sin(111.*st.y))*sin(st.y*433.);
          vec3 refl = reflect(-eye,normal);
          float sheen = pow(max(0.,1.-abs(refl.x-.38*sin(.65*phase))),5.);
          float glint = pow(.5+.5*sin(st.x*3.+hem+phase*1.34-layer*.21),6.);
          float stitch = line(hem-.027,.008) + line(hem-.052,.003);
          stitch *= .69+.31*cos(st.x*298.);
          float thread = max(stitch,weave*(.14+.37*glint)*smoothstep(.058,.08,hem));
          col *= (.34+.89*ndl)*(.966+.034*fiber);
          col += snow * sheen * (.138+.13*uIntensity) * (.64+ndl);
          col = mix(col,gold*(.52+sheen+.78*glint+uHigh*.44),thread);
          col += snow*(.28+glint*.31)*exp(-127.*abs(hem-.011));
          col *= occlusion*(1.-.24*exp(-abs(hem-.066)*99.));
          gl_FragColor = vec4(col,1.);
          #include <colorspace_fragment>
        }
      `,
    }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    camera.position.z = 6;
    return {
      update({ dt, bass, intensity, beatPulse }) {
        swell.value += ((.72*bass+.55*beatPulse)*intensity-swell.value)*(1-Math.exp(-6*dt));
        phase.value += dt*(.32+.55*intensity+.82*swell.value);
        width.value = Math.max(6.5,6.4*camera.aspect);
        camera.rotation.z = .096*Math.cos(phase.value*.37);
      },
      reset() { phase.value = swell.value = 0; },
    };
  },
});
