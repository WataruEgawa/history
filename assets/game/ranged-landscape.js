import { seedFor } from './ranged-play.js';
import { cards, leaves as paintLeaves, leafMaterial } from './foliage.js';
import { weatherMap } from './naval-sea.js';
import { ambience, rounded, sunlight as castSun } from './finish.js';

const { PI, sin, cos, min, max, abs, floor } = Math;
const tau = PI * 2;
const ridgeLine = (x) =>
  0.48 * sin(x * 0.79) + 0.28 * sin(x * 1.75) + 0.19 * sin(x * 4.75) + 0.05 * sin(x * 12.52);

// Zenith, horizon, light, distant haze, grass, earth, foliage, masonry.
const palettes = {
  dawn: [0x3d6c92, 0xffcf9a, 0xffd49a, 0xc3a99a, 0x7d8a44, 0x9a7a58, 0xd8dcc4, 0xb3a48e],
  amber: [0x2c4f78, 0xffb870, 0xffb35c, 0xc39374, 0xa98a44, 0xa67c50, 0xffe2b8, 0xb99a72],
  mist: [0x6d8296, 0xe9e4da, 0xffe6c8, 0xb3bcc2, 0x6c7c48, 0x7c6b58, 0xd6dcd2, 0x8f8c86],
  night: [0x0a1226, 0x3d5270, 0xc6dcff, 0x26364e, 0x56663c, 0x6a5b4a, 0xb8c4b8, 0x837f7a],
  rose: [0x46507f, 0xffb693, 0xffac84, 0xb58b8a, 0x9a7f4a, 0x93694f, 0xffdcc0, 0xb8937e],
  rain: [0x3a4a5e, 0xa9b9c0, 0xc6d2da, 0x7d8c98, 0x5f7040, 0x64533f, 0xc4d0c4, 0x7f7c78],
};

