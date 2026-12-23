// The commander is an invented member of the chapter's opposing contingent.
// Colour, cape cut and small rank details are visual cues for this game.
import { inherit } from './variants.js';
import { mantle } from './actor-mantles.js';
import {
  braid,
  damask,
  gold,
  hairFiber,
  jewel,
  lacquer,
  lamella,
  leather,
  mail,
  scales,
  silk,
} from './actor-forms.js';

// Jaw, temple, brow, nose and eye variations for the fictional cast.
const faces = {
  'jp-honnoji': [1.02, 1.04, 0.159, 0.032, 0.008],
  'gr-marathon': [0.94, 0.992, 0.163, 0.038, 0.006],
  'mx-fall': [1.03, 1.02, 0.164, 0.036, 0.005],
  'tn-carthage': [0.96, 0.988, 0.162, 0.037, 0.003],
  'fr-alesia': [1.06, 0.994, 0.168, 0.035, 0.006],
  'gb-hastings': [1.102, 0.975, 0.165, 0.03, 0.008],
  'iq-mongols': [1.01, 1.05, 0.166, 0.034, 0.004],
  'jp-bunei': [1.09, 1.008, 0.162, 0.032, 0.005],
  'tr-istanbul': [0.92, 1, 0.166, 0.038, 0.006],
  'in-panipat': [1.047, 0.99, 0.165, 0.034, 0.008],
  'pe-cajamarca': [1.08, 1.038, 0.163, 0.033, 0.005],
  'et-adwa': [1.09, 1.03, 0.169, 0.036, 0.008],
};
inherit(faces, 'faces');
const cloth = {
  // Outer garment, sleeve, shoulder wrap, helmet, trim, drape segment length, beard.
  'jp-honnoji': [0x292733, 0x741822, 0xad1f24, 0x24202b, 0xe7b366, 0.149, 0],
  'gr-marathon': [0x903250, 0x702145, 0x243d62, 0xf4dcc1, 0xe5bd65, 0.201, 0.126],
  'mx-fall': [0x554d48, 0x9f3023, 0x73152b, 0x777882, 0xe9c27a, 0.151, 0.071],
  'tn-carthage': [0xcfa36c, 0xa54823, 0x833526, 0xd19953, 0xf1cd87, 0.176, 0],
  'fr-alesia': [0x716862, 0xb0392c, 0x8f1c28, 0xc39152, 0xecc383, 0.198, 0],
  'gb-hastings': [0x697387, 0x623128, 0x85242a, 0x70695f, 0xe2b56e, 0.195, 0],
  'iq-mongols': [0x764223, 0x184c59, 0x8c2e21, 0xbb6541, 0xf5c973, 0.168, 0.059],
  'jp-bunei': [0x2e4b5c, 0x702433, 0x7c1b21, 0x3d4852, 0xe6b366, 0.159, 0.044],
  'tr-istanbul': [0x35323c, 0x8c2226, 0x8f262e, 0xf9e4bf, 0xeebc59, 0.176, 0.09],
  'in-panipat': [0x245556, 0x334e57, 0x942935, 0xf0d59f, 0xf2c568, 0.2, 0.074],
  'pe-cajamarca': [0x4c525f, 0x944526, 0x3d2634, 0x676475, 0xd7a860, 0.179, 0.105],
  'et-adwa': [0xbea377, 0xc8aa78, 0x253248, 0xe4cdb1, 0xb9844a, 0, 0],
};
inherit(cloth, 'cloth');
export function captainColors(id, army) {
  const [coat, sleeves, collar, cap, trim, capeLength, beard] = cloth[id];
  const p = {
    ...army,
    coat,
    sleeves,
    collar,
    cap,
    trim,
    capeLength,
    beard,
    profile: faces[id],
    captain: true,
  };
  if (p.style === 'jingasa') p.style = 'kabuto';
  if (p.style === 'cap') p.armor = lacquer;
  if (p.style === 'fur') p.armor = lamella;
  if (p.style === 'turban' || p.style === 'wrapped') p.armor = mail;
  if (p.style === 'felt') p.armor = scales;
  return p;
}
const { cos, sin, PI } = Math;
const sides = [-1, 1],
  head = 'head',
  chest = 'chest',
  hide = 0x553123,
  ivory = 0xf7e0b1;

