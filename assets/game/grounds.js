import { weatherMap } from './atmosphere.js';
import { batch, props, seededRandom } from './landscape.js';
import { boundaryFor } from './layout.js';
import { paving, waterline } from './grounds-surface.js';

const { floor, ceil, min, max, sin, cos, abs, PI } = Math;
const timber = [0x704229, 0x67402c, 0x895639, 0x936343, 0x654333];
const rock = [0x6a6257, 0x564e48, 0x6c6050, 0x716965];
const ashlar = [0xb19f83, 0x9d896e, 0xb9a68b, 0xb4a287, 0x9a907a];
const brick = [0x98492e, 0xb36241, 0x9c5b44, 0xbe704a];
const red = 0x982f19,
  bronze = 0xcb964b,
  ink = 0x393637,
  teal = 0x267b74;

// The same directed segments used for movement frame each section of
// scenery. Local X runs along a wall. Positive Z faces the playable area.
function section(draw, e) {
  const point = ([u, y, v]) => [e.x + e.nz * u + e.nx * v, y, e.z - e.nx * u + e.nz * v];
  return (color, a, b, c, d) => draw(color, point(a), point(b), point(c), d && point(d));
}

// Static pieces, including small silhouette details, are all baked into
// one weathered geometry. Shorter foreground sections keep the camera free.
export function makeGrounds(T, scene, stage, lightMode = false) {
  const { id } = stage;
  const boundary = boundaryFor(id);
  if (!boundary) return () => {};
  const rand = seededRandom(id.split('').reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 31));
  const pick = (a) => a[floor(rand() * a.length)];
  const noise = scene.getObjectByName('Landscape')?.material.map || weatherMap(T, seededRandom(253));
  const solid = batch(T, scene, false, noise, id === 'jp-honnoji', null, lightMode);
  const kit = { rand, pick, lightMode };
  const shade = [],
    colors = [];
  for (const e of boundary.edges) {
    const face = section(solid.face, e);
    const tools = props(face, null, null, rand, id);
    const { length: l } = e;
    const x = (e.x + e.endX) * 0.5,
      z = (e.z + e.endZ) * 0.5;
    const reach = max(0, min(1, (-z + 6.3) / 8));
    const tall = reach > 0.68 && l > 2.5;
    const unit = { ...kit, ...tools, face, l, tall, reach };
    switch (id) {
      case 'jp-honnoji':
        if (z < -14) gate(unit);
        else cloister(unit);
        break;
      case 'gr-marathon':
        if (z < -0.3) strands(unit, false);
        else if (x < 0) terrace(unit, 1, 0x4b787e);
        else thicket(unit, 0xb8a870);
        break;
      case 'mx-fall':
        if (abs(x) < 4.3 && abs(z) < 3.2) quay(unit);
        else terrace(unit, 3, teal);
        break;
      case 'tn-carthage':
        if (z < 0 || l < 2) quay(unit);
        else terrace(unit, 2, 0x9d4433);
        break;
      case 'fr-alesia':
        stockade(unit);
        break;
      case 'gb-hastings':
        if (abs(x) > 5 || z > 3) wattle(unit, false);
        else thicket(unit, 0x717035);
        break;
      case 'iq-mongols':
        arcade(unit);
        break;
      case 'jp-bunei':
        if (z < 0) strands(unit, true);
        else wattle(unit, true);
        break;
      case 'tr-istanbul':
        rampart(unit);
        break;
      case 'in-panipat':
        if (l > 3 && abs(x) < 10.6) awning(unit);
        else wattle(unit, false);
        break;
      case 'pe-cajamarca':
        terrace(unit, 4, 0x9f5e27);
        break;
      case 'et-adwa':
        cliffs(unit);
        break;
    }
    // Grit where the edge meets the road. Contact shading also reads in
    // the mobile renderer, where there are no shadow maps.
    for (let i = 0; i < l * (lightMode ? 1.3 : 3.3); i++) {
      const size = rand() ** 2 * 0.18 + 0.03;
      tools.rock(
        rand() * l,
        -0.019,
        0.04 + rand() ** 2 * 0.6,
        size,
        0.047 + size * 0.6,
        size * 0.78,
        pick(rock),
      );
    }
    const ao = section((_c, a, b, c, d) => {
      shade.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (const alpha of [0.53, 0.53, 0, 0.53, 0, 0]) colors.push(0.037, 0.017, 0.008, alpha);
    }, e);
    ao(0, [0, 0.013, -0.05], [l, 0.013, -0.05], [l, 0.013, 0.68], [0, 0.013, 0.68]);
  }
  paving(id, boundary, solid.face, rand);
  solid.bake();
  const walls = scene.children.at(-1);
  walls.name = 'Field walls';
  const focus = protectView(T, walls.material);
  const base = new T.BufferGeometry();
  base.setAttribute('position', new T.Float32BufferAttribute(shade, 3));
  base.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
  const foot = new T.Mesh(
    base,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  foot.name = 'Wall footing';
  scene.add(foot);
  const water = waterline(T, scene, id, noise, boundary);
  return (elapsed, subject) => {
    if (water) water.value = elapsed;
    if (subject) focus.set(subject.x, (subject.y || 0) + (subject.kind === 'boss' ? 1.65 : 0.96), subject.z);
  };
}

