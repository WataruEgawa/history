import { makeRibbons } from './ribbons.js';
const { sin, cos, PI, min, max } = Math;
const turn = 2 * PI;
const clamp = (v) => min(1, max(0, v));

const duration = {
  stride: 0.31,
  strike: 0.31,
  skill: 0.6,
  hurt: 0.25,
  dash: 0.52,
  evade: 0.39,
  perfect: 0.66,
  counter: 0.42,
  burst: 0.81,
  charge: 0.44,
  hit: 0.28,
  vanish: 0.65,
  slam: 0.49,
  spawn: 0.65,
  danger: 0.9,
  shock: 0.56,
  break: 0.63,
  boss: 0.94,
  rage: 0.8,
  pickup: 0.6,
  mend: 0.72,
  ward: 0.7,
  haste: 0.59,
  step: 0.67,
};

// Local dust, reflective flecks, lift and wind. The same movement kicks up
// ash in Kyoto, low spray on the coast and dry ochre grit in the highlands.
const ground = {
  'jp-honnoji': [0x9d8774, 0xff9343, 1.44, 0.57],
  'gr-marathon': [0xd6b48c, 0xffedce, 0.68, 0.34],
  'mx-fall': [0x9fb9b4, 0x91ebde, 0.82, 0.18],
  'tn-carthage': [0xc88463, 0xffb163, 1.13, -0.37],
  'fr-alesia': [0x80693d, 0xe4ce84, 0.8, -0.49],
  'gb-hastings': [0x9a9a86, 0xdbe9ed, 1.02, 0.66],
  'iq-mongols': [0xc29064, 0xe8c497, 0.94, -0.39],
  'jp-bunei': [0x9fb7c2, 0xbfdaff, 0.78, -0.87],
  'tr-istanbul': [0xac9376, 0xf6be67, 0.94, 0.37],
  'in-panipat': [0xd29c64, 0xffda91, 1.18, 0.8],
  'pe-cajamarca': [0xb2a18c, 0xe0cebb, 0.98, -0.36],
  'et-adwa': [0xa36243, 0xffc985, 0.85, 0.66],
};

// Two reusable vertex streams: a normal-blended silhouette for dark effects
// and an additive layer for energy. Both depth-test against the characters.
function stream(T, scene, additive, capacity) {
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(capacity * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array(capacity * 4), 4);
  const indices = new T.BufferAttribute(new Uint16Array(capacity * 6), 1);
  geometry.setAttribute('position', positions.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('color', colors.setUsage(T.DynamicDrawUsage));
  geometry.setIndex(indices.setUsage(T.DynamicDrawUsage));
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: additive ? T.AdditiveBlending : T.NormalBlending,
    }),
  );
  mesh.name = additive ? 'Energy trails' : 'Dust and fragments';
  mesh.renderOrder = additive ? 5 : 4;
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);

  let count = 0,
    used = 0;
  function reserve(n) {
    if (count + n > capacity) return -1;
    count += n;
    return count - n;
  }
  function point(i, x, y, z, c, alpha) {
    positions.setXYZ(i, x, y, z);
    colors.setXYZW(i, c.r, c.g, c.b, alpha);
  }
  function triangle(i, j, k) {
    indices.array[used++] = i;
    indices.array[used++] = j;
    indices.array[used++] = k;
  }
  function join(i, stride) {
    triangle(i, i + 1, i + stride);
    triangle(i + 1, i + stride, i + stride + 1);
  }
  function upload(attribute, n) {
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, n);
    attribute.needsUpdate = true;
  }
  function flush() {
    mesh.visible = used > 0;
    if (used) {
      geometry.setDrawRange(0, used);
      upload(positions, count * 3);
      upload(colors, count * 4);
      upload(indices, used);
    }
    count = used = 0;
  }
  return { reserve, point, triangle, join, flush };
}

