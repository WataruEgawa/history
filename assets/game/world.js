import { procession } from './procession.js';
import { district } from './districts.js';
import { climate } from './weather.js';
import { furnish } from './furnishings.js';
import { courtyard, verge } from './terrain.js';
import { props, batch, seededRandom } from './landscape.js';
import { skyDome, weatherMap, lagoon, firelight } from './atmosphere.js';
import { nursery } from './vegetation.js';
// All distances are world units. The walking surface is y=0, radius 16.
// Geometry is baked into vertex-coloured batches instead of one mesh per prop.
const TAU = Math.PI * 2;
const { sin, cos } = Math;
const palettes = {
  kyoto: {
    zenith: 0x171827,
    sky: 0x7e4b4a,
    horizon: 0xf9975c,
    haze: 0xb66d54,
    sun: [-0.46, 0.228, -1],
    smoke: 0.116,
    sunlight: 0xffae6f,
    fill: 0xe9deef,
    bounce: 0x8b625a,
    far: 0x563f4b,
    near: 0x2f2330,
    trim: 0xb87737,
    base: 0x433043,
  },
  marathon: {
    zenith: 0x1c3d59,
    sky: 0x639aba,
    horizon: 0xffe7c5,
    haze: 0xcbcfcb,
    sun: [0.49, 0.169, -1],
    sunlight: 0xffdeaa,
    fill: 0xd9edff,
    bounce: 0xb5a28c,
    far: 0x557083,
    near: 0x42525d,
    trim: 0xc38440,
    base: 0xb58967,
  },
  tenochtitlan: {
    zenith: 0x1e3042,
    sky: 0x49788d,
    horizon: 0xffc489,
    haze: 0xc6ad90,
    sun: [-0.435, 0.187, -1],
    smoke: 0.052,
    sunlight: 0xffc183,
    fill: 0xdaecff,
    bounce: 0x9c886e,
    far: 0x564f53,
    near: 0x203940,
    trim: 0xcc8c30,
    base: 0x785546,
  },
};

