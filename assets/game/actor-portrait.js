// Facial profiles and dress details are individual design choices for the
// unnamed cast. They are not intended to represent historical likenesses.
import { inherit } from './variants.js';
import { skin, silk, gold, braid, brocade, hairFiber, facial, ocular, jewel } from './actor-forms.js';
import { Color } from './three.js';

const { sin, cos, PI, abs, exp } = Math;
const sides = [-1, 1];
const h = 'head',
  ink = 0x120d12;
const shade = (c, v) => new Color(c).multiplyScalar(v).getHex();

// Jaw breadth, cranial width, brow height, nose depth and brow inclination.
const features = {
  'jp-honnoji': [1.04, 1, 0.158, 0.034, 0.009],
  'gr-marathon': [1.1, 1, 0.163, 0.036, 0.007],
  'mx-fall': [1.03, 1.05, 0.16, 0.033, 0.007],
  'tn-carthage': [0.92, 1, 0.164, 0.035, 0.006],
  'fr-alesia': [1.02, 0.96, 0.164, 0.038, 0.009],
  'gb-hastings': [0.86, 0.97, 0.168, 0.027, 0.003],
  'iq-mongols': [1.03, 1, 0.166, 0.036, 0.005],
  'jp-bunei': [0.98, 1.05, 0.163, 0.03, 0.004],
  'tr-istanbul': [1.09, 1, 0.162, 0.037, 0.006],
  'in-panipat': [0.96, 0.98, 0.166, 0.034, 0.008],
  'pe-cajamarca': [0.94, 1.06, 0.161, 0.029, 0.007],
  'et-adwa': [0.92, 0.98, 0.168, 0.031, 0.004],
};
inherit(features, 'features');

