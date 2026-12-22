import { handOf, sandal, elbowFolds, bootSeams } from './actor-anatomy.js';
import { regalia, wraiths } from './actor-wraiths.js';
import { faceOf, beard } from './actor-portrait.js';
import { localDress, dress, robe } from './actor-attire.js';
import { sculpt, silk, skin, lacquer, leather, gold, jewel, flame, braid, scales } from './actor-forms.js';

const { sin, cos, PI, abs } = Math;
const sides = [-1, 1];
const ink = 0x141421,
  raven = 0x211a22,
  shadow = 0x0d0c17,
  brown = 0x4d2920,
  bone = 0xeed9af;

function portrait(shape, greek, eagle, ally, face, trim, cloth, id) {
  const { loft, cord, oval } = shape;
  const h = 'head',
    n = ally ? 10 : 20;
  faceOf(shape, id, ally, face, raven);
  if (greek) {
    beard(shape, 0x4d3026, 0.045, ally);
    // Bronze cap, cheek guards and a swept horsehair crest.
    loft(
      h,
      0xaf6e34,
      gold,
      [
        [0.162, 0.128, 0.151, -0.024, 0, 0.56],
        [0.164, 0.143, 0.162, -0.01],
        [0.182, 0.147, 0.166, -0.009],
        [0.204, 0.142, 0.163, -0.012],
        [0.266, 0.132, 0.147, -0.018],
        [0.32, 0.104, 0.103, -0.023],
        [0.352, 0.061, 0.05, -0.018],
        [0.36, 0.001, 0.001],
      ],
      n,
    );
    loft(
      h,
      trim,
      gold,
      [
        [0.165, 0.148, 0.167, -0.009],
        [0.174, 0.15, 0.169, -0.009],
        [0.181, 0.148, 0.168, -0.009],
      ],
      n,
    );
    for (const s of sides) {
      cord(
        h,
        0x945428,
        gold,
        [
          [s * 0.1, 0.171, 0.073, 0.043, 0.046],
          [s * 0.121, 0.083, 0.031, 0.051, 0.043],
          [s * 0.096, -0.013, 0.05, 0.028, 0.024],
          [s * 0.085, -0.036, 0.058, 0.007],
        ],
        8,
      );
      cord(
        h,
        trim,
        gold,
        [
          [s * 0.09, 0.145, 0.108, 0.005],
          [s * 0.101, 0.08, 0.084, 0.006],
          [s * 0.083, -0.031, 0.067, 0.003],
        ],
        5,
      );
    }
    cord(
      h,
      trim,
      gold,
      [
        [0, 0.245, 0.135, 0.006],
        [0, 0.177, 0.159, 0.018],
        [0, 0.079, 0.169, 0.01],
      ],
      6,
    );
    cord(
      h,
      brown,
      leather,
      [
        [0, 0.316, 0.117, 0.025],
        [0, 0.377, 0, 0.039],
        [0, 0.349, -0.161, 0.031],
        [0, 0.291, -0.245, 0.018],
      ],
      8,
    );
    const rows = [[], [], []],
      count = ally ? 9 : 26;
    for (let i = 0; i <= count; i++) {
      const a = i / count,
        u = a * 2.47 - 0.55;
      const y = 0.209 + 0.145 * cos(u),
        z = -0.045 - 0.193 * sin(u);
      const height = 0.204 - 0.02 * a + 0.013 * cos(i * 14);
      const intensity = 0.75 + 0.2 * cos(2.64 * i);
      for (let j = 0; j < 3; j++) {
        const f = j * 0.5;
        rows[j].push([
          0.025 * sin(i * 6) + 0.032 * f,
          y + height * cos(u) * f,
          z - 0.265 * sin(u) * f - 0.051 * f,
          intensity * (0.58 + 0.42 * f),
        ]);
      }
    }
    shape.sheet(h, cloth, silk, rows);
    return;
  }
  if (eagle) {
    // Feather collar and open beak frame the face of the eagle warrior.
    loft(
      h,
      0xb96314,
      leather,
      [
        [0.145, 0.152, 0.174, -0.039],
        [0.236, 0.168, 0.187, -0.041],
        [0.301, 0.153, 0.17, -0.048],
        [0.359, 0.02, 0.027, -0.064],
      ],
      n,
    );
    cord(
      h,
      0xf5b847,
      gold,
      [
        [0, 0.268, -0.056, 0.111],
        [0, 0.261, 0.076, 0.102],
        [0, 0.215, 0.172, 0.055],
        [0, 0.151, 0.219, 0.027],
        [0, 0.117, 0.202, 0.003],
      ],
      10,
    );
    for (const s of sides) {
      oval(h, ink, leather, s * 0.137, 0.257, 0.056, 0.018, 0.037, 0.039, 9);
      oval(h, 0xfba92c, jewel, s * 0.151, 0.256, 0.063, 0.008, 0.021, 0.02, 7);
      oval(h, 0x12141c, jewel, s * 0.159, 0.256, 0.07, 0.006, 0.013, 0.008, 6);
      oval(h, trim, gold, s * 0.149, 0.073, -0.014, 0.024, 0.069, 0.068, 9);
      oval(h, 0x13a9a0, jewel, s * 0.17, 0.073, -0.014, 0.015, 0.045, 0.045, 8);
      for (let i = 0; i < 5; i++) {
        const a = i * 0.64;
        cord(h, i % 2 ? trim : 0xc46a19, leather, [
          [s * 0.1, 0.19, 0.04 - i * 0.036, 0.039],
          [s * (0.154 + 0.014 * sin(a)), 0.127, 0.021 - i * 0.045, 0.035],
          [s * 0.143, 0.033 - i * 0.024, -0.039 - i * 0.045, 0.003],
        ]);
      }
    }
    for (let i = -7; i <= 7; i++) {
      const a = i * 0.186,
        x = sin(a),
        y = cos(a),
        l = 0.54 + 0.087 * y;
      const tint = [0x14534a, 0x0a9b83, 0xa62020, 0x0c746c, 0xd89c26][(7 + i) % 5];
      cord(
        'crown',
        tint,
        silk,
        [
          [x * 0.06, 0, 0, 0.022],
          [x * 0.218, y * 0.157, -0.124, 0.034, 0.044],
          [x * l * 0.74, y * 0.275, -0.32, 0.048, 0.07],
          [x * l, y * 0.323 - 0.051, -0.451, 0.001],
        ],
        5,
      );
    }
    return;
  }
  // Dark hair cap continues down the nape behind the hairline.
  loft(
    h,
    raven,
    silk,
    [
      [0.166, 0.128, 0.138, -0.013],
      [0.235, 0.139, 0.151, -0.017],
      [0.285, 0.129, 0.143, -0.018],
      [0.334, 0.086, 0.103, -0.036],
      [0.363, 0.004, 0.008, -0.043],
    ],
    n,
  );
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.31,
      x = sin(a),
      z = -cos(a);
    shape.lock(
      h,
      i % 3 === 0 ? 0x322730 : raven,
      [
        [0.112 * x, 0.065, 0.1 * z - 0.028, 0.019],
        [0.12 * x, 0.178, 0.117 * z - 0.032, 0.042],
        [0.096 * x, 0.282, 0.101 * z - 0.029, 0.046],
        [0.035 * x, 0.331, -0.077, 0.024],
      ],
      6,
    );
  }
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const x = s * (0.103 - 0.019 * i);
      shape.lock(
        h,
        i % 2 ? 0x362631 : raven,
        [
          [s * 0.038, 0.323, -0.054, 0.036],
          [x, 0.279, 0.072, 0.039],
          [x - 0.023, 0.226, 0.119, 0.031],
          [s * 0.104, 0.173 - i * 0.01, 0.072, 0.009],
          [s * (0.119 + i * 0.004), 0.111 - i * 0.013, 0.069, 0.0001],
        ],
        5,
      );
    }
  }
  if (!ally)
    for (const side of sides)
      for (let i = 0; i < 4; i++) {
        const x = side * (0.056 + i * 0.014);
        shape.lock(
          h,
          i % 2 ? raven : 0x493432,
          [
            [x * 0.34, 0.316, 0.046, 0.007],
            [x * 0.83, 0.274, 0.108, 0.01],
            [x, 0.223, 0.136, 0.006],
            [side * (0.07 + i * 0.011), 0.173 - 0.012 * i, 0.115 - 0.009 * i, 0.003],
            [side * (0.081 + i * 0.011), 0.151 - 0.019 * i, 0.104 - 0.008 * i, 0.0002],
          ],
          4,
        );
      }
  oval(h, raven, silk, 0, 0.363, -0.112, 0.066, 0.066, 0.084, 10);
  cord(
    h,
    trim,
    gold,
    [
      [0, 0.349, -0.122, 0.048],
      [0, 0.371, -0.145, 0.043],
    ],
    9,
  );
  for (let i = -2; i <= 2; i++) {
    shape.lock(
      'queue',
      i % 2 ? raven : 0x352532,
      [
        [i * 0.011, 0, 0, 0.017],
        [i * 0.018, 0.027, -0.089, 0.029],
        [i * 0.023, -0.09, -0.159, 0.023],
        [i * 0.03, -0.28, -0.185, 0.018],
        [i * 0.03 - 0.038, -0.36 - 0.048 * cos(i), -0.238, 0.001],
      ],
      5,
    );
  }
}

