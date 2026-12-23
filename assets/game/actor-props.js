// Hand weapons for the twelve melee chapters. Every piece is one rigid mesh
// from pommel to point, held at the origin with the blade along +Z and the
// cutting edge towards +X. Silhouettes are simplified, not museum replicas.
import { inherit } from './variants.js';

// Gilt, enamel and glow on the fictional captain's weapon.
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
inherit(enamelColors, 'enamelColors');

// What each side carries. Shapes follow the arms of the period; the faint
// light in the fuller of the hero's and the captain's weapon is fiction.
// [form, length ahead of the hand, breadth, colour of the grip or shaft]
const armoury = {
  'jp-honnoji': {
    aura: 0x9cffff,
    hero: ['katana', 1.16, 1, 0x1d2740],
    ally: ['naginata', 1.42, 1, 0x5a1c18],
    soldier: ['yari', 1.5, 1, 0x3a2418],
    runner: ['katana', 0.98, 0.95, 0x2a2420],
    guard: ['jumonji', 1.52, 1.1, 0x2b1a16],
    officer: ['katana', 1.12, 1, 0x6d1d22],
    boss: ['katana', 1.78, 1.6, 0x4b1216],
  },
  'gr-marathon': {
    aura: 0x74dfff,
    hero: ['dory', 1.5, 1.1, 0x7a4c28],
    ally: ['xiphos', 0.86, 1, 0x5c3b22],
    soldier: ['spear', 1.4, 0.9, 0x8a5d33],
    runner: ['xiphos', 0.7, 0.85, 0x3b2a20],
    guard: ['spear', 1.58, 1.15, 0x70451f],
    officer: ['pick', 1.0, 1, 0x553319],
    boss: ['pick', 1.46, 1.5, 0x3d2114],
  },
  'mx-fall': {
    aura: 0x51ffd1,
    hero: ['macuahuitl', 1.18, 1, 0x7b4a26],
    ally: ['tepoztopilli', 1.44, 1, 0x89572c],
    soldier: ['rapier', 1.1, 1, 0x2e2320],
    runner: ['rapier', 0.94, 0.95, 0x47302a],
    guard: ['halberd', 1.56, 1, 0x5b3a22],
    officer: ['rapier', 1.18, 1.1, 0x5e1f1f],
    boss: ['greatsword', 1.76, 1.35, 0x351c1a],
  },
  'tn-carthage': {
    aura: 0xe4b8ff,
    hero: ['falcata', 1.02, 1.1, 0x4a2c1c],
    ally: ['spear', 1.44, 1, 0x7b5230],
    soldier: ['gladius', 0.86, 1, 0x8d6a45],
    runner: ['gladius', 0.76, 0.9, 0x6a4a30],
    guard: ['pilum', 1.56, 1, 0x6e4727],
    officer: ['gladius', 0.96, 1.05, 0xd8c7a2],
    boss: ['gladius', 1.42, 1.55, 0x552018],
  },
  'fr-alesia': {
    aura: 0xcaff90,
    hero: ['longsword', 1.18, 1.15, 0x5a3a1e],
    ally: ['spear', 1.46, 1.1, 0x6a4a2a],
    soldier: ['gladius', 0.86, 1, 0x8d6a45],
    runner: ['gladius', 0.76, 0.9, 0x6a4a30],
    guard: ['pilum', 1.56, 1, 0x6e4727],
    officer: ['gladius', 0.98, 1.05, 0xd8c7a2],
    boss: ['gladius', 1.46, 1.55, 0x67201a],
  },
  'gb-hastings': {
    aura: 0x9bebff,
    hero: ['daneaxe', 1.24, 1.1, 0x6a4626],
    ally: ['spear', 1.46, 1, 0x81572f],
    soldier: ['longsword', 1.0, 1, 0x3f2a1d],
    runner: ['longsword', 0.88, 0.92, 0x5a2f22],
    guard: ['spear', 1.6, 1.1, 0x5b3b20],
    officer: ['mace', 0.94, 1, 0x4b3020],
    boss: ['longsword', 1.62, 1.6, 0x2c1c1a],
  },
  'iq-mongols': {
    aura: 0x77eaff,
    hero: ['longsword', 1.14, 0.95, 0x1f3550],
    ally: ['spear', 1.46, 1, 0x6d4727],
    soldier: ['sabre', 1.02, 1, 0x42291d],
    runner: ['sabre', 0.9, 0.95, 0x2d2430],
    guard: ['spear', 1.58, 1.1, 0x5a3321],
    officer: ['mace', 0.98, 1.05, 0x6b2420],
    boss: ['sabre', 1.62, 1.6, 0x3a1a16],
  },
  'jp-bunei': {
    aura: 0x60ffef,
    hero: ['tachi', 1.24, 1.05, 0x1c3a3f],
    ally: ['naginata', 1.46, 1.05, 0x20201f],
    soldier: ['spear', 1.44, 1, 0x7a3322],
    runner: ['sabre', 0.92, 0.95, 0x3c2a22],
    guard: ['trident', 1.52, 1, 0x59301f],
    officer: ['sabre', 1.08, 1.1, 0x7c2a22],
    boss: ['glaive', 1.74, 1.5, 0x3b1614],
  },
  'tr-istanbul': {
    aura: 0xffb8ef,
    hero: ['longsword', 1.16, 1, 0x5b1e3a],
    ally: ['spear', 1.46, 1, 0x704829],
    soldier: ['kilij', 1.02, 1, 0x2d2622],
    runner: ['kilij', 0.9, 0.92, 0x4e3322],
    guard: ['bardiche', 1.5, 1, 0x55361f],
    officer: ['mace', 0.98, 1.05, 0x2c4b49],
    boss: ['kilij', 1.6, 1.6, 0x1e2a2c],
  },
  'in-panipat': {
    aura: 0xffe594,
    hero: ['talwar', 1.12, 1.1, 0xc79642],
    ally: ['spear', 1.46, 1, 0x8a4a23],
    soldier: ['sabre', 1.04, 1, 0x36261e],
    runner: ['sabre', 0.92, 0.94, 0x4d2a22],
    guard: ['spear', 1.6, 1.1, 0x5e3a20],
    officer: ['mace', 0.98, 1.1, 0x23435a],
    boss: ['sabre', 1.64, 1.6, 0x2a1d2a],
  },
  'pe-cajamarca': {
    aura: 0xbcf1ff,
    hero: ['starmace', 1.12, 1.1, 0x7a4b28],
    ally: ['tepoztopilli', 1.4, 0.9, 0x86582f],
    soldier: ['rapier', 1.1, 1, 0x2e2320],
    runner: ['rapier', 0.94, 0.95, 0x47302a],
    guard: ['halberd', 1.56, 1, 0x5b3a22],
    officer: ['rapier', 1.18, 1.1, 0x254058],
    boss: ['greatsword', 1.74, 1.35, 0x232230],
  },
  'et-adwa': {
    aura: 0xffc790,
    hero: ['shotel', 1.14, 1.1, 0x5a321d],
    ally: ['spear', 1.48, 1.1, 0x7a4c28],
    soldier: ['rifle', 1.18, 1, 0x6b3d20],
    runner: ['rifle', 1.0, 0.95, 0x7c4a28],
    guard: ['rifle', 1.3, 1.06, 0x5a3019],
    officer: ['cutlass', 1.02, 1, 0x1f1c1c],
    boss: ['cutlass', 1.6, 1.55, 0x2c1512],
  },
};
inherit(armoury, 'armoury');
// How the second hand helps: distance behind the leading hand, or none.
const twoHanded = {
  katana: 0.17, tachi: 0.17, greatsword: 0.2, macuahuitl: 0.17, daneaxe: 0.36, starmace: 0.17,
  naginata: 0.4, yari: 0.4, jumonji: 0.4, glaive: 0.42, halberd: 0.4, bardiche: 0.38,
  dory: 0.38, spear: 0.38, trident: 0.4, pilum: 0.36, tepoztopilli: 0.38, rifle: 0.3,
}; // prettier-ignore
const polearms = new Set(
  'naginata yari jumonji glaive halberd bardiche dory spear trident pilum tepoztopilli rifle'.split(' '),
);
// Shields by chapter and role: [outline, half width, half height, field, device, pattern].
const shields = {
  'gr-marathon': {
    hero: ['round', 0.4, 0.4, 0xb98236, 0x7d1f22, 'rays'],
    ally: ['round', 0.38, 0.38, 0x2f6f66, 0xe0b45c, 'band'],
    guard: ['tower', 0.3, 0.5, 0xa9814c, 0x6d3b2a, 'stripes'],
  },
  'mx-fall': {
    hero: ['round', 0.3, 0.3, 0xe0a53a, 0x18796b, 'rings'],
    soldier: ['round', 0.27, 0.27, 0x8a9099, 0x9d7c42, 'plain'],
  },
  'tn-carthage': {
    hero: ['round', 0.34, 0.34, 0xd9cdb4, 0x6b2b5b, 'rings'],
    ally: ['oval', 0.27, 0.44, 0xcfb88a, 0x5a2b4d, 'band'],
    soldier: ['tower', 0.29, 0.48, 0x9c2a24, 0xe0b45c, 'cross'],
    guard: ['tower', 0.32, 0.54, 0x7f1f1c, 0xe8c778, 'cross'],
  },
  'fr-alesia': {
    hero: ['oval', 0.27, 0.48, 0x4a7a34, 0xd9b45a, 'rays'],
    ally: ['oval', 0.26, 0.45, 0x3a5e6a, 0xcaa65a, 'band'],
    soldier: ['tower', 0.29, 0.48, 0xa22a22, 0xe0b45c, 'cross'],
    guard: ['tower', 0.32, 0.54, 0x86211c, 0xe8c778, 'cross'],
  },
  'gb-hastings': {
    ally: ['round', 0.36, 0.36, 0x2f6b62, 0xd8cba6, 'quarters'],
    soldier: ['kite', 0.27, 0.52, 0x9b3a2b, 0xd9c79c, 'cross'],
    guard: ['kite', 0.3, 0.58, 0x33507c, 0xd9c79c, 'cross'],
  },
  'iq-mongols': {
    hero: ['round', 0.3, 0.3, 0x1d5a78, 0xe3b758, 'rings'],
    soldier: ['round', 0.25, 0.25, 0x6a3a26, 0xb08a4c, 'rings'],
  },
  'tr-istanbul': {
    hero: ['kite', 0.27, 0.48, 0x6b1f4a, 0xe5bd62, 'cross'],
    soldier: ['round', 0.27, 0.27, 0x9b2f2a, 0xd7b35e, 'rays'],
  },
  'in-panipat': {
    hero: ['round', 0.29, 0.29, 0x232330, 0xe3b652, 'rings'],
    soldier: ['round', 0.26, 0.26, 0x2c5a6a, 0xd1a850, 'rings'],
  },
  'pe-cajamarca': {
    ally: ['tower', 0.24, 0.29, 0xc44b2f, 0xe8d7a4, 'stripes'],
    soldier: ['round', 0.27, 0.27, 0x8a9099, 0x9d7c42, 'plain'],
  },
  'et-adwa': {
    hero: ['round', 0.31, 0.31, 0x3b2418, 0xe0b45c, 'rays'],
    ally: ['round', 0.29, 0.29, 0x4a2c1c, 0x2f7d63, 'rings'],
  },
};
inherit(shields, 'shields');
function board(T, [shape, w, h, field, device, pattern]) {
  const position = [],
    colors = [],
    inlay = [];
  const n = 24;
  const put = (points, hex, glow, darken = 1) => {
    const c = new T.Color(hex);
    for (const p of points) {
      position.push(...p);
      colors.push(c.r * darken, c.g * darken, c.b * darken);
      inlay.push(glow, 0);
    }
  };
  const at = (i, k) => {
    const a = ((i % n) * tau) / n;
    let x = cos(a),
      y = sin(a);
    if (shape === 'tower') {
      const f = 1 / Math.max(Math.abs(x), Math.abs(y));
      x *= f;
      y *= f;
    } else if (shape === 'kite' && y < 0) x *= 1 - 0.93 * Math.abs(y) ** 1.25;
    const bow =
      shape === 'tower'
        ? -0.13 * (x * k) ** 2
        : shape === 'round'
          ? 0.11 * (1 - k * k)
          : 0.08 * (1 - (x * k) ** 2);
    return [x * w * k, y * h * k, bow];
  };
  const marked = (i, ring) =>
    ({
      rays: ring > 0 && ring < 3 && i % 4 < 2,
      rings: ring === 1,
      band: ring < 3 && (i % n >= 21 || i % n < 3 || (i % n >= 9 && i % n < 15)),
      stripes: ring < 3 && i % 2 === 0,
      cross: ring < 3 && (i % 6 >= 5) | (i % 6 === 0),
      quarters: ring < 3 && Math.floor(i / 6) % 2 === 0,
    })[pattern];
  const levels = [0.2, 0.5, 0.74, 0.91, 1];
  for (let i = 0; i < n; i++) {
    for (let r = 0; r < 4; r++) {
      const a = at(i, levels[r]),
        b = at(i, levels[r + 1]),
        c = at(i + 1, levels[r + 1]),
        d = at(i + 1, levels[r]);
      const rim = r === 3;
      if (rim) for (const p of [b, c]) p[2] += 0.012;
      const hex = rim ? 0xb99550 : marked(i, r) ? device : field;
      put([a, b, c, a, c, d], hex, rim ? 0.08 : 0.03, i % 2 ? 0.94 : 1);
    }
    // The boss in the middle and a plain wooden back.
    const a = at(i, 0.2),
      d = at(i + 1, 0.2),
      peak = [0, 0, a[2] + 0.075];
    put([a, d, peak], 0xc7a25a, 0.1);
    const u = at(i, 1),
      v = at(i + 1, 1);
    put([[0, 0, 0.0], [v[0], v[1], v[2]], [u[0], u[1], u[2]]], 0x5d4028, 0.0);
  } // prettier-ignore
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('inlay', new T.Float32BufferAttribute(inlay, 2));
  geometry.computeVertexNormals();
  return geometry;
}
// Families that share a way of moving. The combo beats keep their timing and
// reach; each family draws them with its own cuts.
const families = {
  blade: 'katana tachi greatsword',
  heavy: 'daneaxe macuahuitl starmace mace halberd bardiche pick',
  sabre: 'sabre kilij talwar shotel falcata cutlass longsword',
  short: 'gladius xiphos rapier',
  glaive: 'naginata glaive tepoztopilli',
  spear: 'yari jumonji dory spear trident pilum rifle',
};
const familyOf = new Map(
  Object.entries(families).flatMap(([name, forms]) => forms.split(' ').map((form) => [form, name])),
);
export function armFor(id, kind) {
  const shield = shields[id]?.[kind];
  const [form, length, breadth, grip] = armoury[id][kind];
  return {
    form,
    length,
    breadth,
    grip,
    shield,
    polearm: polearms.has(form),
    offhand: shield ? 0 : twoHanded[form] || 0,
    family: familyOf.get(form),
  };
}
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

