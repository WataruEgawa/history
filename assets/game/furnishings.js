import { furnishingsFor } from './layout.js';
import { seededRandom } from './landscape.js';

// All of the foreground models share the static landscape draw. Transform
// each piece once on assembly, including fallen or tilted subassemblies.
const { PI, sin, cos } = Math;
const tau = 2 * PI;
const sides = [-1, 1];
const timber = [0x7d4629, 0x764a34, 0x805332, 0x674328, 0x845634];
const limestone = [0xbab0a0, 0xb5a080, 0xa79c8b, 0x948572];
const basalt = [0x535048, 0x635e54, 0x584f42, 0x74695d];
const cord = 0xc9a369;
const iron = 0x413733;
const cherry = 0x893027;

function local(draw, x, y, z, unit = 1, yaw = 0, pitch = 0, roll = 0) {
  const cy = cos(yaw),
    sy = sin(yaw),
    cp = cos(pitch),
    sp = sin(pitch),
    cr = cos(roll),
    sr = sin(roll);
  function point([u, v, w]) {
    const a = u * cr - v * sr,
      b = v * cr + u * sr;
    const depth = w * cp + b * sp;
    return [x + unit * (a * cy + depth * sy), y + unit * (b * cp - w * sp), z + unit * (depth * cy - a * sy)];
  }
  return (tint, a, b, c, d) => draw(tint, point(a), point(b), point(c), d && point(d));
}

// A rounded or fluted profile made of rings. Interior walls can taper back
// down into a hollow neck, and the bottom and lid can have their own colour.
function turn(draw, profile, n = 12, fluting = 0) {
  let last;
  for (const [height, radius, tint] of profile) {
    const ring = [];
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n,
        r = radius * (j % 2 ? 1 : 1 - fluting);
      ring.push([r * sin(a), height, r * cos(a)]);
    }
    if (last)
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n,
          c = Array.isArray(tint) ? tint[j % tint.length] : tint;
        if (!radius) draw(c, last[j], last[k], ring[k]);
        else draw(c, last[j], last[k], ring[k], ring[j]);
      }
    last = ring;
  }
}

function block(draw, c, x, y, z, w, h, d) {
  const level = (b) => [
    [x - w / 2, b, z + d / 2],
    [x + w / 2, b, z + d / 2],
    [x + w / 2, b, z - d / 2],
    [x - w / 2, b, z - d / 2],
  ];
  const lower = level(y - h / 2),
    upper = level(y + h / 2);
  for (let i = 0; i < 4; i++) {
    const n = (i + 1) % 4;
    draw(c, lower[i], lower[n], upper[n], upper[i]);
  }
  draw(c, ...upper);
  draw(c, ...lower.reverse());
}

// A broken stone with differently eroded corners. Keeping the large
// surfaces planar lets the slanted edges catch the grazing light.
function stone(draw, c, x, y, z, w, h, d, rand) {
  const b = 0.082 * Math.min(w, d);
  const corner = [
    [-1, -1],
    [-1, 1],
    [1, 1],
    [1, -1],
  ];
  const ring = (rise, trim) =>
    corner.flatMap(([u, v]) => {
      const wear = b * (0.45 + rand() * 0.9);
      return [
        [x + u * (w * 0.5 - trim - wear), y + rise, z + v * (d * 0.5 - trim)],
        [x + u * (w * 0.5 - trim), y + rise, z + v * (d * 0.5 - trim - wear)],
      ];
    });
  const foot = ring(0, 0),
    top = ring(h - b * 0.4, 0),
    rim = ring(h, b * 0.57);
  // Alternate corners to follow the rectangular outline.
  for (const list of [foot, top, rim])
    for (const i of [2, 6]) [list[i + 1], list[i]] = [list[i], list[i + 1]];
  for (let i = 0; i < 8; i++) {
    const k = (i + 1) % 8;
    draw(c, foot[i], foot[k], top[k], top[i]);
    draw(c, top[i], top[k], rim[k], rim[i]);
    draw(c, rim[i], rim[k], [x, y + h, z]);
  }
}

function wheel(draw) {
  const hoop = 0x774723;
  turn(
    draw,
    [
      [-0.052, 0.299],
      [-0.052, 0.366, hoop],
      [-0.047, 0.38, iron],
      [0.047, 0.38, iron],
      [0.052, 0.366, iron],
      [0.052, 0.299, hoop],
      [-0.052, 0.299, 0x492f24],
    ],
    20,
  );
  turn(
    draw,
    [
      [-0.087, 0.08],
      [0.121, 0.096, hoop],
      [0.134, 0.084, iron],
      [0.134, 0, hoop],
    ],
    10,
  );
  for (let i = 0; i < 6; i++)
    block(local(draw, 0, 0, 0, 1, (PI * i) / 6), 0x975d39, 0, 0, 0, 0.036, 0.04, 0.641);
}

