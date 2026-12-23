import { inherit } from './variants.js';
import { reactionPose } from './actor-action.js';

// Pose keys in the fighter's heading frame. The first two triples are hand
// centres relative to the pelvis. Then come the relic's azimuth, elevation,
// and roll, followed by torso yaw, pitch, lean, hip height and lateral step.
// The last two channels transfer weight across and along the stance.
// Each clip uses different gathering, active and follow-through silhouettes.
// prettier-ignore
const clips = {
  sweep: [
    [-0.99, 0.55, -0.19, 0.137, 0.46, 0.62, -2.06, 0.54, 1.17, -0.84, 0.08, 0.15, -0.126, 0.01, -0.115, -0.103],
    [-0.16, 0.54, 1.11, 0.84, 0.24, 0.08, -0.16, 0.046, 0.1, 0.48, 0.22, -0.17, -0.162, 0.075, 0.079, 0.184],
    [0.52, 0.17, 0.68, 0.58, 0.39, -0.37, 1.77, -0.08, -0.98, 1.15, 0.3, -0.26, -0.198, 0.083, 0.137, 0.245],
  ],
  // Spears and bayonets drive straight along the line of the shaft.
  thrust: [
    [-0.52, 0.2, -0.16, 0.2, 0.3, 0.42, -0.2, 0.06, 0.34, -0.82, 0.05, 0.06, -0.15, 0.03, -0.07, -0.16],
    [-0.19, 0.44, 1.02, 0.12, 0.34, 0.66, -0.03, 0.02, 0.08, 0.66, 0.36, -0.09, -0.215, 0.055, 0.045, 0.285],
    [-0.27, 0.36, 0.78, 0.2, 0.3, 0.52, 0.07, -0.04, 0.02, 0.44, 0.28, -0.06, -0.18, 0.05, 0.03, 0.2],
  ],
  // A shoulder-to-hip cut with both hands, then the same line drawn back up.
  cleave: [
    [-0.2, 0.98, 0.12, -0.03, 0.86, 0.08, -0.35, 1.92, -0.62, -0.58, -0.13, 0.12, -0.03, 0.01, -0.1, -0.12],
    [0.01, 0.44, 0.73, 0.13, 0.32, 0.58, 0.12, 0.04, -0.82, 0.38, 0.35, -0.1, -0.2, 0.07, 0.06, 0.23],
    [0.27, 0.05, 0.5, 0.38, 0.02, 0.38, 0.94, -0.4, -0.82, 0.84, 0.43, -0.21, -0.25, 0.08, 0.1, 0.25],
  ],
  upcut: [
    [0.18, 0.03, 0.4, 0.3, -0.02, 0.28, 1.12, -0.36, 2.2, 0.72, 0.36, -0.19, -0.29, 0.02, 0.08, -0.06],
    [-0.09, 0.5, 0.74, 0.04, 0.42, 0.58, 0.02, 0.32, 2.25, 0.05, 0.16, 0.02, -0.13, 0.07, 0.01, 0.2],
    [-0.48, 0.96, 0.4, -0.3, 0.86, 0.36, -0.88, 1.12, 2.15, -0.62, -0.14, 0.21, -0.03, 0.08, -0.07, 0.17],
  ],
  // Weight carries an axe or a mace: high over the head, straight down, and
  // then a level swing that uses the rebound.
  chop: [
    [-0.12, 1.1, 0.02, 0.04, 0.98, 0.04, -0.08, 2.2, -1.42, -0.3, -0.27, 0.05, 0.03, 0.02, -0.08, -0.14],
    [-0.04, 0.42, 0.75, 0.08, 0.33, 0.52, 0.02, 0.02, -1.5, 0.17, 0.5, -0.03, -0.27, 0.09, 0.02, 0.26],
    [0.03, 0.02, 0.6, 0.13, 0.03, 0.4, 0.06, -0.36, -1.5, 0.25, 0.66, -0.04, -0.34, 0.1, 0.03, 0.28],
  ],
  backsweep: [
    [0.3, 0.36, 0.33, 0.42, 0.34, 0.2, 1.62, 0.12, 3.0, 0.92, 0.18, -0.2, -0.2, 0.03, 0.1, -0.06],
    [-0.1, 0.44, 0.78, 0.06, 0.4, 0.62, 0.05, 0.05, 3.05, 0.02, 0.24, 0.04, -0.2, 0.08, 0, 0.22],
    [-0.62, 0.36, 0.36, -0.34, 0.36, 0.42, -1.48, 0.1, 3.0, -0.8, 0.2, 0.22, -0.18, 0.09, -0.12, 0.21],
  ],
  // One-handed riding swords: a high diagonal slash and a flat backhand.
  slash: [
    [-0.6, 0.94, -0.04, 0.34, 0.36, 0.42, -0.98, 1.72, -0.45, -0.78, -0.08, 0.17, -0.06, 0.01, -0.1, -0.11],
    [-0.12, 0.56, 0.84, 0.3, 0.3, 0.42, 0.1, 0.18, -0.6, 0.42, 0.26, -0.13, -0.17, 0.06, 0.07, 0.2],
    [0.32, 0.17, 0.6, 0.38, 0.24, 0.26, 1.28, -0.28, -0.62, 1.0, 0.33, -0.25, -0.21, 0.07, 0.12, 0.23],
  ],
  backhand: [
    [0.3, 0.5, 0.38, 0.36, 0.2, 0.3, 1.66, 0.38, 2.95, 0.94, 0.14, -0.19, -0.18, 0.02, 0.1, -0.05],
    [-0.12, 0.56, 0.84, 0.32, 0.3, 0.38, 0.05, 0.12, 3.0, 0.05, 0.19, 0.03, -0.15, 0.07, 0, 0.19],
    [-0.76, 0.6, 0.34, 0.36, 0.42, 0.44, -1.5, 0.3, 2.95, -0.76, 0.04, 0.2, -0.1, 0.08, -0.1, 0.18],
  ],
  // Over the rim of a shield, point first.
  overstab: [
    [-0.46, 0.9, -0.06, 0.3, 0.34, 0.46, -0.1, 0.24, 0.3, -0.72, -0.06, 0.09, -0.03, 0.02, -0.06, -0.13],
    [-0.13, 0.72, 0.86, 0.26, 0.3, 0.46, 0.02, -0.18, 0.2, 0.55, 0.32, -0.09, -0.15, 0.05, 0.04, 0.26],
    [-0.18, 0.58, 0.72, 0.28, 0.3, 0.42, 0.06, -0.26, 0.2, 0.4, 0.34, -0.06, -0.17, 0.05, 0.03, 0.21],
  ],
  rise: [
    [-0.73, -0.18, 0.19, 0.19, 0.49, 0.65, -1.24, -0.283, 0.26, -0.69, 0.41, 0.29, -0.33, 0.009, -0.118, -0.09],
    [-0.27, 0.34, 1.15, 0.62, 0.14, 0.24, -0.12, -0.18, 0.15, 0.29, 0.28, 0.06, -0.15, 0.071, -0.02, 0.168],
    [0.035, 1.23, 0.55, 0.69, -0.07, -0.08, 0.48, 1.19, -0.73, 0.74, -0.25, -0.28, -0.004, 0.076, 0.11, 0.19],
  ],
  rush: [
    [-0.77, 0.24, 0.025, 0.11, 0.49, 0.83, -0.36, 0.12, 0.62, -0.79, 0.184, 0.14, -0.22, 0.012, -0.068, -0.145],
    [-0.105, 0.41, 1.29, 0.87, 0.16, -0.24, 0.012, 0.04, -0.12, 0.82, 0.5, -0.13, -0.253, 0.039, 0.047, 0.304],
    [0.04, 0.24, 1.22, 0.71, 0.25, -0.41, 0.25, -0.167, -0.34, 0.96, 0.58, -0.23, -0.291, 0.041, 0.063, 0.353],
  ],
  spin: [
    [-0.29, 0.65, 0.61, 0.23, 0.39, 0.59, -0.29, 1.04, 0.69, -0.87, 0.17, -0.08, -0.208, -0.057, -0.135, -0.063],
    [-1.06, 0.39, 0.28, 0.946, 0.44, -0.12, -1.47, 0.003, 1.2, 0.21, 0.24, 0.12, -0.14, -0.073, -0.06, 0.043],
    [-0.96, 0.78, 0.36, 0.85, 0.2, -0.18, -1.12, 0.45, 1.06, 0.61, 0.096, 0.31, -0.008, 0.01, 0.126, 0.065],
  ],
  pulse: [
    [-0.34, 1.24, 0.33, 0.14, 1.03, 0.44, -0.71, 1.17, 0.39, -0.35, -0.25, 0.09, 0.024, -0.04, -0.085, -0.107],
    [-0.2, 0.06, 1.08, 0.131, 0.11, 0.86, -0.008, -0.374, 0.25, 0.19, 0.53, -0.09, -0.253, 0.104, 0.023, 0.18],
    [-0.39, -0.14, 0.92, 0.36, -0.034, 0.88, -0.25, -0.268, 0.71, 0.28, 0.73, -0.13, -0.394, 0.121, 0.08, 0.208],
  ],
  cast: [
    [-0.18, 0.48, 0.51, 0.17, 0.5, 0.54, -0.72, 0.84, 0.173, -0.49, 0.27, 0.18, -0.173, -0.017, -0.093, -0.132],
    [-0.641, 1.099, 0.51, 0.84, 0.99, 0.38, -0.69, 0.94, 0.68, -0.16, -0.235, -0.17, 0.025, 0.098, 0.033, 0.032],
    [-0.913, 0.83, 0.27, 0.26, 0.54, 0.986, -1.21, 0.67, 1.13, -0.591, -0.009, -0.19, -0.045, 0.109, -0.081, 0.102],
  ],
  counter: [
    [0.18, 0.53, 0.55, 0.61, 0.76, 0.49, 1.24, 0.7, -0.413, 0.91, 0.19, -0.35, -0.284, 0.0, 0.095, -0.081],
    [-0.19, 0.55, 1.05, 0.69, 0.39, 0.14, -0.101, 0.22, 0.281, 0.33, 0.41, 0.11, -0.232, 0.105, -0.112, 0.215],
    [-1.09, 0.15, 0.39, 0.24, 0.49, 0.76, -1.84, -0.18, 1.061, -0.82, 0.51, 0.23, -0.367, 0.13, -0.174, 0.281],
  ],
  burst: [
    [-0.02, 0.14, 0.6, 0.16, 0.38, 0.74, -0.34, 0.14, 1.13, 0.46, 0.43, -0.23, -0.318, -0.04, 0.04, -0.11],
    [-0.67, 1.11, 0.34, 0.89, 0.84, 0.33, -0.86, 0.94, 0.47, -0.48, -0.31, 0.21, 0.015, 0.107, -0.076, 0.017],
    [-1.1, 0.57, 0.23, 0.86, 0.34, 0.44, -1.67, 0.34, 1.16, -0.39, -0.18, -0.18, -0.1, 0.11, -0.04, 0.056],
  ],
};
const styles = {
  blade: { sweep: 'cleave', rise: 'upcut' },
  heavy: { sweep: 'chop', rise: 'backsweep' },
  sabre: { sweep: 'slash', rise: 'backhand' },
  short: { sweep: 'thrust', rise: 'overstab' },
  glaive: { rise: 'upcut' },
  spear: { sweep: 'thrust', rise: 'backsweep' },
};
function clipFor({ family, shield }, motion) {
  if (family === 'spear' && shield && motion === 'rise') return clips.overstab;
  return clips[styles[family]?.[motion] || motion] || clips.sweep;
}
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
const centred = [-0.11, 0.2, 0.48, -0.02, 0.76];
const ported = [-0.33, 0.04, 0.19, 0.5, 0.98];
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
inherit(stances, 'stances');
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
  for (let i = 0; i < keys[0].length; i++) {
    const from = span === 0 ? pose[i] : keys[span - 1][i];
    const to = span === 3 ? pose[i] : keys[span][i];
    pose[i] = mix(from, to, h) + through * (keys[2][i] - keys[0][i]);
  }
}

