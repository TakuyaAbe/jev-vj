import { defineThreeScene } from '../api';

// Local wing coordinates keep the scales and eye markings attached as the tips flex.
const membrane = /* glsl */ `
  uniform vec3 uColA, uColB, uColC, uColBg;
  uniform float uHigh, uIntensity, uBeatPulse, uTime, hind;
  varying vec2 wing, st;
  varying vec3 viewPos;

  float line(float d, float radius) {
    float aa = max(0.0001, fwidth(d) * 0.65);
    return 1. - smoothstep(radius - aa, radius + aa, abs(d));
  }
  float hash(vec2 v) {
    vec3 p = fract(v.xyx * vec3(.1031,.1030,.0973));
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  void main() {
    float u = st.x, v = st.y;
    vec3 n = normalize(cross(dFdx(viewPos), dFdy(viewPos)));
    float light = .5 + .5 * dot(n, normalize(vec3(.6, .7, .25)));
    float angle = abs(dot(n, normalize(viewPos)));
    float sheen = .5 + .5 * sin(9. * angle + u * 3. + hind * 2.);
    float band = v * 10. + .23 * sin(u * 4.) * (1. - u);
    float scallop = cos(6.28318 * band);
    float rim = 1. - u + scallop * .014;
    float veins = line(fract(band + .5) - .5, .024);
    float fork = line(abs(fract(band + .5) - .5) - .38 * smoothstep(.52, .93, u), .011);
    float scales = hash(floor(wing * 320.));
    float silk = .5 + .5 * sin(830. * v + 20. * u);
    float pulse = uBeatPulse * (.2 + .8 * uIntensity);
    float glow = pow(.5 + .5 * cos(10. * u - 2. * uTime + 2. * v), 6.);
    vec3 pearl = mix(uColC, vec3(1.), .32);
    vec3 ink = mix(uColBg, uColA, .036);
    vec3 col = mix(uColA, uColB, smoothstep(.18, .88, u + .22 * sheen - hind * .16));
    col = mix(col, pearl, .14 + .27 * sheen);
    col *= (.21 + light * .7) * (.25 + .75 * smoothstep(.04, .68, u));
    col *= .78 + scales * .25 + silk * .09;
    col *= .73 + .22 * (.5 + .5 * scallop);
    col = mix(col, ink, .85 * (1. - smoothstep(.10, .18, rim)));
    col = mix(col, ink, .8 * (1. - smoothstep(.035, .07, v)));
    col += pearl * (.25 * line(v - .023,.007) + .65 * line(rim - .087, .006));
    col += uColA * (.68 * line(rim - .043, .017) + .4 * line(rim - .27 - .05*sin(v*8.),.013));
    col = mix(col, ink, .64 * max(veins, .65 * fork));
    col += pearl * (.12 + .62 * glow + .5 * uHigh) * veins;
    col += pearl * (.6 + pulse) * line(min(min(v,1.-v),1.-u),.007);

    // A dark pupil, an offset glass crescent and two concentric irises.
    vec2 eye = wing - mix(vec2(1.18,.46),vec2(.78,-.52),hind);
    eye.y -= .22 * eye.x;
    eye.x *= .83;
    float r = length(eye) * (1. + .18 * hind);
    col = mix(col, ink, 1. - smoothstep(.201,.222,r));
    col += pearl * line(r-.197,.005) + uColA * line(r-.166,.017);
    col += uColB * .88 * line(r-.128,.012);
    col += pearl * (1. + pulse) * line(length(eye + vec2(.027,-.018))-.067,.021)
           * smoothstep(-.022,.045,eye.y-eye.x);
    col += pearl * line(length(eye-vec2(.044,.036)),.013);
    col += uColC * pow(scales, 36.) * (.2 + uHigh) * glow;
    gl_FragColor = vec4(col * (.83 + .17 * uIntensity + .16 * pulse), .91 + .08 * veins);
    #include <colorspace_fragment>
  }
`;

