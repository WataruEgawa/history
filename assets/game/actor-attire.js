import { mantle as drape } from './actor-mantles.js';
import { handOf, sandal, elbowFolds, bootSeams } from './actor-anatomy.js';
// Chosen colors and details belong to the fictional cast. Source parallels
// for each silhouette are documented separately in history.js.
import {
  sculpt,
  damask,
  skin,
  silk,
  gold,
  leather,
  flame,
  check,
  tartan,
  lozenge,
  braid,
  brocade,
} from './actor-forms.js';
import { faceOf, regionalPortrait } from './actor-portrait.js';
const { sin, cos, PI, max, min } = Math;
const sides = [-1, 1];
const ivory = 0xf6e5c3,
  hide = 0x5b3323,
  sole = 0x261815;
const mantle = 'mantle',
  shoulder = 'shoulder';

export const localDress = {
  'tn-carthage': {
    face: 0xba7650,
    hair: 0x302021,
    coat: 0xe6cfa0,
    sash: 0x266180,
    trim: 0x742749,
    trouser: 0x805034,
    motif: silk,
    hem: 0.412,
    short: true,
    sandals: true,
    wrap: shoulder,
    bag: 'rope',
  },
  'fr-alesia': {
    face: 0xd9a27f,
    hair: 0x8e4527,
    coat: 0xbb7335,
    sash: 0x764026,
    trim: 0xe6b056,
    trouser: 0x533d33,
    motif: silk,
    hem: 0.365,
    wrap: mantle,
    drape: 0x30705a,
    cloth: tartan,
    boots: true,
  },
  'gb-hastings': {
    face: 0xe1a37a,
    hair: 0x70452d,
    coat: 0x9b382f,
    sash: 0x284267,
    hat: 0xefe5c9,
    trim: 0xd7a850,
    trouser: 0x6e3023,
    motif: silk,
    hem: 0.922,
    wrap: mantle,
    drape: 0x344d7a,
    cloth: silk,
    female: true,
    bag: 'purse',
  },
  'iq-mongols': {
    face: 0xbf7951,
    hair: 0x281a20,
    coat: 0x1e3e63,
    sash: 0x873e2e,
    hat: 0xefdfbe,
    trim: 0xd5a752,
    trouser: 0x643a31,
    motif: silk,
    hem: 0.839,
    bag: 'folio',
    robe: true,
  },
  'jp-bunei': {
    face: 0xd39e74,
    hair: 0x231e24,
    coat: 0x254473,
    sash: 0xe4dec8,
    hat: 0x212129,
    trim: 0xe3ce96,
    trouser: 0x25385d,
    motif: lozenge,
    hem: 0.203,
    hakama: true,
  },
  'tr-istanbul': {
    face: 0xbd8159,
    hair: 0x483532,
    coat: 0xba7a3f,
    sash: 0x5d3421,
    hat: 0x88302c,
    trim: 0xe2c691,
    trouser: 0x433842,
    motif: silk,
    hem: 0.398,
    bag: 'apron',
    boots: true,
  },
  'in-panipat': {
    face: 0x9c5a39,
    hair: 0x211823,
    coat: 0x1d654e,
    sash: 0xb74534,
    hat: 0xe6963a,
    trim: 0xf0c069,
    trouser: 0xf1cb92,
    motif: brocade,
    hem: 0.578,
    bag: 'roll',
    robe: true,
  },
  'pe-cajamarca': {
    face: 0xa9613a,
    hair: 0x251b21,
    coat: 0xf3e0b0,
    sash: 0x98281e,
    hat: 0xb82c20,
    trim: 0xe2ac4b,
    trouser: 0x8d472d,
    motif: check,
    hem: 0.429,
    short: true,
    sandals: true,
    bag: 'knots',
  },
  'et-adwa': {
    face: 0x74422f,
    hair: 0x181317,
    coat: 0xe8dfca,
    sash: 0xe7e0c8,
    trim: 0xa6252b,
    trouser: 0xbf966d,
    motif: silk,
    hem: 0.918,
    wrap: shoulder,
    bag: 'water',
    female: true,
  },
};

