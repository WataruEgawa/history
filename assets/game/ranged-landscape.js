import { woodland } from './ranged-leaves.js';
import { seedFor } from './ranged-play.js';

const { PI, sin, cos, min, max, abs, floor } = Math;
const tau = PI * 2;
const ridgeLine = (x) =>
  0.48 * sin(x * 0.79) + 0.28 * sin(x * 1.75) + 0.19 * sin(x * 4.75) + 0.05 * sin(x * 12.52);

// Zenith, horizon, light, distant haze, grass, earth, foliage, masonry.
const palettes = {
  dawn: [0x326985, 0xffce93, 0xffdb9b, 0xbba190, 0x949256, 0xa88662, 0x405149, 0xaa9883],
  amber: [0x244861, 0xffb066, 0xffbc64, 0xb98662, 0xc78842, 0xcb9055, 0x564936, 0xb98351],
  mist: [0x415574, 0xf7eee3, 0xffdbc0, 0x9baabe, 0x748165, 0x7b7066, 0x354441, 0x76767e],
  night: [0x0b1131, 0x69a0c6, 0xd1f0ff, 0x30466b, 0x3a667a, 0x37415a, 0x192d42, 0x556689],
  rose: [0x3a4074, 0xffb288, 0xffae89, 0xaf7d7c, 0xac6751, 0x9a6453, 0x523b43, 0xbc8b74],
  rain: [0x203048, 0xb0c7d0, 0xc9d7e8, 0x75889a, 0x697956, 0x62533e, 0x2b413f, 0x787572],
};

// Seamless value noise shared between the cloud banks, the river and the
// weathered surfaces. Build it once, with no image requests or canvas.
function grain(T, random) {
  const size = 128,
    pixels = new Uint8Array(size * size * 4);
  const values = Float32Array.from({ length: size * size }, random);
  const lerp = (x, y, k) => x + (y - x) * k;
  function sample(x, y, period) {
    const n = (u, v) => values[(u % period) + (v % period) * size];
    const u = floor(x),
      v = floor(y);
    return lerp(lerp(n(u, v), n(u + 1, v), x - u), lerp(n(u, v + 1), n(u + 1, v + 1), x - u), y - v);
  }
  for (let i = 0; i < values.length; i++) {
    let h = 0;
    for (let s = 1; s <= 16; s *= 2) h += sample((i % size) / s, floor(i / size) / s, size / s) * s;
    pixels[4 * i] = (255 * h) / 31;
    pixels[4 * i + 1] = 255 * values[i];
    pixels[4 * i + 2] = 255 * sample((i % size) / 4, floor(i / size) / 4, 32);
    pixels[4 * i + 3] = 255;
  }
  const tile = new T.DataTexture(pixels, size, size);
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  tile.magFilter = T.LinearFilter;
  tile.minFilter = T.LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.needsUpdate = true;
  return tile;
}