// The cloak's skinned mesh starts at the nape. Continue its folds over the
// shoulders to two brooches on the chest, with short chains between them.
function fasten(shape, p) {
  const { cord, oval } = shape;
  const high = p.tassets;
  const z = high ? 0.218 : 0.191;
  for (const s of sides) {
    // Build a flattened, gathered fold that spans the shoulder rather
    // than a round cord. It narrows and pleats as it enters the clasp.
    const folded = [
      [0.175, 0.67, -0.164, 0.089],
      [0.197, 0.713, -0.091, 0.117],
      [0.2, 0.737, -0.013, 0.126],
      [0.198, 0.723, 0.072, 0.124],
      [0.193, 0.685, 0.125, 0.101],
      [0.175, 0.639, z - 0.012, 0.064],
      [0.149, 0.601, z, 0.028],
    ].map(([x, y, depth, width], j) =>
      Array.from({ length: 10 }, (_, k) => {
        const u = k / 9,
          t = u * 2 - 1;
        const pleat = sin(u * PI * 5 + 0.28 * j);
        return [
          s * (x + t * width),
          y - 0.043 * t * t - 0.021 * t + 0.014 * pleat,
          depth + 0.013 * pleat,
          0.88 + 0.12 * pleat,
        ];
      }),
    );
    shape.sheet(chest, p.collar, damask, folded);
    shape.sheet(
      chest,
      p.trim,
      braid,
      folded.map((row) => row.slice(-2).map(([x, y, z]) => [x, y + 0.003, z + 0.002])),
    );
    oval(chest, p.trim, gold, s * 0.15, 0.6, z, 0.044, 0.048, 0.019, 10);
    oval(chest, p.coat, lacquer, s * 0.15, 0.6, z + 0.017, 0.034, 0.035, 0.012, 8);
    oval(chest, ivory, gold, s * 0.15, 0.6, z + 0.025, 0.019, 0.021, 0.01, 7);
    for (const k of sides) {
      cord(chest, k > 0 ? p.trim : ivory, k > 0 ? gold : silk, [
        [s * 0.15, 0.593, z + 0.018, 0.008],
        [s * 0.082, 0.541 + k * 0.019, z + 0.027, 0.007],
        [0, 0.528 + k * 0.021, z + 0.032, 0.007],
      ]);
    }
  }
}

