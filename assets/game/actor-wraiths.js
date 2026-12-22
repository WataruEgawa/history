// Supernatural antagonists. Their shapes, materials and light are inventions,
// distinct from the eyewitnesses and from any historical community.
import { silk, scales, lacquer, leather, gold, flame } from './actor-forms.js';

const { sin, cos, PI } = Math;
const head = 'head',
  chest = 'chest';
const ivory = 0xf5dfb6,
  ink = 0x110f1d;

// Trim, sash, secondary plates, main shell and interior glow.
export const wraiths = {
  'jp-honnoji': [0xeaa44e, 0x93121a, 0x9c2113, 0x302030, 0xff4a0a],
  'gr-marathon': [0xe0b055, 0x123a52, 0x8e4a25, 0x664129, 0x22cfff],
  'mx-fall': [0xf6ae48, 0x0a7e72, 0x193e3b, 0x101729, 0x1effb6],
  'tn-carthage': [0xd0ae83, 0x63244b, 0x664050, 0x302736, 0xff781e],
  'fr-alesia': [0xc58e47, 0x36491e, 0x765032, 0x332420, 0xbaf736],
  'gb-hastings': [0xbbccda, 0x346da1, 0x526789, 0x16263f, 0x5fc4ff],
  'iq-mongols': [0xeaac45, 0x7a2128, 0x21598c, 0x13294c, 0x21e1fa],
  'jp-bunei': [0x6bc9a6, 0x075054, 0x006d73, 0x0c293b, 0x4cffe0],
  'tr-istanbul': [0xe9bd67, 0x631849, 0x5e3372, 0x201637, 0xff579c],
  'in-panipat': [0xfcd464, 0xd84216, 0x921f1c, 0x4e1522, 0xffac1f],
  'pe-cajamarca': [0xd2ddea, 0x79412d, 0x63728c, 0x303242, 0x51b1ff],
  'et-adwa': [0x9d614a, 0x512729, 0x42282c, 0x1b1621, 0xff4603],
};

function sunDisk(shape, trim, fire, points, inner, outer) {
  for (let i = 0; i < points; i++) {
    const a = (2 * PI * i) / points;
    const at = (r, k, w) => [r * sin(a + k), r * cos(a + k), 0, w];
    const step = 2.63 / points;
    shape.cord('halo', trim, gold, [at(inner, -step, 0.011), at(inner, 0, 0.024), at(inner, step, 0.011)], 6);
    shape.cord('halo', fire, flame, [at(inner, 0, 0.011), at(i % 2 ? inner + 0.092 : outer, 0, 0.001)]);
  }
}

function rack(shape, s, wood, fire) {
  const points = [
    [0.09, 0.26, 0, 0.062],
    [0.162, 0.406, 0.01, 0.055],
    [0.33, 0.444, -0.01, 0.044],
    [0.46, 0.523, -0.079, 0.032],
    [0.482, 0.713, -0.135, 0.024],
    [0.438, 0.843, -0.147, 0.002],
  ];
  const place = ([x, y, z, r]) => [s * x, y, z, r];
  shape.cord(head, wood, leather, points.map(place), 7);
  for (let i = 1; i < 5; i++) {
    const [x, y, z] = points[i];
    const sign = i % 2 ? 1 : -1;
    shape.cord(
      head,
      wood,
      leather,
      [
        [x, y, z, 0.029],
        [x - sign * 0.075, y + 0.093, z + 0.033, 0.02],
        [x - sign * 0.11, y + 0.227, z + 0.071, 0.003],
      ].map(place),
      6,
    );
    shape.oval(head, fire, flame, x * s, y, z + 0.029, 0.011, 0.016, 0.009, 5);
  }
  for (let i = 0; i < 4; i++) {
    const x = 0.072 + i * 0.071,
      y = 0.35 + 0.07 * sin(i * 3);
    shape.cord(
      chest,
      wood,
      leather,
      [
        [s * x, 0.42, -0.076, 0.057],
        [s * (x + 0.083), 0.69, -0.094, 0.071],
        [s * (x + 0.273), 0.81 + y * 0.28, -0.091, 0.041],
        [s * (x + 0.36), 0.98 + y * 0.26, -0.082, 0.001],
      ],
      6,
    );
    shape.cord(chest, 0x586030, silk, [
      [s * x, 0.692, -0.071, 0.01],
      [s * (x + 0.157), 0.806, -0.038, 0.027],
      [s * (x + 0.206), 0.881, 0.005, 0.001],
    ]);
  }
}

