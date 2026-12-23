// These are visual interpretations of one contingent in each campaign.
// The rank accents are gameplay cues, not proposed historical uniforms.
// The player-facing notes distinguish the sources and the invented details.
import { inherit } from './variants.js';
import { silk, lacquer, lamella, leather, gold, braid, brocade, scales, mail, quilt } from './actor-forms.js';

const goldThread = 0xcda567;
const { cos, sin, PI } = Math;
const sides = [-1, 1];
const head = 'head',
  body = 'chest';

// The first three colors belong to the coat, sleeves, and trousers. Natural
// materials and the cuts of the clothes are kept separate from unit role.
export const armies = {
  'jp-honnoji': {
    coat: 0x39272a,
    sleeves: 0xd6c69e,
    trousers: 0x343240,
    trim: 0xb74b31,
    collar: 0x9f3524,
    cap: 0x322126,
    skin: 0xc88e6d,
    hair: 0x21181b,
    hem: 0.289,
    material: lamella,
    style: 'jingasa',
    tassets: true,
  },
  'gr-marathon': {
    coat: 0x6f3353,
    sleeves: 0xb77533,
    trousers: 0x642543,
    trim: goldThread,
    collar: 0xc78d4d,
    cap: 0xb3753e,
    skin: 0xb77650,
    hair: 0x302020,
    hem: 0.442,
    material: brocade,
    style: 'felt',
    cuffs: true,
    flared: true,
    beard: true,
  },
  'mx-fall': {
    coat: 0xaa8357,
    sleeves: 0x9f4729,
    trousers: 0x6e3326,
    trim: 0xdab784,
    collar: 0x72251f,
    cap: 0x746d6b,
    skin: 0xc58b69,
    hair: 0x42251f,
    hem: 0.208,
    material: quilt,
    style: 'cap',
    cuffs: true,
    slashed: true,
    beard: true,
  },
  'tn-carthage': {
    coat: 0xc07a33,
    sleeves: 0xbe7831,
    trousers: 0xad733e,
    trim: 0x8d422b,
    collar: 0x8c3320,
    cap: 0xb1793b,
    skin: 0xc28860,
    hair: 0x35211e,
    hem: 0.357,
    material: silk,
    style: 'bronze',
    bare: true,
    cuirass: true,
  },
  'fr-alesia': {
    coat: 0x5b5252,
    sleeves: 0x8f2924,
    trousers: 0x8f2924,
    trim: 0xbc9058,
    collar: 0x8f2924,
    cap: 0x887459,
    skin: 0xc38b63,
    hair: 0x3c2520,
    hem: 0.39,
    material: mail,
    style: 'bronze',
    bare: true,
    shoulders: true,
  },
  'gb-hastings': {
    coat: 0x666974,
    sleeves: 0x686671,
    trousers: 0x634538,
    trim: 0xa94d2c,
    collar: 0x9c452d,
    cap: 0x777779,
    skin: 0xd4a07b,
    hair: 0x69412b,
    hem: 0.478,
    material: mail,
    style: 'nasal',
    coif: true,
    cuffs: true,
  },
  'iq-mongols': {
    coat: 0x984f33,
    sleeves: 0x995033,
    trousers: 0x5c423a,
    trim: 0xd9a664,
    collar: 0x553833,
    cap: 0x713a2c,
    skin: 0xb97e59,
    hair: 0x281d1b,
    hem: 0.515,
    material: silk,
    style: 'fur',
    crossed: true,
    cuffs: true,
    flared: true,
  },
  'jp-bunei': {
    coat: 0x784433,
    sleeves: 0x8a4633,
    trousers: 0x4a3938,
    trim: 0xc6985e,
    collar: 0x962b23,
    cap: 0x514a4a,
    skin: 0xc98a65,
    hair: 0x21171a,
    hem: 0.339,
    material: scales,
    style: 'tassel',
    tassets: true,
    flared: true,
    cuffs: true,
  },
  'tr-istanbul': {
    coat: 0x962831,
    sleeves: 0x902839,
    trousers: 0x493647,
    trim: 0xdba254,
    collar: 0x6e2f37,
    cap: 0xefe1bd,
    skin: 0xbd825f,
    hair: 0x352121,
    hem: 0.567,
    material: silk,
    style: 'turban',
    cuffs: true,
    flared: true,
    beard: true,
  },
  'in-panipat': {
    coat: 0x275c60,
    sleeves: 0x296668,
    trousers: 0xcb9465,
    trim: 0xe4b55b,
    collar: 0xb13a2b,
    cap: 0xefdcb2,
    skin: 0xb67751,
    hair: 0x271c1b,
    hem: 0.513,
    material: brocade,
    style: 'wrapped',
    crossed: true,
    cuffs: true,
    flared: true,
    beard: true,
  },
  'pe-cajamarca': {
    coat: 0x463141,
    sleeves: 0xc38b42,
    trousers: 0x403139,
    trim: 0xd4b07c,
    collar: 0x762626,
    cap: 0x545055,
    skin: 0xba7a58,
    hair: 0x311e1e,
    hem: 0.212,
    material: quilt,
    style: 'cap',
    slashed: true,
    beard: true,
    cuffs: true,
  },
  'et-adwa': {
    coat: 0xc8b389,
    sleeves: 0xc6ae81,
    trousers: 0xc4ae86,
    trim: 0x503529,
    collar: 0x66503c,
    cap: 0xebdbba,
    skin: 0xc38a65,
    hair: 0x3f2b27,
    hem: 0.216,
    material: silk,
    style: 'pith',
    cuffs: true,
  },
};
inherit(armies, 'armies');

