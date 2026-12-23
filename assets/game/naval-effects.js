import { batch, upload } from './naval-coast.js';
import { armament } from './naval-voyage.js';
import { particleMask } from './effects-impact.js';

const { sin, cos, PI, max, min, abs, sqrt } = Math;
const sides = [-1, 1];
const white = 0xf9ffff;
export function signals(T, scene, camera, stage, light, reduced) {
  const era = armament(stage).kind;
  const sparse = light || reduced;
  const groups = [];
  function pool(shape, mat, count, name, order = 0) {
    const obj = batch(T, scene, shape, mat, count, name, order);
    groups.push(obj);
    return obj;
  }
  const opaque = new T.MeshBasicMaterial({ toneMapped: false });
  const trim = new T.MeshStandardMaterial({ roughness: 0.48, metalness: 0.27 });
  const box = pool(new T.BoxGeometry(), trim, 74, 'beacon frames');
  const beams = pool(new T.BoxGeometry(), opaque, 174, 'guide lights');
  const pearl = pool(new T.OctahedronGeometry(1), opaque, 144, 'shards');
  const hoops = pool(new T.TorusGeometry(1, 0.027, 5, 48), opaque, 72, 'rings');
  const sparks = pool(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      map: particleMask(T, true),
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
    sparse ? 264 : 560,
    'glow',
    6,
  );
  const spray = pool(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      map: particleMask(T, false),
      transparent: true,
      opacity: 0.63,
      depthWrite: false,
      toneMapped: false,
    }),
    sparse ? 128 : 340,
    'spray',
    5,
  );
  const dummy = new T.Object3D(),
    tint = new T.Color();
  function put(group, c, x, y, s, w, h, d, ax = 0, ay = 0, az = 0, brightness = 1) {
    if (group.count === group.instanceMatrix.count || w <= 0) return;
    dummy.position.set(x, y, -s);
    if (group === sparks || group === spray) dummy.quaternion.copy(camera.quaternion);
    else dummy.rotation.set(ax, ay, az, 'YXZ');
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    group.setMatrixAt(group.count, dummy.matrix);
    group.setColorAt(group.count++, tint.setHex(c).multiplyScalar(brightness));
  }
  const puff = (c, x, y, s, r, h = r) => put(spray, c, x, y, s, r, h, 1);
  const glow = (c, x, y, s, r, h = r, power = 1) => put(sparks, c, x, y, s, r, h, 1, 0, 0, 0, power);
  const ring = (c, x, y, s, r) => put(hoops, c, x, y, s, r, r, r, -PI * 0.5);
  const spark = (c, x, y, s, r) => put(pearl, c, x, y, s, r, r * 1.56, r, 0, y * 3, 0);
  const smoke = (x, y, s, r, dark = false) => puff(dark ? 0x4a4642 : 0xd6d1c4, x, y, s, r);
  // Marker boats: a float, a spar and a pennant on each side of the channel.
  function gate(o, t, y) {
    for (const side of sides) {
      const x = o.x + side * 6.35,
        sway = 0.06 * sin(t * 1.4 + side);
      put(box, 0x5b412c, x, y + 0.34, o.s, 1.5, 0.62, 2.3, 0, 0.2 * side);
      put(box, 0x3a2a1e, x, y + 2.9, o.s, 0.14, 5, 0.14, 0, 0, sway);
      const c = side < 0 ? 0xc8402f : 0x2f7f57;
      for (let j = 0; j < 4; j++)
        put(
          beams,
          c,
          x - side * (0.42 + j * 0.44),
          y + 4.7 + 0.1 * sin(t * 6 - j),
          o.s,
          0.45,
          1.02 - j * 0.2,
          0.05,
          0,
          0.16 * sin(t * 6 - j),
        );
      put(beams, 0xf2ead6, x, y + 5.5, o.s, 0.3, 0.3, 0.3);
    }
  }
  // Sailors on a spar and a broken boat, waving a pale cloth.
  function beacon(o, t, y) {
    const { x, s } = o;
    put(box, 0x7a5534, x, y + 0.22, s, 1.25, 0.42, 3.1, 0.05 * sin(t * 2), 0.6);
    put(box, 0x4b3322, x + 0.2, y + 0.5, s, 0.2, 0.2, 3.5, 0.1, 0.95);
    for (const k of [-0.7, 0.55]) {
      put(box, 0x9b4a35, x + k * 0.6, y + 0.92, s + k, 0.5, 0.8, 0.36);
      put(pearl, 0xd9a27b, x + k * 0.6, y + 1.55, s + k, 0.23, 0.26, 0.23);
      put(
        box,
        0xd9a27b,
        x + k * 0.6 + 0.3,
        y + 1.55 + 0.12 * sin(t * 7),
        s + k,
        0.13,
        0.75,
        0.13,
        0,
        0,
        -0.5 + 0.45 * sin(t * 7),
      );
    }
    put(box, 0x3a2a1e, x, y + 1.9, s, 0.1, 3.4, 0.1);
    for (let j = 0; j < 3; j++)
      put(
        beams,
        0xf7f1df,
        x + 0.36 + j * 0.42,
        y + 3.15 + 0.12 * sin(t * 7 - j),
        s,
        0.44,
        0.82,
        0.05,
        0,
        0.2 * sin(t * 7 - j),
      );
    ring(0xeaf4f4, x, 0.5, s, 2.2 + 0.18 * sin(t * 2.4));
  }
  const mined = stage.year > 1850;
  function vortex(o, t) {
    const { x, s } = o;
    if (mined) {
      const y = 0.72 + 0.16 * sin(t * 2 + o.seed);
      put(pearl, o.flash ? 0xffffff : 0x23282c, x, y, s, 1.05, 1.05, 1.05, 0, 0.4);
      put(pearl, o.flash ? 0xffffff : 0x30373c, x, y, s, 0.98, 0.98, 0.98, 0.7, 0.9);
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3;
        put(box, 0x8d3a2c, x + 0.86 * cos(a), y + 0.7, s + 0.86 * sin(a), 0.14, 0.5, 0.14);
      }
      ring(0xf2d8c2, x, 0.5, s, 1.9);
      return;
    }
    // A fire ship: an old hull packed with brushwood, drifting on the current.
    put(box, 0x33241b, x, 0.85, s, 1.9, 1.2, 5, 0, 0.2);
    put(box, 0x221813, x, 3.1, s, 0.2, 4.4, 0.2, 0.06);
    for (let i = 0; i < (sparse ? 7 : 13); i++) {
      const u = (t * 0.9 + i * 0.137) % 1;
      const px = x + 0.7 * sin(i * 5.1) + u * 0.7,
        ps = s + 1.9 * cos(i * 3.7);
      glow(
        i % 3 ? 0xff7a1c : 0xffc452,
        px,
        1.5 + u * 2.6,
        ps,
        1.35 * (1 - u) + 0.2,
        1.9 * (1 - u) + 0.2,
        0.85,
      );
      if (i % 2) smoke(px + u, 3 + u * 4.2, ps, 0.8 + u * 1.5, true);
    }
    if (o.flash) glow(white, x, 1.6, s, 3);
  }
  // One arc for every projectile: a flight of arrows, a round shot or a shell.
  function missile(x, s, y, dx, ds, pitch) {
    const heading = Math.atan2(dx, ds);
    if (era === 'arrow')
      for (let i = 0; i < 5; i++) {
        const ax = x + 0.5 * sin(i * 2.4),
          as = s + 0.55 * cos(i * 2.4);
        put(beams, 0x6b4a2b, ax, y + 0.17 * (i % 3), as, 0.055, 0.055, 1.35, pitch, -heading);
        put(
          beams,
          0xe9e6dc,
          ax,
          y + 0.17 * (i % 3),
          as - 0.55 * Math.sign(ds || 1),
          0.13,
          0.13,
          0.26,
          pitch,
          -heading,
        );
      }
    else {
      put(pearl, 0x1c1d20, x, y, s, 0.3, 0.3, 0.3);
      put(pearl, 0x1c1d20, x, y, s, 0.29, 0.29, 0.29, 0.8, 0.8);
      if (era === 'shell') glow(0xffb066, x, y, s, 0.62, 0.62, 0.7);
    }
  }
  function curse(o) {
    const u = min(1, o.age);
    const x = o.x + (o.tx - o.x) * u;
    const s = o.s + (o.ts - o.s) * u;
    // Foam marks the place where the shot will fall, closing in on impact.
    ring(0xffffff, o.tx, 0.51, o.ts, 4.17);
    ring(0xffe0bd, o.tx, 0.53, o.ts, 4.14 * (1 - u) + 0.2);
    if (u < 0.22 && era !== 'arrow') {
      glow(0xffb45a, o.x, 2, o.s, 1.9 * (1 - u * 4));
      for (let i = 0; i < 4; i++) smoke(o.x + i * 0.5 - 0.8, 2 + i * 0.3, o.s - 1, 0.9 + u * 5);
    }
    missile(x, s, 2.11 * (1 - u) + 6.2 * sin(u * PI) + 0.3, o.tx - o.x, o.ts - o.s, 0.9 * cos(u * PI));
  }
  function flare(f) {
    const u = f.age / f.duration,
      fade = 1 - u;
    const r = f.size * (1 - fade * fade);
    const count = sparse ? 9 : 22;
    const burst = f.type === 'impact' || f.type === 'flare';
    const salvo = f.type === 'crest';
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + f.x;
      const size = fade * (0.41 + 0.32 * cos(i * 13.1)) + 0.1;
      if (salvo) {
        // Smoke along our own sides and tall splashes around the enemy line.
        const d = 9 + ((i * 13.7) % 34),
          x = f.x + d * cos(a),
          s = f.s + abs(d * sin(a));
        for (let k = 0; k < 3; k++)
          puff(white, x, 0.5 + sin(PI * u) * (1 + k * 1.7), s, fade * (1.5 - k * 0.35));
        if (era !== 'arrow')
          smoke(
            f.x + (i % 2 ? 1 : -1) * (2 + u * 5),
            1.6 + u * 2 + (i % 4) * 0.4,
            f.s - 4 + i * 0.4,
            0.7 + u * 2.1,
          );
        continue;
      }
      const x = f.x + r * cos(a),
        s = f.s + r * sin(a),
        y = 0.48 + sin(PI * u) * (1.77 + 1.52 * cos(i * 6.67));
      if (burst) {
        smoke(x, y + u * 1.6, s, size * 2.6 * (0.6 + u), i % 2 === 0);
        if (i % 2) put(box, 0x5a402b, x, y + 0.5 * sin(PI * u), s, 0.1, 0.1, 0.6 * fade, i + u * 7, i);
        if (u < 0.35) glow(0xffa23f, x, y, s, size * 2);
      } else puff(white, x, y, s, size * (f.type === 'light' ? 1.1 : 1.9));
    }
  }
  function wake(v, t, wave) {
    const n = sparse ? 18 : 49;
    for (const d of sides)
      for (let i = 0; i < n; i++) {
        const a = t * 1.12 + i * 0.611;
        const u = a % 1;
        const lateral = 1.2 + u * (2.62 + 0.76 * sin(i * 16.1));
        const x = v.x + d * lateral - v.vx * 0.29 * u;
        const s = v.s + 2.13 - u * 8.72;
        const y = wave(x, s) + 0.18 + sin(PI * u) * (0.71 + 0.53 * sin(i * 37.9) + v.boost);
        const r = (1 - u) * (0.22 + 0.14 * sin(13 * i)) + u * 0.135;
        puff(white, x, y, s, r * 1.61, r);
        if (u < 0.52) spark(white, x, y + 0.17, s, r * 0.24);
        if (v.boost) puff(white, x, y + 0.2, s, r * 2.2);
      }
    if (stage.hull === 'steamer' || stage.hull === 'liner') {
      for (let i = 0; i < (sparse ? 6 : 12); i++) {
        const f = (t * 0.48 + i * 0.086) % 1;
        puff(0x41414c, v.x + f * 2.2, 3.01 + f * 1.62, v.s - 0.78 - 5.8 * f, 0.38 + 0.64 * f);
      }
    }
  }
  return function update(v, wave) {
    for (const group of groups) group.count = 0;
    const t = v.time * (reduced ? 0.36 : 1);
    for (const o of v.things) {
      if (o.s < v.s - 8 || o.s > v.s + 110) continue;
      const y = wave(o.x, o.s);
      if (o.type === 'gate') gate(o, t, y);
      if (o.type === 'lamp') beacon(o, t, y);
      if (o.type === 'vortex') vortex(o, t);
      if (o.type === 'shade') {
        const reach = o.elite ? 1.55 : 1;
        // Small pennants above the mast count the hits an enemy can still take.
        for (let i = 0; i < o.hp; i++)
          put(
            beams,
            o.flash ? white : 0xc8402f,
            o.x + 0.62 * (i - (o.hp - 1) / 2),
            y + 6.6 * reach,
            o.s,
            0.42,
            0.3,
            0.05,
          );
        if (o.hp <= (o.elite ? 3 : 1))
          for (let i = 0; i < 6; i++) {
            const u = (t * 0.6 + i * 0.17) % 1;
            smoke(o.x + u * 1.6 - 0.5, 2 + u * 4, o.s + sin(i * 4), 0.6 + u * 1.3, true);
          }
      }
    }
    for (const o of v.curses) curse(o);
    if (v.sight) {
      const { x, s, r, ready } = v.sight;
      const c = ready ? 0xffc64a : 0xf6f3e6;
      ring(c, x, 0.62, s, r);
      ring(c, x, 0.64, s, r * 0.34);
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + (ready ? t * 2 : 0);
        put(beams, c, x + r * 0.8 * cos(a), 0.66, s + r * 0.8 * sin(a), 0.14, 0.05, r * 0.36, 0, PI / 2 + a);
      }
    }
    for (const p of v.pulses) {
      const u = min(1, p.age / p.duration);
      const dx = p.x - p.fromX,
        ds = p.s - p.fromS;
      const climb = 1.5 + 0.11 * Math.hypot(dx, ds);
      const volley = era === 'arrow' ? [0] : [-1, 0, 1];
      for (const k of volley)
        missile(
          p.fromX + dx * u + k * 1.1,
          p.fromS + ds * u + k * 0.7,
          1.8 * (1 - u) + sin(u * PI) * climb + 0.3,
          dx,
          ds,
          -0.7 * cos(u * PI),
        );
    }
    for (const f of v.flashes) flare(f);
    if (v.glint && era !== 'arrow') {
      const k = v.glint / 0.13;
      glow(0xffc069, v.x, 1.9, v.s + 4, 2.1 * k);
      for (let i = 0; i < 5; i++)
        smoke(v.x + (i - 2) * 0.5, 1.9 + (1 - k) * 1.2, v.s + 3.6 + (i % 2), 0.7 + 0.8 * (1 - k));
    }
    wake(v, t, wave);
    upload(groups);
  };
}
