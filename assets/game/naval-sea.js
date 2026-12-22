import { spacing } from './naval-voyage.js';
const { sin, cos } = Math;

// Light above the horizon, haze, reflected sunlight, deep and shallow
// water, bright and dark stone, sun altitude, sea state.
const climates = {
  dawn: [0x365f9e, 0xffce99, 0xffba6d, 0x044c60, 0x27baa3, 0xa58966, 0x244033, 0.211, 0.78],
  noon: [0x1151a2, 0xc9e8ed, 0xffefb8, 0x023c64, 0x18bda7, 0xb69869, 0x274a39, 0.57, 0.89],
  storm: [0x182b47, 0x93a7b3, 0xffeabb, 0x0c374d, 0x499398, 0x6f685c, 0x193233, 0.238, 1.37],
  amber: [0x303e77, 0xffad72, 0xff892d, 0x123b55, 0x3c8884, 0xa36047, 0x313936, 0.144, 0.91],
  cinder: [0x361934, 0xef734b, 0xff7621, 0x132337, 0x3b6976, 0x915437, 0x2c252b, 0.105, 0.95],
  moon: [0x061636, 0x6286a4, 0xa6d4ff, 0x041832, 0x126c90, 0x303b56, 0x122034, 0.293, 1.14],
};

// Seamless multi-scale value noise and its gradient. Shared across the sea,
// sky and stone rather than evaluating many octaves on every fragment.
function weatherMap(T, seed) {
  const n = 256;
  const hash = new Float32Array(n * n);
  let x = seed | 0;
  for (let i = 0; i < hash.length; i++) {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0;
    hash[i] = x / 4294967296;
  }
  const smooth = (u) => u * u * (3 - 2 * u);
  const height = new Float32Array(n * n),
    bytes = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i;
      for (let cells = 4, power = 0.468; cells <= 256; cells *= 2, power *= 0.548) {
        const u = (i * cells) / n,
          v = (j * cells) / n;
        const l = u | 0,
          b = v | 0;
        const r = (l + 1) % cells,
          t = (b + 1) % cells;
        const a = smooth(u - l),
          c = smooth(v - b);
        const low = hash[l + b * n] * (1 - a) + hash[r + b * n] * a;
        const high = hash[l + t * n] * (1 - a) + hash[r + t * n] * a;
        height[k] += power * (low * (1 - c) + high * c);
      }
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i;
      const dx = height[j * n + ((i + 1) % n)] - height[j * n + ((i + n - 1) % n)];
      const dz = height[((j + 1) % n) * n + i] - height[((j + n - 1) % n) * n + i];
      bytes[4 * k] = Math.min(255, Math.floor(255 * height[k]));
      bytes[4 * k + 1] = Math.max(0, Math.min(255, 128 + dx * 1320));
      bytes[4 * k + 2] = Math.max(0, Math.min(255, 128 + dz * 1320));
      bytes[4 * k + 3] = hash[k] * 255;
    }
  const map = new T.DataTexture(bytes, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}

// Mirror the ocean vertex function for floating props, pitch and roll.
export function swell(x, s, t, scale) {
  return (
    scale *
    (0.29 * sin(0.217 * x - 0.38 * s + t * 1.19) +
      0.14 * sin(0.64 * x + 0.44 * s - t * 1.67) +
      0.069 * sin(0.89 * x - 0.96 * s - t * 2.3))
  );
}
const common = `
  uniform vec3 zenith, horizon, sunlight, sun, deep, shallow, warmStone, coldStone;
  uniform float clock, power, squall, night;
  uniform vec4 vessel;
  uniform sampler2D weather;
  varying vec3 world;
  float grain(vec2 uv){return texture2D(weather,uv).r;}
  float sat(float x){return clamp(x,0.,1.);}
`;
const course = `
  uniform vec2 knots[10];
  vec2 route(float s) {
    float step=s/${spacing.toFixed(1)};
    int j=int(mod(floor(step),9.));
    return mix(knots[j],knots[j+1],smoothstep(0.,1.,fract(step)));
  }
`;
const finish = `
    gl_FragColor=vec4(light,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const skyVertex = `
  varying vec3 world;
  void main(){
    world=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
  }