// A single connected facial surface. Four columns describe the profile:
// height, temple/jaw radius, depth, and forward offset. The dense strips at
// the vermilion, nostrils and lids are reserved for the foreground character.
function skull(shape, tone, chin, wide, depth, female, crowd, ally) {
  const profile = [
    [0.001, 0.025 * chin, 0.054, 0.044],
    [0.01, 0.048 * chin, 0.087, 0.03],
    [0.021, 0.063 * chin, 0.095, 0.027],
    [0.034, 0.079 * chin, 0.096, 0.022],
    [0.05, 0.089 * chin, 0.102, 0.016],
    [0.072, 0.099 * chin, 0.109, 0.011],
    [0.088, 0.105 * chin, 0.115, 0.006],
    [0.107, 0.113 * wide, 0.12, 0.003],
    [0.124, 0.118 * wide, 0.12, 0.003],
    [0.142, 0.119 * wide, 0.118, 0.003],
    [0.154, 0.119 * wide, 0.118, 0.005],
    [0.172, 0.119 * wide, 0.126, 0.004],
    [0.191, 0.121 * wide, 0.128, 0.001],
    [0.22, 0.12 * wide, 0.128, -0.005],
    [0.26, 0.112, 0.116, -0.012],
    [0.282, 0.097, 0.104, -0.015],
    [0.301, 0.068, 0.077, -0.017],
    [0.316, 0.002, 0.002, -0.016],
  ];
  const highlights = ally
    ? [0.055, 0.063, 0.093, 0.1, 0.132]
    : [
        0.005, 0.016, 0.028, 0.039, 0.043, 0.046, 0.048, 0.052, 0.054, 0.055, 0.057, 0.059, 0.061, 0.063,
        0.066, 0.075, 0.08, 0.084, 0.086, 0.09, 0.092, 0.094, 0.096, 0.098, 0.1, 0.102, 0.104, 0.11, 0.113,
        0.117, 0.12, 0.129, 0.133, 0.137, 0.14, 0.145, 0.148, 0.151, 0.158, 0.163, 0.168, 0.18, 0.205, 0.243,
        0.272, 0.294, 0.309,
      ];
  const count = crowd ? 18 : ally ? 28 : 68;
  const heights = profile
    .map((row) => row[0])
    .concat(highlights)
    .sort((a, b) => a - b);
  const gauss = (x, w) => exp((-x * x) / (w * w));
  const rows = heights.map((y) => {
    const idx = Math.max(
      1,
      profile.findIndex((row) => row[0] >= y),
    );
    const a = profile[idx - 1],
      b = profile[idx];
    const span = b[0] - a[0],
      u = (y - a[0]) / span;
    const prev = profile[idx - 2] ?? a,
      next = profile[idx + 1] ?? b;
    // Cubic interpolation on nonuniform ring spacing.
    const sample = (k) => {
      const m0 = (b[k] - prev[k]) / (b[0] - prev[0]),
        m1 = (next[k] - a[k]) / (next[0] - a[0]);
      return a[k] + (b[k] - a[k]) * u * u * (3 - 2 * u) + span * u * (1 - u) * ((1 - u) * m0 - u * m1);
    };
    const w = sample(1),
      d = sample(2),
      c = sample(3);
    const row = [];
    for (let i = 0; i <= count; i++) {
      const angle = (2 * PI * i) / count - PI;
      const arc = angle - (ally ? 0.586 : 0.63) * sin(angle);
      // A soft corner at the jaw and a flatter plane at the temples keep
      // the cheek on a continuous surface in a three-quarter view.
      const x = w * sin(arc) * (1 + 0.057 * gauss(y - 0.054, 0.047) * abs(sin(arc))),
        lateral = abs(x),
        z = cos(arc);
      const forward = Math.max(0, z);
      const mask = (cx, cy, rx, ry) => gauss(lateral - cx, rx) * gauss(y - cy, ry);
      // Cheek pad, eye socket, brow ridge and hollow below the cheek.
      const cheek = mask(0.063, 0.114, 0.038, 0.023);
      const orbit = mask(0.051, 0.144, 0.03, 0.016);
      const brow = mask(0.05, 0.169, 0.049, 0.014);
      const hollow = mask(0.084, 0.079, 0.024, 0.026);
      const chinPad = mask(0.0, 0.02, 0.034, 0.013);
      const cheekFold = mask(0.043 - 0.47 * (y - 0.054), 0.077, 0.007, 0.023);
      // Form alae, columella and nostrils in the same skin as the nose.
      const bridge = mask(0, 0.128, 0.014, 0.037);
      const tip = mask(0.0, 0.102, 0.016, 0.014);
      const root = mask(0, 0.159, 0.02, 0.022);
      const wing = mask(0.016, 0.096, 0.009, 0.009);
      const ala = mask(0.025, 0.096, 0.004, 0.009);
      const nostril = mask(0.012, 0.092, 0.0055, 0.0028);
      const under = mask(0, 0.086, 0.022, 0.004);
      const nose =
        depth * (0.57 * bridge + 0.84 * tip + 0.18 * root + 0.345 * wing - 0.21 * nostril - 0.075 * ala);
      // The mouth corners tuck in, with a shallow bow on the upper lip.
      const width = female ? 0.033 : 0.038;
      const line = 0.0556 - 0.0014 * gauss(lateral - 0.017, 0.011) + 0.0007 * sin(x * 42);
      const corner = mask(width, line, 0.005, 0.005);
      const lips = gauss(lateral, width * 0.76);
      const upper = gauss(y - line - 0.0045 - 0.0014 * gauss(lateral - 0.009, 0.006), 0.005);
      const lower = gauss(y - line + 0.005, 0.0048);
      const fold = gauss(y - line, 0.0015);
      const bow = (female ? 1.14 : 1) * lips * (0.0069 * upper + 0.0076 * lower - 0.0018 * fold);
      const philtrum = mask(0.007, 0.075, 0.004, 0.012);
      const beneath = mask(0.0, 0.04, 0.021, 0.0055);
      const mouth = bow + 0.0017 * philtrum - 0.0031 * beneath - 0.0024 * corner;
      const contour =
        0.0063 * cheek -
        0.0049 * orbit +
        0.0049 * brow -
        0.0039 * hollow +
        0.0039 * chinPad -
        0.0021 * cheekFold;
      const ao =
        1 +
        forward *
          (0.036 * cheek -
            0.46 * orbit -
            0.13 * hollow -
            0.12 * cheekFold -
            0.36 * under -
            0.23 * ala -
            0.31 * nostril -
            0.17 * beneath -
            0.37 * corner -
            0.16 * lips * fold);
      row.push([x, y, c + d * z + forward * (contour + nose + mouth), ao]);
    }
    return row;
  });
  const pigment = female ? [...facial.slice(0, 3), -3.75] : facial;
  shape.sheet(h, tone, pigment, rows);
}

