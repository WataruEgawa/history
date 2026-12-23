import { inherit } from './variants.js';
import { layoutFor, furnishingsFor } from './layout.js';
import { seededRandom } from './landscape.js';

// The four quadrants hold stone, sand, basalt and gravel respectively.
// Keep one decoded image between matches, but own GL textures per arena.
const file = new URL('./ground.webp', import.meta.url).href;
let ground;
export function preloadGround() {
  if (!ground) {
    ground = new Image();
    ground.src = file;
  }
  return ground.decode().catch(() => {
    /* A neutral stone surface remains if the image failed. */
  });
}

// The small atlas is shared, the surfaces and travelled paths are local.
// Each road is a cubic Bézier in world coordinates with a width in metres.
// Positive z points towards the camera.
const surfaces = {
  'jp-honnoji': {
    field: 3,
    path: 0,
    wet: 0.81,
    tint: 0xffddd0,
    verge: 0xd3b39d,
    gain: 1.04,
    ash: true,
    roads: [
      [5.8, 0, -25, 0, -8, 0.2, 8, 0.24, 26],
      [3.8, -23, -5, -5, -4.8, 5, -4.5, 25, -4.7],
      [3.3, -26, 8, -7, 8, 11, 6, 26, 6],
    ],
  },
  'gr-marathon': {
    field: 1,
    path: 3,
    wet: 0.15,
    tint: 0xffe1bd,
    verge: 0xfff4db,
    gain: 0.86,
    beach: true,
    roads: [
      [4.6, -7, -24, -9, -7, 4, 7, 6, 25],
      [2.8, 18, -6, 7, 4, -3, -4, -19, 13],
    ],
  },
  'mx-fall': {
    field: 2,
    path: 0,
    wet: 0.46,
    tint: 0xf8e2ce,
    verge: 0xe3c79e,
    gain: 1.02,
    harbor: true,
    roads: [
      [7, 0, -23, 0, -13, 0, 8, 0, 26],
      [4.2, -25, 1, -10, 1, 11, 1, 25, 1],
    ],
  },
  'tn-carthage': {
    field: 1,
    path: 2,
    wet: 0.35,
    tint: 0xffdcb9,
    verge: 0xdbc9a9,
    gain: 1.01,
    harbor: true,
    roads: [
      [5.5, -6, -21, -4, -8, 3, 5, 4, 26],
      [4, 12, -22, 5, -9, 2, 2, -22, 6],
    ],
  },
  'fr-alesia': {
    field: 1,
    path: 3,
    wet: 0.79,
    tint: 0xc9c2a4,
    verge: 0xbada8c,
    gain: 0.93,
    meadow: true,
    tracks: true,
    roads: [
      [3.9, 1, -25, 8, -9, -10, 3, -4, 25],
      [2.7, -23, -13, -8, -8, 2, 10, 23, 7],
    ],
  },
  'gb-hastings': {
    field: 1,
    path: 3,
    wet: 0.77,
    tint: 0xccbaa0,
    verge: 0xa7d284,
    gain: 0.86,
    meadow: true,
    tracks: true,
    roads: [
      [3.4, 5, -25, 3, -7, -8, -3, 4, 24],
      [2.1, -19, -8, -10, -3, 7, 1, 20, 14],
    ],
  },
  'iq-mongols': {
    field: 3,
    path: 2,
    wet: 0.27,
    tint: 0xffdbb4,
    verge: 0xe4c19a,
    gain: 1.21,
    harbor: true,
    roads: [
      [6, -3, -24, -2, 0, -1, 3, 2, 24],
      [3.8, -24, -6, -12, -6, 4, 1, 25, 4],
      [2.6, 1, -3, 7, -1, 6, 15, 12, 23],
    ],
  },
  'jp-bunei': {
    field: 1,
    path: 3,
    wet: 0.93,
    tint: 0xb5c3d1,
    verge: 0xbbd2e1,
    gain: 1.07,
    beach: true,
    roads: [
      [5, 5, -24, 5, -4, -6, 6, 0, 25],
      [6, -24, -1, -7, -6, 8, -12, 24, -7],
    ],
  },
  'tr-istanbul': {
    field: 3,
    path: 0,
    wet: 0.37,
    tint: 0xffe1c3,
    verge: 0xe9dcca,
    gain: 1.11,
    roads: [
      [7.5, -0.8, -25, -2, -4, 1, 8, 7, 25],
      [3.1, -23, -4, -6, -2, 15, -2, 25, 2],
    ],
  },
  'in-panipat': {
    field: 1,
    path: 3,
    wet: 0.06,
    tint: 0xffd59d,
    verge: 0xe4cc92,
    gain: 1.02,
    tracks: true,
    roads: [
      [4.5, 8, -25, 3, -8, -7, -1, -3, 26],
      [2.6, -21, -12, -11, -8, 7, -2, 21, 2],
    ],
  },
  'pe-cajamarca': {
    field: 1,
    path: 2,
    wet: 0.24,
    tint: 0xe3d3c0,
    verge: 0xc2bc97,
    gain: 0.97,
    roads: [
      [7.5, 1, -25, 0.8, -4, 0.3, 6, 0.4, 26],
      [5, -24, 1, -6, 1, 10, 0, 25, -0.5],
    ],
  },
  'et-adwa': {
    field: 1,
    path: 3,
    wet: 0.07,
    tint: 0xe4c79a,
    verge: 0xdacc9f,
    gain: 0.91,
    roads: [
      [3.8, -5, -26, -6, -8, 9, 6, -2, 26],
      [2, -24, 9, -3, 6, 6, -1, 19, -16],
    ],
  },
};
inherit(surfaces, 'surfaces');