// A paired shuttered gate at the end of the northern cloister.
function gate({ l, face, post, box, lightMode }) {
  const m = l / 2;
  box(m, 1.93, -0.79, 6.61, 3.9, 0.28, 0x532317);
  for (let i = 0; i < 24; i++) {
    const x = m + (i - 11.5) * 0.254;
    box(x, 1.71, -0.526, 0.24, 3.36, 0.24, i % 3 ? 0x6a2414 : 0x7b2b1b);
    for (const y of [0.55, 2.51, 2.96]) box(x, y, -0.157, 0.059, 0.059, 0.056, bronze);
  }
  for (const side of [-1, 1]) {
    for (const k of [0.18, 2.83]) {
      const x = m + k * side;
      post(x, -0.05, -0.34, 0.225, 0.19, 3.93, red, 9);
      for (const y of [0.12, 2.73, 3.4]) post(x, y, -0.34, 0.23, 0.23, 0.17, ink, 9);
      for (const y of [0.29, 2.92, 3.56]) post(x, y, -0.34, 0.235, 0.235, 0.066, bronze, 9);
    }
    for (const y of [0.55, 2.51, 2.96]) box(m + 1.45 * side, y, -0.279, 2.53, 0.142, 0.159, ink);
    box(m + 0.43 * side, 1.25, -0.207, 0.19, 0.315, 0.06, bronze);
    for (let k = 0; k < 3; k++) box(m + 3 * side, 3 + k * 0.22, -0.282, 0.77 + k * 0.49, 0.172, 0.76, red);
  }
  box(m, 3.64, -0.45, 7.79, 0.234, 0.991, ink);
  box(m, 3.77, -0.46, 8.47, 0.063, 1.24, bronze);
  box(m, 3.39, 0.13, 1.17, 0.76, 0.126, bronze);
  box(m, 3.4, 0.214, 1.09, 0.681, 0.085, ink);
  const crest = (r, t) => [m + r * sin(t), 3.41 + r * cos(t), 0.268];
  for (let i = 0; i < 18; i++) {
    const t = (i * PI) / 9,
      u = t + 0.32;
    face(0xd4a565, crest(0.266, t), crest(0.266, u), crest(0.214, u), crest(0.214, t));
    if (i % 3 === 0) face(bronze, crest(0.185, t), crest(0.185, t + 0.8), crest(0.033, t + 0.4));
  }
  const span = lightMode ? 30 : 48;
  const roof = (i, t, r = 0) => {
    const s = (i / span) * 2 - 1;
    return [m + s * (4.67 - 0.65 * t), 3.82 + t * t * 0.89 + s ** 6 * 0.417 + r, 0.45 - t * 1.45];
  };
  for (let i = 0; i < span; i++)
    for (let j = 0; j < 4; j++) {
      const t = j / 4,
        u = (j + 1) / 4;
      face(0x363538, roof(i, t), roof(i + 1, t), roof(i + 1, u), roof(i, u));
      face(0x585050, roof(i, t), roof(i + 0.28, t, 0.033), roof(i + 0.28, u, 0.033), roof(i, u));
    }
  box(m, 4.74, -1.016, 8.5, 0.16, 0.22, ink);
}

