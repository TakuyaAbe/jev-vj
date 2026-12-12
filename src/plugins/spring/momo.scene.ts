import { defineThreeScene, THREE } from '../api';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tau = Math.PI * 2;

// One blossom, in local coordinates facing +Z. The petal mesh stores length,
// cross-section and angle, so a closed bud can unfurl without scaling its stem.
function blossom() {
  const p: number[] = [], uv: number[] = [], index: number[] = [];
  function grid(m: number, n: number, kind: number, at: (u: number, v: number) => number[]) {
    for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) {
      const k = p.length / 3;
      p.push(...at(i / m, j / n));
      uv.push(i / m, j / n, kind);
      if (i && j) index.push(k-m-2, k-m-1, k, k-m-2, k, k-1);
    }
  }
  for (let i = 0; i < 5; i++) {
    grid(22, 14, 0, (u, v) => [u, 2*v-1, tau*i/5]);
  }
  grid(12, 6, 3, (u,v) => [
    .125*Math.sin(Math.PI*v)*Math.cos(tau*u), .125*Math.sin(Math.PI*v)*Math.sin(tau*u), .08*Math.cos(Math.PI*v),
  ]);
  // Phyllotaxis distributes the stamens across the centre instead of a ring.
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996, r = .345 * Math.sqrt((i+.3)/26);
    const x = r * Math.cos(a), y = r * Math.sin(a);
    const h = .47 - r * .47 + .039 * Math.cos(i*7);
    grid(4, 4, 1, (u,v) => [
      x * u*u + .0075 * Math.cos(v*tau), y * u*u + .0075 * Math.sin(v*tau), .05 + h*u,
    ]);
    grid(6, 4, 2, (u,v) => [
      x + .032*Math.sin(v*Math.PI)*Math.cos(u*tau+a),
      y + .024*Math.sin(v*Math.PI)*Math.sin(u*tau+a), .05 + h + .022*Math.cos(v*Math.PI),
    ]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('detail', new THREE.Float32BufferAttribute(uv,3));
  g.setIndex(index);
  return g;
}