function legs(shape, p, n, s) {
  const { loft, cord } = shape;
  const upper = 'thigh' + s,
    lower = 'calf' + s,
    foot = 'foot' + s;
  const bare = p.sandals;
  const low = p.trouser,
    fabric = bare ? skin : silk;
  const color = bare ? p.face : low;
  if (p.hakama) {
    // The deep front pleats of the hakama continue down over the knee.
    loft(
      upper,
      low,
      lozenge,
      [
        [-0.59, 0.183, 0.209, 0, 0, 0.68],
        [-0.5, 0.191, 0.198],
        [-0.34, 0.17, 0.18],
        [-0.218, 0.135, 0.137],
        [-0.126, 0.106, 0.095],
        [0.017, 0.069, 0.059],
      ],
      n * 2,
      0.09,
      7,
    );
    loft(
      upper,
      low,
      silk,
      [
        [-0.593, 0.189, 0.211],
        [-0.561, 0.196, 0.213],
      ],
      n * 2,
      0.06,
      7,
    );
    loft(
      lower,
      low,
      lozenge,
      [
        [-0.465, 0.126, 0.142],
        [-0.38, 0.148, 0.171],
        [-0.17, 0.154, 0.167],
        [0.043, 0.151, 0.147],
        [0.092, 0.099, 0.094],
      ],
      n * 2,
      0.071,
      7,
    );
  } else {
    const large = p.boots ? 0.021 : 0;
    // Start the visible part of the thigh beneath the tunic. Long dresses
    // use the same joints, with the knee silhouette carried by the skirt.
    const inset = p.hem > 0.5;
    const sections = [
      [-0.572, 0.074, 0.074],
      [-0.493, 0.094, 0.098],
      [-0.414, 0.101 + large, 0.111 + large],
      [-0.291, 0.107, 0.127],
      [-0.233, 0.061, 0.076],
    ];
    if (p.hem > 0.8) shape.joint(upper);
    else
      loft(
        upper,
        inset ? p.coat : color,
        inset ? p.motif : fabric,
        inset ? sections.slice(0, 2) : sections,
        n,
        large,
      );
    const shins = [
      [-0.562, 0.051, 0.052],
      [-0.476, 0.065, 0.073, -0.005],
      [-0.397, 0.064, 0.077, -0.014],
      [-0.255, 0.091, 0.104, -0.021],
      [-0.172, 0.102, 0.112, -0.025],
      [-0.084, 0.085, 0.088],
      [-0.033, 0.091, 0.103, 0.013],
      [0.033, 0.084, 0.091],
      [0.079, 0.052, 0.055],
    ];
    loft(lower, p.hem > 0.8 ? p.coat : color, fabric, p.hem > 0.8 ? shins.slice(0, 4) : shins, n, 0.008);
  }
  if (p.boots) {
    loft(
      lower,
      hide,
      leather,
      [
        [-0.529, 0.092, 0.108],
        [-0.431, 0.085, 0.101],
        [-0.324, 0.093, 0.101, -0.018],
        [-0.192, 0.113, 0.13, -0.029],
        [-0.136, 0.118, 0.129, -0.02],
      ],
      n,
      0.02,
    );
    for (let i = 0; i < 2; i++) {
      const loop = [];
      for (let j = 0; j <= 24; j++) {
        const a = j * 0.5,
          r = 0.087 + 0.00147 * j;
        loop.push([
          r * sin(a),
          -0.449 + 0.0127 * j,
          (r + 0.012) * cos(a + (i ? PI : 0)) - (0.022 * j) / 24,
          0.009,
        ]);
      }
      cord(lower, i ? 0x9a693e : 0xc89555, leather, loop, 4);
    }
  }
  // Sandals and soft boots share a sole with a raised toe.
  loft(
    foot,
    sole,
    leather,
    [
      [-0.124, 0.083, 0.161, 0.061],
      [-0.118, 0.094, 0.178, 0.059],
      [-0.087, 0.094, 0.18, 0.06],
      [-0.077, 0.086, 0.172, 0.061],
    ],
    n,
  );
  if (!bare)
    loft(
      foot,
      p.hakama ? 0x40333a : hide,
      leather,
      [
        [-0.089, 0.088, 0.17, 0.063],
        [-0.059, 0.091, 0.165, 0.064],
        [-0.031, 0.089, 0.151, 0.051],
        [0.025, 0.081, 0.114, 0.024],
        [0.073, 0.075, 0.081],
        [0.086, 0.058, 0.056],
      ],
      n,
    );
  if (bare) {
    sandal(shape, foot, p.face, n > 10);
  } else if (!p.hakama) {
    bootSeams(shape, foot, lower, 0x916042);
    loft(
      foot,
      0x75452c,
      leather,
      [
        [0.027, 0.084, 0.116, 0.012],
        [0.059, 0.092, 0.101, 0.008],
      ],
      n,
    );
  }
}

