// All distances are world units. The walking surface is y=0, radius 16.
// Geometry is baked into two vertex-coloured batches instead of one mesh per prop.
const TAU = Math.PI * 2;
const { sin, cos } = Math;
const palettes = {
  kyoto: {
    zenith: 0x382341,
    sky: 0xcd4650,
    horizon: 0xffab5b,
    haze: 0xca6c56,
    sun: [-0.28, 0.047, -1],
    sunlight: 0xffc080,
    fill: 0xffdfd1,
    bounce: 0x885972,
    far: 0x9a4552,
    near: 0x572e47,
    paving: ['#694850', '#795758', '#86605a', '#77545d'],
    joints: '#442f3d',
    brass: '#ffbd63',
    accent: '#bc3331',
    trim: 0xb87737,
    base: 0x433043,
  },
  marathon: {
    zenith: 0x185eae,
    sky: 0x4cb6df,
    horizon: 0xffebc4,
    haze: 0xa1d3df,
    sun: [0.42, 0.04, -1],
    sunlight: 0xffe6bc,
    fill: 0xfff4ed,
    bounce: 0x8190a0,
    far: 0x769ac1,
    near: 0x4e7c9c,
    paving: ['#ddbd90', '#ccab88', '#dabc97', '#e5c79f'],
    joints: '#a98267',
    brass: '#fff7cc',
    accent: '#24637c',
    trim: 0xc38440,
    base: 0xb58967,
  },
  tenochtitlan: {
    zenith: 0x21547e,
    sky: 0x42bdbd,
    horizon: 0xffcf74,
    haze: 0xb2cfb0,
    sun: [-0.38, 0.043, -1],
    sunlight: 0xffdb94,
    fill: 0xe7fff3,
    bounce: 0x867a84,
    far: 0x537f85,
    near: 0x245963,
    paving: ['#a98564', '#b08e70', '#9b7964', '#a3826d'],
    joints: '#64564c',
    brass: '#f9c255',
    accent: '#07575e',
    trim: 0xcc8c30,
    base: 0x785546,
  },
};

function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Project only the camera rotation. The sun stays at infinity as the player moves.
function skyDome(T, scene, p) {
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      zenith: { value: new T.Color(p.zenith) },
      sky: { value: new T.Color(p.sky) },
      horizon: { value: new T.Color(p.horizon) },
      sun: { value: new T.Vector3(...p.sun).normalize() },
    },
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww;
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform vec3 sky, zenith, horizon, sun;
      void main() {
        vec3 r = normalize(ray);
        float d = length(r-sun);
        vec3 col = mix(horizon,sky,smoothstep(-.025,.12,r.y));
        col = mix(col,zenith,smoothstep(.15,.7,r.y));
        float wisp = sin(16.*r.x + 4.*sin(38.*r.y)) + sin(56.*r.x-6.*r.y) + sin(279.*r.y + 3.*r.x);
        col = mix(col, vec3(1.,.8,.64), .23*smoothstep(1.48,2.7,wisp));
        col += vec3(1.,.63,.22)*.85*exp(-d*9.);
        col = mix(col, vec3(1.,.95,.68), 1.-smoothstep(.032,.034,d));
        gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new T.Mesh(new T.SphereGeometry(1, 24, 14), material);
  sky.frustumCulled = false;
  sky.renderOrder = 100;
  scene.add(sky);
}

