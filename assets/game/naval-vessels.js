// One indexed, vertex-coloured surface per vessel. Coordinates default to
// the deck frame, with the bow pointing down -Z. Cloth, signal streamers
// and the oar banks move in the same draw as their rigging.
const { abs, sin, cos, PI, min, max } = Math;
const both = [-1, 1];
const wood = 0,
  alloy = 1,
  canvas = 2,
  streamer = 3,
  bank = 4,
  glass = 5;
const palette = {
  galley: [0x17445b, 0xb62b1f, 0xf1d29d],
  junk: [0x253133, 0x9c271b, 0xe8b86a],
  cog: [0x453329, 0x285369, 0xeac994],
  galleon: [0x372d31, 0x852527, 0xece0bc],
  clipper: [0x192739, 0x16455c, 0xf2d8ad],
  steamer: [0x273747, 0x852a23, 0xdfd9c7],
  liner: [0x3c444a, 0x872216, 0xede1ca],
};

const flow = `
      if(weave.w>1.5 && weave.w<2.5) {
        transformed.z+=weave.z*(.164*sin(flowTime*2.81+position.x*2.13+position.y*1.41)+.041*sin(13.*position.x-flowTime*4.1));
      } else if(weave.w>2.5 && weave.w<3.5) {
        transformed.x+=weave.z*.28*sin(flowTime*6.4-8.1*weave.z);
        transformed.y+=weave.z*.132*sin(flowTime*3.8-9.1*weave.z);
      } else if(weave.w>3.5 && weave.w<4.5) {
        float lever=smoothstep(1.06,3.2,abs(position.x));
        transformed.z+=lever*.53*cos(flowTime*3.6);
        transformed.y+=lever*.37*sin(flowTime*3.6);
      }
`;

// Sails, flags and oars cast shadows in their moving positions.
function shade(T, uniforms) {
  const mat = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.flowTime = uniforms.time;
    shader.vertexShader =
      'attribute vec4 weave;uniform float flowTime;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + flow);
  };
  mat.customProgramCacheKey = () => 'vessel-shade';
  return mat;
}

function material(T, tile, uniforms, foe) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.69,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.flowTime = uniforms.time;
    shader.uniforms.fabric = { value: tile };
    shader.uniforms.mark = { value: new T.Color(foe ? 0x3a2320 : 0xffcc66) };
    shader.vertexShader =
      `
      attribute vec4 weave;
      varying vec4 vWeave;
      varying vec3 vLocal;
      uniform float flowTime;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vWeave=weave;
      vLocal=position;
      ${flow}
    `,
      );
    shader.fragmentShader =
      `
      varying vec3 vLocal;
      varying vec4 vWeave;
      uniform sampler2D fabric;
      uniform vec3 mark;
    ` +
      shader.fragmentShader.replace(
        '#include <metalnessmap_fragment>',
        `
      #include <metalnessmap_fragment>
      float tag=vWeave.w;
      vec2 uv=vec2(vLocal.x+.62*vLocal.z,vLocal.y);
      float patina=texture2D(fabric,uv*vec2(.42,.916)).r;
      if(abs(tag-2.)<.4){
        vec2 panel=vWeave.xy;
        vec2 pos=(panel-.5)*vec2(1.37,1.);
        float angle=atan(pos.y,pos.x+.000001);
        float r=length(pos);
        float dist=min(abs(r-.266),abs(r-.172-.035*cos(8.*angle)));
        float border=min(min(panel.x,1.-panel.x),min(panel.y,1.-panel.y));
        float line=min(min(abs(border-.052),dist),r-.071);
        float aa=max(.0015,length(fwidth(panel))*.42);
        float gilding=1.-smoothstep(.009-aa,.011+aa,line);
        diffuseColor.rgb=mix(diffuseColor.rgb,mark,gilding*.96);
        diffuseColor.rgb*=.86+.24*patina+.086*sin(127.*panel.x);
        // Light seeps through the weave where the sun stands behind the cloth.
        float weaveLine=.93+.07*sin(panel.y*420.)*sin(panel.x*420.);
        diffuseColor.rgb*=weaveLine*(.8+.32*texture2D(fabric,panel*1.7).r)*(1.-.3*smoothstep(.75,1.,1.-panel.y)*patina);
        totalEmissiveRadiance+=diffuseColor.rgb*.16;
        float seam=abs(fract(panel.x*9.)-.5);
        diffuseColor.rgb*=.68+.32*smoothstep(.018,.072,seam+aa*1.85);
        totalEmissiveRadiance+=mark*.073*gilding;
      }else if(tag<.5){
        vec2 plank=vec2(vLocal.x+vLocal.y*.27,vLocal.z+vLocal.y*.5);
        float fine=texture2D(fabric,plank*vec2(.69,.12)).r;
        diffuseColor.rgb*=.57+.67*fine+.19*patina;
        diffuseColor.rgb*=.78+.22*smoothstep(.0,.064,abs(fract(plank.x*6.)-.5));
        diffuseColor.rgb*=mix(vec3(.41,.58,.63),vec3(1.),smoothstep(-.2,.62,vLocal.y));
      }else if(tag<1.5){
        roughnessFactor=.3+.34*patina;
        metalnessFactor=.72;
        diffuseColor.rgb*=.64+.67*patina;
      }else if(tag>8.5){
        roughnessFactor=.86;
        diffuseColor.rgb*=.75+.4*patina;
      }else if(tag>4.5){
        totalEmissiveRadiance+=diffuseColor.rgb*2.31;
      }
    `,
      );
  };
  mat.customProgramCacheKey = () => 'ocean-vessel';
  return mat;
}