export default defineThreeScene({
  id: 'luna',
  name: 'Luna',
  description: '月を背に尾の長いオオミズアオが舞う。低音で羽ばたきが深くなり、高音で翅脈と鱗粉がきらめく。',
  short: '月夜に舞うオオミズアオ。繊細な羽ばたき。ブレイク・ビルド',
  fov: 38,
  setup({ THREE, scene, camera, uniforms }) {
    const moth = new THREE.Group();
    scene.add(moth);
    const phase = { value: 0 };

    function wing(hind: number) {
      const geo = new THREE.PlaneGeometry(1, 1, 40, 100);
      const { uv, position } = geo.attributes;
      for (let i = 0; i < position!.count; i++) {
        const u = uv!.getX(i), v = uv!.getY(i);
        const hem = u * (1 + .012 * Math.cos(20 * Math.PI * v) * u ** 4);
        const bow = Math.sin(Math.PI * u);
        const x = hind ? .04 + hem * (1.64 - 1.31 * v ** 1.7) : .04 + hem * (2.24 - 1.12 * v ** 1.8);
        // Pull the hem down at a fixed x so the long tail cannot fold back over itself.
        const tail = Math.exp(-(((x - 1.1) / .112) ** 2)) * u ** 6;
        const y = hind
          ? .08 + hem * (.05 - 1.16 * Math.sin(v * 1.92)) - .79 * tail - .21 * v - .13 * bow * v
          : .37 + hem * (.87 - 1.22 * v) - .23 * v + bow * (.23 - .33 * v);
        position!.setXYZ(i, x, y, .1 * bow + .012 * Math.cos(20 * Math.PI * v) * u);
      }
      const mat = new THREE.ShaderMaterial({
        uniforms: { ...uniforms, phase, hind: { value: hind } },
        side: THREE.DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true,
        vertexShader: /* glsl */ `
          uniform float phase, hind;
          varying vec2 wing, st;
          varying vec3 viewPos;
          void main() {
            wing = position.xy;
            st = uv;
            vec3 p = position;
            p.z += uv.x * uv.x * .23 * sin(phase - 1.4 * uv.x - .6 * hind - uv.y);
            p.x += max(0., -p.y - 1.1) * .18 * sin(phase - 2. * p.y);
            viewPos = (modelViewMatrix * vec4(p,1.)).xyz;
            gl_Position = projectionMatrix * vec4(viewPos,1.);
          }
        `,
        fragmentShader: membrane,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.z = hind ? -.08 : .025;
      mesh.renderOrder = hind ? 1 : 2;
      moth.add(mesh);
      const mirror = mesh.clone();
      mirror.scale.x = -1;
      moth.add(mirror);
      return [mesh, mirror] as const;
    }
    const front = wing(0), rear = wing(1);

    // A turned, segmented abdomen, velvet collar and head.
    const body = new THREE.MeshPhongMaterial({ shininess: 35 });
    const collar = new THREE.MeshPhongMaterial({ shininess: 18 });
    const profile = [new THREE.Vector2(0, -.91)];
    for (let i = 0; i < 10; i++) {
      const r = .042 + .061 * Math.sin(.24 * i), y = -.89 + i * .088;
      profile.push(new THREE.Vector2(r * .83, y), new THREE.Vector2(r, y + .034));
    }
    profile.push(new THREE.Vector2(0, .03));
    moth.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 24), body));
    const ball = new THREE.SphereGeometry(1, 24, 16);
    function oval(x: number, y: number, rx: number, ry: number, mat = body) {
      const part = new THREE.Mesh(ball, mat);
      part.position.set(x, y, .082);
      part.scale.set(rx, ry, rx);
      moth.add(part);
    }
    oval(0, .14, .146, .296, collar);
    oval(0, .42, .103, .118);
    const filament = new THREE.LineBasicMaterial();
    const branches: number[] = [];
    for (const s of [-1,1]) {
      oval(s * .092, .454, .049, .063, collar);
      const plume = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(.055 * s, .5, .08), new THREE.Vector3(.12 * s, .98, .2),
        new THREE.Vector3(.64 * s, 1.1, .05));
      moth.add(new THREE.Mesh(new THREE.TubeGeometry(plume, 24, .009, 5), collar));
      for (let i = 1; i < 40; i++) {
        const t = i / 40, p = plume.getPoint(t), d = plume.getTangent(t);
        const len = .088 * Math.sin(Math.PI * t);
        for (const side of [-1,1]) {
          branches.push(p.x,p.y,p.z,p.x + len*(d.x+side*d.y),p.y + len*(d.y-side*d.x),p.z);
        }
      }
    }
    const comb = new THREE.BufferGeometry();
    comb.setAttribute('position', new THREE.Float32BufferAttribute(branches,3));
    moth.add(new THREE.LineSegments(comb, filament));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(1, 3, 4);
    scene.add(key, new THREE.AmbientLight(0xffffff,.5));

    const halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms, depthTest: false, depthWrite: false,
      vertexShader: 'void main(){gl_Position = vec4(position.xy,1.,1.);}',
      fragmentShader: /* glsl */ `
        uniform vec2 uRes;
        uniform vec3 uColA, uColB, uColC, uColBg;
        uniform float uBass, uIntensity;
        void main() {
          vec2 p = (gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y);
          float d = length(p) - .332 - .008*uBass*uIntensity;
          vec3 col = uColBg + .12*uColB*exp(-abs(d)*8.);
          col += uColA*(.16 + .11*uIntensity)*exp(-abs(d)*29.);
          col += uColC*(.15*(1.-smoothstep(-.37,.001,d)) + .85*exp(-abs(d)*410.));
          gl_FragColor = vec4(col,1.);
          #include <colorspace_fragment>
        }
      `,
    }));
    halo.frustumCulled = false;
    halo.renderOrder = -1;
    scene.add(halo);

    const dust = new THREE.BufferGeometry();
    const seeds = new Float32Array(900 * 3);
    for (let i=0; i<seeds.length; i++) seeds[i] = Math.random();
    dust.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
    const motes = new THREE.Points(dust, new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uTime, uIntensity, uHigh;
        uniform vec2 uRes;
        varying float glow;
        void main() {
          vec3 p = position;
          float seed = p.x * 420.;
          p.y = fract(p.y + uTime * (.018 + .034 * p.z));
          p.x += .04 * sin(seed + 10. * p.y);
          p = (p - .5) * vec3(12., 8., 5.);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
          glow = (.25 + .65 * uIntensity + .5 * uHigh) * pow(.5+.5*sin(seed+uTime*1.3),3.);
          gl_PointSize = (2. + 13. * pow(position.z,6.)) * uRes.y/780.;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColC;
        varying float glow;
        void main() {
          vec2 p = gl_PointCoord - .5;
          gl_FragColor = vec4(uColC,glow*exp(-20.*dot(p,p)));
          #include <colorspace_fragment>
        }
      `,
    }));
    motes.renderOrder = 3;
    scene.add(motes);

    let lift = 0;
    return {
      update({ t, dt, intensity, beatPulse, bass, bpm, palette }) {
        camera.position.z = 6.65 / Math.min(1, camera.aspect / 1.15);
        body.color.set(palette.a).multiplyScalar(.22);
        collar.color.set(palette.c);
        filament.color.set(palette.c);
        lift += ((.6 * bass + .4 * beatPulse) * intensity - lift) * (1 - Math.exp(-dt * 12));
        phase.value += dt * (bpm > 60 ? bpm / 60 : 2) * (1.2 + 2.8 * intensity + 2 * lift);
        const swing = .31 + .23 * intensity + .34 * lift;
        front[0].rotation.y = -(.25 + swing * Math.sin(phase.value));
        rear[0].rotation.y = -(.23 + .87 * swing * Math.sin(phase.value - .42));
        front[1].rotation.y = -front[0].rotation.y;
        rear[1].rotation.y = -rear[0].rotation.y;
        moth.rotation.set(.16 * Math.cos(t*.71), .31 * Math.sin(t*.87), .21 * Math.sin(t*.67));
        moth.position.set(.18 * Math.sin(t*.71), .195 + .09 * Math.cos(t*1.2), .18 * Math.sin(t) + lift * .26);
      },
      reset() { phase.value = lift = 0; },
    };
  },
});
