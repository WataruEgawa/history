// Costume palettes for fictional ranks on the opposing side of each chapter.
// They share the melee cast's skin, woven cloth and headwear meshes.
import {
  sculpt,
  silk,
  skin,
  hairFiber,
  leather,
  gold,
  braid,
  quilt,
  lacquer,
  walnut,
  rosewood,
  scales,
  mail,
  brocade,
} from './actor-forms.js';
import { headwear } from './actor-armies.js';
import { faceOf } from './actor-portrait.js';

const { sin, cos, min, max, abs } = Math;
const sides = [-1, 1];
const dark = 0x271b1d;
const brass = 0xe2ac5e;
export const outfits = {
  // Headwear, coat, breeches, hat, facings, weave, complexion
  'cn-chengpu': ['tassel', 0x7d3b2c, 0x4a332c, 0x6b4a34, 0xe0b45c, lacquer, 0xc08859],
  'cn-maling': ['tassel', 0x5c3a5a, 0x3b2f3c, 0x4a3b3a, 0xd9a34c, scales, 0xc08859],
  'cn-changping': ['tassel', 0x2f5a56, 0x3b3f42, 0x4c4a44, 0xd98f4c, scales, 0xc08859],
  'cn-diaoyu': ['fur', 0x3f5a78, 0x5a4236, 0x6a4632, 0xd9a34c, brocade, 0xba7e5b],
  'cn-xiangyang': ['fur', 0x7a5a34, 0x4a3a30, 0x5a3f2c, 0xc45a34, scales, 0xba7e5b],
  'gr-thermopylae': ['felt', 0x843551, 0x62334e, 0xd7a36d, 0xe2a34b, brocade, 0xb87652],
  'tr-issus': ['bronze', 0xe0c7a0, 0x722727, 0xc69148, 0x882224, quilt, 0xca8f68],
  'it-cannae': ['bronze', 0x753448, 0x6f4537, 0xb58752, 0xe2ae60, scales, 0xad714e],
  'tr-carrhae': ['bronze', 0x747579, 0x902e2e, 0x9b784d, 0xac3426, mail, 0xc58a68],
  'cn-guandu': ['tassel', 0x374557, 0x5b4039, 0x42343b, 0xc2472c, scales, 0xc08859],
  'fr-tours': ['turban', 0x166961, 0x52453f, 0xf7e3b5, 0xf2c36b, silk, 0xab7049],
  'jp-yashima': ['kabuto', 0x8a2821, 0x43343e, 0x342429, 0xf5c975, scales, 0xc58664],
  'in-tarain': ['wrapped', 0x345478, 0x653945, 0xd6b981, 0xb43b2e, brocade, 0xa66740],
  'gb-stirling': ['nasal', 0x8f2932, 0x4c3e39, 0x89878a, 0xf1dcc0, mail, 0xdc986b],
  'fr-crecy': ['cap', 0xc9b996, 0x4c3834, 0x787f87, 0xa32929, quilt, 0xe0a076],
  'tr-ankara': ['fur', 0x286576, 0x6d473d, 0x724838, 0xd0a24e, brocade, 0xba7e5b],
  'fr-agincourt': ['cap', 0x9f3429, 0x514136, 0x676d77, 0xe9ceb1, quilt, 0xdba37b],
  'it-solferino': ['shako', 0xe4d5b9, 0x617287, 0x272c37, 0x9f2d24, silk, 0xe0a277],
  'us-gettysburg': ['kepi', 0x878889, 0x646874, 0x767782, 0xc59d53, silk, 0xd7976b],
  'nz-orakau': ['kepi', 0x253956, 0x262f45, 0x273449, 0xc35342, silk, 0xd39876],
  'jp-goryokaku': ['jingasa', 0x283551, 0x323e54, 0x282533, 0xe4b462, silk, 0xc58f6d],
  'fr-sedan': ['spike', 0x25355d, 0x484356, 0x25212a, 0xbe352d, silk, 0xd99e75],
  'za-isandlwana': ['pith', 0xbb3024, 0x29324a, 0xe2d7b3, 0xf5e1bd, silk, 0xdba27d],
};