function skyDome(T, scene, clock, tile, colors, sky, sun) {
  const wet = sky === 'rain' ? 1 : sky === 'mist' ? 0.72 : 0;
  const dome = new T.Mesh(
    new T.SphereGeometry(210, 32, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        clock,
        tile: { value: tile },
        sky: { value: new T.Color(colors[0]) },
        haze: { value: new T.Color(colors[1]) },
        light: { value: new T.Color(colors[2]) },
        sun: { value: sun },
        night: { value: Number(sky === 'night') },
        wet: { value: wet },
      },
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 ray;
      uniform float clock,night,wet;
      uniform sampler2D tile;
      uniform vec3 sky,haze,light,sun;
      float mass(vec2 p){
        float a=texture2D(tile,p).r,b=texture2D(tile,p*2.7+.31).r,c=texture2D(tile,p*7.3+.77).r;
        return a*.58+b*.28+c*.14;
      }
      void main(){
        vec3 d=normalize(ray);
        float h=max(0.,d.y),away=length(sun-d);
        float to=max(0.,dot(d,sun));
        vec3 c=mix(haze,sky,pow(smoothstep(-.02,.75,h),.62));
        c=mix(c,haze*.75+light*.5,pow(to,5.)*(1.-smoothstep(.0,.6,h))*(1.-wet)*(1.-.7*night));
        vec2 uv=d.xy*232.;
        float stars=fract(sin(dot(floor(uv),vec2(52.31,11.71)))*7173.7);
        c+=night*step(.985,stars)*(1.-smoothstep(.01,.24,length(fract(uv)-.5)))*smoothstep(0.,.3,h)*1.8;
        float open=1.-wet*.9;
        c+=light*(.03/(.05+away)+.55*exp(-away*16.))*open*(1.-night*.35);
        c+=light*9.*(1.-smoothstep(.03,.034,away))*open;
        // Two decks of cloud drift at different speeds.
        for(int k=0;k<2;k++){
          float low=float(k);
          vec2 p=d.xz/(h+mix(.16,.09,low))*mix(.21,.115,low)+vec2(.0016,.0024)*clock*(1.+low)+low*.4;
          float m=mass(p);
          float edge=mix(.55,.5,low)-wet*.16;
          float density=smoothstep(edge,edge+.17,m);
          float toward=mass(p+normalize(sun.xz)*.022);
          float thick=smoothstep(edge,edge+.32,m);
          float lit=clamp(.95-thick*.85+(m-toward)*4.2,0.,1.);
          vec3 dark=mix(sky*.62,haze*.56,.45)*(1.-.3*wet);
          vec3 bright=mix(haze*1.06,light,.42)*(1.-night*.72)*(1.-wet*.25);
          vec3 cloud=mix(dark,bright,lit)+light*exp(-away*4.)*(1.-thick)*.95*open*(1.-night*.6);
          c=mix(c,mix(haze,cloud,smoothstep(0.,.2,h)),density*smoothstep(0.,.09,h)*mix(.72,.93,low));
        }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  dome.renderOrder = -10;
  scene.add(dome);
  return dome;
}

// A static batch for the land and structures, a second for moving foliage,
// and a third for lantern light. Coordinates are in metres in the scene.
function batch(T, scene, material) {
  const points = [],
    tints = [],
    kinds = [],
    normals = [];
  const tint = new T.Color();
  const ab = new T.Vector3(),
    ac = new T.Vector3();
  let kind = 0;
  // Kinds: 0 bare rock, 1 dressed stone, 2 timber, 3 cloth, 4 roof tiles,
  // 5 far hills.
  function paint(color, light = 1, surface = kind) {
    tint.set(color).multiplyScalar(light);
    kind = surface;
  }
  function tri(a, b, c, round) {
    ab.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    ac.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    ab.cross(ac).normalize();
    for (const [i, v] of [a, b, c].entries()) {
      points.push(...v);
      tints.push(tint.r, tint.g, tint.b);
      kinds.push(kind);
      if (round) normals.push(...round[i]);
      else normals.push(ab.x, ab.y, ab.z);
    }
  }
  function quad(a, b, c, d) {
    tri(a, b, c);
    tri(a, c, d);
  }
  function box(x, y, z, w, h, d) {
    const l = x - w / 2,
      r = x + w / 2,
      top = y + h,
      front = z + d / 2,
      back = z - d / 2;
    const a = [l, y, front],
      b = [r, y, front],
      c = [r, top, front],
      e = [l, top, front];
    const i = [l, y, back],
      j = [r, y, back],
      k = [r, top, back],
      m = [l, top, back];
    quad(a, b, c, e);
    quad(j, i, m, k);
    quad(e, c, k, m);
    quad(i, a, e, m);
    quad(b, j, k, c);
  }
  function cone(x, y, z, r, h, tip = 0, n = 7, stretch = 1, round = n > 9) {
    const point = (i, k, l) => [x + cos((i * tau) / n) * k, y + l, z + sin((i * tau) / n) * k * stretch];
    for (let i = 0; i < n; i++) {
      const a = point(i + 1, r, 0),
        b = point(i, r, 0),
        c = point(i, tip, h);
      const slope = (r - tip) / Math.hypot(h, r - tip);
      const out = (k) => {
        const u = (k * tau) / n,
          l = Math.hypot(1, slope);
        return [cos(u) / l, slope / l, sin(u) / l];
      };
      const p = round && out(i + 1),
        q = round && out(i);
      tri(a, b, c, round && [p, q, q]);
      if (tip) {
        const d = point(i + 1, tip, h);
        tri(a, c, d, round && [p, q, p]);
        tri(c, [x, y + h, z], d);
      }
    }
  }
  function mount(name) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
    g.setAttribute('kind', new T.Float32BufferAttribute(kinds, 1));
    g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    scene.add(mesh);
    points.length = tints.length = kinds.length = normals.length = 0;
    return mesh;
  }
  return { paint, tri, quad, box, cone, mount };
}

const detail = `
  uniform sampler2D dust;
  varying vec3 spot, ways;
  float g(vec2 p){return texture2D(dust,p).r;}
`;
function surfaces(T, tile, clock, wind = false, zoom = 1) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.92 });
  const sway = `
    float flutter=sin(position.z*1.4+position.x*3.+clock*4.5)*cos(position.x*.63+clock*.86);
    transformed.z+=.13*flutter;
    transformed.y+=.04*sin(clock*3.4+position.x*4.);`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.dust = { value: tile };
    shader.uniforms.clock = clock;
    shader.vertexShader =
      'attribute float kind;varying float sort;varying vec3 spot,ways;uniform float clock;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nspot=position' +
          (zoom === 1 ? '' : '*length(instanceMatrix[0].xyz)+instanceMatrix[3].xyz') +
          ';ways=normal;sort=kind;' +
          (wind ? sway : ''),
      );
    shader.fragmentShader =
      detail +
      'varying float sort;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        vec3 w=abs(normalize(ways));
        vec2 f=w.y>.75?spot.xz:w.x>w.z?spot.zy:spot.xy;
        float a=g(f*.045),b=g(f*.21+.3),c=g(f*.93+.6);
        vec2 dent=(texture2D(dust,f*.19).gb-.5)*1.3+(texture2D(dust,f*.8).gb-.5)*.8;
        float cut=0.;
        if(sort<.5){
          float bed=g(vec2(f.y*.21+a*.6,.2+f.x*.01));
          float crack=smoothstep(.0,.13,abs(g(f*vec2(.13,.06)+5.)*2.-1.));
          diffuseColor.rgb*=(.32+.62*bed+.4*a)*(.5+.75*c)*(.4+.6*crack);
          float seam=smoothstep(.0,.09,abs(g(f.yx*vec2(.31,.11)+2.)*2.-1.));
          diffuseColor.rgb*=.62+.38*seam;
          dent*=1.7;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1,.12,.045)*(.6+c),smoothstep(.62,.95,w.y*.75+b*.4)*.6);
        }else if(sort<1.5){
          // Coursed blocks with rubbed corners and lichen.
          vec2 q=(w.x>.05&&w.z>.05&&w.y<.75)?vec2(atan(ways.z,ways.x)*4.2,spot.y*1.35):f*vec2(1.05,1.35);
          q.x+=.5*mod(floor(q.y),2.);
          vec2 id=floor(q),e=abs(fract(q)-.5);
          float each=fract(sin(dot(id,vec2(12.7,78.2)))*437.5);
          cut=smoothstep(.42,.49,max(e.x*1.02,e.y))*(.6+.7*b);
          diffuseColor.rgb*=(.6+.5*each)*(.5+.55*b+.4*c)*(1.-.62*cut);
          float weep=g(vec2(f.x*.4,f.y*.025));
          diffuseColor.rgb*=.72+.5*weep;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.13,.055),smoothstep(.58,.72,a*.6+b*.45)*.5);
          dent*=.7;
        }else if(sort<2.5){
          float rings=g(vec2((w.x>w.z?spot.z:spot.x)*2.7,spot.y*.12+spot.z*.05));
          diffuseColor.rgb*=.45+.75*rings+.3*c;
          dent*=.4;
        }else if(sort<3.5){
          float weave=.94+.06*sin(spot.x*260.)*sin(spot.y*260.);
          diffuseColor.rgb*=weave*(.72+.45*b)*(.9+.2*c);
          dent*=.25;
        }else if(sort<4.5){
          vec2 t=vec2(atan(ways.z,ways.x)*7.,spot.y*7.);
          float lip=fract(t.y),bar=abs(fract(t.x)-.5)*2.;
          diffuseColor.rgb*=(.55+.6*b)*(.5+.6*(1.-bar*bar))*(.55+.5*smoothstep(0.,.35,lip));
        }else{
          diffuseColor.rgb*=.6+.7*g(spot.xy*vec2(.012,.034))+.25*g(spot.xy*.05);
          dent*=.0;
        }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
        vec3 push=w.y>.75?vec3(dent.x,0.,dent.y):w.x>w.z?vec3(0.,dent.y,dent.x):vec3(dent.x,dent.y,0.);
        normal=normalize(normal-(viewMatrix*vec4(push,0.)).xyz*.95);`,
        );
  };
  mat.customProgramCacheKey = () => (wind ? 'ranged-cloth' : 'ranged-stone') + zoom;
  return mat;
}

// Turf, trodden earth, wheel ruts and puddles, blended by the road's course.
function turf(T, tile, wet, grass, earth, bare) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.dust = { value: tile };
    shader.uniforms.grassTone = { value: new T.Color(grass) };
    shader.uniforms.earthTone = { value: new T.Color(earth) };
    shader.vertexShader =
      'attribute float beside;varying float off;varying vec3 spot,ways;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nspot=position;ways=normal;off=beside;',
      );
    shader.fragmentShader =
      detail +
      'varying float off;uniform vec3 grassTone,earthTone;\n' +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
        vec2 q=spot.xz;
        float a=g(q*.021),b=g(q*.083+.3),c=g(q*.37+.7),d=g(q*1.27),e=g(q*4.1);
        float side=abs(off);
        float worn=1.-smoothstep(1.5,3.1,side+(b-.5)*3.4+(c-.5)*1.4);
        float bald=smoothstep(.56,.68,b*.6+c*.45);
        float ground=clamp(max(worn,bald*${bare.toFixed(2)}),0.,1.);
        vec3 soil=earthTone*(.42+.42*b+.38*d)*(.72+.5*e);
        float pebble=smoothstep(.69,.75,g(q*2.3+.4))*smoothstep(.4,.6,c);
        soil=mix(soil,earthTone*vec3(1.35,1.32,1.3)*(.6+.5*e),pebble*.75);
        vec3 blade=mix(grassTone*vec3(.62,.72,.5),grassTone*vec3(1.18,1.08,.8),smoothstep(.3,.7,a*.6+c*.5));
        blade*=(.5+.5*d)*(.55+.75*e);
        float leafy=smoothstep(.2,.75,g(q*vec2(7.3,3.1)));
        blade*=.7+.5*leafy;
        diffuseColor.rgb=mix(blade,soil,ground);
        float rut=worn*(1.-smoothstep(.0,.34,abs(side-.78+(c-.5)*.3)));
        diffuseColor.rgb*=1.-.34*rut;
        float pool=smoothstep(.5,.6,(1.-b)*.75+rut*.34-(c-.5)*.3)*worn*${wet.toFixed(2)};
        diffuseColor.rgb*=1.-${(wet * 0.32).toFixed(2)}-.4*pool;
        #include <roughnessmap_fragment>
        roughnessFactor=mix(mix(.97,.6,${wet.toFixed(2)}*ground),.05,pool);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
        vec2 lump=(texture2D(dust,q*.37+.7).gb-.5)*1.1+(texture2D(dust,q*1.27).gb-.5)*1.2+(texture2D(dust,q*4.1).gb-.5)*.8;
        normal=normalize(normal-(viewMatrix*vec4(lump.x,0.,lump.y,0.)).xyz*(1.-pool)*.85);`,
        );
  };
  mat.customProgramCacheKey = () => 'turf' + wet + bare;
  return mat;
}