function phantom(shape, greek, eagle, trim, fire, id) {
  const { loft, oval, cord } = shape,
    h = 'head',
    n = 18;
  const bull = greek,
    cat = eagle;
  const face = wraiths[id][2];
  loft(
    h,
    face,
    lacquer,
    [
      [0.01, 0.04, 0.06, 0.062],
      [0.073, 0.112, 0.121, 0.03],
      [0.156, 0.134, 0.148, 0],
      [0.235, 0.145, 0.152, -0.012],
      [0.315, 0.113, 0.126, -0.03],
      [0.379, 0.001, 0.001, -0.064],
    ],
    n,
  );
  for (const s of sides) {
    const a = (x) => s * x;
    cord(h, shadow, leather, [
      [a(0.009), 0.15, 0.153, 0.008],
      [a(0.06), 0.163, 0.14, 0.032],
      [a(0.124), 0.18, 0.086, 0.015],
    ]);
    cord(h, fire, flame, [
      [a(0.014), 0.151, 0.174, 0.003],
      [a(0.059), 0.165, 0.173, 0.016],
      [a(0.127), 0.179, 0.112, 0.001],
    ]);
    cord(h, trim, gold, [
      [a(0.008), 0.165, 0.159, 0.008],
      [a(0.081), 0.205, 0.143, 0.023],
      [a(0.168), 0.242, 0.058, 0.002],
    ]);
    cord(h, trim, gold, [
      [a(0.032), 0.015, 0.106, 0.003],
      [a(0.107), 0.089, 0.12, 0.014],
      [a(0.16), 0.102, 0.065, 0.003],
    ]);
    if (bull) {
      if (id === 'gr-marathon')
        cord(
          h,
          trim,
          gold,
          [
            [a(0.112), 0.212, 0, 0.069],
            [a(0.214), 0.211, 0.04, 0.051],
            [a(0.342), 0.232, 0.08, 0.041],
            [a(0.417), 0.321, 0.117, 0.027],
            [a(0.438), 0.473, 0.147, 0.002],
          ],
          10,
        );
      oval(h, ink, leather, a(0.047), 0.055, 0.22, 0.019, 0.015, 0.009, 8);
    } else if (cat && id !== 'gb-hastings' && id !== 'tr-istanbul') {
      oval(h, face, leather, a(0.15), 0.271, -0.033, 0.085, 0.077, 0.033, 10);
      oval(h, trim, gold, a(0.15), 0.271, 0.003, 0.059, 0.053, 0.009, 10);
      oval(h, face, leather, a(0.15), 0.271, 0.01, 0.041, 0.035, 0.009, 10);
      for (let i = 0; i < 4; i++)
        oval(h, ink, leather, a(0.115), 0.215 + i * 0.019, 0.075 - i * 0.017, 0.021, 0.015, 0.011, 6);
    } else if (id === 'jp-honnoji') {
      cord(
        h,
        0xcb5423,
        gold,
        [
          [a(0.105), 0.223, -0.01, 0.06],
          [a(0.21), 0.336, -0.054, 0.054],
          [a(0.24), 0.459, -0.03, 0.037],
          [a(0.221), 0.604, 0.051, 0.002],
        ],
        8,
      );
    }
    cord(
      h,
      bone,
      gold,
      [
        [a(0.061), 0.094, 0.161, 0.03],
        [a(0.07), 0.05, 0.188, 0.02],
        [a(0.063), -0.023, 0.186, 0.002],
      ],
      8,
    );
    for (let i = 0; i < 6; i++) {
      const b = i * 0.44;
      cord(
        h,
        i % 2 ? trim : face,
        lacquer,
        [
          [a(0.12), 0.14, 0.016 - i * 0.03, 0.03],
          [a(0.19), 0.101, 0.017 - i * 0.053, 0.061],
          [a(0.22 + sin(b) * 0.07), -0.103 + i * 0.021, -0.038 - i * 0.065, 0.001],
        ],
        6,
      );
    }
  }
  if (cat || bull) {
    oval(h, face, lacquer, 0, 0.083, 0.142, 0.103, 0.074, 0.084, 13, 6);
    oval(h, ink, lacquer, 0, 0.097, 0.221, 0.042, 0.026, 0.017, 8);
  }
  regalia(shape, id);
}