export function faceOf(shape, id, ally, face, hair = ink, female = false, profile) {
  const { cord, oval } = shape;
  const [jaw, wide, brow, depth, slant] = profile ?? features[id];
  const nc = ally ? 6 : 14;
  const ear = shade(face, 0.67);
  skull(shape, face, jaw, wide, depth, female, !!profile, ally);
  for (const s of sides) {
    const arc = (x, y, z, r, d) => [x * s, y, z, r, d];
    oval(h, ear, skin, 0.12 * s * wide, 0.116, -0.01, 0.018, 0.036, 0.02, nc);
    if (!ally) {
      oval(h, face, skin, 0.123 * s * wide, 0.125, -0.009, 0.019, 0.029, 0.01, nc);
      oval(h, shade(face, 0.47), skin, 0.137 * s * wide, 0.124, -0.006, 0.007, 0.015, 0.008, 6);
      const rim = [];
      for (let j = 0; j <= 10; j++) {
        const a = j * 0.527 - 1.94;
        rim.push(
          arc(
            0.139 * wide + 0.004 * sin(a),
            0.119 + 0.027 * cos(a),
            -0.009 + 0.017 * sin(a),
            0.0037 + 0.0008 * cos(a),
          ),
        );
      }
      cord(h, face, skin, rim, 5);
    }
    // A small common lid bone closes both eyes. Keep the brows separate.
    const eyeRise = female ? 0.0075 : 0.0064;
    const eye = 'eyes';
    const lidTop = [],
      lidBottom = [],
      rows = [[], [], []];
    const segments = ally ? 6 : 13;
    for (let i = 0; i <= segments; i++) {
      const k = i / segments,
        r = sin(k * PI);
      const x = 0.029 + 0.044 * k,
        y = 0.141 + (k - 0.5) * slant * 0.55;
      const z = 0.117 * Math.sqrt(1 - (x / (0.119 * wide)) ** 2) + 0.0022 + 0.0048 * r;
      lidTop.push(arc(x, y + eyeRise * r, z, 0.00031 + 0.00127 * r));
      lidBottom.push(arc(x, y - eyeRise * 0.74 * r, z, 0.00024 + 0.00089 * r));
      rows[0].push(arc(x, y - eyeRise * 0.72 * r, z, 0.78));
      rows[1].push(arc(x, y, z + 0.002 * r, 1));
      rows[2].push(arc(x, y + eyeRise * r, z, 0.36));
    }
    shape.sheet(eye, 0xddbfac, ocular, rows);
    if (!ally) {
      // Wrap the lids into the orbit, leaving a narrow crease below the brow.
      const lower = [],
        upper = [],
        fold = [];
      for (let i = 0; i <= segments; i++) {
        const [x, y, z] = lidTop[i],
          r = sin((i * PI) / segments);
        upper.push([x, y + 0.0046 * r, z - 0.0004 * r, 0.59]);
        fold.push([x, y + 0.009 * r, z - 0.006 * r, 0.28]);
        lower.push([x, lidBottom[i][1] - 0.008 * r, z - 0.006 * r, 0.62]);
      }
      const edge = (points) => points.map(([x, y, z]) => [x, y, z - 0.001, 0.57]);
      shape.sheet(h, face, skin, [edge(lidTop), upper, fold]);
      shape.sheet(h, face, skin, [lower, edge(lidBottom)]);
      const line = upper.map(([x, y, z], i) => [x, y, z, 0.00071 * sin((i * PI) / segments)]);
      cord(h, shade(face, 0.23), skin, line, 3);
      // Pick up a thin rim of light at the wet inner edge of the lid.
      cord(
        eye,
        shade(face, 1.14),
        skin,
        lidBottom.map(([x, y, z], i) => [x, y + 0.0006, z + 0.001, 0.00039 * sin((i * PI) / segments)]),
        3,
      );
    }
    cord(eye, shade(hair, 0.72), skin, lidTop, 4);
    cord(eye, shade(face, 0.53), skin, lidBottom, 4);
    const start = brow - 0.001 + (s > 0 ? 0.0008 : -0.0008);
    const ridge = [
      arc(0.016, start + 0.002, 0.132, 0.0007),
      arc(0.028, start + 0.003, 0.131, 0.0039),
      arc(0.044, start + slant, 0.127, 0.0046, female ? 0.0026 : 0.0042),
      arc(0.066, start + slant + 0.003, 0.114, 0.0039),
      arc(0.084, start + 0.009, 0.098, 0.0025),
      arc(0.094, start + 0.006, 0.082, 0.0001),
    ];
    cord(h, hair, hairFiber, ridge, 4);
    if (!ally)
      for (let i = 0; i < 19; i++) {
        const t = i / 19;
        const x = 0.018 + 0.065 * t,
          y = start + 0.0003 + slant * sin(2 * t) + 0.0017 * sin(i * 7.38),
          z = 0.135 - 0.031 * t * t - 0.004 * t;
        cord(
          h,
          hair,
          hairFiber,
          [arc(x, y, z, 0.00078), arc(x + 0.005 + 0.006 * t, y + 0.008 - 0.005 * t, z - 0.0055 * t, 0.00008)],
          3,
        );
      }
  }
}