function uniform(shape, stage, n) {
  const { loft, oval, cord, sheet } = shape;
  const [style, coat, trousers, cap, trim, weave, face] = outfits[stage.id];
  const modern = stage.mode === 'scope';
  faceOf(shape, null, true, face, dark, false, [1.05, 1, 0.16, 0.034, 0.007]);
  oval('head', dark, hairFiber, 0, 0.159, -0.065, 0.137, 0.157, 0.106);
  if (style === 'kepi' || style === 'shako' || style === 'spike') {
    const tall = style === 'shako',
      spike = style === 'spike';
    const h = tall ? 0.491 : 0.353;
    loft('head', cap, spike ? lacquer : silk, [
      [0.175, 0.134, 0.147],
      [0.22, 0.146, 0.155],
      [h - 0.016, spike ? 0.065 : 0.15, spike ? 0.07 : 0.161, -0.032],
      [h, 0.002, 0.002, -0.032],
    ]);
    oval('head', dark, leather, 0, 0.18, 0.12, 0.134, 0.017, 0.1);
    oval('head', brass, gold, 0, 0.247, 0.149, 0.032, 0.034, 0.007);
    loft('head', trim, braid, [
      [0.194, 0.147, 0.16],
      [0.213, 0.148, 0.16],
    ]);
    if (spike)
      loft('head', brass, gold, [
        [0.316, 0.081, 0.089],
        [0.379, 0.043, 0.046],
        [0.49, 0.002, 0.002],
      ]);
  } else if (style === 'kabuto') {
    oval('head', cap, lacquer, 0, 0.226, -0.03, 0.17, 0.154, 0.175);
    oval('head', dark, lacquer, 0, 0.205, 0.1, 0.178, 0.018, 0.122);
    for (let i = 0; i < 4; i++) {
      const k = 0.191 + i * 0.015;
      oval('head', i % 2 ? coat : cap, scales, 0, 0.162 - i * 0.05, -0.098, k, 0.047, 0.153);
    }
    for (const s of sides)
      cord('head', brass, gold, [
        [0, 0.24, 0.174, 0.025],
        [s * 0.15, 0.31, 0.156, 0.036],
        [s * 0.237, 0.471, 0.087, 0.002],
      ]);
  } else headwear(shape, { style, coat, cap, trim }, n, false);

  const hem = modern ? -0.205 : -0.321;
  loft('chest', face, skin, [
    [0.6, 0.115, 0.1],
    [0.811, 0.077, 0.077],
  ]);
  loft(
    'chest',
    coat,
    weave,
    [
      [hem, 0.318, 0.216],
      [0, 0.242, 0.164],
      [0.136, 0.21, 0.152],
      [0.379, 0.255, 0.168],
      [0.539, 0.279, 0.179],
      [0.626, 0.289, 0.143],
      [0.69, 0.098, 0.093],
    ],
    n,
    0.025,
  );
  loft('chest', trim, braid, [
    [hem, 0.322, 0.222],
    [hem + 0.041, 0.321, 0.219],
  ]);
  loft('chest', trim, braid, [
    [0.645, 0.163, 0.15],
    [0.673, 0.124, 0.12],
    [0.731, 0.106, 0.099],
  ]);
  loft('chest', dark, leather, [
    [0.015, 0.259, 0.198],
    [0.106, 0.237, 0.181],
  ]);
  oval('chest', brass, gold, 0, 0.059, 0.19, 0.05, 0.038, 0.015);
  const sash = modern ? (style === 'pith' ? 0xffe7c8 : 0x463128) : trim;
  cord('chest', sash, modern ? leather : braid, [
    [-0.215, 0.651, 0.093, 0.036],
    [-0.13, 0.545, 0.166, 0.041],
    [0.02, 0.354, 0.174, 0.042],
    [0.202, 0.11, 0.093, 0.032],
  ]);
  if (modern)
    for (let j = 0; j < 6; j++)
      oval('chest', brass, gold, 0, 0.159 + j * 0.089, 0.173, 0.013, 0.013, 0.008, 6);
  for (const s of sides) {
    const arm = 'arm' + s,
      hand = 'hand' + s,
      leg = 'thigh' + s,
      calf = 'calf' + s;
    loft(
      arm,
      coat,
      modern ? silk : quilt,
      [
        [-0.359, 0.079, 0.081],
        [-0.254, 0.094, 0.093],
        [-0.117, 0.106, 0.11],
        [0, 0.111, 0.123],
        [0.075, 0.095, 0.087],
        [0.105, 0.015, 0.02],
      ],
      8,
    );
    oval(arm, trim, braid, 0, 0.082, 0, 0.105, 0.034, 0.127);
    loft(
      hand,
      modern ? coat : dark,
      modern ? silk : leather,
      [
        [-0.299, 0.061, 0.059],
        [-0.189, 0.076, 0.077],
        [-0.071, 0.09, 0.094],
        [0.017, 0.083, 0.081],
        [0.048, 0.028, 0.031],
      ],
      8,
    );
    loft(
      hand,
      trim,
      braid,
      [
        [-0.29, 0.068, 0.067],
        [-0.23, 0.077, 0.076],
      ],
      8,
    );
    oval(hand, face, skin, 0, -0.345, 0, 0.071, 0.092, 0.062, 8);
    oval(hand, face, skin, -s * 0.046, -0.34, 0.035, 0.035, 0.056, 0.032, 6);
    loft(
      leg,
      trousers,
      silk,
      [
        [-0.484, 0.091, 0.092],
        [-0.29, 0.117, 0.119],
        [-0.094, 0.141, 0.135],
        [0.056, 0.119, 0.108],
      ],
      8,
    );
    loft(
      calf,
      dark,
      leather,
      [
        [-0.443, 0.069, 0.071],
        [-0.34, 0.071, 0.075],
        [-0.137, 0.096, 0.114],
        [0.032, 0.1, 0.106],
      ],
      8,
    );
    loft(
      calf,
      trousers,
      silk,
      [
        [-0.159, 0.106, 0.121],
        [-0.069, 0.121, 0.118],
        [0.069, 0.093, 0.09],
      ],
      8,
    );
    oval('foot' + s, dark, leather, 0, 0.066, 0.067, 0.098, 0.08, 0.173, 8);
  }
  // A separate overcoat, with two stitched gold bands, marks the captain.
  for (let i = 0; i < 4; i++) {
    const base = [0.07, 0.105, 0.149, 0.186, 1.152];
    sheet(
      'mantle',
      i === 1 || i === 3 ? 0x762424 : brass,
      i % 2 ? brocade : braid,
      [base[i], base[i + 1]].map((y) =>
        Array.from({ length: 13 }, (_, j) => [
          (j - 6) * (0.073 - 0.021 * y),
          y,
          0.028 * cos(j * 1.52) + 0.122 * y,
        ]),
      ),
    );
  }
  // Rank sash and pennants are separate from unit size and skin.
  for (const [name, color] of [
    ['standard', 0xb92920],
    ['dispatch', 0x087a64],
  ]) {
    cord(name, dark, leather, [
      [0, -0.21, 0, 0.022],
      [0, 1.37, 0, 0.022],
    ]);
    oval(name, brass, gold, 0, 1.382, 0, 0.042, 0.056, 0.042, 6);
    for (let i = 0; i < 3; i++) {
      const top = i === 0 ? 1.33 : i === 1 ? 1.143 : 1.095;
      const bottom = i === 0 ? 1.143 : i === 1 ? 1.095 : 0.919;
      sheet(
        name,
        i === 1 ? 0xffe7b1 : color,
        silk,
        [top, bottom].map((h) =>
          Array.from({ length: 9 }, (_, j) => [j * 0.068, h - j * 0.009, 0.05 * sin(j * 0.91)]),
        ),
      );
    }
  }
}