function arms(shape, p, n, s, ally) {
  const { loft, cord } = shape,
    sleeve = 'arm' + s,
    wrist = 'hand' + s;
  const expose = p.short || p.bag === 'apron';
  const color = expose ? p.face : p.coat;
  const weave = expose ? skin : p.motif;
  loft(
    sleeve,
    p.short ? p.face : p.coat,
    p.short ? skin : p.motif,
    [
      [-0.414, 0.065, 0.064],
      [-0.34, 0.074, 0.077],
      [-0.262, 0.089, 0.087],
      [-0.17, 0.092, 0.098, 0.012],
      [-0.06, 0.112, 0.11, 0.006],
      [0.019, 0.109, 0.099],
      [0.075, 0.073, 0.069],
      [0.096, 0.004, 0.004],
    ],
    n,
    0.021,
  );
  if (p.short) {
    loft(
      sleeve,
      p.coat,
      p.motif,
      [
        [-0.135, 0.132, 0.129],
        [-0.074, 0.131, 0.13],
        [0.041, 0.113, 0.11],
        [0.09, 0.08, 0.076],
        [0.099, 0.009, 0.008],
      ],
      n,
      0.022,
    );
    loft(
      sleeve,
      p.trim,
      braid,
      [
        [-0.141, 0.138, 0.13],
        [-0.117, 0.139, 0.132],
      ],
      n,
    );
  } else if (p.hakama) {
    loft(
      sleeve,
      p.coat,
      p.motif,
      [
        [-0.439, 0.154, 0.164, -0.041],
        [-0.389, 0.164, 0.177, -0.039],
        [-0.172, 0.134, 0.149, -0.019],
        [0.033, 0.139, 0.134],
        [0.088, 0.077, 0.074],
        [0.11, 0.012, 0.018],
      ],
      n * 2,
      0.038,
    );
    for (let j = 0; j < 2; j++)
      cord(sleeve, p.trim, braid, [
        [s * 0.145, -0.272, -0.014, 0.007],
        [s * 0.15, -0.342, -0.038, 0.009],
        [s * 0.159, -0.472, -0.112 - 0.033 * j, 0.004],
      ]);
  } else {
    const band = p.bag === 'apron' ? -0.342 : -0.225;
    const r = band < -0.3 ? 0.091 : 0.104;
    loft(
      sleeve,
      p.sash,
      braid,
      [
        [band, r, 0.008 + r],
        [band + 0.058, 0.004 + r, r + 0.013],
      ],
      n,
    );
    loft(
      sleeve,
      p.trim,
      silk,
      [
        [band + 0.014, r + 0.004, r + 0.014],
        [band + 0.025, 0.007 + r, r + 0.015],
      ],
      n,
    );
  }
  const w = p.hakama ? 0.145 : p.robe ? 0.113 : 0.075;
  loft(
    wrist,
    color,
    weave,
    [
      [-0.364, w * 0.79, w * 0.73],
      [-0.311, w, w * 0.98],
      [-0.213, max(0.084, w), max(0.083, w)],
      [-0.12, max(0.089, w), max(0.091, w)],
      [-0.039, max(0.084, w * 0.75), max(0.085, w * 0.75)],
      [0.026, 0.067, 0.066],
      [0.058, 0.023, 0.023],
    ],
    n,
    p.hakama ? 0.05 : 0.015,
  );
  if (!expose) {
    loft(
      wrist,
      p.trim,
      braid,
      [
        [-0.324, w * 1.014, w * 1.013],
        [-0.295, w * 1.024, w * 1.023],
      ],
      n,
    );
    if (p.robe || p.female)
      loft(
        wrist,
        p.sash,
        silk,
        [
          [-0.28, w * 1.016, w * 1.014],
          [-0.259, w * 1.02, w * 1.017],
        ],
        n,
      );
  }
  // The small luminous cuff is common to the playable silhouettes.
  loft(
    wrist,
    ally ? 0x0d9f87 : 0x13dfea,
    flame,
    [
      [-0.367, 0.066, 0.064],
      [-0.347, 0.071, 0.07],
    ],
    n,
  );
  if (!expose && !p.hakama) elbowFolds(shape, s, p.coat, p.motif);
  handOf(shape, s, p.face, ally ? 1 : 2);
}