function turban(shape, p, n, tall) {
  const { loft, cord } = shape;
  const h = tall ? 0.489 : 0.401;
  loft(
    head,
    0x8e2521,
    silk,
    [
      [0.216, 0.133, 0.148, -0.02],
      [0.302, 0.143, 0.162, -0.02],
      [h - 0.061, 0.118, 0.127, -0.019],
      [h, 0.048, 0.054, -0.021],
      [h + 0.007, 0.001, 0.001, -0.021],
    ],
    n,
  );
  const layers = tall ? 5 : 4;
  for (let i = 0; i < layers; i++) {
    const points = [],
      r = 0.139 + 0.016 * sin(0.88 * i);
    for (let j = 0; j <= n; j++) {
      const a = (j * 2 * PI) / n,
        y = 0.215 + 0.032 * i + 0.025 * cos(a + 1.1 * i) + 0.021 * cos(2 * a - 0.43 * i);
      points.push([r * sin(a), y, (r + 0.021) * cos(a) - 0.016, 0.036 + 0.004 * sin(a * i)]);
    }
    points.push(points[1]);
    cord(head, tall && i === 2 ? p.trim : p.cap, i === 2 ? braid : silk, points, 6);
  }
  if (tall)
    cord(head, p.cap, silk, [
      [0.11, 0.309, -0.118, 0.036],
      [0.157, 0.161, -0.13, 0.034],
      [0.139, -0.076, -0.18, 0.016],
    ]);
}