function moustache(shape, color, length) {
  for (const s of sides) {
    shape.lock(
      h,
      color,
      [
        [0.003 * s, 0.078, 0.127, 0.006],
        [0.023 * s, 0.077, 0.128, 0.011],
        [0.047 * s, 0.061, 0.121, 0.011],
        [0.066 * s, 0.05, 0.111, 0.009],
        [0.08 * s, 0.046 - length, 0.104, 0.001],
      ],
      7,
    );
  }
}

export function beard(shape, color, depth, ally) {
  const { loft, cord } = shape;
  const n = ally ? 8 : 14;
  loft(
    h,
    color,
    hairFiber,
    [
      [-depth, 0.015, 0.023, 0.075],
      [-depth * 0.6, 0.061, 0.063, 0.068],
      [0.003, 0.089, 0.085, 0.049],
      [0.032, 0.093, 0.094, 0.031],
      [0.048, 0.087, 0.086, 0.027],
    ],
    n,
    0.06,
  );
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const k = i / 4;
      shape.lock(h, shade(color, 1 + 0.45 * sin(i * 2.3)), [
        [s * 0.108, 0.151 - k * 0.067, 0.012 + 0.077 * k, 0.01],
        [s * (0.106 - 0.019 * k), 0.086 - k * 0.047, 0.04 + 0.061 * k, 0.02],
        [s * (0.083 - 0.032 * k), 0.032 - k * 0.02, 0.075 + 0.042 * k, 0.028],
        [s * (0.039 - 0.02 * k), -0.039 - k * depth * 0.51, 0.097 + 0.017 * k, 0.001],
      ]);
    }
  }
  moustache(shape, color, depth * 0.42);
}

function hairCap(shape, color) {
  shape.loft(
    h,
    color,
    hairFiber,
    [
      [0.193, 0.125, 0.133, -0.011],
      [0.23, 0.133, 0.148, -0.015],
      [0.284, 0.123, 0.137, -0.022],
      [0.332, 0.079, 0.097, -0.028],
      [0.348, 0.002, 0.002, -0.031],
    ],
    18,
    0.025,
  );
  for (let i = -5; i <= 5; i++) {
    const a = 0.29 * i;
    shape.cord(h, shade(color, 1.12 + 0.26 * cos(i * 2.6)), hairFiber, [
      [0.118 * sin(a), 0.045 - 0.026 * cos(a) + 0.016 * sin(6.7 * a), -0.092 * cos(a) - 0.031, 0.003],
      [0.125 * sin(a), 0.155, -0.126 * cos(a) - 0.026, 0.034],
      [0.119 * sin(a), 0.223, -0.13 * cos(a) - 0.03, 0.043],
      [0.032 * sin(a), 0.324, -0.071, 0.016],
    ]);
  }
}

function curls(shape, hair, ally) {
  const { oval } = shape;
  for (let i = 0; i < 19; i++) {
    const a = (i * 2 * PI) / 19,
      x = sin(a),
      z = cos(a),
      d = 0.014 * cos(i * 5.8);
    const y = 0.193 + 0.055 * cos(a) + d;
    const color = shade(hair, 1 + 0.34 * sin(a * 7));
    oval(h, color, hairFiber, 0.123 * x, y, 0.136 * z - 0.012, 0.047, 0.054, 0.049, 7);
    oval(h, color, hairFiber, 0.091 * x, y + 0.087, 0.1 * z - 0.01, 0.047, 0.045, 0.042, 7);
    if (!ally) {
      const lock = [];
      for (let k = 0; k <= 7; k++) {
        const r = k * 0.84;
        lock.push([
          0.158 * x - 0.025 * cos(r) * z,
          y + 0.027 * sin(r),
          0.171 * z + 0.025 * cos(r) * x - 0.016,
          0.009 - 0.0006 * k,
        ]);
      }
      shape.lock(h, shade(color, 1.49), lock, 4);
    }
  }
}