`;
const skyFragment =
  common +
  `
  void main(){
    vec3 dir=normalize(world);
    float altitude=max(dir.y,0.);
    float disk=length(dir-sun);
    float haze=pow(1.-sat(altitude),4.);
    vec3 light=mix(zenith*1.51,horizon*1.23,haze);
    float bars=grain(vec2(dir.x*1.2,dir.z*.58));
    float streak=exp(-abs(dir.y-sun.y)*23.);
    vec2 uv=dir.xz/(altitude+.083)*.128;
    vec2 drift=vec2(.0041*clock,.0);
    float billow=grain(uv+drift);
    float layer=grain(uv*2.68+drift*1.63);
    float mass=.64*billow+.36*layer;
    float cloud=smoothstep(.403-squall*.14,.736-squall*.11,mass);
    float edge=sat(1.-abs(mass-.52)*6.);
    vec3 shade=mix(horizon*.72,zenith*.48,sat(mass*1.75-.32+squall*.35));
    shade+=sunlight*edge*(.46+.6*bars)*(1.-night*.64)*(1.-squall*.54);
    light=mix(light,shade,cloud*.84);
    light+=sunlight*(.04/(disk*disk+.043)+.13*streak)*(.96-.79*cloud);
    light+=sunlight*7.*(1.-smoothstep(.035,.041,disk))*(1.-cloud*.908);
    if(night>.5) {
      vec2 stars=dir.xy*271.;
      float sp=texture2D(weather,(floor(stars)+.5)/256.).a;
      light+=vec3(1.31)*step(.994,sp)*(1.-smoothstep(0.,.23,length(fract(stars)-.5)))*(1.-cloud);
    }
    // Two ranges separated by atmospheric perspective on the horizon.
    float ridge=(.015+bars*.105+.055*grain(dir.xz*3.1))*(1.-squall*.58);
    vec3 mist=horizon*.89+sunlight*exp(-3.*disk)*.37;
    light=mix(light,mist*.65+zenith*.24,1.-smoothstep(ridge-.003,ridge+.002,dir.y));
    float nearRange=ridge*(.28+.61*grain(dir.zx*5.8));
    light=mix(light,mist*.48+coldStone*.51,1.-smoothstep(nearRange-.002,nearRange+.001,dir.y));
    light=mix(light,mist,smoothstep(.0,.12,max(.12-dir.y,0.)));
` +
  finish;

const seaVertex =
  common +
  course +
  `
  varying float bank;
  varying vec2 gradient;
  void main(){
    world=(modelMatrix*vec4(position,1.)).xyz;
    vec2 lane=route(-world.z);
    bank=lane.y-abs(world.x-lane.x);
    vec3 p=world;
    float a=.217*p.x+.38*p.z+clock*1.19;
    float b=.64*p.x-.44*p.z-clock*1.67;
    float c=.89*p.x+.96*p.z-clock*2.3;
    world.y=power*(.29*sin(a)+.14*sin(b)+.069*sin(c));
    gradient=power*(vec2(.217,.38)*.29*cos(a)+vec2(.64,-.44)*.14*cos(b)+vec2(.89,.96)*.069*cos(c));
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }
`;
const seaFragment =
  common +
  `
  varying float bank;
  varying vec2 gradient;
  uniform float wake;
  void main(){
    vec2 uv=world.xz;
    vec3 eye=cameraPosition-world;
    float dist=length(eye);
    vec3 view=eye/max(dist,.001);
    vec2 drift=vec2(clock*.019,-clock*.027);
    vec3 fine=texture2D(weather,uv*vec2(.082,.139)+drift).rgb;
    vec3 chop=texture2D(weather,uv.yx*vec2(.043,.031)-drift*.62).rgb;
    vec2 detail=(fine.gb+chop.bg-1.)*.261*power*(1.-smoothstep(19.,95.,dist));
    vec3 n=normalize(vec3(-gradient.x+detail.x,1.,-gradient.y+detail.y));
    vec3 reflected=reflect(-view,n);
    float fres=pow(1.-sat(dot(n,view)),3.);
    float gleam=sat(dot(sun,reflected));
    float glint=pow(gleam,124.)*3.7+pow(gleam,28.)*.43+pow(gleam,790.)*4.;
    vec3 sky=mix(horizon*.76,zenith,smoothstep(.0,.74,reflected.y))+sunlight*pow(gleam,5.)*.22;
    float reef=1.-smoothstep(.0,9.,bank);
    float scatter=sat(.15+.19*chop.r+.22*world.y+reef*.49);
    vec3 water=mix(deep,shallow,scatter*scatter*1.45);
    vec3 light=mix(water,sky,.18+.61*fres)+sunlight*glint*(1.-squall*.73);
    light+=shallow*(.047+.18*sat(world.y)*sat(dot(-sun,n))+.17*fine.r*sat(world.y));
    // Soft contact, a reflected mast and two ribbons of aerated wake.
    float behind=world.z-vessel.y;
    float across=abs(world.x-vessel.x+vessel.z*clamp(behind,-3.,6.)+detail.x*.69);
    float hull=length(vec2(across*.65,behind*.196));
    light*=.18+.82*smoothstep(.48,1.66,hull);
    float reflection=(1.-smoothstep(.1,1.1,across+chop.g*1.4-.65))*smoothstep(1.9,4.,behind);
    light=mix(light,vec3(.38,.207,.071),.48*reflection);
    float v=max(0.,behind+2.65);
    float band=abs(across-(.94+v*.38+.31*sin(v*1.7+clock*3.)+.59*(chop.r-.5)));
    float wash=(1.-smoothstep(.08,1.3+v*.091,band))*smoothstep(-3.1,-.5,behind);
    wash+=smoothstep(1.1,3.5,behind)*(1.-smoothstep(.0,2.8,across))*.94;
    wash*=wake*(1.-smoothstep(8.,22.,behind));
    float coast=1.-smoothstep(.0,3.81,bank+.7*sin(.9*world.z+clock));
    float breaking=smoothstep(.38,.56,world.y)*power*.34;
    float bubbles=grain(uv*vec2(.693,.38)-drift*2.36);
    float lace=texture2D(weather,uv*vec2(.386,.537)+drift).g;
    float textureWash=clamp(.27+.77*bubbles+.35*lace-.41*chop.r,.03,1.);
    float foam=smoothstep(.73,1.27,max(max(wash,coast),breaking)*.63+.52*fine.r+.15*chop.r+.39*textureWash);
    light=mix(light,mix(vec3(.92,1.19,1.24),horizon,.34),foam*textureWash*.93);
    light*=.62+.38*smoothstep(0.,3.1,bank);
    vec3 mist=horizon*.89+sunlight*pow(gleam,2.)*.31;
    light=mix(light,mist,smoothstep(38.-squall*24.,177.-squall*94.,dist));
` +
  finish;

// The bank profile is shared by the rendered waterline and simulation.
// The crags above it use different offsets and elevations on the two sides.
const landVertex =
  common +
  course +
  `
  varying float elevation;
  uniform float relief;
  void main(){
    float z=position.z+modelMatrix[3].z;
    float side=sign(position.x);
    float width=abs(position.x)-1.;
    vec2 lane=route(-z);
    float u=(lane.x+side*lane.y)*.016;
    float a=grain(vec2(u,z*.013));
    float b=grain(vec2(side+width*.027,z*.062));
    float ridge=grain(vec2(width*.013+side,z*.009));
    float rise=smoothstep(0.,8.,width);
    float base=smoothstep(.0,2.,width);
    elevation=-1.85+base*(1.66+1.05*b)+rise*relief*(.24+.54*a+1.14*ridge*ridge+.22*b);
    elevation+=smoothstep(8.,35.,width)*relief*(.42+ridge*1.48);
    world=vec3(lane.x+side*(lane.y+width-1.8+base*(b-.48)*2.47),elevation,z);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }
`;
const landFragment =
  common +
  `
  varying float elevation;
  void main(){
    vec3 n=normalize(cross(dFdx(world),dFdy(world)));
    float dist=length(cameraPosition-world);
    vec2 uv=vec2(world.z+world.x*.67,world.y+world.x*.3);
    float a=grain(uv*.042),b=grain(uv*vec2(.15,.31));
    float lightness=sat((dot(n,sun)*.72+.48)*(.77+.54*b));
    float field=smoothstep(.25,.83,n.y+a*.27-.16);
    vec3 rock=mix(warmStone*.41,warmStone*1.3,a);
    vec3 albedo=mix(rock,coldStone*(.45+1.18*b),field);
    float beach=1.-smoothstep(.16,1.22,elevation+.38*b);
    albedo=mix(albedo,warmStone*1.34,beach);
    vec3 light=albedo*(.45*horizon+.14+lightness*sunlight*1.6)*(.67+.63*b);
    light*=.63+.37*smoothstep(-.08,.56,elevation);
    light=mix(light,horizon*.91,smoothstep(7.,153.-squall*69.,dist));
` +
  finish;

export function sea(T, scene, stage, light, reduced) {
  const [top, haze, key, blue, green, rock, wood, y, force] = climates[stage.weather];
  const tint = (hex) => new T.Color(hex);
  const tile = weatherMap(T, stage.year * 71 + Math.round(stage.lon * 100));
  const sunlight = tint(key),
    horizon = tint(haze);
  const sun = new T.Vector3(
    (stage.lon > 0 ? 1 : -1) * (0.19 + 0.35 * Math.abs(sin(stage.lat))),
    y,
    -1,
  ).normalize();
  const night = stage.weather === 'moon' ? 1 : 0;
  const squall = stage.weather === 'storm' ? 0.69 : night ? 0.32 : 0.08;
  const relief = stage.course[0][1] > 38 ? 5 : stage.hull === 'junk' ? 15 : 10;
  const uniforms = {};
  for (const [name, value] of Object.entries({
    weather: tile,
    zenith: tint(top),
    horizon,
    sunlight,
    sun,
    deep: tint(blue),
    shallow: tint(green),
    warmStone: tint(rock),
    coldStone: tint(wood),
    clock: 0,
    power: force,
    night,
    squall,
    relief,
    knots: stage.course.map(([x, w]) => new T.Vector2(x, w)),
    vessel: new T.Vector4(),
    wake: 1,
  }))
    uniforms[name] = { value };
  scene.background = horizon;
  scene.fog = new T.Fog(horizon, 35, 146);
  const keyLight = new T.DirectionalLight(tint(key).lerp(tint(0xffede1), 0.32), night ? 1.5 : 3.1);
  keyLight.position.copy(sun).multiplyScalar(21);
  keyLight.position.y += 12;
  const fill = new T.DirectionalLight(0xffebdb, night ? 0.89 : 1.54);
  fill.position.set(-4, 6, 6);
  scene.add(
    keyLight,
    fill,
    new T.HemisphereLight(tint(haze).lerp(tint(0xbbe6ff), 0.52), blue, night ? 1.08 : 1.63),
  );
  function layer(geometry, vertexShader, fragmentShader, name) {
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: T.DoubleSide }),
    );
    mesh.name = name;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }
  const sky = layer(new T.SphereGeometry(570, 36, 22), skyVertex, skyFragment, 'Sky · distant headlands');
  sky.renderOrder = -2;
  const water = new T.PlaneGeometry(140, 207, light ? 80 : 146, light ? 87 : 165);
  water.rotateX(-Math.PI * 0.5);
  const p = water.attributes.position;
  // Concentrate breaks and crests in the foreground.
  for (let i = 0; i < p.count; i++) {
    const f = p.getZ(i) / 207 + 0.5;
    p.setZ(i, 17 - 207 * (1 - f) ** 1.68);
    const x = p.getX(i) / 70;
    p.setX(i, x * (39 + 31 * x * x));
  }
  const ocean = layer(water, seaVertex, seaFragment, 'Sea · moving swells');
  const banks = [];
  const widths = [0, 0.91, 1.75, 2.35, 3.67, 5.3, 7.65, 9.7, 12.6, 17.8, 25, 34, 47, 62];
  for (const side of [-1, 1]) {
    const coast = new T.PlaneGeometry(1, 1, widths.length - 1, light ? 88 : 176);
    const q = coast.attributes.position;
    for (let i = 0; i < q.count; i++)
      q.setXYZ(i, side * (1 + widths[i % widths.length]), 0, q.getY(i) * 220 - 88);
    banks.push(layer(coast, landVertex, landFragment, 'Coast · ' + (side > 0 ? 'east' : 'west')));
  }
  return {
    tile,

    update(v) {
      const anchor = -Math.floor(v.s / 5) * 5;
      ocean.position.z = -v.s;
      for (const bank of banks) bank.position.z = anchor;
      const moment = v.phase ? Math.sin(Math.PI * Math.min(1, (v.time - v.turnTime) / 10)) : 0;
      const storm = Math.min(1, squall + moment * (stage.mission === 'gates' ? 0.71 : 0.33));
      scene.fog.far = 146 - 78 * storm;
      uniforms.squall.value = storm;
      uniforms.clock.value = v.time * (reduced ? 0.57 : 1);
      uniforms.power.value = force * (reduced ? 0.56 : 1);
      uniforms.wake.value = Math.min(1.54, 0.84 + v.speed / 67 + v.boost * 0.67);
      uniforms.vessel.value.set(v.x, -v.s, v.vx * 0.027, 0);
      return (x, s) => swell(x, s, uniforms.clock.value, uniforms.power.value);
    },
  };
}