// Nonfunctional stage silhouettes. The same lacquer, stitched wrap and brass
// ornaments appear on the foreground illustration and the troops' props.
function ornament(shape, modern, trim, front = false) {
  const { cord, oval } = shape;
  const name = 'ornament';
  if (modern) {
    cord(
      name,
      0x80422a,
      walnut,
      [
        [-0.735, -0.13, 0, 0.002, 0.002],
        [-0.733, -0.13, 0, 0.09, 0.048],
        [-0.72, -0.13, 0, 0.097, 0.052],
        [-0.49, -0.059, 0, 0.089, 0.054],
        [-0.26, -0.02, 0, 0.061],
        [0.07, 0, 0, 0.077],
        [0.69, 0.018, 0, 0.049],
        [0.79, 0.019, 0, 0.007],
      ],
      front ? 20 : 10,
    );
    cord(
      name,
      0x3c414e,
      lacquer,
      [
        [-0.462, 0.038, 0, 0.002],
        [-0.46, 0.038, 0, 0.032],
        [0.09, 0.072, 0, 0.039],
        [0.98, 0.075, 0, 0.031],
        [0.982, 0.075, 0, 0.002],
      ],
      front ? 20 : 10,
    );
    if (front) {
      // Lock, breech and bolt, seen close beside the eye.
      cord(
        name,
        0x565d68,
        gold,
        [
          [-0.3, 0.05, 0, 0.002],
          [-0.298, 0.05, 0, 0.04],
          [-0.05, 0.062, 0, 0.044],
          [-0.048, 0.062, 0, 0.002],
        ],
        20,
      );
      cord(
        name,
        0x6b727c,
        gold,
        [
          [-0.2, 0.06, 0.03, 0.012],
          [-0.2, 0.05, 0.1, 0.01],
          [-0.2, 0.02, 0.12, 0.011],
        ],
        10,
      );
      oval(name, 0x6b727c, gold, -0.2, 0.01, 0.125, 0.02, 0.02, 0.02, 12, 6);
      cord(
        name,
        0x4a5058,
        lacquer,
        [
          [-0.24, -0.07, 0.0, 0.008],
          [-0.2, -0.13, 0, 0.007],
          [-0.1, -0.13, 0, 0.007],
          [-0.05, -0.06, 0, 0.008],
        ],
        8,
      );
    }
    for (const x of front ? [0.18, 0.47, 0.698] : [-0.33, 0.18, 0.47, 0.698])
      cord(
        name,
        brass,
        gold,
        [
          [x, -0.065, 0, 0.013],
          [x, -0.04, 0.058, 0.013],
          [x, 0.053, 0.057, 0.013],
          [x, 0.096, 0, 0.013],
          [x, 0.05, -0.06, 0.013],
          [x, -0.047, -0.05, 0.013],
        ],
        front ? 10 : 6,
      );
    oval(name, trim, braid, -0.531, -0.062, 0.052, 0.064, 0.044, 0.013);
    oval(name, brass, gold, -0.531, -0.062, 0.064, 0.03, 0.03, 0.006);
  } else {
    for (const s of sides) {
      const curve = [
        [0, 0, 0, 0.039],
        [0.014, s * 0.21, 0, 0.034],
        [-0.026, s * 0.434, 0, 0.034],
        [-0.143, s * 0.696, 0, 0.027],
        [-0.196, s * 0.842, 0, 0.02],
        [-0.162, s * 0.935, 0, 0.009],
      ];
      cord(name, 0x713216, rosewood, curve, 9);
      cord(
        name,
        brass,
        gold,
        curve.map(([x, y, z, r]) => [x + r * 0.95, y, z, r * 0.22]),
        5,
      );
      if (!front)
        cord(
          name,
          0xf0ddaf,
          braid,
          [
            [-0.16, 0, 0, 0.0038],
            [-0.162, s * 0.931, 0, 0.0038],
          ],
          4,
        );
      for (let j = 0; j < 15; j++) {
        const y = 0.024 * j;
        oval(name, j % 4 ? trim : brass, j % 4 ? braid : gold, 0.009, s * y, 0, 0.045, 0.014, 0.044, 8, 3);
      }
    }
  }
}