export function headwear(shape, p, n, veteran) {
  const { loft, cord, oval } = shape;
  const hat = p.cap;
  const crown = (rows) => loft(head, hat, p.style === 'bronze' ? gold : lacquer, rows, n + 6);
  const rim = (y, w, d, z = -0.013, c = hat, material = gold) =>
    loft(
      head,
      c,
      material,
      [
        [y, w, d, z],
        [y + 0.019, w + 0.003, d + 0.004, z],
        [y + 0.031, w - 0.007, d - 0.008, z],
      ],
      n,
    );
  const ties = (c, mat) => {
    for (const s of sides)
      cord(
        head,
        c,
        mat,
        [
          [s * 0.136, 0.202, 0.017, 0.012],
          [s * 0.127, 0.076, 0.016, 0.009],
          [s * 0.081, 0.011, 0.045, 0.008],
          [0, -0.012, 0.062, 0.009],
        ],
        4,
      );
  };
  switch (p.style) {
    case 'jingasa':
      crown([
        [0.171, 0.153, 0.166, -0.009],
        [0.186, 0.276, 0.279, -0.012],
        [0.197, 0.28, 0.282, -0.012],
        [0.269, 0.156, 0.167, -0.016],
        [0.345, 0.051, 0.053, -0.014],
        [0.351, 0.003, 0.004, -0.014],
      ]);
      loft(
        head,
        0x9f4327,
        braid,
        [
          [0.183, 0.273, 0.277, -0.012],
          [0.194, 0.282, 0.286, -0.012],
        ],
        n + 6,
      );
      oval(head, hat, lacquer, 0, 0.35, -0.011, 0.039, 0.016, 0.04, 7, 3);
      ties(p.trim, braid);
      break;
    case 'felt':
      loft(
        head,
        hat,
        silk,
        [
          [0.173, 0.127, 0.134, -0.011],
          [0.209, 0.149, 0.165, -0.013],
          [0.297, 0.154, 0.161, -0.017],
          [0.394, 0.093, 0.114, -0.042],
          [0.409, 0.067, 0.074, -0.094],
          [0.374, 0.004, 0.006, -0.171],
        ],
        n,
        0.027,
      );
      rim(0.185, 0.148, 0.163, -0.013, p.coat, braid);
      for (const s of sides)
        cord(
          head,
          hat,
          silk,
          [
            [s * 0.114, 0.237, -0.007, 0.063, 0.012],
            [s * 0.138, 0.138, -0.021, 0.098, 0.027],
            [s * 0.136, 0.029, -0.044, 0.082, 0.025],
            [s * 0.176, -0.077, -0.096, 0.028, 0.006],
          ],
          6,
        );
      break;
    case 'cap':
      // Low, round bowl and narrow brim. No tall, late-century comb.
      crown([
        [0.16, 0.137, 0.157, -0.012],
        [0.176, 0.193, 0.209, -0.016],
        [0.186, 0.199, 0.21, -0.016],
        [0.197, 0.152, 0.171, -0.015],
        [0.266, 0.136, 0.15, -0.019],
        [0.326, 0.104, 0.106, -0.02],
        [0.36, 0.04, 0.043, -0.022],
        [0.361, 0.001, 0.001, -0.023],
      ]);
      rim(0.197, 0.151, 0.168, -0.016, 0x4c342b, leather);
      if (veteran) ties(0x5f3924, leather);
      break;
    case 'bronze':
      crown([
        [0.144, 0.151, 0.172, -0.034],
        [0.179, 0.151, 0.173, -0.024],
        [0.217, 0.143, 0.164, -0.015],
        [0.296, 0.126, 0.143, -0.024],
        [0.352, 0.08, 0.086, -0.021],
        [0.369, 0.028, 0.029, -0.022],
      ]);
      rim(0.17, 0.156, 0.174, -0.024, p.trim);
      oval(head, hat, gold, 0, 0.382, -0.021, 0.043, 0.044, 0.041, 7);
      for (const s of sides)
        cord(
          head,
          hat,
          gold,
          [
            [s * 0.122, 0.169, 0.049, 0.04, 0.02],
            [s * 0.124, 0.115, 0.054, 0.051, 0.021],
            [s * 0.099, 0.033, 0.047, 0.054, 0.016],
            [s * 0.089, -0.009, 0.069, 0.018, 0.011],
          ],
          6,
        );
      break;
    case 'nasal':
      loft(
        body,
        p.coat,
        mail,
        [
          [0.625, 0.19, 0.159],
          [0.677, 0.159, 0.142],
          [0.752, 0.119, 0.118],
          [0.849, 0.114, 0.112],
        ],
        n,
        0.026,
      );
      loft(
        head,
        p.coat,
        mail,
        [
          [-0.144, 0.207, 0.177, -0.098],
          [0.006, 0.164, 0.15, -0.11],
          [0.146, 0.145, 0.156, -0.074],
          [0.236, 0.129, 0.147, -0.052],
        ],
        n,
        0.03,
      );
      crown([
        [0.164, 0.158, 0.178, -0.021],
        [0.213, 0.162, 0.174, -0.021],
        [0.319, 0.112, 0.128, -0.027],
        [0.441, 0.028, 0.026, -0.025],
        [0.459, 0.002, 0.003, -0.024],
      ]);
      rim(0.164, 0.163, 0.181, -0.021, 0x4a3e39, leather);
      cord(head, hat, lacquer, [
        [0, 0.08, 0.169, 0.014],
        [0, 0.174, 0.168, 0.022],
        [0, 0.242, 0.152, 0.013],
        [0, 0.319, 0.109, 0.012],
        [0, 0.436, 0.012, 0.006],
      ]);
      for (const s of sides)
        cord(
          head,
          p.coat,
          mail,
          [
            [s * 0.116, 0.203, 0.053, 0.052],
            [s * 0.131, 0.089, 0.022, 0.057],
            [s * 0.113, 0.018, 0.055, 0.042],
            [s * 0.065, -0.018, 0.083, 0.037],
            [0, -0.017, 0.091, 0.021],
          ],
          5,
        );
      break;
    case 'fur':
      loft(
        head,
        hat,
        silk,
        [
          [0.182, 0.148, 0.167, -0.026],
          [0.269, 0.166, 0.173, -0.023],
          [0.337, 0.131, 0.134, -0.038],
          [0.398, 0.065, 0.068, -0.056],
          [0.425, 0.006, 0.008, -0.067],
        ],
        n,
        0.038,
      );
      loft(
        head,
        0x45302a,
        silk,
        [
          [0.186, 0.154, 0.178, -0.031],
          [0.207, 0.191, 0.197, -0.029],
          [0.263, 0.184, 0.182, -0.024],
          [0.287, 0.146, 0.154, -0.023],
        ],
        n * 2,
        0.05,
        9,
      );
      for (const s of sides)
        cord(
          head,
          0x54392b,
          silk,
          [
            [s * 0.134, 0.246, -0.013, 0.077, 0.047],
            [s * 0.152, 0.132, -0.038, 0.09, 0.047],
            [s * 0.168, 0.03, -0.059, 0.051, 0.022],
          ],
          5,
        );
      break;
    case 'tassel':
      crown([
        [0.161, 0.168, 0.18, -0.02],
        [0.185, 0.198, 0.202, -0.024],
        [0.21, 0.169, 0.176, -0.016],
        [0.329, 0.115, 0.122, -0.018],
        [0.407, 0.041, 0.04, -0.016],
        [0.419, 0.007, 0.009, -0.013],
      ]);
      rim(0.178, 0.191, 0.199, -0.021, 0xb08046);
      oval(head, 0xad2521, silk, 0, 0.422, -0.019, 0.05, 0.042, 0.051, 8);
      for (const s of sides)
        cord(head, 0xa51b21, silk, [
          [0, 0.444, -0.019, 0.021],
          [s * 0.017, 0.46, -0.083, 0.027],
          [s * 0.039, 0.396, -0.169, 0.026],
          [s * 0.049, 0.275, -0.226, 0.005],
        ]);
      loft(
        head,
        p.coat,
        scales,
        [
          [-0.043, 0.185, 0.107, -0.105],
          [0.013, 0.182, 0.136, -0.077],
          [0.172, 0.154, 0.116, -0.078],
        ],
        n,
      );
      ties(p.trim, braid);
      break;
    case 'turban':
    case 'wrapped':
      turban(shape, p, n, p.style === 'wrapped');
      break;
    case 'pith':
      loft(
        head,
        hat,
        silk,
        [
          [0.178, 0.164, 0.192, -0.028],
          [0.183, 0.212, 0.254, -0.041],
          [0.195, 0.221, 0.262, -0.04],
          [0.211, 0.168, 0.186, -0.021],
          [0.288, 0.157, 0.167, -0.023],
          [0.342, 0.138, 0.149, -0.023],
          [0.388, 0.08, 0.081, -0.024],
          [0.398, 0.015, 0.016, -0.024],
        ],
        n,
      );
      rim(0.208, 0.172, 0.184, -0.024, 0xb29a6f, braid);
      oval(head, hat, silk, 0, 0.411, -0.021, 0.045, 0.019, 0.05, 6);
      ties(p.trim, leather);
      break;
  }
}