export function landscape({ T, renderer, scene, stage, quality, reducedMotion }) {
  let seed = seedFor(stage.id);
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const light = quality === 'light';
  const colors = palettes[stage.sky];
  const [, , sunlight, haze, grass, earth, leaf, stone] = colors;
  const wood = 0x50322a;
  const { land } = stage;
  const bridge = land === 'bridge',
    coast = land === 'shore',
    ruins = land === 'fort',
    forest = land === 'forest',
    steep = land === 'pass',
    dunes = land === 'dunes';
  const night = stage.sky === 'night',
    east = stage.country === 'JP' || stage.country === 'CN';
  const water = bridge || coast || steep;
  const clock = { value: 0 },
    tile = weatherMap(T, seed % 9999);
  const wetness = stage.sky === 'rain' ? 1 : stage.sky === 'mist' ? 0.35 : 0;
  const canopy = woods(T, scene, stage, clock, light, colors);
  // The painted sun, the light that casts shadows and the shafts all agree.
  const sun = new T.Vector3(0.112, night ? 0.3 : 0.2, -1).normalize();
  const dome = skyDome(T, scene, clock, tile, colors, stage.sky, sun);
  scene.background = new T.Color(haze);
  scene.fog = new T.FogExp2(
    new T.Color(haze).lerp(new T.Color(colors[1]), 0.35),
    stage.sky === 'mist' ? 0.02 : stage.sky === 'rain' ? 0.015 : night ? 0.0115 : 0.0085,
  );
  const mirror = light ? null : ambience(T, renderer, scene, [dome], night ? 0.75 : 0.62);
  const hemi = new T.HemisphereLight(
    night ? 0x7c98cc : new T.Color(colors[1]).lerp(new T.Color(0xdfeaff), 0.6),
    night ? 0x1a2030 : new T.Color(earth).multiplyScalar(0.6),
    (night ? 1.25 : wetness ? 1.35 : 0.72) * (light ? 1.7 : 1),
  );
  const key = new T.DirectionalLight(sunlight, night ? 3 : wetness > 0.5 ? 1.2 : wetness ? 2 : 3.6);
  key.position.set(0.52, night ? 0.72 : 0.5, -1).multiplyScalar(20);
  const followSun = light ? null : castSun(T, key, { size: 21, depth: 60, bias: -0.0007, normalBias: 0.035 });
  // Light returned by the sky behind the viewer keeps faces readable.
  const rim = new T.DirectionalLight(night ? 0x6f8fd0 : 0xcfdcf2, night ? 1.05 : 0.85);
  rim.position.set(-5, 5, 9);
  scene.add(hemi, key, rim);
  scene.userData.look = {
    sun: wetness > 0.5 ? null : sun,
    light: new T.Color(sunlight),
    reach: 0.55,
    shafts: night ? 0.22 : wetness ? 0.2 : 0.42,
    bloom: night ? 0.75 : 0.4,
    saturation: night ? 0.92 : 1.06,
    contrast: 0.3,
    vignette: 0.42,
    low: night ? [0.002, 0.005, 0.014] : [0.004, 0.004, 0.012],
    high: night ? [0.004, 0.006, 0.01] : [0.018, 0.009, -0.01],
  };

  const slope = land === 'ridge' ? 0.075 : steep ? 0.046 : 0;
  const bend = (seed % 2 ? 1 : -1) * (forest || steep ? 3.4 : 2.1);
  function road(d) {
    return bridge ? 0 : bend * sin(d * 0.083);
  }
  function height(x, d) {
    const local = x - road(d),
      edge = abs(local);
    const low = 0.14 * sin(d * 0.32);
    const slopeY = min(d, 31) * slope;
    if (bridge) return -0.56 + max(0, edge - 12) * 0.34 + max(0, d - 36) * 0.24;
    if ((coast || steep) && local > 3.7) return -min(3, (local - 3.7) * 0.47) + low;
    const bank = max(0, edge - (ruins ? 6 : 3.8));
    const roughness = 1.64 + 1.8 * (dunes || steep);
    return (
      low +
      slopeY +
      bank * (steep ? 0.34 : forest ? 0.14 : 0.02) +
      min(1, bank * 0.14) *
        roughness *
        (0.51 * ridgeLine(x * 0.6 + d * 0.23) + 0.57 * ridgeLine(d * 0.32 - x * 0.07))
    );
  }
  function ground(x, d) {
    return [x, height(x, d), -d];
  }
  const world = batch(T, scene, surfaces(T, tile, clock));
  const leaves = batch(T, scene, surfaces(T, tile, clock, true));
  const stones = boulders(T, scene, tile, stone, light);
  const rock = (x, y, z, r, tall) => stones.add(x, y, z, r, tall, rand());
  const lamps = batch(T, scene, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  // Faceted silhouettes are layered independently of the traversable track.
  const horizon = seed % 300;
  for (let band = 0; band < 3; band++) {
    const d = 115 - band * 25;
    for (let x = -160; x < 160; x += 1) {
      const peak = (u) => [
        u,
        4 +
          (band === 0 ? 9 : band === 1 ? 4 : 1) +
          (6 + band * 0.5) * ridgeLine(0.113 * u + horizon + band * 18) +
          (steep && u < 0 ? 14 : 0),
        -d + ridgeLine(u) * 2,
      ];
      world.paint(stone, night ? 0.3 : 0.62, 5);
      world.quad([x, -9, -d], [x + 1, -9, -d], peak(x + 1), peak(x));
    }
  }
  // One smooth sheet for the ground, finest beside the road.
  {
    const across = [];
    for (let x = -74; x <= 74; x += abs(x) < 13 ? (light ? 1 : 0.5) : 2) across.push(x);
    const along = [];
    for (let d = -10; d <= 92; d += d < 34 ? (light ? 1 : 0.6) : 2) along.push(d);
    const w = across.length;
    const p = [],
      off = [],
      index = [],
      tone = [];
    for (const [i, d] of along.entries())
      for (const [j, x] of across.entries()) {
        const dip = 0.05 * sin(x * 3.1 + d) * cos(d * 2.3 - x);
        p.push(x, height(x, d) + (bridge ? 0 : dip * min(1, abs(x - road(d)) * 0.4)), -d);
        off.push(bridge ? 9 : x - road(d));
        tone.push(1, 1, 1);
        if (i && j) {
          const k = i * w + j;
          index.push(k - w - 1, k - w, k - 1, k - 1, k - w, k);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(tone, 3));
    g.setAttribute('beside', new T.Float32BufferAttribute(off, 1));
    g.setIndex(index);
    g.computeVertexNormals();
    const field = new T.Mesh(g, turf(T, tile, wetness, grass, earth, dunes ? 0.95 : steep ? 0.7 : 0.4));
    field.name = 'Ranged · ground';
    field.receiveShadow = true;
    scene.add(field);
  }
  // Broken walls and rooflines identify the destination even at a distance.
  const towers = [];
  function tower(x, d, h, r) {
    const y = height(x, d) - 0.5;
    const n = light ? 12 : 22;
    world.paint(stone, 0.95, 1);
    world.cone(x, y, -d, r * 1.17, h, r, n);
    world.cone(x, y, -d, r * 1.32, 0.9, r * 1.2, n);
    world.cone(x, y + h - 0.7, -d, r * 1.02, 0.5, r * 1.16, n);
    world.cone(x, y + h - 0.2, -d, r * 1.16, 0.5, r * 1.16, n);
    if (east) {
      for (let i = 0; i < 2; i++) {
        const scale = r * (1.5 - i * 0.36),
          py = y + h + 0.3 + i * 2.05;
        world.paint(0xb8a68a, 0.85, 2);
        world.box(x, py, -d, scale, 1.6, scale);
        world.paint(0x4a2c1e, 1, 2);
        for (const sx of [-1, 0, 1])
          for (const sz of [-1, 1]) {
            world.box(x + (sx * scale) / 2, py, -d + (sz * scale) / 2, 0.16, 1.62, 0.16);
            world.box(x + (sz * scale) / 2, py, -d + (sx * scale) / 2, 0.16, 1.62, 0.16);
          }
        world.box(x, py + 1.45, -d, scale * 1.5, 0.12, scale * 1.5);
        // Swept eaves in three courses.
        world.paint(0x39424c, 0.9, 4);
        for (let k = 0; k < 3; k++)
          world.cone(x, py + 1.5 + k * 0.28, -d, scale * (1.32 - k * 0.3), 0.34, scale * (1.02 - k * 0.3), 4);
      }
    } else if (ruins || bridge) {
      world.paint(stone, 0.92, 1);
      for (let k = 0; k < 12; k++)
        if (rand() > 0.14)
          world.box(
            x + r * 1.06 * cos((tau * k) / 12),
            y + h + 0.25,
            -d + r * 1.06 * sin((tau * k) / 12),
            0.6,
            0.7 + rand() * 0.4,
            0.6,
          );
    } else {
      world.paint(0x6b3a2c, 0.85, 4);
      world.cone(x, y + h + 0.25, -d, r * 1.34, r * 1.6, 0, n);
    }
    // Arrow loops, deep in shadow, some with a lamp behind them.
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6 + PI / 6;
      const lit = night && i % 2 === 0;
      lamps.paint(lit ? 0xffa552 : 0x120e0c, lit ? 2.4 : 1);
      const k = 1.05 * r;
      lamps.box(x + k * cos(a), y + h * 0.62, -d + k * sin(a), lit ? 0.3 : 0.18, 0.9, lit ? 0.3 : 0.18);
    }
    towers.push([x, y + h, -d]);
  }
  function banner(x, d, h) {
    const y = bridge && abs(x) < 3 ? 0 : height(x, d);
    world.paint(wood, 1, 2);
    world.box(x, y - 0.25, -d, 0.063, h + 0.29, 0.063);
    world.paint(0xc28843);
    world.cone(x, y + h, -d, 0.07, 0.29, 0, 10);
    const top = y + h - 0.15;
    const red = stage.sky === 'rose' ? 0xb8622a : night ? 0x2a4f78 : 0x8b1823;
    const edge = (i, base) => [
      x + 0.155 * i,
      top - base * (i === 8 ? 0.376 : 0.62) + 0.13 * sin(i * 0.44),
      -d + 0.083 * sin(i * 1.31),
    ];
    for (let i = 0; i < 8; i++) {
      leaves.paint(i === 1 ? 0xbb9442 : red, 1, 3);
      leaves.quad(edge(i, 1), edge(i + 1, 1), edge(i + 1, 0), edge(i, 0));
      if (i < 7) {
        leaves.paint(0xc99f58, 0.83, 3);
        leaves.quad(edge(i, 1), edge(i + 1, 1), edge(i + 1, 1.044), edge(i, 1.044));
      }
    }
  }
  for (const side of [-1, 1]) {
    if ((steep || coast) && side > 0) continue;
    if (ruins || bridge) {
      for (let i = 0; i < 15; i++) {
        const x = side * (i * 2 + 5),
          d = 38 + side * 2;
        world.paint(stone, 0.92, 1);
        world.box(x, height(x, d) - 1.7, -d, 2.02, 6.1, 1.74);
        world.box(x, height(x, d) + 4.2, -d, 2.02, 0.22, 2);
        if (rand() > 0.16) world.box(x, height(x, d) + 4.4, -d + 0.6, 1, 0.85, 0.5);
      }
      tower(side * 5.7, 38 + side * 2, 8.8, 2.46);
      tower(side * 23, 38 + side * 2, 6.4, 2.16);
      banner(side * 3.64, 34, 6.25);
    }
    if (forest)
      for (let i = 0; i < 55; i++) {
        const x = road(i) + side * (5.7 + rand() * 6);
        canopy.tree(x, height(x, i), i, 6.8 + rand() * 6.8, false);
      }
    const many = light ? 68 : 113;
    for (let i = 0; i < many; i++) {
      const d = rand() * 71,
        x = road(d) + side * ((bridge ? 16 : 6) + rand() * 39);
      const y = height(x, d);
      if ((steep && rand() > 0.22) || rand() < (dunes ? 0.63 : 0.13)) {
        const r = 1.32 + rand() * 2.3;
        rock(x, y + r * 0.1, -d, r, steep ? 1.5 : 0.6 + rand() * 0.5);
      } else if (stage.country === 'ZA' || stage.country === 'IT' || dunes) {
        canopy.tree(x, y, d, 3.3 + rand() * 3.6, false);
      } else canopy.tree(x, y, d, 3.8 + rand() * 6.7, rand() < 0.67);
    }
  }
  if (!ruins && !bridge && !steep && !dunes) {
    if (!coast && stage.year > 650 && stage.country !== 'ZA' && stage.country !== 'NZ')
      tower(-11, 39, 7.3, 2.8);
    // Campaign tents with ridge poles, guy ropes and open doors.
    for (let i = 0; i < 16; i++) {
      const x = (coast || i % 2 ? -1 : 1) * (7 + rand() * 19),
        d = 21 + rand() * 25;
      const y = height(x, d) - 0.15;
      const r = 1.5 + rand() * 0.7,
        h = 2.2 + rand() * 0.6;
      world.paint(i % 4 === 0 ? 0x8e4a3a : 0xb9a888, 0.8 + 0.2 * rand(), 3);
      world.cone(x, y, -d, r, h * 0.42, r * 0.93, 16);
      world.cone(x, y + h * 0.42, -d, r * 1.05, h * 0.62, 0.05, 16);
      world.paint(wood, 1, 2);
      world.box(x, y + h, -d, 0.06, 0.5, 0.06);
      lamps.paint(0x17110d);
      lamps.box(x - Math.sign(x) * r * 0.7, y, -d + r * 0.72, 0.5, h * 0.4, 0.06);
    }
  }
  for (let i = 0; i < (forest || coast ? 3 : 5); i++) {
    const d = i * 6.7 + 4.1;
    const x = road(d) + (i % 2 && !coast && !steep ? 1 : -1) * (bridge ? 2.55 : 4.72 + rand());
    banner(x, d, 2.8 + rand() * 0.85);
  }
  if (bridge) {
    for (let i = -12; i <= 68; i++) {
      world.paint(i % 2 ? 0x8a6c50 : 0x7c5f47, 0.7 + 0.3 * rand(), 2);
      world.box(0, -0.36, -i * 0.58, 5.65, 0.36, 0.548);
      if (i % 4 === 0)
        for (const s of [-1, 1]) {
          world.paint(wood, 1.3, 2);
          world.box(s * 2.68, -1, -i * 0.58, 0.26, 2.15, 0.26);
        }
    }
    for (const side of [-1, 1]) world.box(side * 2.68, 0.78, -16, 0.23, 0.158, 44);
  }
  if (water) {
    const surface = new T.Mesh(
      new T.PlaneGeometry(148, 110),
      new T.ShaderMaterial({
        uniforms: {
          tile: { value: tile },
          clock,
          mirror: { value: new T.Color(colors[1]).lerp(new T.Color(haze), 0.4) },
          light: { value: new T.Color(sunlight) },
          deep: { value: new T.Color(colors[0]) },
          sun: { value: sun },
        },
        vertexShader: `varying vec3 p;
      void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying vec3 p;uniform sampler2D tile;uniform float clock;uniform vec3 mirror,light,sun,deep;
      void main(){
        vec3 e=p-cameraPosition;
        float dist=length(e);
        vec3 d=e/dist;
        float near=1.-smoothstep(8.,60.,dist);
        vec2 a=texture2D(tile,p.xz*vec2(.043,.071)+clock*vec2(.006,.011)).gb-.5;
        vec2 b=texture2D(tile,p.zx*vec2(.13,.17)-clock*vec2(.013,.009)).gb-.5;
        vec2 c2=texture2D(tile,p.xz*.41+clock*vec2(.021,-.017)).gb-.5;
        vec2 r=a*.5+b.yx*.5*(.3+.7*near)+c2*.35*near;
        vec3 n=normalize(vec3(r.x*.62,1.,r.y*.62));
        vec3 q=reflect(d,n);
        float fres=.03+.97*pow(1.-max(0.,dot(-d,n)),5.);
        vec3 sky=mix(mirror,deep*1.7,smoothstep(.02,.6,abs(q.y)));
        float cloud=texture2D(tile,q.xz/(abs(q.y)+.16)*.12,2.).r;
        sky=mix(sky,mirror*1.05,smoothstep(.48,.62,cloud)*.5);
        float gleam=max(0.,dot(q,sun));
        vec3 col=mix(deep*vec3(.16,.28,.27),sky,fres);
        col+=light*(pow(gleam,260.)*3.4+pow(gleam,30.)*.22);
        col=mix(col,mirror,1.-exp(-dist*.0085));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      }),
    );
    surface.rotation.x = -PI / 2;
    surface.position.set(0, -0.32, -38);
    scene.add(surface);
  }
  // Grass thins towards the trodden road and grows in drifts beyond it.
  for (let i = 0; i < (light ? 1100 : quality === 'high' ? 5200 : 3400); i++) {
    const far = rand();
    const d = far * far * 46 - 6;
    const x = road(d) + (i % 2 ? 1 : -1) * (1.9 + (0.15 + rand()) ** 1.6 * 12);
    const y = height(x, d);
    if ((bridge && abs(x) < 13) || ((steep || coast) && x - road(d) > 3.6)) continue;
    if (dunes && rand() < 0.62) continue;
    const drift = 0.5 + 0.5 * sin(x * 0.7 + 2 * sin(d * 0.31)) * cos(d * 0.53);
    canopy.grass(x, y, d, 0.24 + (0.12 + rand() * 0.55) * (0.35 + 0.9 * drift));
  }
  if (!bridge)
    for (let i = 0; i < (light ? 70 : 190); i++) {
      const d = rand() * 37 - 6,
        x = road(d) + (rand() - 0.5) * 9;
      const r = 0.03 + rand() ** 3 * 0.2;
      rock(x, height(x, d) + r * 0.2, -d, r, 0.7);
    }
  stones.mount();
  canopy.mount();
  world.mount('Ranged · ' + land);
  leaves.mount('Ranged · wind');
  if (!light)
    for (const name of ['Ranged · ' + land, 'Ranged · wind']) {
      const mesh = scene.getObjectByName(name);
      mesh.castShadow = mesh.receiveShadow = true;
    }
  lamps.mount('Ranged · embers');
  const fall = stage.sky === 'rain';
  // Rain is a box of falling lines around the viewer; elsewhere motes drift
  // through the light. Both live entirely in the vertex shader.
  const many = (fall ? 1500 : 420) * (light ? 0.4 : 1);
  const seeds = [],
    ends = [];
  for (let i = 0; i < many; i++) {
    const at = [rand(), rand(), rand()];
    for (let k = 0; k < (fall ? 2 : 1); k++) {
      seeds.push(...at);
      ends.push(k);
    }
  }
  const air = new T.BufferGeometry();
  air.setAttribute('position', new T.Float32BufferAttribute(seeds, 3));
  air.setAttribute('end', new T.Float32BufferAttribute(ends, 1));
  const drops = new (fall ? T.LineSegments : T.Points)(
    air,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { clock, tint: { value: new T.Color(fall ? 0x9fb4c4 : night ? 0x86a4c8 : sunlight) } },
      vertexShader: `uniform float clock;attribute float end;varying float a;
        void main(){
          vec3 box=vec3(26.,15.,26.);
          vec3 move=${fall ? 'vec3(1.6,-17.,.6)' : 'vec3(.35,.12,.18)'}*clock;
          vec3 p=fract(position+(move-cameraPosition)/box)*box-box*.5;
          ${fall ? 'p+=end*vec3(.035,-.42,.014);' : 'p+=.22*vec3(sin(clock*.7+position.y*40.),cos(clock*.5+position.x*50.),0.);'}
          vec4 eye=viewMatrix*vec4(cameraPosition+p,1.);
          float far=-eye.z;
          a=smoothstep(.6,2.5,far)*(1.-smoothstep(8.,13.,far))*(${fall ? '.34*(1.-end*.8)' : '.5'});
          gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp(26./far,1.,5.);
        }`,
      fragmentShader: `uniform vec3 tint;varying float a;
        void main(){float k=1.;${fall ? '' : 'k=smoothstep(.5,.1,length(gl_PointCoord-.5));'}gl_FragColor=vec4(tint,a*k);}`,
    }),
  );
  drops.name = 'Ranged · air';
  drops.frustumCulled = false;
  drops.renderOrder = 4;
  scene.add(drops);
  // Fires along the line of march. Two of them throw real, flickering light.
  const fires = [];
  if (!bridge)
    for (const [side, d] of [
      [-1, 9.5],
      [coast || steep ? -1 : 1, 17],
      [-1, 27],
      [coast || steep ? -1 : 1, 36],
    ]) {
      const x = road(d) + side * (forest ? 4.7 : 5.6);
      const y = height(x, d);
      world.paint(wood, 0.8, 2);
      fires.push({ x, y, z: -d, light: null });
    }
  if (!light)
    for (const f of fires.slice(0, 2)) {
      f.light = new T.PointLight(0xff8a3c, 0, night ? 15 : 8, 1.7);
      f.light.position.set(f.x, f.y + 0.9, f.z);
      scene.add(f.light);
    }
  // Bring the screen-space formation into the same terrain and perspective
  // as the road. Sample at the feet and project the chest for the cursor.
  const center = new T.Vector3();
  function placeRank(f, camera, d, at, ahead, runner) {
    const k = 2 * Math.tan((camera.fov * PI) / 360);
    const depth = (runner ? 6.3 : 8.6 - 15 * (f.y - 0.5)) + (f.boss ? -1.2 : 0);
    const z = d + depth;
    const half = bridge ? 2.1 : coast || steep ? 3.1 : forest ? 3.75 : 4.4;
    const width = Math.min(half * 2.38, depth * k * camera.aspect);
    const axis = at + ((ahead - at) * depth) / 21;
    const path = road(z);
    const x = max(path - half, min(path + half, axis + width * (f.x - 0.5)));
    const y = bridge ? 0 : height(x, z);
    f.worldX = x;
    f.worldY = y;
    f.worldZ = -z;
    f.size = runner ? 0.86 : f.boss ? 1.12 : f.seal ? 1.03 : f.swift ? 0.93 : 0.98;
    center.set(x, y + 1.35 * f.size, -z).project(camera);
    f.x = 0.5 + center.x * 0.5;
    f.y = 0.5 - center.y * 0.5;
    f.span = f.size / (k * depth);
  }
  function placeCamera(camera, state, dt, focus) {
    const t = state.time;
    clock.value = t * (reducedMotion ? 0.31 : 1);
    const d = -3.8 + state.travel * 16.4;
    const at = road(d),
      ahead = road(d + 21);
    const bob = reducedMotion ? 0 : sin(t * 2.27) * 0.043;
    const base = (bridge ? 0 : height(at, d)) + 2.38;
    const ease = reducedMotion ? 0.19 : 1;
    const slide = state.slide * sin((PI * state.evade) / 0.72) * ease;
    const hit = state.wound * ease;
    const [aimX, aimY] = state.view.reticle;
    camera.position.set(
      at + slide * 0.48 + (aimX - 0.5) * 0.24 * ease,
      base + bob - 0.18 * abs(slide) + 0.13 * hit * cos(t * 52),
      -d,
    );
    camera.lookAt(
      ahead + (aimX - 0.5) * 0.62 * ease,
      base - 2.58 + slope * 23 - (aimY - 0.5) * 0.56 * ease,
      -d - 21,
    );
    camera.rotateZ(slide * 0.092 + 0.014 * hit * sin(t * 53));
    const fov =
      (camera.aspect < 0.8 ? 46 : 54) -
      (state.scoped ? 10 : 5) * focus * ease +
      3.4 * abs(slide) -
      0.75 * state.kick * ease;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    for (const f of state.targets) placeRank(f, camera, d, at, ahead, false);
    if (state.escort) placeRank(state.escort, camera, d, at, ahead, true);
    dome.position.copy(camera.position);
    followSun?.(at + (ahead - at) * 0.4, base - 1.6, -d - 11);
    for (const [i, f] of fires.entries())
      if (f.light)
        f.light.intensity = (night ? 26 : 7) * (0.8 + 0.14 * sin(t * 11 + i * 3) + 0.1 * sin(t * 23.7 + i));
  }
  placeCamera.fires = fires;
  placeCamera.towers = towers;
  placeCamera.height = (x, d) => (bridge && abs(x) < 2.8 ? 0 : height(x, d));
  placeCamera.road = road;
  placeCamera.half = bridge ? 2.4 : 9;
  placeCamera.open = !bridge;
  placeCamera.shore = coast || steep;
  placeCamera.tones = {
    sunlight: key.color,
    haze: scene.fog.color,
    sky: new T.Color(colors[0]),
    night,
    wetness,
  };
  placeCamera.dispose = () => mirror?.dispose();
  return placeCamera;
}

// Leaf cards for this field: crossed crowns near the road, single ones far off.
function woods(T, scene, stage, clock, light, colors) {
  const autumn = stage.sky === 'rose' || stage.sky === 'amber';
  const dry = stage.land === 'dunes' || ['ZA', 'IN', 'IQ'].includes(stage.country);
  const map = paintLeaves(T, { autumn, dry, light });
  const crowns = cards(T),
    blades = cards(T);
  let n = 0;
  const vary = () => 0.5 + 0.5 * Math.sin(++n * 12.9898 + Math.sin(n * 4.1) * 7);
  const hue = colors[6];
  return {
    tree(x, y, d, h, pine) {
      const kind = pine ? 2 : vary() < 0.5 ? 0 : 1;
      const w = h * (pine ? 0.92 : 1.12) * (0.88 + vary() * 0.3),
        tone = 0.78 + vary() * 0.4,
        turn = vary() * PI;
      const layers = light ? (d < 35 ? 2 : 1) : d < 48 ? 3 : 2;
      for (let i = 0; i < layers; i++)
        crowns.card(
          x,
          y - 0.2,
          -d,
          w,
          h * (pine ? 1.12 : 1.06),
          kind,
          layers === 1 ? 0 : turn + (i * PI) / layers,
          tone * (1 - i * 0.06),
          hue,
        );
      if (d < 30 && !light)
        for (let i = 0; i < 4; i++) {
          const a = vary() * tau;
          blades.card(x + cos(a) * 0.7, y - 0.1, -d + sin(a) * 0.7, 1, 0.45 + vary() * 0.3, 3, a, 0.8, hue);
        }
    },
    grass(x, y, d, h) {
      const turn = vary() * PI;
      const tone = 0.72 + vary() * 0.5;
      for (let i = 0; i < (light ? 1 : 2); i++)
        blades.card(x, y - 0.06, -d, h * 1.75, h, 3, turn + i * 1.4, tone, hue, (vary() - 0.5) * 0.5);
    },
    mount() {
      for (const [name, set, sway] of [
        ['woodland', crowns, 0.09],
        ['grass', blades, 0.62],
      ]) {
        const { material, depth } = leafMaterial(T, map, { clock, sway, soft: !light });
        const mesh = new T.Mesh(set.build(), material);
        mesh.name = 'Ranged · ' + name;
        mesh.customDepthMaterial = depth;
        mesh.receiveShadow = !light;
        mesh.castShadow = !light && name === 'woodland';
        scene.add(mesh);
      }
    },
  };
}

// Loose stone, from grit to crags, as instances of one worn boulder.
function boulders(T, scene, tile, color, light) {
  const list = [];
  return {
    add: (...o) => list.push(o),
    mount() {
      const g = new T.IcosahedronGeometry(1, light ? 2 : 5);
      const p = g.attributes.position;
      const v = new T.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        let r = 1.1;
        for (let k = 0; k < 10; k++) {
          const y = 1 - (2 * (k + 0.5)) / 10,
            q = Math.sqrt(1 - y * y);
          const d = v.x * q * cos(k * 2.4) + v.y * y + v.z * q * sin(k * 2.4);
          if (d > 0.1) r = min(r, (0.74 + 0.2 * abs(sin(k * 7.3))) / d);
        }
        r += 0.03 * sin(v.x * 11 + v.y * 9) * cos(v.z * 10) + 0.014 * sin(v.y * 29 + v.x * 23);
        p.setXYZ(i, v.x * r, v.y * r, v.z * r);
      }
      rounded(T, g);
      g.setAttribute('kind', new T.Float32BufferAttribute(new Float32Array(p.count), 1));
      g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
      const mesh = new T.InstancedMesh(g, surfaces(T, tile, { value: 0 }, false, 2), max(1, list.length));
      const o = new T.Object3D(),
        c = new T.Color();
      for (const [i, [x, y, z, r, tall, k]] of list.entries()) {
        o.position.set(x, y, z);
        o.rotation.set(k * 0.5, k * 37, 0);
        o.scale.set(r * (0.85 + k * 0.4), r * tall, r);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
        mesh.setColorAt(i, c.set(color).multiplyScalar((r < 0.4 ? 0.42 : 0.62) + 0.34 * k));
      }
      mesh.count = list.length;
      mesh.name = 'Ranged · stones';
      mesh.castShadow = mesh.receiveShadow = !light;
      mesh.frustumCulled = false;
      scene.add(mesh);
    },
  };
}