// Keep the active key on the same beat as the simulation. Enemy winding
// and companion attacks have their own clocks, separate from the hero.
function contactTime(a, model, motion, echo) {
  if (a.counter) return 0.145 / 0.46;
  if (a.burst) return 0.26;
  if (echo) return 0.14 / 0.6;
  if (a.skill) return motion === 'rush' ? 0.4 : 0.3;
  if (model.kind === 'ally') return 0.46;
  if (model.friend) return a.attackStep === 3 ? 0.34 : 0.27;
  return 0.55;
}

// Scratch vectors are shared by the whole crowd. Only the final joint
// matrices are retained. No keyframe arrays are allocated in the render loop.
export function choreography(T, id) {
  // Slots 16-20 hold procedural footwork and action weights. They share
  // the handoff buffer so a cancel never pops the legs back to neutral.
  const q = new Float64Array(21);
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
    support = new T.Vector3(),
    centre = new T.Vector3();
  const rot = new T.Euler(0, 0, 0, 'YXZ');
  const scale = new T.Vector3();
  const output = {};
  function keys(a, model, stride, step, breathe, dash, command, gather, defiance, state, dt) {
    const role = model.kind;
    // Both hands on the haft: swords in a centre guard, long arms ported across
    // the body. Runners keep the weapon trailing low behind them.
    const paired = model.arm.offhand && role !== 'runner';
    const still = paired ? (model.arm.polearm ? ported : centred) : guards[role];
    const phase = a.phase || 0;
    const variant = role === 'hero' || role === 'boss' ? 0 : sin(phase * 4.125);
    const oscillation = 0.042 * breathe + 0.08 * variant;
    const run = stride * stride;
    const swing = stride * (0.9 * step - 0.28 * cos(state.phase)) * cos(state.moveAngle);
    const shift = sin(phase + 1.67 * state.t) * (1 - stride);
    const brace = (model.heavy ? 1 : role === 'runner' ? 0.71 : 0.41) * (1 - stride);
    // Lead with the torso at speed. The lit edge stays out of the line of sight.
    q[0] = still[0] + 0.057 * swing - 0.075 * stride + 0.031 * variant;
    q[1] = still[1] + 0.036 * breathe + 0.093 * variant + 0.166 * swing + 0.13 * stride + 0.034 * shift;
    q[2] = still[2] + 0.38 * swing - 0.23 * stride + 0.049 * shift;
    q[3] = 0.278 + 0.053 * variant + 0.089 * stride - 0.08 * swing;
    q[4] = 0.273 + 0.048 * breathe - 0.29 * swing + 0.08 * run - 0.12 * brace;
    q[5] = 0.548 - 0.52 * swing - 0.26 * stride - 0.043 * shift;
    q[6] = still[3] + oscillation + 0.257 * variant - 0.399 * stride + 0.29 * swing;
    q[7] = still[4] + oscillation * 1.5 - 0.488 * stride + 0.138 * swing;
    q[8] = 0.686 + 0.079 * breathe + 0.22 * variant;
    q[9] = -0.152 + 0.219 * variant - 0.142 * brace + 0.097 * shift;
    q[10] = (role === 'runner' ? 0.16 : 0.025) + 0.067 * brace + 0.023 * shift;
    q[11] = -0.037 + 0.067 * variant - 0.039 * shift;
    q[12] = -0.017 - 0.093 * brace;
    q[13] = 0;
    q[14] = 0.035 * shift;
    q[15] = -0.042 * brace - 0.027 * shift;
    output.stance = 0.064 * variant;
    if (model.friend || role === 'boss') {
      const stance = stances[id];
      const rest = (1 - stride) * (1 - dash) * (role === 'hero' ? 1 : 0.68);
      q[1] += rest * stance[0];
      q[4] -= rest * stance[0] * 0.6;
      q[6] += rest * stance[1];
      q[7] += rest * stance[2];
      q[9] += rest * stance[3];
      output.stance += rest * stance[4];
    }
    const skill = !!a.skill;
    const counter = !!a.counter;
    const motion = counter
      ? 'counter'
      : a.burst
        ? 'burst'
        : a.motion || (a.attackStep === 3 ? 'spin' : a.attackStep === 2 ? 'rise' : 'sweep');
    const p = clamp(skill ? 1 - a.skill : a.burst ? 1 - a.burst : a.attack || 0);
    const echo = skill && id === 'jp-bunei' && motion === 'spin';
    const impact = contactTime(a, model, motion, echo);
    // A charging actor may still be travelling after its short
    // follow-through clock expires. Hold the line until it decelerates.
    const progress = a.ordering ? 0 : a.rush > 0 ? (p >= 0.55 ? min(0.75, p) : 0.75) : p;
    if (progress > 0) {
      sample(q, clipFor(model.arm, motion), progress, impact);
      // A broad, planted arc for the heavy cast, a low diving line for
      // runners, a higher silhouette for allies covering the player.
      const active = sin(Math.PI * progress);
      if (model.heavy) {
        q[9] *= 1 - 0.16 * active;
        q[12] -= 0.086 * active;
        q[13] += 0.079 * active;
        q[1] += 0.23 * active;
        q[4] -= 0.18 * active;
      } else if (role === 'runner') {
        q[10] += 0.208 * active;
        q[12] -= 0.15 * active;
        q[4] += 0.29 * active;
        q[15] += 0.132 * active;
      } else if (role === 'ally' || role === 'officer') {
        q[1] += 0.19 * active;
        q[5] += 0.36 * active;
        q[9] -= 0.19 * active;
        q[11] += 0.09 * active;
      }
    }
    output.progress = progress;
    q[16] = sin(Math.PI * progress);
    const spin =
      progress <= impact ? (0.34 * progress) / impact : 0.34 + (0.66 * (progress - impact)) / (1 - impact);
    output.spin = motion === 'spin' ? ease(clamp((spin - 0.048) / 0.91)) : 0;
    if (echo) {
      // The second crest of the wave follows the first one after 0.24 s.
      const turn = clamp((progress - 0.032) / 0.968);
      output.spin = 2 * (0.16 * turn + 0.84 * ease(turn));
    }
    // Plant the lead foot on the active beat. Roll off the trailing
    // heel only as the pelvis drives forwards, then step back into guard.
    const lead = clamp(progress / impact);
    const recover = clamp(((progress - impact) / (1 - impact) - 0.52) / 0.48);
    const stepOut = ease(lead) - ease(recover);
    const wide = motion === 'cast' || motion === 'burst';
    q[17] = motion === 'spin' ? q[16] * q[16] : 0;
    q[18] = motion === 'spin' ? 0 : (motion === 'rush' ? 0.43 : wide ? 0.12 : 0.292) * stepOut;
    q[19] = sin(Math.PI * lead) + sin(Math.PI * recover);
    q[20] = (wide ? 0.032 : 0.094) * ease(clamp((stepOut - 0.24) / 0.76));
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
    reactionPose(q, model, state, ease(clamp(a.dead || 0)));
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
    output.widen = q[13];
    output.side = q[14];
    output.advance = q[15];
    output.weight = q[16];
    output.pivot = q[17];
    output.step = q[18];
    output.lift = q[19];
    output.heel = q[20];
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
    grip.set(q[i] + chest.elements[12], hip + q[i + 1], q[i + 2] + chest.elements[14]);
    if (!main && model.arm.offhand) {
      // Close the second hand on the haft whenever the pose allows it. On a
      // long arm it slides to the nearest place ahead of the leading hand.
      z.setFromMatrixColumn(rel, 2);
      const along = model.arm.polearm
        ? min(0.42, max(0.15, elbow.subVectors(shoulder, centre).dot(z)))
        : -model.arm.offhand;
      support.copy(centre).addScaledVector(z, along);
      const reach = 1 - ease(clamp((support.distanceTo(shoulder) - 0.76) / 0.1));
      const front = ease(clamp((support.z - chest.elements[14] - 0.04) / 0.14));
      grip.lerp(support, reach * front * (1 - dash) * (1 - command) * (1 - death));
    } else if (!main && model.arm.shield) {
      // Carry the shield ahead of the ribs, turned with the shoulders.
      const cover = (1 - dash) * (1 - death) * (1 - 0.45 * output.weight);
      support.set(0.27, 0.27, 0.43).applyMatrix4(chest);
      grip.lerp(support, 0.86 * cover);
    }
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
    if (!main && b.shield) {
      const lower = 1 - dash;
      basis.makeRotationFromEuler(rot.set(-0.06 * lower, 0.24 * lower + 0.55 * output.twist, 0.05));
      basis.setPosition(grip.x - 0.02, grip.y + 0.02, grip.z + 0.075);
      b.shield.multiplyMatrices(root, basis);
      basis.makeBasis(x, y, z).scale(scale).setPosition(elbow);
    }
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
            Math.asin(min(1, max(-1, (0.061 - centre.y) / Math.hypot(across, tip.z)))) -
            Math.atan2(across, tip.z);
          rel.makeRotationFromEuler(rot.set(-elevation, q[6], q[8]));
        }
      }
      rel.setPosition(centre);
      b.relic.multiplyMatrices(root, rel);
    }
    const fingers = b['digits' + s];
    if (fingers) {
      const curl = main
        ? 1.39
        : 0.49 + 0.67 * output.weight + 0.381 * dash - 0.38 * command - 0.399 * death - 0.26 * hit;
      basis.makeRotationZ(-s * curl);
      // Rotate about the metacarpals, not the elbow.
      basis.setPosition(-0.436 * sin(-s * curl), 0.436 * (cos(curl) - 1), 0);
      fingers.multiplyMatrices(forearm, basis);
    }
  }
  return { keys, prepare, arm };
}
