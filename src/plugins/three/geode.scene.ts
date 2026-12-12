import { defineThreeScene, THREE } from '../api';

const length = 48;
const tau = Math.PI * 2;

// A pointed hexagonal prism. Positions double as coordinates for tracing
// the rays through the inside of the crystal.
function quartz() {
  const points: number[] = [];
  const ring = (i: number, h: number) => [Math.cos(i * tau / 6), h, Math.sin(i * tau / 6)];
  for (let i = 0; i < 6; i++) {
    const a = ring(i, 0), b = ring(i + 1, 0), c = ring(i + 1, .72), d = ring(i, .72);
    points.push(...a, ...d, ...b, ...b, ...d, ...c, ...d, 0, 1, 0, ...c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return g;
}

// A single continuous section of fractured basalt, repeated end to end.
function basalt(random: () => number) {
  const points: number[] = [], index: number[] = [];
  const sides = 32, rings = 40;
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < sides; i++) {
      const a = tau * (i + random() * .66) / sides;
      const r = 5.15 + random() * .54;
      points.push(Math.cos(a) * r, Math.sin(a) * r, -length * (j + .55 * random()) / rings);
      const b = i + j * sides, c = (i + 1) % sides + j * sides;
      index.push(b, c, b + sides, b + sides, c, c + sides);
    }
  }
  for (let i = 0; i < sides * 3; i++) points.push(points[i]! - (i % 3 === 2 ? length : 0));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setIndex(index);
  return g;
}

const lighting = /* glsl */ `
  uniform vec3 uColA, uColB, uColC, uColBg;
  uniform float uHigh, uBeatPulse, uTime, uIntensity, uKick;
  varying vec3 vWorld;
  vec3 haze(vec3 col) {
    float depth = -vWorld.z;
    vec3 mist = mix(uColA, uColB, .55) * (.12 + uKick * .13);
    mist = mix(mist, (uColC + .4) * (.7 + .32*uKick), smoothstep(12., 34., depth));
    return mix(col, mist, smoothstep(4., 34., depth));
  }
`;

const facets = /* glsl */ `
  ${lighting}
  varying vec3 vLocal;
  varying mat3 vBasis;
  // Find the exit plane in the unit crystal. The six sloping planes meet
  // at y = 1 and the shoulder is at .72. The root is buried in the rock.
  vec3 exitPlane(vec3 p, vec3 dir, out float distanceInGem) {
    vec3 back = vec3(0., -1., 0.);
    distanceInGem = p.y / max(.00001, -dir.y);
    vec3 n = vec3(.8660254, 0., .5);
    for (int i = 0; i < 6; i++) {
      float wall = (.8660254 - dot(n,p)) / max(.00001, dot(n,dir));
      if (wall < distanceInGem) { distanceInGem = wall; back = n; }
      vec3 cap = n + vec3(0., 3.092948, 0.);
      float crown = (3.092948 - dot(cap,p)) / max(.00001, dot(cap,dir));
      if (crown < distanceInGem) { distanceInGem = crown; back = cap; }
      n.xz = mat2(.5, .8660254, -.8660254, .5) * n.xz;
    }
    return back;
  }

  void main() {
    vec3 view = normalize(vWorld - cameraPosition);
    vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    vec3 reflected = reflect(view,n);
    vec3 inside = refract(view, n, .65);
    mat3 invT = mat3(vBasis[0]/dot(vBasis[0],vBasis[0]), vBasis[1]/dot(vBasis[1],vBasis[1]),
                     vBasis[2]/dot(vBasis[2],vBasis[2]));
    float path;
    vec3 back = exitPlane(vLocal*.998 + vec3(0.,.001,0.), inside * invT, path);
    vec3 bounce = reflect(inside, normalize(invT * back));
    float rim = pow(clamp(1.+dot(view,n),0.,1.), 3.);
    float stripe = vLocal.y + .008 * dot(vLocal.xz,vec2(.6,-.8));
    float growth = pow(.5+.5*cos(stripe*132.), 8.) * (1.-smoothstep(.004,.03,fwidth(stripe)));
    float edge = abs(vLocal.y-.72);
    float angle = atan(vLocal.z,vLocal.x) * 6.;
    float seam = 1. - smoothstep(.0,.12,abs(sin(angle*.5)));
    float glint = .018 / (.018 + abs(reflected.y-.17)) + pow(abs(reflected.z),19.);
    float sparkle = pow(abs(dot(bounce,vec3(.36,.48,-.8))),9.);
    float light = .5 + .5*sin(17.*vLocal.y + .84*vWorld.z + 2.3*uTime);
    float tint = .5 + .5*sin(3.*bounce.x + 2.*n.y + 1.2*path);
    vec3 gem = mix(uColA,uColB,tint);
    // Narrow sheet reflections, growth bands and internal absorption.
    vec3 col = gem * (.035 + .5*pow(abs(bounce.z),3.) + .16*light + .12*growth);
    col += uColC * (sparkle + light*.36*uKick) * (.45 + uHigh);
    col *= (.18 + .82*smoothstep(.13,.92,vLocal.y)) * exp(-.34*path);
    col += (uColC+.25) * (.34*rim + .48*glint + .5*exp(-230.*edge) + .19*seam);
    col += gem * (.2+.8*uIntensity) * pow(vLocal.y,5.) * (.6+uKick);
    gl_FragColor = vec4(haze(col),1.);
    #include <colorspace_fragment>
  }
`;