export default defineThreeScene({
  id: 'momo',
  name: '花桃',
  group: 'hina',
  description: '枝先のつぼみが低音に合わせてほどけ、五枚の花びらが光を透かす。高音で金色の花粉がきらめく。',
  short: '枝に次々と開く桃の花。柔らかな春のイントロ・ブレイク',
  fov: 43,
  setup({ scene, camera, uniforms }) {
    const time = { value: 0 }, swell = { value: 0 };
    const shared = { ...uniforms, time, swell };
    const light = /* glsl */ `
      uniform vec3 uColA, uColB, uColC, uColBg;
      uniform float time, swell, uHigh;
      vec3 blush(){return mix(vec3(.92,.065,.23),uColA,.19);}
      vec3 cream(){return mix(vec3(1.,.83,.66),uColC,.18);}
    `;
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(2,2), new THREE.ShaderMaterial({
      uniforms: shared, depthWrite: false,
      vertexShader: `
        varying vec2 v;
        void main(){v = position.xy;gl_Position = vec4(v,.9999,1.);}
      `,
      fragmentShader: light + `
        varying vec2 v;
        void main(){
          vec2 p = v - vec2(.53+.09*sin(time*.52),.13);
          float d = dot(p,p);
          vec3 col = uColBg + vec3(.023,.003,.008);
          col += blush()*.24*exp(-d*1.4) + cream()*.52*exp(-d*4.);
          col += uColB*.047*exp(-4.*length(v+vec2(.68,-.8)));
          gl_FragColor = vec4(col,1.);
          #include <colorspace_fragment>
        }
      `,
    }));
    sky.renderOrder = -1;
    sky.frustumCulled = false;
    scene.add(sky);

    const branches: THREE.BufferGeometry[] = [];
    const flowers: THREE.Matrix4[] = [];
    type Point = [number, number, number];
    function branch(width: number, pts: Point[], sizes: number[]) {
      const path = new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));
      const tube = new THREE.TubeGeometry(path, 48, width, 8);
      const pos = tube.attributes.position!;
      const pt = new THREE.Vector3();
      for (let j=0; j<=48; j++) {
        const center = path.getPointAt(j/48);
        const radius = (1-.87*j/48)*(.96+.08*Math.sin(j*2.4));
        for (let i=0; i<=8; i++) {
          const k = 9*j+i;
          pt.fromBufferAttribute(pos,k).lerp(center,1-radius);
          pos.setXYZ(k,pt.x,pt.y,pt.z);
        }
      }
      tube.computeVertexNormals();
      branches.push(tube);
      sizes.forEach((size,k)=>{
        if (!size) return;
        const i = flowers.length;
        // Lift the receptacle clear of the wood even as a petal folds back.
        const root = new THREE.Vector3(...pts[k]!);
        const tip = root.clone().add(new THREE.Vector3(.05*Math.sin(i),.1*Math.cos(i*3.9),.17+.52*size));
        const stem = new THREE.LineCurve3(root,tip);
        branches.push(new THREE.TubeGeometry(stem,2,.035*size+.014,6));
        const m = new THREE.Matrix4().makeRotationFromEuler(
          new THREE.Euler(.43*Math.sin(i*4.3),.48*Math.cos(2.4*i),i*1.22),
        );
        m.scale(new THREE.Vector3(size,size,size)).setPosition(tip);
        flowers.push(m);
      });
    }
    branch(.19,[[-9,-3,-1],[-5,-2.06,-.2],[-3.6,-1.34,.15],[-2.8,-.89,0],[-1.45,-.35,.32],[-.3,.06,.03],[.76,.98,-.16],[2.1,1.51,-.4],[3,2.42,-.1],[4.11,2.55,-.32]],
      [0,.54,.79,.43,1.13,.53,.93,.62,.37,.29]);
    branch(.085,[[-.3,.06,.03],[.38,-.17,.4],[1.31,-.1,.72],[2.12,.38,.7],[2.75,.2,.5]],[0,.58,.38,.49,.21]);
    branch(.089,[[-3.6,-1.34,.15],[-3.96,.36,.11],[-3.14,1.64,.35],[-3.13,2.6,.5],[-2.84,3.5,.5]],[0,.62,.88,.37,.23]);
    branch(.06,[[-3.14,1.64,.35],[-2.14,1.92,.4],[-1.33,2.63,.53]],[0,.48,.26]);
    branch(.14,[[8,-3.86,.9],[4.11,-2.1,1],[3.37,-1.36,1.18],[2.45,-1.27,1.22]],[0,1,.62,.33]);
    const wood = new THREE.Mesh(mergeGeometries(branches),new THREE.ShaderMaterial({
      uniforms: shared,
      vertexShader: `
        varying vec3 n; varying vec2 st;
        void main(){ n = normal; st = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }
      `,
      fragmentShader: light + `
        varying vec3 n; varying vec2 st;
        void main(){
          float k = max(0.,dot(normalize(n),vec3(.55,.8,-.22)));
          float grain = .73+.21*sin(st.y*71.+sin(st.x*65.));
          gl_FragColor = vec4(uColBg*.43 + grain*k*k*(cream()*.15 + blush()*.08),1.);
          #include <colorspace_fragment>
        }
      `,
    }));
    scene.add(wood);
    const bloom = new THREE.InstancedMesh(blossom(), new THREE.ShaderMaterial({
      uniforms: shared, side: THREE.DoubleSide,
      vertexShader: light + `
        attribute vec3 detail;
        varying vec3 vWorld, st;
        varying float seed;
        void main(){
          seed = float(gl_InstanceID)*3.77;
          float size = length(instanceMatrix[0].xyz);
          float opening = .5+.5*sin(time*.91+seed);
          float open = min(1., smoothstep(.06,1.,size)*.8 + .52*opening + .28*swell);
          st = detail;
          vec3 p = position;
          if(detail.z<.5){
            float u = position.x, v = position.y, a = position.z;
            float x = .5-.5*cos(u*3.141593);
            float width = .49*sin(u*3.141593)*(.52+.65*x);
            float angle = a + v*width / (.24+.69*x) + .08*x;
            float r = mix(.14*sin(3.14*x)+.058, .038+x*(1.-.14*v*v), open);
            float z = mix(.83*x, .18*x + .06*sin(x*6.+seed+a)*x, open);
            z += width*(.22*v*v+.18*v) + .013*sin(13.*v+seed)*x;
            p = vec3(r*cos(angle),r*sin(angle),z);
          }else{
            p.xy *= .35+.65*open;
          }
          vWorld = (instanceMatrix*vec4(p,1.)).xyz;
          gl_Position = projectionMatrix*viewMatrix*vec4(vWorld,1.);
        }
      `,
      fragmentShader: light + `
        varying vec3 vWorld, st;
        varying float seed;
        void main(){
          vec3 n = normalize(cross(dFdx(vWorld),dFdy(vWorld)));
          vec3 key = normalize(vec3(.7,.66,.3));
          float shine = .55+.45*dot(n,key);
          float u = st.x, v = st.y;
          float veins = pow(.5+.5*sin(v*125.+6.*sin(4.*u+2.*v)),8.);
          vec3 dye = mix(blush()*.63, vec3(1.,.55,.66),smoothstep(.06,.95,u));
          vec3 col = mix(dye,cream(),.28*smoothstep(.54,1.,u)+.12*sin(seed));
          col *= (.42+.64*shine+.11*swell)*(1.-.14*veins*(1.-u));
          col += cream()*.35*smoothstep(.91,1.,u);
          if(st.z>.5) col = mix(blush(),cream(),.3+.64*u);
          if(st.z>1.5) col = vec3(1.,.49,.032)*(.48+1.4*shine+.55*uHigh);
          if(st.z>2.5) col = mix(blush(),cream(),.25*shine);
          gl_FragColor = vec4(col,1.);
          #include <colorspace_fragment>
        }
      `,
    }),flowers.length);
    flowers.forEach((m,i)=>bloom.setMatrixAt(i,m));
    bloom.frustumCulled = false;
    scene.add(bloom);

    const dust = new THREE.BufferGeometry();
    dust.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({length: 480*3},()=>Math.random()),3));
    const pollen = new THREE.Points(dust,new THREE.ShaderMaterial({
      uniforms: shared, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: light + `
        uniform vec2 uRes;
        varying float defocus, alpha;
        void main(){
          float id = float(gl_VertexID);
          vec3 p = position;
          p.x = fract(p.x+time*.021);
          p.y += .055*sin(time*.73+id);
          defocus = step(id,83.);
          p = (p-.5)*vec3(19.,12.,5.);
          p.z -= defocus*4.;
          alpha = (.44+.32*sin(time*1.41+id))*(.55+uHigh);
          alpha *= 1.-smoothstep(6.,9.,abs(p.x));
          gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
          gl_PointSize = uRes.y*mix(.011,.095+.08*position.z,defocus);
        }
      `,
      fragmentShader: light + `
        varying float defocus, alpha;
        void main(){
          float r = length(gl_PointCoord-.5);
          float blur = mix(exp(-29.*r*r),.11*(1.-smoothstep(.22,.5,r)),defocus);
          gl_FragColor = vec4(cream(),alpha*blur);
        }
      `,
    }));
    pollen.frustumCulled = false;
    scene.add(pollen);
    return {
      update({dt,intensity,bass,beatPulse}) {
        swell.value += ((.67*bass+.48*beatPulse)*intensity-swell.value)*(1-Math.exp(-9*dt));
        time.value += dt*(.42+.62*intensity+.53*swell.value);
        const t = time.value;
        camera.position.set(.76*Math.sin(.38*t),.4*Math.cos(.52*t),7.9+.47*Math.sin(.55*t)-.35*swell.value);
        camera.lookAt(.35*Math.sin(.44*t),0,0);
      },
      reset() {time.value = swell.value = 0;},
    };
  },
});
