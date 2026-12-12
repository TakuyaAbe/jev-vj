import { defineThreeScene } from '../api';

// Both the mantle and the drifting plankton follow the same winding centreline.
// All spatial frequencies repeat after 96 units of travel.
const path = /* glsl */ `
  uniform float uTravel, uTime;
  const float K = 6.2831853 / 96.0;
  vec2 centre(float s) {
    return vec2(0.86 * sin(4.0 * s), 0.72 * cos(5.0 * s));
  }
`;

const shell = /* glsl */ `
  ${path}
  uniform float uSwell;
  varying vec3 vPos, vNormal, vPattern;

  // A fluted spiral with overlapping, scalloped growth ridges.
  vec3 mantle(float a, float d, out vec3 pattern) {
    float s = (d + uTravel) * K;
    float twist = a - 4.0 * s + 0.09 * sin(5.0 * s + uTime * 0.5);
    float flute = 6.0 * twist + 0.55 * sin(3.0 * a + 8.0 * s);
    float fold = 43.0 * s + 2.0 * a + 1.1 * sin(flute) + 0.45 * sin(3.0 * twist);
    float lip = 0.5 + 0.5 * cos(fold);
    float r = 2.48 + 0.28 * cos(flute) + 0.13 * sin(3.0 * twist)
              - 0.52 * lip * lip * lip + 0.10 * sin(fold)
              + uSwell * cos(9.0 * s - uTime * 2.3);
    pattern = vec3(a, flute, fold);
    return vec3(centre(s) - centre(uTravel * K) + r * vec2(cos(a), sin(a)), -d);
  }
  void main() {
    float a = 6.2831853 * uv.x;
    // Spend most of the tessellation on the ridges nearest the viewer.
    float d = 0.1 + 33.0 * uv.y * (0.35 + 0.65 * uv.y);
    vec3 unused;
    vPos = mantle(a, d, vPattern);
    vec3 tangent = mantle(a + 0.002, d, unused) - vPos;
    vec3 along = mantle(a, d + 0.002, unused) - vPos;
    vNormal = normalize(cross(tangent, along));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vPos, 1.0);
  }
`;

const nacre = /* glsl */ `
  varying vec3 vPos, vNormal, vPattern;
  uniform vec3 uColA, uColB, uColC, uColBg;
  uniform float uTime, uHigh, uIntensity, uSwell;
  void main() {
    float a = vPattern.x, flute = vPattern.y, fold = vPattern.z;
    float d = -vPos.z;
    vec3 n = normalize(vNormal);
    vec3 v = normalize(cameraPosition - vPos);
    float facing = clamp(dot(v, n), 0.0, 1.0);
    float rim = pow(1.0 - facing, 3.0);
    vec3 ray = normalize(vec3(0.4, 0.7, -1.0) - vec3(vPos.xy * 0.5, 0.0));
    float diffuse = max(0.0, dot(n, ray));
    vec3 reflection = reflect(-v, n);
    float spec = pow(max(dot(reflection, ray), 0.0), 28.0);

    // Water refracts a moving mesh of highlights across the shell's fine layers.
    vec2 p = vec2(9.0 * a, fold);
    p += 1.45 * sin(p.yx + vec2(0.65, -0.52) * uTime);
    p += 0.7 * sin(p.yx * 2.0 + uTime * 0.34);
    float beam = abs(sin(p.x) + cos(p.y));
    float caustic = 0.021 / (0.021 + beam * beam);
    float grooves = fold * 12.0 + 1.5 * sin(flute * 4.0);
    float grain = cos(grooves) * (1.0 - smoothstep(0.4, 3.0, fwidth(grooves)));
    float film = 0.5 + 0.5 * sin(5.6 * facing + 0.8 * sin(fold) + 2.2 * cos(flute));
    float lip = pow(0.5 + 0.5 * cos(fold), 9.0);
    vec3 pearl = mix(uColA, uColB, film);
    vec3 col = pearl * (0.055 + 0.48 * diffuse * diffuse) * (0.72 + 0.28 * cos(flute) + 0.09 * grain);
    col += uColB * caustic * (0.025 + 0.38 * diffuse * diffuse) * (0.6 + uHigh);
    col += mix(uColB, uColC, lip) * rim * (0.22 + 0.44 * uIntensity);
    col += uColC * (spec * 1.6 + lip * (0.12 + 0.4 * diffuse + uSwell));
    col = mix(col, uColBg + 0.06 * uColA, smoothstep(4.0, 22.0, d));
    col += uColC * smoothstep(12.0, 32.0, d) * (0.62 + uSwell);
    gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    #include <colorspace_fragment>
  }
`;

