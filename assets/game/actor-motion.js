// Pose keys in the fighter's heading frame. The first two triples are hand
// centres relative to the pelvis. Then come the relic's azimuth, elevation,
// and roll, followed by torso yaw, pitch, lean, hip offset and foot reach.
// Each clip uses different gathering, active and follow-through silhouettes.
const clips = {
  sweep: [
    [-0.97, 0.38, 0.11, 0.17, 0.43, 0.59, -1.84, 0.45, 1.17, -0.58, -0.07, 0.1, -0.055, -0.05],
    [-0.23, 0.49, 0.91, 0.74, 0.26, 0.24, -0.14, 0.06, 0.1, 0.45, 0.16, -0.11, -0.113, 0.22],
    [0.39, 0.27, 0.69, 0.81, 0.27, -0.21, 1.56, 0.02, -0.98, 1.02, 0.23, -0.24, -0.142, 0.27],
  ],
  rise: [
    [-0.73, -0.16, 0.28, 0.19, 0.44, 0.61, -1.02, -0.302, 0.26, -0.58, 0.31, 0.27, -0.215, -0.075],
    [-0.32, 0.33, 0.97, 0.59, 0.14, 0.38, -0.12, -0.18, 0.15, 0.29, 0.26, 0.06, -0.14, 0.23],
    [-0.07, 1.18, 0.51, 0.69, -0.07, 0.1, 0.44, 1.03, -0.66, 0.64, -0.18, -0.23, 0.048, 0.19],
  ],
  rush: [
    [-0.72, 0.24, 0.21, 0.11, 0.47, 0.74, -0.25, 0.12, 0.62, -0.67, 0.13, 0.19, -0.18, -0.11],
    [-0.132, 0.39, 1.21, 0.87, 0.16, -0.13, 0.012, 0.04, -0.12, 0.82, 0.45, -0.13, -0.204, 0.33],
    [-0.052, 0.26, 1.24, 0.77, 0.25, -0.29, 0.25, -0.167, -0.34, 0.96, 0.46, -0.23, -0.226, 0.31],
  ],
  spin: [
    [-0.29, 0.65, 0.61, 0.23, 0.39, 0.59, -0.29, 1.04, 0.69, -0.82, 0.15, -0.06, -0.172, -0.114],
    [-1.06, 0.39, 0.28, 0.946, 0.44, -0.12, -1.47, 0.003, 1.2, 0.21, 0.18, 0.04, -0.14, 0.057],
    [-0.96, 0.78, 0.36, 0.85, 0.2, -0.18, -1.12, 0.45, 1.06, 0.61, 0.096, 0.26, -0.008, 0.104],
  ],
  pulse: [
    [-0.34, 1.24, 0.33, 0.14, 1.03, 0.44, -0.71, 1.17, 0.39, -0.26, -0.19, 0.076, 0.035, -0.058],
    [-0.23, 0.13, 0.96, 0.097, 0.19, 0.84, -0.008, -0.374, 0.25, 0.19, 0.46, -0.09, -0.171, 0.193],
    [-0.37, -0.033, 0.89, 0.31, 0.104, 0.82, -0.12, -0.268, 0.71, 0.25, 0.61, -0.119, -0.264, 0.201],
  ],
  cast: [
    [-0.18, 0.48, 0.51, 0.17, 0.5, 0.54, -0.72, 0.84, 0.173, -0.49, 0.216, 0.18, -0.093, -0.017],
    [-0.641, 1.099, 0.51, 0.84, 0.99, 0.38, -0.69, 0.94, 0.68, -0.16, -0.235, -0.17, 0.025, 0.098],
    [-0.913, 0.83, 0.27, 0.26, 0.54, 0.986, -1.21, 0.67, 1.13, -0.591, -0.009, -0.19, -0.045, 0.109],
  ],
};
// Hand spacing, height, forward reach, azimuth and elevation at rest.
const guards = {
  hero: [-0.616, -0.032, 0.389, -0.93, 0.71],
  ally: [-0.544, 0.094, 0.46, -0.75, 0.76],
  soldier: [-0.392, 0.071, 0.43, -0.54, 0.64],
  officer: [-0.51, 0.2, 0.44, -0.39, 1.19],
  runner: [-0.553, -0.025, 0.274, -1.54, 0.05],
  guard: [-0.48, 0.163, 0.504, -0.66, 1.08],
  boss: [-0.62, 0.086, 0.375, -1.07, 0.51],
};
// The witness, companions and final apparition echo the same chapter
// motif at rest. Offset the wrist, crest angle, torso turn and split stance.
const stances = {
  'jp-honnoji': [0, 0, 0, 0, 0],
  'gr-marathon': [0.148, 0.061, 0.326, -0.14, 0.056],
  'mx-fall': [0.121, -0.098, -0.246, 0.196, 0.048],
  'tn-carthage': [0.036, 0.039, 0.174, -0.198, -0.068],
  'fr-alesia': [0.109, -0.062, -0.331, 0.067, 0.115],
  'gb-hastings': [0.169, 0.222, 0.411, -0.117, 0.013],
  'iq-mongols': [0.108, 0.194, 0.224, 0.121, -0.041],
  'jp-bunei': [0.041, -0.131, -0.092, -0.081, 0.079],
  'tr-istanbul': [0.104, 0.284, 0.455, -0.073, 0.021],
  'in-panipat': [0.068, -0.156, -0.182, 0.218, 0.068],
  'pe-cajamarca': [0.015, 0.187, 0.281, -0.224, 0.045],
  'et-adwa': [0.089, -0.053, -0.286, 0.232, 0.126],
};
const { min, max, sin, cos, sqrt } = Math;
const mix = (a, b, k) => a + (b - a) * k;
const clamp = (v) => min(1, max(0, v));
const ease = (x) => x * x * (3 - 2 * x);

