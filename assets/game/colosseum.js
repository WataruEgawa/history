import { climate } from './weather.js';
import { courtyard } from './terrain.js';
import { weatherMap } from './atmosphere.js';
import { seededRandom } from './landscape.js';

const { sin, cos, PI } = Math;
const tau = PI * 2;

// The Flavian amphitheatre seen from the sand: a podium wall, three tiers of
// stands filled with spectators and an arcade under open sky. The proportions
// are compressed so the stands read clearly from the follow camera.
export function makeExpedition(T, scene, stage, image, lightMode = false) {
  const rand = seededRandom(80217);
  const noise = weatherMap(T, seededRandom(3741854));
  const key = new T.DirectionalLight(0xffe2b8, 3.1);
  key.name = 'sun';
  key.position.set(-15, 17, -9);
  const fill = new T.DirectionalLight(0xdfe9ff, 0.9);
  fill.position.set(9, 7, 11);
  scene.background = new T.Color(0x86b4dc);
  scene.fog = new T.Fog(0xc8c2b0, 34, 118);
  scene.add(new T.HemisphereLight(0xd8e8ff, 0xb08a5c, 1.35), key, fill);
  const { step, pressure } = climate(T, scene, stage.id, key, fill, noise, lightMode);
  const sand = courtyard(T, scene, stage.id, pressure, lightMode);
  const positions = [],
    colors = [];
  const ink = new T.Color();
  function face(hex, ...points) {
    ink.set(hex);
    for (let i = 2; i < points.length; i++)
      for (const p of [points[0], points[i - 1], points[i]]) {
        positions.push(...p);
        colors.push(ink.r, ink.g, ink.b);
      }
  }
  const at = (a, r, y) => [r * sin(a), y, r * cos(a) * 1.06];
  const segments = 72;
  const travertine = [0xd9c7a1, 0xcdb88f, 0xe2d2b0, 0xc4ae86];
  function band(r1, y1, r2, y2, shades) {
    for (let i = 0; i < segments; i++) {
      const a = (i * tau) / segments,
        b = ((i + 1) * tau) / segments;
      face(shades[(i * 7) % shades.length], at(a, r1, y1), at(b, r1, y1), at(b, r2, y2), at(a, r2, y2));
    }
  }
  // Outer sand, then the marble podium that kept beasts away from the crowd.
  band(29.4, -0.05, 14, -0.05, [0xa67a45, 0x9f7340]);
  band(28.6, 3.1, 28.6, -0.2, [0xe6dcc4, 0xd9ccb0, 0xefe6d2]);
  band(28.9, 3.4, 28.4, 3.1, [0xb8452f]);
  const rows = [];
  let r = 28.9,
    y = 3.4;
  for (let tier = 0; tier < 3; tier++) {
    for (let j = 0; j < 6; j++) {
      band(r + 0.95, y, r, y, travertine);
      band(r + 0.95, y + 0.62, r + 0.95, y, [0xb39c72, 0xa68f66]);
      rows.push([r + 0.5, y, tier]);
      r += 0.95;
      y += 0.62;
    }
    band(r + 1.1, y, r, y, travertine);
    r += 1.1;
    band(r, y + 1.5, r, y, [0xcbb68c, 0xbfa97f]);
    y += 1.5;
  }
  // Arcade and cornice around the top.
  const bays = 48;
  for (let i = 0; i < bays; i++) {
    const a = (i * tau) / bays,
      b = ((i + 1) * tau) / bays,
      w = (b - a) * 0.24;
    face(travertine[i % 4], at(a - w, r, y), at(a + w, r, y), at(a + w, r, y + 5), at(a - w, r, y + 5));
    face(
      0x54483a,
      at(a + w, r + 1.4, y),
      at(b - w, r + 1.4, y),
      at(b - w, r + 1.4, y + 4.4),
      at(a + w, r + 1.4, y + 4.4),
    );
    for (let k = 0; k < 5; k++) {
      const u = k / 5,
        v = (k + 1) / 5,
        x = (t) => a + w + (b - a - 2 * w) * t,
        h = (t) => y + 3 + 1.4 * sin(PI * t);
      face(
        travertine[(i + 1) % 4],
        at(x(u), r, h(u)),
        at(x(v), r, h(v)),
        at(x(v), r, y + 5),
        at(x(u), r, y + 5),
      );
    }
  }
  band(r - 0.5, y + 5.8, r - 0.5, y + 5, [0xe4d6b6, 0xd8c7a0]);
  band(r + 0.4, y + 5.8, r - 0.5, y + 5.8, [0xcdbb93]);
  // Two gates for the fighters and the emperor's box between them.
  for (const a of [PI, 0]) {
    const d = 0.085;
    face(0x2b211a, at(a + d, 28.5, -0.1), at(a - d, 28.5, -0.1), at(a - d, 28.5, 2.6), at(a + d, 28.5, 2.6));
    for (const s of [-1, 1])
      face(
        0xf3ead6,
        at(a + s * d * 1.35, 28.45, -0.1),
        at(a + s * d, 28.45, -0.1),
        at(a + s * d, 28.45, 3.05),
        at(a + s * d * 1.35, 28.45, 3.05),
      );
  }
  const box = 2.72;
  for (let i = 0; i < 8; i++) {
    const a = box + (i - 4) * 0.035,
      b = a + 0.035;
    face(i % 2 ? 0x8c1f2c : 0xd9a441, at(b, 28.2, 6.6), at(a, 28.2, 6.6), at(a, 31.6, 7.4), at(b, 31.6, 7.4));
    face(i % 2 ? 0x7a1a28 : 0xc8923a, at(b, 28.2, 6.6), at(a, 28.2, 6.6), at(a, 28.2, 6), at(b, 28.2, 6));
    face(0x7a1a28, at(b, 28.35, 3.3), at(a, 28.35, 3.3), at(a, 28.35, 1.9), at(b, 28.35, 1.9));
  }
  // The velarium: strips of awning stretched inwards from the masts.
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24,
      b = a + tau / 24;
    if (i % 2) face(0xe9dcc0, at(a, r, y + 8), at(b, r, y + 8), at(b, r - 9, y + 6.4), at(a, r - 9, y + 6.4));
    face(0x6a5138, at(a, r, y + 5), at(a + 0.006, r, y + 5), at(a + 0.006, r, y + 9), at(a, r, y + 9));
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const stone = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, side: T.DoubleSide }),
  );
  stone.name = 'Amphitheatre';
  scene.add(stone);
  // Spectators: togas nearest the sand, darker cloth in the upper rows.
  const people = [];
  const cloth = [
    [0xf2ecdc, 0xe9dfc8, 0xf6f1e4, 0x9c2f3a],
    [0xd9c9a4, 0xb7834a, 0xe2d6bc, 0x7c4b33, 0x55708a],
    [0x8a5a3c, 0x6d6250, 0xa8743e, 0x4f5d4a, 0x7a3a34],
  ];
  for (const [radius, height, tier] of rows) {
    const count = Math.round(radius * (lightMode ? 1.9 : 5.6));
    for (let i = 0; i < count; i++) {
      if (rand() < 0.1) continue;
      const a = ((i + rand() * 0.5) * tau) / count;
      people.push([
        a,
        radius + rand() * 0.2,
        height,
        cloth[tier][Math.floor(rand() * cloth[tier].length)],
        rand(),
      ]);
    }
  }
  const body = new T.InstancedMesh(
    new T.CylinderGeometry(0.13, 0.25, 0.8, 5),
    new T.MeshLambertMaterial(),
    people.length,
  );
  const head = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.135, 0),
    new T.MeshLambertMaterial(),
    people.length,
  );
  const m = new T.Matrix4();
  const skin = [0xd9a47c, 0xc08a62, 0xa06a48, 0xe2b48e];
  people.forEach(([a, radius, h, c, k], i) => {
    const [x, , z] = at(a, radius, 0);
    m.makeTranslation(x, h + 0.4, z);
    body.setMatrixAt(i, m);
    body.setColorAt(i, ink.set(c));
    m.makeTranslation(x, h + 0.93, z);
    head.setMatrixAt(i, m);
    head.setColorAt(i, ink.set(skin[Math.floor(k * 4)]));
  });
  body.name = head.name = 'Spectators';
  body.frustumCulled = head.frustumCulled = false;
  scene.add(body, head);
  let turn = 0;
  const reduced = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  return (t, game) => {
    step(t, game);
    sand(t, game);
    if (reduced || lightMode) return;
    // A wave of cheering travels round the stands, a few hundred seats a frame.
    const share = Math.ceil(people.length / 6);
    for (let n = 0; n < share; n++) {
      const i = (turn = (turn + 1) % people.length);
      const [a, radius, h, , k] = people[i];
      const rise = Math.max(0, sin(a * 3 - t * 2.4 + k * 1.3)) ** 3 * 0.34 + 0.05 * sin(t * 7 + k * 20);
      const [x, , z] = at(a, radius, 0);
      body.setMatrixAt(i, m.makeTranslation(x, h + 0.4 + rise, z));
      head.setMatrixAt(i, m.makeTranslation(x, h + 0.93 + rise, z));
    }
    body.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = true;
  };
}