function cloister({ l, box, post, face, tall, reach, lightMode }) {
  const h = 0.65 + 0.54 * reach;
  const n = ceil(l / 1.75),
    s = l / n;
  box(l * 0.5, 0.116, -0.23, l + 0.09, 0.26, 0.58, rock[1]);
  for (let i = 0; i < n; i++) {
    const x = i * s;
    box(x, 0.53, -0.095, 0.18, h + 0.52, 0.18, red);
    box(x, h + 0.268, -0.095, 0.216, 0.066, 0.23, bronze);
    if (!tall) post(x, h + 0.284, -0.095, 0.13, 0.027, 0.166, ink, 8);
    if (tall) {
      box(x, 1.1, -0.47, 0.25, 2.33, 0.25, red);
      box(x + s * 0.5, 1.09, -0.57, s, 1.91, 0.157, 0xe4d3aa);
      box(x, 1.99, -0.39, 0.55, 0.18, 0.32, ink);
      box(x, 2.14, -0.35, 0.82, 0.172, 0.5, red);
      for (let k = 0; k < 8; k++) {
        box(x + (s * (k + 0.5)) / 8, 0.54, -0.32, 0.14, 0.76, 0.092, timber[k % 5]);
      }
    }
  }
  for (const y of [0.34, h - 0.11, h + 0.07]) box(l * 0.5, y, -0.099, l + 0.12, 0.084, 0.12, red);
  if (!tall) return;
  box(l * 0.5, 2.24, -0.37, l + 0.15, 0.13, 0.74, ink);
  box(l * 0.5, 2.31, 0.08, l + 0.22, 0.066, 0.18, bronze);
  const point = (x, t) => [x, 2.35 + 0.64 * t * t + 0.08 * ((x / l) * 2 - 1) ** 6, 0.25 - 1.1 * t];
  for (let k = 0; k < 5; k++) {
    const t = k / 5,
      u = t + 0.2;
    face(0x333539, point(0, t), point(l, t), point(l, u), point(0, u));
    const m = ceil(l / (lightMode ? 0.36 : 0.212));
    for (let j = 0; j < m; j++) {
      const x = (l * j) / m;
      const ridge = (x, t) => {
        const p = point(x, t);
        p[1] += 0.036;
        return p;
      };
      face(0x5c5857, point(x, t), ridge(x + 0.04, t), ridge(x + 0.04, u), point(x, u));
      face(0x424547, ridge(x + 0.04, t), point(x + 0.08, t), point(x + 0.08, u), ridge(x + 0.04, u));
    }
  }
  box(l * 0.5, 3, -0.87, l + 0.22, 0.166, 0.21, ink);
}

function terrace({ l, face, box, rand, pick, reach }, tiers, band) {
  const step = tiers === 4 ? 0.295 : 0.24;
  const stone = tiers === 4 ? rock : ashlar;
  const total = tiers + floor(reach * 1.55);
  for (let j = 0; j < total; j++) {
    const n = ceil(l / (0.84 + rand() * 0.36));
    const z = -j * 0.29;
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * l) / n;
      box(x, step * (j + 0.5) - 0.021, z - 0.32, l / n - 0.014, step - 0.011, 0.714, pick(stone));
    }
  }
  const y = total * step,
    v = -(total - 1) * 0.29;
  box(l * 0.5, y + 0.043, v - 0.31, l + 0.08, 0.137, 0.784, band);
  const n = ceil(l / 0.51);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * l) / n;
    face(
      i % 2 ? 0xd9bd88 : bronze,
      [x - 0.113, y + 0.052, v + 0.09],
      [x, y + 0.107, v + 0.09],
      [x + 0.113, y + 0.052, v + 0.09],
      [x, y - 0.011, v + 0.09],
    );
  }
  if (tiers < 3) return;
  box(l * 0.5, y + 0.178, v - 0.315, l + 0.046, 0.16, 0.69, pick(stone));
  if (tiers === 4) return;
  for (let i = 0; i < l; i += 2.25) {
    box(i, y + 0.36, v - 0.33, 0.57, 0.23, 0.48, red);
    box(i, y + 0.56, v - 0.33, 0.34, 0.19, 0.42, pick(stone));
  }
}