// A continuous skirt spans both legs. Lower vertices follow each knee in
// proportion to their position around the skirt. Center folds bridge the gap.
export function robe(shape, p, n) {
  const { loft } = shape;
  const length = p.hem;
  const joint = (y, a) => {
    const side = min(1, max(0, 0.5 + 1.72 * sin(a)));
    if (y >= -0.525) return ['waist', 'waist', 'hem-1', 'hem1', side, max(0, -y / 0.525)];
    return ['hem-1', 'hem1', 'ankle-1', 'ankle1', side, min(1, (-y - 0.525) / 0.505)];
  };
  const r = p.tassets ? 0.378 : p.hakama ? 0.371 : p.female ? 0.424 : 0.405;
  const d = length > 0.7 ? 0.33 : length > 0.34 || p.divided || p.hakama ? 0.307 : 0.276;
  const pleats = p.hakama || p.tassets ? 8 : 6;
  const rows = [
    [-length, r, d, 0, 0, 0.73],
    [-length * 0.928, r + 0.003, d],
    [-length * 0.73, r - 0.023, d - 0.009],
    [-length * 0.47, r - 0.032, d - 0.018],
    [-length * 0.22, 0.33, 0.242],
    [-0.012, 0.29, 0.203],
    [0.093, 0.215, 0.161, 0, 0, 0.72],
  ];
  // Extra loops over the knee protect the outline during a deep bend.
  if (length > 0.72) rows.splice(3, 0, [-0.525, r - 0.027, d - 0.01]);
  loft(joint, p.coat, p.motif, rows, n * 2, 0.045, pleats);
  const bands = p.hakama ? 1 : 2;
  for (let i = 0; i < bands; i++) {
    const y = -length + 0.022 + 0.034 * i;
    loft(
      joint,
      i === 0 ? p.trim : p.sash,
      braid,
      [
        [y, r + 0.012, d + 0.013],
        [y + (i ? 0.012 : 0.022), r + 0.014, d + 0.013],
      ],
      n * 2,
      0.034,
      pleats,
    );
  }
  if (p.divided) {
    // Anchor the sash to the same two knee influences as the cloth beneath
    // it. Using only the belt would let the skirt cut across it at a stride.
    const panel = [
      [0.076, 0.222, 0.043],
      [0.039, 0.231, 0.046],
      [0.006, 0.243, 0.061],
      [-0.052, 0.279, 0.064],
      [-0.112, 0.326, 0.07],
      [-0.174, 0.344, 0.065],
      [-0.228, 0.359, 0.059],
      [-0.281, 0.36, 0.053],
      [-0.322, 0.362, 0.047],
      [-0.347, 0.366, 0.001],
    ];
    const ties = panel.map(([y]) => joint(y, 0));
    for (const side of sides) {
      const tab = panel.map(([y, z, w]) =>
        [-1, -0.78, -0.4, 0, 0.4, 0.78, 1].map((t) => [
          t * w,
          y,
          side * (z + 0.009 * cos(4 * t)),
          0.91 + 0.13 * cos(4 * t),
        ]),
      );
      // These rows are already expressed in the unbent waist frame.
      shape.sheet(ties, p.sash, n >= 16 ? damask : silk, tab, 1, 0);
      if (n >= 16)
        for (const k of [0, 5]) {
          const border = tab.map((row) =>
            row.slice(k, k + 2).map(([x, y, z, light]) => [x, y, z + side * 0.003, light]),
          );
          shape.sheet(ties, p.trim, braid, border, 1, 0);
        }
      shape.oval('waist', p.trim, gold, 0, 0.042, 0.246 * side, 0.031, 0.029, 0.015, 10);
    }
  }
}

