// Ceremonial light forms, inventions for the game. The glowing spines,
// suspended fragments and eclipse rings share their colours with each
// chapter's landscape. None is a reconstruction of a historical object.

// Gilt, enamel and glow on the fictional leader's relic.
const enamelColors = {
  'jp-honnoji': [0xeaa44e, 0x302030, 0xff4a0a],
  'gr-marathon': [0xe0b055, 0x664129, 0x22cfff],
  'mx-fall': [0xf6ae48, 0x101729, 0x1effb6],
  'tn-carthage': [0xd0ae83, 0x302736, 0xff781e],
  'fr-alesia': [0xc58e47, 0x332420, 0xbaf736],
  'gb-hastings': [0xbbccda, 0x16263f, 0x5fc4ff],
  'iq-mongols': [0xeaac45, 0x13294c, 0x21e1fa],
  'jp-bunei': [0x6bc9a6, 0x0c293b, 0x4cffe0],
  'tr-istanbul': [0xe9bd67, 0x201637, 0xff579c],
  'in-panipat': [0xfcd464, 0x4e1522, 0xffac1f],
  'pe-cajamarca': [0xd2ddea, 0x303242, 0x51b1ff],
  'et-adwa': [0x9d614a, 0x1b1621, 0xff4603],
};

// Silhouettes in the relic's local frame. The centre and half-width of
// each ridge are sampled along Z. The relief on both faces is true geometry.
const forms = {
  flame: [
    [0, 0, 0.065],
    [0.13, 0.011, 0.108],
    [0.32, 0.055, 0.07],
    [0.51, 0.037, 0.092],
    [0.68, -0.021, 0.066],
    [0.86, -0.055, 0.049],
    [1, -0.031, 0.001],
  ],
  wing: [
    [0, 0, 0.069],
    [0.09, 0, 0.081],
    [0.33, -0.066, 0.119],
    [0.43, -0.021, 0.072],
    [0.58, -0.078, 0.107],
    [0.72, -0.062, 0.064],
    [1, -0.18, 0.001],
  ],
  steps: [
    [0, 0, 0.058],
    [0.14, 0, 0.076],
    [0.17, 0, 0.12],
    [0.5, 0, 0.12],
    [0.52, 0, 0.086],
    [0.64, 0, 0.086],
    [0.66, 0, 0.107],
    [0.79, 0, 0.107],
    [1, 0, 0.001],
  ],
  moon: [
    [0, 0, 0.066],
    [0.15, 0.076, 0.105],
    [0.44, 0.121, 0.086],
    [0.71, 0.082, 0.073],
    [0.89, -0.042, 0.039],
    [1, -0.17, 0.001],
  ],
  thorn: [
    [0, 0, 0.058],
    [0.14, -0.063, 0.101],
    [0.25, 0.012, 0.052],
    [0.43, 0.008, 0.084],
    [0.53, 0.041, 0.058],
    [0.78, -0.032, 0.078],
    [1, 0.026, 0.001],
  ],
  ice: [
    [0, 0, 0.054],
    [0.17, 0, 0.106],
    [0.32, 0, 0.055],
    [0.59, 0, 0.043],
    [0.75, 0, 0.096],
    [1, 0, 0.001],
  ],
  lotus: [
    [0, 0, 0.063],
    [0.15, 0, 0.084],
    [0.3, 0, 0.058],
    [0.55, 0, 0.122],
    [0.65, 0, 0.119],
    [0.82, 0, 0.066],
    [1, 0, 0.001],
  ],
  tide: [
    [0, 0, 0.069],
    [0.1, 0.01, 0.123],
    [0.22, 0.043, 0.108],
    [0.49, -0.047, 0.09],
    [0.72, -0.031, 0.068],
    [0.92, 0.11, 0.044],
    [1, 0.18, 0.001],
  ],
  star: [
    [0, 0, 0.064],
    [0.21, 0, 0.071],
    [0.34, 0, 0.152],
    [0.41, 0, 0.067],
    [0.69, 0, 0.05],
    [0.74, 0, 0.091],
    [0.81, 0, 0.048],
    [1, 0, 0.001],
  ],
  ray: [
    [0, 0, 0.077],
    [0.11, 0, 0.126],
    [0.27, 0, 0.095],
    [0.41, 0, 0.07],
    [0.67, 0, 0.112],
    [0.87, 0, 0.044],
    [1, 0, 0.001],
  ],
  peak: [
    [0, 0, 0.043],
    [0.16, 0, 0.102],
    [0.41, 0, 0.062],
    [0.55, 0, 0.117],
    [0.64, 0, 0.054],
    [0.84, 0, 0.082],
    [1, 0, 0.001],
  ],
  storm: [
    [0, 0, 0.064],
    [0.12, -0.016, 0.093],
    [0.29, 0.013, 0.08],
    [0.36, 0.086, 0.097],
    [0.58, -0.041, 0.054],
    [0.65, 0.021, 0.097],
    [0.89, -0.036, 0.04],
    [1, -0.089, 0.001],
  ],
};
// Allied colour, form, number of points in the crest, lateral ornament.
const chapters = {
  'jp-honnoji': [0x9cffff, 'flame', 6, 'comet'],
  'gr-marathon': [0x74dfff, 'wing', 5, 'sails'],
  'mx-fall': [0x51ffd1, 'steps', 8, 'steps'],
  'tn-carthage': [0xe4b8ff, 'moon', 5, 'comet'],
  'fr-alesia': [0xcaff90, 'thorn', 6, 'sails'],
  'gb-hastings': [0x9bebff, 'ice', 4, 'split'],
  'iq-mongols': [0x77eaff, 'lotus', 8, 'split'],
  'jp-bunei': [0x60ffef, 'tide', 5, 'comet'],
  'tr-istanbul': [0xffb8ef, 'star', 8, 'sails'],
  'in-panipat': [0xffe594, 'ray', 9, 'split'],
  'pe-cajamarca': [0xbcf1ff, 'peak', 6, 'steps'],
  'et-adwa': [0xffc790, 'storm', 7, 'comet'],
};
// Reach, breadth, strength of the light accents and twist of the ridges.
const proportions = {
  hero: [1.54, 1, 1.17, 0.14],
  ally: [1.31, 0.81, 0.44, -0.31],
  soldier: [1.13, 0.74, 0.17, 0.29],
  runner: [0.92, 0.66, 0.33, -0.39],
  guard: [1.36, 1.135, 0.23, 0.09],
  officer: [1.34, 0.91, 0.37, 0.06],
  boss: [1.72, 1.49, 1.71, -0.23],
};
const { sin, cos, PI } = Math;
const tau = PI * 2;

