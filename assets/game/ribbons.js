// A short history of the actual two hand-prop anchors. The poses are
// mutable, so sample the endpoints, never retain a rig's matrices.
export function makeRibbons(T, batch, light) {
  const count = light ? 6 : 10;
  const glow = new T.Color(0xfff3d7);
  const color = new T.Color();
  const path = new T.Vector3();
  const bands = [0.36, 0.82, 0.955, 1, 1.06];
  const weights = [0, 0.24, 0.66, 0.95, 0];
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
        if (last.tip.distanceToSquared(sample.tip) > 16 || time - last.time > span) {
          for (const old of items) old.time = -10;
        }
        if (time - last.time >= (span / count) * 0.68) {
          trail.pos = (trail.pos + 1) % count;
          const s = items[trail.pos];
          s.time = time;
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
      const start = batch.reserve(n * bands.length);
      if (start < 0) return;
      color.set(trail.hue);
      for (let j = 0; j < n; j++) {
        const snap = items[(trail.pos + count - j) % count];
        const alpha = (1 - (time - snap.time) / span) ** 1.65 * (hero ? 0.94 : 0.52);
        const row = start + j * bands.length;
        for (let i = 0; i < bands.length; i++) {
          path.lerpVectors(snap.base, snap.tip, bands[i]);
          batch.point(row + i, path.x, path.y, path.z, i === 3 ? glow : color, alpha * weights[i]);
          if (j < n - 1 && i < bands.length - 1) batch.join(row + i, bands.length);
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
