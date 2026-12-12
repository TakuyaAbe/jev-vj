import type { BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { defineThreeScene, THREE } from '../api';

const tau = Math.PI * 2;
const pitch = .0275; // pitch radius per tooth
const brass = 0, trim = 1, enamel = 2, moon = 3, dial = 4;

// Bake the parts of each rigid assembly into one mesh. finish.y is the
// centre radius of a graduated band, measured before it tilts in space.
function assembly() {
  const parts: BufferGeometry[] = [];
  function add(geometry: BufferGeometry, kind = brass, radius = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute('uv');
    const data = new Float32Array(g.attributes.position!.count * 2);
    for (let i = 0; i < data.length; i += 2) {
      data[i] = kind;
      data[i+1] = radius;
    }
    g.setAttribute('finish', new THREE.BufferAttribute(data, 2));
    parts.push(g);
  }
  function bead(r: number, tube: number, z: number, kind = trim) {
    add(new THREE.TorusGeometry(r, tube, 6, Math.ceil(40 + r*33)).translate(0, 0, z), kind);
  }
  return { add, bead, build: () => mergeGeometries(parts) };
}

function wheel(teeth: number, internal = false) {
  const r = teeth * pitch;
  const { add, bead, build } = assembly();
  const shape = new THREE.Shape();
  const path = internal ? new THREE.Path() : shape;
  const sign = internal ? -1 : 1;
  for (let i = 0; i < teeth; i++) {
    for (const f of [-.34, -.145, .145, .34]) {
      const a = tau * (i + f) / teeth;
      const radius = r + sign * (Math.abs(f) < .2 ? .046 : -.061);
      const x = radius * Math.cos(a), y = radius * Math.sin(a);
      if (i === 0 && f === -.34) path.moveTo(x, y);
      else path.lineTo(x, y);
    }
  }
  path.closePath();
  if (internal) {
    shape.absarc(0, 0, r+.17, 0, tau, false);
    shape.holes.push(path);
    bead(r+.135, .018, .071);
  } else {
    const spokes = teeth === 36 ? 9 : 6;
    for (let i = 0; i < spokes; i++) {
      const a = tau * i / spokes;
      const b = tau * (i+1) / spokes;
      const hole = new THREE.Path();
      hole.absarc(0, 0, r-.14, a+.06, b-.06, false);
      hole.absarc(0, 0, r*.34, b-.15, a+.15, true);
      hole.closePath();
      shape.holes.push(hole);
      add(new THREE.SphereGeometry(.024, 8, 6).translate((r-.1)*Math.cos(a), (r-.1)*Math.sin(a), .08), enamel);
    }
    bead(r-.124, .013, .078);
    bead(r*.29, .018, .082);
    add(new THREE.CylinderGeometry(.078, .11, .32, 16).rotateX(Math.PI/2), enamel);
    bead(.072, .012, .16);
  }
  add(new THREE.ExtrudeGeometry(shape, {
    depth: .13, curveSegments: internal ? 72 : 5, bevelSegments: 1, bevelSize: .009, bevelThickness: .009,
  }).translate(0, 0, -.065));
  return build();
}

function ecliptic(r: number, size: number) {
  const { add, bead, build } = assembly();
  add(new THREE.RingGeometry(r-.08, r+.08, 144), dial, r);
  bead(r-.08, .018, 0);
  bead(r+.08, .018, 0);
  bead(r+.16, .009, 0, brass);
  for (const side of [-1, 1]) {
    const s = side === 1 ? size : size*.55;
    add(new THREE.SphereGeometry(s, 28, 16).translate(side*r, 0, 0), moon);
    add(new THREE.TorusGeometry(s*1.33,.014,6,48).rotateX(1.05).translate(side*r,0,0), trim);
  }
  return build();
}

const metal = /* glsl */ `
  uniform vec3 uColA, uColB, uColC, uColBg;
  uniform float uHigh, uBeatPulse, uIntensity;
  varying vec3 vWorld, vNormal;
  varying vec2 vFinish, vLocal;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 eye = normalize(cameraPosition-vWorld);
    if (dot(n,eye)<0.) n = -n;
    vec3 light = normalize(-vWorld + vec3(0.,0.,.38));
    vec3 reflection = reflect(-eye,n);
    float radius = length(vWorld);
    float facing = clamp(dot(n,eye), 0.,1.);
    float edge = pow(1.-facing,3.);
    float lit = max(0.,dot(n,light));
    float power = .78 + uBeatPulse*uIntensity*.63;
    float sun = pow(max(0.,dot(reflection,light)),18.) * 2.8;
    float key = dot(reflection, normalize(vec3(.58,-.81,.16)));
    float strip = smoothstep(.84,.97,abs(key)) + .75*(1.-smoothstep(.015,.13,abs(key-.29)));
    vec3 alloy = mix(uColA,uColB,.63);
    vec3 gold = mix(uColC, vec3(1.),.21);
    float kind = vFinish.x;
    if(kind > .5) alloy = gold;
    if(kind > 1.5) alloy = uColBg + .036*uColA;
    vec3 col = alloy * (.14+.38*abs(key)+.34*strip+.7*lit*power);
    col += gold * (.48*strip*strip+.26*edge+sun*power);
    col += uColB * (.032+.13*lit)*power/max(.3,radius);
    if(kind > 2.5 && kind < 3.5){
      float cloud = .5+.5*sin(vLocal.y*68.+sin(vLocal.x*34.)*.8);
      col = mix(uColA,uColC,cloud*.36)*(.09+lit*power)+gold*(edge*.56+sun);
    }
    if(kind > 3.5){
      // Graduations cut across the band, with broader strokes at the hours.
      float a = atan(vLocal.y,vLocal.x) / 6.2831853;
      float y = length(vLocal)-vFinish.y;
      float mark = abs(fract(a*120.+.5)-.5);
      float major = step(abs(fract(a*12.+.5)-.5),.045);
      float stroke = 1.-smoothstep(.055+major*.09,.105+major*.09+fwidth(a)*48.,mark);
      stroke *= 1.-smoothstep(.002,.01,y-.084*major);
      col += gold*(stroke*(.54+uHigh)+.38*exp(-270.*abs(y-.035)));
    }
    gl_FragColor = vec4(col,1.);
    #include <colorspace_fragment>
  }
`;

export default defineThreeScene({
  id: 'armillary',
  name: 'Armillary',
  description: '天球儀の内側で太陽と六つの遊星歯車が噛み合って回る。低音で回転が速まり、高音で環の目盛りが輝く。',
  short: '太陽を巡る天球儀と遊星歯車。精密な反復。安定進行・ビルド',
  fov: 44,
  setup({ scene, camera, uniforms }) {
    const material = new THREE.ShaderMaterial({
      uniforms, side: THREE.DoubleSide, fragmentShader: metal,
      vertexShader: /* glsl */ `
        attribute vec2 finish;
        varying vec3 vWorld, vNormal;
        varying vec2 vFinish, vLocal;
        void main(){
          mat4 m = modelMatrix;
          #ifdef USE_INSTANCING
            m = m * instanceMatrix;
          #endif
          vWorld = (m*vec4(position,1.)).xyz;
          vNormal = mat3(m)*normal;
          vFinish = finish;
          vLocal = position.xy;
          gl_Position = projectionMatrix*viewMatrix*vec4(vWorld,1.);
        }
      `,
    });
    const clock = new THREE.Group();
    const sun = new THREE.Mesh(wheel(36), material);
    const planets = new THREE.InstancedMesh(wheel(18), material, 6);
    planets.frustumCulled = false;
    clock.add(sun, planets, new THREE.Mesh(wheel(72, true), material));
    scene.add(clock);
    const orbits = [2.34, 2.71, 3.08].map((r,i) => {
      const ring = new THREE.Mesh(ecliptic(r, .13+.04*i), material);
      scene.add(ring);
      return ring;
    });
    const star = new THREE.Mesh(new THREE.SphereGeometry(.34, 48, 28), new THREE.MeshBasicMaterial());
    star.position.z = .29;
    clock.add(star);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.6), new THREE.ShaderMaterial({
      uniforms, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      vertexShader: `
        varying vec2 p;
        void main(){
          p = position.xy;
          vec4 view = modelViewMatrix * vec4(0.,0.,0.,1.);
          gl_Position = projectionMatrix * (view + vec4(p,.36,0.));
        }`,
      fragmentShader: `
        varying vec2 p;
        uniform vec3 uColB, uColC;
        uniform float uTime, uBass, uBeatPulse, uIntensity;
        void main(){
          float r = length(p), a = atan(p.y,p.x);
          float ray = pow(.5+.5*cos(18.*a-uTime*1.7+1.4*sin(6.*r)),5.);
          float pulse = uIntensity*(uBeatPulse+.45*uBass);
          float glow = exp(-4.3*abs(r-.32))*(.65+.47*pulse);
          glow += ray*(1.-smoothstep(.34,.76+.14*pulse,r));
          gl_FragColor = vec4(mix(uColB,uColC,ray),glow*(1.-smoothstep(1.,1.3,r)));
        }`,
    }));
    star.add(glow);
    const seeds = new Float32Array(3600*3);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random()-.5;
    const dust = new THREE.BufferGeometry();
    dust.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
    const sky = new THREE.Points(dust, new THREE.ShaderMaterial({
      uniforms, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      vertexShader: `
        uniform vec2 uRes;
        uniform float uHigh, uTime;
        varying float vLight;
        void main() {
          vec3 p = vec3(position.xy*27.,position.z*8.-8.);
          gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
          gl_PointSize = max(1.,uRes.y*(.002+.007*pow(position.z+.5,8.)));
          vLight = (.28+.55*uHigh)*(.66+.34*sin(uTime+position.x*154.));
        }`,
      fragmentShader: `
        uniform vec3 uColC;
        varying float vLight;
        void main(){
          vec2 p = gl_PointCoord-.5;
          gl_FragColor = vec4(uColC,vLight*exp(-17.*dot(p,p)));
        }`,
    }));
    sky.frustumCulled = false;
    scene.add(sky);

    const matrix = new THREE.Matrix4();
    let drive = 0, speed = .24;
    return {
      update({ dt, bpm, intensity, bass, beatPulse }) {
        const target = (bpm > 60 ? bpm/60 : 2) * (.085+intensity*(.17+.24*bass+.19*beatPulse));
        speed += (target-speed)*(1-Math.exp(-dt*8));
        drive += dt*speed;
        camera.position.z = 8.85 / Math.min(1,camera.aspect);
        sky.rotation.z = drive*.048;
        clock.rotation.set(.42*Math.sin(drive*.62+.4), .63*Math.cos(drive*.53), drive*.17);
        sun.rotation.z = drive;
        // Fixed internal ring: carrier = sun * 36/(72+36). Each planet
        // spins backwards one turn per sun revolution in the clock frame.
        for(let i = 0; i < 6; i++){
          const base = tau*i/6, a = base + drive/3;
          matrix.makeRotationZ(base + Math.PI/18 - drive);
          matrix.setPosition(pitch*54*Math.cos(a), pitch*54*Math.sin(a), 0);
          planets.setMatrixAt(i,matrix);
        }
        planets.instanceMatrix.needsUpdate = true;
        orbits.forEach((o,i) => {
          const dir = i === 1 ? -1 : 1;
          o.rotation.set(.88*Math.cos(i*2.1+drive*.41), .93*Math.sin(i*2.1+drive*.46), dir*drive*.86+i*1.9);
        });
        star.material.color.copy(uniforms.uColC.value).multiplyScalar(1.28+.72*beatPulse*intensity);
      },
      reset() { drive = 0; speed = .24; },
    };
  },
});
