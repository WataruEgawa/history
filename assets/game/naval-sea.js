import { spacing } from './naval-voyage.js';
import { ambience, sunlight as castSun } from './finish.js';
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
export function weatherMap(T, seed) {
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
  // Ridged noise: the web of bubbles on broken water.
  float web(vec2 uv){
    float a=1.-abs(grain(uv)*2.-1.)*2.6;
    float b=1.-abs(grain(uv.yx*1.73+.37)*2.-1.)*2.4;
    return sat(max(a,b*.86));
  }
`;
const shading = `
  #ifdef SHADED
  uniform sampler2D shadeMap;
  uniform mat4 shadeAt;
  uniform float shadeOn;
  #include <packing>
  float lit(vec3 p){
    if(shadeOn<.5)return 1.;
    vec4 q=shadeAt*vec4(p,1.);
    vec3 c=q.xyz/q.w;
    if(c.x<.01||c.x>.99||c.y<.01||c.y>.99||c.z>1.)return 1.;
    float sum=0.;
    float turn=6.283*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    for(int i=0;i<6;i++){
      float a=turn+float(i)*2.4;
      vec2 o=vec2(cos(a),sin(a))*sqrt(float(i)+.5)*.00062;
      sum+=step(c.z-.0016,unpackRGBAToDepth(texture2D(shadeMap,c.xy+o)));
    }
    float rim=smoothstep(.5,.42,max(abs(c.x-.5),abs(c.y-.5)));
    return mix(1.,sum/6.,rim);
  }
  #else
  float lit(vec3 p){return 1.;}
  #endif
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
  varying float bank, crest;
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
    // Short wind waves sharpen the foreground. Ships only ride the swell.
    float d=1.9*p.x+1.1*p.z+clock*3.1,e=-1.3*p.x+2.2*p.z-clock*3.4;
    float near=power*(1.-smoothstep(18.,55.,distance(p,cameraPosition)));
    world.y+=near*(.038*sin(d)+.03*sin(e));
    gradient+=near*(vec2(1.9,1.1)*.038*cos(d)+vec2(-1.3,2.2)*.03*cos(e));
    // Gather the surface towards its crests, as wind does.
    world.xz-=gradient*.42;
    crest=world.y;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }
