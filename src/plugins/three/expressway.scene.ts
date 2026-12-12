import type { BufferGeometry } from 'three';
import { defineThreeScene } from '../api';

// The elevated road, lamps and cars share a 288 m looping horizontal alignment.
// Only the continuous parts of the viaduct need subdivisions along their length.
const vertex = /* glsl */ `
  uniform float odometer;
  attribute vec3 finish;
  varying vec3 vRoad, vNormal, vFinish;
  varying vec2 vUv, vSize;
  void main() {
    vec3 scale = vec3(instanceMatrix[0].x, instanceMatrix[1].y, instanceMatrix[2].z);
    vec3 p = instanceMatrix[3].xyz;
    float kind = finish.x;
    float d = kind < 2.5 ? p.z : mod(p.z - odometer * finish.y + 16., 288.) - 16.;
    if (kind == 7.) scale.xz *= vec2(1.,1.) - (position.y + .5) * vec2(.24,.46);
    p.xy += scale.xy * position.xy;
    d -= position.z * scale.z;
    if (kind == 6.) d += p.x * .48; // flyovers cross the road diagonally
    float s = d + odometer;
    vRoad = vec3(p.xy, s);
    // Keep the tower cores rigid and bend the rest along the carriageway.
    float anchor = s + (kind == 3. ? position.z * scale.z : 0.);
    p.x += 6.4 * (sin(anchor * .04363323) - sin(odometer * .04363323));
    p.z = -d;
    vSize = vec2(abs(normal.x) > .5 ? scale.z : scale.x, scale.y);
    vNormal = normal;
    vUv = uv;
    vFinish = finish;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uColBg, uColA, uColB, uColC;
  uniform float uIntensity, uHigh, uBeatPulse, odometer;
  varying vec3 vRoad, vNormal, vFinish;
  varying vec2 vUv, vSize;
  float hash(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031,.11369,.13787));
    q += dot(q, q.yzx + 19.19);
    return fract((q.x + q.y) * q.z);
  }
  float stripe(float d, float halfWidth) {
    float aa = max(.001, fwidth(d) * .5);
    return 1. - smoothstep(halfWidth - aa, halfWidth + aa, abs(d));
  }
  void main() {
    float kind = floor(vFinish.x+.5);
    float x = vRoad.x, s = vRoad.z, d = s - odometer;
    float light = .52 + .44 * uIntensity + uBeatPulse * uIntensity * .42;
    vec3 tint = mix(uColA, uColB, vFinish.z);
    vec3 sky = uColBg + (.08 * uColB + .012 * uColC) * (.72 + .28 * uIntensity);
    vec3 dark = uColBg + uColB * .012;
    vec3 col = dark;
    float haze = smoothstep(5., 176., d);
    #ifdef HALOS
      vec2 q = vUv - .5;
      float glow = exp(-29.*dot(q,q)) * .34 + exp(-180.*dot(q,q)) * .78;
      glow += .5 * exp(-100.*abs(q.y)-4.*abs(q.x));
      gl_FragColor = vec4(sqrt(tint), glow * (1.-haze) * light);
    #else
      if (kind == 0.) {
        // Wet asphalt, broken up into short horizontal ripples. Reflect the
        // overhead sources and the two streams of tail lamps.
        float grit = hash(floor(vec2(x * 14.,s * 18.)));
        float ripple = (hash(vec2(floor(s*27.),3.))-.5) * .52 + .22 * (grit-.5);
        float rx = abs(x + ripple);
        float lamp = abs(mod(d * 4.8 + odometer + 9., 18.) - 9.);
        float lights = exp(-3.5*abs(rx-.94)) * (.25+.75*exp(-.45*lamp));
        float shoulder = exp(-1.6*abs(rx-4.74));
        float tail = mod((x < 0. ? 13. : 46.)-s+.5*odometer,72.);
        float cars = exp(-2.2*abs(abs(rx-3.55)-.57)) * exp(-.11*tail);
        col = dark*.46 + (.2+.8*grit)*light*(uColB*(.49*lights+.25*shoulder)
          + uColA*(.83*cars+.15*shoulder) + uColC*.12*lights);
        float dash = 1.-smoothstep(1.45,1.6,abs(mod(s+4.,8.)-4.));
        float marking = stripe(abs(x)-1.78,.062)*dash + stripe(abs(x)-5.32,.078);
        col += uColC * marking * (.32+.26*grit) * light;
        col += sky * smoothstep(3.,55.,d);
        float shade = 1.-smoothstep(.88,1.35,abs(abs(x)-3.55));
        col *= 1.-.92*shade*(1.-smoothstep(1.9,2.7,abs(mod(tail+38.,72.)-36.)));
      } else if (kind == 1.) {
        col += tint * (.045 + .085 * mod(floor(s * .5),2.));
        col += uColC * .42 * step(.95,fract(s*.25));
      } else if (kind == 3.) {
        vec2 st = vUv * vSize / vec2(1.3,2.25);
        vec2 tile = floor(st);
        vec2 pane = abs(fract(st)-.5);
        float facade = 1.-.6*abs(vNormal.x);
        float seed = vFinish.z * 124.;
        float lit = hash(tile+seed) * hash(vec2(tile.y,seed));
        float brightness = smoothstep(.22,.79,lit);
        float aa = clamp(fwidth(st.y), .01, .5);
        float window = (1.-smoothstep(.37-aa,.39+aa,pane.x))
                     * (1.-smoothstep(.21-aa,.25+aa,pane.y));
        vec3 office = mix(tint, uColC, hash(tile+seed+12.)*.72);
        col = dark*.39 + facade*(office*brightness*window*(.38+.46*uHigh)+tint*.016);
        float trim = step(.88, hash(vec2(seed, 5.))) * stripe(st.x-.35,.063);
        col += tint * light * (trim + .62*stripe(st.y-vSize.y/2.25+.31,.1));
      } else if (kind == 4.) {
        col += tint * (.034 + .17 * abs(vNormal.y));
      } else if (kind == 6.) {
        col += uColB * (.065+.045*cos(vUv.y*30.));
        float strip = abs(fract(vUv.x*18.)-.5);
        if (vNormal.y < -.5) col += uColB * light * (.07 + 1.4*exp(-20.*strip));
        if (vNormal.z > .5) col += uColA * light * stripe(vUv.y-.83,.047);
      } else if (kind == 7.) {
        col = mix(dark, sky, .76*vUv.y) + uColB * .09 * abs(vNormal.y);
        col += tint*.22*stripe(vUv.y-.9,.035);
      } else if (kind == 8.) {
        col *= .17;
      } else {
        col = (1.6*tint+.24*uColC) * light;
      }
      gl_FragColor = vec4(mix(col,sky,haze),1.);
      #include <colorspace_fragment>
    #endif
  }
`;