function tails(shape, greek, eagle, cloth, trim, ally) {
  const { sheet, cord } = shape;
  if (eagle) {
    for (let i = -6; i <= 6; i++) {
      const a = i * 0.122,
        l = 1.14 - 0.095 * abs(i);
      cord(
        'plumes',
        i % 3 === 1 ? 0x15766a : i % 2 ? 0xc66918 : 0xeb9e2f,
        silk,
        [
          [0, 0, 0, 0.04],
          [0.27 * sin(a), -0.21, -0.097, 0.035, 0.08],
          [0.42 * sin(a), -0.66 * l, -0.129, 0.032, 0.082],
          [0.64 * sin(a), -l, -0.08, 0.002],
        ],
        6,
      );
    }
    return;
  }
  const count = greek ? 6 : 8,
    columns = greek ? (ally ? 12 : 22) : 8;
  // The cloth is a single continuous sheet. Each cross section follows a
  // different joint of an articulated chain and shares both edge vertices.
  const chain = [],
    rows = [];
  for (let i = 0; i <= count; i++) {
    const d = i / count,
      w = greek ? 0.194 + 0.249 * d : 0.079 + 0.027 * d;
    const strip = [];
    for (let k = 0; k <= columns; k++) {
      const x = (k / columns) * 2 - 1;
      const wave = (greek ? 0.024 : 0.012) * sin(4.5 * PI * x + 2 * d);
      const hem = i === count ? 0.038 * cos(5 * x) : 0;
      const shade = (0.87 + 3 * wave) * (0.54 + 0.46 * Math.min(1, 0.1 + d * 3));
      strip.push(
        greek
          ? [x * w, hem, 0.094 * x * x + wave, shade]
          : [x * w, 0.013 * cos(4 * x + d) + 0.008 * x, hem, shade],
      );
    }
    chain.push('cloth' + i);
    rows.push(strip);
  }
  sheet(chain, cloth, silk, rows, greek ? 1 : 2);
  const border = rows.map((row) =>
    row.map(([x, y, z, ao]) => (greek ? [x, y, z - 0.004, ao] : [x, y + 0.004, z, ao])),
  );
  if (greek) {
    for (const s of [0, columns - 1])
      sheet(
        chain,
        trim,
        gold,
        border.map((row) => row.slice(s, s + 2)),
        1,
      );
  }
  const band = [border[count - 1], border[count - 1]];
  for (let k = 0; k < (greek ? 2 : 1); k++) {
    const line = band.map((row, i) =>
      row.map(([x, y, z, ao]) => (greek ? [x, y - 0.044 * k - 0.014 * i, z, ao] : [x, y, z - 0.021 * i, ao])),
    );
    sheet(chain[count - 1], trim, gold, line);
  }
}

