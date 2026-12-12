import { defineThreeScene } from '../api';

// Each ray and the centre of the hole define an orbital plane. Integrate in
// that plane and sample the spinning disc at each equator crossing, including
// the secondary, inverted image. Distances are in Schwarzschild radii.
const lens = /* glsl */ `
  uniform vec3 uColA, uColB, uColC, uColBg;
  uniform float orbit, kick, uHigh, uIntensity;
  uniform vec2 uRes;
  uniform sampler2D grain;
  varying vec3 ray;
  const float tau = 6.2831853;
  float field(vec2 uv) { return textureLod(grain, uv, 0.).r; }

  // Gas orbiting at different velocities. Wrap the angular texture coordinate
  // over a full turn so the filaments never meet a seam.
  vec3 plasma(vec3 p, float doppler) {
    float r = length(p);
    float a = atan(p.x,p.z) / tau;
    float s = log(r);
    float wind = a + s*.35 - orbit*.18;
    float drift = field(vec2(wind,s*.09));
    vec2 uv = vec2(wind, s*.44 + .012*drift);
    float filaments = field(uv)*.5 + .29*field(uv*2. + vec2(orbit*.14,0.))
                    + .21*field(vec2(a-orbit*.3, s*.062 + .01*drift));
    float f = max(0.,filaments-.16);
    float heat = smoothstep(2.95,3.65,r) * exp(-.46*(r-3.65)) * doppler;
    float light = heat * (.12+f*f*10.) * (.83+.45*uIntensity+.52*kick);
    vec3 fire = mix(uColA, uColB, smoothstep(.04,.94,light));
    return light * (fire + .48 * uColC * light);
  }

  vec3 sky(vec3 dir) {
    vec2 uv = vec2(atan(dir.z,dir.x) / tau, asin(clamp(dir.y,-1.,1.)) / tau);
    float cloud = .5*field(uv) + .32*field(uv*2.) + .18*field(uv*5.);
    float dust = .72*field(uv*8.) + .28*field(uv*24.);
    vec3 milky = mix(uColB,uColA,dust) * pow(cloud,3.) * (.1+dust*dust);
    float galactic = abs(dir.y-.42*dir.x+.24*(cloud-.5));
    vec3 col = milky * (.025 + .56*exp(-5.*galactic));
    for (int i=0; i<2; ++i) {
      vec2 tile = uv * (i==0 ? 450. : 1160.);
      vec3 seed = textureLod(grain,(floor(tile)+.5)/256.,0.).rgb;
      vec2 off = fract(tile)-.25-.5*seed.xy;
      float fall = dot(off,off);
      float hot = smoothstep(.93,1.,seed.z);
      float star = exp(-fall*(i==0 ? 420. : 108.)) + .064*exp(-fall*32.);
      col += hot*star*(uColC+.38)*(.52+uHigh);
    }
    return col + uColBg*.54;
  }

  void main() {
    vec3 view = normalize(ray);
    float R = length(cameraPosition);
    vec3 radial = cameraPosition/R;
    float inward = -dot(radial,view);
    vec3 perp = view + inward*radial;
    float spread = max(.00001,length(perp));
    vec3 axis = perp/spread;
    float impact = R*spread*inversesqrt(1.-1./R);
    float velocity = cross(radial,axis).y * impact;
    float equator = atan(radial.y,-axis.y);
    float u = 1./R, du = inward/impact;
    float phi = 0., haze = 0., trans = 1.;
    vec3 col = vec3(0.);
    const float stepSize = .135;
    for (int i=0; i<60; ++i) {
      // Symplectic integration of u'' = 1.5u² - u, u = 1/r.
      float prev = u;
      du += .5*stepSize*u*(1.5*u-1.);
      u += stepSize*du;
      du += .5*stepSize*u*(1.5*u-1.);
      phi += stepSize;
      if (phi >= equator) {
        float hit = mix(u, prev, (phi-equator)/stepSize);
        if (hit>.063 && hit<.34) {
          vec3 p = (cos(equator)*radial + sin(equator)*axis)/hit;
          float shift = 1./(1.+velocity*sqrt(.5*hit*hit*hit));
          col += trans * plasma(p,shift*shift);
          trans *= 1.-.93*smoothstep(.065,.17,hit)*(1.-smoothstep(.29,.34,hit));
        }
        equator += .5*tau;
      }
      if (u>=1.) break;
      if (u<=0.) {
        float exitPhi = phi-stepSize*u/(u-prev);
        col += trans*sky(cos(exitPhi)*radial+sin(exitPhi)*axis);
        break;
      }
      float elevation = radial.y*cos(phi) + axis.y*sin(phi);
      float glow = max(0.,1.-abs(u-.234)*7.);
      haze += trans * glow*glow / (1.+460.*elevation*elevation);
    }
    float rim = abs(impact-2.598);
    float px = 8.0/uRes.y;
    col += (.5+kick)*(.14*uColA+.018*uColC)*haze;
    col += (uColB+uColC)*(.16*exp(-rim*15.)+exp(-rim/max(px,.009)));
    col = 1.-exp(-col);
    gl_FragColor = vec4(col,1.);
    #include <colorspace_fragment>
  }
`;

export default defineThreeScene({
  id: 'singularity',
  name: 'Singularity',
  description: 'ブラックホールを周回し、光の円盤が重力で上下に回り込む様子を映す。キックで視点が近づき、高音で星が輝く。',
  short: '光が回り込むブラックホール。壮大なブレイク・ビルド',
  fov: 40,
  setup({ THREE, scene, camera, uniforms }) {
    const pixels = new Uint8Array(256 * 256 * 4);
    let state = 731;
    for (let i = 0; i < pixels.length; ++i) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      pixels[i] = state >>> 24;
    }
    const grain = new THREE.DataTexture(pixels, 256, 256);
    grain.magFilter = grain.minFilter = THREE.LinearFilter;
    grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
    grain.needsUpdate = true;
    const orbit = { value: 0 }, kick = { value: 0 };
    const lensPlane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { ...uniforms, grain: { value: grain }, orbit, kick },
      vertexShader: /* glsl */ `
        varying vec3 ray;
        void main() {
          ray = vec3(position.xy / vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.) * mat3(viewMatrix);
          gl_Position = vec4(position.xy,0.,1.);
        }
      `,
      fragmentShader: lens,
    }));
    lensPlane.frustumCulled = false;
    scene.add(lensPlane);
    return {
      update({ beatPulse, intensity, bass, dt }) {
        kick.value += (beatPulse*intensity-kick.value)*(1-Math.exp(-14*dt));
        orbit.value += dt*(.3+intensity*(.6+.62*bass));
        const a = orbit.value*.24;
        const latitude = .19+.125*Math.sin(a*1.74);
        const R = (14.1-1.22*kick.value+1.8*Math.sin(a)) / Math.min(camera.aspect,1);
        camera.position.setFromSphericalCoords(R,Math.PI/2-latitude,a);
        camera.lookAt(0,0,0);
        camera.rotateZ(.26*Math.cos(a*1.66));
      },
      reset() { orbit.value = kick.value = 0; },
    };
  },
});