export function soldiers({ T, scene, stage, camera, quality, reducedMotion }) {
  const modern = stage.mode === 'scope';
  const shape = sculpt(quality === 'light' ? 8 : 12);
  const trim = outfits[stage.id][4];
  uniform(shape, stage, quality === 'light' ? 8 : 12);
  ornament(shape, modern, trim);
  const ranks = shape.build(scene, 'ranged · ' + stage.id, 7);
  const front = sculpt(14);
  ornament(front, modern, brass, true);
  if (modern) {
    // Open sights: a notch above the breech and a blade at the muzzle.
    for (const s of sides)
      front.cord(
        'ornament',
        0x22262c,
        lacquer,
        [
          [-0.02, 0.108, s * 0.022, 0.011],
          [-0.02, 0.146, s * 0.022, 0.011],
        ],
        5,
      );
    front.cord(
      'ornament',
      0x22262c,
      lacquer,
      [
        [0.94, 0.1, 0, 0.007],
        [0.94, 0.14, 0, 0.006],
      ],
      5,
    );
  } else {
    // The string, the arrow and the drawing hand each move on their own bone.
    for (const s of sides)
      front.cord(
        'string' + s,
        0xf0ddaf,
        braid,
        [
          [0, 0, 0, 0.0042],
          [0, 1, 0, 0.0042],
        ],
        4,
      );
    front.cord(
      'arrow',
      0x8a6238,
      rosewood,
      [
        [0, 0, 0, 0.0095],
        [1.02, 0, 0, 0.009],
      ],
      6,
    );
    front.cord(
      'arrow',
      0xb9bfc4,
      gold,
      [
        [1.01, 0, 0, 0.011],
        [1.05, 0, 0, 0.026],
        [1.15, 0, 0, 0.001],
      ],
      4,
    );
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3 + 0.5;
      front.cord(
        'arrow',
        i ? 0xe9e2d0 : trim,
        braid,
        [
          [0.05, 0.012 * cos(a), 0.012 * sin(a), 0.004],
          [0.09, 0.042 * cos(a), 0.042 * sin(a), 0.006],
          [0.23, 0.012 * cos(a), 0.012 * sin(a), 0.003],
        ],
        4,
      );
    }
    front.cord(
      'pull',
      0x273549,
      quilt,
      [
        [-1.5, -1.25, 0.42, 0.24],
        [-0.62, -0.38, 0.12, 0.15],
        [-0.34, -0.17, 0.05, 0.105],
        [-0.12, -0.05, 0.015, 0.068],
      ],
      10,
    );
    front.oval('pull', 0x8f5b41, skin, -0.055, -0.02, 0.01, 0.075, 0.066, 0.055);
    for (let i = 0; i < 3; i++)
      front.oval('pull', 0xa56a4c, skin, 0.004, 0.034 - i * 0.034, 0.014, 0.036, 0.017, 0.044);
  }
  // A stitched sleeve and glove anchor the foreground to the lower edge.
  const palm = modern ? 0.212 : -0.039;
  front.cord(
    'glove',
    0x273549,
    quilt,
    [
      [-0.8, -1.35, 0.5, 0.2],
      [-0.31, -0.43, 0.18, 0.14],
      [-0.15, -0.242, 0.11, 0.101],
      [0, -0.105, 0.064, 0.073],
    ],
    10,
  );
  front.oval('glove', 0x56362a, leather, 0, -0.064, 0.033, 0.098, 0.119, 0.075);
  for (let i = 0; i < 4; i++)
    front.oval(
      'glove',
      0x855136,
      leather,
      modern ? -0.065 + i * 0.043 : 0.045,
      modern ? -0.027 : 0.019 - 0.043 * i,
      modern ? -0.056 : 0.046,
      modern ? 0.025 : 0.054,
      modern ? 0.063 : 0.024,
      0.044,
    );
  front.oval('glove', 0x895439, leather, -0.035, 0.017, 0.078, 0.039, 0.074, 0.04);
  front.oval('glove', brass, gold, -0.072, -0.163, 0.131, 0.028, 0.028, 0.016);
  const hand = front.build(scene, 'foreground', 1);
  hand.mesh.material.fog = false;
  const root = new T.Matrix4(),
    local = new T.Matrix4();
  const point = new T.Vector3(),
    scale = new T.Vector3(),
    q = new T.Quaternion();
  const euler = new T.Euler(0, 0, 0, 'YXZ');
  function place(out, parent, x, y, z, rx = 0, ry = 0, rz = 0, size = 1) {
    q.setFromEuler(euler.set(rx, ry, rz));
    local.compose(point.set(x, y, z), q, scale.setScalar(size));
    if (parent) out.multiplyMatrices(parent, local);
    else out.copy(local);
  }
  const shade = new T.CircleGeometry(1, 16);
  const alpha = [1, 1, 1, 0.75];
  for (let i = 1; i < shade.attributes.position.count; i++) alpha.push(1, 1, 1, 0);
  shade.setAttribute('color', new T.Float32BufferAttribute(alpha, 4));
  const stain = new T.InstancedMesh(
    shade,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      color: 0x100914,
      polygonOffset: true,
      polygonOffsetUnits: -1,
      polygonOffsetFactor: -1,
    }),
    7,
  );
  stain.frustumCulled = false;
  scene.add(stain);
  const blank = 0.0001;
  function pose(f, time, runner) {
    const slot = ranks.count++;
    const b = ranks.rigs[slot];
    const moving = runner ? 1 : min(1, max(0, 1 - f.alive / 3.2) + 4 * abs(f.facing));
    const beat = runner ? time * 9 : f.seed + f.alive * (f.swift ? 10 : 7.9);
    const step = sin(beat) * moving;
    const swing = (runner ? 1 : f.facing > 0 ? 1 : -1) * step;
    const flash = runner ? 0 : f.flash;
    const warn = runner ? 0 : f.warn;
    const heading = runner ? 1.33 : Math.atan2(camera.position.x - f.worldX, camera.position.z - f.worldZ);
    const lean = runner ? 0 : (reducedMotion ? 0.5 : 1) * (f.facing * 2.41 - 0.08 * flash);
    const stride = 0.061 * abs(step);
    // A beaten man's knees give way; he falls back and lies where he fell.
    const drop = f.down === undefined ? 0 : min(1, f.down / 0.62);
    const fallen = drop * drop * (3 - 2 * drop);
    const sink = f.down > 3.4 ? (f.down - 3.4) * 0.5 : 0;
    const bob = 0.025 * abs(step) - 0.053 * warn - 0.04 * flash - 0.73 * fallen - sink;
    place(
      root,
      null,
      f.worldX,
      f.worldY + (0.945 + bob) * f.size,
      f.worldZ,
      -1.5 * fallen,
      heading + lean,
      0.16 * fallen * (f.side || 1),
      f.size,
    );
    place(b.chest, root, 0, 0, 0, 0.11 * moving - 0.14 * flash, 0.106 * step - 0.36 * lean, 0.02 * step);
    place(b.head, b.chest, 0, 0.742, 0.034, -0.034 - 0.069 * moving + 0.02 * cos(beat), -0.59 * lean);
    b.eyes.copy(b.head);
    place(b.mantle, b.chest, 0, -0.568, -0.341, 0.018 * cos(beat), 0.087 * step, 0, f.boss ? 1 : blank);
    place(
      b.standard,
      b.chest,
      0.25,
      0.1,
      -0.22,
      -0.146,
      0.18 * sin(time * 4),
      0.045,
      f.boss || f.seal ? 1 : blank,
    );
    place(b.dispatch, b.chest, -0.24, 0.16, -0.22, -0.19, 0.53 * sin(time * 3), 0.19, runner ? 1 : blank);
    const free = runner || f.role === 'runner';
    for (const s of sides) {
      const phase = s * step;
      const slack = fallen * (s > 0 ? 0.75 : 0.3) + 1.1 * sin(drop * Math.PI);
      const bend = slack + 0.21 + 0.63 * max(0, -phase) + warn * 0.38;
      const shift = -0.105 + phase * 0.5 + 0.55 * bend;
      place(b['thigh' + s], root, s * 0.141, 0.016, 0, -shift, 0, s * (0.14 - 0.07 * moving));
      place(b['calf' + s], b['thigh' + s], 0, -0.454, 0, bend);
      place(b['foot' + s], b['calf' + s], 0, -0.465, 0, shift - bend, s * 0.106, -s * 0.118);
      const arm = b['arm' + s],
        wrist = b['hand' + s];
      const armSwing = free ? -0.59 * s * swing : 0.035 * step;
      place(
        arm,
        b.chest,
        0.277 * s,
        0.565,
        0,
        0.09 + armSwing + 0.3 * fallen,
        0,
        s * ((free ? 0.16 : 0.22) + fallen * (s > 0 ? 1.25 : 0.7)),
      );
      place(
        wrist,
        arm,
        0,
        -0.327,
        0,
        -(free ? 0.932 : 1.712 + 0.269 * warn) * (1 - 0.72 * fallen),
        free ? 0 : -s * 0.29,
      );
    }
    const shift = 0.095 * warn + 0.015 * step;
    if (modern) place(b.ornament, b.chest, 0, 0.232 + shift, 0.37, 0, 0, 0.238, free ? blank : 1);
    else place(b.ornament, b.chest, 0.265, 0.212 + shift, 0.31, 0.14, 0.36, -0.19, free ? blank : 1);
    ranks.flashes[slot] = flash * 0.34;
    ranks.tone[slot] = 0.19 * sin((f.seed || 1) * 4.11);
    local.makeRotationX(-Math.PI / 2);
    local.scale(scale.set(0.78 * f.size + stride, 0.5 * f.size, 1));
    local.setPosition(f.worldX, f.worldY + 0.042, f.worldZ);
    stain.setMatrixAt(slot, local);
  }
  function draw(state, focus) {
    stain.count = 0;
    for (const f of state.targets) pose(f, state.time, false);
    if (state.escort) pose(state.escort, state.time, true);
    for (const f of state.fallen.slice(-(7 - ranks.count))) if (ranks.count < 7) pose(f, state.time, false);
    stain.count = ranks.count;
    stain.instanceMatrix.needsUpdate = true;
    ranks.apply();
    const h = 2 * Math.tan((camera.fov * Math.PI) / 360);
    const unit = h * min(1, camera.aspect);
    const recoil = reducedMotion ? state.kick * 0.3 : state.kick;
    const ready = state.draw * state.draw * (3 - 2 * state.draw);
    const [aimX, aimY] = state.view.reticle;
    const lerp = (a, b) => a + (b - a) * ready;
    const bob = reducedMotion ? 0 : 0.009 * sin(state.time * 3.1);
    const y = h * (-0.376 - focus * 0.041 - recoil * 0.031 + bob);
    const b = hand.rigs[0];
    const wide = h * camera.aspect;
    const sightX = (aimX - 0.5) * wide,
      sightY = (0.5 - aimY) * h;
    if (modern) {
      // From the hip to the shoulder. At full aim the notch, the blade and the
      // mark line up; the barrel climbs with the shot and dips to reload.
      const size = lerp(unit * 0.55, h * 0.32),
        lowered = state.loading > 0.12 ? sin(min(1, state.loading / 0.9) * Math.PI) : 0;
      place(
        b.ornament,
        camera.matrixWorld,
        lerp(unit * 0.185, sightX * 0.4),
        lerp(y, sightY * 0.4 - 0.143 * size - recoil * 0.006) - lowered * unit * 0.07,
        lerp(-1, -0.4) + recoil * 0.03 * ready,
        0,
        lerp(2.19, Math.PI / 2 - Math.atan(sightX)),
        lerp(0.248, Math.atan(sightY)) + recoil * lerp(0.1, 0.045) - lowered * 0.22,
        size,
      );
      place(b.glove, b.ornament, palm, -0.028, 0, 0, -1.52, 0.31);
    } else {
      const size = unit * lerp(0.413, 0.5);
      place(
        b.ornament,
        camera.matrixWorld,
        lerp(unit * -0.214, sightX * 0.78 - unit * 0.035),
        lerp(y, sightY * 0.78 - unit * 0.1),
        lerp(-1, -0.92),
        lerp(-0.14, 0),
        lerp(0.44, 1.27),
        lerp(0.295, 0.05) + recoil * 0.06,
        size,
      );
      place(b.glove, b.ornament, palm, 0, 0);
      const nocked = !state.loading;
      const nock = -0.162 - 0.5 * ready + 0.03 * recoil;
      const tipX = -0.162,
        tipY = 0.931;
      for (const s of sides) {
        // Each half of the string runs from the limb tip to the fingers.
        const dx = tipX - nock,
          dy = s * tipY;
        q.setFromEuler(euler.set(0, 0, Math.atan2(-dx, dy)));
        local.compose(point.set(nock, 0, 0), q, scale.set(1, Math.hypot(dx, dy), 1));
        b['string' + s].multiplyMatrices(b.ornament, local);
      }
      place(b.arrow, b.ornament, nock, 0.03, 0.045, 0, 0.02, 0, nocked ? 1 : blank);
      place(b.pull, b.ornament, nock, 0.02, 0.03, 0, 0, 0, nocked ? 1 : blank);
    }
    hand.count = 1;
    hand.apply();
  }
  return {
    draw,
    dispose() {
      ranks.mesh.skeleton.dispose();
      hand.mesh.skeleton.dispose();
    },
  };
}
