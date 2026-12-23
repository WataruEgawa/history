import { inherit } from './variants.js';
import { handOf, sandal, elbowFolds, bootSeams } from './actor-anatomy.js';
// Human opponents use the same proportions and gait as witnesses. A lower
// radial tessellation lets a full formation fit one indexed draw per rank.
import {
  sculpt,
  skin,
  silk,
  gold,
  hairFiber,
  leather,
  braid,
  mail,
  brocade,
  lamella,
  quilt,
} from './actor-forms.js';
import { armies, headwear, insignia } from './actor-armies.js';
import { faceOf, beard } from './actor-portrait.js';
import { captainColors, dressCaptain } from './actor-captains.js';
import { robe } from './actor-attire.js';

const sides = [-1, 1];
const body = 'chest',
  head = 'head',
  hide = 0x503022,
  dark = 0x2e1d1b;
const cap = { soldier: 20, officer: 3, runner: 3, guard: 2, boss: 1 };
const scale = { soldier: 0.976, officer: 1.012, runner: 0.948, guard: 1.092, boss: 1.18 };

function portrait(shape, p, n, veteran) {
  const { loft, cord, oval } = shape;
  const c = p.skin,
    hair = p.hair;
  const profile = veteran ? [1.12, 1.043, 0.161, 0.035, 0.006] : [1.04, 0.996, 0.163, 0.033, 0.005];
  faceOf(shape, null, !p.captain, c, hair, false, p.profile ?? profile);
  loft(
    head,
    hair,
    hairFiber,
    [
      [0.034, 0.086, 0.071, -0.047],
      [0.06, 0.115, 0.088, -0.051],
      [0.104, 0.132, 0.111, -0.041],
      [0.205, 0.136, 0.137, -0.029],
      [0.267, 0.116, 0.114, -0.034],
      [0.298, 0.03, 0.049, -0.041],
    ],
    n,
  );
  for (const s of sides) {
    if (!p.coif) {
      for (let j = 0; j < 2; j++) {
        const x = s * (0.107 - 0.048 * j);
        cord(
          head,
          hair,
          hairFiber,
          [
            [x, 0.159, -0.09 - 0.037 * j, 0.018],
            [x * 0.92, 0.088, -0.086 - 0.039 * j, 0.027],
            [x * 0.78, 0.012 + 0.02 * j, -0.062 - 0.046 * j, 0.003],
          ],
          4,
        );
      }
    }
    if (!p.coif && p.style !== 'bronze' && !(p.captain && p.beard))
      cord(
        'whiskers',
        hair,
        hairFiber,
        [
          [s * 0.001, 0.078, 0.127, 0.007],
          [s * 0.028, 0.074, 0.126, 0.009],
          [s * 0.051, 0.063, 0.113, 0.007],
          [s * 0.059, 0.048, 0.105, 0.001],
        ],
        4,
      );
    if (p.beard && !p.captain) {
      cord(
        'whiskers',
        hair,
        hairFiber,
        [
          [s * 0.103, 0.093, 0.036, 0.012],
          [s * 0.086, 0.043, 0.079, 0.023],
          [s * 0.066, 0.014, 0.09, 0.027],
          [0, -0.039, 0.087, 0.023],
        ],
        5,
      );
    }
  }
  if (p.captain && p.beard) beard(shape, hair, p.beard, false);
  else if (p.beard)
    loft(
      'whiskers',
      hair,
      hairFiber,
      [
        [-0.056, 0.018, 0.022, 0.085],
        [-0.031, 0.057, 0.06, 0.069],
        [0.027, 0.089, 0.089, 0.041],
        [0.045, 0.089, 0.083, 0.029],
      ],
      n,
      0.047,
    );
  if (p.style !== 'kabuto') headwear(shape, p, n, veteran);
}