// A fluted Japanese bowl, shallow peak and overlapping lacquered skirt.
// The round gilt ornament uses a neutral sun motif.
function kabuto(shape, p) {
  const { cord, oval, loft, sheet } = shape;
  const shell = [
    [0.171, 0.17, 0.185, -0.016],
    [0.204, 0.169, 0.185, -0.016],
    [0.262, 0.155, 0.172, -0.016],
    [0.314, 0.12, 0.143, -0.024],
    [0.349, 0.078, 0.091, -0.024],
    [0.372, 0.034, 0.04, -0.025],
  ];
  loft(head, p.cap, lacquer, shell, 24);
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6;
    cord(
      head,
      i % 3 === 0 ? p.trim : 0x5a4337,
      gold,
      shell.map(([y, w, d, z]) => [w * sin(a), y, z + d * cos(a), 0.005]),
      4,
    );
  }
  oval(head, p.trim, gold, 0, 0.372, -0.025, 0.048, 0.019, 0.053, 10);
  const arc = (angle, width, depth, h) =>
    Array.from({ length: 17 }, (_, j) => {
      const a = angle * (j / 8 - 1);
      return [width * sin(a), h + 0.028 * (1 - cos(a)), depth * cos(a) - 0.022];
    });
  sheet(head, p.cap, lacquer, [arc(0.96, 0.181, 0.189, 0.195), arc(0.91, 0.201, 0.234, 0.187)]);
  cord(
    head,
    p.trim,
    gold,
    arc(0.91, 0.201, 0.234, 0.187).map((pt) => [...pt, 0.006]),
    4,
  );
  for (let i = 0; i < 4; i++) {
    const y = 0.177 - i * 0.052,
      w = 0.171 + i * 0.017;
    const edge = arc(2.11, w + 0.029, -w - 0.016, y - 0.087);
    sheet(head, p.cap, lamella, [arc(2.11, w, -w, y - 0.016), edge]);
    cord(
      head,
      i === 3 ? p.trim : p.collar,
      braid,
      edge.map((pt) => [...pt, 0.008]),
      4,
    );
  }
  for (const s of sides) {
    cord(head, p.collar, braid, [
      [s * 0.132, 0.154, 0.052, 0.013],
      [s * 0.122, 0.071, 0.071, 0.015],
      [s * 0.069, 0.009, 0.086, 0.014],
      [0, -0.008, 0.082, 0.013],
    ]);
    cord(head, p.trim, gold, [
      [s * 0.012, 0.217, 0.17, 0.019],
      [s * 0.065, 0.282, 0.178, 0.013],
      [s * 0.084, 0.345, 0.154, 0.002],
    ]);
  }
  oval(head, p.trim, gold, 0, 0.33, 0.171, 0.084, 0.084, 0.018, 14);
  oval(head, p.collar, lacquer, 0, 0.33, 0.186, 0.059, 0.06, 0.008, 12);
}

// Tapered stitched leaves of feather or horsehair. Each stalk follows the
// head with a swept profile so it clears the moving shoulders.
function tuft(shape, p, x, y, z, length, roll, colors) {
  const { cord, oval } = shape;
  oval(head, p.trim, gold, x, y, z, 0.037, 0.042, 0.037, 9);
  for (let i = -4; i <= 4; i++) {
    const a = roll + 0.12 * i;
    const h = length * (1 - 0.019 * i * i);
    const points = [];
    for (let j = 0; j <= 6; j++) {
      const t = j / 6;
      const w = 0.0015 + 0.024 * sin(PI * t);
      points.push([
        x + h * t * sin(a) * 0.68,
        y + h * t * cos(a) * (1 - 0.27 * t),
        z - h * t * (0.21 + 0.56 * t),
        w * 0.5,
        w,
      ]);
    }
    cord(head, colors[Math.abs(i) % colors.length], silk, points, 5);
  }
}

