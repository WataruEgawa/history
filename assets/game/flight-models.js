// A small loft builder for the original courier craft. Every rigid assembly
// is packed into one indexed mesh, including paint, markings and trim.
const { sin, cos, PI } = Math;
const circle = 2 * PI;
// Doped fabric and riveted sheet: panel joints, fastenings, oil and wear.
let shared;
function skinned(T) {
  if (shared) return shared;
  const mat = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.46,
    metalness: 0.22,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 spot,ways;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nspot=position;ways=normal;',
      );
    shader.fragmentShader =
      `varying vec3 spot,ways;
      float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
      ` +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          vec3 w3=abs(ways);
          bool wingFace=w3.y>.6&&abs(spot.x)>.55;
          vec2 sheet=wingFace?spot.xz*vec2(1.55,1.):vec2(spot.z*1.25,atan(spot.x,spot.y)*1.6);
          vec2 e=abs(fract(sheet)-.5);
          float wide=max(fwidth(sheet.x),fwidth(sheet.y));
          float joint=smoothstep(.5-.018-wide,.5-.004,max(e.x,e.y))*clamp(1.4-wide*9.,0.,1.);
          vec2 rv=fract(sheet*vec2(12.,12.))-.5;
          float nearJoint=smoothstep(.43,.45,max(e.x,e.y))*(1.-joint);
          float rivet=smoothstep(.24,.1,length(rv))*nearJoint*clamp(1.-wide*30.,0.,1.);
          float stain=vn(spot.xz*vec2(3.1,1.1)+spot.y*2.)*.6+vn(spot.xz*9.)*.4;
          float soot=smoothstep(-2.7,-1.6,spot.z)*smoothstep(1.4,-.6,spot.z)*smoothstep(.36,.6,abs(spot.x))*smoothstep(.95,.62,abs(spot.x))*step(spot.y,.3);
          diffuseColor.rgb*=.8+.34*stain;
          diffuseColor.rgb*=1.-.5*joint-.16*rivet;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.028,.026),soot*(.3+.4*stain));
          float chip=smoothstep(.72,.78,vn(spot.xz*21.+spot.y*9.))*smoothstep(.5,.75,vn(spot.xz*1.7+3.));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.43,.44),chip*.55);
          roughnessFactor=clamp(.36+.3*stain+.3*soot,.2,1.);`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.9,chip*.6);',
        );
  };
  mat.customProgramCacheKey = () => 'airframe';
  return (shared = mat);
}

function atelier(T) {
  const pos = [],
    colors = [],
    indices = [];
  const color = new T.Color();
  function vertex(x, y, z, c) {
    color.set(c);
    colors.push(color.r, color.g, color.b);
    pos.push(x, y, z);
    return pos.length / 3 - 1;
  }
  function strip(prev, row, loop = false) {
    for (let i = 0; i < row.length - (loop ? 0 : 1); i++) {
      const j = (i + 1) % row.length;
      indices.push(prev[i], prev[j], row[i], row[i], prev[j], row[j]);
    }
  }
  // [z, half width, centre y, half height, colour]
  function shell(rows, x = 0, steps = 24) {
    let prev;
    for (const [z, w, y, h, tone] of rows) {
      const row = [];
      for (let i = 0; i < steps; i++) {
        const a = (i * circle) / steps;
        row.push(vertex(x + cos(a) * w, y + sin(a) * h, z, tone));
      }
      if (prev) strip(prev, row, true);
      prev = row;
    }
  }
  function rod(from, to, r, c, steps = 7) {
    const a = new T.Vector3(...from),
      b = new T.Vector3(...to);
    const direction = b.clone().sub(a).normalize();
    const right = new T.Vector3(1, 0, 0);
    if (Math.abs(direction.x) > 0.86) right.set(0, 0, 1);
    const up = new T.Vector3().crossVectors(direction, right).normalize();
    right.crossVectors(up, direction);
    const row = [],
      row2 = [];
    for (let i = 0; i < steps; i++) {
      const angle = (circle * i) / steps;
      const off = right
        .clone()
        .multiplyScalar(cos(angle) * r)
        .addScaledVector(up, sin(angle) * r);
      row.push(vertex(a.x + off.x, a.y + off.y, a.z + off.z, c));
      row2.push(vertex(b.x + off.x, b.y + off.y, b.z + off.z, c));
    }
    strip(row, row2, true);
  }
  // A tapering curved foil with a slight crown and a fine trailing edge.
  function wing(stations, side, vertical = false) {
    let prev;
    for (const [x, y, front, back, thick, c] of stations) {
      const row = [];
      for (const [u, v] of [
        [0, 0],
        [0.08, 0.74],
        [0.31, 1],
        [0.68, 0.62],
        [1, 0],
        [0.33, -0.6],
        [0.07, -0.43],
      ]) {
        const a = side * (x + (vertical ? v * thick : 0));
        row.push(vertex(a, y + (vertical ? 0 : v * thick), front + u * (back - front), c));
      }
      if (prev) strip(prev, row, true);
      prev = row;
    }
  }
  function emblem(x, y, z, r, base) {
    const k = vertex(x, y + 0.023, z, base);
    const edge = [];
    for (let j = 0; j < 24; j++) {
      const a = (circle * j) / 24;
      edge.push(vertex(x + r * cos(a), y, z + r * sin(a), base));
    }
    for (let j = 0; j < 24; j++) indices.push(k, edge[(j + 1) % 24], edge[j]);
    // A plain roundel: a pale ring about a dark field.
    for (const [k0, k1, tone, lift] of [
      [0.72, 0.96, 0xe9e2cf, 0.03],
      [0, 0.34, 0xc23a26, 0.032],
    ])
      for (let j = 0; j < 24; j++) {
        const p = (i, k) =>
          vertex(x + r * k * cos((circle * i) / 24), y + lift, z + r * k * sin((circle * i) / 24), tone);
        const a = p(j, k0),
          b = p(j + 1, k0),
          c = p(j, k1),
          d = p(j + 1, k1);
        indices.push(a, b, c, b, d, c);
      }
  }
  function build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return new T.Mesh(g, skinned(T));
  }
  return { shell, rod, wing, emblem, build };
}

export function courier(T, year) {
  const early = year < 1930,
    late = year >= 1950;
  const body = atelier(T);
  const hull = early ? 0x9a2414 : late ? 0x5f6f7c : 0x3f5a4a;
  const trim = early ? 0xd9b25a : late ? 0xc8452c : 0xd2452a;
  const ivory = early ? 0xdccfae : 0xd8d6c8;
  const bronze = 0xd19d51,
    dark = 0x152536,
    steel = 0x89a4ae;
  body.shell([
    [-3.64, 0.05, 0.02, 0.04, ivory],
    [-3.13, 0.38, 0.02, 0.36, trim],
    [-2.95, 0.42, 0.02, 0.4, dark],
    [-2.87, 0.45, 0.02, 0.43, ivory],
    [-2.76, 0.47, 0.02, 0.46, hull],
    [-1.54, 0.61, 0, 0.63, hull],
    [-0.73, 0.64, 0, 0.67, hull],
    [0.45, 0.61, 0.02, 0.66, hull],
    [0.88, 0.55, 0.04, 0.59, hull],
    [1.04, 0.52, 0.05, 0.56, ivory],
    [1.12, 0.51, 0.05, 0.55, ivory],
    [1.15, 0.51, 0.05, 0.55, hull],
    [2.75, 0.26, 0.21, 0.33, hull],
    [2.92, 0.24, 0.21, 0.31, trim],
    [3.48, 0.13, 0.23, 0.16, hull],
    [3.57, 0.01, 0.23, 0.01, dark],
  ]);
  // Smoked glass, curved canopy ribs and a dorsal highlight.
  body.shell([
    [-1.76, 0.06, 0.49, 0.03, steel],
    [-1.29, 0.32, 0.53, 0.27, 0x447987],
    [-0.87, 0.39, 0.56, 0.43, 0x123150],
    [-0.58, 0.42, 0.56, 0.48, 0x315c78],
    [0.16, 0.39, 0.59, 0.43, 0x16324c],
    [0.48, 0.33, 0.56, 0.32, 0x253245],
    [0.91, 0.08, 0.52, 0.06, steel],
  ]);
  for (const [z, w, h] of [
    [-1.16, 0.37, 0.35],
    [-0.51, 0.435, 0.505],
    [0.28, 0.4, 0.45],
  ]) {
    const joint = (a) => [w * cos(a), 0.55 + h * sin(a), z];
    for (let i = 0; i < 12; i++) body.rod(joint((i * PI) / 12), joint(((i + 1) * PI) / 12), 0.025, ivory);
  }
  body.rod([0, 1.075, -0.55], [0, 1.001, 0.28], 0.021, bronze);
  for (const s of [-1, 1]) {
    const wings = early ? [-0.36, 0.79] : [-0.23];
    for (const level of wings) {
      const part = (x, c) => {
        const rake = late ? x * 0.85 : early ? 0 : x * 0.21;
        const y = level + (early ? x * 0.027 : 0.088 * x) + 0.055 * sin(x * 1.66);
        return [
          x,
          y,
          -1.93 + rake + x * 0.066,
          late ? 1.4 + 0.28 * x : early ? 0.04 - 0.04 * x : 0.72 - 0.066 * x,
          0.19 - 0.023 * x,
          c,
        ];
      };
      body.wing(
        [
          part(0.12, hull),
          part(0.99, hull),
          part(1.24, hull),
          part(2.08, hull),
          part(3.42, hull),
          part(3.48, ivory),
          part(3.66, ivory),
          part(3.68, hull),
          part(4.12, hull),
          part(4.14, trim),
          part(4.39, trim),
          [
            4.47,
            level + (early ? 0.1 : 0.59),
            late ? 2.15 : early ? -1.15 : -0.5,
            late ? 2.38 : -0.22,
            0.02,
            dark,
          ],
        ],
        s,
      );
      for (let j = 1; j < 8; j++) {
        const x = 0.58 + 0.45 * j;
        const [, y, f, b, w] = part(x, hull);
        body.rod(
          [s * x, y + 0.74 * w, f + 0.081 * (b - f)],
          [s * x, y + 1.01 * w, f + 0.31 * (b - f)],
          0.009,
          steel,
          4,
        );
        body.rod(
          [s * x, y + 1.01 * w, f + 0.31 * (b - f)],
          [s * x, y + 0.63 * w, f + 0.68 * (b - f)],
          0.009,
          dark,
          4,
        );
      }
      const [, y, a, b, w] = part(2.85, hull);
      body.emblem(2.85 * s, y + w + 0.045, a + (b - a) * 0.39, late ? 0.25 : 0.38, dark);
      const [, ya, fa, ba, wa] = part(1.7, hull);
      const [, yb, fb, bb, wb] = part(3.82, hull);
      body.rod(
        [s * 1.7, ya + wa * 0.46, ba * 0.76 + fa * 0.24],
        [s * 3.82, yb + wb * 0.6, bb * 0.76 + fb * 0.24],
        0.018,
        bronze,
      );
    }
    if (early) {
      for (const x of [0.87, 3.18]) {
        body.rod([s * x, -0.25, -1.25], [s * x, 0.84, -1.34], 0.047, bronze);
        body.rod([s * x, -0.25, -1.25], [s * x, 0.84, -0.25], 0.047, dark);
      }
      body.rod([s * 0.88, -0.22, -1.29], [s * 3.18, 0.88, -1.32], 0.013, steel);
      body.rod([s * 0.88, 0.84, -0.21], [s * 3.18, -0.22, -0.29], 0.013, steel);
    }
    body.wing(
      [
        [0.05, 0.24, 1.89, 3.47, 0.096, hull],
        [0.76, 0.28, 2.18, 3.48, 0.087, hull],
        [1.04, 0.31, 2.29, 3.48, 0.081, ivory],
        [1.17, 0.32, 2.37, 3.48, 0.075, ivory],
        [1.22, 0.33, 2.42, 3.48, 0.069, trim],
        [1.61, 0.39, 2.87, 3.39, 0.04, trim],
        [1.68, 0.4, 3.02, 3.16, 0.017, ivory],
      ],
      s,
    );
    if (late)
      body.wing(
        [
          [0.64, 0.07, 0.91, 2.95, 0.1, hull],
          [0.88, 0.81, 1.71, 3.06, 0.08, hull],
          [1.02, 1.28, 2.28, 3.19, 0.06, ivory],
          [1.09, 1.49, 2.45, 3.17, 0.03, trim],
        ],
        s,
        true,
      );
    if (!late) continue;
    const x = s * (late ? 0.74 : 0.77);
    body.shell(
      [
        [-1.31, 0.04, -0.12, 0.04, steel],
        [-0.82, 0.31, -0.12, 0.32, hull],
        [0.44, 0.35, -0.11, 0.34, hull],
        [0.82, 0.34, -0.11, 0.31, ivory],
        [0.91, 0.32, -0.1, 0.29, steel],
        [0.99, 0.31, -0.1, 0.28, dark],
        [1.04, 0.294, -0.1, 0.27, bronze],
        [1.08, 0.263, -0.1, 0.25, dark],
        [1.09, 0.21, -0.1, 0.21, 0x21cdeb],
        [1.1, 0.145, -0.1, 0.15, 0x7ffff4],
        [1.11, 0.001, -0.1, 0.001, 0xffffff],
      ],
      x,
      16,
    );
  }
  if (!late)
    body.wing(
      [
        [0, 0.31, 1.49, 3.51, 0.08, hull],
        [0, 0.68, 2.16, 3.57, 0.072, hull],
        [0, 1.04, 2.44, 3.6, 0.054, ivory],
        [0, 1.12, 2.47, 3.58, 0.044, ivory],
        [0, 1.16, 2.5, 3.55, 0.04, trim],
        [0, 1.38, 2.73, 3.46, 0.02, trim],
        [0, 1.44, 2.98, 3.24, 0.01, ivory],
      ],
      1,
      true,
    );
  const mesh = body.build();
  mesh.name = 'Courier';
  return { mesh, tip: [4.43, early ? 0.9 : 0.39, late ? 2.27 : early ? -0.61 : -0.31] };
}

// Fictional aircraft seen from behind in the chase camera. Each squadron
// shares a single rigid mesh. No animated appendages or per-frame rebuilds.
export function squadronPlane(T, stage, leader = false) {
  const early = stage.year < 1930;
  const swept = stage.year >= 1950;
  const delta = stage.year >= 1970;
  const body = atelier(T);
  const dark = 0x17212e,
    white = 0xfff2cc;
  const stripe = leader ? 0xffb633 : 0xd64226;
  const paint =
    stage.sky === 'night'
      ? 0x91a0b5
      : early
        ? 0x61523c
        : swept
          ? 0x536378
          : ['atoll', 'islands', 'harbour'].includes(stage.route)
            ? 0x2c504b
            : 0x475039;
  const base = leader ? 0x922f23 : paint;
  const length = swept ? 4.4 : 3.5;
  const width = leader && !swept ? 5.86 : 5;
  body.shell(
    [
      [-length, 0.02, 0.02, 0.02, swept ? dark : stripe],
      [-3.1, 0.42, 0, 0.42, stripe],
      [-2.9, 0.54, 0, 0.54, white],
      [-2.75, 0.58, 0, 0.58, base],
      [-1.2, 0.69, 0, 0.75, base],
      [0.5, 0.6, 0, 0.67, base],
      [1.55, 0.46, 0.04, 0.46, dark],
      [1.58, 0.46, 0.04, 0.46, white],
      [1.96, 0.39, 0.06, 0.42, white],
      [2, 0.39, 0.06, 0.42, base],
      [length - 0.23, swept ? 0.35 : 0.1, 0.14, swept ? 0.35 : 0.15, base],
      [length, 0.02, 0.14, 0.02, dark],
    ],
    0,
    12,
  );
  body.shell(
    [
      [-1.9, 0.02, 0.58, 0.05, dark],
      [-1.42, 0.36, 0.66, 0.37, 0xb6d4e0],
      [-0.65, 0.43, 0.66, 0.53, 0x374753],
      [-0.54, 0.43, 0.66, 0.53, white],
      [-0.47, 0.43, 0.66, 0.53, dark],
      [0.38, 0.34, 0.62, 0.36, 0x3f5764],
      [0.84, 0.04, 0.56, 0.03, base],
    ],
    0,
    10,
  );
  for (const side of [-1, 1]) {
    for (const level of early ? [-0.41, 0.98] : [-0.17]) {
      const panel = (u, color) => {
        const y = level + (early ? 0.1 : 0.55) * u;
        const front = early ? -1.69 : delta ? -2.48 + 4.94 * u : swept ? -1.92 + 4 * u : -1.92 + 1.17 * u;
        const back = early ? 0.45 : delta ? 2.78 : swept ? 0.94 + 1.75 * u : 0.96 - 0.6 * u;
        const round = Math.max(0, (u - 0.93) / 0.07);
        const inset = (back - front) * round * 0.42;
        return [width * u, y, front + inset, back - inset, 0.22 - 0.14 * u, color];
      };
      body.wing(
        [
          panel(0.04, dark),
          panel(0.39, base),
          panel(0.41, leader ? white : base),
          panel(0.44, leader ? white : base),
          panel(0.5, base),
          panel(0.67, base),
          panel(0.68, base),
          panel(0.77, base),
          panel(0.86, base),
          panel(0.87, stripe),
          panel(0.98, stripe),
          panel(1, dark),
        ],
        side,
      );
    }
    if (early) {
      for (const offset of [1.27, width * 0.76]) {
        const x = side * offset;
        body.rod([x, -0.34, -0.62], [x, 1.05, -1.37], 0.065, dark, 5);
        body.rod([x, -0.34, -0.62], [x, 1.05, 0.12], 0.065, dark, 5);
      }
      body.rod([side * 1.27, -0.34, 0], [side * width * 0.76, 1.05, 0], 0.023, dark, 4);
    }
    if (!delta)
      body.wing(
        [
          [0, 0.18, length - 1.62, length, 0.12, base],
          [1.28, 0.33, length - 1.1, length - 0.06, 0.11, base],
          [1.35, 0.35, length - 1.04, length - 0.07, 0.1, white],
          [1.93, 0.4, length - 0.7, length - 0.09, 0.08, stripe],
          [2.08, 0.43, length - 0.39, length - 0.21, 0.03, stripe],
        ],
        side,
      );
  }
  const height = swept ? 2.25 : 1.8;
  body.wing(
    [
      [0, 0.15, length - 2.32, length, 0.11, dark],
      [0, height * 0.54, length - 1.68, length, 0.09, base],
      [0, height * 0.63, length - 1.52, length, 0.08, white],
      [0, height * 0.75, length - 1.35, length, 0.07, white],
      [0, height * 0.78, length - 1.3, length, 0.065, stripe],
      [0, height, length - 0.83, length - (early ? 0.41 : 0.05), 0.04, stripe],
    ],
    1,
    true,
  );
  const mesh = body.build();
  mesh.name = leader ? 'SquadronLeader' : 'SquadronPlane';
  mesh.userData.airframe = early ? 'biplane' : delta ? 'delta' : swept ? 'swept' : 'monoplane';
  mesh.scale.setScalar(leader ? 1.38 : 1);
  return mesh;
}
