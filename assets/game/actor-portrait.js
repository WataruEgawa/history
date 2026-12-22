// Facial profiles and dress details are individual design choices for the
// unnamed cast. They are not intended to represent historical likenesses.
import { skin, silk, gold, braid, brocade, jewel } from './actor-forms.js';
import { Color } from './three.js';

const { sin, cos, PI, abs, exp } = Math;
const sides = [-1, 1];
const h = 'head',
  ink = 0x120d12;
const shade = (c, v) => new Color(c).multiplyScalar(v).getHex();

// Jaw breadth, cranial width, brow height, nose depth and brow inclination.
const features = {
  'jp-honnoji': [1, 1, 0.159, 0.031, 0.008],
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

// Sculpt the cheekbones, nasal bridge, orbits and corners of the mouth
// into the profile itself. Concentrate rings near the front of the face.
function skull(shape, tone, profile, n) {
  const gaussian = (d, r) => exp(-(d * d) / (r * r));
  const rows = profile.map(([y, w, d, c = 0, , light = 1]) => {
    const row = [];
    for (let i = 0; i <= n; i++) {
      const angle = (2 * PI * i) / n - PI;
      const a = angle - 0.42 * sin(angle);
      const x = w * sin(a),
        lateral = abs(x),
        front = Math.max(0, cos(a));
      const orbit = gaussian(lateral - 0.052, 0.026) * gaussian(y - 0.144, 0.018);
      const cheek = gaussian(lateral - 0.063, 0.034) * gaussian(y - 0.113, 0.024);
      const brow = gaussian(lateral - 0.052, 0.047) * gaussian(y - 0.17, 0.012);
      const bridge = gaussian(lateral, 0.017) * gaussian(y - 0.137, 0.036);
      const groove = gaussian(lateral - 0.036, 0.013) * gaussian(y - 0.074, 0.022);
      const lip = gaussian(lateral, 0.021) * gaussian(y - 0.055, 0.018);
      const z =
        c +
        d * cos(a) +
        front *
          (0.007 * cheek - 0.004 * orbit + 0.005 * brow + 0.011 * bridge - 0.004 * groove + 0.002 * lip);
      const ao = light * (1 + front * (0.05 * cheek - 0.23 * orbit - 0.11 * groove - 0.06 * lip));
      row.push([x, y, z, ao]);
    }
    return row;
  });
  shape.sheet(h, tone, skin, rows);
}

export function faceOf(shape, id, ally, face, hair = ink, female = false, profile) {
  const { loft, cord, oval } = shape;
  const [jaw, wide, brow, depth, slant] = profile ?? features[id];
  const count = profile ? 16 : ally ? 20 : 32;
  const nc = ally ? 6 : 10;
  const ear = shade(face, 0.67);
  const lip = new Color(face).lerp(new Color(0x713129), female ? 0.52 : 0.38).getHex();
  const forehead = wide * (ally ? 1.018 : 1),
    chin = jaw * (ally ? 0.984 : 1);
  skull(
    shape,
    face,
    [
      [-0.001, 0.031 * chin, 0.05, 0.049, 0, 0.45],
      [0.011, 0.056 * chin, 0.088, 0.033, 0, 0.92],
      [0.032, 0.079 * chin, 0.096, 0.026],
      [0.059, 0.092 * chin, 0.109, 0.012, 0, 0.97],
      [0.084, 0.102 * chin, 0.114, 0.006, 0, 0.94],
      [0.105, 0.111 * wide, 0.123, 0.003, 0, 1.05],
      [0.125, 0.118 * wide, 0.119, 0.006],
      [0.137, 0.119 * wide, 0.115, 0.006, 0, 0.83],
      [0.143, 0.119 * wide, 0.116, 0.006, 0, 0.78],
      [0.157, 0.118 * wide, 0.119, 0.004, 0, 0.76],
      [0.172, 0.119 * forehead, 0.129, 0.002, 0, 0.99],
      [0.191, 0.122 * forehead, 0.129, 0.001],
      [0.222, 0.121 * forehead, 0.128, -0.005, 0, 0.91],
      [0.262, 0.111, 0.116, -0.012],
      [0.298, 0.078, 0.085, -0.017],
      [0.316, 0.002, 0.002, -0.016],
    ],
    count,
  );
  loft(
    h,
    face,
    skin,
    [
      [0.087, 0.008, 0.011, 0.122, 0, 0.54],
      [0.094, 0.022, 0.018, 0.13, 0, 0.73],
      [0.102, 0.016, depth, 0.13],
      [0.112, 0.013, 0.026, 0.129],
      [0.141, 0.011, 0.013, 0.124],
      [0.175, 0.009, 0.008, 0.124],
      [0.189, 0.006, 0.002, 0.126],
    ],
    nc,
  );
  const mouth = female ? 0.034 : 0.039;
  cord(
    h,
    shade(lip, 0.35),
    skin,
    [
      [-mouth, 0.056, 0.111, 0.0002],
      [-0.018, 0.057, 0.121, 0.0016],
      [0, 0.056, 0.126, 0.0023],
      [0.018, 0.057, 0.121, 0.0016],
      [mouth, 0.056, 0.111, 0.0002],
    ],
    5,
  );
  cord(
    h,
    lip,
    skin,
    [
      [-0.027, 0.055, 0.116, 0.0001],
      [0, 0.051, 0.125, 0.005],
      [0.027, 0.055, 0.116, 0.0001],
    ],
    5,
  );
  for (const s of sides) {
    const arc = (x, y, z, r, d) => [x * s, y, z, r, d];
    oval(h, ear, skin, 0.12 * s * wide, 0.116, -0.01, 0.018, 0.036, 0.02, nc);
    oval(h, face, skin, 0.015 * s, 0.096, 0.133, 0.01, 0.007, 0.011, 6, 3);
    oval(h, shade(face, 0.26), skin, 0.012 * s, 0.093, 0.145, 0.005, 0.002, 0.002, 5, 3);
    if (!ally) {
      oval(h, face, skin, 0.123 * s * wide, 0.125, -0.009, 0.019, 0.029, 0.01, nc);
      oval(h, shade(face, 0.47), skin, 0.137 * s * wide, 0.124, -0.006, 0.007, 0.015, 0.008, 6);

      cord(h, lip, skin, [
        arc(0, 0.06, 0.124, 0.001),
        arc(0.009, 0.062, 0.124, 0.003),
        arc(0.029, 0.059, 0.117, 0.0003),
      ]);
    }
    // A small common lid bone closes both eyes. Keep the brows separate.
    const eyeRise = female ? 0.009 : 0.007;
    const eye = 'eyes';
    const irisZ = 0.121 + (wide - 1) * 0.016;
    const lidTop = [],
      lidBottom = [],
      rows = [[], [], []];
    const segments = ally ? 6 : 10;
    for (let i = 0; i <= segments; i++) {
      const k = i / segments,
        r = sin(k * PI);
      const x = 0.025 + 0.051 * k,
        y = 0.141 + (k - 0.5) * slant * 0.48;
      const z = irisZ + 0.005 - 0.021 * k + 0.0045 * r;
      lidTop.push(arc(x, y + eyeRise * r, z, 0.0006 + 0.0014 * r));
      lidBottom.push(arc(x, y - eyeRise * 0.74 * r, z, 0.0005 + 0.0011 * r));
      rows[0].push(arc(x, y - eyeRise * 0.72 * r, z, 0.78));
      rows[1].push(arc(x, y, z + 0.002 * r, 1));
      rows[2].push(arc(x, y + eyeRise * r, z, 0.71));
    }
    shape.sheet(eye, 0xd4b392, skin, rows);
    oval(eye, 0x41281d, skin, 0.049 * s, 0.141, irisZ + 0.002, 0.0085, 0.0079, 0.0036, 7, 3);
    oval(eye, 0x120f11, skin, 0.049 * s, 0.141, irisZ + 0.005, 0.005, 0.0056, 0.002, 6, 3);
    if (!ally) oval(eye, 0xf6e3ca, jewel, 0.049 * s - 0.002, 0.144, irisZ + 0.006, 0.0016, 0.0015, 0.001, 5);
    cord(eye, shade(hair, 0.72), skin, lidTop, 4);
    cord(eye, shade(face, 0.53), skin, lidBottom, 4);
    if (!ally) {
      cord(
        h,
        shade(face, 0.77),
        skin,
        [arc(0.03, 0.131, 0.12, 0.0001), arc(0.053, 0.131, 0.113, 0.001), arc(0.079, 0.134, 0.097, 0.0001)],
        4,
      );
      cord(
        h,
        shade(face, 0.73),
        skin,
        [arc(0.025, 0.15, 0.124, 0.0001), arc(0.047, 0.152, 0.119, 0.0014), arc(0.079, 0.15, 0.095, 0.0001)],
        4,
      );
    }
    cord(
      h,
      hair,
      silk,
      [
        arc(0.019, brow + 0.002, 0.134, 0.0025),
        arc(0.043, brow + slant, 0.13, 0.0059, female ? 0.004 : 0.005),
        arc(0.069, brow + slant + 0.003, 0.114, 0.005),
        arc(0.094, brow + 0.011, 0.084, 0.0002),
      ],
      5,
    );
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
    silk,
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
    silk,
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
    shape.cord(h, shade(color, 1.12 + 0.26 * cos(i * 2.6)), silk, [
      [0.118 * sin(a), 0.063 - 0.021 * cos(a), -0.105 * cos(a) - 0.031, 0.018],
      [0.125 * sin(a), 0.155, -0.126 * cos(a) - 0.026, 0.034],
      [0.119 * sin(a), 0.223, -0.13 * cos(a) - 0.03, 0.043],
      [0.032 * sin(a), 0.324, -0.071, 0.016],
    ]);
  }
}

function curls(shape, hair, ally) {
  const { oval, cord } = shape;
  for (let i = 0; i < 19; i++) {
    const a = (i * 2 * PI) / 19,
      x = sin(a),
      z = cos(a),
      d = 0.014 * cos(i * 5.8);
    const y = 0.193 + 0.055 * cos(a) + d;
    const color = shade(hair, 1 + 0.34 * sin(a * 7));
    oval(h, color, silk, 0.123 * x, y, 0.136 * z - 0.012, 0.047, 0.054, 0.049, 7);
    oval(h, color, silk, 0.091 * x, y + 0.087, 0.1 * z - 0.01, 0.047, 0.045, 0.042, 7);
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
  const { cord } = shape;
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
    cord(h, shade(hair, 1 + 0.38 * sin(i * 5)), silk, braid, 5);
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