function crest(shape, p) {
  const { cord, oval } = shape;
  if (p.style === 'kabuto') return kabuto(shape, p);
  if (p.style === 'bronze') {
    // Curved root and a slightly irregular comb of dyed tufts.
    const points = [];
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20 - 0.56) * 2.08;
      const y = 0.248 + 0.169 * cos(a),
        z = -0.052 + 0.205 * sin(a);
      points.push([0, y, z, 0.027, 0.037]);
      const length = (p.cuirass ? 0.138 : 0.158) + 0.014 * sin(1.7 * i);
      for (const s of sides)
        cord(head, i % 4 ? p.collar : 0xc96338, hairFiber, [
          [s * 0.01, y, z, 0.012, 0.019],
          [s * 0.019, y + 0.04 * cos(a), z + 0.037 * sin(a), 0.017, 0.022],
          [s * 0.027, y + length * cos(a), z + length * sin(a), 0.012, 0.019],
        ]);
    }
    cord(head, p.cap, gold, points, 9);
    return;
  }
  if (p.style === 'cap') {
    tuft(shape, p, 0.094, 0.278, -0.122, 0.368, 0.63, [p.sleeves, ivory, p.collar]);
    for (const s of sides)
      cord(head, p.trim, gold, [
        [s * 0.15, 0.217, -0.017, 0.006],
        [s * 0.131, 0.274, -0.019, 0.008],
        [s * 0.1, 0.321, -0.019, 0.007],
        [0, 0.366, -0.021, 0.004],
      ]);
    return;
  }
  if (p.style === 'turban' || p.style === 'wrapped') {
    tuft(shape, p, 0.071, 0.315, 0.121, 0.29, 0.56, [ivory, p.collar, ivory]);
    oval(head, p.trim, gold, 0.079, 0.298, 0.16, 0.046, 0.055, 0.018, 12);
    oval(head, 0x196061, jewel, 0.079, 0.298, 0.176, 0.027, 0.033, 0.012, 10);
    return;
  }
  if (p.style === 'fur' || p.style === 'tassel') {
    const high = p.style === 'tassel';
    const z = high ? -0.018 : -0.061;
    for (let j = -5; j <= 5; j++) {
      const x = 0.014 * j;
      cord(head, j % 3 ? (high ? p.collar : 0x3f2529) : ivory, hairFiber, [
        [0, 0.415, z, 0.005],
        [x * 0.38, 0.49, z - 0.048, 0.018],
        [x, 0.47, z - 0.17, 0.019],
        [x * 1.69, 0.31, -0.293, 0.013],
        [x * 2, 0.117 + 0.035 * sin(5 * j), -0.32, 0.001],
      ]);
    }
    oval(head, p.trim, gold, 0, 0.444, z, 0.046, 0.053, 0.041, 9);
    return;
  }
  if (p.style === 'nasal') {
    for (const s of sides) {
      const ridge = [
        [s * 0.142, 0.186, 0.069, 0.011],
        [s * 0.135, 0.235, 0.062, 0.012],
        [s * 0.096, 0.321, 0.035, 0.012],
        [s * 0.021, 0.441, -0.017, 0.009],
      ];
      cord(head, p.trim, gold, ridge, 6);
      for (const [x, y, z] of ridge) oval(head, ivory, gold, x, y, z + 0.009, 0.01, 0.01, 0.012, 6, 3);
    }
  }
  const cloth = p.style === 'felt';
  const y = cloth ? 0.204 : 0.223,
    r = cloth ? 0.149 : 0.17;
  const ring = Array.from({ length: 25 }, (_, j) => {
    const a = (j * PI) / 12;
    return [r * sin(a), y, (r + 0.018) * cos(a) - 0.018, 0.015];
  });
  cord(head, p.style === 'pith' ? p.collar : p.trim, cloth ? braid : leather, ring, 6);
  oval(head, p.trim, gold, 0, y + 0.019, r + 0.007, 0.035, 0.044, 0.013, 10);
  oval(head, cloth ? p.collar : 0x574233, lacquer, 0, y + 0.018, r + 0.018, 0.019, 0.028, 0.008, 8);
}

