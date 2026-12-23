import { inherit } from './variants.js';
import { seededRandom } from './landscape.js';

// Debris, sunlight at the climax, mist colour and the fraction of the
// original sun remaining after the weather turns.
const conditions = {
  'jp-honnoji': ['embers', 0xff792f, 0x8a4032, 1.15],
  'gr-marathon': ['spray', 0xdce7ff, 0xa5b5c3, 0.81],
  'mx-fall': ['dust', 0x9bb6da, 0x625a6f, 0.54],
  'tn-carthage': ['embers', 0xff7834, 0x894636, 0.92],
  'fr-alesia': ['leaves', 0xc1d6e8, 0x747580, 0.68],
  'gb-hastings': ['mist', 0xd8e6ed, 0x989d94, 0.76],
  'iq-mongols': ['paper', 0xf9894d, 0x856445, 0.91],
  'jp-bunei': ['rain', 0xbdcde0, 0x536271, 0.61],
  'tr-istanbul': ['embers', 0xff8f48, 0x955949, 0.84],
  'in-panipat': ['dust', 0xffa956, 0xc1956c, 0.84],
  'pe-cajamarca': ['mist', 0xd5c1ac, 0x9e9fa4, 0.79],
  'et-adwa': ['dust', 0xe6b88f, 0xbf9e7e, 0.93],
};
inherit(conditions, 'conditions');
const flakes = {
  embers: [0, 240, 0xff9d38],
  spray: [1, 175, 0xfbeecd],
  dust: [1, 241, 0xffd592],
  mist: [1, 112, 0xcacdc3],
  leaves: [2, 127, 0xbd672b],
  rain: [3, 1170, 0xccddec],
  paper: [4, 43, 0xe6c897],
};
const out = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

// A single streamed clock animates every sprite on the GPU. No per-frame
// particle allocation or readback, including for the denser rain squall.
function particles(T, scene, kind, uniforms, rand, lightMode) {
  const [mode, count, tint] = flakes[kind];
  const pos = [],
    uv = [],
    index = [];
  for (let i = 0; i < (lightMode ? count * 0.52 : count); i++) {
    const x = rand() * 40 - 20,
      y = rand() * 10,
      z = rand() * 41 - 22;
    for (let j = 0; j < 4; j++) pos.push(x, y, z);
    uv.push(-1, -1, 1, -1, 1, 1, -1, 1);
    const k = i * 4;
    index.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...uniforms, kind: { value: mode }, tint: { value: new T.Color(tint) } },
    vertexShader: `
    uniform float t,wind,pressure;
    uniform int kind;
    varying vec2 point;
    varying float opacity,seed;
    void main(){
      point=uv;
      vec3 p=position;
      seed=fract(dot(p,vec3(.571,7.824,.127)));
      float phase=wind*(.73+seed*.64)+p.z;
      float vertical=.31+.6*seed;
      float drift=.64+.47*seed;
      vec2 stretch=vec2(.017,.026);
      float angle=.27;
      if(kind==0){
        vertical=-(.76+seed);
        stretch*=1.63;
      }
      if(kind==2||kind==4){
        vertical=kind==2?.74:.33;
        float r=kind==2?.066:.116;
        stretch=vec2(r*(.42+.5*abs(sin(phase*2.))),r);
        angle=phase*1.72+.26*sin(phase*3.);
      }
      if(kind==3){
        vertical=10.+seed*3.2;
        drift=2.17;
        stretch=vec2(.009,.143+.059*pressure);
        angle=.16+.082*pressure;
      }
      p.x=mod(20.+p.x+drift*wind,40.)-20.;
      p.y=mod(p.y-vertical*t,10.);
      if(kind!=3){
        p.x+=.55*sin(phase*1.82);
        p.y+=.18*cos(phase*1.46);
        p.z+=.49*sin(phase);
      }
      vec4 v=modelViewMatrix*vec4(p,1.);
      float c=cos(angle),s=sin(angle);
      v.xy+=mat2(c,s,-s,c)*(stretch*(.74+seed*.66)*uv);
      opacity=smoothstep(1.8,4.5,-v.z)*(1.-smoothstep(19.,34.,-v.z));
      opacity*=smoothstep(.03,.58,p.y)*(1.-smoothstep(8.,9.8,p.y));
      opacity*=clamp(.46+pressure*.81-seed*.23,.08,1.);
      gl_Position=projectionMatrix*v;
    }`,
    fragmentShader: `
    uniform vec3 tint;
    uniform int kind;
    varying vec2 point;
    varying float opacity,seed;
    void main(){
      vec3 rgb=tint;
      float r=length(point),a=1.-smoothstep(.02,.99,r);
      if(kind==0){
        rgb*=2.64+2.4*a;
        a+=.68*(1.-smoothstep(.14,.52,r));
      }else if(kind==2){
        a=1.-smoothstep(.75,.95,r+.12*sin(point.y*9.));
        rgb*=.64+seed+max(0.,1.-abs(point.x)*9.)*.43;
      }else if(kind==3){
        a*=.54;
      }else if(kind==4){
        a=1.-smoothstep(.85,1.,max(abs(point.x),abs(point.y)));
        rgb*=.8+.2*sin(point.y*3.+seed);
      }
      gl_FragColor=vec4(rgb,clamp(a*opacity,0.,.95));
      ${out}
    }`,
  });
  const cloud = new T.Mesh(g, m);
  cloud.name = kind;
  cloud.frustumCulled = false;
  cloud.renderOrder = 3;
  scene.add(cloud);
}

