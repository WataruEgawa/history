import { sculpt, silk, skin, lacquer, leather, gold, jewel, flame } from './actor-forms.js';

const { sin, cos, PI, abs } = Math;
const sides = [-1, 1];
const ink = 0x141421,
  raven = 0x211a22,
  shadow = 0x0d0c17,
  brown = 0x4d2920,
  bone = 0xeed9af;

// The face is built around a cheek-to-chin profile. All dimensions are
// relative to the chin, with +Z facing forward.
function portrait(shape, greek, eagle, ally, face, trim, cloth) {
  const { loft, cord, oval } = shape;
  const h = 'head',
    n = ally ? 10 : 20,
    shade = eagle ? 0x864129 : 0xb06645;
  loft(
    h,
    face,
    skin,
    [
      [-0.004, 0.033, 0.054, 0.052, 0, 0.6],
      [0.01, 0.066, 0.087, 0.029, 0, 0.96],
      [0.048, 0.095, 0.106, 0.012],
      [0.081, 0.104, 0.118, 0.003],
      [0.118, 0.116, 0.124, 0.004],
      [0.141, 0.12, 0.12, 0.008],
      [0.157, 0.12, 0.114, 0.005, 0, 0.76],
      [0.176, 0.119, 0.128, 0.004],
      [0.211, 0.123, 0.132, 0],
      [0.252, 0.112, 0.119, -0.009],
      [0.298, 0.075, 0.084, -0.014],
      [0.315, 0.002, 0.002, -0.014],
    ],
    n,
  );
  loft(
    h,
    face,
    skin,
    [
      [0.085, 0.012, 0.007, 0.121, 0, 0.52],
      [0.093, 0.021, 0.022, 0.134, 0, 0.67],
      [0.102, 0.016, 0.029, 0.133],
      [0.122, 0.013, 0.018, 0.128],
      [0.175, 0.007, 0.005, 0.129],
    ],
    ally ? 5 : 9,
  );
  cord(
    h,
    0x672f28,
    skin,
    [
      [-0.037, 0.058, 0.114, 0.001],
      [0, 0.057, 0.124, 0.0038],
      [0.037, 0.058, 0.114, 0.001],
    ],
    4,
  );
  for (const s of sides) {
    const arc = (a, b, c, d, e) => [a * s, b, c, d, e];
    oval(h, shade, skin, s * 0.119, 0.109, -0.008, 0.019, 0.038, 0.022, 7);
    const eye = [
      arc(0.02, 0.137, 0.13, 0.001),
      arc(0.05, 0.14, 0.12, 0.007, 0.009),
      arc(0.083, 0.147, 0.093, 0.001),
    ];
    cord(h, 0xe4c2a3, skin, eye, 5);
    oval(h, 0x281d1b, skin, s * 0.048, 0.141, 0.125, 0.008, 0.008, 0.004, 6);
    cord(
      h,
      0x2c1816,
      skin,
      [arc(0.017, 0.143, 0.13, 0.001), arc(0.047, 0.148, 0.121, 0.003), arc(0.087, 0.15, 0.092, 0.001)],
      4,
    );
    cord(
      h,
      raven,
      silk,
      [
        arc(0.014, 0.159, 0.129, 0.003),
        arc(0.044, 0.167, 0.126, 0.009, 0.006),
        arc(0.075, 0.175, 0.103, 0.007),
        arc(0.098, 0.168, 0.077, 0.001),
      ],
      5,
    );
    if (!ally) {
      oval(h, 0xffe8b3, jewel, s * 0.045, 0.144, 0.129, 0.0018, 0.0018, 0.0014, 5);
      cord(
        h,
        shade,
        skin,
        [arc(0.019, 0.132, 0.129, 0.0001), arc(0.058, 0.131, 0.114, 0.002), arc(0.08, 0.137, 0.097, 0.0001)],
        4,
      );
      cord(h, 0xbc7156, skin, [arc(0.008, 0.063, 0.122, 0.003), arc(0.032, 0.059, 0.116, 0.001)], 5);
    }
  }
  if (greek) {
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
    cord(
      h,
      i % 3 === 0 ? 0x322730 : raven,
      silk,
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
      const x = s * (0.085 - 0.02 * i);
      cord(
        h,
        i % 2 ? 0x362631 : raven,
        silk,
        [
          [s * 0.038, 0.323, -0.054, 0.036],
          [x, 0.292, 0.078, 0.039],
          [x - 0.023, 0.226, 0.119, 0.031],
          [s * 0.106, 0.155 - i * 0.013, 0.072, 0.014],
          [s * (0.131 + i * 0.006), 0.081 - i * 0.012, 0.085, 0.0001],
        ],
        5,
      );
    }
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
    cord(
      'queue',
      i % 2 ? raven : 0x352532,
      silk,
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

function phantom(shape, boss, heavy, greek, eagle, steel, trim, fire) {
  const { loft, oval, cord } = shape,
    h = 'head',
    n = boss ? 18 : 7;
  const bull = boss && greek,
    cat = boss && eagle;
  const face = bull ? 0x9b5226 : cat ? 0x192734 : steel;
  const core = bull ? 0x69dfff : cat ? 0x6fffe5 : 0xff6929;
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
  if (!boss)
    loft(
      h,
      0x221f2c,
      leather,
      [
        [-0.015, 0.197, 0.156, -0.117],
        [0.17, 0.183, 0.146, -0.11],
        [0.297, 0.148, 0.164, -0.036],
        [0.408, 0.01, 0.01, -0.064],
      ],
      8,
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
    } else if (cat) {
      oval(h, face, leather, a(0.15), 0.271, -0.033, 0.085, 0.077, 0.033, 10);
      oval(h, trim, gold, a(0.15), 0.271, 0.003, 0.059, 0.053, 0.009, 10);
      oval(h, face, leather, a(0.15), 0.271, 0.01, 0.041, 0.035, 0.009, 10);
      for (let i = 0; i < 4; i++)
        oval(h, ink, leather, a(0.115), 0.215 + i * 0.019, 0.075 - i * 0.017, 0.021, 0.015, 0.011, 6);
    } else if (heavy) {
      cord(
        h,
        boss ? 0xcb5423 : trim,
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
    if (boss) {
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
  }
  if (cat || bull) {
    oval(h, face, lacquer, 0, 0.083, 0.142, 0.103, 0.074, 0.084, 13, 6);
    oval(h, ink, lacquer, 0, 0.097, 0.221, 0.042, 0.026, 0.017, 8);
  }
  if (boss) {
    // Suspended broken sun disc behind the crown.
    for (let i = 0; i < 12; i++) {
      const a = (2 * PI * i) / 12;
      const bead = (r, k, d) => [r * sin(a + k), r * cos(a + k), 0, d];
      cord(
        'halo',
        trim,
        gold,
        [bead(0.52, -0.224, 0.012), bead(0.52, 0, 0.023), bead(0.52, 0.224, 0.012)],
        6,
      );
      cord('halo', core, flame, [bead(0.53, 0, 0.012), bead(i % 2 ? 0.64 : 0.75, 0, 0.001)]);
    }
  }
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

export function outfit(scene, kind, biome) {
  const hero = kind === 'hero',
    ally = kind === 'ally',
    friend = hero || ally;
  const boss = kind === 'boss',
    heavy = boss || kind === 'brute',
    shade = kind === 'shade';
  const greek = biome === 'marathon',
    eagle = biome === 'tenochtitlan',
    japanese = !greek && !eagle;
  const n = shade ? 8 : ally ? 10 : 16,
    shape = sculpt(n);
  const { loft, oval, cord } = shape;
  const body = 'chest';
  const trim = friend
    ? ally
      ? 0xc49a58
      : 0xe7af56
    : boss
      ? eagle
        ? 0xf5be57
        : 0xec9f46
      : heavy
        ? 0xbc7153
        : 0x806759;
  const face = eagle ? 0x995b39 : greek ? 0xc2895f : 0xd39d77;
  const cloth = friend
    ? ally
      ? 0x1c5559
      : eagle
        ? 0x10756e
        : 0x99151e
    : boss
      ? eagle
        ? 0x0b887f
        : greek
          ? 0x263f50
          : 0x971521
      : 0x481b29;
  const suit = friend
    ? ally
      ? 0x3a786d
      : greek
        ? 0xe0cca2
        : eagle
          ? 0xc57624
          : 0xeadabc
    : boss
      ? eagle
        ? 0x18474a
        : greek
          ? 0x8c4827
          : 0x771c1a
      : 0x322434;
  const steel = friend
    ? eagle
      ? 0x6d3924
      : greek
        ? 0x936124
        : 0x1b273f
    : boss
      ? greek
        ? 0x6a3a20
        : 0x25202b
      : 0x211f2b;
  const light = friend
    ? ally
      ? 0x11ac92
      : 0x24cde5
    : boss
      ? greek
        ? 0x28baff
        : eagle
          ? 0x31ffce
          : 0xff440d
      : 0xff3608;
  const width = heavy ? 1.32 : 1;
  if (friend) {
    portrait(shape, greek, eagle, ally, face, trim, cloth);
    tails(shape, greek, eagle, cloth, trim, ally);
  } else phantom(shape, boss, heavy, greek, eagle, steel, trim, light);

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
    friend ? silk : lacquer,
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
  if (friend) {
    for (let i = 0; i < 3; i++) {
      const y = 0.695 + i * 0.038,
        r = 0.186 - i * 0.014;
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
      cord(
        body,
        steel,
        leather,
        [
          [0.144 * s, 0.697, 0.021, 0.047],
          [0.158 * s, 0.607, 0.133, 0.038],
          [0.079 * s, 0.523, 0.173, 0.029],
          [-0.12 * s, 0.24, 0.129, 0.021],
        ],
        6,
      );
      cord(
        body,
        trim,
        gold,
        [
          [0.144 * s, 0.713, 0.021, 0.01],
          [0.175 * s, 0.617, 0.154, 0.013],
          [0.089 * s, 0.523, 0.202, 0.01],
          [-0.104 * s, 0.24, 0.149, 0.009],
        ],
        5,
      );
      if (japanese) {
        cord(body, steel, leather, [
          [0.183 * s, 0.67, -0.029, 0.046],
          [0.15 * s, 0.562, -0.141, 0.027],
          [-0.169 * s, 0.234, -0.121, 0.022],
        ]);
        cord(body, trim, gold, [
          [0.18 * s, 0.681, -0.029, 0.01],
          [0.139 * s, 0.562, -0.169, 0.007],
          [-0.162 * s, 0.234, -0.14, 0.005],
        ]);
      }
    }
    if (eagle) {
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
    for (let i = 0; i < (shade ? 2 : 5); i++) {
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
  const tabard = friend && !japanese ? suit : steel;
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
    shade ? 12 : 32,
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
    shade ? 12 : 32,
    0.026,
    8,
  );
  if (!shade) {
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
    if (friend && greek && s < 0) continue;
    oval(body, trim, gold, 0, 0.538, 0.194 * s, 0.071, 0.071, 0.021, n);
    oval(body, steel, lacquer, 0, 0.538, 0.211 * s, 0.053, 0.053, 0.014, n);
    oval(body, friend ? trim : light, friend ? gold : flame, 0, 0.538, 0.223 * s, 0.024, 0.038, 0.008, n);
  }
  if (boss && eagle) {
    for (let i = 0; i < 9; i++) {
      cord(
        'tail' + i,
        i % 2 ? 0xb46a32 : ink,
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
    if (!greek || !friend) {
      const layers = shade ? 1 : 3;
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
        if (!shade)
          for (let k = -1; k < 2; k++)
            oval(arm, trim, gold, (r - 0.013 * k * k) * s, y + 0.041, 0.067 * k, 0.012, 0.012, 0.011, 5, 3);
      }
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
      oval(arm, trim, gold, -0.062 * s, 0.049, 0.1, 0.064, 0.062, 0.029, 11);
    }
    if (friend && japanese) {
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
    if (heavy) {
      for (let j = -1; j < 2; j++)
        cord(
          arm,
          steel,
          lacquer,
          [
            [0, -0.089, 0.069 * j, 0.089],
            [0.161 * s, 0.057, 0.11 * j, 0.058],
            [0.241 * s, 0.207, 0.143 * j, 0.002],
          ],
          6,
        );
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
    oval(hand, friend ? brown : steel, leather, 0, -0.409, 0.006, 0.073, 0.104, 0.081, n);
    if (!shade) {
      for (let k = 0; k < 4; k++) {
        oval(hand, friend ? face : trim, skin, 0.022 * s, -0.463, 0.06 - 0.039 * k, 0.044, 0.046, 0.024, 6);
      }
      oval(hand, friend ? face : trim, skin, -0.044 * s, -0.404, 0.069, 0.037, 0.052, 0.026, 7);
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
    const hem = japanese ? -0.524 : -0.344;
    loft(
      thigh,
      suit,
      silk,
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
    if (friend || boss) {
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
    if (!shade) {
      oval(calf, steel, lacquer, 0, -0.003, 0.082, 0.108, 0.122, 0.065, n);
      cord(calf, trim, gold, [
        [0, -0.415, 0.089, 0.007],
        [0, -0.151, 0.132, 0.011],
        [0, 0.029, 0.151, 0.012],
      ]);
    }
    loft(
      foot,
      friend ? brown : ink,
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
  }
  const size = { hero: 1, ally: 0.945, shade: 0.87, brute: 1.135, boss: 1.48 }[kind];
  const limit = { hero: 1, ally: 2, shade: 20, brute: 2, boss: 1 }[kind];
  return { ...shape.build(scene, kind, limit), kind, size, width, friend, heavy, greek, eagle };
}
