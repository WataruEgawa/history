import { ambience, rounded, sunlight } from './finish.js';
import { weatherMap } from './naval-sea.js';
import { puffSheet } from './billows.js';

// All distances here are stage units. The landscape scrolls under a fixed
// flight area; wrapping two identical tiles keeps geometry and draw calls
// independent of the length of the run.
const { PI, abs, cos, sin, min, max, floor, pow } = Math;
const tau = 2 * PI;
const sat = (x) => min(1, max(0, x));
const smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
export function sequence(seed) {
  let n = seed | 0;
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
}
// Zenith, horizon haze, cloud shadow, lit cloud, sun, deep water, ground,
// high ground, light direction, celestial elevation, cloud cover.
const skies = {
  blue: [0x11518e, 0xbdd8df, 0x778fa8, 0xfff8e3, 0xfff0b6, 0x0a5476, 0x536835, 0xb79566, -0.53, 0.42, 0.45],
  azure: [0x08539f, 0xa0e4f1, 0x7294ab, 0xfbfaff, 0xfff2c2, 0x074479, 0x28724a, 0x96af4d, 0.41, 0.41, 0.33],
  sunrise: [
    0x344777, 0xffbb76, 0x846276, 0xffc281, 0xffd68d, 0x3c5b63, 0x3e5134, 0x977550, -0.42, 0.13, 0.48,
  ],
  gold: [0x325e8c, 0xffc985, 0x976861, 0xffd8a1, 0xffdf94, 0x195268, 0x587047, 0xb87841, 0.45, 0.23, 0.47],
  mist: [0x405573, 0xc4d3d0, 0x7d8395, 0xffedc5, 0xffdd8a, 0x48697c, 0x505e39, 0x978852, 0.35, 0.29, 0.62],
  night: [0x07112f, 0x435e86, 0x283259, 0x7796ba, 0xd1ecff, 0x0b2447, 0x172640, 0x37435c, -0.31, 0.34, 0.41],
  storm: [0x183554, 0xa2b3b8, 0x444e65, 0xd5d5c8, 0xf8dcc1, 0x0f394e, 0x314b3c, 0x6c765b, 0.38, 0.22, 0.71],
  snow: [0x426b96, 0xd0dae3, 0x869bab, 0xfff2de, 0xffeccc, 0x335975, 0x384651, 0xcbd4d7, -0.37, 0.29, 0.52],
};

