import { batch, upload } from './naval-coast.js';
import { particleMask } from './effects-impact.js';

const { sin, cos, PI, max, min, abs, sqrt } = Math;
const sides = [-1, 1];
const blue = 0x3beaff,
  amber = 0xffbc30,
  red = 0xff2346,
  violet = 0xc258ff,
  white = 0xf9ffff,
  ink = 0x26203c;
export function signals(T, scene, camera, stage, light, reduced) {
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
  const line = (c, x, y, s, w, h) => put(beams, c, x, y, s, w, h, w);
  function gate(o, t, y) {
    for (const side of sides) {
      const x = o.x + side * 6.35;
      put(box, 0x594738, x, 0.76, o.s, 0.37, 3.16, 0.37);
      line(blue, x, 3.01, o.s, 0.163, 4.44);
      for (let j = 0; j < 3; j++) {
        const h = 2.42 + j * 0.94;
        put(beams, blue, x - side * 0.38, h, o.s, 0.146, 1.12, 0.186, 0, 0, -side * 0.92);
      }
      glow(blue, x, 3, o.s, 1.31, 5.4);
      spark(white, x, 5.36, o.s, 0.32);
      ring(blue, x, 0.61, o.s, 1.1);
    }
    for (let j = -6; j <= 6; j++) {
      const h = 4.76 + 1.27 * cos(j * 0.237) + 0.15 * sin(3 * t + j);
      spark(blue, o.x + j, h, o.s, 0.115);
      glow(blue, o.x + j, h, o.s, 0.73);
    }
  }
  function beacon(o, t, y) {
    const { x, s } = o;
    put(box, 0xa37338, x, y + 0.286, s, 1.7, 0.67, 1.21, 0, 0.28);
    line(amber, x, y + 1.63, s, 0.151, 2.96);
    for (let i = 0; i < 2; i++) ring(amber, x, y + 0.63 + i * 0.23, s, 1.8 + 0.52 * i + 0.17 * sin(t * 3));
    put(pearl, amber, x, y + 3.23, s, 1, 1.56, 1, 0, t * 1.76);
    put(hoops, amber, x, y + 3.26, s, 1.6, 1.6, 1.6);
    glow(amber, x, y + 3.27, s, 3.2, 4.4);
    glow(white, x, y + 3.29, s, 1.28);
    glow(amber, x, y + 4.12, s, 0.98, 8.4, 0.58);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + t;
      glow(amber, x + sin(a) * 1.94, y + ((i * 0.76 + t * 1.81) % 6.1), s + cos(a) * 1.94, 0.26);
    }
  }
  function vortex(o, t) {
    const { x, s } = o;
    for (let k = 0; k < 4; k++) {
      const r = 4 - k * 0.81;
      put(hoops, k % 2 ? violet : ink, x, 0.53 + k * 0.32, s, r, r, r, -PI * 0.5, 0.83 * k + t, 0.12);
      for (let i = 0; i < 6; i++) {
        const a = t * 2.1 + (i * PI) / 3 + k * 0.41;
        const q = x + r * sin(a),
          p = s + r * cos(a);
        puff(ink, q, 0.61 + k * 0.33, p, 1.34);
        glow(violet, q, 0.68 + k * 0.37, p, 0.81);
      }
    }
    const y = 2.11 + 0.49 * sin(3 * t);
    spark(o.flash ? white : violet, x, y, s, 1.12);
    glow(violet, x, y, s, 3.91, 4.22);
    glow(violet, x, y + 1, s, 1.01, 7.83);
  }
  function curse(o, t) {
    const u = o.age;
    const x = o.x + (o.tx - o.x) * u;
    const s = o.s + (o.ts - o.s) * u;
    const y = 2.11 * (1 - u) + 4.57 * sin(u * PI) + 0.42;
    ring(red, o.tx, 0.51, o.ts, 4.17);
    ring(red, o.tx, 0.52, o.ts, 4.14 * (1 - u));
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4 + t * 0.81;
      glow(red, o.tx + 4.2 * sin(a), 0.59, o.ts + 4.2 * cos(a), 0.73, 0.96);
    }
    spark(red, x, y, s, 0.36);
    glow(red, x, y, s, 1.91);
    glow(white, x, y, s, 0.62);
  }
  function flare(f, t) {
    const u = f.age / f.duration,
      fade = 1 - u;
    const magic = f.type === 'crest' || f.type === 'boost';
    const c = f.type === 'light' ? amber : f.type === 'impact' ? violet : magic ? blue : white;
    const r = f.size * (1 - fade * fade);
    if (f.type !== 'flare' && fade > 0.18) ring(c, f.x, 0.54, f.s, r);
    if (magic) ring(white, f.x, 0.63, f.s, r * 0.87);
    const count = sparse ? 9 : 25;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + f.x + u;
      const size = fade * (0.41 + 0.32 * cos(i * 13.1));
      const x = f.x + r * cos(a),
        s = f.s + r * sin(a);
      const y = 0.48 + sin(PI * u) * (1.77 + 1.52 * cos(i * 6.67));
      if (!magic) puff(f.type === 'impact' ? ink : white, x, y, s, size * 1.9);
      glow(c, x, y, s, size * 2.1);
      if (!reduced) spark(c, x, y, s, size * 0.21);
    }
    if (!magic) glow(c, f.x, 1.38, f.s, fade * 3.41, fade * 5.2);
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
        if (v.boost) glow(blue, x, y, s, r * 3.04);
      }
    if (stage.hull === 'steamer' || stage.hull === 'liner') {
      for (let i = 0; i < (sparse ? 6 : 12); i++) {
        const f = (t * 0.48 + i * 0.086) % 1;
        puff(0x41414c, v.x + f * 2.2, 3.01 + f * 1.62, v.s - 0.78 - 5.8 * f, 0.38 + 0.64 * f);
      }
    }
    if (v.shield > 0) {
      ring(blue, v.x, 0.55, v.s, 4.6);
      for (let i = 0; i < 14; i++) {
        const a = t * 2.92 + (i * 2 * PI) / 14;
        glow(blue, v.x + cos(a) * 4.44, 1.12, v.s + sin(a) * 4.44, 0.41, 2.91);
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
        ring(red, o.x, 0.49, o.s, 3.21 * reach);
        glow(o.flash ? white : violet, o.x, 1.51 * reach, o.s, 3.64 * reach, 3.27 * reach);
        for (let i = 0; i < o.hp; i++)
          spark(o.flash ? white : red, o.x + 0.65 * (i - (o.hp - 1) / 2), y + 6.58 * reach, o.s, 0.204);
        if (o.elite) put(hoops, red, o.x, 4.17, o.s + 1.8, 5.4, 5.4, 5.4);
      }
    }
    for (const o of v.curses) curse(o, t);
    for (const p of v.pulses) {
      const x = p.x + 0.34 * sin(p.age * 21);
      const y = 1.62 + 0.72 * sin(p.age * 5);
      spark(white, x, y, p.s, 0.29);
      glow(blue, x, y, p.s, 1.61);
      for (let i = 1; i <= 6; i++)
        glow(blue, x - 0.23 * sin(i * 0.26), y - 0.026 * i, p.s - i * 0.46, 1 - i * 0.13);
    }
    for (const f of v.flashes) flare(f, t);
    if (v.glint) glow(blue, v.x, 2.12, v.s + 3.91, (2.51 * v.glint) / 0.13);
    wake(v, t, wave);
    upload(groups);
  };
}