export function sculpt(T) {
  const index = [],
    pos = [],
    color = [],
    tags = [],
    c = new T.Color();
  const axis = new T.Vector3(),
    side = new T.Vector3(),
    up = new T.Vector3();
  function vertex(p, tint, tag) {
    const i = pos.length / 3;
    pos.push(p[0], p[1], p[2]);
    c.setHex(tint).multiplyScalar(p[3] ?? 1);
    color.push(c.r, c.g, c.b);
    tags.push(p[4] ?? 0, p[5] ?? 0, p[6] ?? 0, tag);
    return i;
  }
  function sheet(rows, tint, tag = wood) {
    const n = rows[0].length;
    for (let j = 0; j < rows.length; j++)
      for (let k = 0; k < n; k++) {
        const i = vertex(rows[j][k], tint, tag);
        if (j && k) index.push(i - n - 1, i - n, i - 1, i - 1, i - n, i);
      }
  }
  function box(x, y, z, w, h, d, tint, tag = wood) {
    const point = (i) => [
      x + (i & 1 ? w : -w) / 2,
      y + (i & 2 ? h : -h) / 2,
      z + (i & 4 ? d : -d) / 2,
      i & 2 ? 1 : 0.72,
    ];
    for (const [a, b, c, d] of [
      [0, 1, 2, 3],
      [5, 4, 7, 6],
      [0, 4, 2, 6],
      [1, 3, 5, 7],
      [2, 6, 3, 7],
      [0, 1, 4, 5],
    ]) {
      sheet(
        [
          [point(a), point(b)],
          [point(c), point(d)],
        ],
        tint,
        tag,
      );
    }
  }
  function beam(a, b, r, tint, tag = wood, n = 5, r2 = r) {
    axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    if (abs(axis.y) > 0.94) side.set(1, 0, 0);
    else side.set(-axis.z, 0, axis.x).normalize();
    up.crossVectors(axis, side).normalize();
    side.crossVectors(up, axis);
    const rows = [[], []];
    for (let j = 0; j <= n; j++) {
      const angle = (j * 2 * PI) / n;
      const x = side.x * cos(angle) + up.x * sin(angle);
      const y = side.y * cos(angle) + up.y * sin(angle);
      const z = side.z * cos(angle) + up.z * sin(angle);
      rows[0].push([a[0] + r * x, a[1] + r * y, a[2] + r * z]);
      rows[1].push([b[0] + r2 * x, b[1] + r2 * y, b[2] + r2 * z]);
    }
    sheet(rows, tint, tag);
  }
  function build() {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    geometry.setAttribute('weave', new T.Float32BufferAttribute(tags, 4));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    return geometry;
  }
  return { sheet, box, beam, build };
}