function cloudNoise(T, random) {
  const size = 128;
  const noise = new Uint8Array(size * size);
  for (let i = 0; i < noise.length; i++) noise[i] = random() * 255;
  const map = new T.DataTexture(noise, size, size, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

const field = `
  uniform vec3 sun, lightTint, haze, zenith, shade, cloud;
  uniform sampler2D grain, weather;
  uniform float drift, cover, night;
  varying vec3 point;
  float noiseAt(vec2 p){return texture2D(grain,p/128.).r;}
  float billows(vec2 p){
    float w=0.;
    for(int i=0;i<OCTAVES;++i){
      w+=noiseAt(p)*exp2(-float(i));
      p=mat2(1.8,1.13,-1.13,1.8)*p+4.9;
    }
    return w;
  }
  // Distance turns blue away from the sun and gold towards it.
  vec3 air(vec3 c,vec3 d,float dist,float density){
    float toSun=pow(max(0.,dot(d,sun)),5.);
    vec3 mist=mix(haze*.94,haze*.7+lightTint*.42,toSun*(1.-night*.6));
    float f=1.-exp(-pow(dist*density,1.75));
    return mix(c,mist,clamp(f,0.,1.));
  }
  // Broad cloud shadows travelling with the land.
  float overcast(vec2 p){
    float m=texture2D(weather,p*.0021).r*.8+texture2D(weather,p*.0067).r*.2;
    return mix(1.,.4,smoothstep(.62-cover*.22,.7-cover*.16,m)*(1.-night*.6));
  }
  vec3 water(vec3 body,vec2 p,vec3 d,float dist,float depth,float shadow){
    float near=1.-smoothstep(60.,420.,dist);
    vec2 a=vec2(noiseAt(p*vec2(.5,.92)+drift*.031),noiseAt(p.yx*vec2(.61,.47)-drift*.023))-.5;
    vec2 b=vec2(noiseAt(p*vec2(1.7,2.6)-drift*.05),noiseAt(p.yx*vec2(2.1,1.5)+drift*.043))-.5;
    vec2 swellAt=vec2(noiseAt(p*vec2(.09,.21)+drift*.007),noiseAt(p*vec2(.12,.17)+9.))-.5;
    vec3 n=normalize(vec3(a.x*.13+b.x*.12*near+swellAt.x*.08,1.,a.y*.16+b.y*.14*near+swellAt.y*.1));
    float facing=max(0.,dot(-d,n));
    float fres=.025+.975*pow(1.-facing,5.);
    vec3 r=reflect(d,n);
    vec3 sky=mix(haze,zenith*1.25,pow(clamp(r.y*1.5,0.,1.),.5));
    sky=mix(sky,cloud*.8,smoothstep(.95,1.4,billows(r.xz/(abs(r.y)+.2)*2.2))*cover*.7);
    float gleam=max(0.,dot(r,sun));
    vec3 c=body*(.55+.45*shadow)*(.8+.5*a.x);
    c=mix(c,sky,fres);
    c+=lightTint*(pow(gleam,mix(340.,70.,smoothstep(40.,400.,dist)))*2.3+pow(gleam,18.)*.07)*shadow;
    float white=smoothstep(.83,.95,noiseAt(p*vec2(.33,.8)+drift*.02)*.55+noiseAt(p*vec2(1.4,2.2))*.5);
    c+=vec3(.5)*white*near*(.35+.65*shadow)*(1.-night*.7);
    return c;
  }
`;
const worldPosition = `
  varying vec3 point;
  void main(){
    point=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
  }
`;
const close = `
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const skyFragment =
  field +
  `
  void main(){
    vec3 d=normalize(point-cameraPosition);
    float y=max(d.y,0.);
    float away=length(d-sun);
    vec3 c=mix(haze,zenith,pow(smoothstep(0.,.8,y),.42));
    c=mix(c,haze*.72+lightTint*.44,pow(max(0.,dot(d,sun)),6.)*(1.-smoothstep(.0,.5,y))*(1.-night*.7));
    if(night>.5){
      vec2 grid=d.xy*291.;
      float a=fract(sin(dot(floor(grid),vec2(12.989,78.23)))*6789.322);
      c+=vec3(step(.988,a)*pow(max(0.,1.-length(fract(grid)-.5)*2.),3.));
    }
    c+=lightTint*(.026/(.05+away)+.5*exp(-away*22.))*(1.-night*.4);
    c+=lightTint*(9.*(1.-smoothstep(.03,.034,away)));
    // High ice cloud, combed out by the wind.
    vec2 q=d.xz/(y+.1);
    q.y-=drift*.0004;
    float comb=noiseAt(q*vec2(3.1,11.)+noiseAt(q*4.)*5.)*.6+noiseAt(q*vec2(9.,24.))*.4;
    float ice=smoothstep(.5,.95,comb)*smoothstep(.35,.65,noiseAt(q*2.2+6.))*smoothstep(.05,.3,y);
    c=mix(c,cloud*(1.-night*.4)+lightTint*exp(-away*4.)*.5,ice*.42);
    // A heaped deck, lit where the next sample towards the sun is thinner.
    vec2 p=d.xz/(y+.075)*3.1;
    p.y-=drift*.0014;
    float mass=billows(p);
    float edge=1.34-cover*.62;
    float density=smoothstep(edge,edge+.24,mass);
    float depth=mass-billows(p+normalize(sun.xz)*.42);
    float body=smoothstep(edge,edge+.55,mass);
    vec3 lit=mix(cloud,shade,clamp(body*.95-depth*1.5,0.,1.));
    lit+=lightTint*exp(-away*5.)*(1.-body)*1.1;
    c=mix(c,mix(haze,lit,smoothstep(.0,.16,y)),density*smoothstep(.01,.1,y)*.94);
    c=mix(haze*.94,c,smoothstep(-.03,.045,d.y));
` +
  close;
const seaFragment =
  field +
  `
  uniform vec3 sea;
  void main(){
    vec3 to=point-cameraPosition;
    float dist=length(to);
    vec3 d=to/dist;
    vec2 p=vec2(point.x,point.z-drift);
    float s=overcast(p);
    vec3 c=water(sea*(.8+.5*noiseAt(p*.11)),p,d,dist,9.,s);
    c=air(c,d,dist,.0025);
` +
  close;

// The land is drawn in the tile's own frame. Every pattern repeats over its
// length of 840 units, so the two copies join without a seam.
const landVertex = `
  attribute vec3 color;
  attribute float relief;
  varying vec3 point, tone, facing;
  varying vec2 place;
  varying float high;
  void main(){
    point=(modelMatrix*vec4(position,1.)).xyz;
    tone=color;
    facing=normal;
    place=position.xz;
    high=relief;
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
  }
`;
const landFragment =
  field +
  `
  varying vec3 tone, facing;
  varying vec2 place;
  varying float high;
  uniform vec3 sea, reef;
  uniform float farmed, urban, snowy, wooded, sandy;
  // Repeats every 840 units when k is a whole number.
  float tiled(vec2 p,float k){return texture2D(weather,p*k/840.).r;}
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  void main(){
    vec3 to=point-cameraPosition;
    float dist=length(to);
    vec3 d=to/dist;
    vec2 world=vec2(point.x,point.z-drift);
    float shadow=overcast(world);
    float near=1.-smoothstep(70.,260.,dist);
    float close=1.-smoothstep(25.,110.,dist);
    float n1=tiled(place,5.),n2=tiled(place,17.),n3=clamp(tiled(place,83.)*1.7-.35,0.,1.),n4=tiled(place,293.);
    float shore=high+(n1-.5)*1.5+(n2-.5)*.8;
    vec3 c;
    if(shore<0.){
      vec3 bed=mix(reef*1.15,sea,smoothstep(0.,6.4,-shore));
      bed*=.86+.3*n2;
      c=water(bed,world,d,dist,-shore,shadow);
      float beat=.5+.5*sin(drift*.05+n1*9.);
      float surf=smoothstep(-1.1-.5*beat,-.05,shore)*(.4+.8*n3)+smoothstep(.22,.0,abs(shore+1.7+beat*.8+n2))*.45*n3;
      c=mix(c,vec3(.92,.96,.95)*(.4+.6*shadow)*(1.-.7*night),clamp(surf,0.,1.)*.85);
    }else{
      vec3 n=normalize(facing);
      float flatness=smoothstep(.72,.95,n.y);
      vec3 ground=tone*(.62+.42*n1+.28*n2);
      float line=0.,crop=0.;
      float lowland=flatness*(1.-smoothstep(13.,24.,high))*smoothstep(.7,2.,high);
      // Strip fields inside hedges. Rows run with the longer side.
      if(farmed>.01){
        vec2 f=place+vec2(tiled(place.yx,2.),tiled(place,3.))*46.;
        float col=floor(f.x/46.);
        float run=f.y+46.*hash(vec2(col,3.));
        vec2 cell=vec2(col,mod(floor(run/35.),24.));
        vec2 in1=vec2(fract(f.x/46.)*46.,fract(run/35.)*35.);
        vec2 size=vec2(46.,35.);
        float h=hash(cell);
        if(h>.42){float half1=size.x*.5;cell.x+=.5*step(half1,in1.x)+.13;in1.x=mod(in1.x,half1);size.x=half1;h=hash(cell);}
        else if(h>.2){float half2=size.y*.5;cell.y+=.5*step(half2,in1.y)+.17;in1.y=mod(in1.y,half2);size.y=half2;h=hash(cell);}
        float edge=min(min(in1.x,size.x-in1.x),min(in1.y,size.y-in1.y));
        float axis=size.x<size.y?place.x:place.y;
        float rows=.5+.5*sin(axis*(h<.5?4.2:2.6));
        rows=mix(.5,rows,clamp(1.6-fwidth(axis)*1.3,0.,1.));
        vec3 hue=h<.17?vec3(.62,.5,.24):h<.34?vec3(.24,.3,.1):h<.5?vec3(.34,.25,.16):h<.66?vec3(.36,.42,.15):h<.8?vec3(.5,.47,.24):vec3(.2,.28,.11);
        hue=mix(hue,tone,.26)*(.72+.34*rows)*(.76+.5*n2);
        hue*=1.-.24*smoothstep(.55,.9,n1);
        crop=farmed*lowland;
        ground=mix(ground,hue,crop*.92);
        float hedge=1.-smoothstep(.5,1.7+n2*1.4,edge);
        line=hedge*crop*step(.28,hash(cell.yx+7.)+n1*.3);
        ground=mix(ground,vec3(.075,.105,.04)*(.6+1.1*n3),line*.9);
      }
      // Lanes and a high road that wander along the valley.
      float s=place.y*6.2831853/840.;
      float r1=abs(place.x-34.-sin(s*2.+1.)*52.-sin(s*5.)*13.);
      float r2=abs(place.x+96.+sin(s*3.)*37.+cos(s*4.)*18.);
      float r3=abs(mod(place.y+sin(place.x*.021)*16.,210.)-105.);
      float track=max(1.-smoothstep(.9,1.5,r1),max(1.-smoothstep(.55,1.1,r2),(1.-smoothstep(.5,1.,r3))*.8))*lowland*(1.-urban);
      ground=mix(ground,mix(vec3(.55,.47,.36),vec3(.8,.82,.86),snowy)*(.7+.4*n3),track*.86*max(farmed,.55*wooded));
      // Streets between the city's blocks.
      if(urban>.01){
        vec2 q=vec2(place.x+sin(place.y*.0374)*3.,place.y);
        vec2 street=abs(mod(q,vec2(30.,28.))-vec2(15.,14.));
        float gap=max(smoothstep(11.8,12.6,street.x),smoothstep(10.6,11.4,street.y));
        vec3 yard=mix(vec3(.23,.21,.18),vec3(.13,.17,.08),step(.62,n1))*(.6+.8*n3);
        ground=mix(ground,mix(yard,vec3(.16,.16,.17)*(.8+.4*n3),gap),urban*lowland);
      }
      // Woodland canopy: dark, uneven, with sunlit crowns.
      float grove=smoothstep(.56,.62,tiled(place,4.)*.7+n1*.2+n2*.16)*wooded*smoothstep(.5,.86,n.y)*smoothstep(1.4,2.6,high);
      float crowns=clamp(.45*n3+.9*tiled(place,57.)-.2,0.,1.);
      vec3 leaf=mix(vec3(.05,.085,.035),vec3(.17,.215,.075),crowns);
      leaf=mix(leaf,vec3(.7,.75,.8)*(.5+.6*crowns),snowy*.62);
      ground=mix(ground,leaf,grove*(1.-urban));
      // Cliffs show their beds; beaches brighten the waterline.
      float bare=1.-smoothstep(.62,.84,n.y+(n2-.5)*.2);
      float bed=texture2D(grain,vec2((point.y*1.7+n1*4.)/64.,.31)).r;
      vec3 rock=mix(vec3(.3,.26,.22),vec3(.66,.62,.55),bed)*(.55+.7*n3);
      ground=mix(ground,mix(rock,vec3(.74,.77,.82)*(.7+.4*n2),snowy*.45),bare);
      float sand=1.-smoothstep(.3,1.5+n1*1.6,shore);
      ground=mix(ground,mix(vec3(.72,.62,.44),vec3(.84,.87,.9),snowy)*(.72+.4*n3)*(1.-.45*smoothstep(.5,.0,shore)),sand*sandy);
      ground*=mix(1.,.68+.64*n4,close);
      // Relief from the same grain, stronger over woods and rock.
      vec2 bump=(texture2D(weather,place*83./840.).gb-.5)*1.1;
      vec2 broad=(texture2D(weather,place*17./840.).gb-.5)*1.1;
      n=normalize(n-vec3(bump.x,0.,bump.y)*(.3+1.3*grove+line+.7*bare)*near-vec3(broad.x,0.,broad.y)*(.35+.9*bare+.5*grove));
      float direct=max(0.,dot(n,sun))*shadow;
      vec3 sky=mix(zenith,haze,.45);
      c=ground*(sky*(.62+.32*n.y)*(night>.5?.55:.8)+lightTint*direct*(night>.5?.62:2.35)+lightTint*.05);
      float back=pow(max(0.,dot(d,sun)),4.);
      c+=ground*lightTint*back*(crop*.35+grove*.18)*shadow;
      c+=lightTint*pow(max(0.,dot(reflect(d,n),sun)),24.)*snowy*.22*shadow;
    }
    c=air(c,d,dist,.0027);
` +
  close;

// Everything that stands on the ground shares one light: sun, sky, a cloud
// shadow and the same distance haze as the land.
function lit(T, uniforms, body, extra = '') {
  return new T.ShaderMaterial({
    uniforms,
    defines: { OCTAVES: 2 },
    vertexShader: `
      varying vec3 point, spot, facing, hue;
      varying float self;
      void main(){
        spot=position;
        vec4 at=instanceMatrix*vec4(position,1.);
        self=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*4375.85);
        facing=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0],instanceMatrix[0]),dot(instanceMatrix[1],instanceMatrix[1]),dot(instanceMatrix[2],instanceMatrix[2]))));
        hue=vec3(1.);
        #ifdef USE_INSTANCING_COLOR
          hue=instanceColor;
        #endif
        point=(modelMatrix*at).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:
      field +
      `
      varying vec3 spot, facing, hue;
      varying float self;
      ${extra}
      void main(){
        vec3 to=point-cameraPosition;
        float dist=length(to);
        vec3 d=to/dist;
        vec3 n=normalize(facing);
        vec3 ground=hue,glow=vec3(0.);
        float shadow=overcast(vec2(point.x,point.z-drift));
        ${body}
        float direct=max(0.,dot(n,sun))*shadow;
        vec3 sky=mix(zenith,haze,.45);
        vec3 c=ground*(sky*(.6+.36*n.y)*(night>.5?.5:.82)+lightTint*direct*(night>.5?.62:2.3)+lightTint*.05)+glow;
        c=air(c,d,dist,.0027);
    ` +
      close,
  });
}

