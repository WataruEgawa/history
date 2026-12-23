import { inherit } from './variants.js';
import { batch, seededRandom } from './landscape.js';
import { local, block, turn } from './furnishings.js';
import { groundAt } from './terrain.js';

// Small detachments on the far side of the playable space. Each crosses
// the local approach in a closed file or travels aboard a harbour boat.
// Silhouettes and colours are artistic interpretations of period dress.
const routes = {
  'jp-honnoji': {
    z: -17.96,
    length: 8.61,
    r: 0.42,
    heads: 6,
    level: 0.025,
    coat: 0x423330,
    sleeves: 0xd2b489,
    trim: 0xaf4226,
    cap: 0x302622,
  },
  'gr-marathon': {
    x: -5,
    z: -19.57,
    length: 6.27,
    r: 0.37,
    heads: 6,
    level: 0.34,
    coat: 0x634263,
    sleeves: 0x805476,
    trim: 0xd29a4d,
    cap: 0xad8a65,
  },
  'mx-fall': {
    z: -17.57,
    length: 7.75,
    r: 0.42,
    heads: 6,
    level: 0.27,
    coat: 0x82462c,
    sleeves: 0xc69958,
    trim: 0xce8848,
    cap: 0x71695e,
  },
  'tn-carthage': {
    z: -23.76,
    boat: true,
    heads: 7,
    coat: 0x695240,
    sleeves: 0xc17a3c,
    trim: 0x862e21,
    cap: 0xb38745,
  },
  'fr-alesia': {
    z: -22.29,
    length: 14,
    r: 1.07,
    heads: 11,
    coat: 0x534b47,
    sleeves: 0x813222,
    trim: 0xb83e29,
    cap: 0x81796a,
  },
  'gb-hastings': {
    z: -21.49,
    length: 18,
    r: 1.15,
    heads: 10,
    coat: 0x675953,
    sleeves: 0x5b5249,
    trim: 0x942f16,
    cap: 0x998774,
  },
  'iq-mongols': {
    z: -28.22,
    boat: true,
    heads: 6,
    coat: 0x894e37,
    sleeves: 0x914e31,
    trim: 0xce9d63,
    cap: 0x422c25,
  },
  'jp-bunei': {
    z: -26.93,
    boat: true,
    heads: 7,
    coat: 0x624137,
    sleeves: 0x854530,
    trim: 0xa52a1f,
    cap: 0x625146,
  },
  'tr-istanbul': {
    z: -21.81,
    length: 15,
    r: 1.24,
    heads: 9,
    dust: true,
    coat: 0x942e27,
    sleeves: 0x8c3021,
    trim: 0xda9a51,
    cap: 0xe7cc9c,
  },
  'in-panipat': {
    z: -20.72,
    length: 17,
    r: 1.25,
    heads: 11,
    dust: true,
    coat: 0x255a5b,
    sleeves: 0x376764,
    trim: 0xc38c46,
    cap: 0xe3ca99,
  },
  'pe-cajamarca': {
    z: -20.82,
    length: 14,
    r: 1.27,
    heads: 8,
    dust: true,
    coat: 0x432d26,
    sleeves: 0xbb9144,
    trim: 0x923c1d,
    cap: 0x756b63,
  },
  'et-adwa': {
    z: -22.37,
    length: 17,
    r: 1.24,
    heads: 10,
    dust: true,
    coat: 0xb9a578,
    sleeves: 0xc7b883,
    trim: 0x68462d,
    cap: 0xe4d5ab,
  },
};
inherit(routes, 'marchers');
const { sin, cos, PI } = Math;
const sides = [-1, 1];