export function makeEffects(T, scene, { lightMode = false } = {}) {
  const reduce = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const sparse = lightMode || reduce;
  const density = reduce ? 0.36 : lightMode ? 0.58 : 1;
  const ink = stream(T, scene, false, sparse ? 4096 : 8192);
  const glow = stream(T, scene, true, sparse ? 10240 : 20480);
  const [ice, sky, blue, honey, gold, copper, ember, coal, grey, violet, mint] = [
    0xe4f6ff, 0x74c1ed, 0x367ed3, 0xffedbb, 0xffb853, 0xbc683b, 0xff7136, 0x231c29, 0x848798, 0x9a90d9,
    0x3ae5b6,
  ].map((rgb) => new T.Color(rgb));
  const ribbons = makeRibbons(T, glow, lightMode);
  const dust = new T.Color(),
    fleck = new T.Color();
  let lift, wind;
  let terrain;
  let clock = 0;
  function surface(id) {
    const next = ground[id] || ground['jp-honnoji'];
    if (next === terrain) return;
    terrain = next;
    dust.set(terrain[0]);
    fleck.set(terrain[1]);
    lift = terrain[2];
    wind = terrain[3];
  }

  // One bright ridge between feathered edges, in the horizontal plane.
  function ring(batch, f, radius, width, y, color, alpha, segments = sparse ? 32 : 56) {
    const start = batch.reserve(segments * 3);
    if (start < 0) return;
    for (let j = 0; j < segments; j++) {
      const angle = (turn * j) / segments;
      const sx = sin(angle),
        sz = cos(angle);
      const i = start + j * 3;
      batch.point(i, f.x + sx * max(0, radius - width), y, f.z + sz * max(0, radius - width), color, 0);
      batch.point(i + 1, f.x + sx * radius, y, f.z + sz * radius, color, alpha);
      batch.point(i + 2, f.x + sx * (radius + width), y, f.z + sz * (radius + width), color, 0);
      const stride = j + 1 < segments ? 3 : 3 - segments * 3;
      batch.join(i, stride);
      batch.join(i + 1, stride);
    }
  }

  // A tapered ray with an arbitrary 3D axis and cross axis.
  function ray(batch, x, y, z, dx, dy, dz, wx, wy, wz, c, alpha, edge = 0) {
    const i = batch.reserve(5);
    if (i < 0) return;
    batch.point(i, x, y, z, c, alpha);
    batch.point(i + 1, x + dx, y + dy, z + dz, c, edge);
    batch.point(i + 2, x + wx, y + wy, z + wz, c, edge);
    batch.point(i + 3, x - dx, y - dy, z - dz, c, edge);
    batch.point(i + 4, x - wx, y - wy, z - wz, c, edge);
    for (let k = 1; k <= 4; k++) batch.triangle(i, i + k, i + (k % 4) + 1);
  }

  function star(x, y, z, size, color, alpha) {
    ray(glow, x, y, z, size, 0, 0, 0, size * 0.1, 0, color, alpha);
    ray(glow, x, y, z, 0, size * 0.78, 0, size * 0.06, 0, 0, ice, alpha);
    ray(glow, x, y, z, size * 0.46, 0, 0, 0, size * 0.43, 0, color, alpha * 0.46);
  }

  // A gold mark every hour, with an engraved dark backing against light sand.
  function dial(f, r, angle, alpha, hands) {
    ring(ink, f, r, 0.11, 0.082, blue, alpha * 0.46);
    ring(glow, f, r, 0.061, 0.09, sky, alpha);
    ring(glow, f, r * 0.825, 0.033, 0.09, honey, alpha * 0.73);
    for (let i = 0; i < 12; i++) {
      const a = (i * turn) / 12 + angle;
      const sx = sin(a),
        sz = cos(a);
      const major = i % 3 === 0;
      const len = (major ? 0.155 : 0.068) * r;
      ray(
        glow,
        f.x + sx * r * 0.94,
        0.11,
        f.z + sz * r * 0.94,
        sx * len,
        0,
        sz * len,
        sz * 0.053,
        0,
        -sx * 0.053,
        major ? honey : gold,
        alpha,
        alpha * 0.34,
      );
    }
    if (!hands) return;
    for (let i = 0; i < 2; i++) {
      const a = angle + (i ? PI * 0.58 + 0.17 * hands : hands);
      const len = (i ? 0.34 : 0.55) * r;
      const sx = sin(a),
        sz = cos(a);
      ray(
        glow,
        f.x + sx * len * 0.76,
        0.12,
        f.z + sz * len * 0.76,
        sx * len,
        0,
        sz * len,
        0.052 * sz,
        0,
        -0.052 * sx,
        i ? ice : honey,
        alpha,
        alpha * 0.27,
      );
    }
  }

  function strike(f, t) {
    const spin = f.step === 3 || f.type === 'counter';
    const side = f.step === 2 ? -1 : 1;
    const head = 1 - (1 - clamp(0.13 + t * 1.52)) ** 2;
    const tail = clamp(1.25 * t * t - 0.25);
    const length = spin ? turn : f.motion === 'rush' ? 1.27 : f.motion === 'rise' ? 2.18 : PI;
    const slices = (spin ? 64 : 38) / (sparse ? 2 : 1);
    const fade = clamp((1 - t) * 2.42) * (reduce ? 0.45 : 0.76);
    const hue = spin ? gold : sky;
    const start = glow.reserve((slices + 1) * 7);
    if (start < 0) return;
    for (let j = 0; j <= slices; j++) {
      const u = j / slices;
      const p = tail + (head - tail) * u;
      const a = f.yaw + side * (p - 0.5) * length;
      const sx = sin(a),
        sz = cos(a);
      const r = f.radius * (0.59 + 0.41 * head) - 0.46 * (1 - u) ** 2;
      const y =
        f.motion === 'rise'
          ? 0.19 + 1.82 * p
          : f.motion === 'pulse'
            ? 0.23 + 0.57 * (1 - p)
            : spin
              ? 1.08 + 0.36 * sin(turn * p)
              : 1.19 + side * (0.5 - p) * 1.12;
      const x = f.x + r * sx,
        z = f.z + r * sz;
      const taper = Math.sqrt(max(0, sin(PI * u))) * fade;
      const dx = sx * taper,
        dz = sz * taper;
      const bright = fade * clamp((1 - u) * 13) * min(1, u * 2.74);
      const i = start + j * 7;
      // A blue veil, a thin moving crest, then a second broken filament.
      glow.point(i, x - dx * 1.35, y - 0.21, z - dz * 1.35, blue, 0);
      glow.point(i + 1, x - dx * 0.28, y - 0.09, z - dz * 0.28, blue, bright * 0.36);
      glow.point(i + 2, x - dx * 0.072, y - 0.031, z - dz * 0.072, hue, bright * 0.79);
      glow.point(i + 3, x, y, z, spin ? honey : ice, bright);
      glow.point(i + 4, x + dx * 0.18, y + 0.04, z + dz * 0.18, hue, 0);
      const d = 0.3 + 0.18 * sin(p * PI);
      glow.point(i + 5, x - dx * d, y + 0.12, z - dz * d, honey, bright * (0.4 + 0.31 * sin(p * 19)));
      glow.point(i + 6, x - dx * (d + 0.036), y + 0.147, z - dz * (d + 0.036), hue, bright * 0.09);
      if (j < slices) {
        for (let k = 0; k < 4; k++) glow.join(i + k, 7);
        glow.join(i + 5, 7);
      }
      if (j === slices - 2) star(x, y, z, 0.48 * fade, spin ? honey : ice, fade);
    }
    if (spin) ring(glow, f, f.radius * head, 0.13, 0.09, sky, fade * 0.44);
  }

  // The wake stretches only between the take-off and the actual landing.
  // This also keeps it inside the arena when a roll is constrained at a wall.
  function art(f, t, hero) {
    const pre = f.length - f.life;
    if (!f.landed && hero && f.kind === 'hero' && f.delay) {
      if (!hero.skill && pre < f.delay) {
        f.life = 0;
        return;
      }
      f.x = hero.x;
      f.z = hero.z;
    }
    const cast = f.motion === 'cast';
    const spin = f.motion === 'spin';
    const hue = cast ? violet : spin ? gold : f.motion === 'rush' ? mint : sky;
    if (pre < f.delay) {
      ring(glow, f, 0.93 * (1 - pre / f.delay) + 0.26, 0.13, 0.16 + pre * 2, hue, 0.68);
      return;
    }
    f.landed = true;
    const v = clamp((pre - f.delay) / max(0.01, f.length - f.delay));
    const r = f.radius * (cast ? 1 - v ** 1.65 : 1 - (1 - v) ** 4);
    const intensity = (1 - v) * (reduce ? 0.52 : 1);
    ring(glow, f, r, 0.27, 0.14, hue, 0.75 * intensity);
    ring(glow, f, r * 0.91, 0.072, 0.11, ice, intensity);
    if (!sparse) dial(f, f.radius, spin ? v * 1.8 : -v * 0.67, intensity * 0.45, spin ? 8 : 12);
    const n = sparse ? 8 : 18;
    for (let i = 0; i < n; i++) {
      const a = (i * turn) / n + f.yaw + (spin ? 2.5 * v : 0);
      const x = f.x + r * sin(a),
        z = f.z + r * cos(a);
      const y =
        0.21 + (1 + sin(i * 5.7) * 0.44) * (cast ? 2.4 * v : spin ? 0.74 + 0.64 * sin(a * 2) : 1.12 * v);
      if (spin) ray(glow, x, y, z, cos(a) * 0.8, 0.12, -sin(a) * 0.8, 0, 0.09, 0, hue, intensity * 0.9);
      else ray(glow, x, y, z, 0, 0.24 + y * 0.46, 0, 0.13, 0, 0, hue, intensity * 0.77);
      if (i % 3 === 0) star(x, y, z, 0.26, honey, intensity);
    }
  }

  function dash(f, t, hero) {
    const age = t * f.length;
    if (!f.landed) {
      if (hero) {
        // A buffered counter may relocate the hero on the first frame after
        // landing. Keep the wake at the last known point of the roll.
        if (hero.dash || (f.tx === f.x && f.tz === f.z)) {
          f.tx = hero.x;
          f.tz = hero.z;
        }
        if (!hero.dash && age > 0.025) f.landed = true;
      } else {
        const distance = 5 * clamp(age / 0.34);
        f.tx = f.x + sin(f.yaw) * distance;
        f.tz = f.z + cos(f.yaw) * distance;
      }
    }
    const dx = f.tx - f.x,
      dz = f.tz - f.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.05) return;
    const sx = dx / distance,
      sz = dz / distance;
    const n = sparse ? 10 : 18;
    const fade = clamp((1 - t) * 2.5);
    const tail = clamp((t - 0.34) * 1.52);
    for (let side = -1; side <= 1; side += 2) {
      const start = glow.reserve((n + 1) * 3);
      if (start < 0) return;
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const p = tail + (1 - tail) * u;
        const arc = sin(PI * p);
        const offset = side * (0.32 + 0.19 * arc);
        const x = f.x + dx * p + sz * offset;
        const z = f.z + dz * p - sx * offset;
        const y = 0.16 + arc * (side === -1 ? 0.52 : 0.29) + 0.24 * t;
        const w = 0.34 * sin(u * PI);
        const a = fade * clamp(u * 2) * clamp(4 * (1 - u));
        const j = start + i * 3;
        glow.point(j, x - sz * w, y - w * 0.64, z + sx * w, blue, 0);
        glow.point(j + 1, x, y, z, side === -1 ? sky : honey, a * 0.68);
        glow.point(j + 2, x + sz * w * 0.37, y + w * 0.3, z - sx * w * 0.37, ice, 0);
        if (i < n) {
          glow.join(j, 3);
          glow.join(j + 1, 3);
        }
      }
    }
    grit(f, t, dx, dz, 19);
  }

  function perfect(f, t) {
    const fade = clamp((1 - t) * 2.83);
    const r = 1.75 + 0.96 * (1 - (1 - t) ** 3);
    dial(f, r, f.yaw - 0.49 * t, fade, reduce ? 0.6 : 5.34 * (1 - t) ** 2);
    ring(glow, f, r, 0.4, 0.095, blue, fade * 0.34);
    // Suspended fragments briefly hover at the point where time slowed.
    for (let i = 0; i < (sparse ? 7 : 13); i++) {
      const a = i * 2.4 + f.seed - 0.34 * t;
      const y = 0.27 + (i % 5) * 0.35 + 0.52 * (t - 0.5) ** 3;
      const x = f.x + sin(a) * r * 0.92,
        z = f.z + cos(a) * r * 0.92;
      const size = 0.11 + 0.09 * sin(i * 31.1);
      ray(glow, x, y, z, 0.038, size, 0, 0.055, 0, 0.025, i % 2 ? sky : honey, fade, fade * 0.13);
      if (i % 3 === 1) star(x, y, z, 0.28, i % 2 ? sky : honey, fade);
    }
  }

  // The dial stays close to the caster while an expanding ripple marks the
  // range of the ultimate skill. No full-screen flashes or solid discs.
  function burst(f, t) {
    const r = f.radius * (1 - (1 - t) ** 2);
    const fade = clamp((1 - t) * 2.7);
    const n = sparse ? 46 : 80;
    ring(glow, f, r, 0.83, 0.07, blue, fade * 0.36, n);
    ring(glow, f, r, 0.139, 0.092, ice, fade * 0.87, n);
    ring(glow, f, r * 0.91, 0.062, 0.11, gold, fade * 0.86, n);
    const inner = min(3.04, r * 0.76);
    dial(f, inner, f.yaw + 0.49 * t, fade, 0);
    for (let k = 0; k < 12; k++) {
      const a = (k * turn) / 12 + f.yaw + 0.49 * t;
      const x = f.x + sin(a) * inner,
        z = f.z + cos(a) * inner;
      const h = sin(PI * t) * (k % 3 === 0 ? 1.69 : 0.78);
      ray(glow, x, h, z, 0, h, 0, 0.19, 0, 0, sky, 0.31 * fade);
      ray(glow, x, h, z, 0, h, 0, 0.048, 0, 0, k % 3 ? sky : honey, 0.86 * fade);
    }
  }

  // Stable seeds keep the same particle on a continuous flight path.
  const random = Float32Array.from({ length: 256 }, () => Math.random());
  // The sole's contact point comes from the character's planted foot.
  function footprint(f, t) {
    for (let j = 0; j < (sparse ? 2 : 4); j++) {
      const u = random[(j + f.seed) & 255];
      const angle = f.yaw + (u - 0.5) * 2.57;
      const size = (0.15 + t * 0.21) * (0.68 + u * 0.52);
      const distance = 0.06 + t * (0.18 + 0.24 * u);
      const x = f.x - sin(angle) * distance + wind * t * t * 0.19;
      const z = f.z - cos(angle) * distance;
      const y = 0.044 + t * lift * (0.06 + 0.12 * u);
      ray(ink, x, y, z, size, 0, 0.11 * size, 0, size * 0.66, 0, dust, 0.34 * (1 - t));
    }
  }

  function grit(f, t, dx, dz, n) {
    const rolling = f.type === 'dash';
    const fade = 1 - t * t;
    for (let j = 0; j < n * density; j++) {
      const i = f.seed + j * 3;
      const u = random[i & 255],
        v = random[(i + 1) & 255],
        w = random[(i + 2) & 255];
      const angle = f.shape === 'sector' ? f.yaw + (2 * w - 1) * f.arc : j * 2.39996 + f.seed;
      const sx = sin(angle),
        sz = cos(angle);
      let r = rolling
        ? 0.26 + t * (0.32 + 0.86 * v)
        : (0.12 + t * (1.65 - t)) * (0.64 + v) * min(3.68, f.radius);
      if (f.shape === 'ring') r = f.inner + (f.radius - f.inner) * (0.4 * t + 0.6 * v);
      if (f.shape === 'sector') r = f.radius * (0.4 * t + 0.6 * v);
      let x = f.x + dx * w + sx * r + wind * t * t;
      let z = f.z + dz * w + sz * r;
      if (f.shape === 'line') {
        // After the hazard fires, scatter only a little local material along
        // the corridor. The warning disappears with the actual hit window.
        const side = f.halfWidth * (v * 2 - 1);
        const reach = (f.radius * (j + 0.5)) / (n * density);
        x = f.x + sin(f.yaw) * reach + cos(f.yaw) * side + wind * t * t;
        z = f.z + cos(f.yaw) * reach - sin(f.yaw) * side;
      }
      const size = (0.24 + v * 0.52) * (0.42 + t);
      const h = 0.1 + t * (0.32 + u * 0.45) * lift;
      ray(ink, x, h, z, size, 0, -0.28 * size, 0, size * 0.73, 0, dust, 0.47 * fade);
      const y = 0.154 + sin(t * PI) * (0.24 + w * lift * (rolling ? 0.78 : 1.51));
      const d = rolling ? 0.21 : 0.43;
      ray(
        glow,
        x,
        y,
        z,
        sx * 0.057,
        (0.47 - t) * d,
        sz * 0.066,
        0.042,
        0.016,
        0,
        fleck,
        fade * 0.93,
        fade * 0.08,
      );
    }
  }

  function sparks(f, t, n) {
    const wave = f.type === 'burst';
    const shatter = f.type === 'break';
    const power = shatter || f.type === 'counter';
    const fade = 1 - t * t;
    for (let j = 0; j < n * density; j++) {
      const i = f.seed + j * 3;
      const u = random[i & 255],
        v = random[(i + 1) & 255],
        w = random[(i + 2) & 255];
      const a = j * 2.39996 + f.seed;
      const sx = sin(a),
        sz = cos(a);
      const r = wave
        ? f.radius * t * (2 - t) * (0.54 + v * 0.46)
        : (0.11 + t * (2 - t)) * (0.28 + v * (power ? 2.4 : 1.08));
      const x = f.x + r * sx,
        z = f.z + r * sz;
      const y = wave
        ? 0.13 + sin(t * PI) * (0.44 + v * 2.85)
        : f.height + t * (u * 3.15 - 0.41) - t * t * 1.27;
      const d = (0.09 + w * 0.27) * fade;
      const color = wave && j % 2 ? sky : w < 0.42 ? gold : honey;
      if (shatter && j % 3 === 1)
        ray(ink, x, y, z, d * sin(a + 4 * t), d * 0.84, 0, d * 0.44, 0, 0, coal, fade, 0.77 * fade);
      else
        ray(
          glow,
          x,
          y,
          z,
          sx * d,
          (wave ? 0.76 : u * 1.43 - t) * d,
          sz * d,
          0.032,
          0.034,
          0,
          color,
          fade,
          0.16 * fade,
        );
    }
  }

  function danger(f, t) {
    // A low, contracting collar and two accents on the figure. The overlay
    // owns the footprint and timing of the attack, including annular hazards.
    const r = (f.kind === 'boss' ? 1.45 : 1.07) * (1.34 - 0.54 * t * t);
    const flare = 0.52 + 0.48 * t;
    const y = f.height * (0.54 + 0.58 * t);
    const count = sparse ? 8 : 14;
    if (f.kind === 'guard') {
      // Human guards telegraph a weight shift with a grounded scuff.
      troops(f, t);
      for (const side of [-1, 1]) {
        const a = f.yaw + side * 0.93;
        star(f.x + sin(a) * 0.69, f.height, f.z + cos(a) * 0.69, 0.24 + 0.37 * t * t, gold, flare);
      }
      return;
    }
    ring(ink, f, r, 0.165, y, coal, 0.79, 32);
    ring(glow, f, r, 0.096, y, ember, flare, 32);
    const imminent = clamp((0.24 - f.life) / 0.22);
    if (imminent) ring(glow, f, r, 0.19, y + 0.09, honey, imminent, 32);
    for (let i = 0; i < count; i++) {
      const a = (i * turn) / count + f.yaw + t * 0.53;
      const sx = sin(a),
        sz = cos(a);
      const h = y * (1 - 0.71 * ((i * 1.33 + t * 1.63) % 1));
      const radius = r + (y - h) * 0.38;
      const x = f.x + sx * radius,
        z = f.z + sz * radius;
      ray(glow, x, h, z, -sx * 0.14, 0.33, -sz * 0.14, 0.073, 0, 0, i % 3 ? ember : gold, flare);
      if (i % 2 === 0) ray(glow, x, h, z, -sx * 0.16, 0.41, -sz * 0.16, 0.18, 0, 0, ember, flare * 0.32);
    }
    for (const sign of [-1, 1]) {
      const angle = f.yaw + sign * (f.shape === 'line' ? 0.54 : 1.32);
      const x = f.x + sin(angle) * r,
        z = f.z + cos(angle) * r;
      ray(glow, x, y, z, 0, 0.64, 0, 0.46, 0, 0, ember, flare * 0.61);
      star(x, y, z, 0.35 + 0.69 * t * t, honey, flare);
    }
  }

  function troops(f, t) {
    // Dirt is kicked back from the leading foot, or displaced by a fall.
    const fall = f.type === 'vanish';
    const p = fall ? clamp((t - 0.23) * 1.31) : t;
    const spread = f.kind === 'guard' ? 1.1 : 0.84;
    for (let j = 0; j < (fall ? 16 : 9) * density; j++) {
      const u = random[(f.seed + j * 2) & 255],
        v = random[(f.seed + j * 2 + 1) & 255];
      const a = j * 2.4 + f.seed;
      const r = (0.15 + p * (0.35 + 0.71 * u)) * spread;
      const x = f.x + sin(a) * r + wind * p * p * 0.47;
      const z = f.z + cos(a) * r;
      const y = 0.068 + p * lift * (0.18 + 0.39 * v);
      const d = (0.15 + v * 0.34) * (0.76 + p) * spread;
      const fade = clamp(p * 7) * (1 - p * p);
      ray(ink, x, y, z, d, 0, 0.17 * d, 0, d * 0.74, 0, dust, 0.54 * fade);
      if (j % 2 === 0)
        ray(ink, x, 0.06 + sin(PI * p) * v * 0.39, z, 0.036, 0, 0, 0, 0.061, 0, coal, 0.69 * fade);
    }
  }

  function shadows(f, t) {
    const leaving = f.type === 'vanish';
    const chief = f.type === 'boss' || f.type === 'rage';
    const n = (chief ? 37 : leaving ? 24 : 15) * density;
    const fade = clamp((1 - t) * 2.4);
    const r = chief ? 1.39 : 0.74;
    if (!leaving) {
      ring(ink, f, r + t * 0.28, 0.46, 0.066, coal, fade * 0.7, 32);
      ring(glow, f, r + t * 0.28, 0.083, 0.072, chief ? copper : violet, fade * 0.76, 32);
    }
    for (let j = 0; j < n; j++) {
      const i = f.seed + j * 3;
      const u = random[i & 255],
        v = random[(i + 1) & 255],
        w = random[(i + 2) & 255];
      const angle = j * 2.39996 + f.seed + (leaving ? 0.55 : 1.44) * t;
      const distance = r * (leaving ? (0.19 + 0.88 * v) * (0.5 + t) : 0.73 + v * 0.67);
      const x = f.x + sin(angle) * distance,
        z = f.z + cos(angle) * distance;
      const y = leaving ? 0.25 + 1.44 * u + t * (1.68 * w + 0.4) : 0.2 + t * (chief ? 4 : 2.2) * (u + 0.58);
      const d = (0.076 + v * 0.14) * fade;
      ray(
        ink,
        x,
        y,
        z,
        d * sin(angle + t * 4),
        d * 1.52,
        0,
        d * 0.61,
        0,
        0.018,
        coal,
        fade * 0.76,
        fade * 0.51,
      );
      if (j % 3 === 0)
        ray(
          glow,
          x,
          y,
          z + 0.06,
          d * 0.26,
          d * 1.39,
          0,
          d * 0.18,
          0,
          0,
          chief ? ember : w < 0.5 ? grey : violet,
          fade,
        );
    }
  }

  const accents = { pickup: sky, mend: mint, step: honey, ward: sky, haste: gold, charge: honey };
  function recover(f, t) {
    const color = accents[f.item] || accents[f.type];
    const fade = clamp((1 - t) * 2);
    const r = 0.77 + t * 0.66;
    ring(ink, f, r, 0.127, 0.105, color, fade * 0.49, 32);
    ring(glow, f, r, 0.082, 0.11, color, fade * 0.68, 32);
    for (let i = 0; i < (sparse ? 6 : 12); i++) {
      const w = random[(f.seed + i) & 255];
      const a = i * 2.39996 + f.seed + t * 2.21;
      const reach = (0.76 + 0.52 * w) * (1 - 0.66 * t * t);
      const y = 0.13 + t * (1.76 + 1.22 * w);
      const x = f.x + sin(a) * reach,
        z = f.z + cos(a) * reach;
      const d = (0.28 + 0.21 * w) * fade;
      ray(ink, x, y, z, 0, d * 0.39, 0, d * 0.11, 0, 0, color, fade, 0.29 * fade);
      ray(glow, x, y, z, 0, d * 0.91, 0, d * 0.33, 0, 0, color, 0.56 * fade);
      if (i % 3 === 0) star(x, y, z, d, color, fade);
    }
  }

  // Persistent, small moving signs on the character. A ward traces a curved
  // facet on either side; quickening leaves short golden bands at the feet.
  function buff(hero, seconds, shield) {
    const alpha = clamp(seconds * 2.1) * (seconds < 1.5 ? 0.75 + 0.25 * cos(seconds * 9) : 0.95);
    const speed = reduce ? 0.36 : shield ? 1.77 : 5.24;
    const segments = sparse ? 9 : 16;
    const bands = shield ? 2 : 3;
    const base = shield ? (hero.dash ? 0.68 : 1.31) : 0.27;
    const size = shield ? 1.02 : 0.78;
    for (let i = 0; i < bands; i++) {
      const start = glow.reserve((segments + 1) * 3);
      if (start < 0) return;
      const angle = (i * turn) / bands + clock * speed;
      for (let j = 0; j <= segments; j++) {
        const u = j / segments;
        const a = angle + (u - 0.5) * (shield ? 1.79 : 1.31);
        const arc = sin(u * PI);
        const r = size * (0.94 + 0.08 * arc);
        const x = hero.x + r * sin(a),
          z = hero.z + r * cos(a);
        const y = base + (u - 0.5) * (shield ? 0.64 : 0.22) + 0.062 * sin(2 * clock + i);
        const height = shield ? 0.53 : 0.11;
        const k = start + 3 * j;
        glow.point(k, x, y - height * arc, z, shield ? blue : gold, 0);
        glow.point(k + 1, x, y, z, shield ? sky : honey, arc * alpha * (shield ? 0.95 : 0.71));
        glow.point(k + 2, x, y + height * arc * 0.23, z, shield ? ice : honey, 0);
        if (j < segments) {
          glow.join(k, 3);
          glow.join(k + 1, 3);
        }
        if (shield && j === Math.floor(segments * 0.5)) {
          ray(ink, x, y, z, 0, 0.26, 0, 0.109, 0, 0.08, blue, alpha * 0.86);
          star(x, y, z, 0.28, sky, alpha);
        }
      }
    }
  }

  const pool = Array.from({ length: 64 }, () => ({ life: 0 }));
  let cursor = 0;
  function emit({
    type,
    x,
    z,
    yaw = 0,
    step = 1,
    radius,
    kind,
    id,
    duration: windup,
    motion,
    delay = 0,
    byPlayer,
    shape,
    arc,
    inner,
    halfWidth,
    item,
    ward,
  }) {
    if (!Object.hasOwn(duration, type) || !Number.isFinite(x) || !Number.isFinite(z)) return;
    const f = pool[cursor];
    cursor = (cursor + 1) % pool.length;
    f.type = type;
    f.motion = motion;
    f.delay = delay;
    f.x = f.tx = x;
    f.z = f.tz = z;
    f.yaw = yaw;
    f.step = step;
    f.radius = radius || (type === 'burst' ? 10 : type === 'evade' || type === 'hurt' ? 1.96 : 3.65);
    f.kind = kind;
    f.id = id;
    f.shape = shape;
    f.arc = arc ?? 1.1;
    f.inner = inner ?? 2.65;
    f.halfWidth = halfWidth ?? 1.55;
    f.item = type === 'pickup' ? item : null;
    f.ward = ward;
    f.height = kind === 'boss' || type === 'break' ? 2.31 : kind === 'guard' ? 1.68 : 1.24;
    f.assist = byPlayer === false;
    f.landed = false;
    f.life = f.length =
      (type === 'danger' || type === 'skill' || type === 'strike') && windup > 0 ? windup : duration[type];
    f.seed = Math.floor(Math.random() * 256);
  }

  function update(dt, game, relic) {
    if (!reduce) ribbons.update(dt, game, relic);
    clock += dt;
    surface(game?.stage?.id);
    const hero = game?.hero;
    if (hero && game.ward > 0) buff(hero, game.ward, true);
    if (hero && game.haste > 0) buff(hero, game.haste, false);
    for (const f of pool) {
      if (f.life <= 0) continue;
      f.life -= dt;
      if (f.type === 'counter' && hero?.counter > 0 && f.length - f.life < 0.21) {
        f.x = hero.x;
        f.z = hero.z;
      }
      if (f.type === 'danger' && f.id && game?.foes) {
        const actor = game.foes.find((a) => a.id === f.id);
        // Interrupted charges must disappear immediately, including on break.
        f.life = actor?.hp > 0 ? actor.wind : 0;
        if (f.life > 0) {
          f.x = actor.x;
          f.z = actor.z;
          f.yaw = actor.yaw;
        }
      }
      if (f.life <= 0) continue;
      const t = clamp(1 - f.life / f.length);
      const flare = clamp(1 - t * 2.77);
      switch (f.type) {
        case 'stride':
          footprint(f, t);
          break;
        case 'skill':
          art(f, t, hero);
          break;
        case 'strike':
          strike(f, t);
          break;
        case 'dash':
          dash(f, t, hero);
          break;
        case 'perfect':
          perfect(f, t);
          break;
        case 'danger':
          danger(f, t);
          break;
        case 'burst':
          burst(f, t);
          sparks(f, t, 59);
          break;
        case 'hurt':
          if (f.ward) {
            ring(glow, f, 1.09 + t * 0.52, 0.18, 1.17, sky, 1 - t, 32);
            star(f.x, 1.21, f.z + 0.61, 1.16 * flare, ice, 1 - t);
          } else grit(f, t, 0, 0, 8);
          break;
        case 'hit':
          star(f.x, f.height, f.z + 0.53, (f.assist ? 0.48 : 1.08) * flare, honey, 1 - t);
          sparks(f, t, f.assist ? 5 : 14);
          break;
        case 'break':
        case 'counter':
          if (f.type === 'counter') strike(f, t);
          star(f.x, f.height, f.z + 0.78, 1.87 * flare, honey, 1 - t);
          ring(glow, f, 1 + 2.68 * t, 0.117, f.height - 0.63 * t, honey, (1 - t) * 0.82);
          sparks(f, t, f.type === 'break' ? 49 : 28);
          break;
        case 'shock':
        case 'slam':
        case 'evade':
          grit(f, t, 0, 0, f.type === 'evade' ? 12 : 28);
          if (f.type !== 'evade' && (!f.shape || f.shape === 'disc')) {
            const r = min(2.71, f.radius) * t * (2 - t);
            ring(ink, f, r, 0.39, 0.083, coal, 0.59 * (1 - t));
            ring(glow, f, r, 0.16, 0.096, ember, 0.83 * (1 - t));
          }
          break;
        case 'spawn':
        case 'vanish':
          if (f.kind === 'boss') shadows(f, t);
          else troops(f, t);
          break;
        case 'rage':
        case 'boss':
          shadows(f, t);
          break;
        default:
          recover(f, t);
      }
    }
    ink.flush();
    glow.flush();
  }
  function clear() {
    ribbons.clear();
    for (const f of pool) f.life = 0;
  }
  return { emit, update, clear };
}