function quay({ l, box, post, face, pick }) {
  const n = ceil(l / 2.3),
    s = l / n;
  for (let i = 0; i < n; i++) {
    const x = i * s;
    box(x + s * 0.5, 0.118, -0.185, s - 0.017, 0.252, 0.43, pick(ashlar));
    post(x, -0.03, -0.13, 0.126, 0.117, 1.03, pick(timber), 7);
    for (const h of [0.54, 0.59, 0.81]) post(x, h, -0.13, 0.138, 0.138, 0.056, h > 0.7 ? ink : 0xb1986a, 8);
    const rope = (t, y) => [x + t * s, y + 0.59 - 0.23 * sin(t * PI), -0.125];
    for (let k = 0; k < 8; k++) {
      const t = k / 8,
        u = (k + 1) / 8;
      face(0xc39c64, rope(t, 0), rope(t, 0.042), rope(u, 0.042), rope(u, 0));
    }
  }
}

function stockade({ l, box, post, pick, rand, reach }) {
  const n = ceil(l / 0.265);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * l) / n;
    const h = 0.77 + 0.77 * reach + 0.27 * rand() + 0.17 * sin(i * 0.49);
    post(x, -0.06, -0.14, 0.157, 0.123, h, pick(timber), 6, rand() * 0.09 - 0.045);
    post(x, h - 0.069, -0.14, 0.117, 0.081, 0.057, 0xb29061, 6);
  }
  for (const y of [0.36, 0.67 + reach * 0.46]) {
    box(l * 0.5, y, 0.025, l + 0.16, 0.106, 0.094, timber[0]);
    for (let x = 0.18; x < l; x += 1.49) box(x, y, 0.083, 0.085, 0.181, 0.021, 0xad9c74);
  }
}

function wattle({ l, box, post, face, rand, pick, reach }, reed) {
  const n = ceil(l / 1.27),
    s = l / n;
  const h = 0.83 + 0.26 * reach;
  for (let i = 0; i < n; i++) {
    const x = i * s;
    post(x, -0.05, -0.11, 0.086, 0.054, h + 0.2 + rand() * 0.15, pick(timber), 5);
    box(x, 0.58, -0.19, 0.071, 0.83, 0.129, pick(timber));
    for (let k = 0; k < 10; k++) {
      if (rand() < 0.069) continue;
      const y = 0.093 + k * h * 0.09;
      const p = (t, v) => [
        x + s * t,
        y + v + 0.036 * t,
        -0.11 + ((i + k) % 2 ? -0.086 : 0.086) * cos(PI * t),
      ];
      const color = reed ? 0xb39359 : pick(timber);
      for (let j = 0; j < 3; j++)
        face(color, p(j / 3, 0), p((j + 1) / 3, 0), p((j + 1) / 3, 0.066), p(j / 3, 0.066));
    }
  }
  box(l * 0.5, h, -0.13, l + 0.1, 0.084, 0.122, pick(timber));
}

function strands({ l, rock: stone, pick, rand, post }, wet) {
  const n = ceil(l / 0.57);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * l) / n;
    stone(x, -0.055, -0.31, 0.56, 0.28 + 0.7 * rand(), 0.47, pick(wet ? rock : ashlar));
    if (i % 5 === 0)
      post(x, -0.08, -0.36, 0.11, 0.093, 0.75 + rand() * 0.68, pick(timber), 6, (rand() - 0.5) * 0.37);
  }
}

function thicket({ l, rock: stone, face, rand, pick, lightMode }, green) {
  for (let i = 0; i < l * 2; i++) {
    const base = i * 0.5;
    stone(base, -0.08, -0.56, 0.62, 0.73, 0.64, pick(rock));
    for (let j = 0; j < (lightMode ? 12 : 27); j++) {
      const x = base + rand() - 0.5,
        z = -0.7 + rand() * 0.89;
      const h = 0.25 + rand() * 0.64;
      const color = rand() < 0.52 ? green : 0x74652e;
      face(color, [x - 0.082, 0.03, z], [x + 0.084, 0.03, z], [x - 0.2 + rand() * 0.4, h, z - 0.231]);
    }
  }
}