function longHair(shape, hair, bob) {
  for (let i = -8; i <= 8; i++) {
    const a = i * 0.203,
      x = sin(a),
      z = -cos(a);
    const length = (bob ? 0.248 : 0.369) + 0.047 * cos(i * 5.17);
    const curl = bob ? 0 : 0.058 * sin(i * 4);
    shape.lock(
      'locks',
      shade(hair, 1 + 0.39 * cos(a * 5)),
      [
        [x * 0.089, 0.067, z * 0.1, 0.032],
        [x * 0.135, 0.001, z * 0.144, 0.036],
        [x * 0.136, -0.125, z * 0.142, 0.034],
        [x * 0.144 + curl, -0.21, z * 0.156, 0.026],
        [x * 0.162 + curl, -length, z * 0.196, 0.003],
      ],
      6,
    );
  }
  for (const s of sides) {
    for (let i = 0; i < 6; i++) {
      const a = i / 5;
      shape.lock(h, shade(hair, 1 + 0.33 * cos(i * 2.6)), [
        [0.011 * s, 0.33, 0.027, 0.014],
        [s * (0.04 + 0.051 * a), 0.304, 0.067, 0.033],
        [0.118 * s, 0.228, 0.081 - 0.049 * a, 0.028],
        [0.132 * s, 0.106, 0.078 - 0.051 * a, 0.015],
        [0.124 * s, 0.017 - 0.039 * a, 0.09 - 0.085 * a, 0.001],
      ]);
    }
  }
}

function twistedTurbans(shape, p, india) {
  const { cord, loft, oval } = shape;
  const color = p.hat;
  const depth = india ? 0.149 : 0.136;
  loft(
    h,
    india ? p.sash : color,
    silk,
    [
      [0.187, 0.13, 0.158, -0.02],
      [0.28, 0.166, 0.169, -0.02],
      [0.351, 0.146, 0.153, -0.014],
      [india ? 0.449 : 0.397, 0.079, 0.091, -0.018],
      [india ? 0.47 : 0.412, 0.002, 0.003, -0.017],
    ],
    20,
  );
  for (let layer = 0; layer < 6; layer++) {
    const loop = [],
      r = 0.161 + 0.014 * sin(layer * 0.84);
    for (let i = 0; i <= 24; i++) {
      const a = (i * 2 * PI) / 24;
      const y =
        0.215 + layer * 0.026 + 0.035 * cos(a + 0.78 * layer) * (india ? 1.5 : 1) + 0.015 * sin(2 * a);
      loop.push([r * sin(a), y, (r + depth - 0.13) * cos(a) - 0.014, 0.024 + 0.005 * cos(a * 3 + layer)]);
    }
    cord(h, shade(color, 0.69 + 0.065 * layer), silk, loop, 6);
  }
  if (india) {
    cord(h, p.trim, braid, [
      [-0.111, 0.325, 0.141, 0.006],
      [0.002, 0.3, 0.201, 0.008],
      [0.129, 0.26, 0.144, 0.007],
      [0.19, 0.258, 0.024, 0.004],
    ]);
    oval(h, p.sash, jewel, 0.064, 0.296, 0.19, 0.016, 0.021, 0.012, 7);
  } else {
    cord(h, color, silk, [
      [-0.105, 0.221, -0.133, 0.032],
      [-0.141, 0.148, -0.128, 0.027, 0.056],
      [-0.143, 0.031, -0.127, 0.032, 0.046],
      [-0.169, -0.122, -0.191, 0.014, 0.021],
    ]);
  }
}