export default defineThreeScene({
  id: 'geode',
  name: 'Geode',
  description: '水晶が群生する洞窟を飛ぶ。低音で加速し、拍に合わせて結晶の先端から光がこぼれる。高音で結晶の内部と漂う光の粒がきらめく。',
  short: '水晶の洞窟を疾走。硬質な輝き。ビルド・ドロップ',
  fov: 75,
  setup({ scene, uniforms, camera }) {
    let seed = 712;
    const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
    const uTravel = { value: 0 }, uKick = { value: 0 };
    const params = { ...uniforms, uTravel, uKick };
    const crystals = new THREE.InstancedMesh(quartz(), new THREE.ShaderMaterial({
      uniforms: params,
      vertexShader: /* glsl */ `
        uniform float uTravel;
        varying vec3 vLocal, vWorld;
        varying mat3 vBasis;
        void main() {
          vLocal = position;
          vBasis = mat3(instanceMatrix);
          vec3 root = instanceMatrix[3].xyz;
          root.z = 5. - mod(root.z - uTravel, ${length}.);
          vWorld = root + vBasis * position;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld,1.);
        }
      `,
      fragmentShader: facets,
    }), 16 * 11 * 4);
    const shard = new THREE.Object3D();
    for (let i = 0; i < crystals.count; i++) {
      const cluster = Math.floor(i / 4);
      const a = (cluster + random() * .38) * tau / 11 + .18 * Math.floor(cluster / 11);
      const big = i % 4 === 0;
      const h = big ? 3.5 + random() * 1.02 : 1.6 + random() * 1.8;
      const w = h * (.093 + random() * .102);
      shard.position.set(5.84 * Math.cos(a), 5.84 * Math.sin(a), 3 * Math.floor(cluster / 11) + random() * 2.4);
      shard.rotation.set((random() - .5) * 1.03, random() * tau, a + tau / 4 + (random() - .5) * .86, 'ZXY');
      shard.scale.set(w, h, w);
      shard.updateMatrix();
      crystals.setMatrixAt(i, shard.matrix);
    }
    crystals.frustumCulled = false;
    scene.add(crystals);

    const wall = new THREE.Mesh(basalt(random), new THREE.ShaderMaterial({
      uniforms: params,
      vertexShader: `
        varying vec3 vWorld;
        void main() {
          vWorld = (modelMatrix * vec4(position,1.)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld,1.);
        }`,
      fragmentShader: `
        ${lighting}
        void main() {
          vec3 n = normalize(cross(dFdx(vWorld),dFdy(vWorld)));
          vec3 col = uColBg + mix(uColA,uColB,n.x*.5+.5) * (.011 + .19*pow(abs(n.z),2.));
          gl_FragColor = vec4(haze(col),1.);
          #include <colorspace_fragment>
        }`,
    }));
    const next = wall.clone();
    const core = new THREE.Color();
    scene.background = core;
    scene.add(wall, next);

    const dust = new THREE.BufferGeometry();
    dust.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 1500 }, random), 3));
    const specks = new THREE.Points(dust, new THREE.ShaderMaterial({
      uniforms: params, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
      vertexShader: `
        uniform float uTravel, uTime;
        uniform vec2 uRes;
        varying float shine;
        void main() {
          float z = mod(position.z*21. - uTravel,21.);
          float a = 6.283*position.x + .14*sin(uTime+position.y*17.);
          vec3 p = vec3(vec2(cos(a),sin(a)) * (.54+position.y*3.4),-z);
          gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
          gl_PointSize = clamp(.097*uRes.y/max(.2,z),2.,60.);
          shine = smoothstep(.3,1.3,z) * (1.-smoothstep(10.,21.,z))
                * pow(.5+.5*sin(uTime*4.+position.y*71.),4.);
        }`,
      fragmentShader: `
        uniform vec3 uColC;
        uniform float uHigh;
        varying float shine;
        void main() {
          vec2 p = gl_PointCoord-.5;
          float flare = exp(-85.*dot(p,p)) + .38*exp(-16.*length(p)) + .5*exp(-100.*abs(p.x*p.y)-6.*length(p));
          gl_FragColor = vec4(uColC+.24, shine*flare*(.5+uHigh));
        }`,
    }));
    specks.frustumCulled = false;
    scene.add(specks);
    return {
      update({ dt, t, intensity, beatPulse, bass, bpm }) {
        dt = Math.min(.1, dt);
        uKick.value += ((.68*beatPulse+.32*bass)*intensity-uKick.value) * (1-Math.exp(-13*dt));
        uTravel.value += dt * (bpm > 60 ? bpm/60 : 2) * (.68 + intensity * 2.62 + 2.7*uKick.value);
        wall.position.z = uTravel.value % length;
        next.position.z = wall.position.z - length;
        camera.position.set(.46*Math.cos(.63*t), .35*Math.sin(.79*t), 0);
        camera.lookAt(0,0,-13);
        camera.rotateZ(.38*Math.cos(.37*t));
        core.copy(uniforms.uColC.value).addScalar(.4).multiplyScalar(.7+.32*uKick.value);
      },
      reset() { uTravel.value = uKick.value = 0; },
    };
  },
});