function torso(shape, p, n, guard, officer, runner) {
  const { loft, cord, oval } = shape;
  loft(
    body,
    p.skin,
    skin,
    [
      [0.635, 0.149, 0.109],
      [0.718, 0.116, 0.101],
      [0.781, 0.078, 0.078, 0, 0, 0.68],
      [0.894, 0.072, 0.068, 0, 0, 0.45],
    ],
    n,
  );
  loft(
    body,
    p.coat,
    p.armor ?? p.material,
    [
      [-0.058, 0.243, 0.163],
      [0.074, 0.23, 0.171],
      [0.155, 0.221, 0.156, 0, 0, 0.69],
      [0.26, 0.218, 0.152],
      [0.426, 0.264, 0.183, 0.006],
      [0.538, 0.289, 0.185, 0.013],
      [0.605, 0.297, 0.152, 0.01],
      [0.659, 0.261, 0.123],
      [0.717, 0.111, 0.078],
    ],
    n,
    0.018,
  );
  loft(
    body,
    p.collar,
    braid,
    [
      [0.68, 0.139, 0.126],
      [0.699, 0.119, 0.107],
      [0.722, 0.108, 0.097],
    ],
    n,
  );
  robe(shape, { ...p, motif: p.material, sash: p.collar }, n);
  const belt = p.style === 'pith' || p.slashed ? dark : p.collar;
  loft(
    body,
    belt,
    leather,
    [
      [0.027, 0.274, 0.201],
      [0.082, 0.254, 0.186],
      [0.119, 0.249, 0.177],
    ],
    n,
  );
  loft(
    body,
    guard ? 0xd49542 : p.trim,
    braid,
    [
      [0.083, 0.26, 0.193],
      [0.113, 0.256, 0.183],
    ],
    n,
  );
  oval(body, p.trim, gold, 0, 0.078, 0.198, 0.045, 0.037, 0.011, 6, 3);
  // A separate folded flap, cord closure and two belt loops catch the light
  // on the flank as soldiers turn. Keep the common rank within 16-bit limits.
  if (!runner) {
    const pouch = officer ? 0x743f24 : 0x432920;
    loft(
      body,
      pouch,
      leather,
      [
        [-0.066, 0.049, 0.027, 0.12, -0.234, 0.46],
        [-0.052, 0.088, 0.047, 0.129, -0.235],
        [0.049, 0.085, 0.053, 0.132, -0.228],
        [0.084, 0.061, 0.026, 0.128, -0.223],
      ],
      7,
    );
    cord(
      body,
      p.trim,
      braid,
      [
        [-0.302, 0.069, 0.164, 0.007],
        [-0.248, 0.006, 0.185, 0.01],
        [-0.153, 0.059, 0.165, 0.006],
      ],
      4,
    );
    for (const s of sides)
      cord(
        body,
        hide,
        leather,
        [
          [0.121 * s, 0.134, 0.156, 0.014],
          [0.129 * s, 0.068, 0.178, 0.016],
          [0.135 * s, 0.023, 0.168, 0.014],
        ],
        4,
      );
  }
  if (guard && !p.captain) {
    // Additional officer and guard embellishment is kept off the common
    // foot soldiers so the important opponents read through a crowd.
    for (const s of sides) {
      cord(
        body,
        p.collar,
        silk,
        [
          [s * 0.214, 0.638, -0.02, 0.054],
          [s * 0.158, 0.581, 0.148, 0.061],
          [s * 0.057, 0.496, 0.176, 0.044],
          [0, 0.473, 0.188, 0.048],
        ],
        7,
      );
      oval(body, p.trim, gold, s * 0.154, 0.576, 0.181, 0.034, 0.037, 0.017, 7);
    }
  }
  if (runner) {
    loft(
      body,
      0xd4271e,
      silk,
      [
        [0.642, 0.17, 0.143],
        [0.707, 0.188, 0.153],
        [0.764, 0.161, 0.144],
        [0.783, 0.107, 0.104],
      ],
      n,
      0.039,
    );
    const chain = [],
      rows = [];
    for (let i = 0; i <= 8; i++) {
      const w = 0.081 + 0.004 * i;
      chain.push('cloth' + i);
      rows.push([
        [-w, 0.017, 0, 0.74],
        [-w * 0.46, 0.004, 0.014],
        [0, -0.009, -0.012, 0.83],
        [w * 0.48, 0.016, 0],
        [w, 0.022, 0, 0.81],
      ]);
    }
    shape.sheet(chain, 0xed1d18, silk, rows);
    shape.sheet(
      chain,
      0xfa7925,
      braid,
      rows.map(([a, b]) => [
        [a[0], a[1] + 0.004, a[2]],
        [a[0] + 0.013, a[1] + 0.002, b[2]],
      ]),
    );
  }
  insignia(shape, p, n, guard, officer);
}

