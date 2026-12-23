import { soldiers } from './ranged-soldiers.js';
const { PI, min, max, sin, cos, atan2, hypot } = Math;
const clamp = (n) => max(0, min(1, n));

function halo(T) {
  const pixels = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i++) {
    const r = hypot((i % 64) - 31.5, Math.floor(i / 64) - 31.5) / 32;
    const a = clamp(1 - r);
    pixels.set([255, 255, 255, 255 * a * a * a], i * 4);
  }
  const tex = new T.DataTexture(pixels, 64, 64);
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function company(options) {
  const { T, scene, camera, stage, quality, reducedMotion } = options;
  const ranks = soldiers(options);
  const low = quality === 'light';
  const scoped = stage.mode === 'scope';
  const layer = new T.Group();
  layer.name = 'Ranged · signals';
  camera.add(layer);
  scene.add(camera);
  const solid = new T.MeshBasicMaterial({ fog: false });
  const glow = new T.MeshBasicMaterial({
    map: halo(T),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
    fog: false,
  });
  const all = [];
  const local = new T.Matrix4(),
    frame = new T.Matrix4();
  const p = new T.Vector3(),
    q = new T.Quaternion(),
    s = new T.Vector3();
  const angles = new T.Euler(0, 0, 0, 'YXZ'),
    tint = new T.Color();
  function compose(m, x, y, z, rx, ry, rz, w, h = w, d = w) {
    m.compose(p.set(x, y, z), q.setFromEuler(angles.set(rx, ry, rz)), s.set(w, h, d));
  }
  function instances(geometry, material, size) {
    const part = new T.InstancedMesh(geometry, material, size);
    part.instanceMatrix.setUsage(T.DynamicDrawUsage);
    part.frustumCulled = false;
    layer.add(part);
    all.push(part);
    return function (x, y, z, rx, ry, rz, w, h = w, d = w, color = 0xffffff) {
      if (part.count === size) return;
      compose(local, x, y, z, rx, ry, rz, w, h, d);
      local.premultiply(frame);
      const index = part.count++;
      part.setMatrixAt(index, local);
      part.setColorAt(index, tint.set(color));
    };
  }
  const shine = instances(new T.PlaneGeometry(1, 1), glow, 64);
  const flakes = instances(new T.OctahedronGeometry(1, 0), solid, 192);
  const beam = instances(new T.BoxGeometry(1, 1, 1), solid, 140);

  // All effects have bounded lifetimes and reuse their buffers.
  const traces = Array.from({ length: 6 }, () => ({ age: 2 }));
  const sparks = Array.from({ length: low ? 68 : 144 }, () => ({ age: 2 }));
  let spray = 0,
    trail = 0;
  function emit(kind, x, y) {
    const hot = kind === 'crit' || kind === 'break',
      cold = kind === 'dodge' || scoped;
    const hue = kind === 'hurt' ? 0xff352e : hot ? 0xffed9e : cold ? 0xe1eafa : 0xffbf55;
    if (kind === 'miss' || kind === 'hit' || kind === 'crit') {
      const arc = traces[trail++ % traces.length];
      arc.x = x;
      arc.y = y;
      arc.age = 0;
      arc.color = hue;
    }
    if (kind === 'miss') return;
    const count = (kind === 'break' || kind === 'hurt' ? 18 : 10) * (reducedMotion ? 0.46 : 1);
    for (let i = 0; i < count; i++) {
      const f = sparks[spray++ % sparks.length];
      const a = i * 2.399 + spray * 0.17;
      f.x = x;
      f.y = y;
      f.tint = i % 4 ? hue : 0xffffff;
      f.age = 0;
      const speed = 0.16 + 0.35 * (0.5 + 0.5 * sin(i * 4.33));
      f.dx = cos(a) * speed;
      f.dy = sin(a) * speed;
      f.life = 0.22 + 0.27 * (0.5 + 0.5 * cos(i * 36.13));
    }
  }
  function draw(state, dt, focus) {
    for (const item of all) item.count = 0;
    const aspect = camera.aspect;
    const viewH = 2 * Math.tan((PI * camera.fov) / 360);
    const viewW = viewH * aspect;
    const unit = min(viewH, viewW);
    function screen(x, y, d, r, turn = 0, tilt = 0) {
      compose(frame, (x - 0.5) * d * viewW, (0.5 - y) * d * viewH, -d, 0, turn, tilt, d * r * unit);
    }
    ranks.draw(state, focus);
    // Keep markers above the head. A narrowing red bar warns of the
    // approaching strike without hiding the body or replacing the soldier.
    for (const f of state.targets) {
      const color = f.warn > 0 ? 0xff422f : f.ward ? 0x9fd9ff : f.boss ? 0xffb343 : 0xfff1c2;
      const w = f.boss ? 0.157 : 0.094;
      const k = f.hp / f.total;
      screen(f.x, f.y - 0.91 * f.span, 0.7, 1);
      if (f === state.focus || f.boss || f.seal || f.warn > 0) {
        beam(0, 0, 0, 0, 0, 0, w + 0.007, 0.014, 0.001, 0x251725);
        beam((k - 1) * w * 0.5, 0, 0.001, 0, 0, 0, w * k, 0.006, 0.001, color);
      }
      if (f.warn > 0) {
        const width = w * (0.36 + 0.64 * (1 - f.dive));
        for (const s of [-1, 1])
          beam(s * width * 0.5, -0.02, 0, 0, 0, s * 0.73, 0.021, 0.007, 0.001, color);
      }
    }
    const handX = 0.5 + (scoped ? 0.13 : -0.22) * min(1, 1 / aspect);
    const handY = 0.86;
    for (const f of traces) {
      if (f.age >= 0.21) continue;
      const k = f.age / 0.21;
      screen(0, 0, 0.57, 1);
      let x = (handX * viewW) / unit,
        y = (-handY * viewH) / unit;
      const progress = 0.72 + 0.28 * clamp(k * 4);
      for (let j = 1; j <= 12; j++) {
        const u = (j / 12) * progress;
        const nx = ((handX + (f.x - handX) * u) * viewW) / unit;
        const ny = (-(handY + (f.y - handY) * u) * viewH) / unit + (scoped ? 0 : 0.079 * sin(u * PI));
        if (u >= k)
          beam(
            (x + nx) * 0.5,
            (y + ny) * 0.5,
            0,
            0,
            0,
            atan2(ny - y, nx - x),
            hypot(nx - x, ny - y) * 1.06,
            (0.001 + 0.0045 * u) * (1 - k),
            0.0015,
            f.color,
          );
        x = nx;
        y = ny;
      }
      shine(x, y, 0.001, 0, 0, 0, 0.14 * (1 - k), 0.14 * (1 - k), 1, f.color);
      f.age += dt;
    }
    screen(0, 0, 0.46, 1);
    for (const f of sparks) {
      if (!(f.age < f.life)) continue;
      const u = f.age / f.life;
      const x = (f.x * viewW) / unit + f.dx * f.age;
      const y = (-f.y * viewH) / unit + f.dy * f.age - 0.41 * f.age * f.age;
      const k = 1 - u;
      flakes(x, y, 0, 0, 0, atan2(f.dy - 0.82 * f.age, f.dx), 0.016 * k, 0.0042 * k, 0.0024 * k, f.tint);
      f.age += dt;
    }
    for (const item of all) {
      item.visible = item.count > 0;
      if (!item.visible) continue;
      item.instanceMatrix.needsUpdate = item.instanceColor.needsUpdate = true;
    }
  }
  return { draw, emit, dispose: ranks.dispose };
}