export function insignia(shape, p, n, guard, officer) {
  const { loft, cord, oval, sheet } = shape;
  if (p.style === 'pith') {
    for (let i = 0; i < 5; i++)
      oval(body, p.trim, gold, 0, 0.254 + i * 0.081, 0.16 + 0.009 * i, 0.01, 0.011, 0.008, 5, 3);
    loft(
      body,
      p.collar,
      leather,
      [
        [0.667, 0.124, 0.113],
        [0.724, 0.107, 0.098],
        [0.754, 0.097, 0.092],
      ],
      n,
    );
    for (const s of sides) {
      sheet(body, p.coat, silk, [
        [
          [s * 0.047, 0.389, 0.18],
          [s * 0.17, 0.391, 0.142],
        ],
        [
          [s * 0.044, 0.489, 0.198],
          [s * 0.178, 0.495, 0.159],
        ],
      ]);
      oval(body, p.collar, gold, s * 0.106, 0.472, 0.19, 0.009, 0.009, 0.007, 5, 3);
    }
    cord(body, 0x29283c, silk, [
      [0.194, 0.654, -0.052, 0.067],
      [0.177, 0.558, 0.143, 0.079],
      [0.053, 0.417, 0.189, 0.077],
      [-0.186, 0.136, 0.141, 0.073],
      [-0.245, 0.061, 0.003, 0.078],
      [-0.156, 0.206, -0.129, 0.074],
      [0.167, 0.594, -0.137, 0.069],
    ]);
  } else if (p.cuirass) {
    // A small bronze chest panel sits over the wool tunic.
    sheet(body, p.cap, gold, [
      [
        [-0.132, 0.305, 0.137],
        [0, 0.306, 0.167],
        [0.132, 0.305, 0.137],
      ],
      [
        [-0.137, 0.437, 0.181],
        [0, 0.449, 0.206],
        [0.137, 0.437, 0.181],
      ],
      [
        [-0.136, 0.563, 0.166],
        [0, 0.577, 0.202],
        [0.136, 0.563, 0.166],
      ],
    ]);
    for (const s of sides)
      cord(
        body,
        0x6a3826,
        leather,
        [
          [s * 0.181, 0.619, -0.116, 0.027],
          [s * 0.171, 0.68, 0.008, 0.031],
          [s * 0.128, 0.582, 0.154, 0.026],
          [s * 0.113, 0.542, 0.182, 0.025],
        ],
        5,
      );
  } else if (p.crossed) {
    cord(body, p.trim, braid, [
      [-0.117, 0.692, 0.068, 0.019],
      [-0.076, 0.588, 0.169, 0.021],
      [0.095, 0.458, 0.183, 0.019],
      [0.177, 0.287, 0.11, 0.021],
      [0.188, 0.164, 0.079, 0.014],
    ]);
    cord(body, p.collar, braid, [
      [0.128, 0.674, 0.083, 0.021],
      [0.101, 0.592, 0.154, 0.019],
      [0.005, 0.518, 0.182, 0.01],
    ]);
  } else if (p.tassets) {
    const rowCount = guard ? 6 : 4;
    for (let j = 0; j < rowCount; j++) {
      const k = j / (rowCount - 1);
      const w = 0.247 + 0.059 * k,
        y = 0.196 + 0.36 * k;
      loft(
        body,
        p.coat,
        p.material,
        [
          [y, w, 0.179 + 0.031 * k],
          [y + 0.082, w - 0.004, 0.168 + 0.027 * k],
        ],
        n,
      );
      loft(
        body,
        p.trim,
        braid,
        [
          [y, w + 0.006, 0.183 + 0.031 * k],
          [y + 0.015, w + 0.006, 0.183 + 0.032 * k],
        ],
        n,
      );
    }
    for (const s of sides) {
      // The visible lacing continues from the shoulder seam to the belt.
      for (const front of sides) {
        cord(
          body,
          p.collar,
          braid,
          [
            [0.174 * s, 0.614, 0.16 * front, 0.012],
            [0.158 * s, 0.498, 0.187 * front, 0.01],
            [0.149 * s, 0.388, 0.161 * front, 0.011],
            [0.134 * s, 0.271, 0.168 * front, 0.009],
            [0.122 * s, 0.186, 0.165 * front, 0.012],
          ],
          4,
        );
      }
      cord(body, p.collar, braid, [
        [s * 0.183, 0.582, 0.159, 0.027],
        [s * 0.201, 0.679, 0.046, 0.033],
        [s * 0.178, 0.616, -0.119, 0.029],
      ]);
    }
  } else if (p.shoulders) {
    for (const s of sides)
      cord(
        body,
        p.coat,
        mail,
        [
          [s * 0.21, 0.551, -0.113, 0.068],
          [s * 0.181, 0.638, -0.028, 0.088],
          [s * 0.158, 0.628, 0.119, 0.072],
          [s * 0.119, 0.451, 0.193, 0.031],
        ],
        6,
      );
  } else if (p.style === 'turban') {
    for (const s of sides)
      cord(body, p.trim, braid, [
        [s * 0.127, 0.692, 0.073, 0.026],
        [s * 0.105, 0.575, 0.17, 0.031],
        [s * 0.037, 0.461, 0.197, 0.024],
        [s * 0.017, 0.364, 0.172, 0.014],
        [s * 0.017, 0.179, 0.17, 0.012],
      ]);
    for (let j = 0; j < 4; j++)
      cord(body, goldThread, braid, [
        [-0.073, 0.202 + 0.07 * j, 0.165 + 0.011 * j, 0.008],
        [0.073, 0.202 + 0.07 * j, 0.165 + 0.011 * j, 0.008],
      ]);
  } else {
    for (const s of sides)
      cord(
        body,
        p.collar,
        braid,
        [
          [s * 0.138, 0.675, 0.054, 0.017],
          [s * 0.113, 0.586, 0.154, 0.018],
          [0, 0.538, 0.193, 0.014],
        ],
        5,
      );
    if (p.slashed)
      for (let i = 0; i < 6; i++)
        oval(body, p.trim, gold, 0, 0.212 + 0.061 * i, 0.161 + 0.0076 * i, 0.01, 0.01, 0.008, 5, 3);
  }
  if (officer) {
    // The ochre sash is a shared gameplay cue, visible from behind as well.
    for (const sign of sides) {
      cord(
        body,
        0xe8a022,
        braid,
        [
          [-0.21, 0.671, sign * 0.033, 0.051, 0.064],
          [-0.168, 0.583, sign * 0.156, 0.044, 0.07],
          [-0.043, 0.453, sign * 0.194, 0.041, 0.068],
          [0.171, 0.216, sign * 0.15, 0.04, 0.065],
          [0.208, 0.138, sign * 0.097, 0.036, 0.059],
        ],
        7,
      );
    }
  }
}
