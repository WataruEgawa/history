import { braid, silk, gold, damask, tartan } from './actor-forms.js';
const { min, cos, sin, PI } = Math;

// The scarf is drawn across a longitudinal strip (-Z at rest). The other
// cloaks drop from the shoulder (-Y). Use the same spline for the hems and
// for the fabric so a turn cannot separate the embroidery from its base.
export function mantle(shape, color, edge, ally, cut, fabric = silk) {
  const scarf = cut === 'scarf',
    full = cut === 'mantle';
  const count = scarf ? 8 : 6;
  const columns = scarf ? (ally ? 8 : 18) : ally ? 14 : 32;
  const rows = [],
    chain = [];
  const material = fabric === silk && !ally ? damask : fabric;
  for (let i = 0; i <= count; i++) {
    const u = i / count,
      row = [];
    const width = scarf ? 0.081 + 0.053 * u : full ? 0.227 + 0.235 * u : 0.232 + 0.122 * u;
    const skew = full ? (fabric === tartan ? 0.106 : 0.038) : 0.147;
    chain.push('cloth' + i);
    for (let j = 0; j <= columns; j++) {
      const k = (2 * j) / columns - 1;
      const phase = k * (scarf ? 7.8 : 15.7) + 1.6 * u + 0.74 * sin(6 * k + 3 * u);
      const roll = cos(phase) + 0.31 * cos(2 * phase + 0.8);
      const pleat = (scarf ? 0.016 : 0.029) * roll * (1 - 0.26 * u);
      const end = i === count ? 0.021 * sin(7 * k + 0.53) + 0.013 * cos(12 * k) : 0;
      const ao = (0.89 + 0.167 * roll - 0.09 * k * k) * min(1, 0.44 + u * 1.8);
      row.push(
        scarf
          ? [k * width + 0.014 * sin(6 * u), pleat + 0.015 * k * sin(5 * u), end - 0.047 * k * k, ao]
          : [k * width + skew * u, 0.023 * sin(5 * k + 1.7) + u * k * skew + end, 0.121 * k * k - pleat, ao],
      );
    }
    rows.push(row);
  }
  const axis = scarf ? 2 : 1;
  shape.train(chain, color, material, rows, axis, !ally);

  function line(point, h = 0.004) {
    const [x, y, z, light] = point;
    return [x, scarf ? y + h : y, scarf ? z : z - h, light];
  }
  for (const right of [false, true]) {
    const k = right ? columns : 0;
    const dir = right ? -1 : 1;
    const seams = rows.map((row) => [line(row[k]), line(row[k + dir])]);
    shape.train(chain, edge, braid, seams, axis);
    if (!ally) {
      // The smaller inside piping crosses the cloth on the same creases.
      const fine = rows.map((row) => {
        const a = line(row[k + dir * 2]),
          b = line(row[k + dir * 3]);
        return [a, a.map((v, i) => v * 0.71 + b[i] * 0.29)];
      });
      shape.train(chain, edge, gold, fine, axis);
    }
  }
  const last = rows.at(-1),
    anchor = chain.at(-1);
  for (const distance of ally ? [0.024] : [0.021, 0.048, 0.091]) {
    const border = [0, distance === 0.048 ? 0.022 : 0.009].map((step) =>
      last.map((point) => {
        const p = line(point, 0.008);
        p[axis] += step + distance;
        return p;
      }),
    );
    shape.sheet(anchor, edge, braid, border);
  }
  if (!ally) {
    // Individual twisted tassels break up a perfectly straight lower edge.
    const fringe = scarf ? 12 : 24;
    for (let i = 0; i <= fringe; i++) {
      const t = (i * columns) / fringe,
        k = Math.min(columns - 1, Math.floor(t));
      const q = last[k].map((v, j) => v + (last[k + 1][j] - v) * (t - k));
      const length = (scarf ? 0.053 : 0.041) + 0.009 * sin(i * 7.7);
      const tuft = [0.0, 0.31, 0.8, 1].map((f, j) => {
        const [x, y, z] = q;
        const ripple = 0.007 * f * cos(i * 4 + f * 3);
        return [
          x + ripple,
          scarf ? y + ripple : y - f * length,
          scarf ? z - f * length : z - 0.43 * ripple,
          [0.004, 0.006, 0.004, 0.0007][j],
        ];
      });
      shape.cord(anchor, i % 4 ? color : edge, braid, tuft, 4);
    }
  }
}

// Raised cords anchor the scarf at the nape and fasten the indigo shoulder
// panels. The waist ties and shin bindings follow their own joint spaces.
export function kyotoTies(shape, indigo, cloth, edge, ally) {
  const { cord, oval } = shape;
  const body = 'chest';
  oval(body, cloth, damask, 0, 0.716, -0.17, 0.112, 0.078, 0.084, ally ? 8 : 16, 5);
  for (const s of [-1, 1]) {
    const tie = [
      [s * 0.117, 0.657, -0.13, 0.023],
      [s * 0.082, 0.537, -0.168, 0.019],
      [-s * 0.014, 0.419, -0.174, 0.017],
      [-s * 0.099, 0.313, -0.159, 0.018],
      [-s * 0.132, 0.185, -0.127, 0.018],
    ];
    cord(body, indigo, braid, tie, 6);
    if (!ally)
      cord(
        body,
        edge,
        braid,
        tie.map(([x, y, z, r]) => [x, y, z - r * 0.89, 0.0033]),
        4,
      );
    const loop = [
      [s * 0.009, 0.085, -0.218, 0.014],
      [s * 0.076, 0.121, -0.212, 0.018],
      [s * 0.144, 0.106, -0.195, 0.017],
      [s * 0.125, 0.081, -0.219, 0.018],
      [s * 0.064, 0.063, -0.23, 0.014],
      [s * 0.005, 0.08, -0.237, 0.014],
    ];
    cord(body, cloth, braid, loop, 6);
    for (let row = 0; row < 2; row++) {
      const knots = [];
      for (let i = 0; i <= 12; i++) {
        const a = (PI * i) / 12,
          x = s * sin(a),
          z = cos(a);
        const twist = 0.006 * cos(i * 2.1 + row * PI);
        knots.push([x * 0.277, 0.071 + 0.016 * row + twist, 0.201 * z, 0.009]);
      }
      cord(body, row ? edge : indigo, braid, knots, 4);
    }
    if (!ally) {
      const calf = 'calf' + s;
      for (let j = 0; j < 2; j++) {
        const turns = [];
        for (let i = 0; i <= 17; i++) {
          const u = i / 17,
            a = (j === 0 ? -1 : 1) * 2.25 * PI * u + 0.62;
          const r = 0.102 - 0.012 * u;
          turns.push([sin(a) * r, -0.352 - 0.1 * u, cos(a) * (r + 0.013) - 0.01, 0.008]);
        }
        cord(calf, j ? edge : cloth, braid, turns, 5);
      }
      // Curved top-stitching along the outside of each cuff.
      for (let j = 0; j < 2; j++) {
        const seam = [];
        for (let i = 0; i <= 7; i++) {
          const t = i / 7;
          seam.push([(0.068 + 0.036 * t) * s, -0.323 + 0.165 * t, 0.024 * (j ? 1 : -1) * sin(PI * t), 0.004]);
        }
        cord('hand' + s, edge, braid, seam, 4);
      }
    }
  }
  oval(body, edge, gold, 0, 0.092, -0.238, 0.035, 0.036, 0.017, 9, 4);
  oval(body, indigo, silk, 0, 0.092, -0.251, 0.023, 0.024, 0.011, 8, 3);
}