// The shoulder panels are stitched together at the ridge, with a loose
// outside edge. Their two layers share a seam above the white undersleeve.
function shoulderPanels(shape, s, ink, trim) {
  const { sheet, cord, oval } = shape,
    body = 'chest';
  for (const k of sides) {
    const rows = [
      [
        [0.063, 0.157, 0.158],
        [0.172, 0.156, 0.114],
        [0.207, 0.156, 0.071],
      ],
      [
        [0.092, 0.296, 0.156],
        [0.165, 0.308, 0.134],
        [0.209, 0.321, 0.081],
      ],
      [
        [0.137, 0.476, 0.19],
        [0.202, 0.469, 0.161],
        [0.25, 0.479, 0.086],
      ],
      [
        [0.146, 0.599, 0.175],
        [0.246, 0.597, 0.148],
        [0.324, 0.602, 0.096],
      ],
      [
        [0.127, 0.669, 0.103],
        [0.262, 0.668, 0.102],
        [0.394, 0.667, 0.069],
      ],
      [
        [0.163, 0.71, 0],
        [0.296, 0.696, 0],
        [0.424, 0.717, 0],
      ],
    ].map((row) => row.map(([x, y, z]) => [x * s, y, z * k]));
    sheet(body, ink, silk, rows);
    for (const j of [0, 2])
      cord(
        body,
        j === 0 ? trim : ink,
        braid,
        rows.map((row) => [...row[j], j === 0 ? 0.008 : 0.012]),
        5,
      );
    // A simple invented five-petal badge, distinct from the commander.
    const z = 0.173 * k;
    oval(body, 0xe0d8c2, silk, 0.209 * s, 0.543, z, 0.037, 0.037, 0.009, 10);
    for (let i = 0; i < 5; i++) {
      const a = i * PI * 0.4;
      oval(
        body,
        ink,
        silk,
        0.209 * s + 0.018 * sin(a),
        0.543 + 0.019 * cos(a),
        z + 0.008 * k,
        0.01,
        0.011,
        0.004,
        5,
        3,
      );
    }
  }
}

function chlamys(shape, cloth, trim, coat) {
  const { cord, oval } = shape,
    body = 'chest';
  for (let i = 0; i < 3; i++) {
    const k = i * 0.041;
    cord(
      body,
      cloth,
      silk,
      [
        [-0.24, 0.614, -0.072, 0.073],
        [-0.273, 0.625, 0.064, 0.064],
        [-0.173, 0.57 - k, 0.154, 0.055],
        [0.018, 0.545 - k, 0.203, 0.051],
        [0.158, 0.581 - k * 0.54, 0.165, 0.049],
        [0.21, 0.628, 0.102, 0.044],
        [0.23, 0.628, -0.102, 0.067],
      ],
      8,
    );
  }
  for (let i = 0; i < 5; i++) {
    const y = 0.272 + i * 0.046;
    cord(
      body,
      coat,
      silk,
      [
        [-0.161, y, 0.123, 0.008],
        [0, y - 0.024, 0.168 + 0.008 * i, 0.016],
        [0.133, y + 0.016, 0.142, 0.006],
      ],
      5,
    );
  }
  oval(body, trim, gold, 0.197, 0.571, 0.194, 0.071, 0.071, 0.024, 14);
  oval(body, 0x875b26, gold, 0.197, 0.571, 0.215, 0.053, 0.053, 0.011, 12);
  oval(body, trim, gold, 0.197, 0.571, 0.221, 0.033, 0.033, 0.013, 11);
}

