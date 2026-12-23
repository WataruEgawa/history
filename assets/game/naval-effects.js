import { batch, upload } from './naval-coast.js';
import { armament } from './naval-voyage.js';
import { billows, wash, dot, streak } from './billows.js';

const { sin, cos, PI, max, min, abs } = Math;
const sides = [-1, 1];
const white = 0xf9ffff;
export function signals(T, scene, camera, stage, light, reduced, tones) {
  const era = armament(stage).kind;
  const sparse = light || reduced;
  const groups = [];
  function pool(shape, mat, count, name, order = 0) {
    const obj = batch(T, scene, shape, mat, count, name, order);
    groups.push(obj);
    return obj;
  }
  const trim = new T.MeshStandardMaterial({ roughness: 0.62, metalness: 0.05, side: T.DoubleSide });
  const mark = new T.MeshBasicMaterial({ transparent: true, opacity: 0.82, depthWrite: false });
  const box = pool(new T.BoxGeometry(), trim, 160, 'beacon frames');
  const beams = pool(new T.BoxGeometry(), mark, 174, 'guide lights', 7);
  const pearl = pool(new T.IcosahedronGeometry(1, 2), trim, 90, 'shot and heads');
  const hoops = pool(new T.TorusGeometry(1, 0.017, 5, 64), mark, 40, 'rings', 7);
  if (!light) for (const g of [box, pearl]) g.castShadow = g.receiveShadow = true;
  const cloud = billows(T, scene, {
    light: sparse,
    capacity: 900,
    sun: tones.sunlight
      .clone()
      .lerp(new T.Color(0xffffff), 0.45)
      .multiplyScalar(tones.night ? 0.42 : 0.95),
    shade: tones.horizon
      .clone()
      .lerp(tones.zenith, 0.45)
      .multiplyScalar(tones.night ? 0.42 : 0.62),
    haze: tones.horizon,
    far: 190 - 80 * tones.squall,
  });
  const { emit, now, random } = cloud;
  const dummy = new T.Object3D(),
    tint = new T.Color();
  function put(group, c, x, y, s, w, h, d, ax = 0, ay = 0, az = 0) {
    if (group.count === group.instanceMatrix.count || w <= 0) return;
    dummy.position.set(x, y, -s);
    dummy.rotation.set(ax, ay, az, 'YXZ');
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    group.setMatrixAt(group.count, dummy.matrix);
    group.setColorAt(group.count++, tint.setHex(c));
  }
  const glow = (c, x, y, s, r, power = 1) => now(x, y, -s, r, c, power);
  const ring = (c, x, y, s, r) => put(hoops, c, x, y, s, r, r, r, -PI * 0.5);
  const every = {};
  // True about n times a second for each named source.
  const due = (key, n, dt) => {
    every[key] = (every[key] ?? random()) + dt * n * cloud.few;
    if (every[key] < 1) return 0;
    const k = Math.floor(every[key]);
    every[key] -= k;
    return Math.min(4, k);
  };
  function blaze(key, x, y, s, k, dt, soot = 1) {
    for (let i = due(key + 'f', 17, dt); i > 0; i--)
      emit({
        x: x + (random() - 0.5) * k,
        y,
        z: -s + (random() - 0.5) * k * 2.2,
        vx: 0.7 + random() * 0.5,
        vy: 1.7 + random() * 1.4,
        size: 0.42 * k,
        grow: 0.3 * k,
        life: 0.55 + random() * 0.4,
        tint: 0x3a2c24,
        heat: 1.5,
        cool: 2.2,
        alpha: 0.9,
        rise: 0.1,
      });
    for (let i = due(key + 's', 6 * soot, dt); i > 0; i--)
      emit({
        x: x + (random() - 0.5) * k,
        y: y + 1.2 * k,
        z: -s + (random() - 0.5) * k * 2,
        vx: 1.5 + random(),
        vy: 2.2 + random() * 1.2,
        size: 0.6 * k,
        grow: 2.4 * k,
        life: 2.8 + random() * 1.4,
        tint: 0x35302d,
        alpha: 0.74,
        heat: 0.35,
        cool: 4,
        drag: 0.3,
      });
    if (due(key + 'e', 5, dt))
      emit({
        x,
        y: y + 0.5,
        z: -s,
        vx: 1 + random() * 2,
        vy: 3 + random() * 3,
        vz: random() - 0.5,
        size: 0.035,
        life: 1.2,
        tint: 0xff9a40,
        frame: streak,
        heat: 1,
        cool: 0,
        tail: 0.05,
        fall: 0.6,
      });
    glow(0xff8a35, x, y + 0.4, s, 2.7 * k, 0.32 + 0.1 * sin(every[key + 'f'] * 9));
  }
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
          box,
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
      put(box, 0xf2ead6, x, y + 5.5, o.s, 0.3, 0.3, 0.3);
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
        box,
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
  function vortex(o, t, dt) {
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
    blaze('v' + o.seed, x, 1.5, s, 1.25, dt);
    if (o.flash) glow(white, x, 1.6, s, 3);
  }
  // One arc for every projectile: a flight of arrows, a round shot or a shell.
  function missile(x, s, y, dx, ds, pitch, key, dt) {
    const heading = Math.atan2(dx, ds);
    if (era === 'arrow') {
      for (let i = 0; i < 9; i++) {
        const ax = x + 0.9 * sin(i * 2.4) + 0.2 * sin(i * 7),
          as = s + 0.9 * cos(i * 2.4),
          ay = y + 0.2 * (i % 4);
        put(box, 0x6b4a2b, ax, ay, as, 0.045, 0.045, 1.35, pitch, -heading);
        put(box, 0xf3f0e6, ax, ay, as - 0.55 * Math.sign(ds || 1), 0.15, 0.15, 0.26, pitch, -heading);
      }
      return;
    }
    put(pearl, 0x1c1d20, x, y, s, 0.26, 0.26, 0.26);
    if (era === 'shell') glow(0xffb066, x, y, s, 0.75, 0.8);
    if (due(key, 22, dt))
      emit({
        x,
        y,
        z: -s,
        size: 0.16,
        grow: 0.5,
        life: 0.7,
        tint: 0xcfd0cd,
        alpha: 0.36,
        heat: era === 'shell' ? 0.5 : 0,
        cool: 9,
      });
  }
  function curse(o, dt) {
    const u = min(1, o.age);
    const x = o.x + (o.tx - o.x) * u;
    const s = o.s + (o.ts - o.s) * u;
    // Foam marks the place where the shot will fall, closing in on impact.
    ring(0xffffff, o.tx, 0.51, o.ts, 4.17);
    ring(0xffb27a, o.tx, 0.53, o.ts, 4.14 * (1 - u) + 0.2);
    if (!o.told && era !== 'arrow') {
      const l = Math.hypot(o.tx - o.x, o.ts - o.s);
      cloud.muzzle(o.x, 1.9, -o.s + 1, (o.tx - o.x) / l, 0.2, -(o.ts - o.s) / l, 1.5);
    }
    o.told = true;
    o.key ??= 'c' + random();
    missile(
      x,
      s,
      2.11 * (1 - u) + 6.2 * sin(u * PI) + 0.3,
      o.tx - o.x,
      o.ts - o.s,
      0.9 * cos(u * PI),
      o.key,
      dt,
    );
  }
  // Each event plays once, when it is first seen.
  function flare(f, v, wave) {
    if (f.told) return;
    f.told = true;
    const y = wave(f.x, f.s);
    if (f.type === 'spray') cloud.splash(f.x, y, -f.s, min(0.95, 0.35 + f.size * 0.2));
    else if (f.type === 'impact') {
      cloud.explode(f.x, y + 1.5, -f.s, min(2.1, 0.5 + f.size * 0.26), { ground: y });
      for (const k of sides) cloud.splash(f.x + k * 1.9, y, -f.s + k, 0.6);
    } else if (f.type === 'flare') {
      if (era === 'arrow') {
        cloud.dust(f.x, y + 1.6, -f.s, 1.6, 0x8a7350);
        cloud.sparks(f.x, y + 1.9, -f.s, 0.8, 5);
      } else cloud.explode(f.x, y + 1.6, -f.s, 0.72, { ground: y });
    } else if (f.type === 'crest') {
      // The whole broadside: a wall of fire and smoke, then falling shot.
      for (let i = 0; i < (sparse ? 6 : 10); i++) {
        const k = i % 2 ? 1 : -1;
        if (era !== 'arrow') cloud.muzzle(f.x + k * 1.4, 1.5, -f.s + 3.6 - i * 0.72, k, 0.12, -0.35, 1.15);
      }
      for (let i = 0; i < (sparse ? 5 : 11); i++) {
        const a = i * 2.4,
          d = 11 + ((i * 13.7) % 30);
        const x = f.x + d * cos(a) * 0.55,
          s = f.s + abs(d * sin(a)) + 6;
        cloud.splash(x, wave(x, s), -s, 0.5 + 0.3 * random());
      }
    } else if (f.type === 'boost') {
      for (const k of sides)
        for (let i = 0; i < 7 * cloud.few; i++)
          emit({
            x: f.x + k * 1.3,
            y: 0.4,
            z: -f.s + i * 0.6 - 2,
            vx: k * (3 + random() * 3),
            vy: 2.4 + random() * 2.6,
            vz: 2,
            size: 0.4,
            grow: 1.1,
            life: 0.9,
            tint: white,
            alpha: 0.85,
            frame: wash + (i % 2),
            fall: 9,
            drag: 0.7,
          });
    } else
      for (let i = 0; i < 10 * cloud.few; i++) {
        const a = random() * 6.28;
        emit({
          x: f.x,
          y: y + 0.8,
          z: -f.s,
          vx: cos(a) * 3.4,
          vy: 2 + random() * 3,
          vz: sin(a) * 3.4,
          size: 0.05,
          life: 0.9,
          tint: 0xffe3a0,
          frame: streak,
          heat: 0.5,
          cool: 0,
          tail: 0.05,
          fall: 5,
        });
      }
  }
  // Water thrown aside by the stem and stirred up under the counter.
  function wake(v, t, wave, dt) {
    const power = 0.62 + v.boost * 1.3 + min(0.4, v.speed / 60);
    for (const k of sides)
      for (let i = due('bow' + k, 26, dt); i > 0; i--) {
        const x = v.x + k * (0.25 + random() * 0.3) - v.vx * 0.03,
          s = v.s + 4.6 - random() * 1.2;
        const small = random() < 0.35;
        emit({
          x,
          y: wave(x, s) + 0.2,
          z: -s,
          vx: k * (1.6 + random() * 2.2) * power + v.vx * 0.3,
          vy: (1.3 + random() * 2.2) * power,
          vz: -v.speed * 0.42,
          size: small ? 0.045 : 0.2,
          grow: small ? 0 : 0.7 * power,
          life: 0.5 + random() * 0.45,
          tint: white,
          alpha: small ? 0.95 : 0.6,
          frame: small ? dot : wash + (i % 2),
          fall: 7,
          floor: wave(x, s) - 0.1,
        });
      }
    if (stage.hull === 'galley' && !reduced) {
      // Each stroke of the oars lifts a row of small splashes.
      const beat = sin(t * 3.6);
      if (beat > 0.6 && !every.oar) {
        for (const k of sides)
          for (let i = 0; i < (sparse ? 5 : 11); i++) {
            const s = v.s + 1.6 - i * 0.48;
            emit({
              x: v.x + k * 3.6,
              y: wave(v.x, s) + 0.1,
              z: -s,
              vx: k * 0.5,
              vy: 1 + random(),
              vz: 1.4,
              size: 0.1,
              grow: 0.4,
              life: 0.5,
              tint: white,
              alpha: 0.6,
              frame: wash,
              fall: 6,
            });
          }
      }
      every.oar = beat > 0.6;
    }
    if (stage.hull === 'steamer' || stage.hull === 'liner')
      for (const [j, z] of (stage.hull === 'liner' ? [0.77, 2.4] : [0.77]).entries())
        for (let i = due('funnel' + j, 13, dt); i > 0; i--)
          emit({
            x: v.x + (random() - 0.5) * 0.3,
            y: 2.95,
            z: -v.s + z,
            vx: 1 + random() * 0.5,
            vy: 2.6 + random() * 0.8,
            vz: -v.speed * 0.3,
            size: 0.3,
            grow: 1.9,
            life: 2.3,
            tint: 0x2f2c2c,
            alpha: 0.7,
            drag: 0.5,
          });
  }
  let past = 0;
  return function update(v, wave) {
    for (const group of groups) group.count = 0;
    const dt = max(0, min(0.1, v.time - past));
    past = v.time;
    const t = v.time * (reduced ? 0.36 : 1);
    for (const o of v.things) {
      if (o.s < v.s - 8 || o.s > v.s + 110) continue;
      const y = wave(o.x, o.s);
      if (o.type === 'gate') gate(o, t, y);
      if (o.type === 'lamp') beacon(o, t, y);
      if (o.type === 'vortex') vortex(o, t, dt);
      if (o.type === 'shade') {
        const reach = o.elite ? 1.55 : 1;
        // Small pennants above the mast count the hits an enemy can still take.
        for (let i = 0; i < o.hp; i++)
          put(
            beams,
            o.flash ? white : 0xe04a34,
            o.x + 0.62 * (i - (o.hp - 1) / 2),
            y + 6.6 * reach,
            o.s,
            0.42,
            0.2,
            0.05,
          );
        if (o.hp <= (o.elite ? 3 : 1)) blaze('h' + o.seed, o.x, y + 1.5, o.s, 0.9 * reach, dt);
        else if (due('w' + o.seed, 7, dt))
          emit({
            x: o.x + (random() - 0.5) * 2,
            y: y + 0.2,
            z: -o.s,
            vy: 0.8,
            size: 0.4,
            grow: 0.9,
            life: 0.8,
            tint: white,
            alpha: 0.5,
            frame: wash,
          });
      }
    }
    for (const w of v.wrecks) {
      const u = w.age / w.span,
        y = wave(w.x, w.s),
        k = w.elite ? 1.7 : 1.15;
      if (u < 0.8) blaze('k' + w.seed, w.x, max(y + 0.4, y + 1.6 - 3 * u), w.s, k * (1 - 0.45 * u), dt, 1.6);
      if (due('b' + w.seed, 9 * u + 2, dt))
        cloud.splash(w.x + (random() - 0.5) * 3, y, -w.s + (random() - 0.5) * 7, 0.22 + 0.2 * u);
    }
    for (const o of v.curses) curse(o, dt);
    if (v.sight) {
      const { x, s, r, ready } = v.sight;
      const c = ready ? 0xffc64a : 0xf6f3e6;
      ring(c, x, 0.62, s, r);
      ring(c, x, 0.64, s, r * 0.34);
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + (ready ? t * 2 : 0);
        put(beams, c, x + r * 0.8 * cos(a), 0.66, s + r * 0.8 * sin(a), 0.09, 0.05, r * 0.36, 0, PI / 2 + a);
      }
    }
    for (const p of v.pulses) {
      const u = min(1, p.age / p.duration);
      const dx = p.x - p.fromX,
        ds = p.s - p.fromS;
      const climb = 1.5 + 0.11 * Math.hypot(dx, ds);
      const volley = era === 'arrow' ? [0] : [-1, 0, 1];
      if (!p.told) {
        p.told = 'p' + random();
        const l = Math.hypot(dx, ds) || 1;
        if (era !== 'arrow')
          for (const k of volley)
            cloud.muzzle(p.fromX + k * 0.6, 1.8, -p.fromS - 1, dx / l, 0.25, -ds / l, 0.8);
      }
      for (const k of volley)
        missile(
          p.fromX + dx * u + k * 1.1,
          p.fromS + ds * u + k * 0.7,
          1.8 * (1 - u) + sin(u * PI) * climb + 0.3,
          dx,
          ds,
          -0.7 * cos(u * PI),
          p.told + k,
          dt,
        );
    }
    for (const f of v.flashes) flare(f, v, wave);
    wake(v, t, wave, dt);
    upload(groups);
    cloud.flush(dt, camera);
  };
}