function basket(draw) {
  const straw = 0xb59262;
  const rows = [
    [0, 0.222],
    [0.21, 0.266, straw],
    [0.273, 0.277, straw],
    [0.29, 0.276, 0x946338],
    [0.29, 0.243, straw],
    [0.205, 0.225, 0x805032],
    [0.19, 0, 0x4f3925],
  ];
  turn(draw, rows, 14);
  for (let i = 0; i < 5; i++) {
    const y = 0.031 + i * 0.055,
      r = 0.232 + i * 0.011;
    turn(
      draw,
      [
        [y, r],
        [y + 0.014, r + 0.003, 0xd3b175],
      ],
      14,
    );
  }
}

function sack(draw, tint) {
  turn(
    draw,
    [
      [-0.03, 0.138],
      [0.04, 0.253, tint],
      [0.21, 0.271, tint],
      [0.43, 0.205, tint],
      [0.53, 0.081, tint],
      [0.55, 0.075, cord],
      [0.588, 0.143, tint],
      [0.566, 0, 0x765435],
    ],
    9,
    0.07,
  );
}

function vessel(draw, tint, paint, handles) {
  turn(
    draw,
    [
      [0, 0.139],
      [0.084, 0.139, tint],
      [0.37, 0.267, tint],
      [0.407, 0.279, paint],
      [0.437, 0.286, 0xdbc087],
      [0.545, 0.285, tint],
      [0.61, 0.258, paint],
      [0.668, 0.215, tint],
      [0.722, 0.111, tint],
      [0.846, 0.103, tint],
      [0.864, 0.132, paint],
      [0.898, 0.135, paint],
      [0.903, 0.083, tint],
      [0.731, 0.083, 0x57301e],
      [0.72, 0, 0x221c19],
    ],
    14,
  );
  if (!handles) return;
  for (const sign of sides) {
    const bend = (u, s, t) => [
      sign * (0.104 + 0.152 * u + 0.075 * sin(u * PI) + s * 0.021),
      0.81 - 0.193 * u,
      t * 0.026,
    ];
    for (let i = 0; i < 7; i++) {
      const a = i / 7,
        b = (i + 1) / 7;
      for (const s of sides) {
        draw(tint, bend(a, -1, s), bend(a, 1, s), bend(b, 1, s), bend(b, -1, s));
        draw(paint, bend(a, s, -1), bend(a, s, 1), bend(b, s, 1), bend(b, s, -1));
      }
    }
  }
}

function cask(draw) {
  turn(
    draw,
    [
      [0, 0.302],
      [0.067, 0.302, timber],
      [0.402, 0.358, timber],
      [0.751, 0.305, timber],
      [0.785, 0.302, 0x67432f],
      [0.785, 0.273, 0xad8058],
      [0.769, 0.273, 0x4a3021],
      [0.769, 0, 0x885337],
    ],
    16,
  );
  for (const [y, r] of [
    [0.05, 0.325],
    [0.19, 0.342],
    [0.573, 0.34],
    [0.716, 0.321],
  ])
    turn(
      draw,
      [
        [y, r - 0.012],
        [y + 0.006, r, iron],
        [y + 0.051, r, 0x5f5342],
        [y + 0.06, r - 0.012, iron],
      ],
      16,
    );
  for (let j = -2; j <= 2; j++)
    block(draw, 0x583620, 0.095 * j, 0.772, 0, 0.012, 0.007, Math.sqrt(0.27 ** 2 - (0.095 * j) ** 2) * 1.96);
}

function cloth(draw, tint, border) {
  const point = (u, v) => {
    const edge = Math.max(0, v - 0.71);
    return [
      u * 0.415,
      0.026 * cos(u * 7) * (0.67 + edge) - edge * 1.48,
      -0.48 + Math.min(0.71, v) + 0.026 * sin(14 * edge + u * 7),
    ];
  };
  for (let i = 0; i < 15; i++) {
    const a = i / 15,
      b = (i + 1) / 15;
    for (let j = -7; j < 7; j++) {
      const u = j / 7,
        v = (j + 1) / 7;
      const trim = i === 11 || i === 13 || i === 1 || Math.abs(j + 0.5) > 6;
      draw(trim ? border : tint, point(u, a), point(v, a), point(v, b), point(u, b));
    }
  }
  for (let j = -7; j <= 7; j++) {
    const [x, y, z] = point(j / 7, 1),
      h = 0.059 + 0.02 * cos(j);
    draw(
      border,
      [x - 0.008, y, z],
      [x + 0.008, y, z],
      [x + 0.011, y - h, z - 0.007],
      [x - 0.013, y - h, z - 0.007],
    );
  }
}

