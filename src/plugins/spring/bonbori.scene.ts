import { defineThreeScene, THREE } from '../api';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// A two-ink woodblock. Use the red channel as an ink mask and green for petals.
function woodblock() {
  const c = document.createElement('canvas');
  c.width = c.height = 384;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0,0,384,384);
  g.strokeStyle = '#f00';
  g.lineCap = 'round';
  function twig(x: number,y: number,cx: number,cy: number,bx: number,by: number,width: number) {
    g.beginPath();
    g.moveTo(x,y);
    g.quadraticCurveTo(cx,cy,bx,by);
    g.lineWidth = width;
    g.stroke();
  }
  twig(38,358,225,145,345,145,7);
  twig(125,267,169,128,126,58,5);
  twig(209,199,277,98,252,80,4);
  twig(72,315,214,265,277,286,5);
  for (const [x,y,r] of [[105,255,43],[153,163,35],[122,77,18],[216,199,49],[264,101,32],[314,160,22],[241,281,31],[171,286,20]] as const) {
    g.save();
    g.translate(x,y);
    g.rotate(y);
    g.scale(r,r);
    g.fillStyle = '#0f0';
    for (let i=0; i<5; i++) {
      g.rotate(2*Math.PI/5);
      g.beginPath();
      g.ellipse(.55,0,.52,.37,0,0,2*Math.PI);
      g.fill();
    }
    g.fillStyle = '#f00';
    for (let i=0; i<10; i++) {
      g.rotate(Math.PI/5);
      g.beginPath();
      g.arc(.33,0,.049,0,2*Math.PI);
      g.fill();
    }
    g.restore();
  }
  return new THREE.CanvasTexture(c);
}