function arms(shape, p, n, s, veteran, guard) {
  const { loft, oval, cord } = shape;
  const arm = 'arm' + s,
    hand = 'hand' + s;
  const fabric = p.coif ? mail : p.style === 'felt' ? brocade : silk;
  const r = guard ? 0.143 : 0.122;
  const bare = p.bare;
  loft(
    arm,
    bare ? p.skin : p.sleeves,
    bare ? skin : fabric,
    [
      [-0.408, 0.067, 0.066],
      [-0.321, 0.089, 0.084],
      [-0.232, 0.105, 0.104, 0.011],
      [-0.09, r, 0.109],
      [0.024, r, 0.114],
      [0.092, 0.064, 0.065],
      [0.108, 0.012, 0.014],
    ],
    n,
    0.017,
  );
  if (bare || p.slashed) {
    loft(
      arm,
      p.sleeves,
      silk,
      [
        [p.slashed ? -0.204 : -0.129, 0.135, 0.127],
        [-0.077, 0.141, 0.143],
        [0.029, 0.122, 0.136],
        [0.086, 0.097, 0.089],
        [0.111, 0.006, 0.009],
      ],
      n,
      0.044,
    );
    if (p.slashed)
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.079;
        cord(
          arm,
          p.coat,
          silk,
          [
            [s * 0.077, 0.079, x * 0.71, 0.018],
            [s * (0.148 - i * i * 0.024), -0.041, x, 0.022],
            [s * (0.132 - i * i * 0.024), -0.184, x, 0.007],
          ],
          4,
        );
      }
  }
  if (p.tassets || (guard && p.shoulders)) {
    for (let i = 0; i < 3; i++) {
      const y = 0.067 - i * 0.078;
      loft(
        arm,
        p.coat,
        p.material,
        [
          [y - 0.072, 0.158, 0.166],
          [y, 0.153, 0.154],
          [y + 0.049, 0.097, 0.09],
          [y + 0.058, 0.01, 0.01],
        ],
        n,
      );
      loft(
        arm,
        p.trim,
        braid,
        [
          [y - 0.071, 0.164, 0.169],
          [y - 0.06, 0.161, 0.165],
        ],
        n,
      );
    }
  }
  const exposed = bare || p.coif;
  loft(
    hand,
    exposed ? p.skin : p.sleeves,
    exposed ? skin : fabric,
    [
      [-0.354, 0.054, 0.057],
      [-0.263, 0.076, 0.069],
      [-0.122, 0.093, 0.092],
      [-0.025, 0.083, 0.086],
      [0.046, 0.061, 0.063],
    ],
    n,
    0.013,
  );
  if (!exposed || guard) {
    loft(
      hand,
      p.cuffs ? p.trim : hide,
      braid,
      [
        [-0.361, 0.064, 0.067],
        [-0.329, 0.078, 0.072],
        [-0.28, 0.08, 0.077],
      ],
      n,
    );
  }
  if (!exposed && !p.tassets) elbowFolds(shape, s, p.sleeves, fabric);
  handOf(shape, s, p.skin, p.captain && p.style !== 'kabuto' ? 2 : veteran ? 1 : 0);
}

