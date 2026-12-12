import { defineThreeScene } from '../api';

type Point = [number, number];

// Cut a pair of dolls out of the same set of coloured papers. The sleeves
// hinge around the shoulders, and the whole sheet folds down its centre.
export default defineThreeScene({
  id: 'fold', name: '折り雛', group: 'press',
  description: '二人の雛を色紙の円と三角で組み立てる。低音で袖が開き、高音で扇のひだがきらめく。',
  short: '色面から起き上がる折り雛。軽快なビルド・安定進行',
  fov: 22,
  setup({ THREE, scene, camera, uniforms }) {
    const black = 0x161624, paper = 0xffefd1, red = 0xeb392a, mint = 0x80ceaa;
    const gold = 0xf3af31, teal = 0x00686c, pink = 0xff8c99, wine = 0x981837;
    const pos: number[] = [], inks: number[] = [], hinges: number[] = [];
    let cx = 0;
    // Ordered convex paper outlines. Separate vertices at creases keep a
    // crisp lighting discontinuity even where two colours match.
    function cut(ink: number, z: number, points: Point[], hinge = 0) {
      // Split faces that straddle the vertical fold, including the discs.
      if (cx && points.some(p => p[0]<0) && points.some(p => p[0]>0)) {
        for (const side of [-1,1]) {
          const half: Point[] = [];
          for (let i=0; i<points.length; ++i) {
            const [x,y] = points[i]!;
            const [u,v] = points[(i+1)%points.length]!;
            if (x*side>=0) half.push([x,y]);
            if (x*u<0) half.push([0,y+(v-y)*x/(x-u)]);
          }
          cut(ink,z,half,hinge);
        }
        return;
      }
      const rgb = new THREE.Color(ink);
      for (let i = 2; i < points.length; i++) {
        for (const j of [0,i-1,i]) {
          const [x,y] = points[j]!;
          pos.push(cx+x, y, z);
          inks.push(rgb.r,rgb.g,rgb.b);
          hinges.push(cx,hinge);
        }
      }
    }
    function rect(ink: number,z: number,x: number,y: number,w: number,h: number) {
      cut(ink,z,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]);
    }
    function disk(ink: number,z: number,x: number,y: number,r: number,sy = 1) {
      const pts: Point[] = [];
      for (let i=0; i<64; i++) {
        const a = i*Math.PI/32;
        pts.push([x+r*Math.cos(a), y+sy*r*Math.sin(a)]);
      }
      cut(ink,z,pts);
    }
    // Inverted fields on the two halves of the spread.
    rect(gold,-.06,-50,-32,50,64);
    rect(mint,-.06,0,-32,50,64);
    disk(paper,0,0,.56,3.91);
    for (const s of [-1,1]) {
      for (let r=0; r<3; r++) {
        const x = (6.12 + r*.5)*s;
        rect(black,.03,x-.026,-3.5,.052,7);
        disk(r===1 ? red : paper,.04,x,2.42*s-r*.81,.21);
      }
      const bride = s>0, robe = bride ? red : teal;
      cx = s*2.74;
      for (const d of [-1,1]) {
        cut(black,.38,[[d*.61,.64],[d*2.52,-1.57],[d*2.52,-3.09],[0,-3.09]],d);
        cut(robe,.41,[[d*.61,.59],[d*2.52,-1.7],[d*2.52,-2.77],[0,-2.77]],d);
        cut(bride ? pink : mint,.44,[[d*.61,.59],[d*2.52,-1.7],[d*.61,-2.7]],d);
        cut(paper,.47,[[d*.63,.5],[d*2.26,-1.55],[d*.63,-1.17]],d);
      }
      cut(bride ? wine : black,.52,[[0,1.23],[2.32,-3.09],[-2.32,-3.09]]);
      cut(robe,.58,[[0,1.23],[2.11,-2.7],[-2.11,-2.7]]);
      cut(gold,.61,[[0,1.23],[1.63,-1.86],[-1.63,-1.86]]);
      cut(paper,.64,[[-.71,.38],[0,.97],[.71,.38],[0,-.96]]);
      cut(bride ? wine : teal,.66,[[-.66,.51],[0,1.23],[.66,.51],[0,-.49]]);
      // Hair, fringe and a full circular face.
      disk(black,.75,0,1.38,1.15);
      if (bride) rect(black,.76,-1.15,.07,2.3,1.31);
      disk(paper,.81,0,1.25,.89);
      cut(black,.83,[[-.87,1.99],[0,2.32],[.87,1.99],[0,1.74]]);
      for (const d of [-1,1]) {
        disk(bride ? pink : gold,.84,d*.57,1.01,.137);
        cut(black,.88,[[d*.14,1.28],[d*.57,1.35],[d*.45,1.24],[d*.22,1.24]]);
      }
      cut(red,.9,[[-.13,.84],[0,.9],[.13,.84],[0,.765]]);
      if (bride) {
        rect(gold,.91,-.71,2.17,1.42,.125);
        for (let j=-2;j<=2;j++) {
          const y = 2.99-.25*Math.abs(j);
          rect(black,.86,j*.33-.04,2.23,.08,y-2.23);
          disk(j%2 ? paper : red,.9,j*.33,y,.178);
          disk(gold,.95,j*.33,y,.074);
        }
        // Folded fan. The outermost end of each pleat has a different depth.
        for (let j=0;j<20;j++) {
          const ray = (i: number): Point => {
            const a = (i-10)*.125;
            const radius = 1.53-.038*(i%2);
            return [Math.sin(a)*radius,Math.cos(a)*radius-1.98];
          };
          cut(j%2 ? paper : gold,1,[[0,-1.98],ray(j),ray(j+1)],2);
        }
        disk(black,1.08,0,-1.98,.105);
      } else {
        cut(black,.91,[[-.69,2.19],[-.46,3.44],[.38,3.44],[.69,2.19]]);
        rect(teal,.93,-.74,2.2,1.48,.19);
        cut(gold,1,[[-.21,-.32],[.18,-.32],[.1,-2.06],[-.11,-2.06]]);
        cut(paper,1.01,[[-.21,-.32],[-.03,-.32],[-.03,-2.06],[-.11,-2.06]]);
      }
      cx = 0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('ink',new THREE.Float32BufferAttribute(inks,3));
    geo.setAttribute('hinge',new THREE.Float32BufferAttribute(hinges,2));
    const clock = { value: 0 }, pulse = { value: 0 };
    const art = new THREE.Mesh(geo,new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { ...uniforms, clock, pulse },
      vertexShader: /* glsl */ `
        attribute vec3 ink;
        attribute vec2 hinge;
        uniform float clock, pulse, uIntensity, uHigh;
        varying vec3 colour, sheet;
        void main() {
          vec3 p = position;
          colour = ink;
          float c = hinge.x;
          if (c != 0.) {
            float tilt = .09+.48*pow(.5+.5*sin(clock+sign(c)*.41),4.);
            float a = tilt*(.5+uIntensity)+.18*pulse;
            if (abs(hinge.y)==1.) {
              float b = .24+.33*sin(clock*2.+sign(c))+.8*pulse;
              float x = p.x-c-.57*hinge.y;
              p.z -= abs(x)*(.16+.1*sin(b));
              p.x -= x*(1.-cos(b));
            }
            if (hinge.y==2.) {
              p.x = c+(p.x-c)*(.82+.18*cos(clock*2.)+.13*pulse);
              p.y += (p.y+1.98)*.13*pulse;
              colour *= 1.+uHigh*.5*sin(p.x*8.+clock);
            }
            float dx = p.x-c;
            p.x = c+dx*cos(a);
            p.z += abs(dx)*sin(a)+.29;
          }
          sheet = p;
          gl_Position = projectionMatrix*viewMatrix*vec4(p,1.);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 colour, sheet;
        uniform vec3 uColA, uColB;
        void main() {
          vec3 n = normalize(cross(dFdx(sheet),dFdy(sheet)));
          float light = .62+.45*dot(n,normalize(vec3(-.78,.6,1.)));
          vec3 tint = mix(uColA,uColB,smoothstep(-4.,4.,sheet.x));
          vec3 col = colour*light*(.93+.21*tint);
          // Contact and cast shadows on the ground below the reverse folds.
          if (sheet.z<.1) {
            vec2 p = vec2(abs(sheet.x-.16)-2.74,sheet.y+.21);
            float d = min(length(p-vec2(0.,1.38))-1.17,
              max(max(.84*abs(p.x)+.5*p.y-.81,-p.y-3.1),abs(p.x)-2.54));
            col *= .59+.41*smoothstep(-.05,.17,d);
          }
          gl_FragColor = vec4(col,1.);
          #include <colorspace_fragment>
        }
      `,
    }));
    scene.add(art);
    return {
      update({ dt, beatPulse, bass, bpm, intensity }) {
        clock.value += dt*(bpm > 60 ? bpm/60 : 2)*(.48+.4*intensity);
        pulse.value += (intensity*(.58*beatPulse+.42*bass)-pulse.value)*(1-Math.exp(-14*dt));
        camera.position.set(.93*Math.sin(clock.value),.65*Math.cos(clock.value*.71),
          22/Math.min(1,camera.aspect/1.42));
        camera.lookAt(0,0,0);
      },
      reset() { clock.value = pulse.value = 0; },
    };
  },
});