// Stacked weathered strata. Broad ledges and overhanging upper shelves
// keep the gorge distinct from the loose rocks of the two shores.
function cliffs({ l, rock: stone, pick, rand, reach, face, lightMode }) {
  const sandstone = [0x8a674b, 0x997651, 0x77523c, 0x634738, 0x675243];
  const count = ceil(l / 1.02);
  const levels = lightMode ? 3 : 5;
  const courses = [];
  for (let j = 0; j <= count; j++) {
    const x = (l * j) / count;
    const h = (1.29 + 0.42 * sin(x * 0.96) + 0.34 * rand()) * (0.69 + reach * 0.82);
    const profile = [];
    for (let i = 0; i <= levels; i++) {
      const t = i / levels;
      const shelf = -t * t * 0.75 + t * 0.09 - 0.27 * rand() - 0.12;
      profile.push([x + (rand() - 0.5) * 0.27, -0.08 + h * t + rand() * 0.088, shelf]);
    }
    courses.push(profile);
  }
  for (let j = 0; j < count; j++) {
    for (let i = 0; i < levels; i++) {
      const a = courses[j][i],
        b = courses[j + 1][i],
        c = courses[j + 1][i + 1],
        d = courses[j][i + 1];
      const chip = ([x, y, z]) => [x, y - 0.048, z + 0.061];
      const ca = chip(c),
        da = chip(d);
      const stoneColor = pick(sandstone);
      face(stoneColor, a, b, ca);
      face(rand() < 0.46 ? pick(sandstone) : stoneColor, a, ca, da);
      face(0x493a30, da, ca, c, d);
      if (i === levels - 1) {
        const back = ([x, y, z]) => [x, y - 0.134, z - 1.15];
        face(0xac885e, d, c, back(c), back(d));
        face(stoneColor, back(d), back(c), [c[0], -0.03, c[2] - 1.15], [d[0], -0.03, d[2] - 1.15]);
      }
    }
    const x = (l * j) / count;
    stone(x, 0.07, -0.24, 0.63, 0.23 + rand() * 0.63, 0.54, pick(rock));
    if (rand() < 0.47) stone(x + 0.3, -0.02, -1.49, 1.4, 1.43 + reach * rand() * 2.66, 1.83, pick(sandstone));
    for (let k = 0; k < (lightMode ? 5 : 11); k++) {
      const v = x + rand() * 0.77;
      const y = 0.21 + 0.52 * rand();
      face(
        rand() < 0.7 ? 0x7e723c : 0xb88d45,
        [v - 0.053, 0.03, 0.03],
        [v + 0.041, 0.03, 0.03],
        [v + rand() * 0.56 - 0.23, y, 0.154],
      );
    }
  }
  for (const j of [0, count]) {
    for (let i = 0; i < levels; i++) {
      const a = courses[j][i],
        b = courses[j][i + 1];
      face(pick(sandstone), a, b, [b[0], b[1], b[2] - 1.15], [a[0], a[1], a[2] - 1.15]);
    }
  }
}
function rampart({ l, box, rock: stone, pick, reach, rand }) {
  const n = ceil(l / 1.19),
    s = l / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * s;
    const blocks = floor(2.7 + reach * 2.3 + 1.1 * sin(x * 1.42));
    let y = -0.04;
    for (let j = 0; j < blocks; j++) {
      box(x, y + 0.19, -0.52, s - 0.018, 0.38, 1.07, pick(ashlar));
      y += 0.38;
      if (j % 2 === 0) {
        box(x, y + 0.036, -0.52, s - 0.014, 0.072, 1.1, pick(brick));
        y += 0.072;
      }
    }
    if (rand() < 0.43) stone(x, y - 0.03, -0.47, s * 0.66, 0.31 + rand() * 0.4, 0.38, pick(ashlar));
    if (rand() < 0.66) stone(x + 0.21, 0.01, 0.033, 0.47, 0.332, 0.47, pick(rock));
  }
}