// The figure faces +Z. The signed joint index distinguishes left and right
// thighs, lower legs and arms. Standard bearers share the same geometry.
function uniform(T, id, p) {
  const coords = [],
    colors = [],
    joints = [];
  const dye = new T.Color(),
    leather = 0x39261c,
    face = 0xac7650;
  const long = id === 'gr-marathon' || id === 'tr-istanbul' || id === 'in-panipat' || id === 'iq-mongols';
  const { coat, sleeves, trim, cap } = p;
  function part(joint, x = 0, depth = 1) {
    function draw(c, a, b, d, e) {
      dye.set(c);
      for (const v of e ? [a, b, d, a, d, e] : [a, b, d]) {
        coords.push(v[0] + x, v[1], v[2] * depth);
        colors.push(dye.r, dye.g, dye.b);
        joints.push(joint);
      }
    }
    return draw;
  }
  const hem = long ? 0.61 : 0.755;
  turn(
    part(0, 0, 0.81),
    [
      [hem, 0.256],
      [hem + 0.044, 0.258, trim],
      [0.989, 0.175, coat],
      [1.057, 0.185, leather],
      [1.286, 0.238, coat],
      [1.364, 0.228, coat],
      [1.455, 0.111, sleeves],
      [1.499, 0.084, trim],
    ],
    8,
  );
  turn(
    part(0),
    [
      [1.443, 0.069],
      [1.563, 0.116, face],
      [1.706, 0.12, face],
    ],
    7,
  );
  const head = part(0, 0, 1.09);
  block(head, face, 0, 1.57, 0.115, 0.031, 0.044, 0.038);
  for (const side of sides) {
    block(head, 0x362724, side * 0.057, 1.61, 0.09, 0.031, 0.012, 0.022);
    const sash = local(head, side * 0.158, 1.205, 0.119, 1, 0, 0.11, side * -0.28);
    block(sash, trim, 0, 0, 0, 0.047, 0.42, 0.041);
  }
  turn(
    part(0, 0, 0.83),
    [
      [1.039, 0.187],
      [1.089, 0.192, trim],
    ],
    8,
  );
  const hair = local(head, 0, 0, -0.056);
  turn(
    hair,
    [
      [1.48, 0.073],
      [1.665, 0.102, leather],
    ],
    6,
  );
  if (id === 'jp-honnoji') {
    turn(
      head,
      [
        [1.637, 0.108],
        [1.611, 0.235, cap],
        [1.637, 0.238, leather],
        [1.79, 0, cap],
      ],
      10,
    );
  } else if (id === 'tr-istanbul' || id === 'in-panipat') {
    turn(
      head,
      [
        [1.625, 0.097],
        [1.65, 0.168, cap],
        [1.705, 0.167, cap],
        [1.744, 0.145, 0xcfb081],
        [1.797, 0.139, cap],
        [1.82, 0.095, cap],
        [1.89, 0, 0x982b1e],
      ],
      9,
    );
  } else if (id === 'gr-marathon') {
    turn(
      head,
      [
        [1.53, 0.126],
        [1.66, 0.13, cap],
        [1.74, 0.129, 0x83583d],
        [1.84, 0.072, cap],
        [1.87, 0, cap],
      ],
      8,
    );
    turn(
      local(head, 0, 1.813, 0.034, 1, 0.1, 0.97),
      [
        [0, 0.084],
        [0.135, 0, cap],
      ],
      7,
    );
  } else {
    const brim = ['mx-fall', 'pe-cajamarca', 'et-adwa'].includes(id) ? 0.18 : 0.143;
    const top = id === 'gb-hastings' ? 1.879 : 1.808;
    turn(
      head,
      [
        [1.626, 0.115],
        [1.631, brim, cap],
        [1.667, 0.146, cap],
        [1.73, 0.128, cap],
        [top, 0, id === 'jp-bunei' ? trim : cap],
      ],
      8,
    );
    if (id === 'gb-hastings') block(head, cap, 0, 1.605, 0.117, 0.03, 0.145, 0.037);
    if (id === 'iq-mongols')
      turn(
        head,
        [
          [1.62, 0.157],
          [1.697, 0.149, 0x69452c],
        ],
        9,
      );
  }
  for (const s of sides) {
    const x = s * 0.108;
    turn(
      part(s, x),
      [
        [0.422, 0.069],
        [0.714, 0.103, long ? 0x735439 : 0x574338],
        [0.882, 0.102, coat],
      ],
      5,
    );
    turn(
      part(s * 2, x),
      [
        [0.032, 0.058],
        [0.272, 0.074, leather],
        [0.298, 0.078, trim],
        [0.492, 0.068, long ? 0x75523b : 0x655243],
      ],
      5,
    );
    turn(
      part(s * 2, x, 1.58),
      [
        [0.006, 0.075],
        [0.062, 0.076, leather],
        [0.122, 0.048, leather],
      ],
      6,
    );
    turn(
      part(s * 3, s * 0.248),
      [
        [0.725, 0.023],
        [0.81, 0.057, face],
        [0.85, 0.056, face],
        [0.919, 0.061, leather],
        [1.133, 0.071, sleeves],
        [1.315, 0.092, sleeves],
        [1.38, 0.086, coat],
        [1.414, 0, coat],
      ],
      5,
    );
  }
  // The tall cloth rides on a pack frame and catches the same wind as the banners.
  const pack = part(4);
  block(pack, leather, 0, 1.19, -0.187, 0.25, 0.25, 0.146);
  block(pack, 0x654327, 0, 1.957, -0.214, 0.044, 1.87, 0.038);
  for (let i = 0; i < 6; i++) {
    const a = -0.216 - i * 0.114,
      b = a - 0.115;
    const point = (z, r) => [0, 2.856 - 0.79 * r, z];
    for (const [t, u, hue] of [
      [0, 0.085, 0xe0b574],
      [0.085, 0.92, i === 0 ? coat : trim],
      [0.92, 1, 0xe0b574],
    ])
      pack(hue, point(a, t), point(b, t), point(b, u), point(a, u));
  }
  for (const x of [-0.012, 0.012]) {
    pack(0xf4c279, [x, 2.69, -0.568], [x, 2.48, -0.72], [x, 2.29, -0.568], [x, 2.48, -0.426]);
  }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setAttribute('joint', new T.Float32BufferAttribute(joints, 1));
  g.computeVertexNormals();
  return g;
}

