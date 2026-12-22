const { PI, min, max, sin, cos, exp, atan2, hypot } = Math;
const tau = 2 * PI;
const clamp = (n) => max(0, min(1, n));

// Folded facets let the moving wings catch light along their ridges. Each
// template is instanced across both wings, every flock and the final guardian.
function pattern(T, create) {
  const p = [],
    c = [];
  const shade = new T.Color();
  function face(a, b, d, color, k = 1) {
    shade.set(color).multiplyScalar(k);
    p.push(...a, ...b, ...d);
    for (let i = 0; i < 3; i++) c.push(shade.r, shade.g, shade.b);
  }
  function shard(x, y, z, u, v, w, width, color, glint) {
    const length = hypot(u - x, v - y) || 1;
    const a = [x, y, z],
      b = [u, v, w];
    const px = x * 0.64 + u * 0.36,
      py = y * 0.64 + v * 0.36;
    const along = ((u - x) / length) * width,
      across = ((v - y) / length) * width;
    const l = [px - across, py + along, z + 0.012],
      r = [px + across, py - along, z + 0.012];
    const ridge = [px, py, z + width * 0.57];
    face(a, r, ridge, color, 0.65);
    face(r, b, ridge, color, 1.06);
    face(b, l, ridge, color, 1.56);
    face(l, a, ridge, color, 0.91);
    if (glint) {
      face(l, b, [px - across * 0.86, py + along * 0.86, z + 0.027], glint);
      face(
        [px, py, z + width * 0.57 + 0.001],
        b,
        [px + across * 0.07, py - along * 0.07, z + width * 0.56],
        glint,
        0.83,
      );
    }
  }
  create(shard, face);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const gold = 0xf0ae59,
  bronze = 0xaf6233,
  ink = 0x141736,
  feather = 0x273257,
  teal = 0xaefbff;
function plume(T) {
  return pattern(T, (shard) => {
    for (let i = 0; i < 9; i++) {
      const x = i / 8;
      shard(
        0.32 - 0.2 * x,
        0.12 - 0.17 * x,
        -0.03 * x,
        1.18 - 0.83 * x,
        0.44 - 1.01 * x + 0.24 * x * x,
        -0.16,
        0.084,
        i % 2 ? ink : feather,
        i % 3 ? 0x678a9e : gold,
      );
    }
    for (let i = 0; i < 6; i++) {
      const x = i / 5;
      shard(
        0.1,
        0.06,
        0.024,
        0.95 - 0.6 * x,
        0.32 - 0.55 * x,
        0.043,
        0.082,
        i % 2 ? 0x394463 : 0x233451,
        bronze,
      );
    }
    shard(0.03, 0, 0.084, 0.58, 0.277, 0.19, 0.117, ink, gold);
    shard(0.37, 0.196, 0.136, 1.156, 0.463, 0.075, 0.056, 0x273257, gold);
    shard(0.08, -0.042, 0.118, 0.49, 0.104, 0.16, 0.06, bronze, gold);
  });
}

function crown(T) {
  return pattern(T, (shard) => {
    for (const s of [-1, 1]) {
      shard(0.06 * s, 0.09, 0.12, 0.292 * s, 0.51, 0.03, 0.066, feather, gold);
      shard(0.056 * s, 0.061, 0.127, 0.372 * s, 0.238, 0.06, 0.085, bronze, gold);
      shard(0.17 * s, 0.039, 0.116, 0.094 * s, -0.32, 0.1, 0.086, feather, bronze);
      shard(0.078 * s, -0.159, 0.062, 0.355 * s, -0.551, -0.22, 0.088, ink, gold);
    }
    shard(0, -0.08, 0, 0, -0.68, -0.19, 0.154, ink, bronze);
    shard(0, -0.182, 0.05, 0, 0.306, 0.11, 0.245, feather, gold);
    shard(0, 0.138, 0.117, 0, 0.454, 0.06, 0.078, bronze, gold);
  });
}

function sigil(T, fan) {
  return pattern(T, (shard, face) => {
    if (fan) {
      const tip = (angle, r) => [r * sin(angle), r * cos(angle) - 0.26, 0.1];
      for (let i = 0; i < 12; i++) {
        const a = (i - 6) * 0.172;
        face([0, -0.26, 0.06], tip(a, 0.71), tip(a + 0.172, 0.71), i % 2 ? 0xb92139 : 0xf79359);
        shard(0, -0.32, 0.11, ...tip(a, 0.76), 0.011, gold);
      }
      return;
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      const ring = (q, r) => [cos(q) * r, sin(q) * r, 0.081];
      face(ring(a, 0.31), ring(a + PI / 6, 0.31), [0, 0, 0.11], i % 2 ? 0x650b32 : 0x9e2838);
      shard(
        0,
        0,
        0.103,
        0.51 * cos(a),
        0.51 * sin(a),
        0.066,
        i % 3 ? 0.036 : 0.103,
        i % 3 ? gold : ink,
        gold,
      );
    }
  });
}
function ringPattern(T) {
  return pattern(T, (shard, face) => {
    const stroke = (a, r, z = 0) => [r * cos(a), r * sin(a), z];
    for (let i = 0; i < 72; i++) {
      const a = (i * tau) / 72,
        b = ((i + 1) * tau) / 72;
      if (i % 18 < 16) {
        face(stroke(a, 1), stroke(b, 1), stroke(a, 0.971), 0xffffff);
        face(stroke(b, 1), stroke(b, 0.971), stroke(a, 0.971), 0xffffff);
      }
      if (i % 3 === 0) {
        const r = i % 18 ? 0.132 : 0.248;
        shard(...stroke(a, 0.93), ...stroke(a, 0.93 - r), 0.035, 0xffffff);
      }
    }
  });
}

// A broken crescent for the bow chapters and a set of concentric crystals
// for the lens chapters. These are fragments of the witness's memory.
function relic(T, scope) {
  return pattern(T, (shard, face) => {
    if (scope) {
      for (let i = 0; i < 28; i++) {
        const a = (i * tau) / 28,
          b = ((i + 1) * tau) / 28;
        const pt = (a, r, z) => [cos(a) * r, sin(a) * r, z];
        const hue = i % 4 ? 0x27394a : bronze;
        face(pt(a, 0.67, 0), pt(a, 0.97, -0.034), pt(b, 0.97, -0.034), hue);
        face(pt(b, 0.97, -0.034), pt(b, 0.67, 0), pt(a, 0.67, 0), hue);
        shard(...pt(a, 0.46, 0.061), ...pt(a, i % 7 ? 1.12 : 1.39, -0.1), 0.067, i % 3 ? ink : bronze, gold);
      }
    } else {
      for (const s of [-1, 1]) {
        shard(-0.033, 0, 0.02, 0.064, 0.62 * s, 0.03, 0.106, 0x193347, gold);
        shard(0.058, s * 0.34, 0.083, 0.41, 0.95 * s, -0.036, 0.071, bronze, gold);
        shard(0.104, s * 0.43, 0.12, 0.29, 0.88 * s, 0.08, 0.085, ink, gold);
        shard(0.23, s * 0.762, 0.119, 0.419, 1.05 * s, 0.034, 0.026, teal);
        for (let i = 0; i < 5; i++) {
          shard(
            0.041,
            0.104 * s * i,
            0.156,
            0.249 - i * 0.022,
            (0.107 * i + 0.109) * s,
            0.104,
            0.043,
            i % 2 ? bronze : ink,
            gold,
          );
        }
      }
    }
  });
}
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

export function spirits({ T, scene, camera, stage, quality, reducedMotion }) {
  const low = quality === 'light';
  const scoped = stage.mode === 'scope';
  const layer = new T.Group();
  layer.name = 'Ranged · guardians';
  camera.add(layer);
  scene.add(camera);
  const lit = new T.MeshStandardMaterial({
    metalness: 0.48,
    roughness: 0.43,
    vertexColors: true,
    side: T.DoubleSide,
    fog: false,
  });
  const luminous = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true, fog: false });
  const jewel = new T.MeshBasicMaterial({ fog: false });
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
  const wing = instances(plume(T), lit, 24);
  const body = instances(crown(T), lit, 10);
  const plate = instances(sigil(T, stage.id === 'jp-yashima'), lit, 8);
  const mark = instances(ringPattern(T), luminous, 32);
  const shine = instances(new T.PlaneGeometry(1, 1), glow, 64);
  const crystal = instances(new T.OctahedronGeometry(1, 0), jewel, 28);
  const flakes = instances(new T.OctahedronGeometry(1, 0), jewel, 192);
  const instrument = instances(relic(T, scoped), lit, 1);
  const beam = instances(new T.BoxGeometry(1, 1, 1), jewel, 90);

  // All effects have bounded lifetimes and reuse their buffers.
  const traces = Array.from({ length: 6 }, () => ({ age: 2 }));
  const sparks = Array.from({ length: low ? 68 : 144 }, () => ({ age: 2 }));
  let spray = 0,
    trail = 0;
  function emit(kind, x, y) {
    const hot = kind === 'crit' || kind === 'shatter',
      cold = kind === 'dodge' || scoped;
    const hue = kind === 'hurt' ? 0xff352e : hot ? 0xffed9e : cold ? 0x69f6ff : 0xffbf55;
    if (kind === 'miss' || kind === 'hit' || kind === 'crit') {
      const arc = traces[trail++ % traces.length];
      arc.x = x;
      arc.y = y;
      arc.age = 0;
      arc.color = hue;
    }
    if (kind === 'miss') return;
    const count = (kind === 'shatter' ? 34 : kind === 'hurt' ? 18 : 10) * (reducedMotion ? 0.46 : 1);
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
    const t = state.time,
      aspect = camera.aspect;
    const viewH = 2 * Math.tan((PI * camera.fov) / 360);
    const viewW = viewH * aspect;
    const unit = min(viewH, viewW);
    function screen(x, y, d, r, turn = 0, tilt = 0) {
      compose(frame, (x - 0.5) * d * viewW, (0.5 - y) * d * viewH, -d, 0, turn, tilt, d * r * unit);
    }
    for (const f of state.targets) {
      const boss = f.boss,
        selected = f === state.focus;
      const grow = clamp(f.alive * 3.9);
      const scale =
        (boss ? 0.182 : f.seal ? 0.137 : f.swift ? 0.087 : 0.104) *
        grow *
        (1 + 0.22 * f.cycle + f.dive * (boss ? 0.24 : f.seal ? 0.19 : 0.72));
      const facing = (reducedMotion ? 0.22 : 1) * f.facing;
      const angle = f.flash * 0.12 * sin(t * 43) - 0.49 * facing;
      const factor = boss ? 0.73 : f.swift ? 1.39 : 1;
      const flap = sin(f.seed + t * 6.74 * factor) * 0.37 + f.warn * 0.22;
      // All target centres stay inside the near clearing even when a
      // tree or roof passes the camera at the edge of the road.
      const distance = 2.4 - 0.73 * f.dive - 0.24 * f.cycle;
      const color = f.warn > 0.2 ? 0xff4129 : selected ? teal : boss ? 0xff5888 : 0xffbb4c;
      const fresh = f.flash > 0.71;
      screen(f.x, f.y, distance, scale, 0.88 * facing, angle);
      if (f.seal) {
        plate(0, 0, 0, 0, sin(t) * 0.36, stage.id === 'jp-yashima' ? 0.19 * sin(t) : t * 0.41, 1.21);
        mark(0, 0, 0.032, 0, 0, -t * 0.4, 0.632, 0.632, 0.632, color);
      } else {
        body(0, 0, 0, 0, 0, 0, 1, 1, 1, fresh ? 0xffdeb0 : 0xffffff);
        for (const side of [-1, 1]) {
          wing(0.047 * side, 0, 0, 0, -side * 0.23, side * flap, side, 1, 1, boss ? 0xffaa9b : 0xffffff);
          if (boss) {
            wing(
              0.1 * side,
              -0.073,
              -0.124,
              0.21,
              side * 0.28,
              side * (-0.59 - flap * 0.54),
              side * 0.84,
              0.86,
              0.86,
              0xd590b7,
            );
          }
        }
        if (boss) mark(0, 0, -0.31, 0, 0, t * 0.53, 0.695, 0.695, 0.695, 0xe98a48);
      }
      // Pulsing open centre and fractured corona telegraph the dive.
      const heart = (boss ? 0.143 : 0.166) + 0.029 * sin(t * 5.61) + 0.049 * f.warn;
      crystal(0, 0, 0.213, 0, t * 2.84, 0, heart, heart * 1.18, heart * 0.74, color);
      crystal(0, 0, 0.294, 0, t * 4.31, 0, 0.068, 0.1, 0.052, 0xfff9cb);
      const bloom = 0.85 + f.warn * 0.52 + f.flash * 0.36;
      shine(0, 0, 0.344, 0, 0, 0, bloom, bloom, 1, color);
      if (selected || f.warn > 0.04) {
        const r = (selected ? 0.321 : 0.78) - 0.27 * f.warn * (selected ? 0.15 : 1);
        mark(0, 0, 0.28, 0, 0, -t * 0.81, r, r, r, color);
      }
      if (f.ward) {
        const span = 0.501 + 0.034 * sin(t * 5);
        mark(0, 0, 0.384, 0, 0, t * 1.63, span, span, span, 0x60caff);
        mark(0, 0, 0.384, 0, 0, -t * 0.77, 0.59, 0.59, 0.59, 0xd0ffff);
        shine(0, 0, 0.401, 0, 0, 0, 1.66, 1.66, 1, 0x379bff);
      }
      if (f.warn > 0) {
        const level = 0.22 + f.warn * 0.55;
        shine(0, 0, 0.31, 0, 0, 0, level * 3.9, 0.086, 1, 0xff6857);
      }
      if (f.hp < f.total && f.total > 2) {
        const size = boss ? 1 : 0.84;
        const k = f.hp / f.total;
        beam(0, -0.691, 0.124, 0, 0, 0, size, 0.062, 0.029, 0x230e23);
        beam(-0.5 * (1 - k) * size, -0.691, 0.149, 0, 0, 0, size * k, 0.027, 0.021, 0xffb558);
      }
    }
    if (state.escort) {
      screen(state.escort.x, state.escort.y, 1.78, 0.076);
      crystal(0, 0, 0, 0, t * 2, 0, 0.26, 0.6, 0.26, 0xfdfcd2);
      mark(0, 0, 0, 0, 0, t, 0.68, 0.68, 0.68, 0x57ebc9);
      shine(0, 0, 0.09, 0, 0, 0, 3, 3, 1, 0x5defcc);
    }
    // Foreground fragments bob independently and brighten as focus builds.
    const handX = (scoped ? 0.637 : 0.346) + 0.028 * state.kick;
    const handY = 0.876 + 0.028 * state.kick + (reducedMotion ? 0 : 0.017 * sin(t * 2));
    const power = scoped ? 0x62ecff : 0xffb04f;
    screen(handX, handY, 1, 0.236, scoped ? -0.42 : 0.31, scoped ? 0.31 : -0.38);
    instrument(0, 0, 0, 0, 0, 0.075 * state.kick, 1);
    if (scoped) {
      mark(0, 0, 0.036, 0, 0, t * 0.42, 0.658, 0.658, 0.658, 0xf7b555);
      mark(0, 0, 0.071, 0, 0, -t * 0.6, 0.56, 0.56, 0.56, power);
    }
    crystal(0, 0, 0.12, 0, t * 0.6, 0, 0.091, 0.129, 0.083, power);
    shine(0, 0, 0.16, 0, 0, 0, 1.26 + focus, 1.26 + focus, 1, power);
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
  return { draw, emit };
}