// Ground-hugging banks occupy only the far approach to the scene. They
// fade at their edges and stay behind the player and objective indicators.
function drift(T, scene, kind, hue, noise, uniforms, rand) {
  const pos = [],
    uv = [];
  const dry = kind === 'dust' || kind === 'embers';
  for (let i = 0; i < 6; i++) {
    const x = -22 + 8.5 * i,
      z = -18.5 - rand() * 7,
      w = 8 + rand() * 4,
      h = 2.47 + rand() * 3.42;
    for (const [u, v] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      pos.push(x + u * w, -0.65 + v * h, z);
      uv.push(u, v);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      ...uniforms,
      weather: { value: noise },
      tint: { value: new T.Color(hue) },
      density: { value: kind === 'mist' ? 0.51 : dry ? 0.38 : 0.29 },
    },
    vertexShader: `
    uniform float wind,pressure;
    varying vec2 panel,coord;
    void main(){
      panel=uv;
      vec3 p=position;
      p.y*=.83+.67*pressure;
      p.x+=sin(wind*.29+position.z)*1.9;
      coord=p.xy*vec2(.043,.19)+.12*p.z;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
    uniform float wind,pressure,density;
    uniform sampler2D weather;
    uniform vec3 tint;
    varying vec2 panel,coord;
    void main(){
      vec2 drift=vec2(wind*.041,wind*.0081);
      vec4 a=texture2D(weather,coord-drift);
      vec4 b=texture2D(weather,coord*2.93+.28*a.ra-drift*2.);
      float turbulence=.71*a.a+.29*b.r;
      float edge=1.-smoothstep(.33,1.,abs(panel.x));
      float height=1.-smoothstep(.21,.98,panel.y+.42*(.5-turbulence));
      float finale=smoothstep(.57,.77,pressure);
      float opacity=density*edge*height*(.43+pressure+finale*.46)*(.29+.85*turbulence);
      gl_FragColor=vec4(tint*(1.-.61*finale),opacity*smoothstep(.0,.14,panel.y));
      ${out}
    }`,
  });
  const bank = new T.Mesh(g, m);
  bank.name = 'Ground mist';
  scene.add(bank);
}

export function climate(T, scene, id, key, fill, noise, lightMode) {
  const [kind, color, haze, late] = conditions[id];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wind = { value: 0 },
    pressure = { value: 0 },
    clock = { value: 0 };
  const uniforms = { t: clock, wind, pressure };
  const rand = seededRandom(6738245);
  if (!calm) particles(T, scene, kind, uniforms, rand, lightMode);
  drift(T, scene, kind, haze, noise, uniforms, rand);
  const stageTint = key.color.clone(),
    intensity = key.intensity;
  const ambient = fill.intensity,
    initial = scene.fog.color.clone(),
    far = scene.fog.far;
  const dark = new T.Color(color),
    mist = new T.Color(haze);
  const fire = kind === 'embers';
  const dusk = new T.Color(fire ? 0x553139 : 0x41445a);
  let previous = 0;
  function step(t, game) {
    const dt = Math.min(0.15, Math.max(0, t - previous));
    previous = t;
    const level = game?.rage ? 1 : game?.phase === 2 ? 0.77 : game?.phase === 1 ? 0.48 : 0.04;
    const danger = game?.hazards?.length ? 0.092 : 0;
    const target = Math.min(1, level + danger);
    pressure.value += (target - pressure.value) * (1 - Math.exp(-dt * 1.36));
    const amount = pressure.value;
    const finale = Math.max(0, Math.min(1, (amount - 0.57) * 5));
    wind.value += dt * (calm ? 0.39 : 0.94 + 0.89 * amount);
    clock.value += dt * (0.88 + amount * 0.22);
    const flicker = fire && !calm ? 0.028 * Math.sin(t * 6) + 0.023 * Math.sin(t * 3.72) : 0;
    key.color.copy(stageTint).lerp(dark, amount * 0.88);
    key.intensity = intensity * (1 + (late - 1) * amount + flicker) * (1 - 0.17 * finale);
    // Keep readable front light on moving actors under dark skies.
    fill.intensity = ambient * (1 + 0.094 * amount + 0.14 * finale);
    scene.fog.far = far * (1 - amount * (kind === 'mist' ? 0.21 : 0.105) - 0.29 * finale);
    scene.fog.color
      .copy(initial)
      .lerp(mist, amount)
      .lerp(dusk, finale * 0.73);
  }
  return { wind, pressure, step };
}