function craft(T, id, kind) {
  const { form, length: L, breadth: B, grip: hide } = armFor(id, kind);
  const [gilt, , fire] = enamelColors[id];
  const hero = kind === 'hero',
    boss = kind === 'boss',
    officer = kind === 'officer';
  const color =
    { hero: armoury[id].aura, ally: armoury[id].aura, boss: fire, officer: 0xffbf50, runner: 0xff653b }[
      kind
    ] ?? 0xff9454;
  const positions = [],
    colors = [],
    inlay = [];
  function metal(hex, glow = 0) {
    const { r, g, b } = new T.Color(hex);
    return [r, g, b, glow];
  }
  const noble = hero || boss || officer;
  const steel = metal(0xaab4c0, 0.09),
    flat = metal(0x8a95a3, 0.06),
    edge = metal(0xf4f8fc, 0.34),
    spine = metal(0x58616d, 0.03),
    iron = metal(0x6d7178, 0.04),
    bronze = metal(0xc08f47, 0.09),
    brass = metal(noble ? (boss ? gilt : 0xf0bd5c) : 0xa9884f, 0.1),
    wrap = metal(hide, 0.03),
    wrapLight = metal(noble ? 0xe6d3a4 : 0x9c8262, 0.04),
    wood = metal(hide, 0.02),
    pale = metal(0xd9c7a4, 0.05),
    glass = metal(0x1b2230, 0.05),
    glassEdge = metal(0x8fb3c9, 0.26),
    light = metal(color, boss ? 1.25 : 0.8);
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
  // A flat piece in the XZ plane, thickest at its centre: axe bits, points of
  // a mace, side prongs and obsidian teeth. Outline rows are [z, x, h].
  function plate(outline, [cz, cx, ch], faceMat, rimMat) {
    const n = outline.length;
    for (const side of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const [z1, x1, h1] = outline[i],
          [z2, x2, h2] = outline[(i + 1) % n];
        const a = [cx, side * ch, cz],
          b = [x1, side * h1, z1],
          c = [x2, side * h2, z2];
        const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
        if (up * side > 0) facet(a, b, c, h1 || h2 ? faceMat : rimMat);
        else facet(a, c, b, h1 || h2 ? faceMat : rimMat);
        if (side < 0 || (!h1 && !h2)) continue;
        const quad = [b, c, [x2, -h2, z2], [x1, -h1, z1]];
        if (up > 0) {
          facet(quad[0], quad[2], quad[1], rimMat);
          facet(quad[0], quad[3], quad[2], rimMat);
        } else {
          facet(quad[0], quad[1], quad[2], rimMat);
          facet(quad[0], quad[2], quad[3], rimMat);
        }
      }
    }
  }
  // Single-edged section: a flat back, broad cheeks and a ground bevel.
  function sabreBlade(rows, paint = [steel, flat, edge, edge, flat, steel, spine, spine]) {
    let prev;
    for (const [z, x, w, h] of rows) {
      const next = [
        [-1, -0.7],
        [-0.25, -1],
        [0.42, -0.7],
        [1, 0],
        [0.42, 0.7],
        [-0.25, 1],
        [-1, 0.7],
        [-1.08, 0],
      ].map(([u, v]) => [x + w * u, h * v, z, 0]);
      if (prev) bridge(prev, next, paint);
      prev = next;
    }
  }
  const straightPaint = [edge, steel, flat, edge, edge, flat, steel, edge];
  function curve(from, to, n, at) {
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      return [from + (to - from) * t, ...at(t)];
    });
  }
  // The faint line of light runs in the fuller on both faces.
  function fuller(rows, reach = 0.8) {
    if (!hero && !boss) return;
    const until = rows[0][0] + (rows.at(-1)[0] - rows[0][0]) * reach;
    const inner = rows.filter(([z]) => z <= until);
    for (const side of [-1, 1])
      relief(
        inner.map(([z, x, w, h], i) => [
          z,
          x - w * 0.22,
          i && i < inner.length - 1 ? w * 0.13 : 0.001,
          0.003,
          side * h * 0.97,
        ]),
        [light],
      );
  }
  function handle(from, to, r = 0.026) {
    const n = Math.max(3, Math.round((to - from) / 0.034));
    turned([[from - 0.001, 0], [from, r]], [wrap], 8); // prettier-ignore
    turned(
      Array.from({ length: n + 1 }, (_, i) => [from + ((to - from) * i) / n, r * (i % 2 ? 1.13 : 0.96)]),
      [wrap, wrapLight, wrap, wrap],
      8,
    );
  }
  function shaft(from, to, r = 0.025) {
    turned(
      [[from - 0.05, 0], [from - 0.035, r * 1.1], [from + 0.03, r * 1.2], [from + 0.035, r]],
      [iron],
      7,
    ); // prettier-ignore
    turned([[from + 0.034, r], [0, r * 1.05], [to, r * 0.92]], [wood], 7); // prettier-ignore
    // A bound section where the hands close, and langets below the head.
    turned([[-0.09, r * 1.04], [-0.085, r * 1.2], [0.085, r * 1.2], [0.09, r * 1.04]], [wrapLight, wood], 7); // prettier-ignore
    if (noble || kind === 'guard' || kind === 'ally')
      for (const z of [to - 0.2, to - 0.13]) turned([[z - 0.012, r], [z, r * 1.5], [z + 0.012, r]], [brass], 7); // prettier-ignore
  }
  function pommel(z, r, mat = brass) {
    turned([[z - r * 1.5, 0], [z - r * 1.1, r * 0.72], [z - r * 0.35, r], [z + r * 0.4, r * 0.6]], [mat], 8); // prettier-ignore
  }
  function crossguard(z, w, thick = 0.014, mat = brass) {
    relief([[z - 0.019, 0, w * 0.86, 0.002], [z - 0.013, 0, w, thick], [z + 0.013, 0, w, thick], [z + 0.019, 0, w * 0.86, 0.002]], [mat]); // prettier-ignore
  }
  function leaf(from, to, w, mat = straightPaint, shoulder = 0.3) {
    turned([[from - 0.13, 0.024], [from, 0.02], [from + 0.02, 0.012]], [iron], 7); // prettier-ignore
    const rows = [
      [from, 0, 0.014, 0.012],
      [from + (to - from) * 0.12, 0, w * 0.7, 0.014],
      [from + (to - from) * shoulder, 0, w, 0.015],
      [from + (to - from) * 0.68, 0, w * 0.62, 0.011],
      [to, 0, 0.001, 0.001],
    ];
    relief(rows, mat);
    fuller(rows, 0.7);
  }
  function curvedSword({ hilt, sweep, w, tip = 0.86, belly = 0, disc, power = 2 }) {
    const rows = curve(0.12, L, 14, (t) => {
      const taper = t > tip ? Math.max(0.001, 1 - ((t - tip) / (1 - tip)) ** 1.7) : 1;
      const width = w * B * (1 - 0.18 * t + belly * sin(PI * Math.min(1, t * 1.02)) ** 2) * taper;
      // The point is drawn towards the back, along the line of the curve.
      return [-sweep * t ** power - (1 - taper) * w * B * 0.55, width, 0.0125 * Math.sqrt(B) * (1 - 0.45 * t) * Math.max(0.1, taper)];
    }); // prettier-ignore
    sabreBlade(rows);
    fuller(rows);
    handle(-hilt, 0.09);
    if (disc) {
      turned([[0.086, 0.02], [0.09, 0.068 * B], [0.104, 0.068 * B], [0.108, 0.02]], [brass, bronze], 12); // prettier-ignore
      turned([[0.108, 0.026], [0.135, 0.024]], [brass], 8); // prettier-ignore
      pommel(-hilt, 0.027);
    }
  }
  function straightSword({ hilt, w, guard, taper = 0.35, point = 0.86, ball = 0.036 }) {
    const rows = curve(0.11, L, 8, (t) => {
      const k = t > point ? Math.max(0.001, (1 - t) / (1 - point)) : 1;
      return [0, w * B * (1 - taper * t) * k, 0.013 * Math.sqrt(B) * (1 - 0.4 * t) * Math.max(0.1, k)];
    });
    relief(rows, straightPaint);
    fuller(rows.map(([z, , w, h]) => [z, w * 0.22, w, h]), 0.72); // prettier-ignore
    handle(-hilt, 0.09);
    crossguard(0.1, guard * B);
    pommel(-hilt, ball);
  }
  const makers = {
    katana: () => curvedSword({ hilt: 0.25, sweep: 0.085 * L, w: 0.027, tip: 0.93, disc: true }),
    tachi: () => curvedSword({ hilt: 0.24, sweep: 0.15 * L, w: 0.027, tip: 0.93, disc: true }),
    sabre: () => {
      curvedSword({ hilt: 0.12, sweep: 0.2 * L, w: 0.029, tip: 0.8 });
      crossguard(0.1, 0.095 * B);
      pommel(-0.12, 0.032);
    },
    kilij: () => {
      // A flared yelman in the last third gives the Ottoman blade its outline.
      curvedSword({ hilt: 0.12, sweep: 0.23 * L, w: 0.027, tip: 0.84, power: 2.6 });
      sabreBlade(curve(L * 0.66, L * 0.93, 5, (t) => [-0.23 * L * (0.66 + 0.27 * t) ** 2.6, 0.044 * B * sin(PI * (0.12 + 0.76 * t)) + 0.004, 0.0085])); // prettier-ignore
      crossguard(0.1, 0.105 * B);
      pommel(-0.125, 0.036);
    },
    talwar: () => {
      curvedSword({ hilt: 0.1, sweep: 0.19 * L, w: 0.032, tip: 0.84, belly: 0.14 });
      crossguard(0.1, 0.075 * B, 0.024);
      turned([[-0.128, 0], [-0.122, 0.064 * B], [-0.108, 0.064 * B], [-0.095, 0.022]], [brass, bronze], 12); // prettier-ignore
      pommel(-0.12, 0.019);
    },
    cutlass: () => {
      curvedSword({ hilt: 0.12, sweep: 0.12 * L, w: 0.023, tip: 0.88 });
      crossguard(0.1, 0.05 * B, 0.03);
      // Knuckle bow on the cutting side of the officer's sabre.
      relief(
        curve(-0.12, 0.1, 8, (t) => [0.024 + 0.066 * sin(PI * t) ** 0.6, 0.008, 0.014]),
        [brass],
      );
      pommel(-0.12, 0.028);
    },
    falcata: () => {
      const rows = curve(0.1, L, 13, (t) => [0.075 * sin(PI * t) * B - 0.05 * t, (0.034 + 0.026 * sin(PI * Math.max(0, (t - 0.3) / 0.7)) ** 1.2) * B * (t > 0.84 ? Math.max(0.001, 1 - ((t - 0.84) / 0.16) ** 1.5) : 1), 0.013 * (t > 0.95 ? 0.2 : 1)]); // prettier-ignore
      sabreBlade(rows);
      fuller(rows);
      handle(-0.1, 0.09);
      crossguard(0.095, 0.05 * B, 0.02);
      relief(
        curve(-0.12, 0.08, 7, (t) => [0.022 + 0.06 * sin(PI * t) ** 0.7, 0.009, 0.013]),
        [bronze],
      );
      pommel(-0.105, 0.036, bronze);
    },
    shotel: () => {
      // The Ethiopian sickle sword: a deep hook, sharp along the inner curve.
      const rows = curve(0.1, L, 18, (t) => [-0.38 * L * sin(PI * 0.86 * t) ** 1.15 + 0.18 * L * t ** 3, 0.029 * B * (t > 0.82 ? Math.max(0.001, 1 - ((t - 0.82) / 0.18) ** 1.6) : 1), 0.012 * (t > 0.95 ? 0.2 : 1)]); // prettier-ignore
      sabreBlade(rows);
      fuller(rows);
      handle(-0.11, 0.08);
      turned([[0.078, 0.02], [0.084, 0.046], [0.102, 0.046], [0.108, 0.02]], [brass], 9); // prettier-ignore
      pommel(-0.115, 0.034);
    },
    gladius: () => {
      straightSword({ hilt: 0.1, w: 0.036, guard: 0.058, taper: 0.06, point: 0.76, ball: 0.042 });
      turned([[0.075, 0.03], [0.083, 0.05 * B], [0.1, 0.05 * B], [0.106, 0.03]], [pale], 9); // prettier-ignore
    },
    xiphos: () => {
      const rows = curve(0.1, L, 10, (t) => [0, (0.026 + 0.017 * sin(PI * t) ** 2 * (0.5 + t)) * B * (t > 0.78 ? Math.max(0.001, (1 - t) / 0.22) : 1), 0.013 * (t > 0.96 ? 0.2 : 1)]); // prettier-ignore
      relief(rows, straightPaint);
      handle(-0.1, 0.08);
      crossguard(0.09, 0.066 * B, 0.017, bronze);
      pommel(-0.1, 0.031, bronze);
    },
    longsword: () => straightSword({ hilt: 0.12, w: 0.031, guard: 0.108 }),
    rapier: () => {
      straightSword({ hilt: 0.11, w: 0.0195, guard: 0.125, taper: 0.5, point: 0.93, ball: 0.031 });
      // Side rings of the Spanish hilt.
      for (const s of [-1, 1])
        relief(
          curve(0.05, 0.16, 8, (t) => [s * 0.066 * B * sin(PI * t) ** 0.6, 0.007, 0.01, 0.018 * s]),
          [brass],
        );
      if (officer)
        relief(
          curve(-0.11, 0.09, 8, (t) => [0.024 + 0.062 * sin(PI * t) ** 0.6, 0.007, 0.01]),
          [brass],
        );
    },
    greatsword: () => {
      straightSword({ hilt: 0.32, w: 0.032, guard: 0.17, taper: 0.3, point: 0.92, ball: 0.042 });
      for (const s of [-1, 1])
        plate([[0.27, s * 0.02, 0.006], [0.33, s * 0.1, 0], [0.36, s * 0.02, 0.006]], [0.32, s * 0.03, 0.009], steel, edge); // prettier-ignore
    },
    macuahuitl: () => {
      const rows = [[0.12, 0, 0.026, 0.022], [0.2, 0, 0.05 * B, 0.022], [L * 0.94, 0, 0.058 * B, 0.021], [L, 0, 0.044 * B, 0.014], [L + 0.004, 0, 0.001, 0.001]]; // prettier-ignore
      relief(rows, [wood, wood, wrapLight, wood, wood, wrapLight, wood, wood]);
      const teeth = 8,
        gap = (L * 0.95 - 0.24) / teeth;
      for (const s of [-1, 1])
        for (let i = 0; i < teeth; i++) {
          const z = 0.24 + gap * i,
            x = s * 0.047 * B;
          plate([[z, x, 0.009], [z + gap * 0.18, x + s * 0.045, 0], [z + gap * 0.8, x + s * 0.049, 0], [z + gap * 0.97, x, 0.009]], [z + gap * 0.5, x + s * 0.016, 0.011], glass, glassEdge); // prettier-ignore
        }
      if (hero)
        for (const side of [-1, 1])
          for (let i = 0; i < 4; i++) {
            const z = 0.34 + i * (L - 0.5) * 0.28;
            relief([[z, 0, 0.001, 0.001, side * 0.021], [z + 0.045, 0, 0.026, 0.004, side * 0.022], [z + 0.09, 0, 0.001, 0.001, side * 0.021]], [light, brass]); // prettier-ignore
          }
      handle(-0.24, 0.13);
      pommel(-0.24, 0.034, wood);
    },
    tepoztopilli: () => {
      shaft(-0.62, L - 0.34);
      const z0 = L - 0.36;
      relief([[z0, 0, 0.022, 0.02], [z0 + 0.1, 0, 0.07 * B, 0.018], [L - 0.06, 0, 0.026, 0.014], [L - 0.02, 0, 0.001, 0.002]], [wood, wrapLight]); // prettier-ignore
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const z = z0 + 0.09 + i * 0.058,
            x = s * (0.062 * B - i * 0.0125);
          plate([[z, x, 0.008], [z + 0.018, x + s * 0.034, 0], [z + 0.048, x + s * 0.024, 0], [z + 0.056, x - s * 0.01, 0.008]], [z + 0.028, x + s * 0.01, 0.01], glass, glassEdge); // prettier-ignore
        }
      relief([[L - 0.07, 0, 0.026, 0.01], [L, 0, 0.001, 0.001]], [glass, glassEdge]); // prettier-ignore
    },
    spear: () => {
      shaft(-0.62, L - 0.26);
      leaf(L - 0.27, L, 0.042 * B);
    },
    dory: () => {
      shaft(-0.6, L - 0.3);
      leaf(L - 0.31, L, 0.05 * B, straightPaint, 0.24);
      turned([[-0.78, 0], [-0.66, 0.02], [-0.6, 0.026], [-0.57, 0.022]], [bronze], 4); // prettier-ignore
    },
    yari: () => {
      shaft(-0.66, L - 0.27);
      relief([[L - 0.29, 0, 0.014, 0.012], [L - 0.25, 0, 0.024 * B, 0.014], [L - 0.07, 0, 0.02 * B, 0.012], [L, 0, 0.001, 0.001]], straightPaint); // prettier-ignore
      turned([[L - 0.36, 0.021], [L - 0.345, 0.029], [L - 0.29, 0.027], [L - 0.28, 0.014]], [brass], 8); // prettier-ignore
    },
    jumonji: () => {
      makers.yari();
      const z = L - 0.235;
      for (const s of [-1, 1])
        plate([[z - 0.02, s * 0.012, 0.01], [z + 0.012, s * 0.1, 0.006], [z + 0.075, s * 0.165, 0], [z + 0.034, s * 0.075, 0], [z + 0.026, s * 0.012, 0.01]], [z + 0.008, s * 0.055, 0.011], steel, edge); // prettier-ignore
    },
    trident: () => {
      makers.spear();
      const z = L - 0.29;
      for (const s of [-1, 1])
        relief([[z - 0.02, s * 0.012, 0.012, 0.009], [z + 0.01, s * 0.085, 0.02, 0.01], [z + 0.09, s * 0.105, 0.013, 0.009], [z + 0.2, s * 0.095, 0.001, 0.001]], straightPaint); // prettier-ignore
    },
    pilum: () => {
      shaft(-0.55, L - 0.62, 0.023);
      relief([[L - 0.72, 0, 0.034, 0.034], [L - 0.62, 0, 0.037, 0.037], [L - 0.55, 0, 0.012, 0.012]], [wood, wrapLight]); // prettier-ignore
      turned([[L - 0.6, 0.012], [L - 0.09, 0.009]], [iron], 6); // prettier-ignore
      turned([[L - 0.1, 0.009], [L - 0.085, 0.024 * B], [L, 0]], [steel, edge], 4); // prettier-ignore
    },
    naginata: () => {
      const z0 = L - 0.5;
      shaft(-0.62, z0 + 0.02, 0.022);
      const rows = curve(z0, L, 10, (t) => [-0.15 * t ** 2.1, (0.027 + 0.013 * t) * B * (t > 0.82 ? Math.max(0.001, 1 - ((t - 0.82) / 0.18) ** 1.7) : 1), 0.012 * (t > 0.95 ? 0.2 : 1)]); // prettier-ignore
      sabreBlade(rows);
      fuller(rows);
      turned([[z0 - 0.012, 0.022], [z0 - 0.008, 0.052], [z0 + 0.004, 0.052], [z0 + 0.008, 0.02]], [brass], 10); // prettier-ignore
    },
    glaive: () => {
      const z0 = L - 0.52;
      shaft(-0.68, z0 + 0.02, 0.025);
      const rows = curve(z0, L, 11, (t) => [-0.17 * t ** 2 + 0.03 * sin(PI * t), (0.03 + 0.045 * sin(PI * Math.min(1, t * 0.9)) ** 1.1) * B * (t > 0.84 ? Math.max(0.001, 1 - ((t - 0.84) / 0.16) ** 1.7) : 1), 0.014 * (t > 0.95 ? 0.2 : 1)]); // prettier-ignore
      sabreBlade(rows);
      fuller(rows, 0.72);
      plate([[z0 + 0.13, -0.03, 0.007], [z0 + 0.2, -0.125, 0], [z0 + 0.24, -0.055, 0.007]], [z0 + 0.19, -0.05, 0.009], steel, edge); // prettier-ignore
      turned([[z0 - 0.05, 0.026], [z0 - 0.02, 0.055], [z0 + 0.02, 0.05], [z0 + 0.05, 0.02]], [brass, bronze], 9); // prettier-ignore
    },
    halberd: () => {
      shaft(-0.62, L - 0.3, 0.023);
      leaf(L - 0.28, L, 0.024 * B, straightPaint, 0.2);
      const z = L - 0.36;
      plate([[z - 0.1, 0.018, 0.012], [z - 0.13, 0.17 * B, 0], [z + 0.01, 0.2 * B, 0], [z + 0.12, 0.155 * B, 0], [z + 0.06, 0.018, 0.012]], [z, 0.09, 0.013], steel, edge); // prettier-ignore
      plate([[z - 0.045, -0.018, 0.012], [z - 0.05, -0.155 * B, 0], [z + 0.045, -0.018, 0.012]], [z - 0.01, -0.05, 0.013], steel, edge); // prettier-ignore
    },
    bardiche: () => {
      shaft(-0.62, L - 0.3, 0.023);
      const z = L - 0.3;
      plate([[z - 0.2, 0.012, 0.012], [z - 0.19, 0.1 * B, 0], [z, 0.135 * B, 0], [z + 0.2, 0.09 * B, 0], [z + 0.3, 0.02, 0], [z + 0.1, 0.014, 0.012]], [z, 0.06, 0.014], steel, edge); // prettier-ignore
    },
    daneaxe: () => {
      shaft(-0.56, L, 0.022);
      const z = L - 0.1;
      relief(
        [
          [z - 0.055, -0.004, 0.04, 0.036],
          [z + 0.055, -0.004, 0.04, 0.036],
        ],
        [iron, brass],
      );
      plate([[z - 0.04, 0.026, 0.018], [z - 0.075, 0.12 * B, 0.006], [z - 0.17, 0.205 * B, 0], [z - 0.06, 0.252 * B, 0], [z + 0.06, 0.25 * B, 0], [z + 0.15, 0.2 * B, 0], [z + 0.06, 0.12 * B, 0.006], [z + 0.045, 0.026, 0.018]], [z - 0.005, 0.12 * B, 0.014], steel, edge); // prettier-ignore
      if (hero)
        for (const side of [-1, 1])
          relief([[z - 0.075, 0.15 * B, 0.001, 0.002, side * 0.0135], [z, 0.158 * B, 0.011, 0.003, side * 0.0135], [z + 0.07, 0.15 * B, 0.001, 0.002, side * 0.0135]], [light]); // prettier-ignore
    },
    pick: () => {
      // The sagaris: a slim axe on one side, a spike on the other.
      shaft(-0.26, L, 0.021 * Math.sqrt(B));
      const z = L - 0.08;
      turned([[z - 0.05, 0.024], [z, 0.04 * B], [z + 0.05, 0.024]], [bronze], 8); // prettier-ignore
      plate([[z - 0.028, 0.02, 0.016], [z - 0.075, 0.16 * B, 0], [z + 0.01, 0.185 * B, 0], [z + 0.08, 0.155 * B, 0], [z + 0.028, 0.02, 0.016]], [z, 0.075, 0.014], bronze, edge); // prettier-ignore
      plate([[z - 0.024, -0.02, 0.016], [z - 0.045, -0.2 * B, 0], [z + 0.024, -0.02, 0.016]], [z - 0.006, -0.07, 0.013], bronze, edge); // prettier-ignore
      if (boss) turned([[z + 0.04, 0.02], [z + 0.06, 0.03], [z + 0.17, 0]], [light, brass], 6); // prettier-ignore
    },
    mace: () => {
      shaft(-0.18, L - 0.1, 0.02);
      handle(-0.16, 0.1);
      const z = L - 0.1;
      turned([[z - 0.12, 0.02], [z - 0.09, 0.034], [z + 0.08, 0.034], [z + 0.13, 0]], [brass, iron], 8); // prettier-ignore
      for (let i = 0; i < 6; i++) {
        const c = cos((i * tau) / 6),
          s = sin((i * tau) / 6);
        const at = (r, k) => [r * c, r * s, z + k];
        // Six flanges, each a thin double-sided blade radiating from the core.
        const pts = [at(0.03, -0.08), at(0.082 * B, -0.03), at(0.09 * B, 0.03), at(0.03, 0.09)];
        const o = 0.006,
          shift = (p, k) => [p[0] - s * o * k, p[1] + c * o * k, p[2]];
        for (const k of [-1, 1]) {
          const q = pts.map((p) => shift(p, k));
          if (k > 0) { facet(q[0], q[1], q[2], steel); facet(q[0], q[2], q[3], steel); } // prettier-ignore
          else { facet(q[0], q[2], q[1], steel); facet(q[0], q[3], q[2], steel); } // prettier-ignore
        }
        for (let j = 0; j < 3; j++) {
          const a = shift(pts[j], -1), b = shift(pts[j + 1], -1), d = shift(pts[j + 1], 1), e = shift(pts[j], 1); // prettier-ignore
          facet(a, b, d, edge);
          facet(a, d, e, edge);
        }
      }
    },
    starmace: () => {
      shaft(-0.3, L, 0.023);
      handle(-0.26, 0.1);
      const z = L - 0.09;
      turned([[z - 0.055, 0.024], [z - 0.035, 0.062 * B], [z + 0.035, 0.062 * B], [z + 0.055, 0.024]], [brass, bronze], 12); // prettier-ignore
      for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6,
          c = cos(a),
          s = sin(a),
          r = 0.052 * B,
          tip = [0.152 * B * c, 0.152 * B * s, z];
        const base = [[r * c - 0.027 * s, r * s + 0.027 * c, z], [r * c, r * s, z + 0.034], [r * c + 0.027 * s, r * s - 0.027 * c, z], [r * c, r * s, z - 0.034]]; // prettier-ignore
        for (let j = 0; j < 4; j++) facet(base[j], base[(j + 1) % 4], tip, j % 2 ? bronze : brass);
      }
      turned([[z + 0.05, 0.026], [z + 0.075, 0.034], [z + 0.12, 0]], hero ? [light, brass] : [brass], 6); // prettier-ignore
    },
    rifle: () => {
      // A long infantry rifle with a sword bayonet, held at the wrist.
      const m = L - 0.36;
      relief([[-0.42, -0.075, 0.062, 0.02], [-0.4, -0.074, 0.064, 0.023], [-0.16, -0.03, 0.036, 0.021], [-0.05, 0, 0.026, 0.021], [0.08, 0.004, 0.031, 0.024], [0.3, 0.004, 0.025, 0.021], [m - 0.12, 0.006, 0.019, 0.018], [m - 0.11, 0.006, 0.002, 0.002]], [wood, wood, wood, wrapLight, wood, wood, wood, wood]); // prettier-ignore
      turned([[0.05, 0.017, 0.022], [0.3, 0.0145, 0.022], [m, 0.0115, 0.022], [m + 0.001, 0.004, 0.022]], [iron, spine], 8); // prettier-ignore
      for (const z of [0.36, m - 0.16]) turned([[z - 0.012, 0.031, 0.01], [z + 0.012, 0.031, 0.01]], [brass], 8); // prettier-ignore
      relief([[0.0, 0.03, 0.004, 0.02], [0.05, 0.035, 0.014, 0.022], [0.11, 0.035, 0.004, 0.02]], [steel]); // prettier-ignore
      relief(
        curve(-0.055, 0.035, 6, (t) => [-0.028 - 0.026 * sin(PI * t), 0.005, 0.007]),
        [iron],
      );
      crossguard(m - 0.04, 0.036, 0.012, iron);
      relief([[m - 0.03, -0.012, 0.014, 0.009], [L - 0.05, -0.012, 0.012, 0.007], [L, -0.012, 0.001, 0.001]], straightPaint); // prettier-ignore
    },
  };
  function build() {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('inlay', new T.Float32BufferAttribute(inlay, 2));
    geometry.computeVertexNormals();
    return geometry;
  }
  makers[form]();
  const geometry = build();
  // The trail follows the real far end of the mesh, not a nominal length.
  let tip = [0, 0, 0];
  for (let i = 0; i < positions.length; i += 3)
    if (positions[i + 2] > tip[2]) tip = positions.slice(i, i + 3);
  return {
    color,
    geometry,
    tip: new T.Vector3(...tip),
    base: new T.Vector3(tip[0] * 0.25, 0, Math.min(tip[2] * 0.45, tip[2] - 0.6)),
  };
}