// Cubic Hermite interpolation. The middle key has a shared tangent so the
// accelerating hands travel through the active frame without a visual stop.
function sample(pose, keys, progress, impact) {
  const wind = impact * (impact > 0.48 ? 0.76 : 0.49);
  const follow = impact + (1 - impact) * 0.49;
  let span = 0;
  let u;
  if (progress < wind) u = progress / wind;
  else if (progress < impact) {
    span = 1;
    u = (progress - wind) / (impact - wind);
  } else if (progress < follow) {
    span = 2;
    u = (progress - impact) / (follow - impact);
  } else {
    span = 3;
    u = (progress - follow) / (1 - follow);
  }
  const h = ease(u);
  const through =
    span === 1
      ? (u * u * (u - 1) * (impact - wind)) / (follow - wind)
      : span === 2
        ? (u * (1 - u) * (1 - u) * (follow - impact)) / (follow - wind)
        : 0;
  for (let i = 0; i < pose.length; i++) {
    const from = span === 0 ? pose[i] : keys[span - 1][i];
    const to = span === 3 ? pose[i] : keys[span][i];
    pose[i] = mix(from, to, h) + through * (keys[2][i] - keys[0][i]);
  }
}

// Keep the active key on the same beat as the simulation. Enemy winding
// and companion attacks have their own clocks, separate from the hero.
function contactTime(a, model, motion, echo) {
  if (a.counter) return 0.145 / 0.46;
  if (echo) return 0.14 / 0.6;
  if (a.skill) return motion === 'rush' ? 0.4 : 0.3;
  if (model.kind === 'ally') return 0.46;
  if (model.friend) return a.attackStep === 3 ? 0.34 : 0.27;
  return 0.55;
}