function upperBody(shape, p, n) {
  const { loft, cord, oval } = shape,
    body = 'chest';
  const r = p.female ? 0.942 : 1;
  loft(
    body,
    p.face,
    skin,
    [
      [0.61, 0.131, 0.113],
      [0.716, 0.093, 0.094],
      [0.785, 0.073, 0.078, 0, 0, 0.65],
      [0.901, 0.069, 0.067, 0, 0, 0.46],
    ],
    n,
  );
  loft(
    body,
    p.coat,
    p.motif,
    [
      [-0.081, 0.199, 0.126],
      [0.038, 0.231, 0.171, 0, 0, 0.76],
      [0.131, 0.224, 0.151, 0, 0, 0.66],
      [0.23, 0.203 * r, 0.146],
      [0.356, 0.227 * r, 0.153],
      [0.473, 0.263 * r, 0.173, 0.011],
      [0.549, 0.288 * r, 0.174, 0.012],
      [0.609, 0.298 * r, 0.144, 0.008],
      [0.655, 0.264 * r, 0.126],
      [0.705, 0.17, 0.104],
      [0.729, 0.092, 0.078],
    ],
    n * 2,
    0.029,
  );
  loft(
    body,
    p.sash,
    braid,
    [
      [0.036, 0.25, 0.184],
      [0.075, 0.244, 0.182],
      [0.116, 0.243, 0.176],
      [0.175, 0.227, 0.167],
    ],
    n * 2,
    0.011,
  );
  loft(
    body,
    p.trim,
    braid,
    [
      [0.059, 0.254, 0.188],
      [0.077, 0.254, 0.189],
    ],
    n * 2,
  );
  if (p.wrap) {
    for (const side of sides) {
      // The near fabric crosses the chest. The second layer descends from
      // the shoulder and bridges the articulated back drape.
      const y = p.wrap === shoulder ? 0.428 : 0.554;
      const color = p.drape ?? (p.bag === 'rope' ? p.trim : ivory);
      const cloth = p.cloth ?? silk;
      const x = side === 1 ? 0.226 : 0.271;
      cord(
        body,
        color,
        cloth,
        [
          [x * side, 0.654, -0.075, 0.066, 0.074],
          [x * side, 0.642, 0.041, 0.074, 0.085],
          [0.159 * side, 0.591, 0.136, 0.059, 0.071],
          [0.07 * side, y + 0.027, 0.18, 0.054, 0.075],
          [0, y, 0.191, 0.042, 0.058],
        ],
        8,
      );
    }
    oval(body, p.trim, gold, 0, p.wrap === shoulder ? 0.425 : 0.55, 0.221, 0.051, 0.056, 0.017, n);
  }
  if (p.robe || p.hakama) {
    for (const s of sides) {
      const x = s * 0.121;
      const edge = p.hakama ? ivory : p.trim;
      cord(
        body,
        edge,
        braid,
        [
          [x, 0.718, 0.042, 0.015],
          [x, 0.623, 0.139, 0.019],
          [s * 0.051, 0.554, 0.179, 0.016],
          [s * -0.037, 0.458, 0.183, 0.014],
          [s * -0.167, 0.32, 0.108, 0.012],
        ],
        6,
      );
      if (p.hakama) {
        cord(
          body,
          ivory,
          braid,
          [
            [s * 0.157, 0.456, 0.143, 0.013],
            [s * 0.081, 0.435, 0.192, 0.009],
            [0, 0.448, 0.201, 0.013],
            [s * 0.056, 0.411, 0.212, 0.009],
            [s * 0.044, 0.373, 0.201, 0.01],
            [0, 0.445, 0.203, 0.008],
            [s * 0.043, 0.261, 0.172, 0.005],
          ],
          5,
        );
      }
    }
  }
  if (p.bag === 'knots') {
    for (const s of sides)
      for (const k of sides)
        cord(
          body,
          p.sash,
          silk,
          [
            [s * 0.262, 0.636, 0.047 * k, 0.046],
            [s * 0.21, 0.568, 0.132 * k, 0.055],
            [s * 0.093, 0.452, 0.17 * k, 0.049],
            [0, 0.366, 0.172 * k, 0.033],
          ],
          7,
        );
  } else if (p.bag === 'water') {
    for (const s of sides)
      cord(body, p.trim, braid, [
        [0.117 * s, 0.697, 0.078, 0.019],
        [0.032 * s, 0.599, 0.189, 0.017],
        [0.032 * s, 0.461, 0.188, 0.019],
        [0.023 * s, 0.189, 0.152, 0.016],
      ]);
  } else if (p.bag === 'apron') {
    // Apron bib, side laces and a belt pouch.
    shape.sheet(body, hide, leather, [
      [
        [-0.174, 0.15, 0.118],
        [0, 0.15, 0.185],
        [0.174, 0.15, 0.118],
      ],
      [
        [-0.16, 0.345, 0.129],
        [0, 0.345, 0.184],
        [0.16, 0.345, 0.129],
      ],
      [
        [-0.147, 0.531, 0.157],
        [0, 0.531, 0.217],
        [0.147, 0.531, 0.157],
      ],
    ]);
    for (const s of sides) {
      cord(body, hide, leather, [
        [0.143 * s, 0.521, 0.168, 0.019],
        [0.14 * s, 0.68, 0.1, 0.019],
        [0.136 * s, 0.698, -0.051, 0.022],
        [0.092 * s, 0.571, -0.155, 0.02],
        [-0.019 * s, 0.42, -0.182, 0.019],
        [-0.2 * s, 0.159, -0.121, 0.022],
      ]);
      oval(body, p.trim, gold, 0.126 * s, 0.499, 0.171, 0.012, 0.012, 0.007, 6);
    }
    shape.sheet('waist', hide, leather, [
      [
        [-0.221, -0.335, 0.239],
        [0, -0.35, 0.288],
        [0.21, -0.32, 0.237],
      ],
      [
        [-0.19, -0.126, 0.193],
        [0, -0.12, 0.283],
        [0.19, -0.12, 0.206],
      ],
      [
        [-0.167, 0.053, 0.155],
        [0, 0.053, 0.204],
        [0.167, 0.053, 0.151],
      ],
    ]);
  } else if (p.bag === 'folio') {
    for (const s of sides) {
      cord(body, p.trim, braid, [
        [s * 0.105, 0.711, 0.06, 0.014],
        [s * 0.14, 0.618, 0.142, 0.015],
        [s * 0.038, 0.551, 0.203, 0.017],
        [s * 0.044, 0.404, 0.186, 0.016],
        [s * 0.046, 0.203, 0.157, 0.011],
      ]);
    }
  }
}