function ship(T, kind, foe, light) {
  const { sheet, box, beam, build } = sculpt(T);
  const [hull, flag, sail] = foe ? [0x2b211d, 0x8c241d, 0x9c8a6a] : palette[kind];
  const bronze = foe ? 0xb48872 : 0xe2b25c;
  const deck = foe ? 0x6d4d35 : 0xb37b4b;
  const lantern = foe ? 0xd98b3c : 0xffbc54;
  const dark = 0x231c20,
    rope = 0x473025,
    tar = 0x111a23;
  const steam = kind === 'steamer' || kind === 'liner';
  const antique = kind === 'galley',
    east = kind === 'junk';
  const tall = kind === 'clipper' || kind === 'galleon';
  const length = steam ? 5.6 : antique ? 5 : 4.28;
  const width = antique ? 1.027 : steam ? 1.24 : 1.36;
  const pieces = foe || light ? 16 : 26;
  function frame(f) {
    const z = f * length,
      aft = max(f, 0),
      front = max(-f, 0);
    const w = width * (1 - 0.955 * front ** 2.45 - (steam ? 0.724 : antique ? 0.78 : 0.36) * aft ** 2.92);
    const h =
      0.92 + front ** 3 * (east || antique ? 0.72 : 0.38) + aft ** 3 * (steam ? 0.086 : tall ? 0.84 : 0.52);
    return [w, h, z];
  }
  const stations = Array.from({ length: pieces + 1 }, (_, i) => frame((i * 2) / pieces - 1));
  const skin = [
    [-0.89, 0.164],
    [-0.21, 0.728],
    [0.22, 0.94],
    [0.34, 0.969],
    [0.755, 1.01],
    [0.79, 1.022],
    [1, 1],
    [1.04, 1.031],
  ];
  for (const side of both) {
    for (let j = 1; j < skin.length; j++) {
      const strip = skin
        .slice(j - 1, j + 1)
        .map(([y, r]) => stations.map(([w, h, z]) => [side * w * r, y * h, z, y < 0 ? 0.42 : 1]));
      sheet(
        strip,
        [hull, tar, flag, hull, hull, bronze, hull, bronze][j],
        j === 5 || j === 7 || steam ? alloy : wood,
      );
    }
  }
  sheet(
    stations.map(([w, h, z]) => [
      [-w, h, z, 0.66],
      [0, h + 0.021, z],
      [w, h, z, 0.66],
    ]),
    deck,
  );
  // Raised transom with two levels of gilded inlay.
  for (const f of both) {
    const [w, h, z] = frame(f);
    sheet(
      skin.map(([y, r]) => [
        [-r * w, y * h, z],
        [r * w, y * h, z],
      ]),
      hull,
    );
    for (const y of [0.46, 0.72, 1]) box(0, h * y, z + 0.018 * f, w * 1.94, 0.064, 0.071, bronze, alloy);
  }
  for (const side of both) {
    for (let i = 0; i <= pieces; i += 2) {
      const [w, h, z] = stations[i];
      const x = side * w * 0.97;
      beam([x, h, z], [x, h + 0.314, z], 0.021, bronze, alloy, 4);
      if (i >= 2) {
        const [kw, kh, kz] = stations[i - 2];
        beam([x, h + 0.314, z], [side * kw * 0.97, kh + 0.314, kz], 0.028, steam ? tar : bronze, alloy, 4);
      }
      if (!foe && i > 0 && i < pieces) {
        const y = 0.516 * h;
        const x = side * w;
        box(x, y, z, 0.074, 0.142, 0.203, tar, alloy);
        box(x * 1.021, y + 0.105, z, 0.084, 0.047, 0.23, bronze, alloy);
      }
    }
    if (!foe) {
      for (const z of [-2.18, 2.06, 2.55]) {
        const x = side * 0.775,
          y = frame(z / length)[1] + 0.193;
        box(x, y, z, 0.356, 0.354, 0.404, deck);
        for (const offset of [-0.121, 0.121]) box(x + offset, y, z, 0.042, 0.378, 0.415, dark, alloy);
      }
      const [w, h, z] = frame(0.826);
      const x = side * w * 0.88;
      beam([x, h, z], [x, h + 0.649, z], 0.04, bronze, alloy);
      box(x, h + 0.519, z, 0.167, 0.194, 0.148, lantern, glass);
      for (const y of [0.395, 0.645]) box(x, h + y, z, 0.214, 0.059, 0.19, bronze, alloy);
    }
  }
  if (antique) {
    for (const side of both)
      for (let i = 0; i < 12; i++) {
        const z = i * 0.487 - 2.75;
        beam([side * 0.87, 0.772, z], [side * 3.66, 0.11, z + 1.21], 0.033, deck, bank, 4);
        beam([side * 3.22, 0.216, z + 1.018], [side * 3.71, 0.112, z + 1.25], 0.085, 0xc9ab7c, bank, 5, 0.06);
      }
    for (const side of both) {
      const k = side * length;
      const rows = [
        [0.64, 0.14, 0],
        [0.83, 0.22, 0.09],
        [1.41, 0.23, 0.27],
        [1.84, 0.17, 0.31],
        [2.27, 0.126, 0.12],
        [2.42, 0.052, -0.34],
      ];
      sheet(
        rows.map(([y, r, z]) => [
          [-r, y, k + z * side],
          [0, y, k + (z + 0.091) * side],
          [r, y, k + z * side],
        ]),
        bronze,
        alloy,
      );
    }
  }
  function flagAt(x, y, z, r, tint) {
    const strips = [];
    for (let j = 0; j < 3; j++) {
      const row = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        row.push([
          x + t * 0.31,
          y + r * (j * 0.5 - 1 + t * 0.26),
          z + (t * 2.64 - t ** 7 * (j === 1 ? 0.64 : 0)) * r,
          1,
          0,
          0,
          t,
        ]);
      }
      strips.push(row);
    }
    sheet(strips, tint, streamer);
  }
  function mast(z, h, main) {
    beam([0, 0.941, z], [0, h + 0.44, z], 0.112, steam ? tar : dark, alloy, 9, 0.045);
    for (const y of [1.16, h - 0.38, h + 0.338]) beam([0, y, z], [0, y + 0.059, z], 0.123, bronze, alloy, 8);
    const height = h + 0.36;
    flagAt(0, height, z, main ? 0.57 : 0.388, flag);
    for (const side of both) {
      for (const offset of [-1.04, 1.17]) {
        const [w, b, base] = frame((z + offset) / length);
        beam([0, h - 0.37, z], [w * side * 0.96, b, base], 0.015, rope, wood, 3);
      }
      if (!foe && !light) {
        for (let j = 0; j < 7; j++) {
          const a = j * 0.077 + 0.073;
          beam(
            [side * width * (1 - a) * 0.86, 1 + (h - 1.3) * a, z - 0.89 * (1 - a)],
            [side * width * (1 - a) * 0.86, 1 + (h - 1.3) * a, z + 1.03 * (1 - a)],
            0.011,
            rope,
            wood,
            3,
          );
        }
      }
    }
  }
  // The crew: rowers at the benches, hands on deck and an officer aft.
  function sailor(x, y, z, k, coat, facing = 1, seated = false) {
    const skin = 0xb98360,
      cloth = 0x4a4038;
    const hip = y + (seated ? 0.16 : 0.36) * k;
    if (!seated)
      for (const s of both)
        beam([x + s * 0.07 * k, y, z], [x + s * 0.06 * k, hip, z], 0.062 * k, cloth, 9, 5);
    else
      for (const s of both)
        beam([x + s * 0.07 * k, hip, z], [x + s * 0.08 * k, y, z - 0.24 * k], 0.06 * k, cloth, 9, 5);
    beam([x, hip - 0.04 * k, z], [x, hip + 0.34 * k, z + 0.02 * k], 0.12 * k, coat, 9, 7, 0.145 * k);
    beam([x, hip + 0.34 * k, z], [x, hip + 0.41 * k, z], 0.145 * k, coat, 9, 7, 0.05 * k);
    beam([x, hip + 0.4 * k, z], [x, hip + 0.52 * k, z - 0.01], 0.075 * k, skin, 9, 7, 0.092 * k);
    beam([x, hip + 0.52 * k, z], [x, hip + 0.63 * k, z], 0.096 * k, foe ? 0x6b3b2a : dark, 9, 7, 0.04 * k);
    for (const s of both)
      beam(
        [x + s * 0.15 * k, hip + 0.32 * k, z],
        [x + s * 0.17 * k, hip + 0.14 * k, z - facing * 0.24 * k],
        0.045 * k,
        coat,
        9,
        5,
      );
  }
  const coats = foe ? [0x7a3a2c, 0x5a4636, 0x8a6a48] : [0xd9c9a8, 0x8b2f26, 0x46617a];
  if (antique) {
    for (const side of both)
      for (let i = 0; i < 12; i += light ? 3 : 1) {
        const z = i * 0.487 - 2.6;
        const [w, h] = frame(z / length);
        sailor(side * w * 0.62, h, z, 0.92, coats[i % 3], 1, true);
      }
  } else {
    const spots = steam
      ? [
          [0.62, 2.35],
          [-0.6, 2.7],
          [0.55, -3.1],
          [-0.45, -3.4],
          [0.75, 1.5],
        ]
      : [
          [0.72, 1.6],
          [-0.74, 1.25],
          [0.62, -1.1],
          [-0.6, -0.8],
          [0.35, -2.7],
          [-0.32, -2.5],
          [-0.8, 0.45],
          [0.82, 0.3],
        ];
    for (const [i, [x, z]] of spots.entries())
      if (!light || i % 2)
        sailor(x * (width / 1.36), frame(z / length)[1], z, 0.95, coats[i % 3], i % 2 ? 1 : -1);
  }
  if (steam) {
    const liner = kind === 'liner';
    const ivory = foe ? 0x8f8069 : 0xd1c7ad;
    for (const [y, z, w, h, d] of [
      [1.187, -0.64, 1.97, 0.47, 3.63],
      [1.653, -1.2, 1.64, 0.492, 1.66],
      [2.12, -1.35, 2.02, 0.424, 1.2],
    ]) {
      box(0, y, z, w, h, d, ivory, alloy);
      box(0, y + h * 0.5, z, w + 0.116, 0.067, d + 0.118, tar, alloy);
      for (let i = -3; i <= 3; i++)
        box(i * 0.225, y, z + d * 0.5, 0.141, 0.17, 0.032, i % 3 ? tar : lantern, i % 3 ? alloy : glass);
      for (const side of both)
        for (let i = -2; i <= 2; i++)
          box(side * w * 0.501, y, z + i * d * 0.171, 0.041, 0.183, d * 0.118, tar, alloy);
    }
    for (let f = 0; f < (liner ? 2 : 1); f++) {
      const z = 0.46 + 1.62 * f;
      beam([0, 0.93, z], [0, 2.933, z + 0.31], 0.37, liner ? 0xbe822a : hull, alloy, 12, 0.31);
      for (const [y, h, color] of [
        [1.66, 0.071, bronze],
        [2.45, 0.15, flag],
        [2.691, 0.32, tar],
      ]) {
        beam([0, y, z + (y - 0.93) * 0.15], [0, y + h, z + (y + h - 0.93) * 0.15], 0.355, color, alloy, 12);
      }
    }
    mast(-2.34, liner ? 4.84 : 4.25, true);
    beam([-1.12, 3.48, -2.34], [1.12, 3.48, -2.34], 0.047, tar);
    box(0, 1.072, 3.35, 1.32, 0.242, 1.3, hull, alloy);
    for (const side of both) beam([side * 0.77, 1, 3.29], [side * 0.77, 1.74, 3.29], 0.048, bronze, alloy);
  } else {
    const masts = tall
      ? [
          [-2.03, 5.55, 1.75],
          [0.26, 6.42, 2.31],
        ]
      : east
        ? [
            [-1.72, 4.13, 1.195],
            [0.59, 5.54, 1.945],
          ]
        : [[0, antique ? 4.78 : 5.31, 2.41]];
    for (const [z, h, w] of masts) {
      const main = z >= 0;
      mast(z, h, main);
      const panels = tall ? 2 : 1;
      for (let layer = 0; layer < panels; layer++) {
        const rows = [],
          steps = east ? 12 : 8,
          cols = light || foe ? 10 : 18;
        const low = 1.76 + ((h - 1.76) * layer) / panels;
        const high = 1.76 + ((h - 1.76) * (layer + 1)) / panels - 0.12;
        const cloth = (u, v) => {
          const a = u * 2 - 1;
          const y = low + v * (high - low) + 0.125 * a * a + (east ? 0.28 * a * v : 0);
          const x = w * a * (1 - 0.13 * v - layer * 0.18);
          return [
            x,
            y,
            z + 0.19 * x - 0.14 - 0.652 * sin(PI * v) * (1 - 0.72 * a * a),
            0.72 + 0.2 * v + 0.13 * sin(PI * u),
            u,
            v,
            sin(PI * v) * (0.48 + 0.52 * abs(a)),
          ];
        };
        for (let j = 0; j <= steps; j++) {
          const row = [];
          for (let i = 0; i <= cols; i++) row.push(cloth(i / cols, j / steps));
          rows.push(row);
          if (j === 0 || j === steps || (east && j % 2 === 0)) {
            const a = row[0],
              b = row.at(-1);
            beam(a, b, 0.044, dark, wood, 5);
          }
        }
        sheet(rows, east ? flag : layer ? sail : main ? flag : sail, canvas);
      }
    }
    if (tall || east || kind === 'cog') {
      const y = frame(0.86)[1];
      box(0, y + 0.122, 3.26, 1.76, 0.72, 1.127, hull);
      box(0, y + 0.502, 3.23, 1.94, 0.109, 1.29, bronze, alloy);
      for (let j = -3; j <= 3; j++) {
        box(j * 0.231, y + 0.137, 3.843, 0.202, 0.36, 0.058, tar);
        box(j * 0.231, y + 0.137, 3.88, 0.129, 0.213, 0.039, lantern, glass);
      }
    }
  }
  const [, h, z] = frame(1);
  beam([0, h, z], [0, h + 0.96, z], 0.039, dark);
  flagAt(0, h + 0.94, z, 0.345, flag);
  return build();
}

