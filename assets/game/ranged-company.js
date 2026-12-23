import { soldiers } from './ranged-soldiers.js';
import { billows } from './billows.js';
const { PI, min, max, sin, cos, hypot } = Math;

export function company(options) {
  const { T, scene, camera, stage, quality, reducedMotion, land } = options;
  const ranks = soldiers(options);
  const low = quality === 'light';
  const scoped = stage.mode === 'scope';
  const layer = new T.Group();
  layer.name = 'Ranged · signals';
  camera.add(layer);
  scene.add(camera);
  const solid = new T.MeshBasicMaterial({ fog: false });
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
  const beam = instances(new T.BoxGeometry(1, 1, 1), solid, 140);

  const { tones } = land;
  const cloud = billows(T, scene, {
    light: low || reducedMotion,
    capacity: 620,
    sun: tones.sunlight.clone().multiplyScalar(tones.night ? 0.3 : tones.wetness ? 0.5 : 0.95),
    shade: tones.haze
      .clone()
      .lerp(tones.sky, 0.35)
      .multiplyScalar(tones.night ? 1.1 : 0.72),
    haze: tones.haze,
    far: 110 - 40 * tones.wetness,
  });
  // Arrows are real objects. They arc across the field and stay where they land.
  const shaft = arrowShape(T);
  const quiver = new T.InstancedMesh(
    shaft,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide }),
    26,
  );
  quiver.frustumCulled = false;
  quiver.castShadow = !low;
  quiver.name = 'Ranged · arrows';
  scene.add(quiver);
  const arrows = [];
  const queue = [];
  const emit = (kind, x, y) => queue.push([kind, x, y]);
  const from = new T.Vector3(),
    to = new T.Vector3(),
    ray = new T.Vector3(),
    up = new T.Vector3(0, 0, 1);
  // Find what a point on the screen rests on: a soldier or the ground.
  function reachOf(state, x, y) {
    ray
      .set(x * 2 - 1, 1 - y * 2, 0.5)
      .unproject(camera)
      .sub(camera.position)
      .normalize();
    let body = null,
      best = 0.13;
    for (const f of [...state.targets, ...state.fallen]) {
      const d = hypot((f.x - x) * camera.aspect, f.y - y);
      if (f.worldX !== undefined && d < best && !(f.down > 0.1)) {
        best = d;
        body = f;
      }
    }
    let run = 34;
    if (body) run = hypot(body.worldX - camera.position.x, body.worldZ - camera.position.z) - 0.2;
    else
      for (let d = 2; d < 46; d += 0.8) {
        to.copy(camera.position).addScaledVector(ray, d);
        if (to.y < land.height(to.x, -to.z)) {
          run = d;
          break;
        }
      }
    to.copy(camera.position).addScaledVector(ray, run);
    return { body, run };
  }
  function impact(p, body, kind) {
    const near = p.distanceTo(camera.position);
    const k = min(1.5, 0.55 + near * 0.05);
    if (!body) {
      cloud.dust(p.x, p.y + 0.05, p.z, k, land.shore && p.y < 0 ? 0xd8e4e8 : 0x9a8264);
      return;
    }
    // Cloth dust and a clash of metal, heavier on a telling blow.
    cloud.dust(p.x, p.y, p.z, k * (kind === 'hit' ? 0.5 : 0.8), 0x9c8b76);
    cloud.sparks(p.x, p.y, p.z, k * (kind === 'hit' ? 0.6 : 1), kind === 'hit' ? 5 : 13);
    if (kind === 'crit') cloud.now(p.x, p.y, p.z, 1.1 * k, 0xffd9a0, 0.8);
  }
  function resolve(state) {
    for (const [kind, x, y] of queue) {
      if (kind === 'miss' || kind === 'hit' || kind === 'crit') {
        const { body } = reachOf(state, x, y);
        if (scoped) {
          // Powder flash at the muzzle, then the ball strikes at once.
          from.set(0.02, -0.1, -1.55).applyMatrix4(camera.matrixWorld);
          ray.copy(to).sub(from).normalize();
          cloud.muzzle(from.x, from.y, from.z, ray.x, ray.y + 0.05, ray.z, 0.22, true);
          for (let i = 1; i < 5; i++)
            cloud.now(
              from.x + ray.x * i * 2.2,
              from.y + ray.y * i * 2.2,
              from.z + ray.z * i * 2.2,
              0.02,
              0xffd9a0,
              0.5 / i,
              9,
              0.5,
              0,
              ray.x,
              ray.y,
              ray.z,
            );
          impact(to, body, kind);
        } else {
          from.set(0.03, -0.12, -1.1).applyMatrix4(camera.matrixWorld);
          arrows.push({
            from: from.clone(),
            to: to.clone(),
            age: 0,
            span: 0.1 + from.distanceTo(to) / 95,
            body,
            kind,
          });
          if (arrows.length > 26) arrows.shift();
        }
      } else if (kind === 'hurt' || kind === 'dodge') {
        // The shot comes from the soldier who fired it.
        const { body } = reachOf(state, x, y);
        const f = body ?? state.targets[0];
        if (f?.worldX !== undefined) {
          from.set(f.worldX, f.worldY + 1.32 * f.size, f.worldZ + 0.75);
          ray.copy(camera.position).sub(from).normalize();
          if (scoped) cloud.muzzle(from.x, from.y, from.z, ray.x, ray.y, ray.z, 0.36, true);
          else {
            const past = kind === 'dodge' ? 1.1 : 0.35;
            to.copy(camera.position).addScaledVector(ray, 2);
            to.x += past;
            arrows.push({ from: from.clone(), to: to.clone(), age: 0, span: 0.16, gone: true });
          }
        }
        if (kind === 'hurt') {
          from.set(0.3, -0.4, -1.4).applyMatrix4(camera.matrixWorld);
          cloud.dust(from.x, from.y, from.z, 0.35, 0x8a7258);
        }
      } else if (kind === 'break') {
        const { body } = reachOf(state, x, y);
        const f = body ?? state.fallen.at(-1);
        if (f?.worldX !== undefined) f.thud = 0;
      }
    }
    queue.length = 0;
  }
  function flight(dt) {
    quiver.count = 0;
    for (let i = arrows.length - 1; i >= 0; i--) {
      const a = arrows[i];
      const before = a.age;
      a.age += dt;
      const u = min(1, a.age / a.span);
      if (u >= 1) {
        if (before < a.span && !a.gone) impact(a.to, a.body, a.kind);
        if (a.gone || a.body || a.age > 9) {
          arrows.splice(i, 1);
          continue;
        }
      }
      const arc = a.from.distanceTo(a.to) * 0.035;
      p.lerpVectors(a.from, a.to, u);
      p.y += arc * sin(PI * u);
      ray.copy(a.to).sub(a.from).normalize();
      ray.y += (arc * PI * cos(PI * u)) / max(1, a.from.distanceTo(a.to)) - (u >= 1 ? 0.35 : 0);
      ray.normalize();
      q.setFromUnitVectors(up, ray);
      if (u >= 1) p.addScaledVector(ray, -0.52);
      local.compose(p, q, s.setScalar(1));
      quiver.setMatrixAt(quiver.count++, local);
      if (u < 1 && quiver.count <= 26)
        cloud.now(p.x, p.y, p.z, 0.02, 0xe8dcc0, 0.3, 9, 0, 0, -ray.x * 0.9, -ray.y * 0.9, -ray.z * 0.9);
    }
    quiver.visible = quiver.count > 0;
    quiver.instanceMatrix.needsUpdate = true;
  }
  // Campfires, the smoke of a burning tower and the guns of the far lines.
  const beat = {};
  const due = (key, rate, dt) => {
    beat[key] = (beat[key] ?? cloud.random()) + rate * dt * cloud.few;
    if (beat[key] < 1) return false;
    beat[key] %= 1;
    return true;
  };
  function surroundings(dt) {
    const { random } = cloud;
    for (const [i, f] of land.fires.entries()) {
      if (due('f' + i, 11, dt))
        cloud.emit({
          x: f.x + (random() - 0.5) * 0.3,
          y: f.y + 0.12,
          z: f.z + (random() - 0.5) * 0.3,
          vx: 0.15,
          vy: 0.9 + random() * 0.6,
          size: 0.2,
          grow: 0.05,
          life: 0.5 + random() * 0.35,
          tint: 0x3a2c24,
          heat: 1.6,
          cool: 2.4,
          rise: 0.1,
        });
      if (due('s' + i, 2.4, dt))
        cloud.emit({
          x: f.x,
          y: f.y + 0.9,
          z: f.z,
          vx: 0.45,
          vy: 1.1 + random() * 0.4,
          size: 0.25,
          grow: 1.5,
          life: 4,
          tint: 0x6a635c,
          alpha: 0.3,
          rise: 0.2,
        });
      if (due('e' + i, 2, dt))
        cloud.emit({
          x: f.x,
          y: f.y + 0.4,
          z: f.z,
          vx: random() * 0.6,
          vy: 1.6 + random(),
          size: 0.012,
          life: 1.3,
          tint: 0xff9a40,
          frame: 9,
          heat: 1,
          cool: 0,
          tail: 0.03,
        });
    }
    if (land.towers.length && due('t', 2.6, dt)) {
      const [x, y, z] = land.towers[0];
      cloud.emit({
        x,
        y: y + 0.6,
        z,
        vx: 1.1 + random() * 0.4,
        vy: 1.7 + random() * 0.6,
        size: 0.9,
        grow: 5,
        life: 6.5,
        tint: 0x39332f,
        alpha: 0.55,
        heat: 0.5,
        cool: 2.5,
        rise: 0.1,
      });
    }
    if (scoped && due('g', 0.7, dt)) {
      const d = 32 + random() * 20,
        x = land.road(d) + (land.shore ? -1 : random() < 0.5 ? -1 : 1) * (3.5 + random() * 9);
      cloud.muzzle(x, land.height(x, d) + 1.4, -d + 0.8, 0, 0.05, 1, 0.75);
    }
  }
  function draw(state, dt, focus) {
    for (const item of all) item.count = 0;
    const aspect = camera.aspect;
    const viewH = 2 * Math.tan((PI * camera.fov) / 360);
    const viewW = viewH * aspect;
    const unit = min(viewH, viewW);
    function screen(x, y, d, r) {
      compose(frame, (x - 0.5) * d * viewW, (0.5 - y) * d * viewH, -d, 0, 0, 0, d * r * unit);
    }
    resolve(state);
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
      // Boots raise a little dust on the road.
      if (dt && f.alive < 3 && due('b' + f.id, 5, dt))
        cloud.emit({
          x: f.worldX,
          y: f.worldY + 0.08,
          z: f.worldZ,
          vy: 0.25,
          size: 0.12,
          grow: 0.5,
          life: 0.8,
          tint: 0x9a8468,
          alpha: 0.3 * (1 - tones.wetness),
        });
    }
    for (const f of state.fallen)
      if (f.thud === 0 && f.down > 0.5) {
        f.thud = 1;
        cloud.dust(f.worldX, f.worldY + 0.1, f.worldZ - 0.7, 1.5);
      }
    flight(dt);
    surroundings(dt);
    for (const item of all) {
      item.visible = item.count > 0;
      if (!item.visible) continue;
      item.instanceMatrix.needsUpdate = item.instanceColor.needsUpdate = true;
    }
    cloud.flush(dt, camera);
  }
  return {
    draw,
    emit,
    dispose() {
      ranks.dispose();
    },
  };
}

// Shaft, head and three feathers, pointing along +Z with the head at 0.6.
function arrowShape(T) {
  const position = [],
    color = [];
  const c = new T.Color();
  const add = (g, tint) => {
    const p = g.toNonIndexed().attributes.position;
    c.set(tint);
    for (let i = 0; i < p.count; i++) {
      position.push(p.getX(i), p.getY(i), p.getZ(i));
      color.push(c.r, c.g, c.b);
    }
  };
  add(new T.CylinderGeometry(0.011, 0.011, 1, 5).rotateX(PI / 2), 0x8a6238);
  add(new T.ConeGeometry(0.03, 0.13, 4).rotateX(PI / 2).translate(0, 0, 0.55), 0xaab0b6);
  for (let i = 0; i < 3; i++)
    add(
      new T.PlaneGeometry(0.07, 0.2)
        .rotateX(PI / 2)
        .translate(0.04, 0, -0.4)
        .rotateZ((i * PI * 2) / 3),
      i ? 0xeee8da : 0xa8322a,
    );
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  g.computeVertexNormals();
  return g;
}