// Waist bags and tablets are also visible in the rear-facing play camera.
function luggage(shape, p, n) {
  const { loft, cord, oval, sheet } = shape,
    body = 'chest',
    waist = 'waist';
  const bag = p.bag;
  if (!bag) return;
  if (bag === 'rope') {
    for (let i = 0; i < 4; i++) {
      const loop = [];
      for (let j = 0; j <= 22; j++) {
        const a = (2 * PI * j) / 22;
        loop.push([0.237 + 0.068 * cos(a), 0.031 + 0.143 * sin(a), -0.143 - 0.013 * i, 0.012]);
      }
      cord(waist, 0xb38555, braid, loop, 4);
    }
    cord(waist, hide, leather, [
      [0.237, 0.201, -0.079, 0.021],
      [0.237, 0.136, -0.203, 0.023],
      [0.246, 0.072, -0.202, 0.016],
    ]);
    return;
  }
  if (bag === 'purse' || bag === 'apron') {
    oval(waist, hide, leather, 0.272, -0.088, 0.128, 0.096, 0.119, 0.087, n);
    oval(waist, 0x9c603b, leather, 0.28, -0.048, 0.192, 0.091, 0.06, 0.029, n);
    oval(waist, p.trim, gold, 0.288, -0.061, 0.221, 0.013, 0.012, 0.006, 6);
    return;
  }
  // Traveling strap runs over one shoulder rather than through the neck.
  cord(
    body,
    hide,
    leather,
    [
      [0.217, 0.157, 0.079, 0.025],
      [0.056, 0.334, 0.169, 0.027],
      [-0.16, 0.577, 0.161, 0.026],
      [-0.207, 0.65, 0.079, 0.029],
      [-0.187, 0.665, -0.074, 0.028],
      [-0.103, 0.503, -0.165, 0.024],
      [0.137, 0.234, -0.161, 0.023],
      [0.236, 0.135, -0.099, 0.03],
    ],
    7,
  );
  if (bag === 'water') {
    const x = 0.111,
      z = -0.253;
    loft(
      body,
      0xb65f33,
      leather,
      [
        [0.099, 0.014, 0.014, z, x],
        [0.126, 0.081, 0.076, z, x],
        [0.182, 0.115, 0.119, z, x],
        [0.25, 0.139, 0.129, z, x],
        [0.294, 0.123, 0.12, z, x],
        [0.362, 0.063, 0.069, z, x],
        [0.412, 0.039, 0.04, z, x],
        [0.456, 0.042, 0.045, z, x],
      ],
      n,
    );
    loft(
      body,
      0x643322,
      leather,
      [
        [0.438, 0.048, 0.05, z, x],
        [0.46, 0.052, 0.051, z, x],
        [0.47, 0.026, 0.026, z, x],
        [0.476, 0.001, 0.001, z, x],
      ],
      n,
    );
    for (const s of sides)
      cord(body, 0x9c6d43, braid, [
        [0.14 * s, 0.572, -0.159, 0.013],
        [x + 0.11 * s, 0.317, -0.309, 0.016],
        [x + 0.109 * s, 0.215, -0.345, 0.011],
        [x + 0.036 * s, 0.136, -0.335, 0.018],
        [x, 0.105, -0.249, 0.016],
      ]);
    loft(
      body,
      0xf0c988,
      braid,
      [
        [0.227, 0.145, 0.135, z, x],
        [0.257, 0.145, 0.135, z, x],
      ],
      n,
    );
    return;
  }
  if (bag === 'roll') {
    for (let i = 0; i < 3; i++)
      cord(
        body,
        [p.hat, ivory, p.sash][i],
        silk,
        [
          [-0.228, 0.293 + 0.047 * i, -0.14, 0.049],
          [0, 0.258 + 0.049 * i, -0.21, 0.051],
          [0.224, 0.302 + 0.051 * i, -0.154, 0.046],
        ],
        8,
      );
    for (const s of sides)
      cord(body, hide, leather, [
        [s * 0.104, 0.447, -0.187, 0.012],
        [s * 0.104, 0.362, -0.254, 0.015],
        [s * 0.104, 0.247, -0.24, 0.012],
        [s * 0.104, 0.22, -0.176, 0.011],
      ]);
    cord(
      waist,
      p.sash,
      brocade,
      [
        [0.124, 0.12, 0.166, 0.052, 0.068],
        [0.153, -0.091, 0.239, 0.034, 0.075],
        [0.178, -0.282, 0.263, 0.021, 0.063],
        [0.189, -0.453, 0.244, 0.005, 0.061],
      ],
      8,
    );
    return;
  }
  const bagColor = bag === 'knots' ? 0xa7653b : 0x62301c;
  const x = 0.136,
    z = -0.212;
  loft(
    body,
    bagColor,
    leather,
    [
      [0.039, 0.108, 0.042, z, x],
      [0.067, 0.148, 0.073, z, x],
      [0.255, 0.136, 0.078, z, x],
      [0.288, 0.116, 0.056, z, x],
    ],
    n,
    0,
  );
  sheet(body, bag === 'knots' ? p.sash : 0x804429, bag === 'knots' ? lozenge : leather, [
    [
      [x - 0.113, 0.171, z - 0.061],
      [x, 0.142, z - 0.09],
      [x + 0.11, 0.174, z - 0.06],
    ],
    [
      [x - 0.109, 0.27, z - 0.053],
      [x, 0.293, z - 0.086],
      [x + 0.106, 0.259, z - 0.052],
    ],
  ]);
  oval(body, p.trim, gold, x, 0.168, z - 0.089, 0.012, 0.012, 0.009, 7);
  if (bag === 'folio') {
    // Cream leaves in a leather binding.
    for (let i = 0; i < 3; i++)
      loft(
        body,
        i === 1 ? ivory : 0x392b36,
        leather,
        [
          [0.278, 0.099, 0.019, z - 0.023 + i * 0.02, x],
          [0.358 + 0.013 * i, 0.109, 0.013, z - 0.023 + i * 0.02, x],
          [0.366 + 0.013 * i, 0.114, 0.001, z - 0.023 + i * 0.02, x],
        ],
        8,
      );
  } else {
    // Knotted cords are a visual allusion, with no invented numeric code.
    for (let i = 0; i < 9; i++) {
      const c = [ivory, p.trim, 0x63352b][i % 3],
        length = 0.102 + 0.062 * sin(i);
      const u = x - 0.087 + i * 0.021;
      cord(body, c, braid, [
        [u, 0.065, z - 0.038, 0.005],
        [u + 0.013, -0.026, z - 0.071, 0.006],
        [u + 0.006, -length, z - 0.079, 0.004],
      ]);
      oval(body, c, silk, u + 0.013, -length * 0.42, z - 0.069, 0.008, 0.014, 0.009, 6);
    }
  }
}

