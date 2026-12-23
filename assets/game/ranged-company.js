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
    const hue = kind === 'hurt' ? 0xc8321f : hot ? 0xe9d3a2 : cold ? 0xd8d8d0 : 0xb89a6a;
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
        for (const s of [-1, 1]) beam(s * width * 0.5, -0.02, 0, 0, 0, s * 0.73, 0.021, 0.007, 0.001, color);
      }
    }
    for (const f of traces) {
      const life = scoped ? 0.5 : 0.2;
      if (f.age >= life) continue;
      const k = f.age / life;
      screen(0, 0, 0.57, 1);
      const tx = (f.x * viewW) / unit,
        ty = (-f.y * viewH) / unit;
      if (scoped) {
        // Flash and drifting powder smoke at the muzzle, just below the sight.
        if (f.age < 0.07) shine(tx, ty - 0.05, 0.001, 0, 0, f.x * 9, 0.26, 0.2, 1, 0xffb45e);
        for (let j = 0; j < 7; j++) {
          const a = j * 2.4,
            r = 0.02 + k * 0.13;
          shine(
            tx + cos(a) * r,
            ty - 0.06 + sin(a) * r * 0.7 + k * 0.07,
            0,
            0,
            0,
            a,
            0.13 + k * 0.15,
            0.13 + k * 0.15,
            1,
            0x57534c,
          );
        }
      } else {
        // The arrow itself, shrinking with distance along a shallow arc.
        const sx = tx * 0.55 + (0.5 * viewW * 0.45) / unit,
          sy = ty - 0.2;
        const at = (u) => [sx + (tx - sx) * u, sy + (ty - sy) * u + 0.05 * sin(u * PI)];
        const [x, y] = at(k),
          [px, py] = at(max(0, k - 0.12));
        const turn = atan2(y - py || 1, x - px),
          size = 1 - 0.8 * k;
        beam(x, y, 0, 0, 0, turn, 0.15 * size, 0.0055 * size, 0.001, 0x7a5330);
        beam(
          x - cos(turn) * 0.07 * size,
          y - sin(turn) * 0.07 * size,
          0.001,
          0,
          0,
          turn,
          0.04 * size,
          0.015 * size,
          0.001,
          0xefe9da,
        );
      }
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