function skyDome(T, scene, clock, tile, colors, sky) {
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
        sun: { value: new T.Color(colors[2]) },
        night: { value: Number(sky === 'night') },
        wet: { value: Number(sky === 'rain' || sky === 'mist') },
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
      uniform vec3 sky,haze,sun;
      void main(){
        vec3 d=normalize(ray);
        vec3 direction=normalize(vec3(.112,.173,-1.));
        float dist=length(direction-d);
        float h=max(0.,d.y);
        vec3 base=mix(haze,sky,smoothstep(-.02,.54,h));
        vec2 p=vec2(d.x,d.z)*.59/(h+.135);
        p+=vec2(.005,.008)*clock;
        vec3 n=texture2D(tile,p*.54).rgb;
        float cloud=.55*n.r+.23*n.b+.15*texture2D(tile,p*1.6+clock*.001).r+.07*n.g;
        float density=smoothstep(.38,.72,cloud+wet*.08);
        vec3 rim=mix(sky*.56,haze*.87,pow(1.-h,6.));
        vec3 col=mix(base,rim,density*.78);
        float warm=1.-.81*wet;
        col+=sun*exp(-dist*5.)*(.54+.49*density)*warm;
        col+=sun*exp(-dist*15.)*1.38*warm;
        col+=sun*(1.-smoothstep(.031,.034,dist))*4.6*(1.-.89*density)*warm;
        col+=sun*pow(max(0.,1.-dist*2.2),5.)*(1.-density)*.5;
        vec2 uv=d.xy*232.;
        float stars=fract(sin(dot(floor(uv),vec2(52.31,11.71)))*7173.7);
        col+=night*step(.983,stars)*(1.-smoothstep(.01,.24,length(fract(uv)-.5)))*h*2.;
        gl_FragColor=vec4(col,1.);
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
    texcoords = [];
  let tint = new T.Color();
  function paint(color, light = 1) {
    tint.set(color).multiplyScalar(light);
  }
  function tri(a, b, c) {
    for (const v of [a, b, c]) {
      points.push(...v);
      tints.push(tint.r, tint.g, tint.b);
      texcoords.push(v[0] * 0.23 + v[1] * 0.12, v[2] * 0.19 - v[1] * 0.21);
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
  function cone(x, y, z, r, h, tip = 0, n = 7, stretch = 1) {
    const point = (i, k, l) => [x + cos((i * tau) / n) * k, y + l, z + sin((i * tau) / n) * k * stretch];
    for (let i = 0; i < n; i++) {
      const a = point(i + 1, r, 0),
        b = point(i, r, 0),
        c = point(i, tip, h);
      tri(a, b, c);
      if (tip) {
        const d = point(i + 1, tip, h);
        tri(a, c, d);
        tri(c, [x, y + h, z], d);
      }
    }
  }
  function mount(name) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(texcoords, 2));
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    scene.add(mesh);
    points.length = tints.length = texcoords.length = 0;
    return mesh;
  }
  return { paint, tri, quad, box, cone, mount };
}

function surfaces(T, tile, clock, wind = false) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.dust = { value: tile };
    shader.uniforms.clock = clock;
    shader.vertexShader =
      'varying vec2 grainUV; uniform float clock;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
       grainUV=uv;
       ${
         wind
           ? `
        float flutter=sin(position.z*1.4+clock*2.5)*cos(position.x*.63+clock*.86);
        transformed.x+=.16*flutter;
        transformed.z+=.078*sin(clock*2.+position.y+position.x);`
           : ''
       }
       `,
      );
    shader.fragmentShader =
      'varying vec2 grainUV; uniform sampler2D dust;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 textureDetail=texture2D(dust,grainUV*.85).rgb;
        vec3 stone=texture2D(dust,grainUV*.21).rgb;
        float field=texture2D(dust,grainUV*2.1).b;
    float shade=texture2D(dust,grainUV*.059).r;
    diffuseColor.rgb*=.07+.43*textureDetail.g+.32*textureDetail.b+.46*stone.r+.31*field;
    diffuseColor.rgb*=.58+.62*shade;
      `,
      );
  };
  mat.customProgramCacheKey = () => (wind ? 'ranged-foliage' : 'ranged-stone');
  return mat;
}