// Woven bindings and small travel fittings are attached to the layer
// they actually cross. Cuffs flex with the forearm and the double knot is
// anchored at the back of the moving sash. Leave the long veils unbound.
function bindings(shape, p) {
  const { loft, cord, oval } = shape;
  const chest = 'chest',
    soft = p.female || p.robe || p.hakama;
  const band = soft ? p.sash : hide;
  for (const side of sides) {
    const wrist = 'hand' + side;
    const radius = p.robe ? 0.118 : 0.088;
    if (!p.hakama) {
      loft(
        wrist,
        band,
        soft ? damask : leather,
        [
          [-0.286, radius - 0.004, radius - 0.005, 0, 0, 0.41],
          [-0.264, radius + 0.004, radius + 0.004],
          [-0.188, radius + 0.01, radius + 0.009],
          [-0.159, radius + 0.004, radius + 0.004, 0, 0, 0.7],
        ],
        14,
      );
      for (let j = 0; j < 2; j++) {
        const path = [];
        for (let i = 0; i <= 16; i++) {
          const t = i / 16,
            a = 2 * PI * t;
          const r = radius + 0.005 + j * 0.005;
          path.push([r * cos(a), -0.26 + 0.075 * j + 0.02 * sin(2 * a + j), r * sin(a), 0.0054]);
        }
        cord(wrist, p.trim, braid, path, 4);
      }
      oval(wrist, p.trim, gold, (radius + 0.008) * side, -0.219, 0, 0.013, 0.023, 0.019, 8);
    }
    const edge = [];
    for (let j = 0; j <= 16; j++) {
      const a = (PI * j) / 16;
      edge.push([side * 0.248 * sin(a), 0.136 - 0.019 * cos(a) + 0.007 * sin(a * 5), 0.183 * cos(a), 0.01]);
    }
    cord(chest, p.trim, braid, edge, 5);
  }
  const offset = p.bag === 'water' ? -0.123 : p.bag === 'folio' ? 0.116 : 0.019;
  const z = offset === 0.019 ? -0.201 : -0.181;
  for (const s of sides) {
    const tail = [
      [offset, 0.131, z, 0.021],
      [offset + s * 0.068, 0.161, z - 0.007, 0.022],
      [offset + s * 0.086, 0.12, z - 0.015, 0.019],
      [offset + s * 0.019, 0.107, z - 0.033, 0.021],
      [offset + s * 0.053, 0.056, z - 0.045, 0.016],
      [offset + s * 0.093, -0.006, z - 0.074, 0.014],
      [offset + s * 0.15, -0.079 + 0.022 * s, z - 0.125, 0.006],
    ];
    cord(chest, p.sash, damask, tail, 6);
    cord(
      chest,
      p.trim,
      braid,
      tail.map(([x, y, z, r]) => [x, y, z - r, 0.0039]),
      4,
    );
  }
  oval(chest, p.trim, gold, offset, 0.12, z - 0.045, 0.043, 0.039, 0.019, 10, 4);
  oval(chest, band, leather, offset, 0.12, z - 0.061, 0.031, 0.028, 0.01, 9, 3);
  if (p.wrap === mantle || p.wrap === shoulder) return;
  // Follow the shoulder with a stitched, edge-bound back panel. Ties sit
  // beyond the outermost point of the coat, alongside the bag's straps.
  const yoke = [
    [0.706, 0.115, 0.097, 0.073],
    [0.654, 0.244, 0.152, 0.096],
    [0.589, 0.265, 0.181, 0.099],
    [0.532, 0.173, 0.19, 0.149],
    [0.489, 0.062, 0.199, 0.19],
    [0.467, 0.003, 0.198, 0.198],
  ];
  for (const s of sides) {
    const rows = yoke.map(([y, w, d, r]) => [
      [s * w, y, -r, 0.82],
      [s * w * 0.5, y, -0.88 * d - 0.12 * r, 1],
      [0, y, -d, 0.93],
    ]);
    shape.sheet(chest, band, soft ? damask : leather, rows);
    cord(
      chest,
      p.trim,
      braid,
      rows.map(([q]) => [q[0], q[1], q[2] - 0.004, 0.007]),
      5,
    );
    oval(chest, p.trim, gold, s * 0.135, 0.574, -0.181, 0.016, 0.016, 0.01, 7);
  }
  oval(chest, p.trim, gold, 0, 0.557, -0.197, 0.047, 0.047, 0.009, 12, 4);
  oval(chest, p.coat, silk, 0, 0.557, -0.207, 0.034, 0.034, 0.007, 10, 4);
  oval(chest, p.trim, gold, 0, 0.557, -0.214, 0.016, 0.016, 0.006, 8, 3);
}

