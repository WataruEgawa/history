const { sin, cos, PI, min, max, exp } = Math;
const turn = 2 * PI;
const clamp = (v) => min(1, max(0, v));

// The two existing batches each carry a small falloff mask. Solid triangles
// point to the opaque centre texel. All other UVs are for soft atmospheric
// particles, so we don't need a transparent object per puff or a bloom pass.
export function particleMask(T, additive) {
  const size = 96;
  const pixels = new Uint8Array(size * size * 4).fill(255);
  for (let i = 0; i < size * size; i++) {
    const x = (((i % size) + 0.5) * 2) / size - 1;
    const y = ((Math.floor(i / size) + 0.5) * 2) / size - 1;
    const r2 = x * x + y * y;
    if (r2 < 0.001) continue;
    let alpha = exp(-5 * r2) * clamp((1 - r2) * 4);
    if (!additive) {
      // Warp the billows at several scales to break up their silhouettes.
      const curl = y * 9 + sin(x * 7) + sin(21 * y) * 0.37;
      const fold =
        sin(curl) +
        0.56 * sin(13 * x + 17 * y + sin(x * 17) * 2) +
        0.32 * sin(38 * x - 23 * y + cos(curl) * 3);
      alpha = clamp(1 - r2 * 1.4 + fold * 0.19) ** 2 * clamp(1 - r2) * (0.83 + 0.17 * Math.random());
    }
    pixels[4 * i + 3] = Math.round(alpha * 255);
  }
  const mask = new T.DataTexture(pixels, size, size);
  mask.minFilter = mask.magFilter = T.LinearFilter;
  mask.needsUpdate = true;
  return mask;
}