const extent = 48;
const { sin, cos, abs, PI } = Math;

function roadSection(road, t) {
  const [width, x0, z0, x1, z1, x2, z2, x3, z3] = road;
  const u = 1 - t;
  const curve = (a, b, c, d) => u * u * u * a + 3 * t * u * u * b + 3 * t * t * u * c + t * t * t * d;
  const tangent = (a, b, c, d) => u * u * (b - a) + 2 * t * u * (c - b) + t * t * (d - c);
  const x = curve(x0, x1, x2, x3),
    z = curve(z0, z1, z2, z3);
  const dx = tangent(x0, x1, x2, x3),
    dz = tangent(z0, z1, z2, z3);
  const length = Math.hypot(dx, dz);
  return { x, z, nx: dz / length, nz: -dx / length, width };
}

// Paint a small linear mask once. R controls path material, G occlusion
// and depressions, B catches (or in a dry landscape scatters) moisture.
// Wheel tracks follow the tangent of the path rather than the texture grid.
function wearMap(T, id, p, lightMode) {
  const rand = seededRandom(921611);
  const mask = document.createElement('canvas');
  mask.width = mask.height = lightMode ? 512 : 768;
  const c = mask.getContext('2d');
  c.translate(mask.width * 0.5, mask.height * 0.5);
  c.scale(mask.width / extent, mask.height / extent);
  c.fillStyle = 'black';
  c.fillRect(-extent * 0.5, -extent * 0.5, extent, extent);
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  c.lineJoin = 'round';
  function patch(x, z, r, tint, angle = 0, stretch = 1) {
    c.save();
    c.translate(x, z);
    c.rotate(angle);
    c.scale(r, r * stretch);
    const color = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    color.addColorStop(0, tint);
    color.addColorStop(1, 'transparent');
    c.fillStyle = color;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  for (const [index, road] of p.roads.entries()) {
    const width = road[0];
    const path = Array.from({ length: 91 }, (_, j) => roadSection(road, j / 90));
    function trace(offset, w, tint, shake = 0) {
      c.beginPath();
      for (const { x, z, nx, nz } of path) {
        const side = offset + (rand() - 0.5) * shake;
        c.lineTo(x + side * nx, z + side * nz);
      }
      c.strokeStyle = tint;
      c.lineWidth = w;
      c.stroke();
    }
    const worn = p.path === 3;
    for (let i = 0; i < 5; i++)
      trace(0, width * (1 + (i - 2) * (worn ? 0.16 : 0.051)), '#340000', worn ? 0.27 : 0.038);
    if (!worn) {
      for (const s of [-1, 1]) {
        trace(s * width * 0.49, 0.21, '#00342a', 0.04);
        trace(s * width * 0.485, 0.046, '#00530b');
        trace(s * width * 0.457, 0.046, '#003108');
      }
    }
    if (!index && p.tracks) {
      for (const s of [-1, 1]) {
        trace(s * 0.82, 0.4, '#001638', 0.11);
        trace(s * 0.82, 0.16, '#00305c', 0.05);
        trace(s * 0.8, 0.079, '#002019', 0.05);
      }
    }
    for (let j = 0; j < 295; j++) {
      const { x, z, nx, nz } = path[Math.floor(rand() * path.length)];
      const d = (rand() - 0.5) * (width + 1.3);
      const length = 0.04 + rand() * 0.27;
      c.save();
      c.translate(x + d * nx, z + d * nz);
      c.rotate(-Math.atan2(nz, nx) + (rand() - 0.5) * 0.81);
      c.fillStyle = rand() > 0.2 ? '#001918' : '#003423';
      c.fillRect(0, 0, 0.048 + rand() * 0.089, length);
      c.restore();
    }
  }
  for (let j = 0; j < 165; j++) {
    const a = rand() * PI * 2,
      r = rand() ** 0.56 * 19.5;
    const x = sin(a) * r,
      z = cos(a) * r;
    const w = rand() ** 1.4 * 4 + 0.3;
    patch(x, z, w, '#001856', a, 0.29 + rand() * 0.53);
    for (let i = 0; i < 4; i++) {
      patch(x + (rand() - 0.5) * w, z + (rand() - 0.5) * w, w * 0.42, '#000b57', rand(), 0.45);
    }
  }
  for (const { x, z, r } of layoutFor(id)) {
    patch(x, z, 2.3 * r, '#009b43');
    patch(x, z, 1.27 * r, '#009717');
    for (let j = 0; j < 20; j++) {
      const a = rand() * PI * 2,
        d = r * (0.81 + rand() * 0.82);
      patch(x + d * sin(a), z + d * cos(a), 0.21 + rand() * 0.46, '#004629');
    }
  }
  // Standing water forms at the low end of the slipway.
  if (p.beach) for (let j = 0; j < 7; j++) patch(rand() * 29 - 14, -14 + rand() * 2, 7, '#000c88', 0.1, 0.29);
  const map = new T.CanvasTexture(mask);
  map.anisotropy = 2;
  return map;
}

function ridges(a) {
  return 0.5 * sin(a * 6) + 0.26 * cos(a * 13) + 0.16 * sin(a * 19);
}

// Elevation outside the playable boundary for the distant file on land.
// Shoreline scenes have purpose-built decks and landings instead.
export function groundAt(x, z) {
  const wave = ridges(Math.atan2(x, -z)),
    r = Math.hypot(x, z);
  const hill = 0.46 * wave - 0.12;
  if (r < 22.7) return hill + ((0.16 * wave - 0.081 - hill) * (22.7 - r)) / 4.13;
  return hill + ((-0.63 - hill) * (r - 22.7)) / 9.3;
}

// Preserve the physics plane until the outermost possible footfall.
// Beyond this the ground rolls away, meets a squared quay or runs down
// to the water. There is no visible circular platform.
function groundMesh(T, p) {
  const points = [],
    uv = [],
    indices = [];
  const segments = 112;
  const ringCount = 5;
  for (let i = 0; i < segments; i++) {
    const a = (2 * PI * i) / segments,
      x = sin(a),
      z = -cos(a);
    const wave = ridges(a);
    const shore = p.harbor ? 1 / Math.max(abs(x) / 19.66, -z / 16.51, z / 22.84) : 17.71 + wave * 1.14;
    const outer = p.harbor
      ? [
          [shore, -0.026],
          [shore + 0.065, -0.63],
          [shore + 0.16, -1.72],
        ]
      : p.beach
        ? [
            [shore, -0.057],
            [shore + 2, -0.59],
            [shore + 5 + wave, -1.71],
          ]
        : [
            [18.57, 0.16 * wave - 0.081],
            [22.7, 0.46 * wave - 0.12],
            [32, -0.63],
          ];
    const start = points.length / 3;
    for (const [r, y] of [[0, 0], [16.36, 0], ...outer]) {
      points.push(x * r, y, z * r);
      uv.push(0.5 + (x * r) / extent, 0.5 - (z * r) / extent);
    }
    const next = ((i + 1) % segments) * ringCount;
    indices.push(start, next + 1, start + 1);
    for (let j = 1; j < ringCount - 1; j++) {
      indices.push(start + j, next + j + 1, start + j + 1, start + j, next + j, next + j + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function courtyard(T, scene, id, pressure = { value: 0 }, lightMode = false) {
  const p = surfaces[id];
  if (!ground) preloadGround();
  const tile = new T.Texture(ground);
  if (ground.naturalWidth) tile.needsUpdate = true;
  else
    ground.addEventListener(
      'load',
      () => {
        tile.needsUpdate = true;
      },
      { once: true },
    );
  tile.colorSpace = T.SRGBColorSpace;
  tile.anisotropy = lightMode ? 1 : 4;
  const parameters = { color: new T.Color(p.tint).multiplyScalar(p.gain), map: tile };
  const material = lightMode
    ? new T.MeshLambertMaterial(parameters)
    : new T.MeshStandardMaterial({ ...parameters, roughness: 0.9 });
  const cell = (k) => new T.Vector2(k % 2, 1 - Math.floor(k / 2));
  const clock = { value: 0 };
  const lights = furnishingsFor(id).filter(({ kind }) => kind === 'hearth' || kind === 'lantern');
  const coords = lights.map(({ x, z }) => new T.Vector2(x, -z));
  // Retain the canvas texture on the material so the renderer can dispose it.
  material.trails = wearMap(T, id, p, lightMode);
  material.customProgramCacheKey = () => 'ground-' + id + '-' + lightMode;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      trails: { value: material.trails },
      pathTile: { value: cell(p.path) },
      fieldTile: { value: cell(p.field) },
      verge: { value: new T.Color(p.verge).multiplyScalar(1 / p.gain) },
      wetness: { value: p.wet },
      clock,
      pressure,
      lamps: { value: coords },
      landscape: {
        value: new T.Vector4(p.meadow ? 1 : 0, p.ash ? 1 : 0, p.path === 3 ? 1 : 0, p.beach ? 1 : 0),
      },
    });
    shader.fragmentShader =
      `
    uniform sampler2D trails;
    uniform vec2 pathTile,fieldTile;
    uniform vec3 verge;
    uniform vec4 landscape;
    uniform float wetness,clock,pressure;
    ${coords.length ? `uniform vec2 lamps[${coords.length}];` : ''}
    vec2 patchUV(vec2 coords,vec2 cell){
      return cell*.5+.004+.492*abs(fract(coords*.5)*2.-1.);
    }
   ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 xy=(vMapUv-.5)*48.;
      vec2 pattern=xy*.171+vec2(.237,.813);
      vec2 skew=mat2(.82,-.57,.57,.82)*pattern;
      vec3 mineral=texture2D(map,patchUV(skew*1.32,vec2(1.,0.))).rgb;
      float variation=texture2D(map,patchUV(skew*.5,vec2(1.,0.)),3.).r;
      vec2 erosion=vec2(mineral.r-.14,variation-.145);
      vec3 tread=texture2D(trails,clamp(vMapUv+erosion*mix(.004,.036,landscape.z),.001,.999)).rgb;
      float edge=max(abs(xy.x),abs(xy.y));
      tread*=1.-smoothstep(22.,28.,edge);
      float noise=clamp(.46+2.04*erosion.x+4.6*erosion.y,0.,1.);
      float border=smoothstep(13.,17.3,length(xy)+2.2*noise);
      float track=smoothstep(.11,.88,tread.r+.6*(noise-.5));
      vec3 base=texture2D(map,patchUV(pattern,pathTile)).rgb;
      vec3 soil=texture2D(map,patchUV(skew*.93,fieldTile)).rgb;
      float silt=clamp(.06+border*.46+noise*.18,0.,.8);
      float water=smoothstep(.22,.78,tread.b+.47*noise);
      // The rising wave front darkens the exposed sand.
      float wash=landscape.w*smoothstep(13.,19.,length(xy)+noise*1.6+pressure*1.34);
      float rain=wetness+.19*pressure*step(.52,wetness);
      float damp=clamp(rain*(.27+.79*water+.46*tread.g-.34*noise)+.49*wash,0.,1.);
      vec3 ground=mix(soil, mineral,.30)*verge;
      ground*=1.+landscape.x*(noise-.39)*.97;
      vec3 surface=mix(ground,base,track);
      surface=mix(surface,mineral*mix(verge,vec3(.64),track),silt);
      float shade=clamp(1.-.74*tread.g-.21*border,.18,1.);
      surface*=shade*(.83+variation*1.55)*(1.-.41*damp);
      float grain=dot(surface,vec3(.24,.6,.16));
      if(dot(base,base)<.000001)surface=vec3(.12);
      float light=landscape.y*exp(-.21*max(0.,18.-xy.y))*(.88+.12*sin(7.*clock+xy.x));
      totalEmissiveRadiance+=vec3(1.,.14,.02)*light*(.078+.23*damp+.12*noise);
      ${
        coords.length
          ? `
        for(int i=0;i<${coords.length};i++){
          vec2 d=xy-lamps[i];
          float flicker=.83+.11*sin(clock*4.7+xy.y)+.06*sin(clock*11.);
          totalEmissiveRadiance+=vec3(.21,.063,.014)*flicker*exp(-dot(d,d)*.91)*(.72+noise);
        }
      `
          : ''
      }
      // Keep the central action readable as the surrounding land darkens.
      float dusk=smoothstep(.57,.77,pressure);
      surface*=1.-.53*dusk*smoothstep(10.,20.,length(xy)+2.*noise);
      diffuseColor.rgb*=surface;
    `,
      );
    if (!lightMode)
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
      float roughnessFactor=clamp(.92-.64*damp+mineral.r*.22,.24,.97);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      vec3 rx=cross(dy,normal),ry=cross(normal,dx);
      float det=dot(dx,rx);
      float relief=(sqrt(grain)*.021+mineral.r*.009-tread.g*.008)*(1.-.72*damp);
      ${
        id === 'jp-bunei'
          ? `
        // Raindrop rings break specular reflections on the track.
        vec2 phase=xy*1.27;
        vec2 cell=floor(phase);
        float seed=fract(dot(cell,vec2(.7582,.4729)));
        float age=fract(clock*1.13+17.*seed);
        float pool=length(fract(phase)-vec2(.35+.32*seed,.48));
        float radius=pool-.42*age;
        relief+=.0019*damp*damp*(1.-age)*cos(radius*62.)*(1.-smoothstep(.01,.135,abs(radius)));
      `
          : ''
      }
      vec3 slope=(rx*dFdx(relief)+ry*dFdy(relief))*sign(det);
      normal=normalize(normal-slope/max(abs(det),.0001));
    `,
        );
  };
  const mesh = new T.Mesh(groundMesh(T, p), material);
  mesh.name = 'Footpaths';
  mesh.receiveShadow = true;
  scene.add(mesh);
  return (time) => {
    clock.value = time;
  };
}

// Ground-level silhouettes in the same batches as the buildings and trees.
// Traffic keeps grass off the roads, with a few weeds in the broken margins.
export function verge(id, foliage, face, lightMode) {
  const p = surfaces[id];
  const rand = seededRandom(272792);
  const choose = (list) => list[Math.floor(rand() * list.length)];
  const wild = p.meadow || id === 'in-panipat' || id === 'et-adwa';
  const debris = p.ash || id === 'tn-carthage' || id === 'tr-istanbul';
  const grass = p.meadow
    ? [0x767840, 0x817f4a, 0x827a48, 0xaa9857]
    : p.harbor
      ? [0x7d8238, 0x4d5629, 0x5e7939]
      : [0xc4a86b, 0xb09666, 0x95845b, 0x958456];
  const stone =
    p.ash || id === 'jp-bunei'
      ? [0x534943, 0x453a2f, 0x685449, 0x786a57]
      : [0x8b7355, 0xa18566, 0x75624f, 0xb49873];
  const paths = p.roads.flatMap((road) => Array.from({ length: 57 }, (_, j) => roadSection(road, j / 56)));
  function traffic(x, z) {
    return paths.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < (q.width * 0.48) ** 2);
  }
  function weed(x, z, s) {
    if (x * x + z * z > 16.5 ** 2) return;
    foliage.tuft(x, z, (0.51 + rand() * 0.36) * s, (0.28 + rand() * 0.42) * s, choose(grass));
  }
  function chip(x, z, r, c) {
    const a = rand() * PI * 2,
      u = r * sin(a),
      v = r * cos(a);
    const h = 0.51 * r;
    const tip = [x + 0.14 * u, h, z + 0.18 * v];
    const edge = [
      [x + u, 0, z + v],
      [x + v * 0.81, 0.006, z - u * 0.72],
      [x - u * 0.89, 0, z - v * 0.93],
      [x - v * 0.7, 0.004, z + u * 0.49],
    ];
    for (let j = 0; j < 4; j++) face(c, edge[j], tip, edge[(j + 1) % 4]);
  }
  function leaf(x, z, r, side) {
    const a = rand() * PI * 2,
      u = r * sin(a),
      v = r * cos(a);
    const color = choose([0xbb5525, 0xcb7331, 0xae3b16, 0xdd7725, 0x76412c]);
    const fold = [x + u, 0.017, z + v],
      tail = [x - u, 0.012, z - v];
    face(color, fold, tail, [x + v * 0.65, 0.006, z - u * 0.6]);
    face(side ? color : 0xf0a44a, fold, tail, [x - v * 0.57, 0.029, z + u * 0.63]);
  }
  function scattered(x, z, r, count, fragments) {
    for (let j = 0; j < count; j++) {
      const a = rand() * PI * 2,
        w = r * rand() ** 0.52;
      const u = x + sin(a) * w,
        v = z + cos(a) * w;
      if (u * u + v * v > 16.4 ** 2) continue;
      const size = 0.026 + rand() ** 2 * (fragments ? 0.164 : 0.078);
      if ((p.ash || id === 'fr-alesia') && rand() < 0.76) leaf(u, v, 0.034 + size * 0.52, rand() < 0.72);
      else if (debris && rand() < 0.26) chip(u, v, size, rand() > 0.48 ? 0x342824 : 0x9d4b34);
      else chip(u, v, size, choose(stone));
    }
  }
  // Grass breaks up open fields, leaving enough clear ground to read footwork.
  for (let i = 0; i < (wild ? 398 : p.beach ? 110 : 40) * (lightMode ? 0.44 : 1); i++) {
    const a = rand() * PI * 2;
    const r = 16.42 * rand() ** (wild ? 0.37 : 0.18);
    const x = r * sin(a),
      z = r * cos(a);
    if (traffic(x, z)) continue;
    const s = (0.31 + rand() ** 2 * 0.83) * (r < 9 ? 0.58 : 1);
    for (let j = 0; j < (wild ? 3 : 2); j++) weed(x + rand() - 0.5, z + rand() - 0.5, s);
  }
  const margin = (wild ? 63 : 35) * (lightMode ? 0.65 : 1);
  for (let j = 0; j < margin; j++) {
    const angle = ((j + rand()) * 2 * PI) / margin;
    const r = 14.45 + rand() * 1.76;
    const x = r * sin(angle),
      z = r * cos(angle);
    if (traffic(x, z)) continue;
    for (let i = 0; i < 7; i++)
      weed(x + rand() * 1.67 - 0.83, z + rand() * 1.67 - 0.83, 0.74 + rand() * 0.69);
    scattered(x, z, 1.52, 9, true);
  }
  for (const { x, z, r } of layoutFor(id)) {
    for (let j = 0; j < 21; j++) {
      const a = rand() * 2 * PI,
        d = r * (0.61 + rand() * 0.85);
      const x1 = x + sin(a) * d,
        z1 = z + cos(a) * d;
      weed(x1, z1, (0.41 + rand() * 0.58) * (wild ? 1.15 : 0.76));
    }
    scattered(x, z, r * 1.76, 31, true);
  }
  for (let j = 0; j < (debris ? 52 : 30) * (lightMode ? 0.51 : 1); j++) {
    const a = rand() * PI * 2,
      r = rand() ** 0.43 * 16;
    scattered(sin(a) * r, cos(a) * r, 1.56 + rand() * 3.1, 8, false);
  }
}