export default defineThreeScene({
  id: 'nautilus',
  name: 'Nautilus',
  description: '真珠の光沢を帯びた巻き貝の奥へ潜る。低音でひだが膨らみ、高音に合わせて浮遊する光の粒がきらめく。',
  short: '真珠色の巻き貝に潜る（3D）。幻想的。ブレイク・ビルド',
  fov: 78,
  setup({ THREE, camera, scene, uniforms }) {
    const uTravel = { value: 0 };
    const uSwell = { value: 0 };
    const shared = { ...uniforms, uTravel, uSwell };
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 144, 320), new THREE.ShaderMaterial({
      uniforms: shared, vertexShader: shell, fragmentShader: nacre,
    }));
    wall.frustumCulled = false;
    scene.add(wall);
    // Match the open end to the last ring's haze, including the pulse.
    const horizon = new THREE.Color();
    const pearl = new THREE.Color();
    scene.background = horizon;

    const seeds = new Float32Array(600 * 3);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    const particles = new THREE.BufferGeometry();
    particles.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
    const plankton = new THREE.Points(particles, new THREE.ShaderMaterial({
      uniforms: shared, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      vertexShader: /* glsl */ `
        ${path}
        uniform vec2 uRes;
        varying float vLight;
        void main() {
          float d = mod(16.0 * position.z - uTravel, 16.0);
          float a = 6.2831853 * position.x + 0.18 * sin(uTime + 24.0 * position.y);
          vec2 xy = centre((uTravel + d) * K) - centre(uTravel * K)
                    + 1.98 * sqrt(position.y) * vec2(cos(a), sin(a));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(xy, -d, 1.0);
          gl_PointSize = clamp(uRes.y * (0.012 + 0.032 * position.x) / max(d, 0.2), 2.0, 60.0);
          vLight = smoothstep(0.15, 1.2, d) * (1.0 - smoothstep(6.0, 16.0, d))
                 * (0.75 + 0.25 * sin(uTime * 2.0 + 24.0 * position.z));
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColC;
        uniform float uHigh;
        varying float vLight;
        void main() {
          vec2 p = gl_PointCoord - 0.5;
          float r = dot(p,p);
          gl_FragColor = vec4(uColC * (0.8 + uHigh), vLight * (exp(-95.0*r) + 0.24*exp(-18.0*r)));
        }
      `,
    }));
    plankton.frustumCulled = false;
    scene.add(plankton);

    return {
      update({ dt, intensity, bass, beatPulse, t }) {
        const step = Math.min(0.1, dt);
        uSwell.value += ((0.045 + intensity * 0.16) * (bass + beatPulse * 0.48) - uSwell.value) * (1 - Math.exp(-9 * step));
        uTravel.value = (uTravel.value + step * (0.75 + 3.7 * intensity + uSwell.value * 4)) % 96;
        horizon.copy(uniforms.uColA.value).multiplyScalar(.06).add(uniforms.uColBg.value)
          .add(pearl.copy(uniforms.uColC.value).multiplyScalar(.62 + uSwell.value));
        camera.rotation.z = 0.22 * Math.sin(t * 0.31);
        camera.position.set(0.17 * Math.cos(t * 0.45), 0.14 * Math.sin(t * 0.39), 0);
      },
      reset() {
        uSwell.value = uTravel.value = 0;
      },
    };
  },
});
