import type { BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { defineThreeScene } from '../api';

// Each gate and its inverted reflection share the same geometry. A single
// travelling coordinate also drives ripples, lantern light and windblown petals.
export default defineThreeScene({
  id: 'torii',
  name: 'Torii',
  description: '満月の湖を滑り、提灯の下をくぐって水上の鳥居を抜ける。低音で水面が波打ち、高音で花びらが舞う。',
  short: '月と提灯が湖面に映る鳥居の回廊。幻想的。イントロ・ビルド',
  fov: 64,
  setup({ THREE, scene, camera, uniforms }) {
    const travel = { value: 0 };
    const u = { ...uniforms, travel };
    const shared = /* glsl */ `
      uniform vec3 uColBg, uColA, uColB, uColC;
      uniform float uTime, travel, uBass, uHigh, uIntensity, uBeatPulse;
      uniform vec2 uRes;
      float hash(float x){return fract(sin(x * 45.17) * 4281.95);}
      float noise(float x){
        float f = fract(x);
        return mix(hash(floor(x)), hash(floor(x)+1.), f*f*(3.-2.*f));
      }
      vec3 horizon(){return uColBg + uColA * .18 + uColB * .08;}
      vec3 fire(){return mix(uColB, uColC, .55);}
      float ripple(float y){
        return noise(y*246. + travel*1.5) + .45*noise(y*612. - uTime*1.4) - .725;
      }
    `;
    // Work in view slopes so the moon stays circular at any stage aspect.
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: u, depthWrite: false,
      vertexShader: `
        varying vec2 v;
        void main(){
          v = position.xy / vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
          gl_Position = vec4(position.xy, .99999, 1.);
        }`,
      fragmentShader: shared + `
        varying vec2 v;
        float ridge(float x, float seed){
          return noise(x * 4. + seed)*.15 + noise(x*14.)*.034
            + noise(x*51.+seed)*.012 + noise(x*150.)*.005;
        }
        void main(){
          vec2 p = vec2(v.x, abs(v.y));
          float rip = ripple(p.y);
          if(v.y < 0.) p.x += rip * (.026 + p.y * (.32 + .19*uBass));
          vec2 q = p - vec2(.075*sin(.12*uTime), .149);
          float r = length(q);
          vec3 sky = mix(horizon(), uColBg, smoothstep(0.,.49,p.y));
          sky += uColA * (.42 * exp(-6.*r)) + fire()*.26*exp(-9.*abs(r-.115));
          sky += mix(uColB, uColC, smoothstep(-.12,.06,q.y)) * (1.-smoothstep(.114,.116,r));
          // Layered, ink-wash silhouettes and banks of low-lying mist.
          for(int j=0; j<3; ++j){
            float i = float(j);
            float x = p.x - .011*i*sin(.18*uTime);
            float hill = ridge(x, 16.4*i) * (.17+smoothstep(.06,.55,abs(x))) * (1.6-i*.39);
            hill += .015-i*.011;
            sky = mix(sky, mix(horizon(),uColBg,.51+.21*i), 1.-smoothstep(hill-.002,hill+.002,p.y));
          }
          sky = mix(sky,horizon(),.77*exp(-48.*p.y));
          if(v.y < 0.){
            sky = mix(sky, uColBg, clamp(.32+p.y*.8+rip*.38,0.,.95));
            sky += fire() * exp(-abs(q.x)*14.) * smoothstep(.24,.53,rip) * .38;
          }
          gl_FragColor = vec4(sky * (1.-.38*smoothstep(.35,1.3,length(v))),1.);
          #include <colorspace_fragment>
        }`,
    }));
    sky.frustumCulled = false;
    sky.renderOrder = -1;
    scene.add(sky);

    // Build one myojin-style torii. Material codes 0..3 are lacquer, dark
    // metal, gilt edges and ribbed paper. Bake the joins into one draw call.
    const parts: BufferGeometry[] = [];
    function part(g: BufferGeometry, code: number, x: number, y: number, z = 0) {
      g.translate(x, y, z);
      g.setAttribute('finish', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position!.count).fill(code), 1));
      parts.push(g);
    }
    function roof(width: number, h: number, depth: number, y: number, code: number) {
      const g = new THREE.BoxGeometry(width, h, depth, 36);
      const p = g.attributes.position!;
      for (let i = 0; i < p.count; ++i) p.setY(i, p.getY(i) + .25 * (p.getX(i) / 3.2) ** 4);
      g.computeVertexNormals();
      part(g, code, 0, y);
    }
    roof(6.55, .12, .53, 4.18, 1);
    roof(6.49, .03, .5, 4.105, 2);
    roof(6.3, .18, .42, 4.0, 0);
    roof(5.72, .075, .31, 3.88, 1);
    part(new THREE.BoxGeometry(5.1, .19, .2), 0, 0, 3.17);
    part(new THREE.BoxGeometry(.34,.62,.23), 2, 0, 3.55);
    part(new THREE.BoxGeometry(.29,.58,.25), 1, 0, 3.55);
    for (const side of [-1, 1]) {
      const pillar = new THREE.CylinderGeometry(.15,.19,3.91,16,28).rotateZ(side*.048);
      part(pillar, 0, side*1.925, 1.94);
      part(new THREE.CylinderGeometry(.225,.255,.5,16), 1, side*2.006,.235);
      part(new THREE.CylinderGeometry(.235,.235,.04,16), 2, side*1.996,.497);
      part(new THREE.CylinderGeometry(.25,.196,.14,16), 1, side*1.842,3.79);
      part(new THREE.CylinderGeometry(.20,.19,.036,16), 2, side*1.846,3.718);
      part(new THREE.BoxGeometry(.22,.08,.24), 1, side*1.58,3.30);
      const x = side*1.37;
      part(new THREE.CylinderGeometry(.015,.015,.35,6), 1, x, 2.94);
      part(new THREE.SphereGeometry(.185,16,16).scale(1,1.53,1), 3, x, 2.54);
      for (const end of [-1,1]) {
        part(new THREE.CylinderGeometry(.117,.117,.065,12), 1, x, 2.54+end*.245);
        part(new THREE.CylinderGeometry(.12,.12,.016,12), 2, x, 2.54+end*.23);
      }
      part(new THREE.CylinderGeometry(.012,.035,.21,8), 0, x, 2.16);
    }
    const geo = new THREE.InstancedBufferGeometry();
    const merged = mergeGeometries(parts);
    geo.index = merged.index;
    geo.attributes = merged.attributes;
    geo.instanceCount = 32;
    const gates = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: u, side: THREE.DoubleSide,
      vertexShader: shared + `
        attribute float finish;
        varying vec3 pt, norm;
        varying float mat, mirror, light;
        void main(){
          float row = floor(float(gl_InstanceID)/2.);
          float z = -3.75*row + mod(travel,3.75);
          mirror = mod(float(gl_InstanceID),2.);
          pt = position;
          norm = normal;
          mat = finish;
          light = .82+.33*sin(z*.86+uTime*2.) + uBeatPulse*(.2+.65*uIntensity);
          vec3 p = pt + vec3(0.,0.,z);
          if(mirror>.5){
            p.y = -p.y;
            p.x += ripple((cameraPosition.y - p.y)/max(.5,-z)) * (.17 + .13*uBass);
          }
          gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
        }`,
      fragmentShader: shared + `
        varying vec3 pt, norm;
        varying float mat, mirror, light;
        void main(){
          vec3 n = normalize(norm);
          vec3 toLamp = vec3(1.37-abs(pt.x), 2.54-pt.y, -pt.z);
          float d = length(toLamp);
          toLamp.x *= sign(pt.x);
          float lit = max(dot(n,toLamp/max(.001,d)),0.) / (.35+d*d) * light;
          float rim = pow(1.-abs(n.z),3.);
          vec3 col = uColA*(.138 + lit*.75) + fire()*(lit*.077 + rim*.088);
          if(mat>.5) col = uColBg*.55 + fire()*(.035*lit + rim*.05);
          if(mat>1.5) col = fire()*(.5 + .48*lit + .5*rim);
          if(mat>2.5){
            float ribs = .85+.15*cos(pt.y*171.);
            col = mix(uColA,fire(),.28+.72*abs(n.z))*light*ribs*(1.75-abs(n.y));
          }
          float depth = 1./gl_FragCoord.w;
          col = mix(col,horizon(),smoothstep(2.,51.,depth));
          if(mirror>.5) col = mix(col,uColBg,.46+.37*ripple(gl_FragCoord.y/uRes.y));
          gl_FragColor = vec4(col,1.);
          #include <colorspace_fragment>
        }`,
    }));
    gates.frustumCulled = false;
    scene.add(gates);

    // The first 64 sprites sit on the lamps, the rest tumble in the wind.
    const flakes = new THREE.BufferGeometry();
    flakes.setAttribute('position', new THREE.BufferAttribute(new Float32Array(644*3),3));
    const dust = new THREE.Points(flakes,new THREE.ShaderMaterial({
      uniforms: u, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending,
      vertexShader: shared + `
        varying float spin, alpha, lamp;
        void main(){
          float id = float(gl_VertexID);
          lamp = id<64. ? 1. : 0.;
          spin = hash(id)*31.+uTime*(.64+hash(id+9.));
          vec3 p;
          float size;
          if(lamp>.5){
            float z = -3.75*floor(id/4.) + mod(travel,3.75);
            p = vec3(mod(id,2.)<.5 ? -1.37 : 1.37, mod(id,4.)<2. ? 2.54 : -2.54,z+.23);
            size = 1.9;
            alpha = (.42+.24*uBeatPulse) * (p.y>0. ? 1. : .42);
          }else{
            p = vec3(12.*hash(id)-6.+.47*sin(spin),mod(5.*hash(id+21.)-uTime*.22,5.),mod(hash(id+17.)*32.+travel,32.)-32.);
            size = .03+.075*hash(id+11.)+.024*uHigh;
            alpha = (.33+.62*uHigh) * smoothstep(0.,.37,p.y);
          }
          alpha *= smoothstep(.35,1.45,-p.z)*(1.-smoothstep(3.,32.,-p.z));
          gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
          gl_PointSize = clamp(size * uRes.y * .8 / max(.25,-p.z),1.,640.);
        }`,
      fragmentShader: shared + `
        varying float spin, alpha, lamp;
        void main(){
          vec2 s = gl_PointCoord-.5;
          vec2 p = mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*s;
          float a = 1.-smoothstep(.32,.48,length(p*vec2(1.,1.6+1.2*sin(spin)*sin(spin))));
          if(lamp>.5) a = exp(-8.*length(s))*(1.-smoothstep(.4,.5,length(s)));
          gl_FragColor = vec4(lamp>.5 ? fire() : mix(uColC,uColA,.26),a*alpha);
          #include <colorspace_fragment>
        }`,
    }));
    dust.frustumCulled = false;
    scene.add(dust);
    return {
      update({ dt, t, intensity, bpm, beatPulse, bass }) {
        const bps = bpm > 60 ? bpm / 60 : 2;
        travel.value += Math.min(dt,.1) * 3.75 * bps * (.13+.56*intensity+.23*beatPulse*bass);
        camera.position.set(.36*Math.sin(t*.49), 1.28+.11*Math.sin(t*.72),0);
      },
      reset(){travel.value = 0;},
    };
  },
});