export function makeWorld(THREE, scene, biome = 'kyoto', lightMode = false) {
  const T = THREE;
  const p = palettes[biome];
  const kyoto = biome === 'kyoto',
    greece = biome === 'marathon';
  const rand = seededRandom(19820508);
  const select = (list) => list[Math.floor(rand() * list.length)];
  const update = [];
  scene.background = new T.Color(p.horizon);
  const noise = weatherMap(T, seededRandom(839224));
  scene.fog = new T.Fog(p.haze, kyoto ? 16 : 20, kyoto ? 90 : 116);
  scene.add(new T.HemisphereLight(p.fill, p.bounce, kyoto ? 1.13 : 1.33));
  const key = new T.DirectionalLight(p.sunlight, kyoto ? 3.06 : greece ? 3.63 : 3.45);
  key.name = 'sun';
  if (kyoto) key.position.set(-14, 14, -13);
  else if (greece) key.position.set(13, 15, -11);
  else key.position.set(-14, 16, -14);
  const fill = new T.DirectionalLight(kyoto ? 0xffe3c9 : 0xfff2d7, kyoto ? 1.08 : 1.2);
  fill.position.set(greece ? -5 : 7, 5, 9);
  scene.add(key, fill);
  const id = kyoto ? 'jp-honnoji' : greece ? 'gr-marathon' : 'mx-fall';
  const { wind, pressure, step } = climate(T, scene, id, key, fill, noise, lightMode);
  update.push(
    step,
    courtyard(T, scene, id, pressure, lightMode),
    procession(T, scene, id, wind, pressure, noise),
  );
  update.push(skyDome(T, scene, p, noise, pressure));
  if (!kyoto) update.push(lagoon(T, scene, !greece, p, noise, pressure, greece));
  const solid = batch(T, scene, false, noise, kyoto, null, lightMode),
    bright = batch(T, scene, true, noise, kyoto, null, lightMode);
  const { face } = solid;
  const flags = batch(T, scene, false, noise, kyoto, wind, lightMode);
  const foliage = nursery(T, scene, biome, seededRandom(96318));
  const directions = [-1, 1];
  const { box, post, rock, pennant, undergrowth, masonry, palm, boat } = props(
    face,
    flags,
    foliage,
    rand,
    id,
  );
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
      box(
        x,
        y + (i + 0.089) * rise,
        z - i * run + run * 0.5 + 0.013,
        width,
        rise * 0.18,
        0.023,
        kyoto ? 0x291b20 : 0x90715a,
      );
      for (const side of directions)
        box(
          x + side * (width * 0.5 - 0.12),
          y + (i + 0.51) * rise,
          z - i * run + run * 0.5 + 0.024,
          0.24,
          rise,
          0.025,
          kyoto ? 0x362431 : 0x987659,
        );
    }
  }
  // Foothills, distant rock faces and interrupted tree lines. Sample
  // periodic ridges to avoid a seam in the reverse portrait shot.
  const crests = seededRandom(441679);
  for (let layer = 0; layer < 3; layer++) {
    const rows = [];
    const divisions = lightMode ? 215 : 380;
    let shale = 0;
    const dark = kyoto ? 0x282333 : greece ? 0x2c3e36 : 0x303e35;
    for (let i = 0; i <= divisions; i++) {
      const a = (i / divisions - 0.5) * TAU;
      const rad = 83 - 10 * layer + sin(13 * a) * 3 + crests() * 1.4;
      const gap = Math.exp(-24 * (a - Math.atan(p.sun[0])) ** 2);
      shale = 0.71 * shale + (crests() - 0.5) * 1.94;
      const peak =
        sin(a * 8 + layer * 23) +
        0.57 * sin(a * 17 + layer * 3) +
        0.27 * sin(a * 28 + layer * 5) +
        0.14 * sin(a * 53);
      let h = (15.1 - layer * 4.16 + peak * 3.81 + shale) * (1 - 0.83 * gap) * (greece ? 0.781 : 1);
      if (!kyoto && !greece && layer === 0) h += Math.max(0, 14 - 29 * Math.abs(a - 0.44));
      const point = (r, y, offset = 0) => [sin(a + offset) * r, y, -cos(a + offset) * r];
      rows.push(
        i === divisions
          ? rows[0]
          : [
              point(rad - 14, -2.4),
              point(rad - 10, h * 0.31 + 0.45 * shale, 0.012 * sin(17 * a)),
              point(rad - 4.8, h * 0.68 + shale * 0.31, -0.018 * sin(8 * a)),
              point(rad, h),
            ],
      );
      if (!i) continue;
      const before = rows[i - 1],
        after = rows[i];
      face(dark, before[0], after[0], after[1], before[1]);
      face(layer === 2 ? dark : p.near, before[1], after[1], after[2], before[2]);
      face(layer ? p.near : p.far, before[2], after[2], after[3], before[3]);
      if (layer === 2) {
        const a1 = point(rad - 10, -1.28);
        const a2 = point(rad - 11, -1.28, -0.03);
        const height = 1.67 + crests() * 1.79;
        face(dark, a1, a2, point(rad - 10, height, -0.014));
        face(dark, point(rad - 11, -0.95, -0.027), a2, point(rad - 11, height * 1.14, -0.02));
      }
    }
  }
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
  const fires = [];
  function maple(x, z, h) {
    const wood = 0x472029;
    shade(x, z, 2.7, 1.4);
    function branch(bx, by, bz, height, angle, radius, length, steps) {
      const dx = sin(angle) * length,
        dz = cos(angle) * length;
      post(bx, by, bz, radius, radius * 0.63, height, wood, steps > 1 ? 6 : 4, dx, dz);
      const ex = bx + dx,
        ey = by + height,
        ez = bz + dz;
      if (steps === 0 || (lightMode && steps === 1)) {
        foliage.crown(ex, ey, ez, h * (steps ? 0.21 : 0.17), 4);
        return;
      }
      for (let i = 0; i < (steps > 1 ? 3 : 2); i++) {
        const dir = angle + (i - 1) * 1.24 + rand() * 1.5;
        branch(
          ex,
          ey,
          ez,
          height * (0.51 + rand() * 0.39),
          dir,
          radius * 0.54,
          h * (0.079 + rand() * 0.13),
          steps - 1,
        );
      }
    }
    post(x, -0.09, z, 0.38, 0.21, h * 0.4, wood, 8, 0.42);
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      branch(x + 0.42, h * 0.38, z, h * (0.145 + rand() * 0.19), a, 0.163, h * (0.05 + rand() * 0.16), 2);
    }
  }
  // Tiled eaves with swept corners. Each roof is assembled from the two
  // sloping halves, their fascia, ridgeline and gold end caps.
  function eaves(x, y, z, w, d, h) {
    const roof = 0x30313a,
      trim = 0x9b7346;
    const segments = Math.ceil(w / (lightMode ? 0.58 : 0.32));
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
        face(i % 2 ? roof : 0x30252c, a, b, ridge(v), ridge(u));
        const tip = u + 0.065 / w;
        face(0x706057, edge(u, s, -0.047), edge(tip, s, -0.002), ridge(tip), ridge(u));
        const [ex, ey, ez] = a;
        face(
          0xbb8c54,
          [ex - 0.05, ey - 0.062, ez + 0.03],
          [ex, ey + 0.007, ez + 0.03],
          [ex + 0.05, ey - 0.062, ez + 0.03],
          [ex, ey - 0.12, ez + 0.03],
        );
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
    const red = 0x7b3224,
      wood = 0x432b25,
      trim = 0xad7543;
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
      box(x, y + 1.54, front + 0.02, w - 0.18, 1.85, 0.055, 0xf67a25, bright.face);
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
      const railZ = front + 0.704;
      for (const side of directions) {
        const span = n > 0 ? w * 0.5 - 0.16 : w * 0.29;
        const cx = x + side * (w * 0.5 - span * 0.5);
        for (const k of [0.61, 1.02]) box(cx, y + k, railZ, span, 0.075, 0.097, red);
        for (let j = 0; j <= Math.ceil(span / 0.71); j++) {
          const ox = cx - span / 2 + (j * span) / Math.ceil(span / 0.71);
          box(ox, y + 0.71, railZ, 0.086, 0.85, 0.11, red);
          box(ox, y + 1.135, railZ, 0.109, 0.075, 0.15, trim);
        }
      }
      for (let j = 0; j < num; j++) {
        const cx = x - w / 2 + ((j + 0.5) * w) / num;
        box(cx, y + 2.67, front + 0.29, w / num - 0.26, 0.13, 0.18, wood);
        for (const side of directions) {
          const ox = cx + ((side * w) / num) * 0.42;
          box(ox, y + 2.82, front + 0.49, 0.35, 0.18, 0.55, red);
          box(ox, y + 2.938, front + 0.57, 0.47, 0.097, 0.63, trim);
        }
      }
      eaves(x, y + 3.22, z, w + 3, depth + 2.5, n === levels - 1 ? 2.28 : 1.42);
      if (n === 0) {
        box(x, y + 1.56, front + 0.18, 2.25, 2.45, 0.22, 0x391529);
        box(x, y + 1.55, front + 0.34, 0.08, 2.45, 0.12, red);
        for (let i = -5; i <= 5; i++) box(x + i * 0.19, y + 1.56, front + 0.303, 0.026, 2.45, 0.022, wood);
        for (const k of [0.63, 1.57, 2.42]) box(x, y + k, front + 0.33, 2.26, 0.107, 0.094, wood);
        for (const s of directions) box(x + s * 0.16, y + 1.36, front + 0.351, 0.073, 0.2, 0.07, trim);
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
    flight(x, z + 4.22, 0, width * 0.56, 6, base / 6, 0.31, 0x7c5960);
    shade(x, z + 2, width * 0.65, 4.9);
  }

  if (kyoto) {
    box(0, -1.23, 0, 108, 1.19, 108, 0x46332d);
    // South approach, framed in reverse by the introduction camera.
    for (const side of directions) {
      for (let i = 0; i < 15; i++) {
        const x = side * (9.16 + 2.17 * i);
        box(x, 1.08, 27.86, 2.16, 2.92, 0.56, 0x9c7259);
        box(x, 2.61, 27.86, 2.19, 0.31, 0.9, 0x32252c);
        box(x + side, 1.17, 27.52, 0.16, 2.89, 0.18, 0x4e291e);
      }
      for (let j = 0; j < 9; j++) {
        const x = side * (21.88 + Math.sin(j * 0.341) * 1.27),
          z = 5.77 + j * 2.55;
        box(x, 1.11, z, 1.03, 3.42, 2.67, 0x9c7259);
        box(x, 2.83, z, 1.52, 0.33, 2.69, 0x33272b);
        box(x - side * 0.53, 1.13, z, 0.15, 3.24, 0.24, 0x4e291e);
        if (j % 3 === 0) foliage.crown(x, 0.96, z, 1.47, 4);
      }
      for (let j = 0; j < 3; j++) {
        const x = side * (4.3 + 9.8 * j);
        const h = 4.24 + j * 0.52,
          z = 37.56 + 2.3 * j;
        box(x, h * 0.5 - 0.41, z, 9.68, h, 5.4, 0x572a20);
        box(x, h * 0.5, z - 2.71, 8.6, 1.82, 0.04, 0xf98c3a, bright.face);
        for (let k = -6; k <= 6; k++) box(x + k * 0.65, h * 0.5, z - 2.8, 0.12, 2.36, 0.17, 0x382024);
        eaves(x, h - 0.47, z, 10.77, 6.23, 2.18);
      }
      for (let i = 0; i < 3; i++) {
        const x = side * (7.45 + i * 4.7),
          z = 22.68 + i * 1.34;
        post(x, -0.5, z, 0.31, 0.16, 5.15, 0x483123, 7, 0.47);
        foliage.crown(x, 4.6, z, 2.3, 6);
        foliage.crown(x + 0.46, 5.81, z, 2.51, 6);
        if (i) fires.push([x + 0.38, -0.13, z, 1.23 + i * 0.42]);
      }
    }
    // Flat walkway between the stone lights and temple steps.
    box(0, -0.16, -17.98, 18.84, 0.37, 1.34, 0x735849);
    temple(0, -23.1, 15.8, 2, 0.89);
    for (const s of directions) {
      temple(s * 23, -29, 11.8, 2, 0.8);
      temple(s * 32, -36, 6, 4, 0.8);
      maple(s * 13.1, -17.26, 8.2);
      maple(s * 20.36, -7.3, 6.9);
      maple(s * 24, -2.4, 8);
      maple(s * 27.2, -19, 7.3);
      for (let i = 0; i < 5; i++) {
        const a = 0.39 + i * 0.23;
        undergrowth(s * 18.56 * sin(a), -0.058, -18.56 * cos(a), 1.18);
      }
      for (let i = 0; i < 8; i++) {
        const x = s * (4.8 + rand() * 12.6);
        const z = -20.41 + rand() * 1.01;
        post(x, -0.012, z, 0.14, 0.126, 0.28 + rand() * 0.43, 0x352328, 5, s * (1 + rand() * 0.86), 0.52);
      }
      for (let i = 0; i < 12; i++) {
        const x = s * (3 + i * 4),
          z = -42 - rand() * 5;
        const h = 4 + rand() * 6;
        box(x, h * 0.5, z, 5.28, h, 4, 0x542734);
        eaves(x, h, z, 5.8, 5.04, 1.66);
      }
      for (let i = 0; i < 14; i++) {
        const z = 4 - i * 1.8;
        box(s * 22, 1.14, z, 1, 2.46, 1.84, 0x956954);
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
        fires.push([x, -0.025, -19.83 + rand() * 0.75, 1.35 + rand() * 2.9]);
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
    for (let i = 0; i < (lightMode ? 251 : 700); i++) {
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
  }

  function column(x, z, y, h, full) {
    const ivory = 0xeedfc0;
    box(x, y + 0.18, z, 1.4, 0.36, 1.4, 0xafa181);
    post(x, y + 0.36, z, 0.65, 0.6, 0.21, ivory, 12);
    const channels = lightMode ? 16 : 28;
    for (let i = 0; i < channels; i++) {
      const a = (TAU * i) / channels,
        b = (TAU * (i + 1)) / channels;
      const ra = i % 2 ? 0.49 : 0.55,
        rb = i % 2 ? 0.55 : 0.49;
      const tip = i % 2 ? 0.4 : 0.432,
        end = i % 2 ? 0.432 : 0.4;
      face(
        ivory,
        [x + ra * sin(a), y + 0.55, z + ra * cos(a)],
        [x + rb * sin(b), y + 0.55, z + rb * cos(b)],
        [x + end * sin(b), y + h, z + end * cos(b)],
        [x + tip * sin(a), y + h, z + tip * cos(a)],
      );
    }
    for (let i = 1; i < Math.floor(h); i++) {
      const r = 0.558 - (0.108 * i) / h;
      post(x, y + i, z, r, r, 0.023, 0x918676, 16);
    }
    post(x, y + 0.395, z, 0.67, 0.61, 0.086, 0xb69974, 16);
    if (full) {
      post(x, y + h - 0.26, z, 0.46, 0.65, 0.31, 0xdab789, 12);
      box(x, y + h + 0.1, z, 1.28, 0.3, 1.28, ivory);
      for (const k of [0.31, 0.395]) post(x, y + h - k, z, 0.48, 0.5, 0.055, 0xb69a73, 16);
      post(x, y + h - 0.052, z, 0.64, 0.69, 0.075, 0xb69a73, 16);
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
    for (const s of directions) {
      box(x + s * 1.83, y + 2.67, z + 2.46, 0.25, 4.53, 0.45, 0xcfaf79);
      for (let i = 0; i < 5; i++)
        box(x + s * (0.19 + 0.333 * i), y + 2.52, z + 2.38, 0.3, 4.32, 0.063, 0x4c322b);
    }
    for (const k of [1.31, 2.42, 3.95]) box(x, y + k, z + 2.435, 3.43, 0.17, 0.11, 0xab8349);
    box(x, y + 4.93, z + 2.45, 4.4, 0.39, 0.38, 0xc5a680);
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
    for (let j = -17; j <= 17; j++) {
      const a = x + j * 0.44;
      box(a, y + 7.405, z + 4.38, 0.17, 0.214, 0.29, 0xe4c99e);
      box(a, y + 6.78, z + 4.12, 0.24, 0.095, 0.22, 0xd6b485);
    }
    // Raised radial relief on the gable.
    for (let j = 0; j < 32; j++) {
      const a = (TAU * j) / 32,
        b = a + 0.11;
      const point = (r, a) => [x + r * cos(a), y + 8.49 + r * sin(a), z + 4.34];
      face(0xcfa96d, point(0.28, a), point(0.63, a + 0.057), point(0.28, b));
      face(0xdfbc7f, point(0.27, a), point(0.27, a + TAU / 32), point(0, 0));
    }
    for (const side of directions) {
      for (let i = 0; i < 7; i++) {
        const cx = x + side * (1 + i * 0.63),
          rise = 0.78 - i * 0.097;
        face(
          0xc9af8c,
          [cx - 0.24, y + 7.76, z + 4.325],
          [cx + 0.2, y + 7.76, z + 4.325],
          [cx, y + 7.76 + rise, z + 4.325],
        );
      }
    }
    for (const s of directions) {
      const a = x + 8.38 * s;
      face(
        0x8c4537,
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
    post(x, -0.95, z, 0.21, 0.05, h * 1.04 + 0.79, 0x4a3526);
    for (let i = 0; i < 7; i++) {
      const y = (0.22 + i * 0.12) * h;
      foliage.crown(x, y, z, h * (0.166 - i * 0.015), 7);
    }
  }

  if (greece) {
    box(-5, -0.94, -25, 24, 2.4, 12, 0x978770);
    box(-5, 0.26, -25, 24, 0.15, 12, 0xdebc87);
    sanctuary(-5, -25, 0.59);
    flight(-5, -17.1, -1.18, 15.7, 6, 0.253, 0.353, 0xdcc7a7);
    flight(-5, -20.48, 0.335, 15.7, 4, 0.189, 0.251, 0xdcc7a7);
    masonry(-5, -1.13, -18.98, 24.21, 1.37, 0xad996e, [0x8c7563, 0x9b8768, 0x756658]);
    boat(11, -31, 1.29);
    boat(20, -43, 0.94);
    boat(27, -37, 1.95);
    boat(-33, -38, 1.7);
    boat(-5, 31, 1.54);
    boat(-19, 36, 1.29);
    // A limestone outcrop supports the far end of the harbour.
    const cliffs = seededRandom(36742);
    for (let i = 0; i < 15; i++) {
      const x = 5 + cliffs() * 14,
        z = 28 + cliffs() * 6;
      rock(x, -0.81, z, 1.91 + 0.82 * cliffs(), 0.87 + cliffs() * 1.4, 2.55, 0x92785f);
      if (i % 3 === 0) grove(x, z, 5.1 + cliffs() * 2.4);
    }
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
      for (let i = 0; i < 7; i++) {
        const a = 0.48 + i * 0.16;
        undergrowth(s * 17.77 * sin(a), -0.23, -17.77 * cos(a), 0.91);
      }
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
  function pyramid(x, z, y, steps) {
    const w = steps * 2.48;
    for (let i = 0; i < steps; i++) {
      const d = w - i * 1.37;
      const level = y + i * 1.075;
      box(x, level + 0.49, z, d, 1.06, d, 0x5e4d42);
      masonry(x, level, z + d * 0.5, d, 0.83, null, [0xaa8965, 0xa17c56, 0x937550, 0xb79169]);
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
      box(x1, y + 0.52, z1, 0.76, 1, 0.73, 0x224547);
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
      for (const u of directions) {
        for (let j = 0; j < 5; j++)
          box(x1 + u * 1.09, summit + 0.32 + 0.48 * j, z + 1.593, 0.219, 0.134, 0.076, 0xc2995a);
        box(x1 + u * 0.82, summit + 1.19, z + 1.63, 0.151, 2.32, 0.19, 0xe6c898);
      }
      box(x1, summit + 2.31, z + 1.66, 1.87, 0.15, 0.19, 0xab824b);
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
    box(0, 0.094, -17.39, 18.64, 0.339, 1.69, 0xc1945c);
    pyramid(0, -27.12, 0.26, 6);
    masonry(0, -1.12, -17.38, 22.18, 1.26, 0xc38556, [0x7b5043, 0x8c5f45, 0x70473e]);
    for (const s of directions) {
      box(s * 22, -0.65, -26, 14.62, 1.79, 13, 0x926145);
      pyramid(s * 22, -26, 0.3, 4);
      masonry(s * 22, -1.12, -19.41, 14.66, 1.46, 0xbd966e, [0x8c5b3b, 0x85563b, 0x9b734a]);
      palm(s * 9.36, -22.9, 5.02);
      undergrowth(s * 9.49, 0.24, -19.25, 1.56);
      pennant(s * 5.95 - 0.56, -18.67, 4.22, 0.26, s > 0 ? 0x90281b : 0x10524b, 0xd6a056);
      for (let k = 0; k < 4; k++)
        foliage.crown(s * (4.27 + rand() * 5), 0.58 + rand() * 0.22, -18.98, 1.03, 4);
      for (let i = 0; i < 4; i++) {
        const x = s * (21.42 + rand() * 1.52),
          z = -i * 5.45;
        rock(x, -0.59, z, 3.37, 1.08, 2.73, 0x646043);
        palm(x, z, 4.2 + rand() * 2.47);
        undergrowth(x, -0.29, z, 1.08);
      }
      for (let i = 0; i < 4; i++) {
        const a = s * (0.44 + i * 0.311);
        const x = 17.68 * sin(a),
          z = -17.68 * cos(a);
        const h = i % 2 ? 2.9 : 1.84;
        box(x, -0.46, z, 1.39, 1.55, 1.39, 0xa6683a);
        box(x, h / 2, z, 1.04, h, 1.04, 0x204f4d);
        for (const side of directions) {
          box(x + side * 0.362, h - 0.398, z + 0.54, 0.111, 0.62, 0.196, 0xc79f5f);
          box(x + side * 0.17, h - 0.357, z + 0.67, 0.136, 0.107, 0.08, 0x252420);
          box(x + side * 0.15, h - 0.79, z + 0.57, 0.12, 0.26, 0.21, 0xecd38c);
        }
        box(x, h - 0.53, z + 0.68, 0.17, 0.22, 0.16, 0x705135);
        undergrowth(x - 0.6, -0.01, z - 0.32, 0.75);
        box(x, h - 0.42, z + 0.54, 0.58, 0.56, 0.21, 0xc68d51);
        for (const y of [0.54, h]) box(x, y, z, 1.24, 0.27, 1.24, 0xe9b25d);
        box(x, h + 0.23, z, 1, 0.27, 1, 0xab402a);
      }
      // The rear shore continues the neighbourhood across a narrow canal.
      box(s * 14, -0.67, 31, 27.67, 1.51, 8.1, 0x90694f);
      for (let i = 0; i < 24; i++) {
        const near = i < 6;
        const x = near ? s * (2.53 + 4.43 * i) : s * (9.4 + rand() * 40);
        const z = near ? 30.52 + rand() * 2.03 : -38 - rand() * 6;
        const roof = near ? 2.18 + rand() * 1.47 : 1;
        const color = i % 3 === 0 ? 0xd8b67d : i % 3 === 1 ? 0xb78d60 : 0xc39c79;
        box(x, roof * 0.5 - 0.46, z, 4.2, roof + 0.74, 3.5, color);
        box(x, roof, z, 4.52, 0.34, 3.94, i % 3 ? 0x9a3d27 : 0x324844);
        box(x, roof + 0.17, z, 4.19, 0.17, 3.57, color);
        if (i % 3 === 0) {
          post(x, 0.8, z, 0.12, 0.06, 1.47, 0x6b4a38);
          foliage.crown(x, roof + 1.21, z, 2.21, 5);
        }
        box(x, 0, z + (near ? -1.76 : 1.76), 1.21, 1.39, 0.19, 0x5d3b29);
        if (near) {
          box(x, 0.92, z - 1.84, 1.39, 1.67, 0.11, 0x412a22);
          box(x, 1.89, z - 1.91, 1.79, 0.24, 0.24, 0x845136);
          box(x, 0.16, z - 1.93, 1.71, 0.23, 0.29, 0xab7e58);
          box(x + 1.34, 1.44, z - 1.76, 0.61, 0.69, 0.087, 0x482718);
          for (let k = 0; k < 7; k++) box(x + 1.02 + k * 0.096, 1.44, z - 1.84, 0.035, 0.68, 0.049, 0x996846);
          if (i % 3 === 1) {
            box(x - 0.59, roof + 0.9, z + 0.48, 2.72, 1.52, 1.86, 0xc29d6f);
            box(x - 0.59, roof + 1.65, z + 0.48, 2.92, 0.22, 2.14, 0x964326);
            box(x - 0.59, roof + 0.97, z - 0.48, 0.89, 0.58, 0.21, 0x42281f);
          }
          if (i % 3 === 1) palm(x + s * 2.17, 28.73, 4.32);
        }
      }
    }
  }

  district(id, face, bright.face, fires);
  verge(id, foliage, face, lightMode);
  update.push(foliage.bake());
  furnish(id, face, bright.face);
  solid.bake();
  if (kyoto) {
    bright.bake();
    update.push(firelight(T, scene, fires, rand, noise, pressure, lightMode));
  }
  flags.bake();

  return function animate(timeSeconds, game) {
    for (const tick of update) tick(timeSeconds, game);
  };
}