export function landscape({ T, scene, stage, quality, reducedMotion }) {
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
    tile = grain(T, rand);
  const canopy = woodland(T, scene, stage, clock, light);
  const dome = skyDome(T, scene, clock, tile, colors, stage.sky);
  scene.background = new T.Color(haze);
  scene.fog = new T.FogExp2(haze, stage.sky === 'mist' ? 0.021 : night ? 0.015 : 0.012);
  const hemi = new T.HemisphereLight(
    night ? 0x89b5ff : 0xfff0dd,
    night ? 0x5268af : 0x9291a8,
    night ? 1.06 : 1.47,
  );
  const key = new T.DirectionalLight(sunlight, night ? 1.83 : 2.67);
  key.position.set(7, 6, -11);
  const rim = new T.DirectionalLight(night ? 0x629aff : 0x7298dc, 1.21);
  rim.position.set(-7, 4, 5);
  scene.add(hemi, key, rim);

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
      world.paint(stone, 0.46 + 0.069 * rand());
      world.quad([x, -9, -d], [x + 1, -9, -d], peak(x + 1), peak(x));
    }
  }
  const verge = new T.Color(grass),
    track = new T.Color();
  for (let d = -10; d < 90; d += 2) {
    for (let x = -74; x < 74; x += 2) {
      const dist = abs(x + 1 - road(d));
      const path = bridge ? 1 : min(1, max(0, (dist - 1.5 + rand() * 0.86) * 0.38));
      track.set(earth).lerp(verge, path);
      world.paint(track, (0.74 + rand() * 0.08) * (1 - 0.25 * path));
      world.quad(ground(x, d), ground(x + 2, d), ground(x + 2, d + 2), ground(x, d + 2));
    }
  }
  // Broken walls and rooflines identify the destination even at a distance.
  function tower(x, d, h, r) {
    const y = height(x, d) - 0.5;
    world.paint(stone, 0.88);
    world.cone(x, y, -d, r * 1.17, h, r, 8);
    world.paint(wood);
    world.cone(x, y + h - 0.53, -d, r * 1.08, 0.62, r * 1.08, 8);
    if (east) {
      for (let i = 0; i < 2; i++) {
        const scale = r * (1.16 - i * 0.25),
          py = y + h + i * 1.46;
        world.paint(0xc0ac92);
        world.box(x, py, -d, scale, 1.3, scale);
        world.paint(0x263843);
        world.cone(x, py + 1.2, -d, scale * 1.43, 0.91, scale * 0.5, 4);
      }
    } else if (ruins || bridge) {
      world.paint(stone);
      for (let k = 0; k < 10; k++)
        world.box(
          x + r * 0.91 * cos((tau * k) / 10),
          y + h,
          -d + r * 0.91 * sin((tau * k) / 10),
          0.62,
          1.23,
          0.62,
        );
    } else {
      world.paint(0x553939);
      world.cone(x, y + h, -d, r * 1.22, r * 1.4);
    }
    for (let k = 0; k < 4; k++) {
      world.paint(stone, 0.58 + 0.16 * rand());
      const band = r * (1.17 - (0.17 * k) / 4);
      world.cone(x, y + (k * h) / 4, -d, band * 1.02, 0.19, band * 1.02, 8);
    }
    for (let i = 0; i < 4; i++) {
      const a = i * PI * 0.25 + PI * 0.125;
      lamps.paint(0xffba6b, night ? 2.1 : 0.68);
      lamps.box(x + 0.99 * r * cos(a), y + h - 2, -d + 0.99 * r * sin(a), 0.23, 0.79, 0.26);
    }
  }
  function banner(x, d, h) {
    const y = bridge && abs(x) < 3 ? 0 : height(x, d);
    world.paint(wood);
    world.box(x, y - 0.25, -d, 0.063, h + 0.29, 0.063);
    world.paint(0xc28843);
    world.cone(x, y + h, -d, 0.091, 0.29);
    const top = y + h - 0.15;
    const red = stage.sky === 'rose' ? 0xd67b33 : night ? 0x244e76 : 0x8b1823;
    const edge = (i, base) => [
      x + 0.155 * i,
      top - base * (i === 8 ? 0.376 : 0.62) + 0.13 * sin(i * 0.44),
      -d + 0.083 * sin(i * 1.31),
    ];
    for (let i = 0; i < 8; i++) {
      leaves.paint(i === 1 ? 0xbb9442 : red, 0.83 + rand() * 0.34);
      leaves.quad(edge(i, 1), edge(i + 1, 1), edge(i + 1, 0), edge(i, 0));
      if (i < 7) {
        leaves.paint(0xe1b870, 0.83);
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
        world.paint(stone, 0.86 + rand() * 0.1);
        world.box(x, height(x, d) - 1.7, -d, 2.06, 6.1, 1.74);
        world.box(x, height(x, d) + 4.32, -d, 1, 0.75, 1.25);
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
        world.paint(stone, 0.53 + 0.42 * rand());
        world.cone(x, y - r * 0.47, -d, r, steep ? r * 2.3 : r * (0.39 + rand() * 0.74), 0.49 * r, 5, 1.34);
      } else if (stage.country === 'ZA' || stage.country === 'IT' || dunes) {
        canopy.tree(x, y, d, 3.3 + rand() * 3.6, false);
      } else canopy.tree(x, y, d, 3.8 + rand() * 6.7, rand() < 0.67);
    }
  }
  if (!ruins && !bridge && !steep && !dunes) {
    if (!coast && stage.year > 650 && stage.country !== 'ZA' && stage.country !== 'NZ')
      tower(-11, 39, 7.3, 2.8);
    for (let i = 0; i < 22; i++) {
      const x = (coast || i % 2 ? -1 : 1) * (6 + rand() * 20),
        d = 20 + rand() * 26;
      const y = height(x, d) - 0.42;
      world.paint(i % 4 === 0 ? 0x96352d : 0xc5ae8c, 0.55 + 0.37 * rand());
      world.cone(x, y, -d, 1.56 + rand(), 2.31 + rand() * 0.7, 0.04, 6, 1.25);
    }
  }
  for (let i = 0; i < (forest || coast ? 3 : 5); i++) {
    const d = i * 6.7 + 4.1;
    const x = road(d) + (i % 2 && !coast && !steep ? 1 : -1) * (bridge ? 2.55 : 4.72 + rand());
    banner(x, d, 2.8 + rand() * 0.85);
  }
  if (bridge) {
    for (let i = -12; i <= 68; i++) {
      world.paint(i % 2 ? 0x705046 : 0x6a493d, 0.6 + 0.3 * rand());
      world.box(0, -0.36, -i * 0.58, 5.65, 0.36, 0.548);
      if (i % 4 === 0)
        for (const s of [-1, 1]) {
          world.paint(wood);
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
          mirror: { value: new T.Color(haze) },
          sun: { value: new T.Color(sunlight) },
        },
        vertexShader: `varying vec3 p;
      void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying vec3 p;uniform sampler2D tile;uniform float clock;uniform vec3 mirror,sun;
      void main(){
        vec3 d=normalize(p-cameraPosition);
        float n=texture2D(tile,p.xz*vec2(.07,.55)+clock*vec2(-.025,.044)).r;
        float gloss=pow(max(0.,1.-abs(d.x-.112+n*.055)),10.);
        vec3 col=mix(mirror*vec3(.23,.42,.66),mirror,.32*n+.46*gloss);
        col+=sun*smoothstep(.64,.79,n)*gloss*1.84;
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
  // Grass tufts break up the road edge. Sparse gravel keeps its centre legible.
  for (let i = 0; i < (light ? 990 : 1920); i++) {
    const d = rand() * 42 - 6;
    const x = road(d) + (i % 2 ? 1 : -1) * (2.28 + rand() * 10);
    const y = height(x, d);
    if ((bridge && abs(x) < 13) || ((steep || coast) && x - road(d) > 3.8)) continue;
    canopy.grass(x, y, d, 0.31 + rand() * (dunes ? 0.24 : 0.64));
  }
  if (!bridge)
    for (let i = 0; i < 260; i++) {
      const d = rand() * 37 - 6,
        x = road(d) + rand() * 8 - 4;
      world.paint(earth, 0.44 + rand() * 0.44);
      world.cone(x, height(x, d) - 0.046, -d, 0.043 + rand() * 0.104, 0.061 + rand() * 0.054, 0.025, 5);
    }
  canopy.mount();
  world.mount('Ranged · ' + land);
  leaves.mount('Ranged · wind');
  lamps.mount('Ranged · embers');
  const fall = stage.sky === 'rain';
  const particles = new T.BufferGeometry();
  const motes = Float32Array.from(
    { length: (light ? 260 : 660) * 3 },
    (_, i) => (rand() - 0.5) * (i % 3 === 1 ? 16 : 36),
  );
  const pointAttr = new T.BufferAttribute(motes, 3).setUsage(T.DynamicDrawUsage);
  particles.setAttribute('position', pointAttr);
  const dust = new T.Points(
    particles,
    new T.PointsMaterial({
      color: fall ? 0xaccaeb : night ? 0x9beeff : 0xffc26f,
      size: fall ? 0.033 : 0.026,
      transparent: true,
      opacity: fall ? 0.48 : 0.74,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  dust.frustumCulled = false;
  scene.add(dust);
  // Bring the screen-space formation into the same terrain and perspective
  // as the road. Sample at the feet and project the chest for the cursor.
  const center = new T.Vector3();
  function placeRank(f, camera, d, at, ahead, runner) {
    const k = 2 * Math.tan(camera.fov * PI / 360);
    const depth = (runner ? 6.3 : 8.6 - 15 * (f.y - 0.5)) + (f.boss ? -1.2 : 0);
    const z = d + depth;
    const half = bridge ? 2.1 : coast || steep ? 3.1 : forest ? 3.75 : 4.4;
    const width = Math.min(half * 2.38, depth * k * camera.aspect);
    const axis = at + (ahead - at) * depth / 21;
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
  return function placeCamera(camera, state, dt, focus) {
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
    const fov = (camera.aspect < 0.8 ? 46 : 54) - (state.scoped ? 10 : 5) * focus * ease + 3.4 * abs(slide) - 0.75 * state.kick * ease;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    for (const f of state.targets) placeRank(f, camera, d, at, ahead, false);
    if (state.escort) placeRank(state.escort, camera, d, at, ahead, true);
    dome.position.copy(camera.position);
    dust.position.copy(camera.position);
    if (!reducedMotion)
      for (let i = 0; i < motes.length; i += 3) {
        motes[i] += dt * 0.49;
        motes[i + 1] += dt * (fall ? -10.8 : 0.31);
        if (motes[i] > 18) motes[i] -= 36;
        if (motes[i + 1] > 8) motes[i + 1] -= 16;
        if (motes[i + 1] < -8) motes[i + 1] += 16;
      }
    pointAttr.needsUpdate = true;
  };
}