// Legwear by campaign: [kind, main colour, second colour, sole or lacing].
const legwear = {
  'jp-honnoji': ['splint', 0x27303f, 0x4a4f58, 0xb39a68],
  'gr-marathon': ['shoe', 0x9a5a2c, 0xd0a04a, 0x4a2c1a],
  'mx-fall': ['shoe', 0x3f2a20, 0x8e2f25, 0x1f1613],
  'gb-hastings': ['wraps', 0xa99b7c, 0x7d6f55, 0x4c3323],
  'iq-mongols': ['boot', 0x6d3a22, 0xd9b45e, 0xe4d8bd],
  'jp-bunei': ['boot', 0x2f2b2c, 0xa8482e, 0xd9cdb2],
  'tr-istanbul': ['boot', 0xc08a2c, 0x7a2b22, 0x3a2115],
  'in-panipat': ['boot', 0x8c3b28, 0xe0b85a, 0x3a2115],
  'pe-cajamarca': ['shoe', 0x2f2420, 0x5c3b27, 0x1f1613],
  'et-adwa': ['gaiter', 0xcfc4a2, 0x4a3524, 0x17130f],
};
inherit(legwear, 'legwear');
function footwear(shape, p, n, s, id, veteran) {
  const { loft, cord } = shape;
  const shin = 'calf' + s,
    foot = 'foot' + s;
  // Captains and officers rode, so the armies in shoes give them tall boots.
  let [kind, main, second, sole] = legwear[id];
  if (kind === 'shoe' && p.captain) kind = 'boot';
  const calf = [
    [-0.534, 0.07, 0.078],
    [-0.429, 0.073, 0.081],
    [-0.287, 0.096, 0.111, -0.021],
    [-0.161, 0.105, 0.121, -0.018],
  ];
  const last = kind === 'boot' ? 0.094 : 0.085;
  loft(
    foot,
    sole,
    leather,
    [
      [-0.125, last - 0.004, 0.158, 0.058],
      [-0.112, last + 0.004, 0.172, 0.061],
      [-0.09, last + 0.003, 0.17, 0.061],
    ],
    n,
  );
  loft(
    foot,
    kind === 'wraps' || kind === 'splint' || kind === 'gaiter' ? second : main,
    kind === 'splint' ? silk : leather,
    [
      [-0.093, last - 0.002, 0.164, 0.059],
      [-0.05, last, 0.15, 0.062],
      [-0.012, last - 0.007, 0.121, 0.038],
      [0.032, last - 0.014, 0.093, 0.012],
      [0.067, 0.066, 0.075],
      [0.079, 0.016, 0.019],
    ],
    n,
  );
  if (kind === 'boot') {
    loft(shin, main, leather, [[-0.545, 0.084, 0.092], [-0.43, 0.081, 0.089], [-0.287, 0.102, 0.119, -0.021], [-0.135, 0.116, 0.133, -0.016]], n); // prettier-ignore
    loft(shin, second, braid, [[-0.176, 0.117, 0.134, -0.016], [-0.122, 0.12, 0.137, -0.016]], n); // prettier-ignore
    // The point of a rider's boot curls up in front of the toes.
    if (id !== 'gr-marathon' && id !== 'mx-fall' && id !== 'pe-cajamarca')
      cord(foot, main, leather, [[0, -0.075, 0.185, 0.045], [0, -0.055, 0.238, 0.03], [0, -0.01, 0.268, 0.008]], 5); // prettier-ignore
    bootSeams(shape, foot, shin, second);
    return;
  }
  if (kind === 'shoe') {
    // A low shoe leaves the hose or trousers visible to the ankle.
    loft(shin, second, braid, [[-0.545, 0.072, 0.08], [-0.508, 0.077, 0.084]], n); // prettier-ignore
    cord(foot, second, leather, [[-0.083, 0.022, 0.03, 0.012], [0, 0.034, 0.098, 0.014], [0.083, 0.022, 0.03, 0.012]], 5); // prettier-ignore
    return;
  }
  loft(shin, main, kind === 'gaiter' ? leather : quilt, calf, n);
  if (kind === 'wraps') {
    // Slanting turns of woollen cloth, wound from the ankle to the knee.
    for (let i = 0; i < 6; i++) {
      const y = -0.515 + i * 0.061,
        r = 0.076 + 0.031 * Math.sin((i / 5) * 1.45);
      cord(shin, i % 2 ? second : 0xc0b391, braid, [[-r, y + 0.016, -0.006, 0.014], [0, y - 0.012, r + 0.004, 0.015], [r, y + 0.016, -0.006, 0.014]], 4); // prettier-ignore
    }
  } else if (kind === 'splint') {
    // Iron splints tied over navy cloth, with straw sandals under the tabi.
    for (const x of veteran ? [-0.052, -0.018, 0.018, 0.052] : [-0.032, 0.032])
      cord(shin, second, lamella, [[x * 0.8, -0.5, 0.08, 0.011], [x, -0.32, 0.102 - Math.abs(x) * 0.5, 0.013], [x * 1.1, -0.17, 0.109 - Math.abs(x) * 0.6, 0.011]], 4); // prettier-ignore
    for (const y of veteran ? [-0.45, -0.23] : []) loft(shin, p.trim, braid, [[y - 0.01, 0.098, 0.1, 0.0], [y + 0.01, 0.1, 0.104, 0.0]], n); // prettier-ignore
    for (const q of veteran ? [-1, 1] : [])
      cord(foot, sole, braid, [[q * 0.088, -0.09, 0.05, 0.012], [q * 0.05, 0.005, 0.1, 0.012], [0, -0.03, 0.17, 0.012]], 4); // prettier-ignore
  } else {
    // Canvas gaiters buttoned on the outer side and strapped under the shoe.
    loft(shin, main, leather, [[-0.55, 0.09, 0.106, 0.008], [-0.5, 0.082, 0.092]], n); // prettier-ignore
    loft(shin, second, leather, [[-0.184, 0.107, 0.123, -0.018], [-0.158, 0.108, 0.124, -0.018]], n); // prettier-ignore
    for (let i = 0; i < (veteran ? 6 : 4); i++) {
      const y = -0.5 + (i * 0.3) / (veteran ? 5 : 3);
      shape.oval(shin, 0x2a211b, leather, s * (0.082 + 0.022 * (i / 5)), y, 0.03, 0.01, 0.01, 0.01, 4, 3); // prettier-ignore
    }
  }
}

