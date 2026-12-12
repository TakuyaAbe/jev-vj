import { defineThreeScene } from '../api';

// Divide a ball into twelve pentagonal embroidery fields. Each rosette
// points towards the centres of its five neighbours, even near the poles.
export default defineThreeScene({
  id: 'temari',
  name: '手毬',
  group: 'hina',
  description: '十二の菊を刺した絹の手毬が回り、大小の毬がまわりを巡る。低音で回転が速まり、高音で金糸がきらめく。',
  short: '金糸で菊を刺した手毬が巡る。華やかなグルーヴ・ビルド',
  fov: 41,
  setup({THREE, scene, camera, uniforms}) {
    const phi = (1 + Math.sqrt(5))/2;
    const sites: import('three').Vector3[] = [];
    for (const x of [-1,1]) for (const y of [-phi,phi]) {
      sites.push(new THREE.Vector3(0,x,y).normalize(),new THREE.Vector3(x,y,0).normalize(),new THREE.Vector3(y,0,x).normalize());
    }
    const axes = sites.map(n => sites.find(v => v.dot(n) > .44 && v.dot(n)<.45)!.clone().addScaledVector(n,-1/Math.sqrt(5)).normalize());
    const params = {...uniforms, sites:{value:sites}, axes:{value:axes}};
    const maris = new THREE.InstancedMesh(new THREE.SphereGeometry(1,72,48),new THREE.ShaderMaterial({
      uniforms: params,
      vertexShader: /* glsl */ `
        varying vec3 local, normalView, posView;
        varying float id;
        void main(){
          id = float(gl_InstanceID);
          local = position;
          normalView = normalMatrix*mat3(instanceMatrix)*normal;
          vec4 p = modelViewMatrix * instanceMatrix * vec4(position,1.);
          posView = p.xyz;
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 local, normalView, posView;
        varying float id;
        uniform vec3 sites[12], axes[12], uColA, uColB, uColC, uColBg;
        uniform float uHigh, uBeatPulse, uIntensity;
        float cord(float x, float width, float aa) {
          return 1.-smoothstep(width-aa,width+aa,abs(x));
        }
        void main() {
          vec3 d = normalize(local);
          float aa = max(.0002,.65*length(fwidth(d)));
          float h = -2., second = -2.;
          int k = 0;
          for (int j=0;j<12;j++) {
            float q = dot(d,sites[j]);
            if(q>h){second=h; h=q; k=j;}
            else second = max(second,q);
          }
          vec2 uv = vec2(dot(d,axes[k]),dot(d,cross(sites[k],axes[k]))) / h;
          // Fold each pentagon into ten triangles, then wrap the yarn in
          // nested long diamonds alternating over and under the next petal.
          float a = atan(uv.y,uv.x);
          float theta = mod(a+.62831853,1.25663706)-.62831853;
          vec2 p = length(uv)*vec2(cos(theta),abs(sin(theta)));
          float kite = abs(p.x-.279)*.61+p.y;
          float sep = abs(p.x-.272)*.48+.588*p.x-.809*p.y;
          float goldBand = min(abs(kite-.181),abs(kite-.119));
          vec3 rose = mix(vec3(.67,.009,.05),uColA,.29);
          vec3 jade = mix(vec3(.015,.26,.215),uColB,.36);
          vec3 silk = mix(vec3(1.,.87,.66),uColC,.3);
          vec3 dark = uColBg*.46+vec3(.012,.005,.026);
          vec3 gold = mix(vec3(.97,.48,.066),uColC,.19);
          float variant = mod(id,3.);
          vec3 col = variant<.5?dark:(variant<1.5?rose:jade);
          vec3 primarySilk = variant<.5?rose:(variant<1.5?jade:dark);
          vec3 trim = variant<.5?jade:(variant<1.5?dark:rose);
          float edge = h-second;
          col = mix(col,trim,cord(sep,.127,aa));
          col = mix(col,silk,cord(sep-.073,.018,aa));
          col = mix(col,gold,cord(sep-.126,.007,aa));
          col = mix(col,primarySilk,cord(kite,.181,aa));
          col = mix(col,silk,cord(kite-.139,.016,aa));
          col = mix(col,trim,cord(kite,.077,aa));
          col = mix(col,silk,cord(kite,.032,aa));
          float thread = max(cord(goldBand,.0065,aa),cord(edge-.019,.0065,aa));
          thread = max(thread,cord(length(uv)-.071,.009,aa));
          thread = max(thread,cord(length(uv),.032,aa));
          col = mix(col,gold,thread);
          // Narrow filaments are filtered according to projected stitch size.
          float winding = kite<.183?kite:(sep<.13?sep:d.y);
          float fine = 1.-smoothstep(.002,.014,aa);
          float yarnLight = cos(595.*winding);
          col *= .91+.09*yarnLight*fine;
          vec3 n = normalize(normalView);
          vec3 eye = normalize(-posView);
          vec3 key = normalize(vec3(-.47,.73,.64));
          float diffuse = max(0.,dot(n,key));
          float rim = pow(max(0.,1.-dot(eye,n)),3.);
          vec2 grad = vec2(dFdx(winding),dFdy(winding));
          float sheen = pow(abs(dot(grad/max(length(grad),.00001),vec2(.64,.768))),5.);
          float halfDot = max(0.,dot(n,normalize(eye+key)));
          float glint = pow(halfDot,14.)*(.12+.58*sheen)+pow(halfDot,56.)*.35;
          vec3 light = col * (.17+.96*diffuse) + silk*glint*(.26+.52*thread);
          light += gold*thread*(.13+uHigh+.36*uBeatPulse*uIntensity);
          light += mix(uColB,silk,.4)*rim*(.5+.48*uHigh);
          light *= .55+.45*smoothstep(-.7,.4,n.y);
          light = mix(light,uColBg,.64*smoothstep(7.8,12.,-posView.z));
          gl_FragColor = vec4(light,1.);
          #include <colorspace_fragment>
        }`,
    }),13);
    maris.frustumCulled = false;
    maris.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(maris);

    const sky = new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      uniforms,depthWrite:false,
      vertexShader:`
        varying vec2 q;
        void main(){
          q = position.xy*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.);
          gl_Position = vec4(position.xy,.9999,1.);
        }`,
      fragmentShader:`
        varying vec2 q;
        uniform vec3 uColBg, uColA, uColB, uColC;
        uniform float uTime, uHigh, uBeatPulse;
        void main(){
          float r = length(q);
          vec3 col = uColBg + mix(uColA,uColB,smoothstep(-1.,1.,q.y))*.11*exp(-1.3*r*r);
          for (int i=0;i<2;i++){
            float z = float(i);
            vec2 t = q*(9.+10.*z)+vec2(.11,-.28)*uTime;
            vec2 cell = floor(t);
            vec2 seed = fract(sin(vec2(dot(cell,vec2(65.,83.)),dot(cell,vec2(17.,27.))))*378.05);
            vec2 p = fract(t)-.8*seed-.1;
            float glow = pow(.5+.5*sin(6.28*seed.x+uTime),7.);
            col += uColC * exp(-dot(p,p)*(340.-265.*z)) * glow*(.23+.43*uHigh);
          }
          gl_FragColor = vec4(col,1.);
          #include <colorspace_fragment>
        }`,
    }));
    sky.frustumCulled = false;
    sky.renderOrder = -1;
    scene.add(sky);

    const dummy = new THREE.Object3D();
    let turn = 0, swell = 0;
    return {
      update({dt,t,bass,beatPulse,intensity}) {
        swell += (beatPulse*intensity-swell)*(1-Math.exp(-12*dt));
        turn += Math.min(.1,dt)*(.16+intensity*(.33+.38*bass+.38*swell));
        camera.position.z = 6.1/Math.min(1,camera.aspect);
        dummy.position.set(.13*Math.sin(.6*t),.083*Math.cos(.71*t),0);
        dummy.rotation.set(.43*Math.sin(turn)+.22,turn,.33*Math.cos(.53*turn));
        dummy.scale.setScalar(1.48+.12*swell);
        dummy.updateMatrix();
        maris.setMatrixAt(0,dummy.matrix);
        for(let i=1;i<13;i++){
          const far = i>6;
          const a = i*Math.PI/3+turn*(far?-.35:.53);
          const r = far?4.65:3.15;
          const size = (far?.34:.51)+.17*Math.cos(i*2.7);
          dummy.position.set(r*Math.cos(a),r*Math.sin(a)*(far?.82:.72),far?-3.5+.7*Math.sin(a):1.03*Math.sin(a*2.+turn*.34));
          dummy.scale.setScalar(size*(1+.11*swell));
          dummy.rotation.set(i+.6*turn,2.3*i-turn,turn*.86);
          dummy.updateMatrix();
          maris.setMatrixAt(i,dummy.matrix);
        }
        maris.instanceMatrix.needsUpdate = true;
      },
      reset(){ turn = swell = 0; },
    };
  },
});
