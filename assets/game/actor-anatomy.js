// Hand, footwear and elbow detailing shared by the human rigs. The forearm
// starts at the elbow. The four fingers pivot together across the metacarpals,
// independently of the thumb, so the wrist need not snap between gestures.
import { skin, silk, braid, leather } from './actor-forms.js';
const sides = [-1, 1];
export function handOf(shape, s, tone, detail = 0) {
  const { loft, cord } = shape;
  const wrist = 'hand' + s;
  const n = detail ? 10 : 6;
  loft(
    wrist,
    tone,
    skin,
    [
      [-0.47, 0.021, 0.045, 0, 0, 0.73],
      [-0.451, 0.038, 0.064],
      [-0.424, 0.044, 0.067, 0.001],
      [-0.398, 0.043, 0.063, 0.005],
      [-0.369, 0.039, 0.052],
      [-0.329, 0.045, 0.052],
    ],
    n,
  );
  // Broader root at the thumb mound, separate first and second phalanges.
  cord(
    wrist,
    tone,
    skin,
    [
      [-s * 0.013, -0.365, 0.029, 0.023],
      [-s * 0.028, -0.398, 0.049, 0.026],
      [-s * 0.043, -0.433, 0.063, 0.019],
      [-s * 0.052, -0.459, 0.051, 0.015],
      [-s * 0.053, -0.468, 0.043, 0.004],
    ],
    detail ? 8 : 5,
  );
  const finger = 'digits' + s;
  for (let j = 0; j < 4; j++) {
    const z = 0.047 - 0.031 * j,
      r = 0.0168 - 0.00094 * j;
    const length = [0.083, 0.09, 0.081, 0.062][j];
    cord(
      finger,
      tone,
      skin,
      [
        [0.017 * s, -0.427, z, r * 1.05],
        [0.019 * s, -0.458, z, r * 1.08],
        [0.011 * s, -0.453 - length * 0.59, z * 1.1, r * 0.96],
        [-0.008 * s, -0.451 - length * 0.93, z * 1.12, r * 0.83],
        [-0.022 * s, -0.451 - length, z * 1.1, 0.004],
      ],
      detail ? 6 : 4,
    );
    if (detail === 2)
      cord(
        wrist,
        tone,
        skin,
        [
          [s * 0.035, -0.373, z * 0.52, 0.003],
          [s * 0.043, -0.413, z * 0.91, 0.004],
          [s * 0.033, -0.449, z, 0.006],
        ],
        4,
      );
  }
}

// Straps run over the instep, across the toes and around the ankle. The toe
// pads and the edge binding remain above the contact plane (y = -.126).
export function sandal(shape, foot, tone, detail) {
  const { loft, cord, oval } = shape;
  const hide = 0x5b3320;
  const side = foot.endsWith('-1') ? -1 : 1;
  // The heel is narrower than the ball. The toes end before the sandal rim.
  loft(
    foot,
    tone,
    skin,
    [
      [-0.089, 0.081, 0.151, 0.047],
      [-0.061, 0.088, 0.147, 0.045],
      [-0.034, 0.082, 0.119, 0.035],
      [0.012, 0.076, 0.099, 0.02],
      [0.061, 0.067, 0.08, 0.003],
      [0.079, 0.041, 0.044],
    ],
    detail ? 14 : 8,
  );
  loft(
    foot,
    0xad8054,
    leather,
    [
      [-0.102, 0.097, 0.184, 0.058],
      [-0.084, 0.098, 0.183, 0.057],
    ],
    detail ? 14 : 8,
  );
  for (const q of sides) {
    cord(
      foot,
      hide,
      leather,
      [
        [q * 0.093, -0.083, 0.113, 0.013],
        [q * 0.081, -0.034, 0.118, 0.017],
        [q * 0.037, 0.029, 0.094, 0.014],
        [-q * 0.059, 0.054, 0.063, 0.013],
        [-q * 0.081, 0.017, 0.015, 0.009],
      ],
      5,
    );
    cord(
      foot,
      hide,
      leather,
      [
        [q * 0.081, -0.083, -0.036, 0.014],
        [q * 0.078, 0.011, -0.039, 0.016],
        [q * 0.051, 0.069, 0.009, 0.013],
      ],
      5,
    );
    cord(
      foot,
      hide,
      leather,
      [
        [q * 0.076, -0.074, 0.178, 0.016],
        [q * 0.055, -0.039, 0.17, 0.016],
        [0, -0.019, 0.163, 0.015],
      ],
      5,
    );
  }
  loft(
    foot,
    hide,
    leather,
    [
      [0.032, 0.084, 0.104, 0.013],
      [0.058, 0.084, 0.101, 0.013],
    ],
    detail ? 12 : 8,
  );
  for (let j = 0; j < 5; j++)
    oval(
      foot,
      tone,
      skin,
      side * (-0.049 + j * 0.026),
      -0.063,
      0.208 - 0.004 * j,
      0.018 - 0.001 * j,
      0.023 - 0.001 * j,
      0.028 - 0.002 * j,
      detail ? 7 : 5,
      3,
    );
}

// Shallow bias-cut ridges hug the sleeve just above and below the elbow.
// They lean away from the bend and break up the long straight silhouette.
export function elbowFolds(shape, s, tone, cloth = silk) {
  const { cord } = shape;
  for (let j = 0; j < 3; j++) {
    const y = -0.276 - 0.026 * j,
      r = 0.093 - 0.004 * j;
    cord(
      'arm' + s,
      tone,
      cloth,
      [
        [-0.021 * s, y + 0.028, -0.081, 0.003],
        [s * 0.058, y + 0.021, -0.062, 0.011],
        [s * r, y + 0.002, 0, 0.014],
        [s * 0.066, y + 0.009, 0.061, 0.011],
        [s * 0.026, y - 0.022, 0.083, 0.001],
      ],
      4,
    );
  }
  for (let j = 0; j < 2; j++) {
    const y = -0.073 - 0.038 * j;
    cord(
      'hand' + s,
      tone,
      cloth,
      [
        [s * 0.018, y + 0.031, -0.087, 0.003],
        [s * 0.061, y + 0.004, -0.062, 0.012],
        [s * 0.089, y + 0.017, 0.003, 0.012],
        [s * 0.071, y + 0.002, 0.051, 0.01],
        [s * 0.017, y - 0.021, 0.087, 0.002],
      ],
      4,
    );
  }
}

export function bootSeams(shape, foot, leg, tone) {
  const { cord } = shape;
  cord(foot, tone, leather, [
    [-0.09, -0.052, 0.089, 0.004],
    [-0.071, -0.004, 0.092, 0.008],
    [-0.014, 0.027, 0.121, 0.007],
    [0.061, -0.001, 0.097, 0.007],
    [0.091, -0.052, 0.091, 0.005],
  ]);
  for (const s of sides)
    cord(
      leg,
      tone,
      braid,
      [
        [s * 0.066, -0.49, 0.046, 0.004],
        [s * 0.079, -0.439, 0.031, 0.01],
        [s * 0.074, -0.391, -0.053, 0.004],
      ],
      4,
    );
}