function tradeCart(draw) {
  for (const side of sides) {
    wheel(local(draw, -0.095, 0.379, side * 0.534, 1, 0, side * PI * 0.5));
    for (let i = 0; i < 4; i++) {
      block(draw, timber[i], 0, 0.422 + i * 0.132, side * (0.389 + i * 0.021), 1.38, 0.12, 0.052);
      block(draw, timber[i], side * 0.659, 0.422 + i * 0.132, 0, 0.064, 0.12, 0.788 + i * 0.035);
    }
    for (const x of [-0.583, 0.583]) block(draw, 0x513421, x, 0.628, side * 0.472, 0.092, 0.61, 0.077);
  }
  block(draw, 0x533321, 0, 0.364, 0, 1.45, 0.107, 0.921);
  block(draw, 0x513321, -0.095, 0.379, 0, 0.094, 0.088, 1.28);
  block(draw, 0x4b3023, 0.519, 0.17, 0.097, 0.129, 0.346, 0.142);
  for (const s of sides) {
    for (const offset of [-0.61, 0.61]) {
      block(draw, iron, offset, 0.61, s * 0.488, 0.053, 0.51, 0.028);
      for (const y of [0.42, 0.82]) block(draw, 0xba8c49, offset, y, s * 0.503, 0.039, 0.036, 0.015);
    }
  }
  sack(local(draw, -0.344, 0.458, 0.043, 1.1, -0.39, 0.03, 0.15), 0xc4a277);
  sack(local(draw, 0.092, 0.443, -0.134, 0.96, 0.1, 0.11, 0.074), 0xa17a4e);
  cloth(local(draw, 0.211, 0.932, 0.317, 0.84, -0.04), cherry, 0xd7aa66);
}

function lamp(draw, bright) {
  const gray = 0x726860;
  turn(
    draw,
    [
      [0, 0.53],
      [0.089, 0.525, gray],
      [0.13, 0.383, 0x96877b],
      [0.18, 0.389, gray],
      [0.246, 0.257, gray],
      [0.51, 0.186, gray],
      [0.56, 0.23, 0x99897d],
      [0.632, 0.389, gray],
      [0.69, 0.374, gray],
      [0.69, 0, gray],
    ],
    8,
  );
  block(bright || draw, 0xffbc61, 0, 0.858, 0, 0.346, 0.32, 0.346);
  for (const u of sides)
    for (const v of sides) block(draw, gray, 0.211 * u, 0.861, 0.211 * v, 0.093, 0.342, 0.093);
  for (const y of [0.72, 0.94]) block(draw, gray, 0, y, 0, 0.509, 0.036, 0.509);
  turn(
    draw,
    [
      [0.987, 0.565],
      [1.039, 0.585, 0x605752],
      [1.116, 0.334, gray],
      [1.211, 0.143, gray],
      [1.286, 0.17, 0x918478],
      [1.415, 0, gray],
    ],
    6,
  );
}

function brokenShaft(draw, pick) {
  const column = local(draw, -0.867, 0.371, -0.084, 1, 0.02, 0, -PI * 0.5 + 0.023);
  const limestone = 0xcab996;
  turn(
    column,
    [
      [0, 0],
      [0, 0.415, limestone],
      [0.076, 0.418, limestone],
      [0.15, 0.383, limestone],
      [1.268, 0.337, 0xd5c8aa],
      [1.318, 0.369, 0xb4a684],
      [1.389, 0.368, limestone],
      [1.512, 0.465, limestone],
      [1.527, 0, 0x988773],
    ],
    24,
    0.073,
  );
  for (const y of [0.211, 0.283, 1.17])
    turn(
      column,
      [
        [y, 0.39],
        [y + 0.033, 0.391, 0xb79152],
      ],
      20,
    );
  block(column, pick, 0, 1.581, 0, 0.835, 0.104, 0.831);
}

function shelves(draw) {
  for (let i = 0; i < 6; i++) block(draw, timber[i % 5], 0, 0.343, -0.27 + i * 0.118, 1.52, 0.083, 0.11);
  for (const s of sides) {
    block(draw, 0x5a3826, s * 0.636, 0.153, 0, 0.143, 0.331, 0.649);
    block(draw, 0x3e251b, 0, 0.261, s * 0.23, 1.46, 0.108, 0.086);
  }
}