function tile(T, stage, color, light, random, grain, shared) {
  const { route } = stage;
  const { seed } = stage;
  const width = 1330,
    length = 840;
  const nx = light ? 104 : 210,
    nz = light ? 128 : 250;
  const ground = new T.PlaneGeometry(width, length, nx, nz);
  ground.rotateX(-PI / 2);
  const pos = ground.attributes.position;
  const colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3);
  const relief = new T.BufferAttribute(new Float32Array(pos.count), 1);
  const low = new T.Color(color[6]),
    high = new T.Color(color[7]),
    rock = new T.Color(0x66554e);
  const pale = new T.Color(route === 'snow' ? 0xfffaff : route === 'atoll' ? 0xe7d698 : 0xd3c298);
  const reef = new T.Color(
    route === 'atoll' ? 0x2fc4b4 : route === 'city' ? 0x2c3a44 : route === 'snow' ? 0x5f8699 : 0x3f8f8c,
  );
  const tone = new T.Color();
  const blocks = ['city', 'delta', 'fields', 'harbour'].includes(route);
  const snowy = route === 'snow';
  const night = stage.sky === 'night';
  const n = grain.image.data;
  const sample = (x, y) => n[(floor(x) & 127) + 128 * (floor(y) & 127)] / 255;
  const noise = (x, y) => {
    const u = smooth(x - floor(x)),
      v = smooth(y - floor(y));
    return (
      (1 - v) * ((1 - u) * sample(x, y) + u * sample(x + 1, y)) +
      v * ((1 - u) * sample(x, y + 1) + u * sample(x + 1, y + 1))
    );
  };
  const bend = (z) => sin(z * 2 + seed) * 43 + cos(z * 3) * 27 + sin(z * 5) * 12;
  function height(x, z) {
    const s = (z * tau) / length;
    const u = x - bend(s);
    // Sample on a cylinder so that both ends share the same fine detail.
    const wave = noise(x * 0.024 + 14 * sin(s), 14 * cos(s)) - 0.5;
    const ridge = noise(x * 0.008 + 3 * sin(s), 3 * cos(s)) - 0.5;
    const m = abs(x) * 0.0075;
    const rough = wave * 5 + ridge * 17 + 2 * sin(x * 0.085 + s * 5);
    const shelf = smooth((abs(x) - 72) / 180);
    switch (route) {
      case 'fields':
        return 4.2 + rough * 0.37 + shelf * (21 + rough) + 14 * m;
      case 'cliffs':
        return -9 + smooth((u + 32) * 0.049) * (22 + rough * 0.49) + shelf * (x > 0 ? 15 + rough : 0);
      case 'ridges':
        return 7.2 + rough * 0.69 + shelf * (54 + rough * 4 + 23 * sin(s * 3 + x * 0.038));
      case 'harbour':
        return min(11, 3.4 + u * 0.09 + rough * 0.41) + shelf * (x > 0 ? 32 + rough : 0);
      case 'atoll': {
        // A broken reef with several inlets and sand bars. Keep the
        // lagoon asymmetric so it reads as a coastline from above.
        const reef = abs(Math.hypot((x + 48) * 0.83, sin(s) * 184) - 99 + rough * 2.7 + 18 * sin(s * 8));
        const breakwater = sin(x * 0.024 + s * 6) + cos(x * 0.034 - s * 7);
        return -13 + smooth((53 - reef + rough * 0.56) / 49) * max(0, 14 + breakwater * 3.2);
      }
      case 'islands':
        return -11 + smooth((abs(u) - 11) / 25) * (8 + rough * 2.4) + shelf * max(0, 19 + rough * 4);
      case 'city':
        return min(1, abs(u) * 0.044 - 0.41) * 4 + rough * 0.11;
      case 'delta':
        return min(2, (abs(u) - 31) * 0.23, abs(x - 140) * 0.28 - 2) + rough * 0.12;
      case 'snow':
        return (
          min(1, (abs(u) - 14) * 0.08) * 5 +
          rough * 0.27 +
          shelf * (48 + rough * 4 + 27 * sin(s * 3 - x * 0.02))
        );
      case 'sound':
        return -7 + smooth((abs(u) - 45) / 85) * (24 + rough * 1.3) + shelf * (13 + rough * 0.72);
      default:
        return min(1, (abs(u) - 8) * 0.07) * 4 + rough * 0.53 + shelf * (26 + rough * 1.66);
    }
  }
  for (let k = 0; k < pos.count; k++) {
    const q = (pos.getX(k) * 2) / width;
    const x = q * width * 0.5 * (0.36 + 0.64 * abs(q)),
      z = pos.getZ(k);
    const y = height(x, z);
    // The sea bed lies just above the water sheet; its shader paints water.
    pos.setXYZ(k, x, y < 0 ? 0.29 : y + 0.29, z);
    relief.setX(k, y);
    tone.copy(low).lerp(high, sat((y + 2) / 40 + noise(x * 0.05, z * 0.05) * 0.3));
    if (y > 24 && !snowy) tone.lerp(rock, sat(y / 110));
    if (snowy && y > 2) tone.lerp(pale, sat(0.35 + (y - 2) / 26));
    colors.setXYZ(k, tone.r, tone.g, tone.b);
  }
  ground.setAttribute('color', colors);
  ground.setAttribute('relief', relief);
  ground.computeVertexNormals();
  const values = {
    reef: { value: reef },
    farmed: {
      value: { fields: 1, delta: 1, valley: 0.75, cliffs: 0.7, snow: 0.35, islands: 0.2 }[route] ?? 0.12,
    },
    urban: { value: route === 'city' ? 1 : 0 },
    snowy: { value: Number(snowy) },
    wooded: { value: { atoll: 0.9, islands: 1, ridges: 0.75, city: 0.2, sound: 0.35 }[route] ?? 0.9 },
    sandy: { value: route === 'city' ? 0.2 : 1 },
  };
  const material = new T.ShaderMaterial({
    uniforms: { ...shared, ...values },
    vertexShader: landVertex,
    fragmentShader: landFragment,
    defines: { OCTAVES: 2 },
  });
  const island = new T.Group();
  island.add(new T.Mesh(ground, material));

  const amount = light ? 620 : 1500;
  // A house: walls and a gabled roof in one shape. Roof points sit above 0.5.
  const house = new T.BufferGeometry();
  {
    const p = [];
    const q = (...v) => {
      const [a, b, c, d] = v;
      p.push(...a, ...b, ...c, ...a, ...c, ...d);
    };
    const e = 0.5,
      o = 0.56;
    q([-e, -e, e], [e, -e, e], [e, 0.22, e], [-e, 0.22, e]);
    q([e, -e, -e], [-e, -e, -e], [-e, 0.22, -e], [e, 0.22, -e]);
    q([e, -e, e], [e, -e, -e], [e, 0.22, -e], [e, 0.22, e]);
    q([-e, -e, -e], [-e, -e, e], [-e, 0.22, e], [-e, 0.22, -e]);
    p.push(e, 0.22, e, e, 0.22, -e, e, 0.62, 0, -e, 0.22, -e, -e, 0.22, e, -e, 0.62, 0);
    q([-o, 0.19, o], [o, 0.19, o], [o, 0.66, 0], [-o, 0.66, 0]);
    q([o, 0.19, -o], [-o, 0.19, -o], [-o, 0.66, 0], [o, 0.66, 0]);
    house.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    house.computeVertexNormals();
  }
  const facade = `
    vec2 face=abs(facing.x)>abs(facing.z)?spot.zy:spot.xy;
    float grime=noiseAt(point.xz*1.7+point.y*2.);`;
  const windows = (cols, rows) => `
    vec2 grid=vec2(face.x*${cols},(spot.y+.5)*${rows});
    vec2 w=abs(fract(grid)-.5);
    float pane=(1.-smoothstep(.16,.21,w.x))*(1.-smoothstep(.22,.28,w.y))*step(abs(n.y),.4);
    float on=fract(sin(dot(floor(grid),vec2(37.2,62.3))+self*91.)*254.9);
    ground*=1.-.78*pane;
    glow+=vec3(1.,.55,.2)*pane*step(.62,on)*${night ? '1.5' : '.0'};
    glow+=lightTint*pane*pow(max(0.,dot(reflect(d,n),sun)),30.)*1.6;`;
  const homes = new T.InstancedMesh(
    house,
    lit(
      T,
      shared,
      facade +
        `
      bool roofed=spot.y>.185&&(abs(n.y)>.25);
      if(roofed){
        float course=.5+.5*sin(spot.y*95.);
        ground=mix(vec3(.36,.13,.075),vec3(.17,.17,.19),step(.6,self))*(.72+.5*grime)*(.84+.2*course);
        ${snowy ? 'ground=mix(ground,vec3(.86,.9,.95),.82);' : ''}
      }else{
        ground=hue*(.7+.42*grime);
        ` +
        windows('4.', '3.4') +
        `
      }`,
    ),
    amount,
  );
  const towers = new T.InstancedMesh(
    new T.BoxGeometry(),
    lit(
      T,
      shared,
      facade +
        `
      if(n.y>.5){
        vec2 e=abs(spot.xz);
        float rim=step(.455,max(e.x,e.y));
        float gap=noiseAt(point.xz*2.3+self*40.);
        vec3 deck=self<.4?vec3(.3,.12,.075):self<.7?vec3(.13,.135,.15):vec3(.24,.21,.18);
        ground=mix(deck,vec3(.36,.32,.27),rim)*(.55+.8*gap)*(.85+.2*sin(spot.z*70.));
        float vent=step(.41,abs(fract(spot.x*3.+self)-.5))*step(.3,abs(fract(spot.z*2.+self*3.)-.5));
        ground*=1.-.45*vent;
      }else{
        ground=hue*(.62+.5*grime)*(.7+.3*smoothstep(-.5,.1,spot.y));
        ground*=1.-.35*step(.46,abs(face.y));
        ` +
        windows('6.', '5.') +
        `
      }`,
    ),
    route === 'city' || route === 'harbour' ? amount : 1,
  );
  // Tree crowns: an uneven ball for broadleaves, a skirted spire for conifers.
  const conifer = snowy || route === 'sound' || route === 'ridges';
  const crown = conifer
    ? new T.CylinderGeometry(0.03, 0.5, 1, light ? 5 : 8, light ? 2 : 5)
    : new T.IcosahedronGeometry(0.5, light ? 1 : 2);
  {
    const v = crown.attributes.position;
    for (let j = 0; j < v.count; j++) {
      const x = v.getX(j),
        y = v.getY(j),
        z = v.getZ(j);
      const a = Math.atan2(z, x);
      const r = conifer
        ? 1 + 0.32 * Math.sign(sin((y + 0.5) * 15.7)) * (0.5 - y) + 0.12 * sin(a * 5)
        : 1 + 0.17 * sin(x * 13 + y * 5) * cos(z * 11 + y * 7) + 0.1 * sin(z * 23 + x * 9);
      v.setXYZ(j, x * r, conifer ? y : y * r * 0.86, z * r);
    }
    rounded(T, crown);
  }
  const trees = new T.InstancedMesh(
    crown,
    lit(
      T,
      shared,
      `
      float mottle=noiseAt(spot.xz*vec2(31.,37.)+spot.y*43.+self*60.);
      float skin=noiseAt(spot.zy*vec2(83.,71.)+self*20.);
      ground=hue*(.42+.75*mottle+.45*skin)*(.45+.75*smoothstep(-.5,.45,spot.y));
      n=normalize(n+vec3(mottle-.5,.35,skin-.5)*.9);
      ground+=hue*lightTint*pow(max(0.,dot(d,sun)),3.)*.5*shadow;
      ${snowy ? 'ground=mix(ground,vec3(.8,.85,.92),smoothstep(.1,.7,n.y+mottle-.5)*.8);' : ''}`,
    ),
    amount,
  );
  const marks = new T.InstancedMesh(
    new T.BoxGeometry(),
    lit(T, shared, `ground=hue*(.55+.8*noiseAt(point.xz*1.9+point.y));`),
    168,
  );
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-PI * 0.5),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: { power: { value: night ? 0.3 : 0.5 } },
      vertexShader: `varying vec2 at;varying float far;
        void main(){at=position.xz*2.;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);far=-p.z;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 at;varying float far;uniform float power;
        void main(){vec2 e=smoothstep(1.,.62,abs(at));gl_FragColor=vec4(.02,.025,.05,power*e.x*e.y*exp(-far*.004));}`,
    }),
    amount * 2,
  );
  const instance = new T.Object3D();
  const counts = new Map([homes, towers, trees, marks, shadows].map((m) => [m, 0]));
  function put(mesh, x, y, z, w, h, d, tint, angle = 0) {
    const index = counts.get(mesh);
    if (index >= mesh.instanceMatrix.count) return;
    instance.position.set(x, y, z);
    instance.scale.set(w, h, d);
    instance.rotation.y = angle;
    instance.updateMatrix();
    mesh.setMatrixAt(index, instance.matrix);
    if (tint) mesh.setColorAt(index, tint);
    counts.set(mesh, index + 1);
  }
  // Shadows fall away from the sun and lengthen as it sinks.
  const slant = min(3.4, 0.8 / max(0.12, color[9]));
  const bearing = Math.atan2(color[8], -1);
  function cast(x, y, z, w, h) {
    const reach = h * slant * 0.62;
    put(
      shadows,
      x - sin(bearing) * reach * 0.5,
      y + 0.62,
      z - cos(bearing) * reach * 0.5,
      w,
      1,
      reach + w * 0.8,
      null,
      bearing,
    );
  }
  const walls = [0xd8ccb4, 0xc9b594, 0xb79a7c, 0xe2dccd, 0xa98c74, 0x9c9384];
  function dwelling(x, z, size, angle) {
    const y = height(x, z);
    if (y < 1.2) return;
    const w = size * (1.25 + random() * 0.7),
      h = size * (0.85 + random() * 0.4);
    tone.set(walls[floor(random() * walls.length)]).multiplyScalar(0.8);
    put(homes, x, y + h * 0.5, z, w, h, size, tone, angle);
    cast(x, y, z, w * 0.95, h);
  }
  function wood(x, z, size) {
    const y = height(x, z);
    if (y < 1.3) return;
    const tall = conifer ? 1.9 : 1.05;
    tone
      .copy(low)
      .lerp(high, random() * 0.25)
      .multiplyScalar(0.5 + random() * 0.45);
    if (route === 'atoll' || route === 'islands') tone.lerp(new T.Color(0x2f5a22), 0.5);
    put(
      trees,
      x,
      y + size * tall * 0.42,
      z,
      size * (0.9 + random() * 0.3),
      size * tall,
      size,
      tone,
      random() * 6,
    );
    cast(x, y, z, size * 0.85, size * tall);
  }
  const road = (z) => {
    const s = (z * tau) / length;
    return 34 + sin(s * 2 + 1) * 52 + sin(s * 5) * 13;
  };
  if (route === 'city' || route === 'harbour') {
    const spanX = route === 'city' ? 250 : 205;
    for (let gx = -spanX; gx <= spanX; gx += 30)
      for (let gz = -406; gz < 420; gz += 28) {
        const z0 = gz,
          x0 = gx - sin(z0 * 0.0374) * 3;
        const centre = height(x0, z0);
        if (centre < 1.3 || (light && random() < 0.45)) continue;
        const ruined = route === 'city' && random() < 0.17;
        // Four terraces around a courtyard.
        for (const [ox, oz, w, d] of [
          [0, -8, 22, 5.4],
          [0, 8, 22, 5.4],
          [-8.4, 0, 5.4, 10],
          [8.4, 0, 5.4, 10],
        ]) {
          if (random() < 0.2) continue;
          const h = (route === 'city' ? 5 : 3) + random() * (route === 'city' ? 6.5 : 3.4);
          const x = x0 + ox,
            z = z0 + oz,
            y = height(x, z);
          if (y < 1.2) continue;
          tone
            .set(walls[floor(random() * walls.length)])
            .multiplyScalar((ruined ? 0.3 : 0.5) * (0.75 + random() * 0.5));
          put(towers, x, y + (ruined ? 0.3 : 0.5) * h - 0.6, z, w, h * (ruined ? 0.6 : 1), d, tone);
          cast(x, y, z, w, h);
        }
        if (route === 'harbour' || random() < 0.3)
          for (let k = 0; k < 3; k++) wood(x0 + random() * 8 - 4, z0 + random() * 6 - 3, 1.7 + random());
      }
  } else if (route !== 'sound' && route !== 'atoll' && route !== 'islands') {
    // Villages gather along the high road, with a church at the centre.
    for (let v = 0; v < (light ? 7 : 13); v++) {
      const vz = -400 + (v * 800) / (light ? 7 : 13) + random() * 24;
      const lane = v % 3 === 2 ? -96 - sin((vz * tau * 3) / length) * 37 : road(vz);
      const many = 7 + floor(random() * 9);
      for (let k = 0; k < many; k++) {
        const z = vz + (random() - 0.5) * 58;
        const along = v % 3 === 2 ? lane : road(z);
        dwelling(
          along + (k % 2 ? 1 : -1) * (4.2 + random() * 9),
          z,
          2.6 + random() * 1.5,
          (random() - 0.5) * 0.4 + (k % 3 ? 0 : PI / 2),
        );
      }
      const y = height(lane - 8, vz);
      if (y > 1.2) {
        tone.set(0xcfc4ae).multiplyScalar(0.75);
        put(homes, lane - 8, y + 2.2, vz, 8.5, 4.6, 4, tone);
        put(homes, lane - 13, y + 4.6, vz, 2.6, 10.6, 2.6, tone);
        cast(lane - 9, y, vz, 7, 7);
      }
    }
  }
  // Hedgerow trees, copses and woods.
  let cx = 0,
    cz = 0;
  const thick = route === 'city' ? 120 : route === 'harbour' ? 260 : amount;
  for (let i = 0; i < thick; i++) {
    if (i % 9 === 0) {
      cx = (random() - 0.5) * (random() < 0.6 ? 240 : 470);
      cz = (random() - 0.5) * (length - 32);
    }
    const u = random() * tau,
      r = Math.sqrt(random()) * (blocks ? 12 : 19);
    wood(cx + cos(u) * r, cz + sin(u) * r, 2.2 + random() * 3.1);
  }
  if (['delta', 'city', 'valley', 'snow'].includes(route)) {
    const stone = new T.Color(0x9a8f80);
    for (const z of [-225, 135, 341]) {
      const x = bend((z * tau) / length);
      const w = route === 'delta' ? 129 : 116;
      const y = route === 'delta' ? 4 : 7;
      put(marks, x, y, z, w, 0.8, 4.4, stone);
      cast(x, 0, z, w, 3);
      for (const dir of [-1, 1]) {
        put(marks, x, y + 0.7, z + dir * 2.1, w, 0.5, 0.26, stone);
        for (let k = -3; k <= 3; k++) {
          put(marks, x + w * k * 0.13, y * 0.45, z + dir * 1.5, 1.7, y, 1.2, stone);
          // Truss posts and braces over the water spans.
          if (route !== 'delta') {
            put(marks, x + w * k * 0.13, y + 2.4, z + dir * 2, 0.3, 4, 0.3, rock);
            put(marks, x + w * (k + 0.5) * 0.13, y + 4.4, z + dir * 2, w * 0.13, 0.3, 0.3, rock);
          }
        }
      }
    }
  }
  for (const [mesh, count] of counts) {
    mesh.count = count;
    mesh.visible = count > 0;
    mesh.frustumCulled = false;
    island.add(mesh);
  }
  shadows.renderOrder = 1;
  return { island, length, height };
}