function file(T, group, id, p, wind, rand) {
  const g = uniform(T, id, p);
  const offsets = new T.InstancedBufferAttribute(new Float32Array(p.heads * 4), 4);
  offsets.setUsage(T.DynamicDrawUsage);
  const units = [];
  for (let i = 0; i < p.heads; i++) {
    units.push(0.96 + 0.09 * rand(), rand() * 2.02, i === 1 || i === 8 ? 1 : 0, 0.72 + 0.43 * rand());
  }
  g.setAttribute('unit', new T.InstancedBufferAttribute(new Float32Array(units), 4));
  g.setAttribute('placement', offsets);
  g.instanceCount = p.heads;
  const step = { value: 0 };
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.windClock = wind;
    shader.uniforms.stepCycle = step;
    shader.vertexShader =
      `
    uniform float stepCycle,windClock;
    attribute vec4 placement,unit;
    attribute float joint;
    mat2 turn(float r){float c=cos(r),s=sin(r);return mat2(c,s,-s,c);}
   ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
      #include <beginnormal_vertex>
      mat2 facing=turn(-placement.w);
      objectNormal.xz=facing*objectNormal.xz;
    `,
        )
        .replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      const float walk=${p.boat ? '0.' : '1.'};
      float cadence=stepCycle+unit.y;
      float swing=cos(cadence)*sign(joint);
      float lift=max(0.,-sin(cadence)*sign(joint));
      if(abs(joint)==2.){
        transformed.yz=turn(.56*lift*walk)*(transformed.yz-vec2(.46,0.))+vec2(.46,0.);
      }
      if(abs(joint)==1.||abs(joint)==2.){
        transformed.yz=turn((-.35*swing-.32*lift)*walk)*(transformed.yz-vec2(.88,0.))+vec2(.88,0.);
      }
      if(abs(joint)==3.){
        transformed.yz=turn(-.125+.29*swing*walk)*(transformed.yz-vec2(1.34,0.))+vec2(1.34,0.);
      }
      if(joint==4.){
        float freeEdge=max(0.,-transformed.z-.22);
        transformed.x+=freeEdge*.23*sin(4.*windClock+transformed.z*8.+unit.y);
        transformed.y-=freeEdge*.143;
        transformed*=unit.z;
      }
      transformed.y-=walk*.044*cos(cadence)*cos(cadence);
      if(abs(joint)==2.)transformed.y=max(.003,transformed.y);
      if(joint==0.&&position.y<.89)transformed.z+=.04*cos(cadence)*walk;
      if(joint==0.&&position.y>1.47)transformed.xz=turn(.18*sin(.39*cadence+unit.y))*transformed.xz;
      transformed.x+=.021*sin(cadence)*smoothstep(.45,1.4,position.y);
      transformed.xz=facing*transformed.xz;
      transformed=placement.xyz+transformed*unit.x;
      vColor.rgb*=unit.w;
    `,
        );
  };
  m.customProgramCacheKey = () => 'march-' + Boolean(p.boat);
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.name = p.boat ? 'On deck' : 'Column on the far road';
  group.add(mesh);
  return { offsets, step };
}

// Deck, thwarts and curved sheer are a single rigid body with the crew.
function ferry(T, group, p, noise) {
  const hull = batch(T, group, false, noise, false);
  const { face } = hull;
  const point = (s, u, d) => [
    u * (5.3 + 0.58 * d),
    0.91 * u ** 4 - 0.54 + 1.01 * d,
    s * (1.07 - 0.83 * u ** 4) * (0.65 + 0.35 * d),
  ];
  for (let i = 0; i < 20; i++) {
    const a = i * 0.1 - 1,
      b = a + 0.1;
    for (const s of sides) {
      for (const [lo, hi, col] of [
        [0, 0.61, 0x55341d],
        [0.61, 0.89, p.trim],
        [0.89, 1, 0xbe9563],
      ])
        face(col, point(s, a, lo), point(s, b, lo), point(s, b, hi), point(s, a, hi));
      if (i % 2 === 1) {
        const [x, y, z] = point(s, a, 1);
        block(face, 0x66411e, x, y - 0.194, z, 0.089, 0.5, 0.087);
      }
    }
    face(
      i % 2 ? 0x8c653d : 0xa57546,
      point(-1, a, 0.55),
      point(1, a, 0.55),
      point(1, b, 0.55),
      point(-1, b, 0.55),
    );
  }
  for (const s of sides) {
    face(0x654632, point(s, s, 0), point(-s, s, 0), point(-s, s, 1), point(s, s, 1));
    block(face, 0x644123, s * 5.38, 0.978, 0, 0.195, 1.19, 0.19);
    turn(
      local(face, s * 5.38, 1.52, 0),
      [
        [0, 0.129],
        [0.119, 0.121, 0xc39553],
        [0.274, 0, 0x71441e],
      ],
      6,
    );
  }
  hull.bake();
}

// Low dust from boots, confined to the rear file. Read instance origins
// directly from the marching geometry, without streaming a second buffer.
function footfall(T, scene, group, offsets, p, noise, wind) {
  const g = new T.InstancedBufferGeometry();
  const vertices = [-1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1],
    index = [0, 1, 2, 0, 2, 3];
  if (p.dust) {
    vertices.push(-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0);
    index.push(4, 5, 6, 4, 6, 7);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('placement', offsets);
  g.setIndex(index);
  g.instanceCount = p.heads;
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { wind, grit: { value: noise }, haze: { value: scene.fog.color } },
    vertexShader: `
    attribute vec4 placement;
    uniform float wind;
    varying vec2 point;
    varying float seed,shade;
    void main(){
      seed=sin(float(gl_InstanceID)*7.61);
      vec4 v=modelViewMatrix*vec4(placement.xyz,1.);
      point=position.xy;
      shade=position.z;
      if(shade>.5){
        vec3 ground=placement.xyz+vec3(point.x*.57,.022,.085-point.y*.291);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(ground,1.);
        return;
      }
      v.x+=point.x*(.88+.26*seed)-.45*sin(placement.w);
      v.y+=point.y*(.75+.38*sin(wind*2.5+seed*3.))-.07;
      gl_Position=projectionMatrix*v;
    }`,
    fragmentShader: `
    uniform sampler2D grit;
    uniform float wind;
    uniform vec3 haze;
    varying vec2 point;
    varying float seed,shade;
    void main(){
      if(shade>.5){
        gl_FragColor=vec4(.036,.017,.011,.65*(1.-smoothstep(.08,1.,length(point))));
        return;
      }
      float cloud=texture2D(grit,point*.58+seed-vec2(.39,.24)*wind).a;
      float edge=1.-smoothstep(.06,1.,length(point));
      gl_FragColor=vec4(haze,edge*cloud*.39);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.name = 'Footfalls';
  group.add(mesh);
}