function books(draw, rand) {
  shelves(draw);
  for (let i = 0; i < 4; i++) {
    const cover = [0x813421, 0x3c4a38, 0x743c20, 0x1d3337][i];
    const volume = local(draw, -0.446, 0.387 + 0.108 * i, 0.042, 1, rand() * 0.51 - 0.32);
    for (const y of [0.005, 0.098]) block(volume, cover, 0, y, 0, 0.39, 0.016, 0.5);
    block(volume, 0xdfcea7, 0, 0.052, 0, 0.361, 0.084, 0.467);
    block(volume, cover, -0.181, 0.052, 0, 0.035, 0.106, 0.5);
    for (const z of [-0.174, 0.128]) block(volume, cord, -0.181, 0.052, z, 0.044, 0.109, 0.042);
  }
  for (let i = 0; i < 6; i++) {
    const scroll = local(
      draw,
      0.073 + (i % 3) * 0.117,
      0.433 + Math.floor(i / 3) * 0.095,
      0.031,
      1,
      -0.18,
      PI * 0.5,
    );
    turn(
      scroll,
      [
        [-0.265, 0.054],
        [-0.035, 0.054, 0xe5d0a1],
        [0.031, 0.054, cherry],
        [0.246, 0.054, 0xe5d0a1],
        [0.246, 0, 0x6f5334],
      ],
      8,
    );
  }
  vessel(local(draw, 0.562, 0.383, 0.064, 0.43), 0x23625f, cord, false);
  // A loose illuminated manuscript page.
  for (let i = 0; i < 3; i++) {
    const sheet = local(draw, 0.387 - i * 0.33, 0.014 + i * 0.008, 0.633, 1, rand() - 0.5);
    block(sheet, 0xbfa66f, 0, 0, 0, 0.231, 0.008, 0.312);
    for (let j = 0; j < 6; j++) block(sheet, 0x604430, 0, 0.005, -0.078 + j * 0.028, 0.167, 0.003, 0.009);
  }
}

function stonework(draw, rand, pick, stoneColors, frieze = false) {
  for (let row = 0; row < 3; row++) {
    const n = 3 - row;
    for (let j = 0; j < n; j++) {
      const x = (j - 0.86) * 0.57 + row * 0.24;
      const chunk = local(draw, x, row * 0.255, -0.083 + rand() * 0.049, 1, rand() * 0.12 - 0.06);
      stone(chunk, pick(stoneColors), 0, 0, 0, 0.565, 0.259, 0.79, rand);
      if (frieze) {
        block(chunk, row === 1 ? 0xa83e21 : 0x1b5a55, 0, 0.122, 0.405, 0.499, 0.148, 0.037);
        block(chunk, 0xc99254, 0, 0.124, 0.425, 0.231, 0.087, 0.014);
      }
    }
  }
  for (let j = 0; j < 5; j++) {
    const angle = j * 0.58;
    const scatter = local(
      draw,
      0.726 * cos(angle),
      -0.022,
      0.592 * sin(angle) + 0.15,
      0.5 + rand() * 0.26,
      angle,
      0.07,
      0.23,
    );
    stone(scatter, pick(stoneColors), 0, 0, 0, 0.46, 0.296, 0.417, rand);
  }
}

function timberStack(draw, rand) {
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 3 - row; i++) {
      const z = 0.384 * (i + row * 0.5 - 1);
      const log = local(draw, -0.76, 0.176 + row * 0.331, z, 1, rand() * 0.055, 0, -PI * 0.5);
      const length = 1.42 + rand() * 0.146;
      turn(
        log,
        [
          [0, 0.18],
          [length, 0.189, timber],
          [length, 0.152, 0xb1885a],
          [length, 0, 0xaf744a],
        ],
        9,
        0.064,
      );
      turn(
        log,
        [
          [0.003, 0.139],
          [-0.011, 0.143, 0xa7744a],
          [-0.011, 0, 0xba8d5f],
        ],
        9,
      );
      for (const y of [0.25, 1.12])
        turn(
          log,
          [
            [y, 0.196],
            [y + 0.056, 0.196, 0xb48b60],
          ],
          9,
        );
    }
  }
}

function produce(draw, rand, pick) {
  basket(draw);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.3999,
      r = rand() * 0.165;
    const berry = local(draw, r * sin(a), 0.231 + (0.17 - r) * 0.51, r * cos(a));
    const c = pick([0xb46932, 0xb59436, 0x8e4622, 0xd5af45]);
    turn(
      berry,
      [
        [0, 0.071],
        [0.065, 0.071, c],
        [0.111, 0, c],
      ],
      6,
    );
  }
}

