import { defineThreeScene, THREE } from '../api';

const tau = Math.PI * 2;

// Loft the body along X. Every attachment shares the same curved spine in the vertex shader.
function carp() {
  const positions: number[] = [], detail: number[] = [], indices: number[] = [];
  function patch(kind: number, m: number, n: number, point: (u: number, v: number) => number[]) {
    const start = positions.length / 3;
    for (let j = 0; j <= n; j++) {
      for (let i = 0; i <= m; i++) {
        const u = i / m, v = j / n;
        positions.push(...point(u, v));
        detail.push(u, v, kind);
        if (i && j) {
          const a = start + j * (m + 1) + i;
          indices.push(a - m - 2, a - 1, a, a - m - 2, a, a - m - 1);
        }
      }
    }
  }
  // Nose, forehead, gill covers, shoulders, waist and narrow tail stock.
  const profile = new THREE.CatmullRomCurve3([
    [1.53, .003, .005], [1.49, .132, .109], [1.35, .217, .19], [1.12, .304, .28],
    [.84, .344, .36], [.66, .368, .385], [.60, .356, .38], [.29, .38, .437],
    [-.12, .351, .427], [-.64, .25, .321], [-1.07, .151, .206], [-1.46, .07, .142],
    [-1.58, .005, .01],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  patch(0, 56, 28, (u, v) => {
    const { x, y, z } = profile.getPointAt(u);
    return [x, y * Math.sin(v * tau), z * Math.cos(v * tau) - .07 * x];
  });
  for (const side of [-1, 1]) {
    // Eyes with a raised iris and jet pupil.
    patch(2, 12, 8, (u, v) => {
      const r = Math.sin(v * Math.PI);
      return [1.185 + .074 * r * Math.cos(tau * u), side * (.255 + .058 * r * Math.sin(tau * u)), .034 + .068 * Math.cos(Math.PI * v)];
    });
    patch(3, 10, 6, (u, v) => {
      const r = .041 * Math.sin(v * Math.PI);
      return [1.193 + r * Math.cos(tau * u), side * (.279 + r * Math.sin(tau * u)), .069 + .04 * Math.cos(Math.PI * v)];
    });
    patch(1, 14, 2, (u, v) => [1.47 + .15 * u - .38 * u * u, side * (.115 + .27 * u + .023 * v * (1 - u)), -.11 - .1 * u]);
    // Pectoral and pelvic fins, fanned from short roots.
    for (const [x, size] of [[.72, 1], [-.38, .65]] as const) {
      patch(1, 17, 15, (u, v) => {
        const reach = size * u * (.82 + .18 * Math.sin(Math.PI * v));
        return [x - size * .31 * v - reach * (.24 + .59 * v),
          side * (.26 * size + reach * (.84 - .55 * v)),
          -.135 + reach * (.18 * Math.sin(tau * v) + .08)];
      });
    }
    // Two lobes of a long veil tail. The twist spreads the tips in plan view.
    patch(1, 25, 17, (u, v) => {
      const reach = u * (.62 + .62 * v + .21 * Math.sin(v * Math.PI));
      return [-1.38 - reach, side * (.47 * reach * v + .035 * u * Math.sin(tau * v)),
        .1 + side * v * (.1 + reach * (.45 - .25 * u)) + .17 * Math.sin(4 * u) * u];
    });
  }
  patch(1, 12, 23, (u, v) => [.45 - 1.42 * v - .42 * u, .07 * u * Math.sin(5 * v),
    .38 - .12 * v + u * (.33 - .23 * v) * Math.sin(v * 3.14 + .34)]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('detail', new THREE.Float32BufferAttribute(detail, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const water = /* glsl */ `
  uniform vec3 uColA, uColB, uColC, uColBg;
  uniform float flow, uHigh, uBeatPulse, uIntensity;
  float caustic(vec2 p) {
    p += .48 * sin(p.yx * 1.41 + flow * .71) + .24 * cos(p * 2.2 - flow * .5);
    vec3 q = vec3(p, flow * .32);
    for (int i = 0; i < 3; i++) {
      q += sin(q.yzx + 1.5 * cos(q.zxy)) * .63;
    }
    return exp(-6. * abs(sin(q.x) + sin(q.y) + .35 * cos(q.z)));
  }
`;

const swim = /* glsl */ `
  uniform float flow, uIntensity;
  attribute vec3 detail;
  attribute vec4 lane;
  varying vec3 vWorld, vLocal, vDetail, vNormal;
  varying float vId;
  void main() {
    float id = float(gl_InstanceID);
    float r = lane.x, size = lane.z;
    float phase = 4. * flow + id * 2.34;
    float angle = lane.y + flow * (id < 2. ? .51 : .235);
    float a = angle + position.x * size / r;
    float wave = phase + position.x * 2.24;
    float amp = (.04 + .075 * position.x * position.x) * (.65 + .42 * uIntensity);
    float roll = .34 * sin(phase * .44) + .09 * cos(wave);
    mat2 bank = mat2(cos(roll), sin(roll), -sin(roll), cos(roll));
    vec2 yz = bank * position.yz;
    yz.x += amp * sin(wave);
    if (detail.z == 1.) yz.y += detail.x * .14 * sin(wave + detail.y * 2.);
    vec2 radial = vec2(sin(a), -cos(a));
    vec2 tangent = vec2(cos(a), sin(a));
    float radius = r + .17 * sin(2. * a + flow * .45 + id) - size * yz.x;
    vWorld = vec3(radius * radial, lane.w + size * yz.y + .35 * sin(a + flow * .32));
    vec2 n = bank * normal.yz;
    vNormal = vec3(tangent * (normal.x - n.x * amp * 2.24 * cos(wave)) - radial * n.x, n.y);
    vDetail = detail;
    vLocal = position;
    vId = id;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
  }
`;

const scales = /* glsl */ `
  ${water}
  varying vec3 vWorld, vLocal, vDetail, vNormal;
  varying float vId;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 eye = normalize(cameraPosition - vWorld);
    if (dot(n, eye) < 0.) n *= -1.;
    vec3 light = normalize(vec3(-.54,.48,.77));
    float diffuse = max(0., dot(n, light));
    float shine = pow(max(dot(n, normalize(eye + light)), 0.), 35.);
    float edge = pow(1. - max(0., dot(n, eye)), 2.);
    vec3 pearl = mix(vec3(.94), uColC, .26);
    vec3 ink = mix(uColA, uColB, mod(vId, 2.));
    vec2 p = vLocal.xy * vec2(7.,10.) + vId * 6.2;
    float mottling = sin(p.x + sin(p.y)) + .58 * cos(p.y + p.x * .75)
      + .26 * sin(2.6 * p.x - p.y) + .13 * cos(p.x * 5.7 + p.y * 4.);
    vec3 col = mix(pearl, ink, smoothstep(-.24,-.09,mottling));
    col = mix(col, uColBg, smoothstep(1.05,1.17,-mottling) * .94);
    vec2 tile = vDetail.xy * vec2(32., 21.);
    tile.x += floor(tile.y) * .5;
    float scallop = fract(tile.x + .97 * pow(abs(fract(tile.y) - .5), 2.));
    float scaleMask = smoothstep(.27,.34,vDetail.x) * (1. - smoothstep(.15,.64,fwidth(tile.x)));
    col *= 1. - .24 * scaleMask * smoothstep(.72, .96, scallop);
    if (vDetail.z > .5) {
      float rays = pow(.5 + .5 * sin(vDetail.y * 75.), 4.);
      col = mix(ink, pearl, .16 + .58 * vDetail.x + rays * .24) * (.53 + rays * .47);
    }
    if (vDetail.z > 1.5) col = uColC;
    if (vDetail.z > 2.5) col = vec3(.008);
    float glint = caustic(vWorld.xy * 2.6);
    col *= .42 + .61 * diffuse + .39 * glint;
    col += pearl * shine * .72 + uColC * edge * (.42 + uHigh * .23);
    col += uColC * glint * (.07 + uBeatPulse * uIntensity * .33);
    gl_FragColor = vec4(mix(col, uColBg, min(.8,vId * .015 + .35 * step(1.5,vId))), 1.);
  }
`;

export default defineThreeScene({
  id: 'koi',
  name: 'Koi',
  description: '斑紋の異なる錦鯉が尾をくねらせて水の中を巡る。低音で泳ぎが速まり、高音に合わせて水面の光が揺らめく。',
  short: '錦鯉の群れと揺れる水の光。優雅なイントロ・ブレイク',
  fov: 46,
  setup({ scene, camera, uniforms }) {
    const flow = { value: 0 };
    const params = { ...uniforms, flow };
    const geo = carp();
    const lanes = [1.82, .29, 1.1, .18, 1.82, .29 + Math.PI, 1.1, .18];
    for (let i = 0; i < 13; i++) {
      lanes.push(4.3 + .86 * Math.sin(i * 2.39), tau * i / 13, .36 + .105 * Math.cos(i * 4.3), -1.28 - .45 * Math.sin(i * 2.1));
    }
    geo.setAttribute('lane', new THREE.InstancedBufferAttribute(new Float32Array(lanes), 4));
    const school = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
      uniforms: params, vertexShader: swim, fragmentShader: scales, side: THREE.DoubleSide,
    }), lanes.length / 4);
    school.frustumCulled = false;
    scene.add(school);

    const pond = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.ShaderMaterial({
      uniforms: params,
      vertexShader: `
        varying vec2 pos;
        void main() {
          pos = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader: `
        ${water}
        varying vec2 pos;
        void main() {
          float r = length(pos);
          float ray = caustic(pos * 1.38);
          float pool = .5 + .5 * sin(pos.x * 1.3 + sin(pos.y + flow * .2));
          vec3 col = mix(uColA, uColB, pool);
          float falloff = exp(-.031 * r * r);
          float ripple = pow(.5 + .5 * cos(r * 9. - flow * 5. + ray * .33), 12.);
          col *= .035 + .09 * pool + ray * (.14 + .26 * uHigh);
          col += uColC * ripple * (.026 + .09 * uBeatPulse * uIntensity);
          gl_FragColor = vec4(uColBg + col * falloff, 1.);
        }`,
    }));
    pond.position.z = -3.3;
    scene.add(pond);
    camera.position.z = 8;
    return {
      update({ dt, intensity, bass, beatPulse }) {
        flow.value += Math.min(.1, dt) * (.42 + intensity * (.39 + .45 * bass + .25 * beatPulse));
        const distance = 7.75 / Math.min(1, camera.aspect);
        camera.position.set(.68 * Math.sin(flow.value * .28), -2.1 + .63 * Math.sin(.41 * flow.value), distance);
        camera.lookAt(0, 0, 0);
      },
      reset() { flow.value = 0; },
    };
  },
});