export function makeImpact({
  ink,
  glow,
  ray,
  up,
  right,
  random,
  density,
  sparse,
  reduce,
  ice,
  sky,
  gold,
  honey,
  ember,
  coal,
  violet,
  mint,
  dust,
  fleck,
}) {
  function rand(i) {
    return random[i & 255];
  }

  // A continuous profile through the centre of the flash, surrounded by
  // finer hot chips. The incoming bearing picks the actual side of contact.
  function impact(f, t) {
    const broken = f.type === 'break';
    const heavy = broken || f.move === 'finisher' || f.move === 'counter' || f.value >= 50;
    const force = f.assist ? 0.57 : heavy ? 1.25 : 1;
    const sx = sin(f.dir),
      sz = cos(f.dir);
    const depth = f.kind === 'boss' ? 0.67 : f.kind === 'guard' ? 0.52 : 0.38;
    const x = f.x - depth * sx,
      y = f.height,
      z = f.z - depth * sz;
    const hue = f.ward ? sky : f.type === 'hurt' ? ember : gold;
    const fade = (reduce ? 0.45 : 1) * (1 - t);
    const shock = clamp(1 - (t * f.length) / 0.128);
    if (shock > 0) {
      const d = (0.82 + 0.43 * shock) * force;
      const flash = shock * fade;
      glow.puff(x, y, z, d, d * 0.93, hue, flash * 0.7);
      glow.puff(x, y, z, d * 1.72, d * 0.045, honey, flash);
      glow.puff(x, y, z, d * 0.21, d * 0.25, ice, flash);
      // Warm reflected light pools on the floor under the flash.
      if (!sparse && f.lift < 0.3) glow.puff(x, 0.055, z, d * 1.4, d, hue, flash * 0.29, true);
    }
    const count = Math.ceil((broken ? 65 : f.assist ? 8 : heavy ? 43 : 28) * density);
    for (let j = 0; j < count; j++) {
      const i = f.seed + 4 * j;
      const u = rand(i),
        v = rand(i + 1),
        w = rand(i + 2),
        q = rand(i + 3);
      const a = f.dir + (u - 0.5) * (j % 3 ? 3.8 : turn);
      const speed = (0.8 + w * w * 2.4) * force;
      const vx = sin(a) * speed,
        vz = cos(a) * speed;
      const vy = (v * 2.15 - 0.81) * speed;
      // Integrate drag for the particle and use its derivative for the streak.
      const drag = exp(-3.1 * t),
        travel = 1 - drag;
      const drop = (broken ? 3.6 : 1.25) * t * t;
      const px = x + vx * travel,
        py = y + vy * travel - drop,
        pz = z + vz * travel;
      if (py < 0.05) continue;
      const intensity = fade * clamp((1 - t * (1.1 + q * 0.56)) * 3);
      if (intensity <= 0) continue;
      const streak = (0.025 + 0.16 * q * q) * drag;
      const dx = vx * streak,
        dy = vy * streak - (broken ? 7.2 : 2.5) * t * 0.027,
        dz = vz * streak;
      const r = (0.013 + 0.015 * u) * force;
      // Width perpendicular to the projected velocity keeps near-vertical
      // and receding particles legible, including at small render sizes.
      const across = right.x * dx + right.y * dy + right.z * dz;
      const rise = up.x * dx + up.y * dy + up.z * dz;
      const scale = r / max(0.01, Math.hypot(across, rise));
      const c = j % 4 === 0 ? ice : q > 0.31 ? honey : hue;
      if (broken && j % 4 === 2) {
        const angle = t * 12 + f.seed + j;
        ray(
          ink,
          px,
          py,
          pz,
          cos(angle) * 0.13,
          sin(angle) * 0.16,
          dz,
          0.08,
          0,
          0.022,
          coal,
          fade,
          fade * 0.77,
        );
      } else {
        ray(
          glow,
          px,
          py,
          pz,
          dx,
          dy,
          dz,
          (up.x * across - right.x * rise) * scale,
          (up.y * across - right.y * rise) * scale,
          (up.z * across - right.z * rise) * scale,
          c,
          intensity,
          0.22 * intensity,
        );
        if (!sparse && q > 0.38) glow.puff(px, py, pz, r * 5, r * 5, hue, intensity * 0.31);
      }
    }
  }

  // Each blade of mist has an unlit tail, a translucent body and a thin
  // crest. Pitch, rise and change in radius keep the stroke in 3D.
  function sweep(f, theta, span, radius, y, pitch, climb, drift, width, color, alpha) {
    const n = Math.ceil((10 + Math.abs(span) * 7) * (sparse ? 0.62 : 1));
    const bands = 5;
    const start = glow.reserve((n + 1) * bands);
    if (start < 0) return;
    for (let j = 0; j <= n; j++) {
      const u = j / n,
        a = theta - (1 - u) * span;
      const sx = sin(a),
        sz = cos(a);
      const r = radius - (1 - u) * drift;
      const x = f.x + sx * r,
        z = f.z + sz * r;
      const h = y + f.lift + pitch * sin(a - f.yaw) + climb * (u - 0.5);
      const taper = Math.sqrt(max(0, sin(PI * u)));
      const w = width * taper;
      const bright = alpha * taper * clamp(2.7 * u) * clamp((1 - u) * 14);
      const i = start + j * bands;
      glow.point(i, x - sx * w, h - 0.38 * w, z - sz * w, color, 0);
      glow.point(i + 1, x - sx * w * 0.27, h - 0.13 * w, z - sz * w * 0.27, color, 0.26 * bright);
      glow.point(i + 2, x - sx * w * 0.065, h - 0.04 * w, z - sz * w * 0.065, color, 0.7 * bright);
      glow.point(i + 3, x, h, z, ice, bright);
      glow.point(i + 4, x + sx * w * 0.18, h + 0.09 * w, z + sz * w * 0.18, color, 0);
      if (j < n) for (let k = 0; k < bands - 1; k++) glow.join(i + k, bands);
    }
  }

  function strike(f, t, hero, anchored) {
    // Keep the wind-up attached through a lunge, then let the released
    // trail dissipate independently. A dodge cancels the wind-up.
    const commit = f.type === 'counter' ? 0.145 / f.length : f.step === 3 ? 0.34 : 0.27;
    if (hero && !f.landed) {
      if (hero.dash) {
        f.life = 0;
        return;
      }
      f.x = hero.x;
      f.z = hero.z;
      f.lift = hero.y ?? f.lift;
      if (t >= commit) f.landed = true;
    }
    const special = f.step === 3 || f.type === 'counter';
    // The pose-driven ribbon handles ordinary attacks whenever we have
    // a rig. Only finishers project an additional arc out into the world.
    if (anchored && !special) return;
    const side = f.step === 2 ? -1 : 1;
    const spin = f.type === 'counter' || f.motion === 'spin';
    const rise = f.motion === 'rise';
    const low = f.motion === 'pulse';
    const thrust = f.motion === 'rush';
    const phase = clamp((t - 0.055) / (special ? 0.69 : 0.53));
    const swing = phase * phase * (3 - 2 * phase);
    const rate = clamp(phase * 4) * clamp((1 - t) * 2.6);
    if (!rate) return;
    const color = special ? gold : sky;
    const span = spin ? turn : thrust ? 0.95 : rise ? 1.6 : 2 * min(f.arc, 1.52);
    const theta = f.yaw + side * (swing - 0.37) * span;
    const length = span * side * min(spin ? 0.49 : 0.76, swing + 0.09);
    const radius = f.radius * (0.36 + 0.47 * clamp(phase * 2.2));
    const pitch = rise ? side * 0.93 : low ? -0.12 : spin ? -0.47 : -0.63;
    const y = low ? 0.32 : 1.23;
    const fade = rate * (reduce ? 0.37 : 0.85);
    sweep(f, theta, length, radius, y, pitch, 0, radius * 0.27, special ? 0.91 : 0.64, color, fade);
    // Broken filaments catch the outer edge on the strongest beats.
    if (!sparse) {
      sweep(
        f,
        theta - 0.18 * side,
        length * 0.63,
        radius * 1.046,
        y + 0.13,
        pitch,
        0.21,
        0.52,
        0.16,
        honey,
        fade * 0.83,
      );
      sweep(
        f,
        theta + 0.1 * side,
        length * 0.72,
        radius * 0.94,
        y - 0.13,
        pitch,
        -0.16,
        0.32,
        0.29,
        color,
        fade * 0.6,
      );
    }
    if (special && !reduce)
      sweep(
        f,
        theta - 0.37 * side,
        length * 0.9,
        radius * 0.88,
        y,
        -pitch * 0.6,
        0.4,
        0.79,
        0.6,
        honey,
        fade * 0.51,
      );
  }

  // Offset, counter-rotating wakes give the four arts separate silhouettes.
  // The converging lines follow the caster until the active frame, then
  // the released wave expands from the committed point, even if they move.
  function art(f, t, hero) {
    const burst = f.type === 'burst';
    const age = t * f.length;
    if (!f.landed && hero && f.kind === 'hero' && f.delay) {
      if (!hero.skill && age < f.delay) {
        f.life = 0;
        return;
      }
      f.x = hero.x;
      f.z = hero.z;
      f.lift = hero.y || 0;
    }
    const cast = f.motion === 'cast';
    const spin = f.motion === 'spin' || burst;
    const rush = f.motion === 'rush';
    const hue = cast ? violet : spin ? gold : rush ? mint : sky;
    const speed = reduce ? 0.18 : 1;
    if (age < f.delay) {
      const p = age / f.delay;
      for (let j = 0; j < 2; j++) {
        const a = f.yaw + j * PI + speed * p * 3.5;
        sweep(f, a, 1.88, 1.26 - p * 0.68, 0.39 + p * 0.61, 0.14, 0.62, -0.42, 0.48, hue, 0.29 + p * 0.27);
      }
      return;
    }
    f.landed = true;
    const v = clamp((age - f.delay) / max(0.01, f.length - f.delay));
    const reach = 1 - (1 - v) ** 3;
    const r = f.radius * (cast ? 0.16 + 0.84 * (1 - reach) : 0.08 + 0.92 * reach);
    const fade = clamp((1 - v) * 2.2) * (reduce ? 0.39 : 0.84);
    const angle = f.yaw + (cast ? -1 : 1) * speed * (spin ? reach * 6.8 : reach * 2.77);
    const branches = burst ? 4 : rush ? 2 : 3;
    for (let i = 0; i < branches; i++) {
      const a = angle + (i * turn) / branches;
      const y = cast ? 0.28 + 2.1 * reach : spin ? 1.04 + 0.37 * sin(i * 2.1 + v * PI) : 0.29;
      const length = spin ? 1.79 + i * 0.12 : cast ? -1.93 : 1.72;
      const climb = cast ? 1.7 : spin ? 1.58 : 0.28;
      const reachScale = spin ? 1 - i * 0.079 : 1;
      const drift = (cast ? -0.44 : spin ? 0.53 : 0.35) * r * reachScale;
      const pitch = spin ? 0.66 : 0.14;
      const color = burst && i % 2 ? sky : hue;
      sweep(f, a, length, r * reachScale, y, pitch, climb, drift, spin ? 1.18 : 0.8, color, fade);
      if (!sparse)
        sweep(
          f,
          a - 0.15,
          length * 0.72,
          r * reachScale * 1.018,
          y + 0.25,
          pitch,
          climb * 0.55,
          drift * 0.78,
          0.22,
          honey,
          fade * 0.85,
        );
      if (spin && !reduce) {
        const edge = a - 0.13;
        const h = f.lift + y + pitch * sin(edge - f.yaw) + climb * 0.38;
        const x = f.x + sin(edge) * r * reachScale * 0.96,
          z = f.z + cos(edge) * r * reachScale * 0.96;
        glow.puff(x, h, z, 0.95, 0.67, color, fade * 0.42);
        glow.puff(x, h, z, 0.47, 0.055, honey, fade * 0.74);
      }
      if (burst && !reduce) {
        const h = 1.43 + 1.69 * v;
        sweep(f, -a, -2.88, 1.1 + v * 2.6, h, 0.42, 2.51, 1.23, 0.67, i % 2 ? honey : sky, fade * 0.78);
      }
    }
    const count = Math.ceil((burst ? 145 : 78) * density);
    for (let j = 0; j < count; j++) {
      const i = f.seed + 3 * j,
        u = rand(i),
        w = rand(i + 1),
        q = rand(i + 2);
      const a = j * 2.4 + angle * (0.8 + w * 0.2);
      const sx = sin(a),
        sz = cos(a);
      const d = r * (0.48 + u * 0.56);
      const h = 0.21 + f.lift + (cast ? reach : sin(v * PI)) * (burst ? 4.37 : 2.65) * q;
      const x = f.x + sx * d,
        z = f.z + sz * d;
      const c = j % 2 ? hue : honey;
      const s = 0.045 + 0.26 * w * w * (1 - v);
      const dx = spin ? sz * s : sx * s,
        dz = spin ? -sx * s : sz * s;
      ray(
        glow,
        x,
        h,
        z,
        dx,
        cast ? s * 1.84 : s * (0.94 - v * 1.55),
        dz,
        cast ? 0.039 : 0.016,
        0.039,
        0,
        c,
        fade,
        fade * 0.12,
      );
      if (j % 3 === 0) glow.puff(x, h, z, 0.17, 0.17, c, fade * 0.44);
      if (j % 4 === 0 && !cast) {
        const size = 0.49 + u * 0.66 + v * 0.37;
        ink.puff(x, 0.14 + v * 0.56, z, size, size * 0.65, dust, fade * 0.38);
      }
    }
  }

  // Displace soil along the traversed path in two rolling eddies. Anchor
  // each puff to its own point of contact rather than sliding it with the
  // moving endpoint. Individual specks follow shorter ballistic paths.
  function scuff(f, t, lift, wind) {
    const roll = f.type === 'dash';
    const dx = f.tx - f.x,
      dz = f.tz - f.z;
    const distance = Math.hypot(dx, dz);
    const sx = distance ? dx / distance : sin(f.yaw),
      sz = distance ? dz / distance : cos(f.yaw);
    const count = Math.ceil((roll ? 26 : 5) * density);
    for (let j = 0; j < count; j++) {
      const i = f.seed + j * 3,
        u = rand(i),
        v = rand(i + 1),
        w = rand(i + 2);
      const along = roll ? (4.75 * j) / count : 0;
      if (along > distance) break;
      // Interpolate contact times from real travel. A roll slows near
      // landing, so using a fixed speed would make the last puffs pop in.
      if (roll && j >= f.contacts) {
        f.plants ??= new Float32Array(count);
        const step = clamp((along - f.travel) / max(0.001, distance - f.travel));
        f.plants[j] = f.previous + (t - f.previous) * step;
        f.contacts++;
      }
      const start = roll ? f.plants[j] : 0;
      const p = clamp((t - start) / max(0.001, 1 - start));
      const drift = (0.07 + p * (0.13 + 0.32 * w)) * (roll ? 1.3 : 0.8);
      const curl = (j % 2 ? 1 : -1) * (roll ? 0.24 + 0.47 * v + sin(p * PI) * 0.28 : p * 0.38 * v);
      const x = f.x + sx * (along - drift) + sz * curl + wind * p * p * (roll ? 0.48 : 0.15);
      const z = f.z + sz * (along - drift) - sx * curl;
      const y = 0.064 + p * lift * (0.11 + 0.26 * u) * (roll ? 1.55 : 0.52);
      const d = (0.19 + 0.41 * p) * (0.61 + w * 0.95) * (roll ? 1.48 : 0.79);
      const opacity = (1 - p) * clamp(p * 11) * (roll ? 0.66 : 0.48);
      ink.puff(x, y, z, d, d * (0.56 + 0.39 * v), dust, opacity);
      if (!sparse || roll) {
        const h = 0.08 + sin(PI * p) * (0.07 + w * (roll ? 0.81 : 0.24));
        const r = (roll ? 0.026 : 0.017) * (1 - p);
        ray(ink, x, h, z, r, 0.014, 0, 0, r * 1.4, 0, coal, opacity, 0.58 * opacity);
        if (roll && j % 2)
          ray(
            glow,
            x,
            h,
            z,
            0.026 * sx,
            0.074 * (0.5 - p),
            0.026 * sz,
            0.016,
            0.011,
            0,
            fleck,
            opacity * 1.39,
          );
      }
    }
    if (roll) {
      f.travel = distance;
      f.previous = t;
    }
  }

  return { impact, strike, art, scuff };
}
