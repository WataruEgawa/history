import { troops } from './actor-soldiers.js';
import { outfit } from './actor-costume.js';

const { min, max, cos, sin, PI, atan2, hypot } = Math;
const tau = PI * 2;
const smooth = (x) => x * x * (3 - 2 * x);
const clamp = (x) => min(1, max(0, x));
const angle = (x) => atan2(sin(x), cos(x));
const sides = [-1, 1];

// X is lateral and local +Z faces forward. Joint matrices are maintained
// outside the scene graph so updating one crowd uses a single traversal.
const originals = { kyoto: 'jp-honnoji', marathon: 'gr-marathon', tenochtitlan: 'mx-fall' };
export function makeActors(T, scene, biome = 'kyoto', id = originals[biome], onFootfall) {
  const models = new Map();
  for (const k of ['hero', 'ally', 'boss']) models.set(k, outfit(scene, k, biome, id));
  for (const k of ['soldier', 'guard', 'officer', 'runner']) models.set(k, troops(scene, k, id));
  const position = new T.Vector3(),
    scale = new T.Vector3(),
    rotation = new T.Quaternion(),
    euler = new T.Euler(0, 0, 0, 'YXZ');
  const root = new T.Matrix4(),
    local = new T.Matrix4(),
    hipFrame = new T.Matrix4(),
    pivot = new T.Matrix4(),
    tumble = new T.Matrix4();
  function transform(matrix, x, y, z, rx = 0, ry = 0, rz = 0, w = 1, h = w, d = w) {
    rotation.setFromEuler(euler.set(rx, ry, rz));
    return matrix.compose(position.set(x, y, z), rotation, scale.set(w, h, d));
  }
  function place(m, parent, ...args) {
    m.multiplyMatrices(parent, transform(local, ...args));
  }

  // The forward roll rotates the entire articulated pose about a point in
  // front of the pelvis. Contact moves from the soles to the shoulders and
  // back to the soles, using the joints after tucking, including both arms.
  function rollBody(b, a, yaw, progress, hip, size, curl) {
    const forward = 0.26 * size * curl;
    const x = a.x + forward * sin(yaw),
      y = (a.y || 0) + hip * size,
      z = a.z + forward * cos(yaw);
    const turn = tau * (0.52 * progress + 0.48 * smooth(progress));
    transform(tumble, x, y, z, turn, yaw);
    tumble.multiply(pivot.makeRotationY(-yaw));
    tumble.multiply(pivot.makeTranslation(-x, -y, -z));
    const joints = Object.values(b);
    for (const matrix of joints) matrix.premultiply(tumble);
    function bottom(bone, h, d, r) {
      const e = bone.elements;
      return e[13] + e[5] * h + e[9] * d - r * size;
    }
    let floor = min(
      bottom(b.waist, 0, 0, 0.211),
      bottom(b.chest, 0.527, 0, 0.196),
      bottom(b.head, 0.211, 0, 0.18),
    );
    for (const side of sides) {
      floor = min(
        floor,
        bottom(b['arm' + side], 0, 0, 0.129),
        bottom(b['hand' + side], -0.426, 0, 0.083),
        bottom(b['calf' + side], 0, 0, 0.115),
        bottom(b['foot' + side], 0, 0.105, 0.125),
      );
    }
    const rise = (a.y || 0) + 0.104 * curl * size - floor;
    for (const m of joints) m.elements[13] += rise;
    // The trailing cloth can brush the surface but cannot pass through it.
    for (let i = 0; b['cloth' + i]; i++) {
      const m = b['cloth' + i].elements;
      m[13] = max(m[13], 0.051 + 0.083 * Math.abs(m[1]));
    }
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
      boss = kind === 'boss',
      officer = kind === 'officer',
      runner = kind === 'runner';
    const offset = a.phase ?? 0;
    const entering = boss ? clamp(a.entrance ?? 1) : 1;
    const gather = 1 - smooth(clamp(entering * 2.54));
    const defiance = sin(PI * smooth(clamp((entering - 0.19) / 0.81)));
    if (!motion.has(a))
      motion.set(a, {
        x: a.x,
        z: a.z,
        yaw: a.yaw,
        t,
        phase: offset,
        stride: 0,
        travel: 0,
        reel: 0,
        order: 0,
        fatigue: 0,
        drape: 0,
        feet: [{}, {}],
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
    if (a.dash) state.yaw = a.dashYaw ?? a.yaw;
    const moving = !a.dead && !a.knock && !a.stun && !a.wind && !a.dash && a.move;
    const speed = moving ? min(10.5, dist / max(dt, 0.001)) : 0;
    state.stride = approach(state.stride, min(1, speed * 0.214), 16);
    state.travel = approach(state.travel, min(1, speed / 0.86), 21);
    state.reel = approach(state.reel, a.hit || 0, a.hit > state.reel ? 49 : 10);
    state.fatigue = approach(state.fatigue, boss && a.broken ? clamp(a.broken * 4) : 0, 17);
    state.drape = approach(state.drape, max(-0.58, min(0.58, turn * 0.73)), 9);
    state.lean = approach(state.lean, moving ? max(-0.32, min(0.32, turn * 0.48)) : 0, 8);
    if (speed > 0.05) {
      const desired = angle(atan2(dx, dz) - state.yaw);
      state.moveAngle = angle(state.moveAngle + approach(0, angle(desired - state.moveAngle), 18));
    } else state.moveAngle = approach(state.moveAngle, 0, 12);
    // Distance drives the planted portion of the stride. At a sprint the
    // gap between plants increases; at rest the legs blend to a split stance.
    const length = max(0.39, (1.19 + 0.19 * speed) * min(1, speed / 1.68), speed * 0.293);
    state.phase += (dt * (speed * tau)) / (size * length);
    state.x = a.x;
    state.z = a.z;
    state.t = t;
    const roll = a.dash ? clamp(a.roll || 0) : 0;
    const dash = Math.pow(sin(PI * roll), 0.69);
    const travel = state.travel * (1 - dash);
    const stride = state.stride * (1 - dash),
      phase = state.phase;
    const breathe = sin(t * 2.71 + offset),
      step = sin(phase);
    const hit = state.reel,
      death = smooth(a.dead || 0);
    const attack = clamp(a.attack || 0);
    const burst = sin(PI * (a.burst || 0));
    const stepId = friend ? a.attackStep : 1;
    const counter = sin(PI * clamp(a.counter || 0));
    const spin = stepId === 3 && !a.counter ? 1 : 0,
      reverse = stepId === 2 ? -1 : 1;
    const issuing = officer && a.ordering && a.wind > 0;
    const strike = issuing ? 0 : sin(PI * attack) * (1 - dash) * (1 - burst) * (1 - 0.63 * counter);
    const cast = issuing ? 1 - clamp(a.wind / (a.duration || 1)) : 0;
    const cue = issuing ? smooth(clamp(0.13 + cast * 1.84)) : 0;
    state.order = dt ? approach(state.order, cue, 24) : cue;
    const command = state.order;
    const wind = friend || issuing ? 0 : sin(PI * min(0.5, attack)) * clamp((0.57 - attack) * 14);
    const impact = issuing ? 0 : friend ? strike : sin(PI * clamp((attack - 0.43) * 1.8));
    const swing = sin(tau * attack) * strike;
    const heightVar = hero || boss ? 1 : 1 + 0.041 * sin(offset * 2.972);
    const baseScale = (1 - 0.29 * death) * size * heightVar;
    const yaw = state.yaw + (spin ? tau * smooth(attack) : 0);
    transform(
      root,
      a.x,
      a.y || 0,
      a.z,
      0,
      yaw,
      0,
      baseScale * width * (model.human ? 1 + 0.063 * cos(offset * 3.1) : 1),
      baseScale,
      baseScale,
    );
    const footfall = cos(phase * 2);
    const sideHit = hit * sin((a.dir ?? state.yaw + PI) - state.yaw);
    const backHit = hit * cos((a.dir ?? state.yaw + PI) - state.yaw);
    const falter = state.fatigue;
    const rest = (1 - stride) * (1 - strike) * (1 - dash) * (1 - command) * (1 - wind);
    const hip =
      1.09 +
      0.008 * breathe -
      0.097 * counter -
      (0.061 + 0.046 * footfall) * stride -
      0.274 * dash -
      0.09 * strike -
      0.164 * wind -
      0.12 * burst -
      0.356 * death -
      0.175 * falter -
      0.291 * gather +
      0.037 * defiance;
    const pelvis = 0.105 * stride * step + 0.07 * reverse * strike;
    const sway = 0.021 * rest * cos(offset) + 0.033 * stride * sin(phase + 0.7) + 0.035 * reverse * strike;
    place(hipFrame, root, sway, hip, 0, 0, pelvis, 0.032 * stride * step);
    const pitch =
      0.047 +
      (runner ? 0.38 : 0.18) * stride -
      0.12 * command +
      0.994 * dash +
      0.288 * counter +
      0.22 * impact -
      0.19 * wind +
      0.286 * backHit -
      0.12 * burst +
      0.855 * death +
      0.493 * falter +
      0.014 * breathe +
      0.612 * gather -
      0.19 * defiance;
    const twist =
      (0.114 + 0.04 * sin(offset)) * rest -
      0.228 * stride * step +
      reverse * (0.68 * swing + 0.34 * impact) +
      0.214 * sideHit -
      0.61 * counter;
    const tilt =
      -state.lean +
      0.059 * step * stride -
      0.12 * reverse * strike -
      0.263 * sideHit +
      0.56 * death -
      0.163 * counter;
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
      model.human ? 0.799 : 0.816,
      0.023,
      -0.72 * pitch +
        1.24 * dash +
        0.312 * gather -
        0.148 * defiance +
        0.148 * falter +
        0.161 * backHit +
        0.092 +
        0.02 * sin(t * 1.64 + offset),
      -0.63 * twist + 0.061 * sin(t * 1.3 + offset),
      -0.47 * tilt,
      model.human ? 1 + 0.049 * sin(offset * 2.03) : 1,
      model.human ? 1 + 0.047 * cos(offset * 1.51) : 1,
      1,
    );
    if (b.whiskers) {
      const growth = cos(offset * 1.93) > 0.03 || officer || kind === 'guard' ? 1 : 0.01;
      place(b.whiskers, b.head, 0, 0, 0, 0, 0, 0, growth, growth, growth);
    }
    if (b.eyes) {
      const blink = (t + offset) % (3.35 + 0.24 * sin(offset));
      const open = 1 - 0.956 * max(sin(PI * clamp(blink / 0.134)), 0.74 * hit, death);
      place(b.eyes, b.head, 0, 0.141 * (1 - open), 0, 0, 0, 0, 1, open, 1);
    }
    if (b.locks)
      place(
        b.locks,
        b.head,
        0,
        0.198,
        -0.015,
        0.069 * sin(t * 4 + offset) + 0.17 * stride - 0.24 * pitch,
        -0.23 * twist + 0.4 * state.drape,
        0.037 * step + 0.13 * tilt,
      );
    if (b.queue)
      place(
        b.queue,
        b.head,
        0,
        0.369,
        -0.149,
        0.11 * sin(t * 5.4) + 0.43 * stride + 0.4 * dash,
        0.19 * sin(t * 4.2) - 0.3 * twist - state.drape,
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
      if (b['wing' + s]) {
        const beat =
          0.153 * sin(3.7 * t + offset) + 0.25 * wind - 0.24 * impact + 0.47 * defiance - 0.44 * gather;
        place(
          b['wing' + s],
          b.chest,
          s * 0.191,
          0.722,
          -0.2,
          0.026 * sin(t * 4.1),
          s * (0.31 + 0.42 * beat),
          s * beat,
        );
      }
      const leg = b['thigh' + s],
        shin = b['calf' + s],
        foot = b['foot' + s];
      const arm = b['arm' + s],
        hand = b['hand' + s];
      // Each ankle has a support interval and a smooth return arc. During
      // support, lock the planted position in world space, transforming it
      // back to the hip plane as the body moves over it. Break the lock for
      // sudden turns and lunges to keep the leg within reach.
      const stance = 0.478 - 0.174 * stride;
      const cycle = (phase / tau + (s < 0 ? 0.5 : 0) + 0.5 + 0.5 * stance) % 1;
      const u = clamp((cycle - stance) / (1 - stance));
      const pass = sin(PI * u) * stride;
      const contact = cycle < stance;
      const half = length * 0.5 * stance;
      const free = contact
        ? half - cycle * length
        : half * (2 * smooth(u) - 1) - 0.42 * length * (1 - stance) * u * (1 - u) * (1 - 2 * u);
      let reach =
        travel * free +
        s * (0.139 * (1 - travel) * (1 - dash) + 0.151 * strike + 0.271 * counter) +
        0.142 * dash;
      const lift =
        0.126 + pass * (0.11 + 0.197 * stride) * (0.97 + 0.19 * cos(PI * u)) + 0.37 * dash + 0.021 * strike;
      const height = hip - lift;
      const side = s * (0.136 + 0.036 * (1 - stride) + 0.047 * strike + 0.059 * wind);
      let lateral = s * (0.051 * (1 - stride) + 0.023 * stride + 0.032 * strike);
      const dir = state.moveAngle * (1 - dash) - pelvis;
      const plant = state.feet[s < 0 ? 0 : 1];
      const support = contact && speed > 0.48 && travel > 0.67 && !a.attack && !a.burst && !a.dash;
      const facing = state.moveAngle * (1 - dash);
      let footYaw = yaw + facing + 0.115 * s;
      if (support) {
        // Invert the horizontal projection of the moving hip plane. Using
        // the actual frame includes pelvis tilt, lateral sway and body width.
        const m = hipFrame.elements;
        const baseX = m[12] + m[0] * side - m[4] * height;
        const baseZ = m[14] + m[2] * side - m[6] * height;
        const c = cos(dir),
          q = sin(dir);
        if (plant.active) {
          const x = plant.x - baseX,
            z = plant.z - baseZ;
          const det = m[0] * m[10] - m[8] * m[2];
          const localX = (m[10] * x - m[8] * z) / det;
          const localZ = (m[0] * z - m[2] * x) / det;
          const target = q * localX + c * localZ,
            across = c * localX - q * localZ;
          if (
            Math.abs(target - reach) < 0.165 &&
            Math.abs(across - lateral) < 0.138 &&
            Math.abs(angle(plant.yaw - footYaw)) < 0.64
          ) {
            reach = target;
            lateral = across;
            footYaw = plant.yaw;
          }
        }
        const x = q * reach + c * lateral,
          z = c * reach - q * lateral;
        plant.x = baseX + m[0] * x + m[8] * z;
        plant.z = baseZ + m[2] * x + m[10] * z;
        plant.yaw = footYaw;
      }
      plant.active = support;
      const vertical = hypot(height, lateral);
      const len = max(0.08, min(1.03, hypot(vertical, reach)));
      const bend = Math.acos(clamp((len * len + 0.525 * 0.525 - 0.505 * 0.505) / (2 * 0.525 * len)));
      const lower = Math.acos(clamp((len * len + 0.505 * 0.505 - 0.525 * 0.525) / (2 * 0.505 * len)));
      const thighPitch = -atan2(reach, vertical) - bend;
      place(leg, hipFrame, side, 0, 0, 0, dir, atan2(lateral, height));
      leg.multiply(local.makeRotationX(thighPitch));
      place(shin, leg, 0, -0.525, 0, bend + lower);
      if (b['hem' + s]) {
        // Skin the lower robe to both knees and both ankles. These are
        // displacements from the straight hanging rest pose. The center
        // pleats interpolate across the legs; the outer folds follow one.
        const bendZ = -0.525 * sin(thighPitch),
          liftY = 0.525 * (1 - cos(thighPitch));
        const widthScale = 1 + 0.07 * stride + 0.16 * dash;
        const kneeZ = bendZ * ((model.hem < 0.628 ? 0.918 : 0.65) - 0.21 * dash);
        place(
          b['hem' + s],
          hipFrame,
          kneeZ * sin(dir),
          liftY * 0.61,
          kneeZ * cos(dir),
          0,
          0,
          0,
          widthScale,
          1,
          widthScale,
        );
        if (b['ankle' + s])
          place(
            b['ankle' + s],
            hipFrame,
            reach * sin(dir),
            1.03 - height,
            reach * cos(dir),
            0,
            0,
            0,
            1,
            1,
            widthScale,
          );
      }
      const end = local.makeTranslation(0, -0.505, 0);
      foot.multiplyMatrices(shin, end);
      const px = support ? plant.x : foot.elements[12],
        pz = support ? plant.z : foot.elements[14];
      transform(
        foot,
        px,
        (a.y || 0) + lift * baseScale,
        pz,
        pass * (0.34 + 0.59 * cos(PI * u)) + 0.427 * dash,
        footYaw,
        0,
        baseScale,
      );

      if (hero && onFootfall) {
        // Detect the phase crossing even when a slow frame misses the
        // brief contact interval at full sprint.
        if (cycle < plant.lastCycle && moving && speed > 0.8 && !a.attack && !a.burst) {
          onFootfall({ type: 'stride', x: px, z: pz, yaw: a.yaw, side: s });
        }
        plant.lastCycle = cycle;
      }

      const lead = s === reverse;
      const drive = (lead || spin ? 1 : 0.26) * impact;
      const windup = issuing ? 0 : (heavy ? 1 : lead ? 1 : 0.34) * wind;
      const running = 0.852 * s * step * stride * (1 - strike) * (1 - dash);
      const guard = (friend ? -0.066 : -0.074) - rest * (0.06 + 0.102 * s + 0.049 * sin(offset * 3 + s));
      const armPitch =
        guard +
        running -
        1.05 * dash -
        (lead ? 1.59 : 0.43) * counter -
        1.72 * drive -
        2.48 * windup -
        (s === 1 ? 2.54 : 1.091) * command -
        0.58 * burst +
        0.063 * breathe -
        0.22 * hit -
        0.39 * falter -
        0.324 * gather -
        0.76 * defiance;
      const armYaw = s * (0.42 * drive - 0.18 + 0.26 * windup - 0.31 * counter - 0.22 * dash);
      const open =
        0.212 +
        0.06 * stride +
        0.021 * dash +
        (lead ? 0.126 : 0.83) * counter +
        0.46 * strike +
        0.59 * windup +
        (s === 1 ? 0.097 : 0.267) * command +
        0.93 * spin * strike +
        1.08 * burst +
        (eagle ? 1.21 : greek ? 0.84 : 0.96) * defiance;
      const breadth = boss ? 1 : heavy ? 0.948 : 0.913;
      place(
        arm,
        b.chest,
        s * (model.shoulder ?? 0.324),
        0.566,
        0.003,
        armPitch,
        armYaw,
        s * open,
        breadth,
        1,
        breadth,
      );
      place(
        hand,
        arm,
        0,
        -0.37,
        0,
        -0.73 +
          0.131 * s * rest -
          0.43 * stride +
          0.53 * drive -
          1.109 * dash +
          (lead ? 0.41 : -0.66) * counter -
          0.64 * windup -
          0.23 * burst +
          0.27 * command,
        -s * 0.174,
        -s * 0.12,
      );
      if (b['digits' + s]) {
        const curl =
          0.254 + 0.739 * max(strike, wind, dash, impact) + 0.18 * stride - 0.213 * command - 0.237 * burst;
        // Pivot about the knuckle arc in the forearm frame.
        place(b['digits' + s], hand, 0, -0.436, 0, 0, 0, -s * curl);
        b['digits' + s].multiply(local.makeTranslation(0, 0.436, 0));
      }
    }
    if (b.cloth0) {
      const full = greek || !!model.capeLength;
      let x = 0.008,
        y = 0.724,
        z = full ? -0.191 : -0.181;
      const count = full ? 6 : 8;
      for (let i = 0; i <= count; i++) {
        const k = i / count,
          time = t * (6.2 + stride * 2.5) - i * 0.67 + offset;
        const wave = sin(time);
        const clothPitch = full
          ? 0.42 - 0.22 * k + stride * 0.46 + dash * 0.44 + 0.101 * wave + 0.28 * strike
          : -0.65 + 0.32 * k + 0.16 * wave + 0.46 * stride + 0.51 * dash + 0.16 * strike;
        const turn =
          -0.52 * twist -
          0.57 * state.lean -
          state.drape * (0.51 + k * 0.37) +
          (full ? 0.08 : -0.24 + 0.32 * sin(time * 0.48));
        const flutter = full ? 0.067 * wave : 0.27 * cos(time * 0.7);
        place(b['cloth' + i], b.chest, x, y, z, clothPitch, turn, flutter);
        const m = local.elements,
          col = full ? 4 : 8,
          len = model.capeLength ?? (full ? 0.21 : runner ? 0.243 : 0.196);
        x -= m[col] * len;
        y -= m[col + 1] * len;
        z -= m[col + 2] * len;
      }
    }
    if (b.halo)
      place(
        b.halo,
        b.chest,
        0,
        0.936,
        -0.338,
        -0.2,
        0,
        t * 0.22 - 1.04 * gather,
        1 + 0.04 * breathe + 0.16 * wind - 0.471 * gather + 0.09 * defiance,
      );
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
    if (roll > 0 && roll < 1) rollBody(b, a, yaw, roll, hip, baseScale, dash);
    transform(local, a.x, 0.023, a.z, -PI * 0.5, 0, yaw, 1.57 * size * width, 1.11 * size, 1);
    contact.setMatrixAt(contact.count++, local);
  }
  return function drawActors(actors, time) {
    contact.count = 0;
    for (const a of actors) {
      const variant =
        a.kind === 'soldier' && (a.role === 'runner' || a.role === 'officer') ? models.get(a.role) : null;
      const m = variant && variant.count < variant.rigs.length ? variant : models.get(a.kind);
      if (!m || a.dead >= 1 || m.count >= m.rigs.length) continue;
      const slot = m.count++;
      pose(m, m.rigs[slot], a, time);
      m.tone[slot] = m.human ? 0.212 * sin((a.phase || 0) * 2.381) : 0;
      m.flashes[slot] = 0.72 * (a.hit || 0) + 0.036 * (a.dash ? 1 : 0) - 0.154 * (a.counter || 0);
    }
    contact.instanceMatrix.needsUpdate = true;
    for (const model of models.values()) model.apply();
  };
}
