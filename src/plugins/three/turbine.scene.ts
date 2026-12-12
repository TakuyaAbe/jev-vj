import { defineThreeScene } from '../api';

const vanes = 20;
const stages = 8;
const pitch = 2 * Math.PI / vanes;
const gap = 5.4;

export default defineThreeScene({
  id: 'turbine',
  name: 'Turbine',
  description: '互い違いに回るタービンの軸を飛び抜ける。低音で羽根が加速し、拍に合わせて軸受けの光が奥へ走る。',
  short: '逆回転するタービンの内部を疾走。重厚なテクノ・ドロップ',
  fov: 74,
  setup({ THREE, scene, camera, uniforms }) {
    // Each instance is a single angular sector. Rotors and casings share a
    // material but only the rotor sectors spin.
    const material = new THREE.ShaderMaterial({
      uniforms,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec2 finish;
        varying vec2 vFinish, vUv;
        varying vec3 vN, vP;
        void main() {
          vFinish = finish;
          vUv = uv;
          vP = (instanceMatrix * vec4(position, 1.)).xyz;
          vN = mat3(instanceMatrix) * normal;
          gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColA, uColB, uColC, uColBg;
        uniform float uIntensity, uHigh, uBeatPulse, uBarPhase;
        varying vec2 vFinish, vUv;
        varying vec3 vN, vP;
        void main() {
          vec3 eye = normalize(cameraPosition - vP);
          vec3 n = normalize(vN);
          vec3 r = reflect(-eye, n);
          float d = cameraPosition.z - vP.z;
          float edge = pow(1. - min(1., abs(dot(n,eye))), 3.);
          float key = dot(r, vec3(.58,.81,-.08));
          // Long softbox lights reflected in the curved chrome.
          float glint = smoothstep(.7,.98,abs(key)) + .7*smoothstep(.88,.96,1.-abs(r.z-.38));
          vec3 tint = mix(uColA,uColB,.5+.5*key);
          vec3 steel = tint * (.1 + .55*abs(key)) + (tint + .4) * glint;
          steel += edge*(.15+.35*uColC);
          float gain = .42 + .65*uIntensity;
          float chase = pow(.5+.5*cos(6.283*uBarPhase - .54*d), 7.);
          vec3 lamp = mix(uColA, uColC, chase);
          float power = gain * (.55 + .7*uHigh + .65*uBeatPulse + chase);
          vec3 col = steel * vFinish.x;
          if (vFinish.y < 0.) {
            // Swept vanes: recessed root, racing stripe and leading-edge light.
            float ao = smoothstep(0.,.16,vUv.x)*smoothstep(0.,.28,1.-vUv.x);
            float stripe = (1.-smoothstep(.003,.01,abs(vUv.x-.8)));
            float hot = exp(-22.*(1.-vUv.y));
            col *= (.1+.9*ao)*(.22+.78*vUv.y);
            col += uColB * stripe * .38 + (lamp + .09)*power*hot;
          } else {
            col += (lamp+.13)*power*vFinish.y;
          }
          float fog = smoothstep(4.,37.,d);
          col = mix(col, uColBg + uColB*.18, fog);
          gl_FragColor = vec4(col,1.);
          #include <colorspace_fragment>
        }
      `,
    });

    function sector(rotor: boolean) {
      const xyz: number[] = [], uv: number[] = [], finish: number[] = [], indices: number[] = [];
      // Radius, fraction of the sector angle and axial position.
      type Point = [number, number, number];
      function surface(nx: number, ny: number, metal: number, light: number, at: (u: number, v: number) => Point) {
        const stride = nx + 1;
        for (let y = 0; y <= ny; y++) {
          for (let x = 0; x <= nx; x++) {
            const u = x / nx, v = y / ny;
            const [r, a, z] = at(u, v);
            const i = xyz.length / 3;
            xyz.push(r * Math.cos(a * pitch), r * Math.sin(a * pitch), z);
            uv.push(u, v);
            finish.push(metal, light);
            if (x && y) indices.push(i - stride - 1, i - stride, i, i - stride - 1, i, i - 1);
          }
        }
      }
      // Revolve a machined cross-section. Separate strips keep bevels crisp.
      function strip(r0: number, z0: number, r1: number, z1: number, metal: number, light = 0, start = 0, end = 1) {
        surface(1, 4, metal, light, (u, v) =>
          [r0 + (r1 - r0) * u, start + (end - start) * v, z0 + (z1 - z0) * u]);
      }
      if (rotor) {
        surface(11, 5, .86, -1, (u, v) => {
          const sweep = 1.2*u*u - .35*u;
          const camber = .24*Math.sin(Math.PI*v) + (v-.5)*(.48+.31*u);
          return [1.54 + 2.32*u, sweep + v*(1.13-.32*u), camber];
        });
        strip(1.31,-.53, 1.31,.5, .15);
        strip(1.31,.5, 1.39,.59, .63);
        strip(1.39,.59, 1.53,.59, .22);
        strip(1.53,.59, 1.63,.5, .58);
        strip(1.63,.5, 1.63,-.53, .12);
        strip(1.305,-.24, 1.305,-.12, .04, 1.8);
        strip(1.41,.592, 1.46,.592, .05, 1.5, .05,.95);
        strip(1.49,.592, 1.54,.592, .1, .7, .1,.2);
      } else {
        strip(4.08,-gap/2, 4.08,gap/2, .09);
        strip(3.71,-.58, 3.71,.58, .24);
        strip(3.71,.58, 3.83,.69, .75);
        strip(3.83,.69, 4.08,.69, .23);
        strip(3.71,-.58, 4.08,-.69, .16);
        strip(3.7,.46, 3.7,.56, .1, 1.2);
        strip(3.94,.7, 4.02,.7, .09, 1.9, .1,.87);
        // Recessed ducts with chamfered side rails and inset light bars.
        strip(3.99,.7, 3.99,gap-.7, .26, 0, .13,.87);
        for (const a of [.13,.87]) {
          surface(1,1,.5,0,(u,v) => [3.99+.1*u, a+(a-.5)*.18*u, .7+(gap-1.4)*v]);
        }
        strip(3.96,1.08, 3.96,gap-1.08, .03,.83,.26,.36);
        for (let i=0; i<5; i++) {
          const z = .95 + i*.27;
          strip(3.94,z, 3.97,z+.13, .08, 0, .47,.8);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('finish', new THREE.Float32BufferAttribute(finish, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      const mesh = new THREE.InstancedMesh(g, material, vanes*stages);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    }

    const rotor = sector(true), casing = sector(false);
    const m = new THREE.Matrix4();
    const end = new THREE.Mesh(new THREE.CircleGeometry(5,32), new THREE.MeshBasicMaterial());
    scene.add(end);

    let travel = 0, spin = 0, kick = 0;
    return {
      update({ dt, t, bpm, bass, beatPulse, intensity }) {
        dt = Math.min(.1, dt);
        kick += (beatPulse - kick) * (1 - Math.exp(-14*dt));
        travel += dt * (bpm > 60 ? bpm/60 : 2) * (.16 + intensity * (.46 + .31*kick));
        spin += dt * (.09 + intensity * (.49 + bass*.52));
        // Travel one section at a time and recycle only those behind the lens.
        const base = Math.floor(travel);
        camera.position.set(.42*Math.cos(.57*t), .31*Math.sin(.73*t), -(travel-base)*gap);
        camera.lookAt(0,0,camera.position.z-7);
        camera.rotateZ(.22*Math.sin(.37*t));
        camera.fov = 70 + 7*intensity + 5*kick*intensity;
        camera.updateProjectionMatrix();
        for (let i = 0; i < stages; i++) {
          const k = base + i;
          const angle = .04*k + (k%2 ? spin : -spin);
          for (let j = 0; j < vanes; j++) {
            m.makeRotationZ(pitch*j + angle).setPosition(0,0,-i*gap);
            rotor.setMatrixAt(i*vanes+j, m);
            m.makeRotationZ(pitch*j).setPosition(0,0,-i*gap);
            casing.setMatrixAt(i*vanes+j, m);
          }
        }
        rotor.instanceMatrix.needsUpdate = casing.instanceMatrix.needsUpdate = true;
        end.position.z = -gap*(stages-.5);
        end.material.color.copy(uniforms.uColB.value).multiplyScalar(.18).add(uniforms.uColBg.value);
      },
      reset() { travel = spin = kick = 0; },
    };
  },
});
