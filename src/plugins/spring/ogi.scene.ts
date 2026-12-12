import { defineThreeScene, THREE } from '../api';

// Three ink separations. The print is made on the flat sheet, before pleating.
function print() {
  const sheet = document.createElement('canvas');
  sheet.width = 1024;
  sheet.height = 512;
  const c = sheet.getContext('2d')!;
  const gold = '#f00', branch = '#0f0', flower = '#00f';
  c.fillStyle = '#000';
  c.fillRect(0, 0, 1024, 512);
  function dot(x: number, y: number, r: number, fill: string) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI*2);
    c.fillStyle = fill;
    c.fill();
  }
  dot(348, 193, 115, flower);
  c.strokeStyle = gold;
  c.lineWidth = 1.7;
  c.lineCap = 'round';
  for (let row = 0; row < 8; row++) {
    for (let x = 32*(row%2); x < 1056; x += 64) {
      const y = 326 + row*24 + 41*Math.sin(x*.007);
      dot(x, y, 32, '#000');
      for (let r = 8; r <= 32; r += 6) {
        c.beginPath();
        c.arc(x, y, r, Math.PI, 2*Math.PI);
        c.stroke();
      }
    }
  }
  for (const [x,y,w] of [[73,208,245],[175,219,203],[238,230,256],[506,109,135],[696,234,226]] as const) {
    c.fillStyle = gold;
    c.fillRect(x, y, w, 5);
  }
  c.strokeStyle = branch;
  for (const [x,y,a,b,u,v,w] of [
    [994,376,744,186,430,159,13],[726,243,672,135,573,55,8],
    [702,237,613,254,531,302,5],[623,193,539,92,465,94,4],
    [879,293,755,134,780,54,7],[796,172,778,135,706,114,4],
  ] as const) {
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x,y);
    c.quadraticCurveTo(a,b,u,v);
    c.stroke();
  }
  for (const [x,y,r] of [
    [447,152,41],[506,170,24],[500,104,18],[596,83,42],[547,72,14],
    [642,152,23],[662,223,48],[597,199,22],[556,283,35],[514,302,13],
    [680,302,12],[738,138,28],[801,207,53],[763,265,24],[856,276,18],
    [246,221,20],[194,173,13],[347,107,12],[393,249,16],
  ] as const) {
    for (let i=0; i<5; i++) {
      const a = x + r*.54*Math.sin(i*Math.PI*.4+x);
      const b = y + r*.54*Math.cos(i*Math.PI*.4+x);
      dot(a,b,r*.46,gold);
      dot(a,b,r*.39,x%2 ? flower : '#000');
    }
    dot(x,y,.22*r,gold);
    for (let i=0; i<10; i++) dot(x+.31*r*Math.sin(i*.628),y+.31*r*Math.cos(i*.628),2,gold);
  }
  return new THREE.CanvasTexture(sheet);
}