// A single metallic surface per batch. The hot inlays are isolated from
// the darker enamel and gold by a separate linear emission attribute.
function finish(T, clock) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.45, roughness: 0.315 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.relicClock = clock;
    shader.vertexShader =
      'attribute vec2 inlay; varying vec3 vInlay;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vInlay=vec3(inlay,position.z);',
      );
    shader.fragmentShader =
      'varying vec3 vInlay; uniform float relicClock;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
     #include <emissivemap_fragment>
     // An engraved double row of lozenges. Fade out the fine lines at
     // gameplay distance to avoid shimmer on a moving, subpixel edge.
     float radius=abs(vInlay.y);
     float distanceAlong=vInlay.z;
     float ink=abs(fract(distanceAlong*5.45)-.5)+abs(radius-.463)*.83;
     float size=fwidth(radius)+fwidth(distanceAlong)*4.;
     float etch=(1.-smoothstep(.115,.325,size))*smoothstep(.052,.14,radius);
     float line=abs(ink-.232);
     diffuseColor.rgb*=1.-.64*etch*(1.-smoothstep(.047,.093,line));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.69,.18),etch*(1.-smoothstep(.01,.049,line)));
     float glint=pow(max(0.,sin(distanceAlong*4.6-relicClock*3.2)),12.);
     totalEmissiveRadiance+=diffuseColor.rgb*(vInlay.x*(.87+.79*glint)+.062);
     totalEmissiveRadiance+=etch*(1.-smoothstep(.024,.084,ink))*vec3(.94,.59,.17);
   `,
      );
  };
  return m;
}

// The turned grip is one extra batch shared by every rank. It follows the
// palm through pronation. The radiant crest pivots at its upper jewel.
const socket = 0.113;
function craft(T, id, kind) {
  const [aura, motif, points, mount] = chapters[id];
  const [length, width, intensity, twist] = proportions[kind] || proportions.soldier;
  const [gilt, shell, fire] = enamelColors[id];
  const hero = kind === 'hero',
    boss = kind === 'boss',
    officer = kind === 'officer',
    guard = kind === 'guard';
  const noble = hero || boss || officer;
  const color = { hero: aura, ally: aura, boss: fire, officer: 0xffbf50, runner: 0xff653b }[kind] ?? 0xff9454;
  const positions = [],
    colors = [],
    inlay = [];
  function metal(hex, glow = 0) {
    const { r, g, b } = new T.Color(hex);
    return [r, g, b, glow];
  }
  const gold = metal(noble ? (boss ? gilt : 0xffc663) : guard ? 0xc88b51 : 0xc6a87c, 0.11);
  const pale = metal(noble ? 0xffe2a5 : 0xbdbec6, 0.25);
  const enamel = metal(boss ? shell : hero ? 0x15344a : 0x352735);
  const dark = metal(0x271b23);
  const ridge = metal(boss ? 0x80526b : hero ? 0x6094a9 : 0x635e67, 0.13);
  const face = metal(boss ? 0xb99085 : hero ? 0xa8dfef : 0xb4b1ab, 0.15);
  const light = metal(color, 1.65 * intensity);
  const shine = metal(color, 0.51 * intensity);
  function facet(a, b, c, m) {
    // At a pointed end both corners coincide. Omit the zero-area face.
    if (a[0] === b[0] && a[1] === b[1] && a[2] === b[2]) return;
    for (const vertex of [a, b, c]) {
      positions.push(vertex[0], vertex[1], vertex[2]);
      colors.push(m[0], m[1], m[2]);
      inlay.push(m[3], vertex[3] || 0);
    }
  }
  // Bridge consecutive sections in clockwise order as seen from the palm.
  function bridge(prev, next, paint) {
    for (let i = 0; i < prev.length; i++) {
      const j = (i + 1) % prev.length,
        mat = paint[i % paint.length];
      facet(prev[i], prev[j], next[j], mat);
      facet(next[j], next[i], prev[i], mat);
    }
  }
  function turned(rows, paint, n = 8) {
    let prev;
    for (const [z, r, x = 0, y = 0, depth = r] of rows) {
      const next = Array.from({ length: n }, (_, i) => [
        x + r * cos((i * tau) / n),
        y + depth * sin((i * tau) / n),
        z,
      ]);
      if (prev) bridge(prev, next, paint);
      prev = next;
    }
  }
  function relief(rows, paint, twirl = 0, engrave = false) {
    let prev;
    for (const [z, x, w, h, y = 0] of rows) {
      const c = cos(twirl * z),
        s = sin(twirl * z);
      const next = [
        [-1, 0],
        [-0.72, -0.54],
        [0, -1],
        [0.72, -0.54],
        [1, 0],
        [0.72, 0.54],
        [0, 1],
        [-0.72, 0.54],
      ].map(([u, v]) => [x + c * w * u - s * h * v, y + s * w * u + c * h * v, z, engrave ? u : 0]);
      if (prev) bridge(prev, next, paint);
      prev = next;
    }
  }
  function ring(r, z, n, depth, paint, indent = 0) {
    let prev;
    for (let i = 0; i <= n; i++) {
      const a = (tau * i) / n;
      const next = [
        [depth, 0],
        [0, depth],
        [-depth, 0],
        [0, -depth],
      ].map(([d, h]) => {
        const radius = r + d - (i % 2 ? indent : 0);
        return [radius * cos(a), h, z + radius * sin(a)];
      });
      if (prev) bridge(prev, next, paint);
      prev = next;
    }
  }
  function build() {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('inlay', new T.Float32BufferAttribute(inlay, 2));
    geometry.computeVertexNormals();
    return geometry;
  }
  if (kind === 'grip') {
    const copper = metal(0xe8a244, 0.16);
    turned(
      [
        [-0.232, 0],
        [-0.195, 0.059],
        [-0.157, 0.034],
        [-0.087, 0.028],
        [0.077, 0.028],
        [0.097, 0.051],
        [socket, 0.061],
        [0.149, 0.046],
        [0.174, 0],
      ],
      [dark, enamel],
      7,
    );
    turned(
      [
        [-0.207, 0.047],
        [-0.191, 0.063],
        [-0.171, 0.046],
      ],
      [copper, pale],
      6,
    );
    for (const z of [-0.124, -0.085, 0.077, 0.135])
      turned(
        [
          [z - 0.007, 0.031],
          [z + 0.007, z > 0.1 ? 0.065 : 0.038],
        ],
        [copper],
        6,
      );
    return { geometry: build() };
  }
  // A knot of suspended metal, with a rhombic spark above the knuckles.
  const hub = noble ? 0.284 : 0.223;
  const crest = (noble ? 0.155 : 0.112) * Math.sqrt(width);
  turned(
    [
      [0.103, 0.034],
      [hub, 0.065],
      [hub + 0.074, 0.035],
    ],
    [gold, enamel],
    6,
  );
  ring(
    crest,
    hub,
    noble ? points * 2 : 8,
    noble ? 0.027 : 0.021,
    [gold, pale, gold, ridge],
    noble ? 0.028 : 0,
  );
  if (noble) {
    for (const k of [-1, 1]) {
      turned(
        [
          [hub - 0.07, 0, 0, k * 0.052],
          [hub, 0.067, 0, k * 0.052, 0.037],
          [hub + 0.085, 0, 0, k * 0.052],
        ],
        [shine, light],
        5,
      );
    }
  }
  const start = hub + 0.038;
  const rows = forms[motif];
  const profile = rows.map(([t, x, w]) => [
    start + (length - start) * t,
    (x + (kind === 'runner' ? -0.12 * sin(PI * t) : 0)) * width,
    w * width * (officer ? 0.83 : 1),
    (0.011 + 0.37 * w) * Math.sqrt(width) * (t === 1 ? 0.1 : 1),
  ]);
  relief(profile, [light, ridge, face, pale, pale, ridge, face, light], twist, true);
  if (noble || guard) {
    // A contrasting central vein, set proud of the surface on both faces.
    for (const side of [-1, 1]) {
      const vein = profile.map(([z, x, w, h], i) => [
        z,
        x - side * h * sin(twist * z),
        i === 0 ? 0.001 : w * 0.19,
        0.009,
        side * h * cos(twist * z),
      ]);
      relief(vein, [gold, shine, light, gold], twist);
    }
  }
  const ornament = kind === 'ally' ? 'split' : guard ? 'steps' : officer ? 'sails' : mount;
  if (noble || guard || kind === 'ally') {
    for (const s of [-1, 1]) {
      const fold = (path) =>
        path.map(([t, x, w]) => [hub + t * (length - hub), s * x * width, w * width, w * 0.63]);
      const trim = [gold, enamel, ridge, pale, light, ridge, enamel, gold];
      if (ornament === 'comet') {
        relief(
          fold([
            [-0.08, 0.095, 0],
            [0.018, 0.148, 0.046],
            [0.14, 0.193, 0.056],
            [0.37, 0.142, 0.026],
            [0.53, 0.175, 0],
          ]),
          trim,
          twist,
        );
      } else if (ornament === 'steps') {
        for (let i = 0; i < 3; i++) {
          const t = 0.074 + i * 0.137;
          relief(
            fold([
              [t, 0.068, 0],
              [t + 0.011, 0.111, 0.054],
              [t + 0.114, 0.143, 0.059],
              [t + 0.179, 0.167, 0],
            ]),
            trim,
            twist,
          );
        }
      } else if (ornament === 'sails') {
        for (let i = 0; i < 3; i++) {
          const x = 0.19 + 0.055 * i,
            t = 0.068 - 0.039 * i;
          relief(
            fold([
              [t - 0.084, 0.088, 0],
              [t, 0.132, 0.049],
              [t + 0.133 - 0.049 * i, x, 0],
            ]),
            trim,
            -twist,
          );
        }
      } else {
        relief(
          fold([
            [-0.05, 0.122, 0],
            [0.06, 0.145, 0.044],
            [0.25, 0.202, 0.036],
            [0.52, 0.155, 0.023],
            [0.66, 0.11, 0],
          ]),
          trim,
          twist,
        );
      }
    }
  }
  if (officer) {
    // A solar rosette marks the bearer of a command from every angle.
    ring(0.168, 0.82, points * 2, 0.023, [gold, light, pale, gold], 0.042);
    ring(0.111, 0.82, points * 2, 0.013, [pale, gold], 0.007);
  }
  if (kind === 'runner') {
    relief(
      [
        [0.185, 0.07, 0.002, 0.003],
        [0.317, 0.108, 0.038, 0.022],
        [0.46, 0.099, 0.027, 0.016],
        [0.569, 0.048, 0.001, 0.001],
      ],
      [light, ridge, pale, light],
      twist,
    );
  }
  if (hero || boss) {
    // Gaps between orbiting shards remain visible in silhouette.
    for (let i = 0; i < points; i++) {
      const theta = (tau * i) / points;
      const r = crest + 0.039;
      const x = cos(theta) * r,
        z = hub + sin(theta) * r;
      turned(
        [
          [z - 0.028, 0, x],
          [z, 0.013, x],
          [z + 0.028, 0, x],
        ],
        [light, gold],
        4,
      );
    }
    if (boss) {
      ring(0.293, hub + 0.153, points * 2, 0.024, [gold, light, ridge, light], 0.046);
      for (let i = 0; i < points; i++) {
        const angle = (tau * i) / points;
        const x = 0.285 * cos(angle),
          z = hub + 0.153 + 0.285 * sin(angle);
        turned(
          [
            [z - 0.064, 0, x],
            [z, 0.041, x],
            [z + 0.089, 0, x],
          ],
          [light, enamel, gold],
          5,
        );
      }
    }
  }
  const geometry = build();
  geometry.translate(0, 0, -socket);
  const tip = profile.at(-1);
  return {
    color,
    geometry,
    tip: new T.Vector3(tip[1], 0, tip[0] - socket),
    base: new T.Vector3(0, 0, hub - socket),
  };
}

// Instance counts follow each costume batch, including slots reused after
// a retreat. Capture the final articulated hand AFTER the roll transform.
export function relics(T, scene, models, id) {
  const props = new Map();
  const samples = new WeakMap();
  const clock = { value: 0 };
  const material = finish(T, clock);
  const cap = Array.from(models.values()).reduce((n, model) => n + model.rigs.length, 0);
  function batch(name, geometry, capacity) {
    const mesh = new T.InstancedMesh(geometry, material, capacity);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.count = 0;
    scene.add(mesh);
    return mesh;
  }
  const handles = batch('Relic grips', craft(T, id, 'grip').geometry, cap);
  const palm = new T.Vector3(0.041, -0.441, 0.002);
  const relicPoint = new T.Vector3(palm.x, palm.y, palm.z + socket);
  const grip = new T.Matrix4();
  let frame = 0;
  for (const [kind, m] of models) {
    const part = craft(T, id, kind);
    m.relicTip = part.tip;
    m.relicPoint = relicPoint;
    const instances = batch('Relics · ' + kind, part.geometry, m.rigs.length);
    props.set(m, { ...part, instances });
  }
  return {
    begin(time) {
      clock.value = time;
      frame++;
      handles.count = 0;
      for (const p of props.values()) p.instances.count = 0;
    },
    place(model, actor, matrix, hand) {
      grip.makeTranslation(palm.x, palm.y, palm.z).premultiply(hand);
      handles.setMatrixAt(handles.count++, grip);
      const p = props.get(model);
      p.instances.setMatrixAt(p.instances.count++, matrix);
      let sample = samples.get(actor);
      if (!sample) {
        sample = { tip: new T.Vector3(), base: new T.Vector3(), matrix: new T.Matrix4() };
        samples.set(actor, sample);
      }
      sample.matrix.copy(matrix);
      sample.tip.copy(p.tip).applyMatrix4(matrix);
      sample.base.copy(p.base).applyMatrix4(matrix);
      sample.color = p.color;
      sample.frame = frame;
    },
    end() {
      handles.visible = handles.count > 0;
      handles.instanceMatrix.needsUpdate = true;
      for (const p of props.values()) {
        p.instances.visible = p.instances.count > 0;
        if (p.instances.visible) p.instances.instanceMatrix.needsUpdate = true;
      }
    },
    get(actor) {
      const sample = samples.get(actor);
      return sample?.frame === frame ? sample : undefined;
    },
  };
}