// Dissolve the marching line into the gathering haze as history gives
// way to the fictional final encounter. Screen-door coverage preserves
// depth writes for the people on the far side of the deck.
function withdrawal(group, pressure) {
  const amount = { value: 0 };
  for (const child of group.children) {
    const material = child.material;
    const compile = material.onBeforeCompile;
    const cacheKey = material.customProgramCacheKey();
    material.customProgramCacheKey = () => cacheKey + '-dissolve';
    material.onBeforeCompile = (shader) => {
      compile.call(material, shader);
      shader.uniforms.withdraw = amount;
      shader.fragmentShader =
        'uniform float withdraw;\n' +
        shader.fragmentShader.replace(
          /void main\s*\(\s*\)\s*\{/,
          `
       void main(){
        float threshold=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
        if(withdraw>threshold)discard;
     `,
        );
    };
  }
  return () => {
    amount.value = Math.max(0, Math.min(1, (pressure.value - 0.582) * 6.41));
    group.visible = amount.value < 1;
  };
}

export function procession(T, scene, id, wind, pressure, noise, wake) {
  const p = routes[id],
    rand = seededRandom(6712);
  const group = new T.Group();
  scene.add(group);
  const { offsets, step } = file(T, group, id, p, wind, rand);

  if (p.boat) {
    ferry(T, group, p, noise);
    const fade = withdrawal(group, pressure);
    for (let i = 0; i < p.heads; i++) {
      const x = (i - (p.heads - 1) * 0.5) * 1.07;
      offsets.setXYZW(i, x, 0.017 + 0.91 * (x / 5.61) ** 4, (i % 2 ? 1 : -1) * 0.311, 1.72 + rand() * 0.64);
    }
    return (t) => {
      fade();
      const drift = ((t * 1.29 + 48) % 118) - 59;
      wake.value.set(drift, p.z);
      group.position.set(drift, -1.08 + 0.082 * sin(t * 1.86 + drift * 0.41), p.z);
      group.rotation.z = 0.022 * sin(t * 1.93);
      group.rotation.x = (0.029 + pressure.value * 0.042) * sin(t * 1.47);
      step.value = t * 2.42;
    };
  }
  footfall(T, scene, group, offsets, p, noise, wind);
  const fade = withdrawal(group, pressure);
  // Constant arc speed even through the turn, no popping at either end.
  const lane = 2 * p.length,
    half = lane + PI * p.r;
  let travelled = p.length - 0.86,
    prev = 0;
  return (t) => {
    fade();
    const dt = Math.max(0, Math.min(0.15, t - prev));
    prev = t;
    travelled += dt * (1.24 + 0.45 * pressure.value);
    step.value = travelled * 4.86;
    for (let i = 0; i < p.heads; i++) {
      const progress = (travelled - i * 1.229 + 2 * half) % (2 * half);
      const dir = progress < half ? 1 : -1;
      const d = progress % half;
      const bend = Math.max(0, d - lane) / p.r;
      const x = (p.x || 0) + dir * (Math.min(d, lane) - p.length + p.r * sin(bend));
      const z = p.z + dir * p.r * cos(bend);
      const y = p.level ?? groundAt(x, z);
      offsets.setXYZW(i, x, y, z, dir * PI * 0.5 + bend);
    }
    offsets.needsUpdate = true;
  };
}