function cape(shape, p, ally) {
  if (!p.wrap) return null;
  const full = p.wrap === mantle;
  const woven = p.cloth ?? silk;
  const color = p.drape ?? (p.bag === 'rope' ? p.trim : ivory);
  drape(shape, color, p.bag === 'rope' ? ivory : p.trim, ally, p.wrap, woven);
  return full ? 0.178 : p.bag === 'water' ? 0.076 : 0.119;
}

export function dress(scene, kind, id) {
  const ally = kind === 'ally',
    base = localDress[id];
  // The opposing army in Panipat is already clad in green. Use cooler
  // indigo and a sky-blue head wrap on companions for separation.
  const panipat = id === 'in-panipat';
  const p = ally
    ? {
        ...base,
        coat: panipat ? 0x23438a : 0x2a6967,
        hat: panipat ? 0x70c4da : 0x44988a,
        sash: panipat ? 0x2a928d : 0x0e4747,
        drape: 0x167675,
        trim: 0xc5c481,
      }
    : base;
  const n = ally ? 10 : 16,
    shape = sculpt(n);
  faceOf(shape, id, ally, p.face, p.hair, p.female);
  regionalPortrait(shape, id, p, ally);
  upperBody(shape, p, n);
  robe(shape, p, n);
  for (const s of sides) {
    legs(shape, p, n, s);
    arms(shape, p, n, s, ally);
  }
  luggage(shape, p, n);
  if (!ally) bindings(shape, p);
  const capeLength = cape(shape, p, ally);
  return {
    ...shape.build(scene, kind, ally ? 2 : 1),
    kind,
    friend: true,
    heavy: false,
    size: ally ? 0.947 : 1,
    width: p.female ? 0.897 : 0.957,
    shoulder: p.female ? 0.284 : 0.298,
    hem: p.hem,
    capeLength,
  };
}
