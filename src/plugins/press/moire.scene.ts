import { defineThreeScene } from '../api';

// The optical screen wraps two rounded, swept typeforms. The nearest point
// on their centreline gives both the silhouette and the surface normal.
const screen = /* glsl */ `
  uniform vec3 uColA, uColB, uColC, uColBg;
  uniform float uHigh, uIntensity, phase, attack;
  uniform vec2 uRes;

  // Low-pass the grid before the line spacing falls below two pixels.
  float ruling(float cycles) {
    float width = fwidth(cycles);
    float stripe = .5+.5*cos(6.2831853*cycles);
    return mix(stripe*stripe, .375, smoothstep(.22,.5,width));
  }

  vec2 zero(vec2 p) {
    vec2 v = p-vec2(0.,clamp(p.y,-.205,.205));
    return v-.47*v/max(length(v),.0001);
  }
  vec2 three(vec2 p) {
    // The left quadrant is open between the round terminal and the waist.
    float side = sign(p.y);
    p.y = abs(p.y);
    vec2 v = (p-vec2(.005,.333))*vec2(.73,1.);
    vec2 n = v/max(length(v),.0001);
    if (v.x<0. && n.y<.44) {
      vec2 cap = (v-.333*vec2(-.898,.44))*vec2(1./.73,1.);
      vec2 waist = (v+vec2(0.,.333))*vec2(1./.73,1.);
      return (dot(cap,cap)<dot(waist,waist) ? cap : waist)*vec2(1.,side);
    }
    return (v-.333*n)*vec2(1./.73,side);
  }

  void main() {
    vec2 p = (2.*gl_FragCoord.xy-uRes)/uRes.y;
    float aspect = uRes.x/uRes.y;
    float a = .09*sin(.67*phase)-.07;
    p = mat2(cos(a),sin(a),-sin(a),cos(a))*p;
    p /= min(1.,aspect/(aspect>1.22 ? 1.5 : .82)) * (.95+.035*attack);
    vec2 offset = three(p);
    if (aspect>1.22) {
      vec2 l = zero(p+vec2(.68,0.)), r = three(p-vec2(.68,0.));
      offset = dot(l,l) < dot(r,r) ? l : r;
    }
    float d = length(offset);
    float radius = .173 + .014*sin(7.*p.x+phase*1.7)*sin(4.*p.y-phase) + .009*attack;
    float edge = d-radius;
    float body = 1.-smoothstep(-.003,.003,edge);
    float z = sqrt(max(0.,radius*radius-d*d));
    vec3 n = normalize(vec3(offset,z));
    // One screen rides on the ink, the other glides over it. Their difference
    // frequency draws the slow luminous ripples, independent of stage size.
    float pitch = min(48.,uRes.y*.135);
    float bend = .054*sin(p.x*3.+phase)+.017*cos(p.y*4.-phase*1.2);
    float q = p.y+bend;
    float gridA = ruling(pitch*(q+.58*z)+phase*.31);
    float gridB = ruling(pitch*(q+.32*z+p.x*.079*cos(phase*.63))-phase*.49);
    float density = gridA*gridB;
    float ripple = ruling(10.*edge-phase*.79);
    float glint = pow(max(0.,dot(n,vec3(-.38,.59,.71))),12.);
    float rim = pow(1.-min(1.,abs(n.z)),2.);
    float t = .5+.5*sin(2.*p.x+1.4*n.x+phase*.84);
    vec3 tint = mix(uColA,uColB,t);
    vec3 sheen = mix(tint,uColC,.4+.28*n.y);
    vec3 plate = tint*(.043+.18*gridB+.3*gridA+1.95*density);
    plate += sheen*(rim*.81+glint*(.36+.58*gridA)+.086*ripple);
    plate += (.32+.22*uHigh)*pow(density,2.);
    float falloff = exp(-max(0.,edge)*4.);
    vec3 field = uColBg + tint*falloff*(.015+.072*ripple+.11*gridB);
    field += sheen*density*(.06+.19*uIntensity)*exp(-.45*dot(p,p));
    vec3 col = mix(field,plate,body);
    col += (uColC+.2)*exp(-abs(edge)*112.)*(.53+.33*attack);
    gl_FragColor = vec4(col,1.);
    #include <colorspace_fragment>
  }
`;

export default defineThreeScene({
  id: 'moire', group: 'press', name: '光の干渉',
  description: '三月の数字を二枚の光の縞で包む。低音で網が滑ると干渉縞が数字の表面を波のように伝わる。',
  short: '三月の数字を走る光のモアレ。静かなテクノ・ブレイク',
  setup({ THREE, scene, uniforms }) {
    const phase = { value: 0 }, attack = { value: 0 };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2,2), new THREE.ShaderMaterial({
      uniforms: { ...uniforms, phase, attack },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: screen,
    }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    return {
      update({ dt, beatPulse, bass, intensity }) {
        attack.value += ((.63*beatPulse+.37*bass)*intensity-attack.value)*(1-Math.exp(-8*dt));
        phase.value += dt*(.29+.65*intensity+.78*attack.value);
      },
      reset() { phase.value = attack.value = 0; },
    };
  },
});