function veil(shape, p) {
  const { loft, cord, sheet } = shape;
  const white = p.hat;
  loft(
    h,
    white,
    silk,
    [
      [0.18, 0.143, 0.154, -0.017],
      [0.235, 0.158, 0.174, -0.021],
      [0.313, 0.139, 0.148, -0.025],
      [0.368, 0.079, 0.111, -0.032],
      [0.379, 0.002, 0.002, -0.037],
    ],
    20,
    0.02,
  );
  const rows = [];
  for (let j = 0; j < 6; j++) {
    const d = j / 5,
      row = [];
    for (let k = -10; k <= 10; k++) {
      const a = k * 0.21;
      const r = 0.154 + 0.101 * d * d + 0.016 * sin(k * 4 + 0.4 * j);
      row.push([r * sin(a), 0.245 - 0.497 * d + 0.024 * cos(a * 5) * d, -r * cos(a) - 0.049 * d]);
    }
    rows.push(row);
  }
  sheet(h, white, silk, rows);
  for (const s of sides)
    cord(
      h,
      p.trim,
      braid,
      rows.map((row) => [...row[s < 0 ? 0 : 20], 0.009]),
      5,
    );
  cord(
    h,
    p.sash,
    braid,
    [
      [-0.158, 0.226, 0.017, 0.009],
      [-0.121, 0.229, 0.111, 0.008],
      [0, 0.222, 0.165, 0.008],
      [0.121, 0.229, 0.111, 0.008],
      [0.158, 0.226, 0.017, 0.008],
    ],
    6,
  );
}

function braids(shape, p, ally) {
  const { cord, oval } = shape;
  const hair = p.hair;
  const rows = ally ? 9 : 15;
  for (let i = 0; i < rows; i++) {
    const a = (i / (rows - 1)) * 2 - 1;
    const braid = [];
    for (let j = 0; j <= 12; j++) {
      const phase = (j / 12) * PI * 1.16 - 0.29;
      const l = Math.sqrt(1 - 0.74 * a * a);
      braid.push([
        0.12 * a + 0.009 * cos(j * PI + i),
        0.216 + 0.149 * l * sin(phase),
        -0.023 + 0.168 * l * cos(phase),
        0.013 + 0.004 * cos(j * 2 + i),
      ]);
    }
    cord(h, shade(hair, 1 + 0.38 * sin(i * 5)), hairFiber, braid, 5);
  }
  for (let i = -6; i <= 6; i++) {
    const a = 0.226 * i,
      x = sin(a),
      z = -cos(a);
    const roll = [0, 0.072, 0.127, 0.209, 0.271].map((d, j) => [
      0.131 * x + 0.013 * sin(i + 3 * j),
      -d,
      0.139 * z + 0.018 * sin(j * 4 + i),
      0.021 - 0.0025 * j,
    ]);
    shape.lock('locks', hair, roll, 6);
    oval('locks', p.trim, gold, roll[3][0], -0.212, roll[3][2], 0.014, 0.02, 0.014, 6);
  }
  for (const s of sides) oval(h, p.trim, gold, 0.136 * s, 0.077, 0.003, 0.012, 0.025, 0.017, 8);
}

export function regionalPortrait(shape, id, p, ally) {
  const { cord, loft, oval } = shape;
  const hair = p.hair;
  if (id !== 'gb-hastings') hairCap(shape, hair);
  switch (id) {
    case 'tn-carthage':
      curls(shape, hair, ally);
      beard(shape, hair, 0.074, ally);
      break;
    case 'fr-alesia':
      longHair(shape, hair, false);
      moustache(shape, hair, 0.109);
      break;
    case 'gb-hastings':
      veil(shape, p);
      break;
    case 'iq-mongols':
      twistedTurbans(shape, p, false);
      beard(shape, hair, 0.14, ally);
      break;
    case 'jp-bunei':
      // The folded silhouette of a samurai eboshi narrows at the crown.
      loft(
        h,
        ink,
        silk,
        [
          [0.192, 0.136, 0.157, -0.016],
          [0.232, 0.141, 0.161, -0.017],
          [0.312, 0.127, 0.138, -0.026],
          [0.402, 0.112, 0.093, -0.061],
          [0.469, 0.078, 0.061, -0.109],
          [0.449, 0.073, 0.064, -0.147],
          [0.388, 0.059, 0.028, -0.207],
          [0.355, 0.003, 0.003, -0.21],
        ],
        18,
        0.023,
      );
      loft(
        h,
        0x332739,
        braid,
        [
          [0.211, 0.143, 0.166, -0.014],
          [0.235, 0.144, 0.167, -0.014],
        ],
        18,
      );
      for (const s of sides)
        cord(h, 0x352735, silk, [
          [0.132 * s, 0.215, 0.027, 0.014],
          [0.119 * s, 0.072, 0.025, 0.01],
          [0.088 * s, 0.008, 0.051, 0.009],
          [0, -0.008, 0.048, 0.006],
        ]);
      break;
    case 'tr-istanbul':
      beard(shape, hair, 0.086, ally);
      loft(
        h,
        p.hat,
        silk,
        [
          [0.185, 0.142, 0.164, -0.017],
          [0.224, 0.159, 0.165, -0.019],
          [0.316, 0.154, 0.17, -0.027],
          [0.378, 0.134, 0.15, -0.057],
          [0.396, 0.077, 0.106, -0.062],
          [0.401, 0.002, 0.002, -0.069],
        ],
        18,
        0.042,
      );
      loft(
        h,
        shade(p.hat, 0.58),
        braid,
        [
          [0.184, 0.15, 0.178, -0.017],
          [0.209, 0.16, 0.181, -0.015],
          [0.239, 0.159, 0.169, -0.019],
        ],
        21,
      );
      break;
    case 'in-panipat':
      twistedTurbans(shape, p, true);
      moustache(shape, hair, 0.013);
      break;
    case 'pe-cajamarca':
      longHair(shape, hair, true);
      for (let i = 0; i < 3; i++)
        loft(
          h,
          i === 1 ? p.hat : p.trim,
          i === 1 ? brocade : braid,
          [
            [0.186 + i * 0.026, 0.179, 0.184, -0.019],
            [0.212 + i * 0.026, 0.18, 0.187, -0.019],
          ],
          24,
        );
      for (const s of sides) oval(h, p.trim, gold, 0.14 * s, 0.067, 0.03, 0.012, 0.022, 0.021, 8);
      break;
    case 'et-adwa':
      braids(shape, p, ally);
      break;
  }
}

