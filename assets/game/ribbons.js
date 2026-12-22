// A short history of the actual two hand-prop anchors. The poses are
// mutable, so sample the endpoints, never retain a rig's matrices.
export function makeRibbons(T, batch, light) {
  const count = light ? 6 : 10;
  const glow = new T.Color(0xfff3d7);
  const color = new T.Color();
  const path = new T.Vector3();
  const bands = [0.15, 0.79, 0.94, 1, 1.08];
  const tip = new T.Vector3(),
    base = new T.Vector3();
  // Halfway along the Catmull-Rom curve between two samples. Keeping
  // both anchors curved avoids faceted corners on a fast, wide swing.
  function midpoint(out, before, a, b, after) {
    out
      .copy(a)
      .add(b)
      .multiplyScalar(9 / 16)
      .addScaledVector(before, -1 / 16)
      .addScaledVector(after, -1 / 16);
  }
  const weights = [0, 0.31, 0.74, 1, 0];
  let trails = new WeakMap();
  let time = 0;
  function update(dt, game, relic) {
    time += dt;
    if (!game || !relic) return;
    for (const a of game.actors) {
      if (!a.hp || a.dead) continue;
      const hero = a === game.hero;
      if (light && !hero && a.kind !== 'boss') continue;
      let trail = trails.get(a);
      const swing = (a.attack > 0 || a.skill > 0 || a.burst > 0 || a.counter > 0) && !a.dash && !a.ordering;
      if (!swing && !trail) continue;
      const span = hero ? 0.152 : 0.108;
      if (!trail) {
        const items = Array.from({ length: count }, () => ({
          tip: new T.Vector3(),
          base: new T.Vector3(),
          time: -10,
        }));
        trail = { items, pos: 0 };
        trails.set(a, trail);
      }
      const { items } = trail;
      const sample = swing && relic(a);
      if (sample) {
        const last = items[trail.pos];
        const dist = last.tip.distanceTo(sample.tip);
        const delta = time - last.time;
        const reset = dist > 4 || delta > span;
        if (reset) {
          for (const old of items) old.time = -10;
        }
        if (reset || delta >= (span / count) * 0.68 || (dist > 0.33 && delta > 0)) {
          trail.pos = (trail.pos + 1) % count;
          const s = items[trail.pos];
          s.time = time;
          s.energy = reset ? 0 : Math.min(1, Math.max(0, (dist / delta - 1.4) * 0.067));
          s.tip.copy(sample.tip);
          s.base.copy(sample.base);
          trail.hue = sample.color;
        }
      }
      const newest = items[trail.pos];
      if (time - newest.time > span) continue;
      let n = 1;
      while (n < count && time - items[(trail.pos + count - n) % count].time < span) n++;
      if (n < 2) continue;
      const smooth = !light && n >= 3;
      const rows = smooth ? 2 * n - 1 : n;
      const fringe = hero && smooth;
      const start = batch.reserve(rows * (bands.length + (fringe ? 3 : 0)));
      if (start < 0) return;
      color.set(trail.hue);
      for (let j = 0; j < rows; j++) {
        const k = smooth ? j >> 1 : j;
        const index = trail.pos + count - k;
        const snap = items[index % count];
        let strength = snap.energy;
        let stamp = snap.time;
        if (smooth && j % 2) {
          const next = items[(index - 1) % count];
          const before = k ? items[(index + 1) % count] : snap;
          const after = k + 2 < n ? items[(index - 2) % count] : next;
          midpoint(tip, before.tip, snap.tip, next.tip, after.tip);
          midpoint(base, before.base, snap.base, next.base, after.base);
          stamp = (snap.time + next.time) * 0.5;
          strength = (snap.energy + next.energy) * 0.5;
        } else {
          tip.copy(snap.tip);
          base.copy(snap.base);
        }
        const life = 1 - (time - stamp) / span;
        const alpha = life ** 1.32 * strength * (hero ? 1 : 0.67);
        const width = 0.48 + 0.52 * life * strength;
        const row = start + j * bands.length;
        for (let i = 0; i < bands.length; i++) {
          path.lerpVectors(base, tip, 1 + (bands[i] - 1) * width);
          batch.point(row + i, path.x, path.y, path.z, i === 3 ? glow : color, alpha * weights[i]);
          if (j < rows - 1 && i < bands.length - 1) batch.join(row + i, bands.length);
        }
        if (fringe) {
          // The second, narrower streak shears away from the hand as
          // the first one fades. Preserve the negative space in between.
          const offset = start + rows * bands.length + 3 * j;
          const spread = (1 - life) * 0.32 + 0.13;
          for (let i = 0; i < 3; i++) {
            path.lerpVectors(base, tip, 1 + spread + (i - 1) * 0.047 * width);
            batch.point(
              offset + i,
              path.x,
              path.y,
              path.z,
              i === 1 ? glow : color,
              i === 1 ? 0.73 * alpha : 0,
            );
            if (j < rows - 1 && i < 2) batch.join(offset + i, 3);
          }
          if (!j && strength > 0.66) batch.puff(tip.x, tip.y, tip.z, 0.53, 0.41, color, alpha * 0.59);
        }
      }
    }
  }
  return {
    update,
    clear() {
      trails = new WeakMap();
    },
  };
}