// One canvas for mortar, bevels, wear, leaf litter, contact shading and inlays.
// Drawing the lines in texture space avoids flicker at the grazing camera angle.
function courtyard(T, scene, biome, p, rand) {
  const surface = document.createElement('canvas');
  surface.width = surface.height = 1536;
  const ctx = surface.getContext('2d');
  ctx.translate(768, 768);
  ctx.scale(45, 45);
  const pick = (array) => array[Math.floor(rand() * array.length)];
  const rect = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  const line = (pts, color, width) => {
    ctx.beginPath();
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const ring = (r, color, w) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  rect(-18, -18, 36, 36, p.joints);
  const kyoto = biome === 'kyoto';
  const greece = biome === 'marathon';
  const tile = kyoto ? 1.95 : greece ? 2.44 : 1.72;
  const height = greece ? 1.44 : tile * 0.72;
  for (let i = -16; i <= 16; i++) {
    for (let j = -12; j <= 12; j++) {
      const x = (j + (i % 2) * 0.5) * tile,
        y = i * height;
      const w = tile - 0.035,
        h = height - 0.035;
      const chip = 0.03 + rand() * 0.12;
      ctx.beginPath();
      ctx.moveTo(x + chip, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h - chip);
      ctx.lineTo(x + w - chip, y + h);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x, y + chip);
      ctx.fillStyle = pick(p.paving);
      ctx.fill();
      line(
        [
          [x, y + h],
          [x, y + chip],
          [x + chip, y],
          [x + w, y],
        ],
        '#fff4d429',
        0.035,
      );
      line(
        [
          [x + 0.04, y + h - 0.018],
          [x + w - chip, y + h - 0.018],
          [x + w - 0.018, y + h - chip],
          [x + w - 0.018, y],
        ],
        '#26162940',
        0.048,
      );
      if (rand() < 0.28) {
        line(
          [
            [x, y + chip],
            [x + 0.19, y + chip * 2.8],
            [x + 0.3, y + chip * 2],
            [x + 0.56, y + 0.31],
          ],
          '#311c2d42',
          0.022,
        );
      }
    }
  }
  for (let i = 0; i < 21000; i++) {
    rect(
      rand() * 34 - 17,
      rand() * 34 - 17,
      rand() * 0.12,
      0.018 + 0.034 * rand(),
      rand() < 0.5 ? '#1a08151c' : '#ffefc51f',
    );
  }

  const shade = ctx.createRadialGradient(0, 0, 6, 0, 0, 17);
  shade.addColorStop(0, '#ffeedc00');
  shade.addColorStop(0.77, '#311a2621');
  shade.addColorStop(1, '#230e256e');
  rect(-17, -17, 34, 34, shade);

  // Concentric decoration, with a continuous bright edge at the gameplay limit.
  ctx.save();
  ctx.globalAlpha = greece ? 0.55 : 0.48;
  ring(5.2, p.joints, 0.48);
  ring(4.98, p.brass, 0.045);
  ring(5.43, p.brass, 0.055);
  ring(8.75, p.brass, 0.035);
  ring(14.95, p.joints, 1.05);
  ring(15.01, p.accent, 0.66);
  for (const r of [14.4, 14.63, 15.39]) ring(r, p.brass, 0.065);
  for (let i = 0; i < 96; i++) {
    ctx.rotate(TAU / 96);
    const motif = greece
      ? [
          [-0.5, 14.79],
          [0.33, 14.79],
          [0.33, 15.19],
          [-0.25, 15.19],
          [-0.25, 15],
          [0.1, 15],
        ]
      : kyoto
        ? [
            [-0.5, 14.82],
            [0, 15.22],
            [0.5, 14.82],
            [-0.5, 14.82],
          ]
        : [
            [-0.5, 14.8],
            [-0.22, 14.8],
            [-0.22, 15.2],
            [0.22, 15.2],
            [0.22, 14.8],
            [0.5, 14.8],
          ];
    line(motif, p.brass, 0.076);
    line(
      [
        [0, 5.02],
        [0, 5.35],
      ],
      p.brass,
      i % 4 ? 0.035 : 0.105,
    );
  }
  ctx.globalAlpha = 0.33;
  for (let i = 0; i < 12; i++) {
    ctx.rotate(TAU / 12);
    line(
      [
        [0, 0.84],
        [-0.58, 2.53],
        [0, 4.65],
        [0.58, 2.53],
        [0, 0.84],
      ],
      p.brass,
      0.09,
    );
    line(
      [
        [0, 2.53],
        [0, 4.6],
      ],
      p.brass,
      0.065,
    );
    line(
      [
        [0, 5.6],
        [0, 8.75],
        [-0.22, 9.08],
        [0, 9.5],
        [0.22, 9.08],
        [0, 8.75],
      ],
      p.brass,
      0.05,
    );
  }
  ring(0.82, p.brass, 0.08);
  ctx.restore();
  ring(15.87, kyoto ? '#ff642e' : p.accent, 0.28);
  ring(16, p.brass, 0.1);
  ring(15.7, p.brass, 0.05);
  for (let i = 0; i < 770; i++) {
    ctx.save();
    ctx.rotate(rand() * TAU);
    ctx.translate(0, 16 * Math.pow(rand(), 0.25));
    ctx.rotate(rand() * TAU);
    const size = 0.03 + rand() * 0.1;
    rect(-size, 0.035, size * 2, size * 0.65, '#271c2955');
    rect(
      -size,
      0,
      size * 2,
      size * 0.58,
      pick(
        kyoto ? ['#ea4a19', '#cf4722', '#ff9732', '#972534'] : ['#eee3ba', '#796248', '#dcaa44', '#bca065'],
      ),
    );
    ctx.restore();
  }
  const map = new T.CanvasTexture(surface);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const disk = new T.Mesh(new T.CircleGeometry(16.72, 112), new T.MeshLambertMaterial({ map }));
  disk.rotation.x = -Math.PI / 2;
  scene.add(disk);
}

function batch(T, scene, luminous) {
  let positions = [],
    colors = [];
  const color = new T.Color();
  function face(c, a, b, d, e) {
    color.set(c);
    positions.push(...a, ...b, ...d);
    if (e) positions.push(...a, ...d, ...e);
    for (let i = 0; i < (e ? 6 : 3); i++) colors.push(color.r, color.g, color.b);
  }
  function bake() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    if (!luminous) g.computeVertexNormals();
    const Material = luminous ? T.MeshBasicMaterial : T.MeshLambertMaterial;
    scene.add(new T.Mesh(g, new Material({ vertexColors: true, side: T.DoubleSide })));
    positions = colors = null;
  }
  return { face, bake };
}