function legs(shape, p, n, s, veteran, id) {
  const { loft, cord } = shape;
  const thigh = 'thigh' + s,
    shin = 'calf' + s,
    foot = 'foot' + s;
  const bare = p.bare;
  const c = bare ? p.skin : p.trousers;
  const fabric = bare ? skin : silk;
  const puff = p.flared || p.slashed ? (p.captain ? 0.016 : 0.031) : 0;
  loft(
    thigh,
    c,
    fabric,
    [
      [-0.572, 0.072, 0.077],
      [-0.484, 0.094, 0.1],
      [-0.424, 0.113 + puff, 0.115 + puff],
      ...(p.hem > 0.31
        ? [
            [-0.352, 0.102, 0.099],
            [-0.286, 0.084, 0.078],
            [-0.224, 0.044, 0.041],
          ]
        : [
            [-0.28, 0.108 + puff * 0.55, 0.113 + puff * 0.51],
            [-0.176, 0.092, 0.097],
            [-0.099, 0.049, 0.056],
          ]),
    ],
    n,
    puff,
  );
  loft(
    shin,
    c,
    fabric,
    [
      [-0.552, 0.05, 0.054],
      [-0.441, 0.067, 0.073],
      [-0.241, 0.096, 0.106, -0.023],
      [-0.159, 0.099, 0.106, -0.017],
      [-0.065, 0.081, 0.092],
      [0.022, 0.091, 0.098],
      [0.078, 0.023, 0.023],
    ],
    n,
  );
  if (bare) {
    loft(
      shin,
      hide,
      leather,
      [
        [-0.513, 0.067, 0.08],
        [-0.462, 0.071, 0.086],
      ],
      n,
    );
    loft(
      foot,
      dark,
      leather,
      [
        [-0.125, 0.084, 0.166, 0.06],
        [-0.111, 0.095, 0.18, 0.063],
        [-0.078, 0.094, 0.177, 0.063],
      ],
      n,
    );
    sandal(shape, foot, p.skin, veteran);
  } else footwear(shape, p, n, s, id, veteran);
}

// Named generals share the armies' tailoring, with a captain's plume and cape.
export function champion(scene, kind, id, look) {
  return troops(scene, kind, id, look);
}

export function troops(scene, kind, id, look) {
  const captain = kind === 'boss',
    ally = kind === 'ally',
    p = look
      ? { ...armies[id], ...look, captain: kind === 'hero', armor: look.bare ? undefined : lamella }
      : captain
        ? captainColors(id, armies[id])
        : armies[id],
    officer = kind === 'officer',
    guard = captain || kind === 'guard',
    runner = kind === 'runner';
  const veteran = officer || guard || !!look;
  const n = captain || look ? 14 : veteran ? 12 : 8;
  const shape = sculpt(n);
  portrait(shape, p, n, veteran);
  torso(shape, p, n, guard, officer, runner);
  for (const s of sides) {
    arms(shape, p, n, s, veteran, guard);
    legs(shape, p, n, s, veteran, id);
  }
  if (captain || (look && !ally)) dressCaptain(shape, p, n);
  return {
    ...shape.build(scene, kind, look ? (ally ? 2 : 1) : cap[kind]),
    kind,
    friend: !!look,
    human: true,
    heavy: guard,
    size: look ? (ally ? 0.96 : 1.02) : scale[kind],
    capeLength: p.capeLength,
    width: captain ? 1.094 : guard ? 1.071 : runner ? 0.892 : 0.988,
    shoulder: captain ? 0.326 : guard ? 0.319 : 0.301,
    hem: p.hem,
  };
}