export function vessels(T, scene, stage, tile, light) {
  const uniforms = { time: { value: 0 } };
  const player = new T.Mesh(ship(T, stage.hull, false, light), material(T, tile, uniforms, false));
  player.name = 'Voyage · ' + stage.hero;
  const dark = shade(T, uniforms);
  const solid = (m) => {
    m.castShadow = m.receiveShadow = !light;
    m.customDepthMaterial = dark;
  };
  solid(player);
  scene.add(player);
  const enemy = ship(T, stage.hull, true, true),
    coating = material(T, tile, uniforms, true);
  const fleet = [];
  function follower(index) {
    if (!fleet[index]) {
      const m = new T.Mesh(enemy, coating);
      m.name = 'Voyage · apparitions';
      solid(m);
      scene.add(m);
      fleet.push(m);
    }
    return fleet[index];
  }
  return function pose(v, surface, reduced) {
    uniforms.time.value = v.time * (reduced ? 0.48 : 1);
    player.position.set(v.x, surface(v.x, v.s) * 0.76 - 0.12, -v.s);
    const tilt = reduced ? 0.24 : 0.57;
    const pitch = (surface(v.x, v.s + 3) - surface(v.x, v.s - 3)) / 6;
    const roll = (surface(v.x + 1.5, v.s) - surface(v.x - 1.5, v.s)) / 3;
    player.rotation.set(pitch * tilt, -v.vx * 0.016, tilt * (roll + v.vx * 0.012 + v.hit * 0.45), 'YXZ');
    let i = 0;
    for (const o of v.things) {
      if (o.type !== 'shade' || o.s - v.s > 124 || o.s - v.s < -12) continue;
      const foe = follower(i++);
      foe.visible = true;
      foe.position.set(o.x, surface(o.x, o.s) - 0.02, -o.s);
      foe.scale.setScalar((o.elite ? 1.42 : 0.97) * (1 + 0.34 * o.flash));
      foe.rotation.set(
        0.035 * sin(o.seed + v.time),
        0.41 * cos(v.time * 0.78 + o.seed),
        0.073 * sin(v.time * 2.13 + o.seed) - o.flash * 0.58,
      );
    }
    // A beaten ship loses way, takes on a list and goes down by the bow.
    for (const o of v.wrecks) {
      const u = o.age / o.span;
      const foe = follower(i++);
      foe.visible = true;
      foe.position.set(o.x, surface(o.x, o.s) - 0.02 - 5.2 * u * u * u - 0.5 * u, -o.s);
      foe.scale.setScalar(o.elite ? 1.42 : 0.97);
      foe.rotation.set(
        -0.46 * u * u,
        0.41 * cos(o.seed + o.at * 0.78) + 0.3 * u,
        o.side * (0.12 * u + 0.75 * u * u),
      );
    }
    while (i < fleet.length) fleet[i++].visible = false;
  };
}