export default defineThreeScene({
  id: 'ogi', name: '扇の舞', group: 'hina',
  description: '桃の枝と青海波を刷った五本の扇が、低音に合わせて開いては重なる。金の縁を高音の光が走る。',
  short: '桃花の扇が開閉し金箔が光る。華やかなビルド・ドロップ',
  fov: 43,
  setup({ scene, camera, uniforms }) {
    // Encode the opening direction, radius and offset across each bamboo rib.
    const points: number[] = [], kinds: number[] = [], faces: number[] = [];
    function strip(u: number, v: number, r: number, s: number, w: number, kind: number) {
      const i = kinds.length;
      points.push(u,r,-w, v,r,w, v,s,w, u,s,-w);
      kinds.push(kind,kind,kind,kind);
      faces.push(i,i+1,i+2, i,i+2,i+3);
    }
    const folds = 48;
    for (let j = 0; j <= folds; j++) {
      const u = j / folds;
      if (j < folds) strip(u,(j+1)/folds,.405,1,0,0);
      if (j%2 === 0) strip(u,u,-.034, j===0 || j===folds ? 1.009 : .412, j===0 || j===folds ? .011 : .006, 1);
    }
    strip(.5,.5,-.045,.045,.045,2);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points,3));
    geometry.setAttribute('kind', new THREE.Float32BufferAttribute(kinds,1));
    const span = new THREE.InstancedBufferAttribute(new Float32Array(5),1);
    geometry.setAttribute('span',span);
    geometry.setIndex(faces);
    const phase = { value: 0 };
    const fans = new THREE.InstancedMesh(geometry, new THREE.ShaderMaterial({
      uniforms: { ...uniforms, phase, paper: { value: print() } },
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        attribute float kind, span;
        varying vec3 param, world;
        varying float materialId, fan;
        void main(){
          float a = span * (position.x - .5);
          vec2 dir = vec2(sin(a),cos(a));
          float depth = -.5 * (1.-cos(48.*3.14159265*position.x))
                        * sqrt(max(0.,9.61-span*span)) / 48.;
          vec3 p = vec3(dir * position.y + dir.yx * vec2(1.,-1.) * position.z,
                        depth * position.y + .004*kind*kind);
          world = (instanceMatrix * vec4(p,1.)).xyz;
          param = position;
          materialId = kind;
          fan = float(gl_InstanceID);
          gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D paper;
        uniform vec3 uColA, uColB, uColC, uColBg;
        uniform float phase, uHigh, uBeatPulse;
        varying vec3 param, world;
        varying float materialId, fan;
        void main(){
          float r = param.y;
          float a = (param.x-.5)*2.69;
          vec2 uv = vec2(.5+.5*r*sin(a),r*cos(a));
          vec3 plate = texture2D(paper,uv).rgb;
          vec3 n = normalize(cross(dFdx(world),dFdy(world)));
          float light = abs(dot(n,normalize(vec3(.57*sin(phase),.47,1.))));
          float gloss = pow(max(0.,cos(3.*world.x+world.y-phase*3.)),9.);
          vec3 gold = mix(vec3(1.,.54,.12),uColC,.23)*(.69+gloss*(.7+uHigh)+uBeatPulse*.19);
          vec3 rose = mix(vec3(.87,.045,.105),uColA,.34);
          vec3 cream = mix(vec3(1.,.85,.63),uColC,.34);
          vec3 ground = fan<.5 ? cream : fan<2.5 ? rose : mix(vec3(.11,.47,.32),uColB,.32);
          vec3 col = mix(ground,gold,plate.r);
          col = mix(col,uColBg+.012,plate.g);
          col = mix(col,fan<.5?rose:cream,plate.b);
          float border = min(abs(r-.965),abs(r-.443));
          if(r>.98 || r<.423 || border<.004) col = gold;
          if(materialId>.5) {
            col = gold*(.42+.45*cos(210.*param.z));
            if(abs(param.z)>.008) col = uColBg;
          }
          if(materialId>1.5) {
            float d = length(param.yz);
            if(d>.043) discard;
            col = (d<.011 || (d>.027 && d<.033)) ? uColBg : gold;
          }
          col *= (.37+.69*light)*(fan<.5?1.:.76);
          gl_FragColor = vec4(col,1.);
          #include <colorspace_fragment>
        }
      `,
    }), 5);
    fans.frustumCulled = false;
    scene.add(fans);
    const transform = new THREE.Object3D();
    let lift = 0;
    return {
      update({ dt, bpm, bass, beatPulse, intensity }) {
        phase.value += dt * (bpm>60 ? bpm/60 : 2) * (.38+.45*intensity);
        lift += ((bass*.57+beatPulse*.43)*intensity-lift)*(1-Math.exp(-11*dt));
        camera.position.z = 6 / Math.min(1, camera.aspect/1.44);
        for (let i=0; i<5; i++) {
          const side = i%2 ? -1 : 1;
          const top = i < 3;
          const t = phase.value + (i===0 ? 0 : top ? 2.4 : 4.2) + side*.28;
          const open = 1 - (.42+.42*intensity) * (.5-.5*Math.cos(t))**3;
          span.setX(i, Math.min(3, .3+2.3*open+.42*lift));
          if (i===0) {
            transform.position.set(.28*Math.sin(t),-1.58+.11*Math.sin(2*t),0);
            transform.rotation.set(.13*Math.cos(t),.22*Math.sin(t),.26*Math.sin(t*.76));
            transform.scale.setScalar(3.42+.22*lift);
          } else {
            transform.position.set(side*Math.min(4.2,2.36*camera.aspect+.27),top ? 2.61 : -2.49,top ? -2.6 : -1.1);
            transform.rotation.set(.13*Math.sin(t),.19*side,(top?Math.PI:-.01)+side*(top?-1:1)*(.74+.35*Math.sin(t)));
            transform.scale.setScalar(top ? 3.57 : 2.96);
          }
          transform.updateMatrix();
          fans.setMatrixAt(i,transform.matrix);
        }
        span.needsUpdate = fans.instanceMatrix.needsUpdate = true;
      },
      reset() { lift = phase.value = 0; },
    };
  },
});
