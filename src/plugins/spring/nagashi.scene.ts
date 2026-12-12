import { defineThreeScene } from '../api';

// One paper tableau, an instanced layer of petals, and water in the same
// coordinate system as the hull so the wake stays attached as it turns.
export default defineThreeScene({
  id: 'nagashi',
  name: '流し雛',
  group: 'hina',
  description: '菰の舟に乗ったふたりの紙雛が月明かりの川を流れる。低音で舟が揺れ、拍に合わせて波紋が広がる。',
  short: '月夜の流し雛と桃の花びら。静かなイントロ・ブレイク',
  fov: 36,
  setup({ THREE, scene, camera, uniforms }) {
    const tau = 2 * Math.PI;
    const flow = { value: 0 }, yaw = { value: 0 }, pulse = { value: 0 };
    const u = { ...uniforms, flow, yaw, pulse };
    const shared = /* glsl */ `
      uniform float flow, yaw, pulse, uHigh, uIntensity, uTime;
      uniform vec3 uColA, uColB, uColC, uColBg;
      vec3 flower(){ return mix(vec3(.98,.12,.27),uColA,.26); }
      vec3 cream(){ return mix(vec3(1.,.88,.66),uColC,.21); }
      vec3 gold(){ return mix(vec3(.97,.55,.095),uColB,.18); }
      float hash(vec2 p){
        vec3 q = fract(p.xyx * vec3(.1031,.103,.0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
    `;
    const river = new THREE.Mesh(new THREE.PlaneGeometry(90,90).rotateX(-Math.PI/2), new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `
        varying vec2 p;
        void main(){
          p = position.xz;
          gl_Position = projectionMatrix * viewMatrix * vec4(position,1.);
        }`,
      fragmentShader: shared + `
        varying vec2 p;
        void main(){
          vec2 a = mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*p;
          float r = length(a*vec2(.48,.74));
          vec2 q = p - vec2(.52,.21)*flow;
          float wave = sin(q.y*11.+sin(3.*q.x))*.33 + sin(q.x+24.*q.y)*.21;
          wave += .16*sin(q.x*1.3+q.y*45.+wave*4.+2.*flow);
          float wake = r*24. - flow*5. + wave*.64;
          float ripples = pow(.5+.5*cos(wake),9.) * smoothstep(.84,1.15,r) * exp(-1.6*abs(r-1.));
          vec3 jade = mix(vec3(.017,.075,.102),uColB*.084,.4);
          vec3 col = mix(jade,uColBg,.33+.3*cos(wave+q.x+sin(q.y)));
          float beam = exp(-1.5*abs(p.x + wave*.82 + 2.5+.21*p.y));
          col += cream() * beam*(.11+pow(.5+.5*sin(q.y*43.+wave*9.),10.)*(.67+uHigh));
          col += jade * (.4+.4*cos(wave*6.+p.y*3.));
          col += mix(gold(),cream(),.5) * ripples*(.32+pulse*.72);
          col *= .22+.78*smoothstep(.78,1.08,r+.037*wave);
          col *= 1.-.72*smoothstep(3.,9.,length(p));
          gl_FragColor = vec4(col,1.);
          #include <colorspace_fragment>
        }`,
    }));
    scene.add(river);

    // Shallow oval straw basket. Three strands twist together along its lip.
    type P = [number, number, number];
    const xyz: number[] = [], material: number[] = [];
    function face(m: number, a: P, b: P, c: P, d?: P) {
      xyz.push(...a,...b,...c);
      material.push(m,m,m);
      if (d) face(m,a,c,d);
    }
    function straw(a: number, b: number, strand: number): P {
      const phase = 33*a+strand*tau/3;
      const r = 1+.028*Math.cos(phase)+.032*Math.cos(b);
      return [2.07*r*Math.cos(a),.28+.043*Math.sin(phase)+.055*Math.sin(b),1.35*r*Math.sin(a)];
    }
    for (let i=0; i<330; i++) {
      const a = i*tau/330, z = (i+1)*tau/330;
      const side = (t: number,r: number,h: number): P => [2.07*r*Math.cos(t),h,1.35*r*Math.sin(t)];
      face(1,side(a,1,.28),side(z,1,.28),side(z,.86,.018),side(a,.86,.018));
      face(1,[0,.11,0],side(a,.96,.11),side(z,.96,.11));
      for (let s=0;s<3;s++) for (let j=0;j<6;j++) {
        const b = j*tau/6, c = (j+1)*tau/6;
        face(2,straw(a,b,s),straw(z,b,s),straw(z,c,s),straw(a,c,s));
      }
    }
    for (const s of [-1,1]) {
      const x = s*.84;
      function panel(m: number, ...points: P[]) {
        const p = points.map(([a,b,c]): P => [x+a,b,c-.13]);
        face(m,p[0]!,p[1]!,p[2]!,p[3]);
      }
      const robe = s===1 ? 3 : 4;
      for (const side of [-1,1]) {
        const h: P = [0,1.24,0], fold: P = [.44*side,.44,.46];
        panel(5,h,[.88*side,.21,.79],[0,.2,.99]);
        panel(robe,h,[.9*side,.27,.64],[0,.25,.89]);
        panel(robe,[.32*side,1.08,0],[.99*side,.33,-.32],[.87*side,.23,.75],fold);
        panel(robe,h,[.32*side,1.08,0],fold);
        panel(robe,h,[.58*side,.27,-.72],[.99*side,.33,-.32],[.32*side,1.08,0]);
        panel(5,[.38*side,1.1,.015],[.25*side,1.23,0],[-.08*side,.88,.4],[0,.76,.48]);
        panel(robe,[.38*side,1.10,.04],[.83*side,.35,.68],[.15*side,.52,.62],[-.08*side,.8,.47]);
        // Face is angled up towards the viewer, with wrapped side locks.
        panel(0,[0,1.23,.31],[.32*side,1.32,.18],[.32*side,1.77,-.01],[0,1.89,.07]);
        panel(6,[0,1.79,.13],[.35*side,1.60,.14],[.4*side,1.83,-.17],[0,1.99,-.2]);
        panel(6,[.28*side,1.7,.12],[.39*side,1.82,-.18],[.43*side,s===1?.80:1.28,-.32],[.30*side,1.32,.20]);
        panel(6,[.07*side,1.53,.23],[.19*side,1.55,.20],[.13*side,1.527,.23]);
        panel(3,[0,1.415,.29],[.054*side,1.416,.28],[0,1.395,.3]);
      }
      if (s===1) {
        // A pleated cypress fan and a zig-zag gilt crown.
        for(let i=0;i<14;i++){
          const rim = (k:number):P => [.5*Math.sin((k-7)*.16),.54+.5*Math.cos((k-7)*.16),.59+.041*(k%2)];
          panel(i%2?2:5,[0,.49,.73],rim(i),rim(i+1));
        }
        for(let i=-2;i<=2;i++){
          panel(2,[i*.113-.074,1.84,.06],[i*.143,2.15-.05*Math.abs(i),-.10],[i*.113+.074,1.84,.06]);
        }
      } else {
        panel(6,[-.19,1.86,-.11],[-.14,2.28,-.24],[.13,2.31,-.24],[.20,1.86,-.11]);
        panel(2,[-.20,1.88,-.04],[-.20,1.92,-.07],[.20,1.92,-.07],[.20,1.88,-.04]);
        panel(2,[-.1,.51,.73],[-.033,1.15,.45],[.105,1.15,.45],[.034,.51,.73]);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('paper',new THREE.Float32BufferAttribute(material,1));
    geo.computeVertexNormals();
    const boat = new THREE.Mesh(geo,new THREE.ShaderMaterial({
      side:THREE.DoubleSide, uniforms:u,
      vertexShader:`
        attribute float paper;
        varying float kind;
        varying vec3 n, p;
        void main(){
          kind = paper;
          p = position;
          n = normalMatrix * normal;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader:shared+`
        varying vec3 n, p;
        varying float kind;
        void main(){
          vec3 col = cream();
          if(kind>.5) {
            vec2 st = p.xz * vec2(57.,101.);
            float reed = sin(st.x+sin(st.y)) * sin(st.y);
            col = gold()*(.36+.14*reed);
          }
          if(kind>1.5) col = gold() * (.88+.12*cos(75.*(p.x+p.z)));
          if(kind>2.5) {
            col = kind<3.5 ? flower() : mix(vec3(.03,.062,.23),uColB,.22);
            vec2 uv = fract(vec2(p.x,p.y-p.z)*6.)-.5;
            float petal = .2+.055*cos(5.*atan(uv.y,uv.x));
            float crest = abs(length(uv)-petal);
            col = mix(col,gold(),.68*(1.-smoothstep(.01,.055,crest)));
          }
          if(kind>4.5) col = cream();
          if(kind>5.5) col = uColBg*.36 + vec3(.006);
          vec3 l = normalize(vec3(-.6,.7,.62));
          col *= .53+.57*abs(dot(normalize(n),l));
          col += gold() * .023*hash(floor(p.xy*500.));
          gl_FragColor = vec4(col,1.);
          #include <colorspace_fragment>
        }`,
    }));
    scene.add(boat);

    const petals = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
      uniforms:u,side:THREE.DoubleSide,
      vertexShader:shared+`
        varying vec2 v;
        varying float dye;
        void main(){
          float i = float(gl_InstanceID);
          float seed = hash(vec2(i,4.));
          dye = hash(vec2(i,2.));
          float a = seed*28.+flow*(dye-.5);
          v = position.xy;
          vec2 p = vec2(seed*16.,dye*16.)+vec2(.52,.21)*flow+vec2(.17*sin(a),.15*cos(a));
          p = mod(p,16.)-8.;
          p += mat2(cos(a),sin(a),-sin(a),cos(a))*v*vec2(.13,.21)*(.5+seed);
          gl_Position = projectionMatrix*viewMatrix*vec4(p.x,.012,p.y,1.);
        }`,
      fragmentShader:shared+`
        varying vec2 v;
        varying float dye;
        void main(){
          if(length(v*vec2(1.+.5*v.y,1.))>.47) discard;
          gl_FragColor = vec4(mix(flower(),cream(),.42+.36*dye+.19*v.y),1.);
          #include <colorspace_fragment>
        }`,
    }),400);
    petals.frustumCulled = false;
    scene.add(petals);
    return {
      update({dt,t,bass,beatPulse,intensity}) {
        pulse.value += (beatPulse*intensity-pulse.value)*(1-Math.exp(-11*dt));
        flow.value += Math.min(.1,dt)*(.53+intensity*(.92+.6*bass));
        yaw.value = .34*Math.sin(flow.value*.47)-.11;
        boat.rotation.set(.038*Math.sin(t*1.3),yaw.value,.037*Math.sin(t*1.6)+pulse.value*.045);
        boat.position.y = .019*Math.cos(t*1.82)+pulse.value*.042;
        const distance = 7.55/Math.min(1,camera.aspect*.96);
        camera.position.set(.52*Math.cos(t*.27),distance*.66,distance*.76);
        camera.lookAt(.28*Math.sin(flow.value*.41),.64,0);
      },
      reset(){ flow.value = pulse.value = 0; },
    };
  },
});