function lagoon(T, scene, jade) {
  const water = new T.Mesh(
    new T.PlaneGeometry(250, 225),
    new T.ShaderMaterial({
      uniforms: {
        t: { value: 0 },
        deep: { value: new T.Color(jade ? 0x06625e : 0x086ca1) },
        shallow: { value: new T.Color(jade ? 0x32b493 : 0x3bd4d1) },
      },
      vertexShader: `
      varying vec3 pos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.);
        pos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
      fragmentShader: `
      varying vec3 pos;
      uniform float t;
      uniform vec3 shallow, deep;
      void main() {
        float d = length(pos.xz);
        float rip = sin(3.*pos.z + sin(.74*pos.x + t) + t) + .5*sin(5.4*pos.z + .4*pos.x - 2.*t);
        vec3 col = mix(shallow, deep, smoothstep(15., 41., d) + .09*rip);
        col += vec3(.49,.67,.55) * smoothstep(1.32, 1.49, rip);
        col = mix(col, vec3(.58,.8,.82), smoothstep(43.,110.,d));
        gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -1.12;
  scene.add(water);
  return (t) => {
    water.material.uniforms.t.value = t;
  };
}

// The individual flame silhouettes share one geometry. A second, softer edge
// inside each quad gives the glow, without adding point lights per flame.
function firelight(T, scene, sites, rand) {
  const positions = [],
    offsets = [],
    uv = [];
  for (const [x, y, z, scale] of sites) {
    const w = scale * (0.55 + rand() * 0.4),
      h = scale * (1.1 + 0.55 * rand());
    const phase = 24 * rand();
    for (const [s, t] of [
      [-1, 0],
      [1, 0],
      [-1, 1],
      [-1, 1],
      [1, 0],
      [1, 1],
    ]) {
      positions.push(x, y, z);
      offsets.push(w, h, phase);
      uv.push(s, t);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('offsets', new T.Float32BufferAttribute(offsets, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const material = new T.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float t;
      attribute vec3 offsets;
      varying vec2 coords;
      varying float phase;
      void main() {
        coords = uv;
        phase = t*4. + offsets.z;
        vec3 p = position;
        p.x += offsets.x*(uv.x + uv.y*(.24*sin(phase) + .14));
        p.y += offsets.y*(uv.y*(.83 + .16*sin(phase*1.7)) - .06);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec2 coords;
      varying float phase;
      void main() {
        float y = coords.y;
        float d = abs(coords.x + .12*sin(phase + 7.*y) + .09*sin(15.*y - phase));
        float edge = d + pow(y,1.6);
        float core = 1.-smoothstep(.22,.45,edge);
        float alpha = .78*(1.-smoothstep(.38,.5,edge)) + .22*(1.-smoothstep(.45,1.,edge));
        vec3 c = mix(vec3(1.,.051,.008), vec3(1.,.85,.15), core * (1.-y));
        gl_FragColor = vec4(c,alpha*smoothstep(.0,.09,y));
        #include <colorspace_fragment>
      }`,
  });
  const fire = new T.Mesh(g, material);
  fire.renderOrder = 1;
  scene.add(fire);
  return (t) => {
    material.uniforms.t.value = t;
  };
}

export function makeWorld(THREE, scene, biome = 'kyoto') {
  const T = THREE;
  const p = palettes[biome];
  const kyoto = biome === 'kyoto',
    greece = biome === 'marathon';
  const rand = seededRandom(19820508);
  const select = (list) => list[Math.floor(rand() * list.length)];
  const update = [];
  scene.background = new T.Color(p.horizon);
  scene.fog = new T.Fog(p.haze, 21, 88);
  scene.add(new T.HemisphereLight(p.fill, p.bounce, 1.65));
  const key = new T.DirectionalLight(p.sunlight, 2.05);
  key.position.set(-8, 10, 5);
  const rim = new T.DirectionalLight(p.horizon, 1.33);
  rim.position.set(6, 5, -8);
  scene.add(key, rim);
  skyDome(T, scene, p);
  courtyard(T, scene, biome, p, rand);
  if (!kyoto) update.push(lagoon(T, scene, !greece));
  const solid = batch(T, scene, false),
    bright = batch(T, scene, true);
  const { face } = solid;
  const directions = [-1, 1];
  function box(x, y, z, w, h, d, c, draw = face) {
    const x0 = x - w / 2,
      x1 = x + w / 2;
    const y0 = y - h / 2,
      y1 = y + h / 2;
    const z0 = z - d / 2,
      z1 = z + d / 2;
    const a = [x0, y0, z0],
      b = [x1, y0, z0],
      e = [x1, y0, z1],
      f = [x0, y0, z1];
    const l = [x0, y1, z0],
      m = [x1, y1, z0],
      n = [x1, y1, z1],
      o = [x0, y1, z1];
    draw(c, o, n, m, l);
    draw(c, a, b, e, f);
    draw(c, f, e, n, o);
    draw(c, b, a, l, m);
    draw(c, e, b, m, n);
    draw(c, a, f, o, l);
  }
  function post(x, y, z, r, top, h, c, sides = 8, dx = 0, dz = 0) {
    for (let i = 0; i < sides; i++) {
      const v = (TAU * i) / sides,
        w = (TAU * (i + 1)) / sides;
      const a = [x + r * sin(v), y, z + r * cos(v)],
        b = [x + r * sin(w), y, z + r * cos(w)];
      const u = [x + dx + top * sin(v), y + h, z + dz + top * cos(v)];
      const t = [x + dx + top * sin(w), y + h, z + dz + top * cos(w)];
      if (top) {
        face(c, a, b, t, u);
        face(c, u, t, [x + dx, y + h, z + dz]);
      } else face(c, a, b, u);
    }
  }
  // Irregular faceted crown or boulder, built from two offset rings.
  function rock(x, y, z, w, h, d, tint) {
    const a = [],
      b = [];
    for (let i = 0; i < 7; i++) {
      const u = (i * TAU) / 7,
        r = 0.7 + rand() * 0.34;
      a.push([x + w * r * sin(u), y - h * rand() * 0.27, z + d * r * cos(u)]);
      b.push([x + w * 0.68 * sin(u + 0.3), y + h * (0.26 + rand() * 0.36), z + d * 0.68 * cos(u + 0.3)]);
    }
    for (let i = 0; i < 7; i++) {
      const j = (i + 1) % 7;
      face(tint, a[i], a[j], b[j], b[i]);
      face(tint, b[i], b[j], [x + 0.15 * w, y + 0.82 * h, z]);
      face(tint, a[j], a[i], [x, y - 0.51 * h, z]);
    }
  }
  function shade(x, z, w, d, y = -0.025) {
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10,
        b = ((i + 1) * TAU) / 10;
      face(
        kyoto ? 0x2b1d2f : 0x615044,
        [x, y, z],
        [x + w * sin(a), y, z + d * cos(a)],
        [x + w * sin(b), y, z + d * cos(b)],
      );
    }
  }
  function flight(x, z, y, width, count, rise, run, color) {
    for (let i = 0; i < count; i++) {
      box(x, y + ((i + 1) * rise) / 2, z - i * run, width, (i + 1) * rise, run + 0.012, color);
    }
  }
  // Distant folded hills, kept low beside the sun.
  for (let layer = 0; layer < 2; layer++) {
    for (let i = -11; i <= 11; i++) {
      const x = i * 7.8;
      const z = -65 + layer * 19 - rand() * 4;
      const sunGap = Math.abs(x + z * p.sun[0]) < 14;
      const h = (sunGap ? 5.7 : 8.5 + rand() * 7.7) - layer * 4;
      post(x, -4, z, 10 + rand() * 12, 1 + rand() * 2.1, h + 4, layer ? p.near : p.far, 7, rand() * 10 - 5);
    }
  }
  post(0, -1.9, 0, 16.75, 16.75, 1.865, p.base, 112);
  post(0, -0.4, 0, 16.82, 16.82, 0.23, p.trim, 112);
  for (let i = 0; i < 64; i++) {
    const a = (TAU * i) / 64;
    if (!kyoto)
      rock(
        17.1 * sin(a),
        -0.85,
        17.1 * cos(a),
        0.8 + rand(),
        0.4 + rand() * 0.52,
        0.9,
        select([p.base, p.trim, 0x766458]),
      );
  }
  function pennant(x, z, h, ground, cloth, border) {
    const y = h + ground;
    post(x, ground, z, 0.075, 0.065, h + 0.15, 0x50281d, 6);
    box(x + 0.5, y, z, 1.33, 0.095, 0.095, 0x6c3c25);
    box(x + 0.56, y - 1.46, z, 0.93, 2.83, 0.055, cloth);
    for (const k of [-2.58, -0.25]) box(x + 0.56, y + k, z + 0.04, 0.93, 0.076, 0.03, border);
    for (let i = 0; i < 3; i++) {
      const cy = y - 0.89 - i * 0.51;
      face(
        border,
        [x + 0.56, cy - 0.21, z + 0.04],
        [x + 0.79, cy, z + 0.04],
        [x + 0.56, cy + 0.21, z + 0.04],
        [x + 0.33, cy, z + 0.04],
      );
    }
    post(x, y + 0.12, z, 0.12, 0, 0.27, border);
  }
  const fires = [];
  function maple(x, z, h) {
    const wood = 0x472029;
    shade(x, z, 2.7, 1.4);
    post(x, -0.09, z, 0.38, 0.17, h * 0.78, wood, 7, 0.42);
    for (let i = 0; i < 7; i++) {
      const a = (i * TAU) / 7;
      const length = h * (0.2 + rand() * 0.23);
      const dx = sin(a) * length,
        dz = cos(a) * length;
      const y = h * (0.54 + rand() * 0.28);
      post(x + 0.18, h * 0.33, z, 0.152, 0.095, y - h * 0.33, wood, 6, dx, dz);
      const tint = select([0xbc2034, 0xbf3729, 0xe24c15, 0x8b1638]);
      rock(x + dx, y, z + dz, h * 0.36, h * 0.29, h * 0.28, tint);
      rock(
        x + dx * 0.88,
        y + h * 0.11,
        z + dz,
        h * 0.28,
        h * 0.21,
        h * 0.22,
        select([0xe93421, 0xf37226, 0xd63819]),
      );
    }
    rock(x + 0.4, h * 0.88, z, h * 0.4, h * 0.25, h * 0.35, 0xd92d19);
  }
  // Tiled eaves with swept corners. Each roof is assembled from the two
  // sloping halves, their fascia, ridgeline and gold end caps.
  function eaves(x, y, z, w, d, h) {
    const roof = 0x292338,
      trim = 0xbb702b;
    const segments = 20;
    const edge = (u, side, drop = 0) => [
      x + (u * w) / 2,
      y + Math.pow(u, 4) * h * 0.43 - drop,
      z + (side * d) / 2,
    ];
    const ridge = (u) => [x + u * w * 0.38, y + h, z];
    for (const s of directions) {
      for (let i = 0; i < segments; i++) {
        const u = (2 * i) / segments - 1,
          v = (2 * (i + 1)) / segments - 1;
        const a = edge(u, s),
          b = edge(v, s);
        face(i % 2 ? roof : 0x34293c, a, b, ridge(v), ridge(u));
        face(trim, a, b, edge(v, s, 0.11), edge(u, s, 0.11));
        face(0x4a1425, edge(u, s, 0.11), edge(v, s, 0.11), edge(v, s, 0.28), edge(u, s, 0.28));
      }
      face(roof, edge(s, -1), edge(s, 1), ridge(s));
      post(x + s * w * 0.38, y + h, z, 0.16, 0.04, 0.57, trim, 6, 0.27 * s);
    }
    box(x, y + h, z, w * 0.8, 0.22, 0.28, 0x1e1c2a);
    box(x, y + h + 0.12, z, w * 0.75, 0.065, 0.23, trim);
  }
  function temple(x, z, width, levels, base) {
    const red = 0xa22321,
      wood = 0x602237,
      trim = 0xefad50;
    box(x, 0.38, z, width + 1.9, 1.05, 6, 0x604052);
    for (let n = 0; n < levels; n++) {
      const w = width * Math.pow(0.76, n);
      const y = base + n * 3.63;
      const depth = 5.4 - n * 0.5;
      const front = z + depth * 0.5;
      const num = Math.ceil(w / 2.2);
      box(x, y + 1.5, z, w, 3, depth, wood);
      box(x, y + 0.12, z, w + 1.14, 0.36, depth + 0.95, red);
      box(x, y + 0.3, z, w + 1.14, 0.087, depth + 0.95, trim);
      box(x, y + 1.54, front + 0.02, w - 0.18, 1.85, 0.055, 0xff9e39, bright.face);
      for (let j = 0; j <= num; j++) {
        const a = x - w / 2 + (w * j) / num;
        box(a, y + 1.58, front + 0.18, 0.23, 2.9, 0.29, red);
        box(a, y + 0.48, front + 0.18, 0.28, 0.16, 0.34, trim);
        box(a, y + 2.8, front + 0.17, 0.57, 0.25, 0.65, 0x7b1e24);
        if (j < num) {
          for (let k = 1; k <= 3; k++)
            box(a + (w * k) / num / 4, y + 1.57, front + 0.08, 0.047, 1.98, 0.09, wood);
        }
      }
      for (const yy of [1.17, 1.93, 2.46]) box(x, y + yy, front + 0.09, w, 0.062, 0.08, wood);
      box(x, y + 2.95, z, w + 0.9, 0.32, depth + 0.85, 0x7c2023);
      eaves(x, y + 3.22, z, w + 3, depth + 2.5, n === levels - 1 ? 2.28 : 1.42);
      if (n === 0) {
        box(x, y + 1.56, front + 0.18, 2.25, 2.45, 0.22, 0x391529);
        box(x, y + 1.55, front + 0.34, 0.08, 2.45, 0.12, red);
        for (const s of directions) {
          box(x + s * 1.17, y + 1.58, front + 0.36, 0.19, 2.64, 0.18, red);
          box(x + s * 1.93, y + 2.21, front + 0.56, 0.43, 0.74, 0.46, 0xff6422, bright.face);
          for (const a of [1.81, 2.59]) box(x + s * 1.93, y + a, front + 0.56, 0.49, 0.11, 0.49, wood);
        }
      }
      for (let j = 0; j < 2 * w; j++) {
        const dx = (rand() - 0.5) * w;
        if (Math.abs(dx) > w * 0.19) fires.push([x + dx, y + 3.24, front + 0.72, 1.02 + rand() * 2.17]);
      }
    }
    flight(x, z + 5.2, 0, width * 0.56, 6, base / 6, 0.38, 0x7c5960);
    shade(x, z + 2, width * 0.65, 4.9);
  }

  if (kyoto) {
    box(0, -0.64, 0, 108, 1.19, 108, 0x623c46);
    temple(0, -23.1, 15.8, 2, 0.89);
    for (const s of directions) {
      temple(s * 23, -29, 11.8, 2, 0.8);
      temple(s * 32, -36, 6, 4, 0.8);
      maple(s * 13.1, -17.26, 8.2);
      maple(s * 20.36, -7.3, 6.9);
      maple(s * 24, -2.4, 8);
      maple(s * 27.2, -19, 7.3);
      for (let i = 0; i < 14; i++) {
        const z = 4 - i * 1.8;
        box(s * 22, 1.14, z, 1, 2.46, 1.84, 0xb57661);
        box(s * 22, 2.52, z, 1.75, 0.36, 1.84, 0x2e1d35);
        box(s * 21.44, 1.1, z, 0.26, 2.7, 0.26, 0x4a2231);
        box(s * 21.44, 0.32, z, 0.23, 0.67, 1.8, 0x463147);
      }
      for (const [x, z] of [
        [6.1, -16.92],
        [15, -9.6],
        [17.6, -2.8],
      ]) {
        pennant(s * x - 0.4, z, 4.78, 0, 0x8f1629, 0xffb842);
      }
      for (let i = 0; i < 44; i++) {
        const x = s * (4 + rand() * 12);
        fires.push([x, -0.025, -19.4 + rand() * 0.8, 1.35 + rand() * 2.9]);
      }
      for (const [x, z] of [
        [3.8, -16.82],
        [9.5, -14.3],
        [13.9, -10.1],
        [16.5, -5.9],
        [17.51, 0.5],
      ]) {
        const u = s * x;
        shade(u, z, 0.79, 0.59);
        box(u, 0.13, z, 0.9, 0.32, 0.9, 0x56394a);
        post(u, 0.23, z, 0.26, 0.22, 0.78, 0x654554);
        box(u, 1, z, 0.72, 0.15, 0.72, 0x422538);
        box(u, 1.37, z, 0.49, 0.61, 0.49, 0xffbd46, bright.face);
        post(u, 1.65, z, 0.7, 0.15, 0.43, 0x3b283e, 4);
        post(u, 2.08, z, 0.12, 0, 0.23, 0xc87d30);
      }
    }
    for (let i = 0; i < 700; i++) {
      const a = rand() * TAU,
        radius = 16.8 + rand() * 5;
      const x = sin(a) * radius,
        z = cos(a) * radius;
      face(
        select([0xd5321d, 0xde6821, 0xec8d35, 0x871326]),
        [x, -0.021, z],
        [x + 0.21, -0.013, z + 0.11],
        [x + 0.06, -0.02, z + 0.16],
      );
    }
    update.push(firelight(T, scene, fires, rand));
  }

  function column(x, z, y, h, full) {
    const ivory = 0xeedfc0;
    box(x, y + 0.18, z, 1.4, 0.36, 1.4, 0xafa181);
    post(x, y + 0.36, z, 0.65, 0.6, 0.21, ivory, 12);
    post(x, y + 0.55, z, 0.54, 0.43, h - 0.55, ivory, 16);
    if (full) {
      post(x, y + h - 0.26, z, 0.46, 0.65, 0.31, 0xdab789, 12);
      box(x, y + h + 0.1, z, 1.28, 0.3, 1.28, ivory);
    } else {
      box(x + 0.6, y + 0.11, z + 0.8, 0.83, 0.35, 0.67, ivory);
    }
  }
  function sanctuary(x, z, y) {
    const white = 0xf4e5c8;
    box(x, y - 1.5, z, 16.2, 2.99, 9, 0xdec49c);
    box(x, y + 0.25, z, 15.72, 0.5, 8.65, white);
    box(x, y + 3.3, z, 12.3, 5.65, 4.5, 0x927569);
    box(x, y + 2.51, z + 2.28, 3.43, 4.33, 0.16, 0x34233d);
    for (let i = 0; i < 8; i++) column(x + 1.94 * (i - 3.5), z + 3.39, y + 0.51, 5.55, true);
    for (const s of directions) {
      for (let i = 0; i < 3; i++) column(x + s * 6.78, z + 1.13 - i * 2.26, y + 0.51, 5.55, true);
    }
    shade(x, z + 3.6, 7.5, 0.66, y + 0.515);
    box(x, y + 6.53, z, 15.39, 0.63, 8.1, white);
    box(x, y + 7.06, z, 15.58, 0.47, 8.24, 0x28587d);
    for (let i = -9; i <= 9; i++) box(x + 0.8 * i, y + 7.06, z + 4.17, 0.27, 0.47, 0.16, white);
    box(x, y + 7.43, z, 16, 0.29, 8.7, white);
    face(0xc28248, [x - 8, y + 7.57, z + 4.3], [x + 8, y + 7.57, z + 4.3], [x, y + 9.73, z + 4.3]);
    face(0x28587d, [x - 6.37, y + 7.68, z + 4.31], [x + 6.37, y + 7.68, z + 4.31], [x, y + 9.43, z + 4.31]);
    for (const s of directions) {
      const a = x + 8.38 * s;
      face(
        0xc86842,
        [a, y + 7.53, z + 4.6],
        [a, y + 7.53, z - 4.6],
        [x, y + 9.76, z - 4.6],
        [x, y + 9.76, z + 4.6],
      );
      face(
        white,
        [a, y + 7.51, z + 4.64],
        [a, y + 7.76, z + 4.64],
        [x, y + 9.98, z + 4.64],
        [x, y + 9.73, z + 4.64],
      );
    }
  }
  function grove(x, z, h) {
    post(x, -0.2, z, 0.21, 0.12, h * 0.46, 0x5a3b2c);
    for (let i = 0; i < 3; i++) {
      const y = (0.29 + i * 0.17) * h;
      post(x, y, z, h * (0.18 - i * 0.031), 0.02, h * 0.5, select([0x24574e, 0x477343, 0x275840]));
    }
  }
  function boat(x, z, size) {
    const w = size * 3.87;
    box(x, -0.72, z, w, 0.77 * size, size, 0x8c402b);
    for (const s of directions) {
      face(
        0x8c402b,
        [x + s * w * 0.5, -1, z + size * 0.5],
        [x + s * w * 0.5, -0.4, z + size * 0.5],
        [x + s * w * 0.8, 0.1, z + size * 0.5],
      );
    }
    box(x, size * 1.5 - 1, z, 0.1, size * 3.55, 0.1, 0x76412c);
    for (let i = 0; i < 5; i++) {
      const a = x + size * (i * 0.68 - 1.6),
        b = a + size * 0.68;
      face(
        i === 2 ? 0xd34f3c : 0xfff4cd,
        [a, -1 + size * 0.85, z + 0.23],
        [b, -1 + size * 0.85, z + 0.23],
        [b + 0.14, -1 + size * 3.21, z],
        [a + 0.14, -1 + size * 3.21, z],
      );
    }
  }
  if (greece) {
    box(-5, -0.94, -25, 24, 2.4, 12, 0x978770);
    box(-5, 0.26, -25, 24, 0.15, 12, 0xdebc87);
    sanctuary(-5, -25, 0.59);
    flight(-5, -17.1, -1.18, 15.7, 10, 0.23, 0.42, 0xdcc7a7);
    boat(11, -31, 1.29);
    boat(27, -37, 1.95);
    boat(-33, -38, 1.7);
    for (const s of directions) {
      for (let i = 0; i < 10; i++) {
        rock(
          s * (18 + rand() * 2),
          -0.41,
          -i * 1.98,
          1.6 + rand(),
          1.48,
          2.64,
          select([0xc29664, 0x96867b, 0xaf9673]),
        );
      }
      for (const [x, z, h] of [
        [17.3, -4.25, 5.29],
        [15.15, -9.6, 3.48],
        [12.8, -12.56, 5.46],
        [8.4, -15.8, 2.15],
      ]) {
        box(s * x, -0.55, z, 2.03, 1.56, 2.03, 0xac8e74);
        column(s * x, z, 0.26, h, h > 4);
      }
      for (let i = 0; i < 6; i++) grove(s * (18.4 + rand() * 1.54), -i * 4, rand() * 3 + 5.41);
      pennant(s * 14 - 0.43, -12.21, 4.39, 0, 0x105486, 0xeab349);
    }
    for (let i = 0; i < 11; i++) {
      rock(
        -16 - rand() * 12,
        -0.32,
        -22 - rand() * 6,
        4.1,
        3 + rand() * 5,
        3,
        select([0x998c87, 0x6d8052, 0x7f8d50]),
      );
      grove(-15 - rand() * 11, -20 - rand() * 7, 8 + rand() * 2);
    }
  }
  function palm(x, z, h) {
    const dx = rand() * 1.45 - 0.72;
    post(x, -0.18, z, 0.31, 0.14, h, 0x865534, 7, dx);
    for (let i = 0; i < 11; i++) {
      const a = (i * TAU) / 11,
        length = h * (0.34 + 0.28 * rand());
      const crown = [x + dx, h - 0.2, z];
      const mid = [x + dx + length * 0.56 * sin(a), h + rand() * 0.89, z + length * 0.56 * cos(a)];
      const tip = [x + dx + length * sin(a), h - rand() * 1.54, z + length * cos(a)];
      for (const s of directions) {
        const edge = [mid[0] + s * 0.42 * cos(a), mid[1] - 0.31, mid[2] - s * 0.42 * sin(a)];
        face(s > 0 ? 0x4b963e : 0x237658, crown, edge, tip, mid);
      }
    }
  }
  function pyramid(x, z, y, steps) {
    const w = steps * 2.48;
    for (let i = 0; i < steps; i++) {
      const d = w - i * 1.37;
      const level = y + i * 1.075;
      box(x, level + 0.49, z, d, 1.06, d, 0xb79169);
      box(x, level + 0.95, z, d + 0.36, 0.27, d + 0.36, 0xefce91);
      box(x, level + 0.68, z, d + 0.15, 0.22, d + 0.15, 0x944131);
    }
    const summit = y + steps * 1.075;
    const width = steps * 0.73;
    flight(x, z + w / 2 + 0.91, y, width, steps * 4, 0.27, 0.163, 0xffdfa4);
    for (const s of [-1, 0, 1]) {
      const x1 = x + s * width * 0.5;
      const z1 = z + w / 2 + 1.04;
      const z2 = z1 - steps * 0.65;
      const a = [x1 - 0.21, y + 0.45, z1],
        b = [x1 + 0.21, y + 0.45, z1];
      const c = [x1 + 0.21, summit + 0.54, z2],
        d = [x1 - 0.21, summit + 0.54, z2];
      face(0xf7cd8a, a, b, c, d);
      face(0xae5532, b, [b[0], y, z1], [c[0], y, z2], c);
      face(0xae5532, a, [a[0], y, z1], [d[0], y, z2], d);
      box(x1, y + 0.52, z1, 0.76, 1, 0.73, 0x176664);
    }
    for (const s of directions) {
      const x1 = x + s * (steps > 4 ? 1.87 : 1.46);
      const hue = s > 0 ? 0xb33324 : 0x086975;
      box(x1, summit + 1.27, z, 2.76, 2.55, 2.94, 0xe8bb7e);
      box(x1, summit + 1.12, z + 1.47, 1.42, 2.22, 0.1, 0x341e28);
      for (const u of directions) box(x1 + u * 1.09, summit + 1.24, z + 1.52, 0.31, 2.48, 0.12, hue);
      box(x1, summit + 2.76, z, 3.07, 0.67, 3.18, hue);
      box(x1, summit + 3.18, z, 3.49, 0.29, 3.44, 0xf2c87b);
      box(x1, summit + 3.49, z, 2.75, 0.36, 2.96, hue);
      for (let i = -2; i <= 2; i++) {
        box(x1 + i * 0.56, summit + 2.79, z + 1.62, 0.25, 0.27, 0.11, 0xfbb83f);
        box(x1 + i * 0.56, summit + 3.89, z, 0.27, 0.55, 0.67, 0xfcdda0);
      }
    }
  }
  if (!kyoto && !greece) {
    box(0, -0.74, -27, 22, 1.73, 19, 0xa0644a);
    box(0, 0.14, -27, 22.26, 0.24, 19.18, 0xd7a56c);
    box(0, -0.47, -17.48, 8.94, 0.98, 1.97, 0x9b6444);
    pyramid(0, -26, 0.26, 6);
    for (const s of directions) {
      box(s * 22, -0.65, -26, 14.62, 1.79, 13, 0x926145);
      pyramid(s * 22, -26, 0.3, 4);
      for (let i = 0; i < 4; i++) {
        const x = s * (21.42 + rand() * 1.52),
          z = -i * 5.45;
        rock(x, -0.69, z, 1.94, 1.12, 2.34, 0x577d4b);
        palm(x, z, 4.2 + rand() * 2.47);
      }
      for (let i = 0; i < 4; i++) {
        const a = s * (0.44 + i * 0.311);
        const x = 17.68 * sin(a),
          z = -17.68 * cos(a);
        const h = i % 2 ? 2.9 : 1.84;
        box(x, -0.46, z, 1.39, 1.55, 1.39, 0xa6683a);
        box(x, h / 2, z, 1.04, h, 1.04, 0x186a60);
        box(x, h - 0.42, z + 0.54, 0.58, 0.56, 0.21, 0xfac246);
        for (const y of [0.54, h]) box(x, y, z, 1.24, 0.27, 1.24, 0xe9b25d);
        box(x, h + 0.23, z, 1, 0.27, 1, 0xab402a);
      }
      for (let i = 0; i < 24; i++) {
        const x = s * (9.4 + rand() * 40),
          z = -38 - rand() * 6;
        box(x, -0.32, z, 4.2, 2.34, 3.5, 0xd69d66);
        box(x, 1, z, 4.52, 0.37, 3.94, 0xb44326);
        if (i % 3 === 0) palm(x, z, 4.9);
      }
    }
  }

  solid.bake();
  if (kyoto) bright.bake();

  // One dynamic point cloud for sparks or flecks of windblown pollen.
  const count = kyoto ? 224 : 78,
    data = new Float32Array(count * 3);
  const drift = Array.from({ length: count }, () => [
    rand() * 42 - 21,
    rand() * 11,
    rand() * 34 - 25,
    rand() * 1.43 + 0.63,
  ]);
  const dust = new T.BufferGeometry();
  dust.setAttribute('position', new T.BufferAttribute(data, 3).setUsage(T.DynamicDrawUsage));
  const motes = new T.Points(
    dust,
    new T.PointsMaterial({
      color: kyoto ? 0xffb847 : 0xfff2a4,
      size: kyoto ? 0.112 : 0.073,
      transparent: true,
      opacity: kyoto ? 0.89 : 0.7,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  motes.frustumCulled = false;
  scene.add(motes);
  update.push((t) => {
    for (let i = 0; i < count; i++) {
      const [x, y, z, speed] = drift[i];
      data[i * 3] = x + 0.86 * sin(t * speed + y);
      data[i * 3 + 1] = (y + t * speed * (kyoto ? 1 : 0.25)) % 11;
      data[i * 3 + 2] = z + 0.65 * cos(t * speed);
    }
    dust.attributes.position.needsUpdate = true;
  });
  return function animate(timeSeconds) {
    for (const tick of update) tick(timeSeconds);
  };
}