// A continuous swept hairline rises at the temple and wraps the nape.
// Thinner, slightly offset locks carry highlights from the scalp into the tie.
export function tiedHair(shape, hair, trim, cloth, ally) {
  const { cord, lock, oval, sheet } = shape;
  function flow(a) {
    const x = sin(a),
      z = cos(a);
    const brow = Math.max(0, z),
      back = Math.max(0, -z);
    const height =
      0.128 +
      0.109 * brow -
      0.076 * back +
      0.006 * sin(a * 4) -
      0.009 * sin(a * 2) -
      0.009 * cos(a * 6) * brow;
    return [
      [0.119 * x, height, 0.122 * z - 0.006],
      [0.13 * x, 0.188 + 0.064 * brow - 0.078 * back, 0.139 * z - 0.011],
      [0.127 * x, 0.258 + 0.022 * brow - 0.048 * back, 0.139 * z - 0.015],
      [0.103 * x, 0.299 + 0.009 * brow - 0.019 * back, 0.12 * z - 0.031],
      [0.073 * x, 0.33, 0.086 * z - 0.053],
      [0.033 * x, 0.348, 0.039 * z - 0.091],
      [0.005 * x, 0.35, 0.006 * z - 0.108],
    ];
  }
  const rings = [[], [], [], [], [], [], []],
    density = ally ? 18 : 32;
  for (let i = 0; i <= density; i++) {
    const rows = flow(PI * ((2 * i) / density - 1));
    rows.forEach((p, j) => rings[j].push([...p, j === 0 ? 0.49 : 0.86]));
  }
  sheet(h, hair, hairFiber, rings);
  const n = ally ? 17 : 42;
  for (let i = 0; i < n; i++) {
    const a = (2 * PI * i) / n;
    const f = 0.77 + 0.22 * sin(i * 15.31);
    const path = flow(a).map(([x, y, z], j) => [
      x + 0.004 * sin(i * 7.1 + j) + 0.015 * sin(j * 0.78) * cos(a),
      y + (j === 0 ? -0.001 * (1 + sin(i * 1.1)) : 0.003 * sin(i * 4.91 + j)),
      z + 0.002 * cos(i * 7.1 + j) - 0.015 * sin(j * 0.78) * sin(a),
      [0.00015, 0.007, 0.011, 0.011, 0.009, 0.007, 0.002][j] * f,
    ]);
    lock(h, shade(hair, 1.24 + 0.54 * sin(i * 8.4)), path, ally ? 4 : 5);
    if (!ally) {
      cord(
        h,
        shade(hair, 1.8 + 0.91 * sin(i * 21.3)),
        hairFiber,
        path.map(([x, y, z, r], j) => [
          x + sin(a) * r,
          y + r * (j / 6),
          z + cos(a) * r,
          j === 0 ? 0.0001 : 0.0013,
        ]),
        3,
      );
    }
  }
  // Fine, uneven hairs break the scalp outline without moving the temple
  // locks into the eyes. The roots sit on the same profile as the cap.
  if (!ally) {
    for (let j = -14; j <= 14; j++) {
      const a = j * 0.075 + 0.019 * sin(j * 8.13);
      const [root, mid, end] = flow(a);
      const x = sin(a),
        z = cos(a);
      const length = 0.004 + 0.005 * cos(j * 4.31);
      const tip = [0.119 * x + 0.007 * sin(2.21 * j), root[1] - length, 0.127 * z - 0.003, 0.00009];
      cord(
        h,
        shade(hair, 1.5 + 0.63 * sin(4.6 * j)),
        hairFiber,
        [
          tip,
          [root[0] + 0.001 * x, root[1] + 0.002, 0.128 * z - 0.005, 0.00065],
          [mid[0] + 0.004 * x, mid[1], mid[2] + 0.007 * z, 0.0018],
          [...end, 0.0004],
        ],
        3,
      );
    }
  }
  // A few loose strands at the temples and behind the ears.
  for (const s of sides)
    for (let i = 0; i < (ally ? 2 : 6); i++) {
      const w = (i + 1) / 6;
      const d = (s < 0 ? 0.004 : 0) + 0.016 * sin(4.4 * i + 1.21 * s);
      lock(
        h,
        shade(hair, 1 + 0.87 * w),
        [
          [s * 0.038, 0.327, -0.038, 0.009],
          [s * (0.052 + 0.032 * w), 0.302, 0.078, 0.012],
          [s * (0.072 + 0.024 * w), 0.251, 0.119 - w * 0.025, 0.009],
          [s * (0.077 + 0.034 * w), 0.204 - d, 0.115 - 0.024 * w, 0.005],
          [s * (0.079 + 0.039 * w + 0.006 * sin(i * 3.7)), 0.166 - 0.05 * w - d, 0.112 - 0.048 * w, 0.0022],
          [s * (0.086 + 0.034 * w + 0.007 * sin(i * 4.3)), 0.141 - 0.069 * w - d, 0.1 - 0.057 * w, 0.0002],
        ],
        4,
      );
      if (!ally)
        lock(
          h,
          hair,
          [
            [s * (0.11 - 0.058 * w), 0.182, -0.102 - w * 0.038, 0.007],
            [s * (0.099 - 0.053 * w), 0.101, -0.103 - w * 0.021, 0.009],
            [s * (0.077 - 0.047 * w), 0.064 - 0.024 * w, -0.084 - w * 0.011, 0.004],
            [s * (0.043 - 0.038 * w), 0.023 - 0.013 * w, -0.102, 0.0002],
          ],
          4,
        );
    }
  oval(h, hair, hairFiber, 0, 0.348, -0.097, 0.055, 0.042, 0.071, 14, 6);
  for (let j = 0; j < 4; j++) {
    cord(
      h,
      j === 2 ? trim : cloth,
      j === 2 ? gold : braid,
      [
        [0, 0.339 + j * 0.006, -0.112 - j * 0.009, 0.053 - j * 0.004],
        [0, 0.345 + j * 0.006, -0.124 - j * 0.009, 0.054 - j * 0.004],
      ],
      12,
    );
  }
  const strands = ally ? 7 : 19;
  for (let i = 0; i < strands; i++) {
    const a = (2 * PI * i) / strands,
      x = sin(a),
      z = cos(a);
    const w = 0.8 + 0.24 * sin(4.38 * i),
      offset = 0.05 * sin(i * 4.3);
    lock(
      'queue',
      shade(hair, 1.45 + 0.7 * sin(i * 3.91)),
      [
        [0.021 * x, 0.003, 0.007 * z, 0.013],
        [0.043 * x, 0.019 + 0.031 * z, -0.052, 0.019 * w],
        [0.054 * x, -0.008 + 0.043 * z, -0.107, 0.024 * w],
        [0.063 * x, -0.094, -0.142 - 0.043 * z, 0.021 * w],
        [0.054 * x + 0.028, -0.219, -0.16 - 0.042 * z, 0.018 * w],
        [0.072 * x + 0.038, -0.299 + offset * 0.62, -0.196 - 0.052 * z, 0.011 * w],
        [0.083 * x + 0.017, -0.368 + offset, -0.234 - 0.057 * z, 0.0007],
      ],
      ally ? 4 : 5,
    );
  }
}