function wing(shape, s, trim, shell, sash, fire) {
  const bone = 'wing' + s;
  const p = (x, y, z, r) => [s * x, y, z, r];
  const wrist = p(0.466, 0.511, 0.092, 0.057);
  const arm = [
    p(0, 0, 0, 0.084),
    p(0.227, 0.208, 0.013, 0.06),
    wrist,
    p(0.684, 0.601, 0.024, 0.013),
    p(0.771, 0.55, 0.021, 0.001),
  ];
  shape.cord(bone, trim, gold, arm, 8);
  const span = [];
  for (let i = 0; i <= 18; i++) {
    const f = i / 18,
      k = sin(f * 3 * PI);
    const x = 0.128 + 0.773 * f,
      y = -0.36 + 0.61 * f + 0.115 * k * k;
    const path = [
      wrist,
      p(0.381 + 0.374 * f, 0.227 + 0.204 * f, -0.065 - 0.041 * k * k, 0.026),
      p(x, y, -0.216 - 0.031 * k * k, 0.008),
    ];
    if (i % 6 === 0) {
      shape.cord(bone, trim, gold, path, 6);
      shape.cord(bone, fire, flame, [p(x, y, -0.216, 0.011), p(x + 0.01, y - 0.066, -0.23, 0.001)]);
    }
    span.push(path.map(([x, y, z], j) => [x, y, z, 0.78 + 0.06 * j + 0.18 * k * k]));
  }
  shape.sheet(bone, sash, scales, span);
  shape.sheet(bone, shell, leather, [
    [arm[0].slice(0, 3), arm[1].slice(0, 3), wrist.slice(0, 3)],
    span[0].slice().reverse(),
  ]);
}

function spiral(shape, s, trim, shell, fire) {
  const arc = [];
  for (let i = 0; i <= 31; i++) {
    const a = i * 0.218 - 1.27,
      r = 0.234 - 0.0049 * i;
    const x = s * (0.302 + sin(a) * r);
    const y = 0.294 + cos(a) * r;
    const z = 0.046 + 0.0029 * i;
    const w = 0.068 - 0.00194 * i;
    arc.push([x, y, z, w]);
    if (i % 2) shape.oval(head, shell, scales, x, y, z + w * 0.63, w * 0.54, w * 0.54, w * 0.51, 7);
  }
  shape.cord(head, trim, gold, arc, 8);
  const last = arc.at(-1);
  shape.oval(head, fire, flame, last[0], last[1], last[2], 0.019, 0.019, 0.018, 7);
}

function fins(shape, s, trim, shell, fire) {
  const bone = 'wing' + s;
  const paths = [];
  for (let i = 0; i <= 8; i++) {
    const a = 0.374 + (1.73 * i) / 8;
    const x = s * (0.12 + 0.594 * sin(a)),
      y = 0.241 + 0.66 * cos(a);
    const path = [
      [s * 0.099, 0.178 - 0.039 * i, 0.041, 0.029],
      [x * 0.63, y * 0.63, 0.096, 0.017],
      [x, y, -0.115, 0.001],
    ];
    shape.cord(bone, trim, scales, path, 6);
    shape.cord(bone, fire, flame, [
      [x * 0.63, y * 0.63, 0.109, 0.005],
      [x, y, -0.113, 0.001],
    ]);
    paths.push(path.map(([u, v, w]) => [u, v, w]));
  }
  shape.sheet(bone, shell, scales, paths);
  for (let i = 0; i < 3; i++) {
    const x = s * (0.114 + i * 0.044);
    shape.cord(
      head,
      trim,
      scales,
      [
        [x * 0.78, 0.219, 0.007, 0.039],
        [x * 1.08, 0.334, -0.026, 0.035],
        [x * 1.49, 0.509 - i * 0.088, -0.14, 0.001],
      ],
      7,
    );
  }
}

function crags(shape, s, trim, shell, fire, snow) {
  for (let i = 0; i < 4; i++) {
    const x = 0.078 + i * 0.112,
      d = 0.085 + 0.029 * sin(i * 4);
    const top = 1.33 + 0.193 * cos(i * 1.16) + 0.091 * sin(i * 4);
    const profile = [
      [0.586, d * 1.18, d, -0.191, s * x],
      [0.858, d * 1.26, d * 1.26, -0.174, s * x * 1.31],
      [top - 0.21, d, d, -0.168, s * x * 1.47],
      [top - 0.093, d * 0.74, d * 0.82, -0.17, s * x * 1.57],
      [top, 0.005, 0.004, -0.18, s * x * 1.71],
    ];
    shape.loft(chest, shell, lacquer, profile, 5);
    if (snow)
      shape.loft(
        chest,
        0xe7dfcc,
        silk,
        profile.slice(-3).map(([y, w, d, z, x]) => [y + 0.019, w + 0.004, d + 0.009, z, x]),
        5,
      );
    shape.cord(chest, fire, flame, [
      [s * x * 1.26, 0.73, -0.064, 0.014],
      [s * x * 1.5, 0.91, -0.051, 0.009],
      [s * x * 1.42, top - 0.157, -0.064, 0.008],
      [s * x * 1.61, top - 0.05, -0.117, 0.001],
    ]);
  }
  for (let i = 0; i < 4; i++) {
    const x = s * (0.081 + i * 0.043);
    shape.cord(chest, snow ? ivory : fire, snow ? silk : flame, [
      [x, 0.59, 0.191, 0.017],
      [x * 1.31, 0.463, 0.163, 0.014],
      [x * 1.18, 0.344, 0.168, 0.009],
      [x, 0.261, 0.152, 0.001],
    ]);
  }
}