export default defineThreeScene({
  id: 'expressway',
  name: 'Expressway',
  description: '雨上がりの高架を低い視点で駆け抜ける。低音で加速し、街灯とテールランプが拍に合わせて路面を照らす。',
  short: '夜の首都高を疾走。濡れた路面とネオン。ビルド・ドロップ',
  fov: 71,
  setup({ THREE, scene, camera, uniforms }) {
    const odometer = { value: 0 };
    const shared = { ...uniforms, odometer };
    const sky = new THREE.Color();
    scene.background = sky;
    type Part = [number, number, number, number, number, number, number, number, number];
    const bridge: Part[] = [], blocks: Part[] = [], halos: Part[] = [];
    // x, y, distance, width, height, depth, finish, relative speed, palette mix.
    bridge.push([0, -.15, 95, 12, .3, 196, 0, 1, 0]);
    for (const side of [-1, 1]) {
      bridge.push([5.87*side, .49, 95, .29, .98, 196, 1, 1, .8]);
      for (const y of [.28, .94]) bridge.push([5.7*side, y, 95, .06, .048, 196, 2, 1, y]);
      for (let i=0; i<16; i++) {
        const d = i * 18;
        blocks.push([5.88*side, 3.4, d, .13, 6.8, .14, 4, 1, 1],
          [5*side, 6.76, d, 1.91, .145, .31, 4, 1, 1],
          [4.48*side, 6.64, d, 1.12, .11, .29, 5, 1, 1]);
        halos.push([4.48*side, 6.58, d-.17, 6, 4, 1, 5, 1, 1]);
      }
      for (let i=0; i<4; i++) {
        const d = i*72 + (side < 0 ? 13 : 46);
        const lane = side * 3.55;
        blocks.push([lane, .56, d+1.96, 1.87, .74, 3.92, 4, .5, 0],
          [lane, 1.1, d+2.05, 1.72, .46, 2.68, 7, .5, 1],
          [lane, .51, d-.018, .38, .14, .04, 7, .5, 1]);
        for (const dx of [-.62,.62]) {
          for (const axle of [.74,3.18]) blocks.push([lane+dx*1.29,.27,d+axle,.29,.54,.56,8,.5,0]);
          blocks.push([lane+dx,.74,d-.035,.53,.12,.08,5,.5,0]);
          halos.push([lane+dx,.74,d-.09,3.85,2.6,1,5,.5,0]);
        }
      }
      for (let i=0; i<54; i++) {
        const row = Math.floor(i/18);
        const height = 18 + 45*(.5+.5*Math.sin(3.77*i+side*5.2)) + 24*row;
        const tone = .5+.5*Math.sin(1.52*i+side);
        const x = side * (20 + row*18 + 3*Math.cos(i*2.71));
        const d = (i%18)*16 + 5*row;
        blocks.push([x, height/2-13, d, 10+5*tone, height, 13, 3, 1, tone],
          [x, height-12, d, 6, 2, 6, 4, 1, tone]);
      }
    }
    for (let i=0; i<6; i++) {
      const d = 48*i + 4;
      blocks.push([0,9,d,54,1.78,9,6,1,.5]);
      for (const side of [-1,1]) blocks.push([9*side,-1,d+4.32*side,1.4,19,5,4,1,1]);
    }
    const matrix = new THREE.Matrix4();
    function batch(parts: Part[], geometry: BufferGeometry, glow = false) {
      const material = new THREE.ShaderMaterial({
        uniforms: shared, vertexShader: vertex, fragmentShader: fragment,
        defines: glow ? { HALOS: 1 } : {},
        transparent: glow, depthWrite: !glow, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const mesh = new THREE.InstancedMesh(geometry, material, parts.length);
      const finish = new THREE.InstancedBufferAttribute(new Float32Array(parts.length*3), 3);
      parts.forEach(([x,y,d,w,h,l,kind,rate,tint],i) => {
        mesh.setMatrixAt(i, matrix.makeScale(w,h,l).setPosition(x,y,d));
        finish.setXYZ(i, kind, rate, tint);
      });
      geometry.setAttribute('finish', finish);
      mesh.frustumCulled = false;
      scene.add(mesh);
    }
    batch(bridge, new THREE.BoxGeometry(1,1,1,1,1,160));
    batch(blocks, new THREE.BoxGeometry());
    batch(halos, new THREE.PlaneGeometry(), true);
    let speed = 12;
    const rim = new THREE.Color();
    return {
      update({ dt, bpm, intensity, bass, beatPulse }) {
        dt = Math.min(.1, dt);
        const tempo = bpm > 60 ? bpm/60 : 2;
        speed += (tempo*(3.6+intensity*(8+6*bass+3*beatPulse))-speed)*(1-Math.exp(-8*dt));
        const s = odometer.value = (odometer.value + dt*speed) % 576;
        const a = s * Math.PI / 72;
        camera.position.set(.34*Math.sin(a*.5), 1.27, 0);
        camera.lookAt(6.4*(Math.sin(a+.7)-Math.sin(a)), 2.24, -16);
        camera.rotateZ(.066*Math.sin(a)*intensity);
        sky.copy(uniforms.uColB.value).multiplyScalar(.08)
          .add(rim.copy(uniforms.uColC.value).multiplyScalar(.012))
          .multiplyScalar(.72+.28*intensity).add(uniforms.uColBg.value);
      },
      reset() { speed = 12; odometer.value = 0; },
    };
  },
});