`;
const seaFragment =
  common +
  shading +
  `
  varying float bank, crest;
  varying vec2 gradient;
  uniform float wake;
  vec2 slope(vec2 uv){return texture2D(weather,uv).gb-.5;}
  vec3 heavens(vec3 d){
    float h=max(d.y,0.);
    vec3 c=mix(zenith*1.35,horizon*1.12,pow(1.-h,4.));
    vec2 uv=d.xz/(h+.12)*.128+vec2(.0041*clock,0.);
    float mass=texture2D(weather,uv,2.5).r;
    float cloud=smoothstep(.4-squall*.14,.72-squall*.11,mass);
    vec3 shade=mix(horizon*.74,zenith*.6,sat(mass*1.6-.3+squall*.35))+sunlight*.18*(1.-squall)*(1.-night*.6);
    return mix(c,shade,cloud*.7);
  }
  void main(){
    vec2 uv=world.xz;
    vec3 eye=cameraPosition-world;
    float dist=length(eye);
    vec3 view=eye/max(dist,.001);
    float calm=1.-smoothstep(14.,120.,dist);
    // Four crossing trains of ripples, from chop to capillaries.
    vec2 r1=slope(uv*.031+vec2(clock*.011,-clock*.017));
    vec2 r2=slope(uv.yx*vec2(.083,-.071)+vec2(-clock*.021,clock*.013)).yx;
    vec2 r3=slope(uv*.21+vec2(clock*.037,clock*.029));
    vec2 r4=slope(uv.yx*.47-vec2(clock*.05,-clock*.041)).yx;
    vec2 ripple=r1*.34+r2*.34*(.35+.65*calm)+(r3*.3+r4*.2)*calm*calm;
    ripple*=.55+.62*power;
    // Vessel frame for the wake and the contact with the hull.
    float behind=world.z-vessel.y;
    float across=abs(world.x-vessel.x+vessel.z*clamp(behind,-3.,14.));
    float v=max(0.,behind+3.6);
    float arm=.95+v*.36;
    float churn=(1.-smoothstep(0.,.55+v*.1,abs(across-arm-(r1.x*2.4+r2.y*1.6)*min(1.,v*.2))))*smoothstep(-4.4,-2.4,behind)*(1.-smoothstep(9.,25.,behind));
    float trail=smoothstep(1.4,4.6,behind)*(1.-smoothstep(.5,1.7+v*.075,across))*(1.-smoothstep(9.,30.,behind));
    float bow=(1.-smoothstep(.0,.7,abs(across-.5-max(0.,behind+5.)*.42)))*smoothstep(-6.2,-4.6,behind)*(1.-smoothstep(-2.,1.5,behind));
    ripple+=vec2(sign(world.x-vessel.x)*.6,.25)*churn*.35*wake;
    vec3 n=normalize(vec3(-gradient.x-ripple.x,1.,-gradient.y-ripple.y));
    float lightHere=lit(world);
    vec3 bounce=reflect(-view,n);
    bounce.y=abs(bounce.y)+.02;
    float facing=sat(dot(n,view));
    float fres=.02+.98*pow(1.-facing,5.);
    fres=mix(fres,.42,smoothstep(20.,150.,dist)*.55);
    vec3 sky=heavens(normalize(bounce));
    // The sun's path breaks into separate glints on the ripples.
    float gleam=sat(dot(sun,normalize(bounce)));
    float rough=mix(520.,90.,smoothstep(5.,90.,dist));
    float glint=pow(gleam,rough)*4.2+pow(gleam,34.)*.15;
    vec3 shine=sunlight*glint*(1.-squall*.78)*lightHere;
    // Body colour: light enters the backs of waves and leaves through them.
    float reef=1.-smoothstep(0.,8.,bank+r1.x*3.);
    float back=pow(sat(dot(view,normalize(vec3(-sun.x,.12,-sun.z)))),2.);
    float lift=sat(crest*.9+.28);
    vec3 water=deep*(.5+.35*facing);
    water+=shallow*(.05+.32*lift*lift)*(.5+.5*lightHere);
    water+=shallow*sunlight*back*lift*.55*(1.-night*.5);
    water=mix(water,shallow*(.55+.3*texture2D(weather,uv*.09).r)*mix(vec3(1.),sunlight,.4),reef*.72);
    vec3 light=mix(water*(.62+.38*lightHere),sky,fres)+shine;
    // Shade under the hull and a dark, broken mirror image of it.
    float hull=length(vec2(across*.72,behind*.205));
    light*=.24+.76*smoothstep(.5,1.5,hull);
    // Foam: whitecaps, bow wave, the churned track and the surf.
    float lace=web(uv*.17+ripple*.05+vec2(clock*.004,-clock*.006));
    float fine=web(uv*.52+ripple*.12-vec2(clock*.011,0.));
    float bubbles=texture2D(weather,uv*1.1+clock*.02).r;
    float caps=smoothstep(.3,.62,crest/max(.5,power)+r1.y*.7)*smoothstep(.35,.75,texture2D(weather,uv*.043+clock*.006).r)*power;
    float swash=bank+.75*sin(.31*world.z+clock*.8)+.45*sin(.83*world.z-clock*1.1)+r1.x*2.;
    float surf=(1.-smoothstep(-.6,2.6,swash))+(1.-smoothstep(0.,.5,abs(swash-3.7-.5*sin(clock*.7))))*.5;
    float torn=texture2D(weather,vec2(across*.05+.3,behind*.045+clock*.01)+uv*.021).r;
    float froth=(churn*(.35+1.5*torn)+trail*(.98-.03*v)*(.55+.9*torn)+bow*1.2)*wake;
    float amount=max(max(froth,surf),caps*.72);
    float body=amount*(.28+.95*lace+.55*fine)+(bubbles-.5)*.4*amount;
    float foam=smoothstep(.5,.95,body)*.92+smoothstep(.22,.6,body)*.22;
    foam*=1.-smoothstep(70.,130.,dist)*.6;
    vec3 white=(mix(horizon,zenith*1.6,.3)*.62+sunlight*.62*lightHere*(1.-squall*.5))*(.72+.34*bubbles);
    light=mix(light,white,sat(foam));
    vec3 mist=horizon*.89+sunlight*pow(gleam,3.)*.16;
    light=mix(light,mist,smoothstep(44.-squall*26.,188.-squall*100.,dist));
` +
  finish;

// The bank profile is shared by the rendered waterline and simulation.
// The crags above it use different offsets and elevations on the two sides.
const landVertex =
  common +
  course +
  `
  varying float elevation;
  varying vec3 facing;
  uniform float relief;
  vec3 ground(float side,float width,float z){
    vec2 lane=route(-z);
    float u=(lane.x+side*lane.y)*.016;
    float a=grain(vec2(u,z*.013));
    float b=grain(vec2(side+width*.027,z*.062));
    float ridge=grain(vec2(width*.013+side,z*.009));
    float gully=abs(grain(vec2(width*.031+side*.7,z*.027))*2.-1.);
    float rise=smoothstep(0.,8.,width);
    float base=smoothstep(.0,2.,width);
    float h=-1.85+base*(1.66+1.05*b)+rise*relief*(.24+.54*a+1.14*ridge*ridge+.22*b-.3*gully);
    h+=smoothstep(8.,35.,width)*relief*(.42+ridge*1.48+.5*gully);
    return vec3(lane.x+side*(lane.y+width-1.8+base*(b-.48)*2.47),h,z);
  }
  void main(){
    float z=position.z+modelMatrix[3].z;
    float side=sign(position.x);
    float width=abs(position.x)-1.;
    world=ground(side,width,z);
    elevation=world.y;
    float e=.55+width*.03;
    vec3 across=ground(side,width+e,z)-world;
    vec3 along=ground(side,width,z+e)-world;
    facing=cross(along,across)*side;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }
`;
const landFragment =
  common +
  shading +
  `
  varying float elevation;
  varying vec3 facing;
  uniform float arid;
  void main(){
    vec3 n=normalize(facing);
    if(n.y<0.)n=-n;
    float dist=length(cameraPosition-world);
    float near=1.-smoothstep(20.,90.,dist);
    // Relief sampled on the ground and on the cliff face, blended by slope.
    float steep=smoothstep(.86,.55,n.y);
    vec2 floorUV=world.xz,wall=vec2(world.z+world.x*.7,world.y*1.5+world.x*.2);
    vec2 g=(texture2D(weather,floorUV*.071).gb-.5)*.7+(texture2D(weather,floorUV*.29).gb-.5)*.55*near;
    vec2 w=(texture2D(weather,wall*.052).gb-.5)*1.3+(texture2D(weather,wall*.21).gb-.5)*.9*near;
    n=normalize(n+vec3(-g.x,0.,-g.y)*(1.-steep)+vec3(w.x*.3,w.y,w.x)*steep);
    float broad=grain(floorUV*.017),mid=grain(floorUV*.093+3.),fine=grain(floorUV*.61);
    // Beds of rock with weathered joints, stained where water runs.
    float bed=world.y*.62+grain(wall*vec2(.012,.03))*3.4;
    float strata=.55*grain(vec2(bed*.11,.37))+.45*grain(vec2(bed*.43,.81));
    float joints=smoothstep(.06,.2,abs(grain(wall*vec2(.09,.022)+7.)*2.-1.));
    vec3 rock=mix(warmStone*.5,warmStone*1.22,strata)*(.66+.34*joints)*(.7+.6*grain(wall*.37));
    vec3 scrub=mix(coldStone*vec3(1.2,1.25,.8),coldStone*vec3(2.5,2.3,1.15),broad);
    vec3 dry=warmStone*vec3(1.05,.98,.76);
    vec3 turf=mix(scrub,dry,sat(arid+smoothstep(.44,.66,mid)*.55))*(.55+.9*fine);
    float tuft=smoothstep(.55,.72,grain(floorUV*.34+9.))*(1.-arid*.6);
    turf=mix(turf,coldStone*vec3(.95,1.15,.62)*(.5+fine),tuft*.75);
    float cover=smoothstep(.62,.86,n.y+mid*.3-.13);
    vec3 albedo=mix(rock,turf,cover);
    float shore=elevation+.5*mid;
    float beach=1.-smoothstep(.35,1.35,shore);
    vec3 sand=mix(warmStone,vec3(.86,.75,.56),.55)*(.72+.45*fine);
    albedo=mix(albedo,sand,beach*smoothstep(.4,.8,n.y));
    float wet=1.-smoothstep(.02,.42,elevation+.16*sin(.31*world.z+clock*.8));
    albedo*=1.-.52*wet;
    float shine=pow(sat(dot(reflect(normalize(world-cameraPosition),n),sun)),22.)*wet*.8;
    float sunny=sat(dot(n,normalize(sun+vec3(0.,.35,.12))))*lit(world);
    float open=.55+.45*n.y;
    vec3 light=albedo*(mix(horizon,zenith*1.3,.45)*.58*open+.05+sunlight*sunny*(1.75-squall*.9));
    light+=albedo*warmStone*sunlight*.14*(1.-n.y);
    light+=sunlight*shine*(1.-squall);
    float glow=pow(sat(dot(normalize(world-cameraPosition),sun)),6.);
    light=mix(light,horizon*.9+sunlight*glow*.22,smoothstep(14.,168.-squall*78.,dist));
` +
  finish;

export function sea(T, scene, stage, light, reduced, renderer) {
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
    arid: ['EG', 'IN', 'CL', 'GR', 'TR'].includes(stage.country) ? 0.62 : 0.12,
    shadeMap: null,
    shadeAt: new T.Matrix4(),
    shadeOn: 0,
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
  const cast = light ? null : castSun(T, keyLight, { size: 30, depth: 70, normalBias: 0.05 });
  const fill = new T.DirectionalLight(0xffebdb, night ? 0.5 : 0.62);
  fill.position.set(-4, 6, 6);
  scene.add(
    keyLight,
    fill,
    new T.HemisphereLight(
      tint(haze).lerp(tint(0xbbe6ff), 0.52),
      tint(blue).lerp(tint(rock), 0.35),
      night ? 0.8 : 0.95,
    ),
  );
  function layer(geometry, vertexShader, fragmentShader, name) {
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        side: T.DoubleSide,
        defines: light ? {} : { SHADED: 1 },
      }),
    );
    mesh.name = name;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }
  const sky = layer(new T.SphereGeometry(570, 36, 22), skyVertex, skyFragment, 'Sky · distant headlands');
  sky.renderOrder = -2;
  const mirror = light ? null : ambience(T, renderer, scene, [sky], night ? 0.8 : 0.72);
  scene.userData.look = {
    sun,
    light: sunlight,
    reach: 0.9,
    shafts: squall > 0.5 ? 0.16 : night ? 0.3 : 0.42,
    bloom: night ? 0.7 : 0.46,
    saturation: 1.07,
    low: night ? [0, 0.004, 0.02] : [0.002, 0.004, 0.016],
    high: night ? [0, 0.004, 0.012] : [0.02, 0.01, -0.01],
  };
  const water = new T.PlaneGeometry(140, 207, light ? 80 : 168, light ? 87 : 196);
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
  const widths = [0, 0.6, 1.1, 1.6, 2.1, 2.8, 3.67, 4.6, 5.8, 7.3, 9, 11, 13.6, 17, 21, 26, 32, 39, 48, 62];
  for (const side of [-1, 1]) {
    const coast = new T.PlaneGeometry(1, 1, widths.length - 1, light ? 88 : 176);
    const q = coast.attributes.position;
    for (let i = 0; i < q.count; i++)
      q.setXYZ(i, side * (1 + widths[i % widths.length]), 0, q.getY(i) * 220 - 88);
    banks.push(layer(coast, landVertex, landFragment, 'Coast · ' + (side > 0 ? 'east' : 'west')));
  }
  return {
    tile,
    clock: uniforms.clock,
    sun,
    tones: { sunlight, horizon, zenith: uniforms.zenith.value, night, squall },
    dispose: () => mirror?.dispose(),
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
      uniforms.wake.value = Math.min(1.3, 0.72 + v.speed / 67 + v.boost * 0.5);
      if (cast) {
        cast(v.x, 0, -v.s - 13);
        const { map, matrix } = keyLight.shadow;
        uniforms.shadeOn.value = map ? 1 : 0;
        uniforms.shadeMap.value = map?.texture ?? null;
        uniforms.shadeAt.value = matrix;
      }
      uniforms.vessel.value.set(v.x, -v.s, v.vx * 0.027, 0);
      return (x, s) => swell(x, s, uniforms.clock.value, uniforms.power.value);
    },
  };
}