function finery(shape, p, n) {
  const { cord, loft, oval } = shape;
  const colonial = p.style === 'pith';
  if (colonial) {
    // Keep the tailored jacket, plain shoulders and field helmet visible.
    for (const s of sides) {
      cord(
        chest,
        p.collar,
        silk,
        [
          [s * 0.107, 0.707, 0.018, 0.031],
          [s * 0.178, 0.687, 0.011, 0.047],
          [s * 0.307, 0.65, 0.011, 0.045],
        ],
        7,
      );
      oval(chest, p.trim, gold, s * 0.144, 0.705, 0.033, 0.014, 0.011, 0.014, 8);
      for (let i = 0; i < 3; i++)
        cord(chest, p.trim, braid, [
          [s * (0.206 + i * 0.023), 0.686 - i * 0.008, -0.033, 0.005],
          [s * (0.214 + i * 0.023), 0.71 - i * 0.007, 0.012, 0.005],
          [s * (0.217 + i * 0.023), 0.684 - i * 0.008, 0.051, 0.005],
        ]);
    }
    cord(
      chest,
      hide,
      leather,
      [
        [-0.22, 0.683, 0.002, 0.031],
        [-0.167, 0.591, 0.141, 0.023],
        [-0.091, 0.461, 0.205, 0.026],
        [0.073, 0.224, 0.177, 0.027],
        [0.179, 0.055, 0.153, 0.033],
      ],
      8,
    );
    loft(
      chest,
      hide,
      leather,
      [
        [0.04, 0.275, 0.204],
        [0.106, 0.265, 0.193],
      ],
      n,
    );
  } else if (p.bare || p.coif) {
    for (const s of sides) {
      const shin = 'calf' + s;
      if (p.bare)
        loft(
          shin,
          p.cap,
          gold,
          [
            [-0.45, 0.079, 0.087],
            [-0.391, 0.088, 0.088],
            [-0.25, 0.104, 0.116, -0.018],
            [-0.134, 0.11, 0.122, -0.014],
            [-0.091, 0.085, 0.102],
          ],
          n,
        );
      for (const k of [-0.36, -0.21])
        loft(
          shin,
          hide,
          leather,
          [
            [k, 0.111, 0.13, -0.014],
            [k + 0.024, 0.111, 0.13, -0.014],
          ],
          n,
        );
    }
    // Repeated disks mounted on crossed leather straps.
    for (const s of sides) {
      cord(
        chest,
        hide,
        leather,
        [
          [s * 0.19, 0.623, 0.134, 0.018],
          [s * 0.077, 0.466, 0.21, 0.02],
          [s * -0.069, 0.293, 0.19, 0.022],
          [s * -0.177, 0.143, 0.151, 0.018],
        ],
        6,
      );
      for (const [x, y, z] of [
        [0.075, 0.463, 0.215],
        [0.062, 0.296, 0.203],
      ]) {
        oval(chest, p.trim, gold, s * x, y, z, 0.038, 0.037, 0.013, 9);
        oval(chest, p.collar, lacquer, s * x, y, z + 0.011, 0.025, 0.024, 0.009, 8);
      }
    }
  } else if (p.style === 'cap') {
    // A shallow rolled rim, raised centre seam and leather side closures.
    for (const s of sides) {
      cord(chest, p.trim, gold, [
        [0, 0.338, 0.18, 0.007],
        [0.08 * s, 0.432, 0.196, 0.009],
        [s * 0.173, 0.566, 0.169, 0.008],
        [s * 0.214, 0.652, 0.087, 0.009],
      ]);
      for (let i = 0; i < 2; i++)
        cord(chest, hide, leather, [
          [s * 0.17, 0.27 + 0.098 * i, 0.134, 0.02],
          [s * 0.25, 0.258 + 0.098 * i, 0.078, 0.021],
          [s * 0.239, 0.221 + 0.098 * i, -0.073, 0.021],
        ]);
    }
  } else {
    // Folded waist wrap with fine metallic piping.
    for (let i = 0; i < 3; i++) {
      const h = 0.116 + i * 0.026;
      loft(
        chest,
        i === 1 ? p.trim : p.collar,
        i === 1 ? braid : damask,
        [
          [h, 0.246, 0.18],
          [h + 0.026, 0.243, 0.176],
        ],
        n + 6,
        0.018,
      );
    }
  }
  for (const s of sides) {
    const joint = 'hand' + s;
    const tone = colonial ? p.collar : p.tassets ? p.cap : hide;
    loft(
      joint,
      tone,
      colonial ? silk : leather,
      [
        [-0.315, 0.074, 0.076],
        [-0.27, 0.081, 0.081],
        [-0.207, 0.091, 0.092],
        [-0.141, 0.094, 0.098],
      ],
      n,
    );
    for (const y of [-0.29, -0.186]) {
      const r = y < -0.26 ? 0.081 : 0.095;
      loft(
        joint,
        p.trim,
        braid,
        [
          [y, r, r + 0.003],
          [y + 0.014, r + 0.002, r + 0.006],
        ],
        n,
      );
    }
  }
}

export function dressCaptain(shape, p, n) {
  if (p.capeLength) {
    mantle(shape, p.collar, p.trim, false, p.capeLength >= 0.17 ? 'mantle' : 'cloak', damask);
    fasten(shape, p);
  }
  crest(shape, p);
  if (p.style !== 'kabuto') finery(shape, p, n);
}
