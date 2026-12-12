import { defineThreeScene } from '../api';

// A cut stencil built in ems. Use the same stencil above and below the
// horizon so even the reflected type is screened in the paper's coordinates.
const screenprint = /* glsl */ `
  uniform vec2 uRes;
  uniform vec3 uColA, uColB, uColC, uColBg;
  uniform float uTime, uHigh, uIntensity, uBass, uBeatPulse;

  float hash(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031,.103,.0973));
    q += dot(q,q.yxz + 33.33);
    return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p) {
    vec2 a = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),
               mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
  }
  float hina(vec2 p) {
    // Cap height 1, vertical stems .19. Open apex and generous spacing
    // keep the counters clear at the coarsest screen pitch.
    if (abs(p.y)>.5) return 0.;
    float h = abs(p.x+1.17);
    float n = p.x-.32;
    float a = abs(p.x-1.2);
    if (h<.365 && (h>.175 || abs(p.y)<.092)) return 1.;
    if (abs(p.x+.54)<.095) return 1.;
    if (abs(n)<.37 && (abs(n)>.18 || abs(n+p.y*.508)<.111)) return 1.;
    float edge = .118 + (.5-p.y)*.312;
    if (a<edge && (a>edge-.19 || abs(p.y+.17)<.084)) return 1.;
    return 0.;
  }

  void main(){
    float unit = min(uRes.x,uRes.y);
    float punch = uBeatPulse*uIntensity;
    float pitch = max(3.1,unit*.0065);
    // A staggered row, stationary on the image plane.
    vec2 grid = (gl_FragCoord.xy-.5*uRes)/pitch;
    float offset = .5*mod(floor(grid.y),2.);
    grid.x += offset;
    vec2 p = (floor(grid)+.5-vec2(offset,0.))*pitch/unit;
    float horizon = -.174;
    float depth = max(0.,horizon-p.y);
    vec2 q = p;
    if (depth>0.) {
      float line = depth*98.;
      float ripple = noise(vec2(line,uTime*.91))-.5;
      q.x += (ripple+.22*sin(line*2.8-uTime*2.1))*(.044+depth*(1.36+uBass));
      q.y = horizon + 1.56*depth + ripple*.038;
    }
    float lift = .116 + .072*sin(uTime*.32) + .017*punch;
    q.y -= lift;
    float r = length(q);
    float disc = 1.-smoothstep(.312,.32,r);
    vec2 rock = q*8. + vec2(.087*uTime,0.);
    float dust = .5*noise(rock)+.29*noise(rock*3.)+.21*noise(rock*12.);
    float light = disc*(.31+.53*dust+.22*q.y);
    light += .19*exp(-11.*abs(r-.315));
    // Wide orbital rings and a star field outside the lunar limb.
    float ring = length(q*vec2(1.,1.2)+vec2(.08*q.y,0.));
    float arcs = pow(.5+.5*cos(130.*ring-uTime*1.1),8.);
    float star = smoothstep(.977,1.,hash(floor(grid)));
    light += (1.-disc)*(.19*arcs*exp(-5.*abs(ring-.43))+star*(.28+.47*uHigh));
    float letters = hina(q/vec2(.274,.198));
    float resolve = clamp(.13+uBass*.82+punch*.57+.15*sin(uTime*1.3),0.,1.);
    light = mix(light,.78-.65*disc,letters*resolve);
    if(depth>0.) {
      light *= (.39+.61*noise(vec2(depth*160.,uTime*.74)))*exp(-1.42*depth);
    }
    float radius = clamp(light*(1.+.16*punch),.0,.64);
    float aa = .64/pitch;
    float dots = (1.-smoothstep(radius-aa,radius+aa,length(fract(grid)-.5)))*smoothstep(0.,aa,radius);
    vec3 night = mix(vec3(.0,.003,.023),uColBg,.33);
    vec3 pink = mix(vec3(1.,.114,.33),uColA,.28);
    vec3 pearl = mix(vec3(.98,.9,.72),uColC,.16);
    vec3 pigment = mix(mix(uColB,pearl,.6),pearl,disc);
    pigment = mix(pigment,pink,clamp(.52-q.y*2.3+letters*resolve,0.,1.));
    vec3 col = night + pigment*dots;
    col += pink*(.035*exp(-4.*r)+.31*exp(-420.*abs(p.y-horizon)));
    gl_FragColor = vec4(col,1.);
    #include <colorspace_fragment>
  }
`;

export default defineThreeScene({
  id: 'halftone', name: '網点の月', group: 'press',
  description: '網点で刷った春の月がゆっくり昇り、水面でゆらぐ。低音が強まると月と水鏡に「HINA」の字が浮かぶ。',
  short: '春の月の網点と水鏡に浮かぶ欧文。静かな間奏・低音',
  setup({ THREE, scene, uniforms }) {
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      uniforms, depthTest: false, depthWrite: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: screenprint,
    }));
    sheet.frustumCulled = false;
    scene.add(sheet);
    return { update() {} };
  },
});