function wingFeathers(shape, arm, s, coat, trim, cloth) {
  const { cord, loft } = shape;
  loft(
    arm,
    coat,
    scales,
    [
      [-0.28, 0.116, 0.123],
      [-0.206, 0.129, 0.145],
      [-0.107, 0.136, 0.142],
      [0.023, 0.135, 0.137],
      [0.099, 0.062, 0.077],
      [0.108, 0.007, 0.008],
    ],
    14,
    0.023,
  );
  for (let row = 0; row < 2; row++)
    for (let j = -4; j <= 4; j++) {
      const a = j * 0.417 + 0.15 * row;
      const x = s * cos(a),
        z = sin(a);
      const d = -0.147 + 0.143 * row;
      const tint = row === 0 ? (j % 3 === 0 ? cloth : coat) : j % 3 === 0 ? coat : trim;
      cord(
        arm,
        tint,
        silk,
        [
          [x * 0.09, 0.085 + d, z * 0.12, 0.037],
          [x * 0.146, -0.008 + d, z * 0.139, 0.037, 0.041],
          [x * 0.166, -0.088 + d, z * 0.155, 0.019, 0.046],
          [x * 0.172, d - 0.169 + 0.016 * cos(j), z * 0.164, 0.001],
        ],
        6,
      );
    }
}

