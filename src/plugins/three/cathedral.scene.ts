import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { BufferGeometry } from 'three';
import { defineThreeScene } from '../api';

const bay = 6;

export default defineThreeScene({
  id: 'cathedral',
  name: 'Cathedral',
  description: '尖塔アーチの身廊を薔薇窓に向かって飛ぶ。低音で加速し、拍ごとにステンドグラスの光が大理石の床を渡る。',
  short: '光の差す大聖堂を飛ぶ。荘厳。ビルド・ブレイク',
  fov: 69,
  setup({ THREE, scene, camera, uniforms }) {
    const travel = { value: 0 };
    const shared = { ...uniforms, travel };
    const parts: BufferGeometry[] = [];
    function add(g: BufferGeometry, kind = 0) {
      g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(g.attributes.position!.count).fill(kind), 1));
      parts.push(g);
    }
    function pillar(x: number, z: number, lo: number, hi: number, r: number, top = r, kind = 0) {
      add(new THREE.CylinderGeometry(top, r, hi-lo, 10).translate(x, (lo+hi)/2, z), kind);
    }
    // Two circular arcs meet at a cusp. Diagonal ribs share the same apex
    // height as the transverse arches and join in the middle of each bay.
    function rib(x: number, z: number, dx: number, dz: number, rise: number, r: number, kind = 0) {
      const points = [];
      for (let i = 0; i <= 12; i++) {
        const a = i * Math.PI/36, u = 2 * (1-Math.cos(a));
        points.push(new THREE.Vector3(x+dx*u, 4.4+rise*Math.sin(a), z+dz*u));
      }
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 16, r, 6), kind);
    }
    for (const side of [-1, 1]) {
      const x = 4*side;
      pillar(x, 0, 0, .34, .83);
      pillar(x, 0, .34, .62, .8, .55);
      pillar(x, 0, .62, 4.1, .5);
      for (let i = 0; i < 8; i++) {
        const a = i*Math.PI/4;
        pillar(x+.48*Math.cos(a), .48*Math.sin(a), .6, 4.14, .125);
      }
      pillar(x, 0, 4.08, 4.46, .56, .8);
      for (const y of [.6, .73, 4, 4.39]) pillar(x, 0, y, y+.067, y===4.39 ? .84 : .65, undefined, 1);
      rib(x, 0, -x, 0, 7.65, .305);
      rib(x-.32*side, 0, .32*side-x, 0, 7.13, .062, 1);
      for (const z of [0, -bay]) {
        rib(x, z, -x, -bay/2-z, 7.65, .148);
        rib(x, z, 0, -bay/2-z, 5.85, .19);
        rib(x-.13*side, z, 0, -bay/2-z, 5.55, .053, 1);
      }
      // Clerestory and stone sill.
      add(new THREE.PlaneGeometry(bay, 11.4).rotateY(-side*Math.PI/2).translate(4.3*side, 5.7, -3), 2);
      for (const y of [.25, 1.15, 1.42]) add(new THREE.BoxGeometry(.32,.16,bay).translate(x,y,-3), 1);
      for (const z of [-2.24, -3.76]) pillar(4.16*side, z, 1.45, 5.1, .077);
      // Inner vault follows the curve of the transverse arch.
      const vault = new THREE.PlaneGeometry(1, bay, 16, 1);
      const p = vault.attributes.position!;
      for (let i = 0; i < p.count; i++) {
        const a = (p.getX(i)+.5)*Math.PI/3;
        p.setXYZ(i, x*(2*Math.cos(a)-1), 4.4+8*Math.sin(a), p.getY(i)-3);
      }
      vault.computeVertexNormals();
      add(vault);
    }
    add(new THREE.SphereGeometry(.29,10,8).translate(0,11,-3), 1);

    const material = new THREE.ShaderMaterial({
      uniforms: shared, side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        attribute float kind;
        varying float vKind;
        varying vec2 vUv;
        varying vec3 vP, vN;
        void main(){
          vKind = kind;
          vUv = uv;
          vP = (instanceMatrix * vec4(position,1.)).xyz;
          vN = normal;
          gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColA, uColB, uColC, uColBg;
        uniform float travel, uBeatPulse, uHigh, uIntensity, uBarPhase;
        varying float vKind;
        varying vec2 vUv;
        varying vec3 vP, vN;

        // Polar leadwork: a rosette, twelve foils and a bead moulding.
        vec3 rose(vec2 p) {
          float a = atan(p.y,p.x), r = length(p);
          float k = cos(12.*a);
          float edge = min(abs(r-.94), abs(r-.84));
          edge = min(edge,abs(r-.22));
          edge = min(edge,abs(r-(.41+.2*k)));
          vec2 q = vec2(cos(a*12.), sin(a*12.));
          float foil = length(vec2((1.-q.x)*.08 + r-.69, q.y*.065));
          edge = min(edge,abs(foil-.103));
          float line = smoothstep(.009,.024+fwidth(r)*.6,edge);
          vec3 glass = mix(uColA,uColB,.5+.5*cos(6.*a+r*15.));
          glass += uColC*(.22+.21*cos(r*53.+k*2.));
          glass += uColC*(2.*exp(-r*9.) + step(.84,r)*pow(.5+.5*cos(48.*a),4.));
          return mix(glass*(.08+line),uColB*.04,smoothstep(.95,1.,r));
        }

        void main() {
          float d = -vP.z, y = abs(vP.y);
          float wave = pow(.5+.5*cos(6.283*uBarPhase-d*.53),5.);
          float power = .57+uIntensity*(.39+wave*.68+uBeatPulse*.29)+uHigh*.38;
          vec3 n = normalize(vN);
          float light = abs(dot(n,normalize(vec3(-.48*sign(vP.x),.64,-.7))));
          vec3 col = uColBg + mix(uColA,uColC,.24)*(.024+.15*light*light);
          if (vKind>2.5) {
            vec2 q = (vec2(vP.x,y)-vec2(0.,5.35))/3.56;
            col = rose(q)*power*1.32 + uColB*.19*exp(-length(q)*1.8);
            col += uColC*.33*exp(-18.*abs(length(q)-.975));
          } else if (vKind>1.5) {
            vec2 p = (vUv-.5)*vec2(6.,11.4);
            p.y += 1.3;
            float x = abs(p.x);
            if (length(vec2(x+2.24,max(0.,p.y)))<4.48 && p.y > -2.92) {
              vec2 q = vec2(p.x,p.y-1.51)/1.37;
              if (length(q)<1.) col = rose(q)*power;
              else {
                float u = mod(x,.75)-.375;
                float peak = length(vec2(abs(u)+.36,max(0.,p.y+.19+.45*x)));
                vec2 diamond = abs(fract(vec2(u+p.y,u-p.y)*1.85)-.5);
                float lead = smoothstep(0.,.1,min(diamond.x,diamond.y));
                col = mix(uColA,uColB,.5+.5*sin(6.*p.y+x*4.));
                col *= (.15+lead)*power*(1.-smoothstep(.62,.72,peak));
                col += uColC*power*.28*exp(-9.*abs(peak-.6));
              }
            } else col *= .3;
          } else {
            if (vKind>.5) col += uColC*(.12+pow(light,6.)*power);
            col *= .48+.52*smoothstep(.0,1.,y);
            col += uColB * (.02+.22*wave) * pow(abs(n.z),3.);
          }
          col = mix(col, uColBg+.14*uColB, smoothstep(3.,35.,d)*(vKind>2.5?.22:.69));
          // Mirror the entire nave under the floor. Ray/plane intersection
          // anchors the joints and the gilded inlay to the polished tiles.
          if(vP.y<0.) {
            vec3 hit = mix(cameraPosition,vP,cameraPosition.y/(cameraPosition.y+y));
            vec2 tile = hit.xz-vec2(0.,travel);
            vec2 seam = abs(fract(tile/1.5+.5)-.5);
            float m = smoothstep(.001,.012,min(seam.x,seam.y));
            col *= (.21+.22*smoothstep(1.,18.,-hit.z))*m;
            col += uColC*(.018+.33*exp(-95.*abs(abs(hit.x)-2.53)));
            col += uColB*.09*power*pow(.5+.5*cos(1.0472*tile.y-3.14),4.);
          }
          gl_FragColor = vec4(col,1.);
          #include <colorspace_fragment>
        }
      `,
    });
    const hall = new THREE.InstancedMesh(mergeGeometries(parts), material, 14);
    const wall = new THREE.PlaneGeometry(12,12).translate(0,6,0);
    wall.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(4).fill(3),1));
    const apse = new THREE.InstancedMesh(wall, material, 2);
    scene.add(hall, apse);
    hall.frustumCulled = apse.frustumCulled = false;
    const mat = new THREE.Matrix4();
    for (let j = 0; j < 2; j++) apse.setMatrixAt(j, mat.makeScale(1,1-2*j,1).setPosition(0,0,-31));

    // Thin sheets of light project from the upper windows on the right.
    const rays = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1), new THREE.ShaderMaterial({
      uniforms: shared, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying float depth;
        void main() {
          vUv = uv;
          vec3 p = vec3(uv.y*7.-3.+position.x*2.4,uv.y*7.8,position.x*3.-3.);
          p = (instanceMatrix*vec4(p,1.)).xyz;
          depth = -p.z;
          gl_Position = projectionMatrix*viewMatrix*vec4(p,1.);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        varying float depth;
        uniform vec3 uColC, uColB;
        uniform float uTime, uBeatPulse, uIntensity;
        void main() {
          float x = vUv.x;
          float rays = pow(.5+.5*sin(35.*x+sin(uTime*.41)),4.);
          float alpha = sin(x*3.14159)*(.1+.2*rays)*vUv.y*(.6+uIntensity*.5+uBeatPulse*.35);
          alpha *= smoothstep(0.,3.,depth)*(1.-smoothstep(12.,32.,depth));
          gl_FragColor = vec4(mix(uColB,uColC,.6),alpha);
        }
      `,
    }), 7);
    rays.frustumCulled = false;
    scene.add(rays);
    let speed = 3;
    return {
      update({ dt, t, bpm, bass, beatPulse, intensity }) {
        const target = (bpm > 60 ? bpm/60 : 2)*(.69+intensity*(1.9+1.32*bass+.64*beatPulse));
        speed += (target-speed)*(1-Math.exp(-dt*5));
        travel.value = (travel.value+speed*dt)%bay;
        for (let i = 0; i < 7; i++) {
          const z = travel.value-i*bay;
          rays.setMatrixAt(i,mat.makeTranslation(0,0,z));
          hall.setMatrixAt(i,mat);
          hall.setMatrixAt(i+7,mat.makeScale(1,-1,1).setPosition(0,0,z));
        }
        rays.instanceMatrix.needsUpdate = hall.instanceMatrix.needsUpdate = true;
        camera.position.set(.64*Math.sin(.51*t),2.16+.42*Math.sin(.67*t),0);
        camera.lookAt(0,4.4,-14);
        camera.rotateZ(.055*Math.cos(t*.41)*intensity);
      },
      reset() { travel.value = 0; speed = 3; },
    };
  },
});