export function furnish(id, face, bright = null, fires = []) {
  const rand = seededRandom(1801641);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const textile = id === 'pe-cajamarca' ? 0x913d2c : id === 'mx-fall' ? 0x275d58 : 0x743124;
  const dark = id === 'jp-bunei' || id === 'et-adwa' || id === 'fr-alesia';
  const palette = dark ? basalt : limestone;
  for (const { x, z, r, kind } of furnishingsFor(id)) {
    const yaw = (rand() - 0.5) * 1.48;
    const draw = local(face, x, 0, z, r, yaw);
    switch (kind) {
      case 'cart':
        tradeCart(draw);
        break;
      case 'lantern':
        lamp(local(draw, 0, 0, 0, 0.84), bright && local(bright, x, 0, z, r * 0.84, yaw));
        for (let j = 0; j < 3; j++) {
          const a = j * 1.35;
          stone(
            local(draw, 0.52 * cos(a), -0.061, 0.5 * sin(a), 0.7, a),
            pick(basalt),
            0,
            0,
            0,
            0.68,
            0.361,
            0.54,
            rand,
          );
        }
        break;
      case 'pottery':
        vessel(local(draw, 0.178, 0, -0.036, 1.1), 0xc07542, 0x473122, true);
        vessel(local(draw, -0.328, 0, -0.437, 0.85, 0.41), 0xa25b35, 0x672d21, true);
        vessel(local(draw, -0.412, 0, 0.124, 0.68, -0.38), 0xb67846, 0x41291c, true);
        basket(local(draw, 0.161, 0, 0.511, 0.81));
        break;
      case 'column':
        brokenShaft(draw, pick(limestone));
        break;
      case 'shrine':
        stonework(draw, rand, pick, limestone, true);
        vessel(local(draw, -0.24, 0.761, 0, 0.42), textile, cord, false);
        break;
      case 'produce':
        shelves(draw);
        for (let j = 0; j < 3; j++) produce(local(draw, (j - 1) * 0.507, 0.384, 0, 0.91), rand, pick);
        sack(local(draw, 0.219, -0.013, 0.524, 0.86), cord);
        break;
      case 'wares':
        shelves(draw);
        cloth(local(draw, -0.187, 0.413, 0.161, 1, -0.078), textile, cord);
        vessel(local(draw, 0.462, 0.38, 0, 0.59), 0x945e35, cord, false);
        basket(local(draw, -0.111, 0.439, -0.067, 0.79));
        sack(local(draw, -0.413, 0, 0.611, 0.83), 0xa37d4a);
        break;
      case 'barrels':
        cask(local(draw, -0.325, 0.008, -0.146, 1.04));
        cask(local(draw, 0.338, 0.008, -0.087, 0.95));
        cask(local(draw, 0.384, 0.306, 0.529, 0.86, 0.13, 0, PI * 0.5));
        break;
      case 'books':
        books(draw, rand);
        break;
      case 'logs':
        timberStack(draw, rand);
        break;
      case 'boulder':
        for (let j = 0; j < 5; j++) {
          const chunk = local(
            draw,
            0.547 * sin(j * 2.4),
            -0.167,
            0.409 * cos(j * 2.4),
            0.61 + rand() * 0.58,
            j * 2.4,
            0.25 * rand(),
            -0.18,
          );
          stone(chunk, pick(basalt), 0, 0, 0, 0.719, 0.41 + 0.38 * rand(), 0.68, rand);
        }
        break;
      case 'rubble':
        stonework(draw, rand, pick, palette);
        break;
      case 'hearth':
        fires.push(
          [x - 0.19 * r, 0.15 * r, z + 0.087 * r, 0.59 * r],
          [x + 0.13 * r, 0.14 * r, z - 0.08 * r, 0.78 * r],
        );
        for (let j = 0; j < 10; j++) {
          const a = (tau * j) / 10;
          stone(
            local(draw, 0.576 * sin(a), -0.026, 0.576 * cos(a), 1, a),
            pick(basalt),
            0,
            0,
            0,
            0.338,
            0.25 * rand() + 0.23,
            0.276,
            rand,
          );
        }
        for (let j = 0; j < 6; j++)
          block(local(draw, 0, 0.12 + j * 0.035, 0, 1, j * 0.62), 0x392921, 0, 0, 0, 0.93, 0.09, 0.157);
        vessel(local(draw, -0.097, 0.235, 0, 0.66), 0x492e24, 0x9b6441, false);
        break;
    }
  }
}

// Reuse the same modelling primitives for the neighbouring buildings.
export { local, block, stone, turn, basket, sack, cask, vessel, cloth };