export const createBonbori = (loop = false) => defineThreeScene({
  id: 'bonbori',
  name: '雪洞回廊',
  group: 'hina',
  description: '桃の枝を刷ったぼんぼりが八角の回廊をつくる。拍に合わせて灯りが奥へ走り、低音でくぐり抜ける速さが変わる。',
  short: '桃柄のぼんぼりの光をくぐる。華やかなビルド・ドロップ',
  fov: 78,
  setup({ scene, camera, uniforms }) {
    const pulse = { value: 0 }, print = { value: woodblock() };
    const shared = { ...uniforms, pulse, print };
    // Radii from the central axis of each standing lamp. The foot sits on
    // the outer octagon and the crown points in towards the passage.
    const parts: THREE.BufferGeometry[] = [];
    function add(g: THREE.BufferGeometry, finish: number) {
      g.setAttribute('finish', new THREE.BufferAttribute(new Float32Array(g.attributes.position!.count).fill(finish),1));
      parts.push(g);
    }
    function turn(profile: [number,number][], finish: number, segments = 20) {
      add(new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),segments),finish);
    }
    turn([[0,-1.48],[.49,-1.48],[.49,-1.42],[.4,-1.37],[.36,-1.28],[.13,-1.27],
      [.094,-1.17],[.05,-1.1],[.05,-.89],[.12,-.84],[.12,-.79],[.3,-.74],[.3,-.65],[0,-.65]],0);
    turn([[0,.64],[.34,.64],[.34,.71],[.18,.76],[.12,.76],[.074,.84],[0,.84]],0);
    turn([[.303,-.73],[.303,-.70]],1);
    turn([[.344,.66],[.344,.69]],1);
    turn([[.488,-1.429],[.488,-1.407]],1);
    turn([[0,.82],[.09,.88],[0,.99]],1,8);
    const shade: [number,number][] = [];
    for (let i=0; i<=16; i++) {
      const a = (i/16-.5)*2.37;
      shade.push([.657*Math.cos(a),.755*Math.sin(a)]);
    }
    turn(shade,2,32);
    add(new THREE.BoxGeometry(3.04,.14,.22).translate(0,-1.54,0),0);
    add(new THREE.BoxGeometry(3.04,.023,.24).translate(0,-1.54,0),1);
    const colors = /* glsl */ `
      uniform vec3 uColA, uColB, uColC, uColBg;
      uniform float uTime, uHigh, uIntensity, uBarPhase, pulse;
      vec3 ivory(){ return mix(vec3(1.,.68,.32),uColC,.18); }
      vec3 pink(){ return mix(vec3(1.,.066,.162),uColA,.22); }
      vec3 haze(){ return uColBg + pink()*.083; }
      float power(float depth){
        float wave = pow(.5+.5*cos(6.283*uBarPhase-.64*depth),6.);
        return .74+uIntensity*(.35+.82*wave)+.68*pulse+.17*uHigh;
      }
    `;
    const rows = 12, sides = 8, spacing = 3.65, twist = .174;
    const lamps = new THREE.InstancedMesh(mergeGeometries(parts),new THREE.ShaderMaterial({
      uniforms: shared, side: THREE.DoubleSide,
      vertexShader: `
        attribute float finish;
        varying float kind, tint;
        varying vec3 pt, vWorld, n;
        void main(){
          pt = position;
          kind = finish;
          tint = mod(float(gl_InstanceID),2.);
          n = mat3(instanceMatrix)*normal;
          vWorld = (instanceMatrix*vec4(pt,1.)).xyz;
          gl_Position = projectionMatrix*viewMatrix*vec4(vWorld,1.);
        }
      `,
      fragmentShader: colors + `
        uniform sampler2D print;
        varying float kind, tint;
        varying vec3 pt, vWorld, n;
        void main(){
          vec3 normalDir = normalize(n);
          vec3 eye = normalize(cameraPosition-vWorld);
          vec3 ref = reflect(-eye,normalDir);
          float highlight = pow(max(0.,1.-abs(ref.y-.5)),12.) + .28*pow(abs(ref.z),5.);
          float d = -vWorld.z;
          vec3 color = uColBg*.33 + ivory()*(.012+highlight*.35);
          if(kind>.5) color = ivory()*(.28+highlight);
          if(kind>1.5){
            float face = abs(dot(normalDir,eye));
            vec2 ink = texture2D(print,pt.xy*vec2(.72,.67)+.5).rg;
            float a = atan(pt.z,pt.x);
            float vertical = abs(sin(8.*a));
            float rib = smoothstep(.07,.145+min(.2,fwidth(vertical)),vertical);
            float paper = .92+.08*sin(174.*pt.y);
            vec3 light = mix(ivory(),pink(),.15+.52*tint);
            light = mix(light, pink()*.39, ink.g);
            light = mix(light, uColBg, .92*ink.r);
            color = (light*(.36+.85*face)+ivory()*.48*pow(face,5.))*power(d);
            color *= mix(.06,1.,rib)*paper*(1.-.6*pt.y*pt.y);
          }
          color = mix(color,haze(),smoothstep(5.,39.,d));
          gl_FragColor = vec4(color,1.);
          #include <colorspace_fragment>
        }
      `,
    }),sides*rows);
    const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.8,4.8),new THREE.ShaderMaterial({
      uniforms: shared, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 v;
        varying float depth;
        void main(){
          vec4 center = viewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
          depth = -center.z;
          v = uv-.5;
          gl_Position = projectionMatrix*(center+vec4(position.xy,.68,0.));
        }
      `,
      fragmentShader: colors + `
        varying vec2 v;
        varying float depth;
        void main(){
          float r = length(v);
          float bloom = exp(-9.*r)*(1.-smoothstep(.33,.5,r));
          float fade = smoothstep(.8,2.,depth)*(1.-smoothstep(5.,30.,depth));
          gl_FragColor = vec4(mix(pink(),ivory(),.48),bloom*fade*power(depth)*.58);
        }
      `,
    }),sides*rows);
    glow.instanceMatrix = lamps.instanceMatrix;
    lamps.frustumCulled = glow.frustumCulled = false;
    scene.add(lamps,glow);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(2,2), new THREE.ShaderMaterial({
      uniforms: shared, depthWrite: false,
      vertexShader: `
        varying vec2 v;
        void main(){
          v = position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
          gl_Position = vec4(position.xy,.9999,1.);
        }
      `,
      fragmentShader: colors + `
        varying vec2 v;
        void main(){
          float d = length(v);
          vec3 color = uColBg*.48 + pink()*.07*exp(-3.*d);
          color += ivory()*(.75+.3*pulse)*exp(-26.*d);
          gl_FragColor = vec4(color,1.);
          #include <colorspace_fragment>
        }
      `,
    }));
    sky.frustumCulled = false;
    sky.renderOrder = -1;
    scene.add(sky);
    const m = new THREE.Matrix4();
    let progress = 0, spin = 0;
    return {
      update({ dt, t, intensity, bass, beatPulse, bpm, beat, beatPhase }) {
        const hit = intensity*(.75*beatPulse+.47*bass);
        const phase = ((beat+beatPhase)%16)/16;
        if (loop) {
          // A seekable preview travels twelve rows in sixteen beats. Compensate
          // their twist with a half-turn, keeping the alternating inks aligned.
          pulse.value = hit;
          progress = phase*12 + (.046+.067*bass)*Math.sin(beatPhase*2*Math.PI);
          spin = phase*(Math.PI-12*twist);
        } else {
          pulse.value += (hit-pulse.value)*(1-Math.exp(-12*dt));
          progress += dt*(bpm>60 ? bpm/60 : 2)*(.14+.52*intensity+.33*pulse.value);
          spin += dt*(.036+.15*intensity);
        }
        for (let i=0; i<rows; i++) {
          const row = Math.floor(progress)+i;
          const z = (progress-row)*spacing;
          for (let j=0; j<sides; j++) {
            const a = spin + row*twist + j*Math.PI/4;
            m.makeRotationZ(a).setPosition(2.1*Math.sin(a),-2.1*Math.cos(a),z);
            lamps.setMatrixAt(i*sides+j,m);
          }
        }
        lamps.instanceMatrix.needsUpdate = true;
        camera.position.set(.32*Math.cos(loop?phase*2*Math.PI:.33*t),.28*Math.sin(loop?phase*2*Math.PI:.45*t),0);
        camera.lookAt(0,0,-21);
      },
      reset() { progress = spin = pulse.value = 0; },
    };
  },
});

export default createBonbori();
