import { troops, champion } from './actor-soldiers.js';
import { variants } from './variants.js';
import { outfit } from './actor-costume.js';
import { relics } from './actor-props.js';
import { choreography } from './actor-motion.js';
import { follow, respond } from './actor-action.js';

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
  const cast = variants[id];
  for (const k of ['hero', 'ally'])
    models.set(k, cast ? champion(scene, k, id, cast[k]) : outfit(scene, k, biome, id));
  for (const k of ['soldier', 'guard', 'officer', 'runner', 'boss']) models.set(k, troops(scene, k, id));
  const props = relics(T, scene, models, id);
  const body = choreography(T, id);
  for (const model of models.values()) for (const rig of model.rigs) rig.relic = new T.Matrix4();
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
  function rollBody(b, a, yaw, progress, hip, size, curl, tip) {
    const forward = 0.26 * size * curl;
    const x = a.x + forward * sin(yaw),
      y = (a.y || 0) + hip * size,
      z = a.z + forward * cos(yaw);
    const turn = tau * (0.36 * progress + 0.64 * smooth(progress));
    // A diagonal tuck brings the leading shoulder under the body.
    transform(tumble, x, y, z, turn, yaw, -0.17 * curl * cos(PI * progress));
    tumble.multiply(pivot.makeRotationY(-yaw));
    tumble.multiply(pivot.makeTranslation(-x, -y, -z));
    const joints = Object.values(b);
    for (const matrix of joints) matrix.premultiply(tumble);
    function bottom(bone, h, d, r) {
      const e = bone.elements;
      return e[13] + e[5] * h + e[9] * d - r * size;
    }
    // A low interrupted gesture is still blending out on the first
    // frames. Include the transformed tip in the contact envelope.
    const edge = b.relic.elements;
    let floor = min(
      edge[13] + edge[1] * tip.x + edge[5] * tip.y + edge[9] * tip.z - 0.014 * size,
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
    const { size, width, friend, kind, greek } = model;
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
        lag: 0,
        hem: 0,
        push: 0,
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
    respond(a, model, state, dt);
    state.push = approach(state.push, min(1, speed / 7.8) - state.stride, 12);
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
    const tuck = sin(tau * roll);
    const airborne = state.air * (1 - dash);
    const land = state.land;
    const travel = state.travel * (1 - dash) * (1 - airborne);
    const stride = state.stride * (1 - dash) * (1 - airborne),
      phase = state.phase;
    const breathe = sin(t * 2.71 + offset),
      step = sin(phase);
    const hit = max(0, state.reel),
      death = smooth(a.dead || 0),
      burst = sin(PI * (a.burst || 0)),
      counter = sin(PI * clamp(a.counter || 0));
    const issuing = officer && a.ordering && a.wind > 0;
    const cast = issuing ? 1 - clamp(a.wind / (a.duration || 1)) : 0;
    const cue = issuing ? smooth(clamp(0.13 + cast * 1.84)) : 0;
    state.order = dt ? approach(state.order, cue, 24) : cue;
    const command = state.order;
    const clip = body.keys(a, model, stride, step, breathe, dash, command, gather, defiance, state, dt);
    const strike = clip.weight;
    model.expression[model.count - 1] = max(strike, hit, command, defiance);
    const attack = clip.progress;
    const wind = friend || issuing ? 0 : sin(PI * min(0.5, attack)) * clamp((0.57 - attack) * 14);
    const heightVar = hero || boss ? 1 : 1 + (hero || kind === 'ally' ? 0.03 : 0.066) * sin(offset * 2.972);
    const baseScale = size * heightVar;
    const yaw = state.yaw + tau * clip.spin;
    transform(
      root,
      a.x,
      a.y || 0,
      a.z,
      0,
      yaw,
      0,
      baseScale * width * (model.human && !boss ? 1 + 0.1 * cos(offset * 3.1) : 1),
      baseScale,
      baseScale,
    );
    const footfall = cos(phase * 2);
    const sideHit = state.reel * state.side;
    const backHit = state.reel * state.back;
    const falter = state.fatigue * (1 - airborne) * (1 - death);
    const rest = (1 - stride) * (1 - strike) * (1 - dash) * (1 - command) * (1 - wind);
    const driving = cos(state.moveAngle),
      strafe = sin(state.moveAngle);
    const push = state.push * (1 - dash) * (1 - strike);
    // Centre of mass leads on acceleration, rocks over the planted ankle,
    // and sinks deliberately on impact and recovery. A collapse keeps the
    // actor at full size and transfers weight towards the incoming impulse.
    const give = state.yield;
    const collapse = smooth(clamp((death - 0.04) / 0.91));
    const hip =
      (1 - death) *
        max(
          0.534,
          1.09 +
            0.013 * breathe -
            0.037 * counter -
            (0.074 + 0.06 * footfall) * stride -
            0.283 * dash -
            0.066 * wind -
            0.072 * burst +
            clip.hip -
            0.106 * give -
            0.314 * falter -
            0.194 * land -
            0.291 * gather +
            0.037 * defiance,
        ) +
      0.293 * death;
    const pelvis = 0.145 * stride * step * driving + 0.39 * clip.twist + 0.118 * sideHit;
    const sway =
      clip.side +
      0.014 * rest * cos(offset) +
      0.052 * stride * sin(phase + 0.72) +
      0.037 * clip.twist +
      state.side * (0.126 * give + 0.29 * collapse) -
      0.069 * dash +
      0.093 * falter;
    const advance =
      clip.advance +
      0.054 * push +
      0.048 * stride +
      state.back * (0.157 * give + 0.47 * collapse) +
      0.032 * land;
    place(hipFrame, root, sway, hip, advance, 0, pelvis);
    const pitch =
      (0.047 +
        (hero ? 0.25 : -0.65) * airborne +
        0.18 * state.descent +
        (runner ? 0.36 : 0.231) * stride * (0.44 + 0.56 * driving) +
        0.215 * push -
        0.12 * command +
        1.043 * dash +
        0.13 * tuck +
        0.107 * counter +
        clip.pitch -
        0.05 * wind +
        0.542 * backHit -
        0.12 * burst +
        0.618 * falter +
        0.25 * land +
        0.014 * breathe +
        0.612 * gather -
        0.19 * defiance) *
        (1 - death) +
      1.54 * state.back * death;
    const twist =
      ((0.114 + 0.04 * sin(offset)) * rest -
        0.303 * stride * step * driving +
        0.71 * clip.twist +
        0.36 * sideHit -
        0.089 * counter +
        0.239 * dash -
        0.196 * falter -
        0.13 * strafe * stride) *
      (1 - death);
    const tilt =
      (-state.lean +
        0.062 * step * stride +
        clip.lean -
        0.578 * sideHit -
        0.163 * counter -
        0.244 * strafe * stride +
        0.258 * tuck -
        0.214 * land) *
        (1 - death) -
      1.48 * state.side * death;
    follow(state, yaw, twist, pitch, dt);
    place(
      b.waist,
      hipFrame,
      0,
      0,
      0,
      0.43 * pitch,
      0.43 * twist,
      0.4 * tilt + 0.05 * stride * step,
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
      (-0.72 + 0.64 * death) * pitch +
        1.24 * dash +
        0.312 * gather -
        0.148 * defiance +
        0.148 * falter +
        0.268 * state.back * state.snap +
        0.112 * land +
        0.092 +
        0.02 * sin(t * 1.64 + offset),
      -0.64 * twist -
        0.34 * pelvis +
        0.061 * sin(t * 1.3 + offset) +
        max(-0.31, min(0.31, turn * 0.61)) -
        0.169 * state.side * state.snap,
      (-0.47 + 0.42 * death) * tilt - 0.133 * state.side * state.snap,
      model.human ? 1 + 0.049 * sin(offset * 2.03) : 1,
      model.human ? 1 + 0.047 * cos(offset * 1.51) : 1,
      1,
    );
    if (b.whiskers) {
      const growth = cos(offset * 1.93) > 0.03 || officer || boss || kind === 'guard' ? 1 : 0.01;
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
        0.069 * sin(t * 4 + offset) + 0.17 * stride - 0.24 * pitch + state.lag,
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
        0.11 * sin(t * 5.4) + 0.43 * stride + 0.4 * dash + 0.8 * state.lag,
        0.19 * sin(t * 4.2) - 0.3 * twist - state.drape,
        0.2 * sin(t * 3.8) + 0.48 * state.hem,
      );
    if (b.crown)
      place(
        b.crown,
        b.head,
        0,
        0.289,
        -0.168,
        0.07 * sin(t * 6.2) - 0.16 * stride + state.lag,
        0,
        0.046 * step - 0.19 * state.drape,
      );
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

    body.prepare(root, b);
    const strideMix = 1 - 0.47 * strike;
    const footSpread = 0.187 + (boss ? 0.102 : model.heavy ? 0.142 : 0.083) * (1 - stride) + clip.widen;
    const stanceDepth = (0.18 + 0.034 * sin(offset * 2.3) + clip.stance) * (1 - travel);
    const swivel = sin(tau * clip.spin);
    const pelvisSin = sin(pelvis),
      pelvisCos = cos(pelvis);
    const facing = (0.47 * strafe + 0.153 * step * driving) * stride;

    for (const s of sides) {
      const leg = b['thigh' + s],
        shin = b['calf' + s],
        foot = b['foot' + s];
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
      const front = s > 0;
      const pivotLift = clip.pivot * (0.5 + 0.5 * s * swivel);
      const flight = airborne * (front ? 0.436 - 0.15 * state.descent : 0.258 + 0.21 * state.descent);
      const rear = front ? 0 : clip.heel + 0.13 * falter;
      const lift =
        0.126 +
        flight +
        0.235 * pivotLift +
        rear +
        pass * (0.126 + 0.236 * stride) * (0.97 + 0.34 * cos(PI * u)) * strideMix +
        (0.346 + s * 0.121 * tuck) * dash +
        (front ? 0.146 * clip.lift : 0.075 * give);
      const height = hip - lift;
      const side = s * (model.heavy ? 0.166 : 0.148);
      // Locate the ankle in heading space so the pelvis can move and
      // rotate independently. During lateral and backward movement only
      // the path of travel changes. Knees continue to face forwards.
      const slide = travel * free * strideMix;
      let x =
        s * (footSpread - 0.117 * clip.pivot - 0.057 * dash) +
        slide * strafe +
        0.145 * give * state.side -
        0.23 * state.side * death;
      let z =
        (s * stanceDepth + (front ? clip.step : rear * 0.54)) * (1 - 0.76 * clip.pivot) * (1 - dash) +
        slide * driving +
        (0.144 + s * 0.19) * dash +
        airborne * (front ? 0.311 : -0.381) +
        (front ? 0 : 0.18 * give * state.back - 0.27 * falter) -
        0.365 * state.back * death;
      const plant = state.feet[front ? 1 : 0];
      const support =
        !airborne &&
        contact &&
        speed > 0.48 &&
        travel > 0.67 &&
        !a.attack &&
        !a.rush &&
        !a.skill &&
        !a.burst &&
        !a.dash &&
        !a.dead;
      const turnout = s * (0.105 + (front ? 0.068 : 0.363) * (1 - stride));
      const footAngle = facing + turnout + 0.39 * swivel * clip.pivot;
      let footYaw = yaw + footAngle;
      if (support) {
        const m = root.elements;
        if (plant.active) {
          const dx = plant.x - m[12],
            dz = plant.z - m[14];
          const det = m[0] * m[10] - m[8] * m[2];
          const localX = (m[10] * dx - m[8] * dz) / det;
          const localZ = (m[0] * dz - m[2] * dx) / det;
          if (
            Math.abs(localX - x) < 0.155 &&
            Math.abs(localZ - z) < 0.17 &&
            Math.abs(angle(plant.yaw - footYaw)) < 0.64
          ) {
            x = localX;
            z = localZ;
            footYaw = plant.yaw;
          }
        }
        plant.x = m[12] + m[0] * x + m[8] * z;
        plant.z = m[14] + m[2] * x + m[10] * z;
        plant.yaw = footYaw;
      }
      plant.active = support;
      const heading = footAngle * 0.7 + s * (0.093 + 0.19 * strike + 0.37 * death);
      const headingSin = sin(heading),
        headingCos = cos(heading);
      const dir = heading - pelvis;
      const across = x - sway - pelvisCos * side;
      const along = z - advance + pelvisSin * side;
      const lateral = across * headingCos - along * headingSin;
      const reach = along * headingCos + across * headingSin;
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
            reach * sin(dir) + lateral * cos(dir),
            1.03 - height,
            reach * cos(dir) - lateral * sin(dir),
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
        pass * (0.42 + 0.67 * cos(PI * u)) +
          0.46 * dash +
          0.42 * airborne +
          0.27 * pivotLift +
          2.41 * rear -
          0.74 * death +
          (front ? 0.21 * clip.lift * cos(PI * attack) : 0),
        footYaw,
        0,
        baseScale,
      );

      if (hero && onFootfall) {
        // Detect the phase crossing even when a slow frame misses the
        // brief contact interval at full sprint.
        if (
          cycle < plant.lastCycle &&
          moving &&
          !airborne &&
          speed > 0.8 &&
          !a.attack &&
          !a.skill &&
          !a.burst
        ) {
          onFootfall({ type: 'stride', x: px, z: pz, yaw: a.yaw, side: s });
        }
        plant.lastCycle = cycle;
      }

      body.arm(root, b, s, model, hip, hit, death, dash, command);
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
        const drag = (1 - k) * state.drape + k * state.hem;
        const turn =
          -0.52 * twist -
          0.57 * state.lean -
          drag * (0.51 + k * 0.51) +
          (full ? 0.08 : -0.24 + 0.32 * sin(time * 0.48));
        const flutter = full ? 0.067 * wave : 0.27 * cos(time * 0.7);
        place(
          b['cloth' + i],
          b.chest,
          x,
          y,
          z,
          clothPitch + 0.207 * airborne + 0.76 * state.lag * k - 0.43 * pitch * k,
          turn,
          flutter + (full ? -0.31 * drag * k : 0),
        );
        const m = local.elements,
          col = full ? 4 : 8,
          len = model.capeLength ?? (full ? 0.21 : runner ? 0.243 : 0.196);
        x -= m[col] * len;
        y -= m[col + 1] * len;
        z -= m[col + 2] * len;
      }
    }
    if (roll > 0 && roll < 1) rollBody(b, a, yaw, roll, hip, baseScale, dash, model.relicTip);
    props.place(model, a, b.relic, b.shield);
    transform(
      local,
      hipFrame.elements[12],
      0.023,
      hipFrame.elements[14],
      -PI * 0.5,
      0,
      yaw,
      (1.57 - 0.37 * airborne) * size * width,
      (1.11 + 0.57 * strike + 0.88 * death) * size,
      1,
    );
    contact.setMatrixAt(contact.count++, local);
  }
  function drawActors(actors, time) {
    props.begin(time);
    contact.count = 0;
    for (const a of actors) {
      const variant =
        a.kind === 'soldier' && (a.role === 'runner' || a.role === 'officer') ? models.get(a.role) : null;
      const m = variant && variant.count < variant.rigs.length ? variant : models.get(a.kind);
      if (!m || a.dead >= 1 || m.count >= m.rigs.length) continue;
      const slot = m.count++;
      pose(m, m.rigs[slot], a, time);
      m.tone[slot] = m.human ? 0.212 * sin((a.phase || 0) * 2.381) : 0;
      m.flashes[slot] = 0.32 * (a.hit || 0) ** 1.6 + 0.036 * (a.dash ? 1 : 0) - 0.154 * (a.counter || 0);
    }
    contact.instanceMatrix.needsUpdate = true;
    for (const model of models.values()) model.apply();
    props.end();
  }
  drawActors.relic = props.get;
  return drawActors;
}