// Scratch vectors are shared by the whole crowd. Only the final joint
// matrices are retained. No keyframe arrays are allocated in the render loop.
export function choreography(T, id) {
  const q = new Float64Array(14);
  const chest = new T.Matrix4(),
    basis = new T.Matrix4(),
    rel = new T.Matrix4();
  const axis = new T.Vector3(),
    bend = new T.Vector3(),
    shoulder = new T.Vector3(),
    elbow = new T.Vector3(),
    grip = new T.Vector3(),
    x = new T.Vector3(),
    y = new T.Vector3(),
    z = new T.Vector3(),
    normal = new T.Vector3(),
    aim = new T.Vector3(),
    centre = new T.Vector3();
  const rot = new T.Euler(0, 0, 0, 'YXZ');
  const scale = new T.Vector3();
  const output = {};
  function keys(a, model, stride, step, breathe, dash, command, reel, gather, defiance, state, dt) {
    const role = model.kind;
    const still = guards[role];
    const phase = a.phase || 0;
    const variant = role === 'hero' || role === 'boss' ? 0 : sin(phase * 4.125);
    const oscillation = 0.042 * breathe + 0.08 * variant;
    const swing = step * stride;
    // Lead with the torso at speed. The lit edge stays out of the line of sight.
    q[0] = still[0] + 0.057 * swing - 0.075 * stride + 0.031 * variant;
    q[1] = still[1] + 0.036 * breathe + 0.093 * variant + 0.166 * swing + 0.111 * stride;
    q[2] = still[2] + 0.32 * swing - 0.16 * stride;
    q[3] = 0.278 + 0.053 * variant + 0.115 * stride;
    q[4] = 0.273 + 0.048 * breathe - 0.21 * swing - (model.heavy ? 0.16 : 0);
    q[5] = 0.548 - 0.374 * swing - 0.211 * stride;
    q[6] = still[3] + oscillation + 0.257 * variant - 0.399 * stride + 0.29 * swing;
    q[7] = still[4] + oscillation * 1.5 - 0.488 * stride + 0.138 * swing;
    q[8] = 0.686 + 0.079 * breathe + 0.22 * variant;
    q[9] = -0.135 + 0.13 * variant;
    q[10] = role === 'runner' ? 0.135 : 0.023;
    q[11] = -0.037 + 0.031 * variant;
    q[12] = model.heavy ? -0.068 : role === 'runner' ? -0.069 : -0.019;
    q[13] = 0.049 * variant;
    if (model.friend || role === 'boss') {
      const stance = stances[id];
      const rest = (1 - stride) * (1 - dash) * (role === 'hero' ? 1 : 0.68);
      q[1] += rest * stance[0];
      q[4] -= rest * stance[0] * 0.6;
      q[6] += rest * stance[1];
      q[7] += rest * stance[2];
      q[9] += rest * stance[3];
      q[13] += rest * stance[4];
    }
    const skill = !!a.skill;
    const counter = !!a.counter;
    const motion = counter
      ? 'rush'
      : a.burst
        ? 'cast'
        : a.motion || (a.attackStep === 3 ? 'spin' : a.attackStep === 2 ? 'rise' : 'sweep');
    const p = clamp(skill ? 1 - a.skill : a.burst ? 1 - a.burst : a.attack || 0);
    const echo = skill && id === 'jp-bunei' && motion === 'spin';
    const impact = contactTime(a, model, motion, echo);
    const progress = a.ordering ? 0 : p;
    if (progress > 0) sample(q, clips[motion] || clips.sweep, progress, impact);
    output.progress = progress;
    output.weight = sin(Math.PI * progress);
    const spin =
      progress <= impact ? (0.34 * progress) / impact : 0.34 + (0.66 * (progress - impact)) / (1 - impact);
    output.spin = motion === 'spin' ? ease(clamp((spin - 0.048) / 0.91)) : 0;
    if (echo) {
      // The second crest of the wave follows the first one after 0.24 s.
      const turn = clamp((progress - 0.032) / 0.968);
      output.spin = 2 * (0.16 * turn + 0.84 * ease(turn));
    }
    output.pivot = motion === 'spin' ? sin(Math.PI * progress) ** 2 : 0;
    if (counter) {
      q[0] -= 0.13 * output.weight;
      q[4] += 0.29 * output.weight;
      q[11] -= 0.117 * output.weight;
    }
    if (command) {
      q[0] = mix(q[0], -0.81, command);
      q[1] = mix(q[1], 0.43, command);
      q[3] = mix(q[3], 0.46, command);
      q[4] = mix(q[4], 1.355, command);
      q[5] = mix(q[5], 0.21, command);
      q[6] = mix(q[6], -1.12, command);
    }
    if (gather || defiance) {
      q[0] -= 0.34 * defiance;
      q[1] += 0.9 * defiance - 0.14 * gather;
      q[2] += 0.23 * gather;
      q[3] += 0.63 * defiance;
      q[4] += 0.72 * defiance - 0.3 * gather;
      q[5] -= 0.4 * defiance;
      q[7] += 0.39 * defiance - 0.64 * gather;
    }
    q[0] -= reel * 0.103;
    q[1] += reel * 0.116;
    q[3] += reel * 0.087;
    q[5] -= reel * 0.133;
    if (dash > 0) {
      // The tucked arm turns with the body. Tip the crest out to the side
      // before shoulder contact, keeping the long axis parallel to the floor.
      const tip = ease(clamp(dash * 1.83));
      q[0] = mix(q[0], -0.352, dash);
      q[1] = mix(q[1], 0.022, dash);
      q[2] = mix(q[2], 0.49, dash);
      q[3] = mix(q[3], 0.297, dash);
      q[4] = mix(q[4], 0.012, dash);
      q[5] = mix(q[5], 0.438, dash);
      q[6] = mix(q[6], -Math.PI * 0.5, tip);
      q[7] = mix(q[7], 0, tip);
      q[8] = mix(q[8], 0.221, tip);
    }
    if (role === 'hero')
      handoff(
        state,
        dt,
        skill ? 'skill' : a.burst ? 'burst' : a.dash ? 'roll' : counter ? 'counter' : motion,
        progress,
      );
    output.twist = q[9];
    output.pitch = q[10];
    output.lean = q[11];
    output.hip = q[12];
    output.reach = q[13];
    return output;
  }
  // A linked skill or a roll can interrupt a clip before its recovery key.
  // Cross-fade from the actual displayed pose, preserving the nearest turn
  // even when cancelling midway through a spin.
  function handoff(state, dt, channel, progress) {
    if (!state.previous) {
      state.previous = new Float64Array(q.length);
      state.outgoing = new Float64Array(q.length);
      state.fade = 1;
    }
    const changed = state.channel !== channel || progress < state.progress;
    if (changed && state.progress > 0.045 && state.progress < 0.93 && dt > 0) {
      state.outgoing.set(state.previous);
      const gap = state.spin - output.spin;
      state.rotate = gap - Math.round(gap);
      state.fade = 0;
    }
    if (state.fade < 1) {
      state.fade = min(1, state.fade + dt / (channel === 'roll' ? 0.072 : 0.094));
      const weight = ease(state.fade);
      for (let i = 0; i < q.length; i++) q[i] = mix(state.outgoing[i], q[i], weight);
      output.spin += state.rotate * (1 - weight);
    }
    state.previous.set(q);
    state.progress = progress;
    state.channel = channel;
    state.spin = output.spin;
  }
  function prepare(root, b) {
    chest.copy(root).invert().multiply(b.chest);
    rel.makeRotationFromEuler(rot.set(-q[7], q[6], q[8]));
    aim.setFromMatrixColumn(rel, 2);
  }
  function arm(root, b, s, model, hip, hit, death, dash, command) {
    const main = s === -1,
      i = main ? 0 : 3;
    const upper = b['arm' + s],
      forearm = b['hand' + s];
    shoulder.set(s * (model.shoulder ?? 0.324), 0.566, 0.003).applyMatrix4(chest);
    grip.set(q[i], hip + q[i + 1], q[i + 2]);
    // Two-link solve in the heading frame. A separate pole keeps the elbow
    // away from the ribs even when the wrist travels across the centre line.
    axis.subVectors(grip, shoulder);
    const d = max(0.112, min(0.797, axis.length()));
    axis.normalize();
    grip.copy(shoulder).addScaledVector(axis, d);
    const proj = (d * d + 0.37 * 0.37 - 0.438 * 0.438) / (2 * d);
    const height = sqrt(max(0, 0.37 * 0.37 - proj * proj));
    bend.set(s * ((main && model.friend ? 0.392 : 0.74) + 0.12 * hit), -0.81, -1.21);
    bend.addScaledVector(axis, -bend.dot(axis)).normalize();
    elbow.copy(shoulder).addScaledVector(axis, proj).addScaledVector(bend, height);
    normal.crossVectors(axis, bend).normalize();
    y.subVectors(shoulder, elbow).normalize();
    // Positive local Z of the sleeve looks along the inside of the bend.
    x.copy(normal);
    z.crossVectors(x, y);
    const breadth = model.kind === 'boss' ? 1 : model.heavy ? 0.969 : 0.928;
    scale.set(breadth, 1, breadth);
    basis.makeBasis(x, y, z).scale(scale).setPosition(shoulder);
    upper.multiplyMatrices(root, basis);
    y.subVectors(elbow, grip).normalize();
    if (main) {
      // Limit forearm twist smoothly at full extension. Projecting only the
      // crest axis flips the entire hand when the directions pass through parallel.
      z.crossVectors(normal, y);
      const spin = 0.89 * aim.dot(normal);
      x.copy(normal)
        .multiplyScalar(sqrt(1 - spin * spin))
        .addScaledVector(z, -spin);
    } else x.copy(normal);
    z.crossVectors(x, y);
    basis.makeBasis(x, y, z).scale(scale).setPosition(elbow);
    forearm.multiplyMatrices(root, basis);
    if (main) {
      centre.copy(model.relicPoint).applyMatrix4(basis);
      if (q[7] < 0) {
        // The last shard may be offset from the centreline. Limit its
        // lowest point using the actual profile, even on a moving stance.
        const tip = model.relicTip;
        const across = tip.x * sin(q[8]);
        const bottom = centre.y + across * cos(q[7]) + tip.z * sin(q[7]);
        if (bottom < 0.061) {
          const elevation =
            Math.asin((0.061 - centre.y) / Math.hypot(across, tip.z)) - Math.atan2(across, tip.z);
          rel.makeRotationFromEuler(rot.set(-elevation, q[6], q[8]));
        }
      }
      rel.setPosition(centre);
      b.relic.multiplyMatrices(root, rel);
    }
    const fingers = b['digits' + s];
    if (fingers) {
      const curl = main ? 1.39 : 0.419 + 0.67 * output.weight + 0.381 * dash - 0.34 * command - 0.36 * death;
      basis.makeRotationZ(-s * curl);
      // Rotate about the metacarpals, not the elbow.
      basis.setPosition(-0.436 * sin(-s * curl), 0.436 * (cos(curl) - 1), 0);
      fingers.multiplyMatrices(forearm, basis);
    }
  }
  return { keys, prepare, arm };
}