// Instance counts follow each costume batch, including slots reused after
// a retreat. Capture the final articulated hand AFTER the roll transform.
export function relics(T, scene, models, id) {
  const props = new Map();
  const samples = new WeakMap();
  const clock = { value: 0 };
  const material = finish(T, clock);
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
  const palm = new T.Vector3(0.041, -0.441, 0.002);
  let frame = 0;
  for (const [kind, m] of models) {
    const part = craft(T, id, kind);
    m.relicTip = part.tip;
    m.relicPoint = palm;
    m.arm = armFor(id, kind);
    const instances = batch('Relics · ' + kind, part.geometry, m.rigs.length);
    const guard = m.arm.shield && batch('Shields · ' + kind, board(T, m.arm.shield), m.rigs.length);
    if (guard) for (const rig of m.rigs) rig.shield = new T.Matrix4();
    props.set(m, { ...part, instances, guard });
  }
  return {
    begin(time) {
      clock.value = time;
      frame++;
      for (const p of props.values()) {
        p.instances.count = 0;
        if (p.guard) p.guard.count = 0;
      }
    },
    place(model, actor, matrix, shield) {
      const p = props.get(model);
      p.instances.setMatrixAt(p.instances.count++, matrix);
      if (p.guard) p.guard.setMatrixAt(p.guard.count++, shield);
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
      for (const p of props.values()) {
        if (p.guard) {
          p.guard.visible = p.guard.count > 0;
          p.guard.instanceMatrix.needsUpdate = true;
        }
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