export function outfit(scene, kind, biome, id) {
  if ((kind === 'hero' || kind === 'ally') && localDress[id]) return dress(scene, kind, id);
  const hero = kind === 'hero',
    ally = kind === 'ally',
    friend = hero || ally;
  const boss = kind === 'boss';
  const greek = biome === 'marathon',
    eagle = biome === 'tenochtitlan',
    japanese = !greek && !eagle;
  const n = ally ? 10 : 16,
    shape = sculpt(n);
  const { loft, oval, cord } = shape;
  const body = 'chest';
  const face = eagle ? 0x995b39 : greek ? 0xc2895f : 0xd39d77;
  const [trim, cloth, suit, steel, light] = boss
    ? wraiths[id]
    : [
        ally ? 0xc49a58 : 0xe7af56,
        ally ? 0x1c5559 : eagle ? 0x10756e : 0x99151e,
        ally ? 0x3a786d : greek ? 0xe0cca2 : eagle ? 0xc57624 : 0xeadabc,
        eagle ? 0x6d3924 : greek ? 0x936124 : 0x1b273f,
        ally ? 0x11ac92 : 0x24cde5,
      ];
  const width = boss ? 1.32 : 0.961;
  if (friend) {
    portrait(shape, greek, eagle, ally, face, trim, cloth, id);
    tails(shape, greek, eagle, cloth, trim, ally);
  } else phantom(shape, greek, eagle, trim, light, id);

  // The center of the pelvis is the origin of the upper body.
  loft(
    body,
    friend ? face : steel,
    skin,
    [
      [0.635, 0.122, 0.104],
      [0.773, 0.079, 0.085],
      [0.89, 0.085, 0.091],
    ],
    n,
  );
  loft(
    body,
    friend ? suit : steel,
    friend ? (eagle ? scales : silk) : lacquer,
    [
      [-0.146, 0.057, 0.091, 0, 0, 0.41],
      [-0.075, 0.221, 0.161, 0, 0, 0.61],
      [0.049, 0.226, 0.156],
      [0.198, 0.185, 0.134, 0, 0, 0.61],
      [0.297, 0.213, 0.144],
      [0.494, 0.278, 0.162, 0.009],
      [0.574, 0.279, 0.168, 0.021],
      [0.655, 0.269, 0.132, 0, 0, 0.77],
      [0.708, 0.138, 0.106, 0, 0, 0.69],
      [0.731, 0.091, 0.067],
    ],
    n * 2,
    friend ? 0.031 : 0.012,
  );
  loft(
    body,
    brown,
    leather,
    [
      [0.029, 0.286, 0.19],
      [0.075, 0.267, 0.192],
      [0.124, 0.239, 0.175],
      [0.193, 0.22, 0.147],
    ],
    n,
  );
  loft(
    body,
    trim,
    gold,
    [
      [0.124, 0.239, 0.176],
      [0.139, 0.238, 0.176],
    ],
    n,
  );
  loft(
    body,
    cloth,
    silk,
    [
      [0.165, 0.219, 0.158],
      [0.187, 0.233, 0.169],
      [0.211, 0.218, 0.151],
    ],
    n,
    0.03,
  );
  if (!friend || !greek) {
    loft(
      body,
      cloth,
      silk,
      [
        [0.639, 0.2, 0.141],
        [0.693, 0.205, 0.176],
        [0.744, 0.178, 0.161],
        [0.798, 0.127, 0.116],
        [0.823, 0.093, 0.091],
      ],
      n * 2,
      0.032,
    );
  }
  if (friend) {
    if (greek) chlamys(shape, cloth, trim, suit);
    if (japanese) {
      for (let i = 0; i < 3; i++) {
        const y = 0.688 + i * 0.033,
          r = 0.181 - 0.014 * i;
        loft(
          body,
          cloth,
          silk,
          [
            [y, r, 0.143],
            [y + 0.019, r + 0.006, 0.159],
            [y + 0.046, r - 0.011, 0.137],
          ],
          n * 2,
          0.042,
        );
      }
      for (const s of sides) {
        shoulderPanels(shape, s, steel, trim);
        cord(
          body,
          steel,
          braid,
          [
            [s * 0.126, 0.672, 0.112, 0.017],
            [s * 0.093, 0.567, 0.191, 0.022],
            [-s * 0.029, 0.42, 0.196, 0.019],
            [-s * 0.145, 0.243, 0.137, 0.017],
          ],
          7,
        );
      }
    }
    if (eagle) {
      for (let j = -7; j <= 7; j++) {
        const a = j * 0.179;
        oval(
          body,
          0x1c8a7c,
          jewel,
          0.271 * sin(a),
          0.429 + 0.118 * (1 - cos(a)),
          0.218 * cos(a),
          0.026,
          0.034,
          0.023,
          7,
        );
      }
      for (let i = 0; i < 18; i++) {
        const a = (i * 2 * PI) / 18;
        cord(
          body,
          i % 2 ? trim : 0xd28221,
          silk,
          [
            [0.13 * sin(a), 0.718, 0.14 * cos(a), 0.033],
            [0.233 * sin(a), 0.64, 0.19 * cos(a), 0.047],
            [0.298 * sin(a), 0.49, 0.229 * cos(a), 0.002],
          ],
          5,
        );
      }
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const rise = i * 0.074,
        y = 0.282 + rise;
      const rx = 0.239 + rise * 0.26;
      loft(
        body,
        i % 2 ? suit : steel,
        lacquer,
        [
          [y, rx, 0.18],
          [y + 0.062, rx + 0.019, 0.196],
          [y + 0.096, rx - 0.009, 0.165],
        ],
        n,
      );
      loft(
        body,
        trim,
        gold,
        [
          [y, rx, 0.182],
          [y + 0.012, rx + 0.006, 0.188],
        ],
        n,
      );
    }
  }
  // Pleated overskirt hides the seam between belt and thigh panels.
  const hemDepth = greek ? 0.431 : eagle ? 0.286 : 0.237;
  if (friend) {
    robe(
      shape,
      { hem: hemDepth, motif: eagle ? scales : silk, coat: japanese ? steel : suit, sash: cloth, trim },
      n,
    );
  } else {
    const tabard = steel;
    loft(
      'waist',
      tabard,
      silk,
      [
        [-0.234, 0.362, 0.252, 0, 0, 0.69],
        [-0.195, 0.356, 0.246],
        [-0.117, 0.367, 0.24],
        [0.018, 0.329, 0.205],
        [0.075, 0.224, 0.148],
      ],
      32,
      0.032,
      8,
    );
    loft(
      'waist',
      trim,
      gold,
      [
        [-0.218, 0.369, 0.257],
        [-0.203, 0.366, 0.259],
      ],
      32,
      0.026,
      8,
    );
  }
  if (!friend || !greek) {
    for (const side of sides) {
      cord(
        'waist',
        cloth,
        silk,
        [
          [0, 0.087, 0.184 * side, 0.076, 0.04],
          [0, -0.121, 0.239 * side, 0.039, 0.087],
          [0, -0.316, 0.265 * side, 0.011, 0.069],
          [0, -0.355, 0.274 * side, 0.002],
        ],
        8,
      );
      oval('waist', trim, gold, 0, 0.04, 0.265 * side, 0.048, 0.041, 0.021, 10);
    }
  }
  for (const s of sides) {
    if (friend) continue;
    oval(body, trim, gold, 0, 0.538, 0.194 * s, 0.071, 0.071, 0.021, n);
    oval(body, steel, lacquer, 0, 0.538, 0.211 * s, 0.053, 0.053, 0.014, n);
    oval(body, light, flame, 0, 0.538, 0.223 * s, 0.024, 0.038, 0.008, n);
  }
  if (boss && eagle && id !== 'tr-istanbul') {
    for (let i = 0; i < 9; i++) {
      cord(
        'tail' + i,
        i % 2 ? trim : steel,
        lacquer,
        [
          [0, 0, 0, 0.046],
          [0, -0.172, 0, 0.041],
        ],
        7,
      );
    }
  }

  for (const s of sides) {
    const arm = 'arm' + s,
      hand = 'hand' + s,
      thigh = 'thigh' + s,
      calf = 'calf' + s,
      foot = 'foot' + s;
    const bare = friend && !japanese;
    loft(
      arm,
      bare ? face : suit,
      bare ? skin : silk,
      [
        [-0.406, 0.061, 0.059, 0, 0, 0.61],
        [-0.337, 0.075, 0.073],
        [-0.274, 0.085, 0.091, 0.009],
        [-0.188, 0.098, 0.101, 0.013],
        [-0.14, 0.092, 0.092, 0, 0, 0.77],
        [-0.054, 0.123, 0.123],
        [0.017, 0.12, 0.114],
        [0.086, 0.069, 0.062],
        [0.108, 0.008, 0.01],
      ],
      n,
    );
    if (friend && eagle) wingFeathers(shape, arm, s, suit, trim, cloth);
    else if (boss) {
      const layers = 3;
      for (let i = 0; i < layers; i++) {
        const y = -0.225 + i * 0.082,
          r = 0.158 - 0.003 * i;
        loft(
          arm,
          eagle ? suit : steel,
          lacquer,
          [
            [y, r, 0.156],
            [y + 0.082, r - 0.005, 0.15],
            [y + 0.132, 0.134, 0.129],
            [y + 0.177, 0.083, 0.084],
            [y + 0.184, 0.02, 0.02],
          ],
          n,
        );
        loft(
          arm,
          trim,
          gold,
          [
            [y, r + 0.002, 0.159],
            [y + 0.017, r + 0.004, 0.161],
          ],
          n,
        );
        for (let k = -1; k < 2; k++)
          oval(arm, trim, gold, (r - 0.013 * k * k) * s, y + 0.041, 0.067 * k, 0.012, 0.012, 0.011, 5, 3);
      }
    } else if (japanese) {
      loft(
        arm,
        suit,
        silk,
        [
          [-0.348, 0.12, 0.131],
          [-0.32, 0.136, 0.132],
          [-0.242, 0.131, 0.136],
          [-0.171, 0.143, 0.148],
          [-0.047, 0.141, 0.142],
          [0.033, 0.119, 0.121],
          [0.097, 0.071, 0.062],
          [0.102, 0.01, 0.016],
        ],
        n * 2,
        0.051,
      );
      loft(
        arm,
        steel,
        braid,
        [
          [-0.342, 0.128, 0.144],
          [-0.324, 0.139, 0.141],
        ],
        n,
      );
    } else {
      loft(
        arm,
        suit,
        silk,
        [
          [-0.097, 0.143, 0.138],
          [-0.017, 0.143, 0.133],
          [0.071, 0.124, 0.116],
          [0.094, 0.079, 0.078],
        ],
        n,
        0.057,
      );
      loft(
        arm,
        trim,
        gold,
        [
          [-0.103, 0.148, 0.143],
          [-0.083, 0.15, 0.146],
        ],
        n,
      );
    }
    if (friend && japanese) {
      elbowFolds(shape, s, suit);
      for (let i = 0; i < 3; i++) {
        const y = -0.33 + i * 0.036;
        loft(
          arm,
          suit,
          silk,
          [
            [y, 0.086, 0.084],
            [y + 0.016, 0.104, 0.104],
            [y + 0.038, 0.093, 0.094],
          ],
          n,
          0.047,
        );
      }
    }
    loft(
      hand,
      bare ? face : suit,
      bare ? skin : silk,
      [
        [-0.391, 0.048, 0.042],
        [-0.332, 0.059, 0.053],
        [-0.211, 0.075, 0.071],
        [-0.123, 0.092, 0.092],
        [-0.05, 0.091, 0.087],
        [0.021, 0.076, 0.077],
        [0.062, 0.026, 0.026],
      ],
      n,
    );
    loft(
      hand,
      steel,
      lacquer,
      [
        [-0.358, 0.069, 0.077],
        [-0.241, 0.089, 0.091],
        [-0.116, 0.108, 0.103],
      ],
      n,
    );
    for (const y of [-0.358, -0.135]) {
      const r = y < -0.3 ? 0.071 : 0.108;
      loft(
        hand,
        trim,
        gold,
        [
          [y, r, 0.008 + r],
          [y + 0.025, r + 0.004, 0.009 + r],
        ],
        n,
      );
    }
    loft(
      hand,
      light,
      flame,
      [
        [-0.322, 0.076, 0.082],
        [-0.307, 0.079, 0.083],
      ],
      n,
    );
    if (friend) {
      handOf(shape, s, face, ally ? 1 : 2);
    } else {
      oval(hand, steel, leather, 0, -0.409, 0.006, 0.073, 0.104, 0.081, n);
      for (let k = 0; k < 4; k++)
        oval(hand, trim, gold, 0.022 * s, -0.463, 0.06 - 0.039 * k, 0.044, 0.046, 0.024, 6);
      oval(hand, trim, gold, -0.044 * s, -0.404, 0.069, 0.037, 0.052, 0.026, 7);
      oval(hand, light, flame, 0.068 * s, -0.402, 0.01, 0.012, 0.051, 0.041, 7);
    }

    // Separate skirt panels travel with the thigh. The trouser legs,
    // kneecaps and lower greaves overlap at a fully flexed knee.
    loft(
      thigh,
      japanese ? steel : bare ? face : ink,
      bare ? skin : silk,
      [
        [-0.551, 0.087, 0.081],
        [-0.474, 0.106, 0.101],
        [-0.37, 0.124, 0.134],
        [-0.211, 0.147, 0.157],
        [-0.079, 0.152, 0.144],
        [0.041, 0.127, 0.116],
        [0.09, 0.04, 0.049],
      ],
      n,
      0.024,
    );
    if (friend && japanese) {
      loft(
        thigh,
        steel,
        silk,
        [
          [-0.594, 0.137, 0.158],
          [-0.531, 0.175, 0.188],
          [-0.397, 0.181, 0.187],
          [-0.209, 0.184, 0.195],
          [-0.107, 0.175, 0.176],
          [0.017, 0.149, 0.158],
        ],
        n * 2,
        0.074,
        7,
      );
      loft(
        calf,
        steel,
        silk,
        [
          [-0.325, 0.108, 0.118],
          [-0.251, 0.136, 0.146],
          [-0.099, 0.163, 0.172],
          [0.033, 0.153, 0.152],
          [0.089, 0.13, 0.137],
        ],
        n * 2,
        0.072,
        7,
      );
      for (const j of [0, 1])
        loft(
          calf,
          j ? trim : brown,
          braid,
          [
            [-0.355 + j * 0.032, 0.117, 0.128],
            [-0.331 + j * 0.032, 0.121, 0.136],
          ],
          n,
        );
    } else if (!greek || boss) {
      const hem = boss ? -0.468 : -0.318;
      loft(
        thigh,
        suit,
        friend ? scales : silk,
        [
          [hem, 0.176, 0.196, 0, 0, 0.73],
          [hem + 0.052, 0.18, 0.197],
          [hem * 0.52, 0.175, 0.183],
          [0.031, 0.148, 0.146],
          [0.067, 0.092, 0.137],
        ],
        n * 2,
        0.054,
      );
      loft(
        thigh,
        trim,
        gold,
        [
          [hem + 0.026, 0.184, 0.204],
          [hem + 0.048, 0.187, 0.206],
        ],
        n * 2,
        0.044,
      );
      for (let k = -2; k < 3; k++) {
        const a = k * 0.64;
        const x = s * cos(a),
          z = sin(a);
        cord(
          thigh,
          greek || eagle ? suit : steel,
          greek || eagle ? silk : lacquer,
          [
            [x * 0.134, 0, z * 0.161, 0.038],
            [x * 0.173, -0.119, z * 0.183, 0.055],
            [x * 0.194, hem * 0.78, z * 0.211, 0.048],
            [x * 0.171, hem * 0.95, z * 0.193, 0.004],
          ],
          5,
        );
        oval(thigh, trim, gold, x * 0.222, hem * 0.72, z * 0.241, 0.015, 0.021, 0.015, 6, 3);
      }
    }
    loft(
      calf,
      friend && !japanese ? face : steel,
      bare ? skin : lacquer,
      [
        [-0.539, 0.069, 0.071],
        [-0.46, 0.073, 0.087],
        [-0.356, 0.084, 0.087, -0.019],
        [-0.199, 0.102, 0.12, -0.022],
        [-0.121, 0.115, 0.118, -0.017],
        [-0.08, 0.091, 0.097],
        [0, 0.106, 0.113],
        [0.074, 0.041, 0.055],
      ],
      n,
    );
    loft(
      calf,
      steel,
      lacquer,
      [
        [-0.469, 0.085, 0.093],
        [-0.35, 0.098, 0.106, -0.014],
        [-0.173, 0.126, 0.142, -0.013],
        [-0.111, 0.125, 0.142, -0.017],
      ],
      n,
    );
    for (const y of [-0.446, -0.153]) {
      const r = y < -0.3 ? 0.092 : 0.131;
      loft(
        calf,
        trim,
        gold,
        [
          [y, r, r + 0.011, -0.009],
          [y + 0.02, r + 0.003, r + 0.014, -0.009],
        ],
        n,
      );
    }
    if (boss || greek) {
      oval(calf, steel, lacquer, 0, -0.003, 0.082, 0.108, 0.122, 0.065, n);
      cord(calf, trim, gold, [
        [0, -0.415, 0.089, 0.007],
        [0, -0.151, 0.132, 0.011],
        [0, 0.029, 0.151, 0.012],
      ]);
    }
    if (!bare)
      loft(
        foot,
        friend ? 0x28202b : ink,
        leather,
        [
          [-0.113, 0.085, 0.163, 0.063],
          [-0.069, 0.099, 0.177, 0.071],
          [-0.028, 0.09, 0.167, 0.068],
          [0.039, 0.082, 0.107, 0.021],
          [0.066, 0.074, 0.076],
        ],
        n,
      );
    loft(
      foot,
      shadow,
      leather,
      [
        [-0.125, 0.088, 0.174, 0.069],
        [-0.098, 0.095, 0.179, 0.069],
      ],
      n,
    );
    if (bare) sandal(shape, foot, face, !ally);
    else if (friend) bootSeams(shape, foot, calf, 0x98714a);
  }
  const size = { hero: 1, ally: 0.945, boss: 1.48 }[kind];
  return {
    ...shape.build(scene, kind, ally ? 2 : 1),
    kind,
    size,
    width,
    friend,
    heavy: boss,
    greek,
    eagle,
    shoulder: boss ? 0.324 : 0.296,
    hem: friend ? hemDepth : 0,
  };
}