function arcade({ l, box, face, reach, rand, pick, tall }) {
  const h = tall ? 2.56 : reach * 0.44 + 0.69;
  box(l * 0.5, h * 0.5, -0.37, l, h, 0.52, pick(ashlar));
  box(l * 0.5, h, -0.33, l + 0.06, 0.13, 0.66, teal);
  const n = ceil(l / 2.46),
    s = l / n;
  for (let i = 0; i < n; i++) {
    const x = i * s;
    box(x, h * 0.5, -0.1, 0.242, h + 0.12, 0.29, pick(brick));
    for (let k = 0; k < 6; k++) {
      const u = x + (s * (k + 0.5)) / 6;
      box(u, 0.37, -0.094, s * 0.138, 0.14, 0.056, k % 2 ? teal : 0x244054);
    }
    if (!tall) continue;
    box(x + 0.5 * s, h - 0.16, -0.055, s, 0.06, 0.079, bronze);
    box(x + 0.5 * s, h - 0.24, -0.055, s, 0.065, 0.079, 0x285564);
    box(x + 0.5 * s, h + 0.104, -0.34, s, 0.138, 0.73, 0xd7b891);
    for (let j = 0; j < 10; j++) {
      const u = x + ((j + 0.5) * s) / 10;
      box(u, h - 0.071, -0.052, s * 0.05, 0.069, 0.081, j % 2 ? teal : 0x285564);
    }
    const arc = (a, r) => [x + 0.5 * s + 0.44 * s * r * cos(a), 1.2 + r * max(0, sin(a)) ** 1.29, -0.049];
    box(x + 0.5 * s, 0.77, -0.074, 0.88 * s, 0.83, 0.08, 0x382d25);
    for (let j = 0; j < 13; j++) {
      const a = (PI * j) / 13,
        b = (PI * (j + 1)) / 13;
      face(0x382d25, arc(a, 1), arc(b, 1), [x + 0.5 * s, 1.15, -0.04]);
      face(j % 2 ? 0x298380 : 0x185763, arc(a, 0.862), arc(b, 0.862), arc(b, 1), arc(a, 1));
    }
    for (let k = 0; k < 9; k++)
      box(x + (s * (k + 1)) / 10, 0.91, -0.029, 0.036, 1.1 + rand() * 0.057, 0.052, 0x8c5636);
  }
}

function awning({ l, box, post, face, tall, pick, rand }) {
  const n = ceil(l / 3.63),
    s = l / n;
  for (let i = 0; i < n; i++) {
    const x = i * s;
    box(x + s * 0.5, 0.39, -0.381, s - 0.06, 0.81, 0.794, pick(timber));
    const cloth = rand() < 0.48 ? 0x91432c : 0x267478;
    face(cloth, [x, 0.82, 0.03], [x + s, 0.82, 0.03], [x + s, 0.44, 0.06], [x, 0.48, 0.06]);
    if (!tall) continue;
    post(x, -0.055, -0.156, 0.069, 0.068, 2.47, pick(timber), 6);
    if (i === n - 1) post(x + s, -0.055, -0.156, 0.069, 0.068, 2.47, pick(timber), 6);
    const panel = (t, v) => [x + s * t, 2.14 + 0.15 * cos(PI * 2 * t) + 0.42 * v * v, -0.069 - 1.62 * v];
    for (let k = 0; k < 12; k++) {
      const a = k / 12,
        b = (k + 1) / 12;
      const c = k % 4 === 0 ? 0xd7bc84 : cloth;
      face(c, panel(a, 0), panel(b, 0), panel(b, 1), panel(a, 1));
      const p = panel((a + b) * 0.5, 0);
      p[1] -= 0.22;
      face(c, panel(a, 0), panel(b, 0), p);
    }
    box(x + s * 0.5, 1.37, -1.69, s, 2.79, 0.14, timber[0]);
  }
}

// Orbiting the boss or backing into a recess can put the camera outside
// the walkable polygon. Feather only the part of the scenery between the
// camera and the subject. Solid geometry still casts its full shadow.
function protectView(T, material) {
  const focus = new T.Vector3(0, -100, 0);
  const compile = material.onBeforeCompile;
  const cacheKey = material.customProgramCacheKey();
  material.customProgramCacheKey = () => cacheKey + '-field-view';
  material.onBeforeCompile = (shader) => {
    compile(shader);
    shader.uniforms.fieldFocus = { value: focus };
    shader.fragmentShader =
      'uniform vec3 fieldFocus;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `vec3 ray=fieldFocus-cameraPosition;
      float u=dot(local.xz-cameraPosition.xz,ray.xz)/max(.01,dot(ray.xz,ray.xz));
      if(fieldFocus.y>0.&&u>0.&&u<1.){
        vec3 behind=local-cameraPosition-u*ray;
        float d=length(behind*vec3(1.,.62,1.));
        float cover=1.-smoothstep(.68,1.4,d);
        float grainValue=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
        if(grainValue<cover)discard;
      }
      #include <clipping_planes_fragment>`,
      );
  };
  return focus;
}
