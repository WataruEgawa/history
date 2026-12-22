const { sin, cos, PI, min, max } = Math;
const turn = 2 * PI;
const clamp = (v) => min(1, max(0, v));
const duration = {
  strike: 0.25,
  dash: 0.26,
  hit: 0.31,
  vanish: 0.61,
  burst: 0.65,
  slam: 0.47,
  pickup: 0.55,
  spawn: 0.68,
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
  mesh.name = additive ? 'Energy trails' : 'Shadow fragments';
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

export function makeEffects(T, scene) {
  const ink = stream(T, scene, false, 6144);
  const glow = stream(T, scene, true, 20480);
  const [ice, cyan, blue, honey, gold, pink, red, blood, lilac, violet, dark, mint] = [
    0xe9ffff, 0x14e7fd, 0x107aff, 0xffefb2, 0xff9a14, 0xff8567, 0xff2018, 0x57091d, 0xffbdff, 0xac48ff,
    0x1b0d33, 0x23ff89,
  ].map((rgb) => new T.Color(rgb));

  // One bright ridge between feathered edges, in the horizontal plane.
  function ring(batch, f, radius, width, y, color, alpha, segments = 56) {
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

  function strike(f, t) {
    const spin = f.step === 3;
    const side = f.step === 2 ? -1 : 1;
    const head = 1 - (1 - clamp(0.12 + t * 1.31)) ** 2;
    const tail = clamp(t * t * 1.23 - 0.23);
    const length = spin ? turn : PI;
    const slices = spin ? 64 : 36;
    const alpha = clamp((1 - t) * 3.2);
    const warm = spin ? honey : ice;
    const hue = spin ? gold : cyan;
    const start = glow.reserve((slices + 1) * 7);
    if (start < 0) return;
    for (let j = 0; j <= slices; j++) {
      const u = j / slices,
        p = tail + (head - tail) * u;
      const a = f.yaw + side * (p - 0.5) * length;
      const sx = sin(a),
        sz = cos(a);
      const r = 3.65 - 0.39 * (1 - u) ** 2;
      const y = spin ? 1.22 + 0.32 * sin(turn * p) : 1.28 + side * (0.5 - p) * 0.94;
      const x = f.x + r * sx,
        z = f.z + r * sz;
      // The broad translucent inside edge follows a thin, bright leading rim.
      const taper = Math.sqrt(max(0, sin(PI * u))) * alpha;
      const dx = sx * taper,
        dz = sz * taper;
      const bright = alpha * clamp((1 - u) * 13) * min(1, u * 3);
      const i = start + j * 7;
      glow.point(i, x - dx * 1.31, y - 0.24, z - dz * 1.31, hue, 0);
      glow.point(i + 1, x - dx * 0.38, y - 0.08, z - dz * 0.38, hue, bright * 0.43);
      glow.point(i + 2, x - dx * 0.11, y - 0.04, z - dz * 0.11, hue, bright);
      glow.point(i + 3, x, y, z, warm, bright);
      glow.point(i + 4, x + dx * 0.23, y + 0.07, z + dz * 0.23, hue, 0);
      glow.point(i + 5, x - dx * 0.74, y + 0.04, z - dz * 0.74, warm, bright * 0.8);
      glow.point(i + 6, x - dx * 0.78, y + 0.06, z - dz * 0.78, warm, bright * 0.12);
      if (j < slices) {
        for (let k = 0; k < 4; k++) glow.join(i + k, 7);
        glow.join(i + 5, 7);
      }
      if (j === slices - 2) star(x, y, z, 0.62 * alpha, warm, alpha);
    }
    if (spin) ring(glow, f, 2.25 + t * 1.4, 0.23, 0.12, gold, alpha * 0.55);
  }

  function dash(f, t) {
    const sx = sin(f.yaw),
      sz = cos(f.yaw);
    for (let i = 0; i < 11; i++) {
      const a = (turn * i) / 11;
      const side = cos(a) * (0.51 + t * 0.4),
        y = 1.03 + 0.76 * sin(a);
      const length = (1 - t * t) * (1.1 + 0.24 * (i % 4));
      const back = 0.5 + length + t * 1.13;
      const x = f.x + sz * side - sx * back,
        z = f.z - sx * side - sz * back;
      ray(
        glow,
        x,
        y,
        z,
        sx * length,
        -0.14,
        sz * length,
        sz * 0.085,
        0.11,
        -sx * 0.085,
        i % 3 ? cyan : ice,
        1 - t,
      );
      ray(glow, x, y, z, sx * length, -0.14, sz * length, sz * 0.28, 0.22, -sx * 0.28, blue, 0.49 * (1 - t));
    }
  }

  function wave(f, t) {
    const hostile = f.type === 'slam';
    const radius = f.radius * (1 - (1 - t) ** 1.6);
    const alpha = clamp((1 - t) * 3.6);
    if (hostile) {
      ring(ink, f, radius, 0.8, 0.06, blood, 0.96 * alpha);
      ring(glow, f, radius, 0.38, 0.08, red, 0.93 * alpha);
      ring(glow, f, radius, 0.115, 0.09, pink, alpha);
      return;
    }
    ring(glow, f, radius, 1.05, 0.07, cyan, 0.42 * alpha, 80);
    ring(glow, f, radius, 0.17, 0.09, ice, alpha, 80);
    ring(glow, f, radius * 0.89, 0.07, 0.1, gold, alpha, 80);
    const inner = min(3.35, radius * 0.7);
    ring(glow, f, inner, 0.1, 0.11, cyan, alpha);
    ring(glow, f, inner * 0.7, 0.08, 0.1, honey, 0.83 * alpha);
    for (let k = 0; k < 16; k++) {
      const a = (k * turn) / 16 + f.yaw + 0.48 * t;
      const sx = sin(a),
        sz = cos(a);
      // A rotating compass with alternating short marks and long points.
      const r = inner * 0.86,
        len = inner * (k % 2 ? 0.11 : 0.25);
      ray(
        glow,
        f.x + r * sx,
        0.115,
        f.z + r * sz,
        sx * len,
        0,
        sz * len,
        0.14 * sz,
        0,
        -0.14 * sx,
        k % 2 ? cyan : honey,
        alpha,
        0.2 * alpha,
      );
      const reach = radius * (k % 2 ? 0.95 : 0.73);
      const height = sin(t * PI) * (k % 2 ? 1.32 : 2.53);
      const x = f.x + sx * reach,
        z = f.z + sz * reach;
      ray(glow, x, height, z, 0, height, 0, 0.42, 0, 0, cyan, 0.39 * alpha);
      ray(glow, x, height, z, 0, height, 0, 0.09, 0, 0, k % 2 ? honey : ice, 0.9 * alpha);
    }
  }

  // Reusable random values keep each particle on a continuous trajectory.
  const random = Float32Array.from({ length: 256 }, () => Math.random());
  function particles(f, t, n) {
    const type = f.type;
    const fade = 1 - t * t;
    for (let j = 0; j < n; j++) {
      const index = f.seed + j * 3;
      const a = j * 2.39996 + f.seed;
      const sx = sin(a),
        sz = cos(a);
      const u = random[index & 255],
        v = random[(index + 1) & 255],
        w = random[(index + 2) & 255];
      if (type === 'hit' || type === 'burst' || type === 'slam') {
        const hit = type === 'hit';
        const r = hit
          ? (0.12 + t * (2 - t)) * (0.45 + v * 1.13)
          : f.radius * (1 - (1 - t) ** 1.6) * (0.49 + 0.56 * u);
        const y = hit
          ? 1.45 + t * (3.75 * u - 0.64) - t * t * 1.23
          : 0.13 + sin(t * PI) * (0.44 + v * (type === 'burst' ? 3.65 : 1.4));
        const size = (0.23 + w * 0.36) * fade;
        const color = type === 'slam' ? red : type === 'burst' && j % 2 ? cyan : w < 0.4 ? gold : honey;
        ray(
          glow,
          f.x + sx * r,
          y,
          f.z + sz * r + (hit ? 0.45 : 0),
          sx * size,
          (hit ? u * 1.5 - t : 0.83) * size,
          sz * size,
          0.055,
          0.06,
          0,
          color,
          fade,
          0.14 * fade,
        );
      } else if (type === 'vanish') {
        const r = (0.16 + 0.8 * v) * (0.45 + t);
        const x = f.x + sx * r,
          z = f.z + sz * r;
        const y = 0.32 + 1.48 * u + t * (w * 1.96 + 0.34);
        const d = (0.08 + v * 0.19) * fade;
        ray(ink, x, y, z, d * sin(a + 4 * t), d * 1.6, 0, d * 0.71, 0, 0, dark, fade, 0.77 * fade);
        if (j % 3 === 0) star(x, y, z + 0.07, d * 1.23, violet, fade);
      } else {
        const pickup = type === 'pickup';
        const angle = a + t * 1.36;
        const r = pickup ? (0.87 + 0.45 * v) * (1 - t * t) : 0.52 + v * 0.42;
        const y = 0.08 + t * (1.5 + 1.7 * u) + 0.41 * w;
        const x = f.x + r * sin(angle),
          z = f.z + r * cos(angle);
        if (pickup) {
          // A coloured centre keeps each glint visible against sunlit sand.
          const size = (0.29 + 0.27 * w) * fade;
          ray(ink, x, y, z, 0, 0.53 * size, 0, size * 0.32, 0, 0, mint, fade, fade * 0.24);
          star(x, y, z, size, mint, fade);
        } else ray(glow, x, y, z, 0, 0.38 + 0.76 * w, 0, 0.14 * fade, 0, 0, j % 3 ? violet : lilac, fade);
      }
    }
  }

  const count = { hit: 17, burst: 54, slam: 27, vanish: 23, spawn: 14, pickup: 10 };
  const pool = Array.from({ length: 64 }, () => ({ life: 0 }));
  let cursor = 0;
  function emit({ type, x, z, yaw = 0, step = 1, radius }) {
    if (!Object.hasOwn(duration, type)) return;
    const f = pool[cursor];
    cursor = (cursor + 1) % pool.length;
    f.type = type;
    f.x = x;
    f.z = z;
    f.yaw = yaw;
    f.step = step;
    f.radius = radius || (type === 'burst' ? 10 : 4);
    f.life = duration[type];
    f.seed = Math.floor(Math.random() * 256);
  }
  function update(dt) {
    for (const f of pool) {
      if (f.life <= 0) continue;
      f.life -= dt;
      if (f.life <= 0) continue;
      const t = 1 - f.life / duration[f.type];
      if (f.type === 'strike') strike(f, t);
      else if (f.type === 'dash') dash(f, t);
      else {
        if (f.type === 'burst' || f.type === 'slam') wave(f, t);
        if (f.type === 'hit') star(f.x, 1.45, f.z + 0.65, 1.22 * clamp(1 - t * 2.6), honey, 1 - t);
        if (f.type === 'spawn') ring(glow, f, 0.84 + t * 0.42, 0.18, 0.06, violet, 1 - t, 28);
        if (f.type === 'pickup') ring(glow, f, 0.74 + t, 0.145, 0.06, mint, 1 - t, 28);
        particles(f, t, count[f.type]);
      }
    }
    ink.flush();
    glow.flush();
  }
  return { emit, update };
}