export function makeHorizon(T, scene, stage, light, renderer) {
  const random = sequence(stage.seed);
  const color = skies[stage.sky];
  const night = stage.sky === 'night';
  const sun = new T.Vector3(color[8], color[9], -1).normalize();
  const grain = cloudNoise(T, random);
  const uniforms = {
    grain: { value: grain },
    weather: { value: weatherMap(T, stage.seed + 77) },
    drift: { value: 0 },
    sun: { value: sun },
    night: { value: Number(night) },
    cover: { value: color[10] },
  };
  for (const [i, key] of ['zenith', 'haze', 'shade', 'cloud', 'lightTint', 'sea'].entries()) {
    uniforms[key] = { value: new T.Color(color[i]) };
  }
  scene.fog = new T.FogExp2(color[1], night ? 0.0026 : 0.0022);
  scene.background = new T.Color(color[1]);
  const dome = new T.Mesh(
    new T.SphereGeometry(890, 32, 18),
    new T.ShaderMaterial({
      vertexShader: worldPosition,
      fragmentShader: skyFragment,
      uniforms,
      defines: { OCTAVES: light ? 3 : 5 },
      side: T.BackSide,
      depthWrite: false,
    }),
  );
  dome.renderOrder = -10;
  const sea = new T.Mesh(
    new T.PlaneGeometry(2520, 2520),
    new T.ShaderMaterial({
      vertexShader: worldPosition,
      fragmentShader: seaFragment,
      uniforms,
      defines: { OCTAVES: 2 },
    }),
  );
  sea.rotation.x = -PI / 2;
  const key = new T.DirectionalLight(color[4], night ? 1.5 : 3.4);
  key.position.copy(sun).multiplyScalar(60);
  const fill = new T.HemisphereLight(
    night ? 0x8babee : 0xdfeaff,
    night ? 0x223 : 0x6f6a52,
    night ? 0.7 : 0.85,
  );
  const edge = new T.DirectionalLight(0xbfe0ff, night ? 0.6 : 0.7);
  edge.position.set(-0.6, 0.7, 1);
  scene.add(dome, sea, key, fill, edge);
  const mirror = light ? null : ambience(T, renderer, scene, [dome], night ? 1.1 : 0.9);
  const cast = light
    ? null
    : sunlight(T, key, { size: 9, depth: 40, map: 1024, bias: -0.002, normalBias: 0.02 });
  scene.userData.look = {
    sun,
    light: uniforms.lightTint.value,
    reach: 0.5,
    shafts: night ? 0.2 : 0.2,
    bloom: night ? 0.7 : 0.3,
    saturation: 1.1,
    contrast: 0.3,
    vignette: 0.3,
    low: night ? [0, 0.003, 0.018] : [0.002, 0.004, 0.014],
    high: [0.016, 0.008, -0.01],
  };
  const { island, length, height } = tile(T, stage, color, light, random, grain, uniforms);
  const far = island.clone();
  scene.add(island, far);

  // Heaped clouds. Each has a flat base and rounded towers, and is lit by its
  // own shape as well as by the sun behind or beside it.
  const amount = light ? 70 : 230;
  const shape = new T.InstancedBufferGeometry();
  shape.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  const at = new T.InstancedBufferAttribute(new Float32Array(amount * 4), 4).setUsage(T.DynamicDrawUsage);
  const kind = new T.InstancedBufferAttribute(new Float32Array(amount * 4), 4).setUsage(T.DynamicDrawUsage);
  shape.setAttribute('at', at);
  shape.setAttribute('kind', kind);
  const clouds = new T.Mesh(
    shape,
    new T.ShaderMaterial({
      uniforms: { ...uniforms, puffs: { value: puffSheet(T) } },
      defines: { OCTAVES: 2 },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute vec4 at, kind;
        varying vec3 point;
        varying vec2 uvAt;
        varying vec4 sort;
        void main(){
          vec4 eye=viewMatrix*vec4(at.xyz,1.);
          float c=cos(kind.x),s=sin(kind.x);
          vec2 p=position.xy;
          uvAt=p;
          eye.xy+=vec2(c*p.x-s*p.y,s*p.x+c*p.y)*at.w*vec2(1.,.82);
          sort=kind;
          point=at.xyz+vec3(0.,p.y*at.w*.5,0.);
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader:
        field +
        `
        varying vec2 uvAt;
        varying vec4 sort;
        uniform sampler2D puffs;
        void main(){
          vec2 cell=vec2(mod(sort.y,4.),0.);
          vec3 m=texture2D(puffs,(cell+.5+uvAt*.49)/vec2(4.,2.)).rgb;
          float a=smoothstep(.03,.95,m.r+.25*(1.-dot(uvAt,uvAt)))*smoothstep(1.,.55,length(uvAt))*sort.w;
          if(a<.004)discard;
          vec3 to=point-cameraPosition;
          float dist=length(to);
          vec3 d=to/dist;
          float height=clamp(sort.z+uvAt.y*.22,0.,1.);
          float light=clamp(.1+.62*height+.5*(m.g-.5)+(m.b-.5)*.12,0.,1.);
          vec3 c=mix(shade*mix(vec3(1.),haze,.3),cloud*1.12,light);
          float rim=pow(max(0.,dot(d,sun)),6.);
          c+=lightTint*rim*.34*(1.-night*.6);
          c+=lightTint*light*light*.1*(1.-night);
          c=air(c,d,dist,.0021);
          gl_FragColor=vec4(c,a*smoothstep(4.,42.,dist));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  clouds.frustumCulled = false;
  clouds.renderOrder = 2;
  scene.add(clouds);
  const banks = [];
  while (banks.length < amount) {
    const side = banks.length % 2 ? 1 : -1;
    const spot = (random() < 0.2 ? 24 : 78) + random() * 230;
    const bx = side * spot,
      by = 52 + random() * 34 + (spot < 60 ? 22 : 0),
      bz = random() * 760;
    const size = 20 + random() * 26;
    const parts = light ? 7 : 15;
    for (let k = 0; k < parts && banks.length < amount; k++) {
      const u = random() * 2 - 1,
        lift = (1 - u * u) * random();
      banks.push({
        x: bx + u * size * 1.5,
        y: by + lift * size * 0.85,
        z: bz + (random() - 0.5) * size * 0.9,
        size: size * (0.42 + 0.3 * random()) * (1 - 0.22 * lift),
        turn: random() * 6.28,
        frame: floor(random() * 4),
        level: 0.12 + 0.88 * lift,
        now: 0,
      });
    }
  }
  const tick = (distance) => {
    uniforms.drift.value = distance;
    const wrap = distance % length;
    island.position.z = wrap - length * 0.5 + 56;
    far.position.z = island.position.z - length;
    for (const b of banks) b.now = ((distance * 0.84 + b.z) % 760) - 714;
    banks.sort((a, b) => a.now - b.now);
    for (const [i, b] of banks.entries()) {
      at.setXYZW(i, b.x, b.y, b.now, b.size);
      kind.setXYZW(i, b.turn, b.frame, b.level, smooth((b.now + 714) / 120) * color[10] * 1.5 + 0.25);
    }
    at.needsUpdate = kind.needsUpdate = true;
  };
  tick.follow = (p) => cast?.(p.x, p.y, p.z);
  // Ground height under a point in world space, for falling wreckage.
  tick.floor = (x, z) => {
    const wrap = uniforms.drift.value % length;
    let local = z - (wrap - length * 0.5 + 56);
    while (local < -length / 2) local += length;
    return Math.max(0.3, height(x, local));
  };
  tick.night = night;
  tick.tones = { sun: uniforms.lightTint.value, shade: uniforms.shade.value, haze: uniforms.haze.value };
  tick.dispose = () => mirror?.dispose();
  return tick;
}