export function regalia(shape, id) {
  const [trim, sash, suit, shell, fire] = wraiths[id];
  const { cord, oval, loft } = shape;
  if (id === 'jp-honnoji') sunDisk(shape, trim, fire, 12, 0.521, 0.757);
  if (id === 'gr-marathon') sunDisk(shape, trim, fire, 15, 0.475, 0.604);
  if (id === 'in-panipat') sunDisk(shape, trim, fire, 24, 0.563, 0.868);
  if (id === 'tr-istanbul') sunDisk(shape, trim, fire, 8, 0.382, 0.458);
  if (id === 'jp-bunei')
    for (let i = 0; i < 5; i++) {
      const d = 0.209 - 0.086 * i;
      cord(
        head,
        sash,
        scales,
        [
          [0, 0.243, d - 0.114, 0.063],
          [0, 0.395, d - 0.113, 0.054],
          [0, 0.671 - i * 0.073, d - 0.161, 0.001],
        ],
        6,
      );
    }
  if (id === 'tn-carthage' || id === 'iq-mongols' || id === 'in-panipat') {
    loft(
      head,
      suit,
      scales,
      [
        [0.236, 0.151, 0.172, -0.021],
        [0.318, 0.146, 0.145, -0.034],
        [0.394, 0.07, 0.091, -0.033],
        [0.413, 0.01, 0.013, -0.029],
      ],
      12,
    );
    oval(head, trim, gold, 0, 0.309, 0.136, 0.071, 0.068, 0.024, 10);
    oval(head, fire, flame, 0, 0.309, 0.156, 0.039, 0.039, 0.008, 10);
  }
  for (const s of [-1, 1]) {
    const x = (v) => s * v;
    switch (id) {
      case 'jp-honnoji':
        for (let i = 0; i < 5; i++) {
          const u = 0.214 + i * 0.047;
          cord(
            chest,
            i % 2 ? suit : sash,
            scales,
            [
              [x(0.123), 0.447, -0.16, 0.072],
              [x(u), 0.748, -0.214, 0.09],
              [x(u + 0.17), 1.04, -0.341, 0.05],
              [x(u + 0.115), 1.337 - i * 0.092, -0.44, 0.002],
            ],
            7,
          );
          cord(chest, fire, flame, [
            [x(u), 0.848, -0.146, 0.016],
            [x(u + 0.139), 1.039, -0.274, 0.014],
            [x(u + 0.115), 1.344 - i * 0.092, -0.43, 0.002],
          ]);
        }
        break;
      case 'gr-marathon':
        for (let j = 0; j < 3; j++) {
          const r = 0.123 + j * 0.072;
          cord(
            chest,
            trim,
            gold,
            [
              [0, 0.425 + j * 0.061, 0.198, 0.012],
              [x(r), 0.43 + j * 0.053, 0.186, 0.019],
              [x(0.29), 0.59 + j * 0.027, 0.127, 0.021],
              [x(0.4), 0.628 + j * 0.039, 0.028, 0.001],
            ],
            6,
          );
        }
        oval(head, trim, gold, x(0.246), 0.238, 0.066, 0.027, 0.054, 0.055, 8);
        break;
      case 'mx-fall':
        for (let i = 0; i < 8; i++) {
          const a = 0.079 + 0.186 * i,
            w = 0.572 + 0.191 * cos(i * 2);
          const u = w * sin(a),
            v = w * cos(a);
          cord(
            'wing' + s,
            i % 3 ? 0x129380 : trim,
            silk,
            [
              [x(0.023), 0.01, 0, 0.044],
              [x(u * 0.47), v * 0.53, 0.026, 0.061],
              [x(u * 0.79), v * 0.801, 0.023, 0.013, 0.062],
              [x(u), v, -0.069, 0.001],
            ],
            7,
          );
          cord('wing' + s, fire, flame, [
            [x(u * 0.51), v * 0.57, 0.079, 0.006],
            [x(u * 0.765), v * 0.794, 0.052, 0.003],
          ]);
          oval(
            'arm' + s,
            ink,
            leather,
            x(0.122 * cos(a)),
            0.024 - 0.031 * i,
            0.129 * sin(a),
            0.051,
            0.042,
            0.044,
            7,
          );
        }
        break;
      case 'tn-carthage':
        cord(
          head,
          ivory,
          gold,
          [
            [x(0.092), 0.223, 0, 0.088],
            [x(0.25), 0.247, 0.008, 0.063],
            [x(0.427), 0.311, -0.042, 0.052],
            [x(0.568), 0.506, -0.091, 0.032],
            [x(0.717), 0.53, 0.021, 0.002],
          ],
          9,
        );
        for (let i = 0; i < 5; i++) {
          const r = 0.343 + 0.041 * i;
          cord(
            chest,
            i % 2 ? sash : shell,
            silk,
            [
              [x(0.18), 0.701, 0.068, 0.071],
              [x(0.294), 0.578, 0.149, 0.068],
              [x(r), 0.271, -0.142, 0.08],
              [x(r + 0.19), -0.079 + i * 0.071, -0.421, 0.053],
              [x(r + 0.316), -0.357 + i * 0.123, -0.696, 0.001],
            ],
            6,
          );
        }
        break;
      case 'fr-alesia':
        rack(shape, s, trim, fire);
        break;
      case 'gb-hastings':
        cord(
          head,
          shell,
          leather,
          [
            [x(0.073), 0.219, 0.011, 0.072],
            [x(0.132), 0.34, -0.013, 0.078],
            [x(0.178), 0.563, -0.036, 0.003],
          ],
          8,
        );
        cord(head, trim, silk, [
          [x(0.128), 0.294, 0.06, 0.027],
          [x(0.167), 0.484, 0.012, 0.003],
        ]);
        for (let i = 0; i < 10; i++) {
          const a = i * 0.21;
          cord(
            chest,
            i % 2 ? suit : trim,
            silk,
            [
              [x(0.074), 0.736, 0.012, 0.076],
              [x(0.23 + 0.08 * sin(a)), 0.74, 0.198 * cos(a), 0.101],
              [x(0.356 + 0.08 * sin(a)), 0.681, 0.233 * cos(a), 0.084],
              [x(0.402 + 0.132 * sin(a)), 0.459 + 0.153 * sin(a), 0.26 * cos(a), 0.002],
            ],
            7,
          );
        }
        break;
      case 'iq-mongols':
        spiral(shape, s, trim, shell, fire);
        for (let i = 0; i < 4; i++) {
          const start = x(0.227 + i * 0.036);
          cord(chest, trim, gold, [
            [start, 0.673, 0.039, 0.019],
            [start, 0.819, -0.218, 0.023],
            [x(0.601 + i * 0.021), 1.086 - i * 0.12, -0.354, 0.011],
            [x(0.792 + i * 0.012), 1.191 - i * 0.127, -0.53, 0.001],
          ]);
        }
        break;
      case 'jp-bunei':
        fins(shape, s, trim, sash, fire);
        break;
      case 'tr-istanbul':
        wing(shape, s, trim, shell, sash, fire);
        cord(
          head,
          trim,
          gold,
          [
            [x(0.13), 0.27, 0.016, 0.046],
            [x(0.235), 0.374, -0.011, 0.082],
            [x(0.312), 0.587, -0.066, 0.001],
          ],
          8,
        );
        break;
      case 'in-panipat':
        cord(
          head,
          trim,
          gold,
          [
            [x(0.094), 0.25, 0, 0.063],
            [x(0.232), 0.222, 0.021, 0.083],
            [x(0.36), 0.268, 0.051, 0.056],
            [x(0.402), 0.407, 0.081, 0.044],
            [x(0.338), 0.627, 0.113, 0.002],
          ],
          9,
        );
        for (let i = 0; i < 3; i++) {
          const r = 0.227 + i * 0.039;
          cord(chest, i % 2 ? fire : trim, i % 2 ? flame : gold, [
            [x(0.209), 0.684, 0.043, 0.017],
            [x(r), 0.571, 0.159, 0.012],
            [x(0.176 + i * 0.037), 0.372, 0.199, 0.011],
            [x(0.05), 0.258 - i * 0.042, 0.202, 0.018],
            [0, 0.233 - i * 0.044, 0.201, 0.013],
          ]);
        }
        break;
      case 'pe-cajamarca':
      case 'et-adwa':
        crags(shape, s, trim, shell, fire, id === 'pe-cajamarca');
        break;
    }
  }
}
