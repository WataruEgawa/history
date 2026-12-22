import { outfit } from './actor-costume.js';

const { min, max, cos, sin, PI, atan2, hypot } = Math;
const tau = PI * 2;
const smooth = (x) => x * x * (3 - 2 * x);
const clamp = (x) => min(1, max(0, x));
const angle = (x) => atan2(sin(x), cos(x));
const sides = [-1, 1];

// X is lateral and local +Z faces forward. Joint matrices are maintained
// outside the scene graph so updating one crowd uses a single traversal.
export function makeActors(T, scene, biome = 'kyoto') {
  const models = new Map(['hero', 'ally', 'shade', 'brute', 'boss'].map((k) => [k, outfit(scene, k, biome)]));
  const position = new T.Vector3(),
    scale = new T.Vector3(),
    rotation = new T.Quaternion(),
    euler = new T.Euler(0, 0, 0, 'YXZ');
  const root = new T.Matrix4(),
    local = new T.Matrix4(),
    hipFrame = new T.Matrix4();
  function transform(matrix, x, y, z, rx = 0, ry = 0, rz = 0, w = 1, h = w, d = w) {
    rotation.setFromEuler(euler.set(rx, ry, rz));
    return matrix.compose(position.set(x, y, z), rotation, scale.set(w, h, d));
  }
  function place(m, parent, ...args) {
    m.multiplyMatrices(parent, transform(local, ...args));
  }

  // Near-contact occlusion survives low-quality settings without a shadow map.
  const disk = new T.CircleGeometry(0.5, 20);
  const opacity = [];
  for (let i = 0; i < disk.attributes.position.count; i++) opacity.push(1, 1, 1, i === 0 ? 0.68 : 0);
  disk.setAttribute('color', new T.Float32BufferAttribute(opacity, 4));
  const contact = new T.InstancedMesh(
    disk,
    new T.MeshBasicMaterial({
      color: 0x090516,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetUnits: -1,
      polygonOffsetFactor: -1,
    }),
    32,
  );
  contact.frustumCulled = false;
  scene.add(contact);

  // Keep smoothing, animation phase and acceleration per fighter, even when
  // the simulation removes a fallen soldier and compacts the front line.
  const motion = new WeakMap();
  function pose(model, b, a, t) {
    const { size, width, friend, heavy, kind, greek, eagle } = model;
    const hero = kind === 'hero',
      boss = kind === 'boss';
    const offset = a.phase ?? 0;
    if (!motion.has(a))
      motion.set(a, {
        x: a.x,
        z: a.z,
        yaw: a.yaw,
        t,
        phase: offset,
        stride: 0,
        dash: 0,
        lean: 0,
        moveAngle: 0,
      });
    const state = motion.get(a);
    const dt = max(0, min(0.15, t - state.t)),
      dx = a.x - state.x,
      dz = a.z - state.z;
    const dist = hypot(dx, dz);
    const approach = (from, to, k) => from + (to - from) * (1 - Math.exp(-dt * k));
    const turn = angle(a.yaw - state.yaw);
    state.yaw += approach(0, turn, a.attack ? 35 : 18);
    const moving = !a.dead && !a.knock && !a.stun && !a.wind && !a.dash && a.move;
    const speed = moving ? min(8, dist / max(dt, 0.001)) : 0;
    state.stride = approach(state.stride, min(1, speed * 0.214), 16);
    state.dash = approach(state.dash, a.dash ? 1 : 0, a.dash ? 29 : 18);
    state.lean = approach(state.lean, moving ? max(-0.32, min(0.32, turn * 0.48)) : 0, 8);
    if (speed > 0.05) {
      const desired = angle(atan2(dx, dz) - state.yaw);
      state.moveAngle = approach(state.moveAngle, max(-0.94, min(0.94, desired)), 15);
    } else state.moveAngle = approach(state.moveAngle, 0, 12);
    // Distance drives the planted portion of the stride. At a sprint the
    // gap between plants increases; at rest the legs blend to a split stance.
    state.phase += dt * min(19, (speed * tau) / (size * (1.31 + 0.17 * speed)));
    state.x = a.x;
    state.z = a.z;
    state.t = t;
    const stride = state.stride,
      dash = state.dash,
      phase = state.phase;
    const breathe = sin(t * 2.71 + offset),
      step = sin(phase);
    const hit = a.hit || 0,
      death = smooth(a.dead || 0);
    const attack = clamp(a.attack || 0);
    const burst = sin(PI * (a.burst || 0));
    const stepId = hero ? a.attackStep : 1;
    const spin = stepId === 3 ? 1 : 0,
      reverse = stepId === 2 ? -1 : 1;
    const strike = sin(PI * attack) * (1 - dash) * (1 - burst);
    const wind = friend ? 0 : sin(PI * min(0.5, attack)) * clamp((0.57 - attack) * 14);
    const impact = friend ? strike : sin(PI * clamp((attack - 0.43) * 1.8));
    const swing = sin(tau * attack) * strike;
    const roll = spin ? tau * smooth(attack) : 0;
    const baseScale = (1 - 0.29 * death) * size;
    const yaw = state.yaw + roll;
    transform(root, a.x, a.y || 0, a.z, 0, yaw, 0, baseScale * width, baseScale, baseScale);
    const footfall = cos(phase * 2);
    const hip =
      1.09 +
      0.008 * breathe +
      0.059 * stride * footfall -
      0.18 * dash -
      0.09 * strike -
      0.164 * wind -
      0.12 * burst -
      0.31 * death;
    const pelvis = 0.105 * stride * step + 0.07 * reverse * strike;
    const sway = 0.033 * stride * sin(phase + 0.7) + 0.035 * reverse * strike;
    place(hipFrame, root, sway, hip, 0, 0, pelvis, 0.032 * stride * step);
    const pitch =
      0.047 +
      0.18 * stride +
      0.63 * dash +
      0.22 * impact -
      0.19 * wind -
      0.28 * hit -
      0.12 * burst +
      0.78 * death +
      0.014 * breathe;
    const twist = -0.228 * stride * step + reverse * (0.68 * swing + 0.34 * impact) + 0.18 * hit;
    const tilt = -state.lean + 0.059 * step * stride - 0.12 * reverse * strike + 0.14 * hit + 0.64 * death;
    place(
      b.waist,
      hipFrame,
      0,
      0,
      0,
      0.43 * pitch,
      0.43 * twist,
      0.4 * tilt,
      1,
      1,
      1 + 0.21 * stride + 0.14 * strike,
    );
    place(b.chest, hipFrame, 0, 0, 0, pitch, twist, tilt);
    place(
      b.head,
      b.chest,
      0,
      0.823,
      0.023,
      -0.72 * pitch + 0.092 + 0.02 * sin(t * 1.64 + offset),
      -0.63 * twist + 0.061 * sin(t * 1.3 + offset),
      -0.47 * tilt,
    );
    if (b.queue)
      place(
        b.queue,
        b.head,
        0,
        0.369,
        -0.149,
        0.11 * sin(t * 5.4) + 0.43 * stride + 0.4 * dash,
        0.19 * sin(t * 4.2) - 0.3 * twist,
        0.2 * sin(t * 3.8),
      );
    if (b.crown)
      place(b.crown, b.head, 0, 0.289, -0.168, 0.07 * sin(t * 6.2) - 0.16 * stride, 0, 0.046 * step);
    if (b.plumes)
      place(
        b.plumes,
        b.chest,
        0,
        0.649,
        -0.159,
        0.19 + 0.33 * stride + 0.16 * dash + 0.046 * sin(t * 5.6),
        -0.55 * twist,
        0.091 * step,
      );

    for (const s of sides) {
      const leg = b['thigh' + s],
        shin = b['calf' + s],
        foot = b['foot' + s];
      const arm = b['arm' + s],
        hand = b['hand' + s];
      const pass = max(0, s * cos(phase)) * stride;
      const reach =
        s * ((0.094 + 0.371 * stride) * step * stride + 0.139 * (1 - stride) + 0.23 * dash + 0.134 * strike);
      const lift = 0.126 + 0.289 * pass + 0.138 * dash + 0.028 * strike;
      const height = hip - lift;
      // Two-link inverse kinematics. The sole is independent of the shin
      // rotation so the planted boot remains parallel to the paving.
      const len = min(1.03, hypot(height, reach));
      const bend = Math.acos(clamp((len * len + 0.525 * 0.525 - 0.505 * 0.505) / (2 * 0.525 * len)));
      const lower = Math.acos(clamp((len * len + 0.505 * 0.505 - 0.525 * 0.525) / (2 * 0.505 * len)));
      const side = s * (0.136 + 0.036 * (1 - stride) + 0.067 * strike + 0.059 * wind);
      const dir = state.moveAngle - pelvis;
      place(leg, hipFrame, side, 0, 0, -atan2(reach, height) - bend, dir, 0.055 * s);
      place(shin, leg, 0, -0.525, 0, bend + lower);
      const end = local.makeTranslation(0, -0.505, 0);
      foot.multiplyMatrices(shin, end);
      const px = foot.elements[12],
        pz = foot.elements[14];
      transform(
        foot,
        px,
        (a.y || 0) + lift * baseScale,
        pz,
        0.49 * pass + 0.23 * dash,
        yaw + state.moveAngle + 0.115 * s,
        0,
        baseScale,
      );

      const lead = s === reverse;
      const drive = (lead || spin ? 1 : 0.26) * impact;
      const windup = (heavy ? 1 : lead ? 1 : 0.34) * wind;
      const running = 0.852 * s * step * stride * (1 - strike) * (1 - dash);
      const guard = friend ? -0.076 : -0.057;
      const armPitch =
        guard +
        running +
        0.89 * dash -
        1.72 * drive -
        2.48 * windup -
        0.58 * burst +
        0.063 * breathe -
        0.22 * hit;
      const armYaw = s * (0.42 * drive - 0.18 + 0.26 * windup);
      const open =
        0.212 +
        0.06 * stride +
        0.31 * dash +
        0.46 * strike +
        0.59 * windup +
        0.93 * spin * strike +
        1.08 * burst;
      place(arm, b.chest, s * 0.324, 0.566, 0.003, armPitch, armYaw, s * open);
      place(
        hand,
        arm,
        0,
        -0.37,
        0,
        -0.79 - 0.4 * stride + 0.53 * drive + 0.4 * dash - 0.64 * windup - 0.23 * burst,
        -s * 0.174,
        -s * 0.12,
      );
    }
    if (b.cloth0) {
      let x = 0.008,
        y = 0.724,
        z = greek ? -0.191 : -0.181;
      const count = greek ? 6 : 8;
      for (let i = 0; i <= count; i++) {
        const k = i / count,
          time = t * (6.2 + stride * 2.5) - i * 0.67 + offset;
        const wave = sin(time);
        const clothPitch = greek
          ? 0.42 - 0.22 * k + stride * 0.46 + dash * 0.44 + 0.101 * wave + 0.28 * strike
          : -0.65 + 0.32 * k + 0.16 * wave + 0.46 * stride + 0.51 * dash + 0.16 * strike;
        const turn = -0.52 * twist - 0.57 * state.lean + (greek ? 0.08 : -0.24 + 0.32 * sin(time * 0.48));
        const flutter = greek ? 0.067 * wave : 0.27 * cos(time * 0.7);
        place(b['cloth' + i], b.chest, x, y, z, clothPitch, turn, flutter);
        const m = local.elements,
          col = greek ? 4 : 8,
          len = greek ? 0.21 : 0.196;
        x -= m[col] * len;
        y -= m[col + 1] * len;
        z -= m[col + 2] * len;
      }
    }
    if (b.halo) place(b.halo, b.chest, 0, 0.936, -0.338, -0.2, 0, t * 0.22, 1 + 0.04 * breathe + 0.16 * wind);
    if (b.tail0) {
      let x = 0,
        y = 0.1,
        z = -0.171;
      for (let i = 0; i < 9; i++) {
        place(
          b['tail' + i],
          b.chest,
          x,
          y,
          z,
          0.67 + i * 0.31 + 0.11 * sin(t * 5 - i * 0.43),
          0.51 * sin(t * 3.7 - i * 0.29) - 0.31 * twist,
        );
        const m = local.elements;
        x -= m[4] * 0.172;
        y -= m[5] * 0.172;
        z -= m[6] * 0.172;
      }
    }
    transform(local, a.x, 0.023, a.z, -PI * 0.5, 0, yaw, 1.57 * size * width, 1.11 * size, 1);
    contact.setMatrixAt(contact.count++, local);
  }
  return function drawActors(actors, time) {
    contact.count = 0;
    for (const a of actors) {
      const m = models.get(a.kind);
      if (!m || a.dead >= 1 || m.count >= m.rigs.length) continue;
      const slot = m.count++;
      pose(m, m.rigs[slot], a, time);
      m.flashes[slot] = 0.72 * (a.hit || 0) + 0.036 * (a.dash ? 1 : 0);
    }
    contact.instanceMatrix.needsUpdate = true;
    for (const model of models.values()) model.apply();
  };
}
