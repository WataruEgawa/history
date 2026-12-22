// Secondary animation lives on the actor's visual state. None of the
// offsets below move the simulation, its hit tests or its timers.
const { PI, sin, cos, min, max, exp } = Math;
const clamp = (x) => min(1, max(0, x));
const smooth = (x) => x * x * (3 - 2 * x);
const bell = (x) => sin(PI * clamp(x));

// The torso takes the impulse first, then the pelvis gives way and the
// fighter settles over the supporting foot. Use the event edge rather
// than rendering the oscillation from the remaining damage flash.
export function respond(a, model, state, dt) {
  const flash = a.hit || 0;
  if (flash > (state.flash || 0)) {
    const heavy = ['counter', 'finisher', 'burst'].includes(a.reaction);
    const power = 0.57 + 0.43 * clamp(a.impact ?? 0.68);
    state.force = power * (heavy ? 1.22 : 1) * (model.heavy && !a.broken ? 0.63 : 1);
    state.direction = a.dir ?? state.yaw + PI;
    state.duration = heavy ? 0.44 : 0.34;
    state.elapsed = min(0.06, max(dt, (1 - flash) / 6.5));
  } else state.elapsed = (state.elapsed ?? 1) + dt;
  state.flash = flash;
  const u = clamp(state.elapsed / (state.duration || 1));
  const active = u < 1 && !a.dash;
  const amount = active ? state.force * (1 - (a.dead || 0)) : 0;
  const angle = (state.direction ?? a.dir ?? state.yaw + PI) - state.yaw;
  state.side = sin(angle);
  state.back = cos(angle);
  state.reel = amount * (bell(u / 0.48) - 0.22 * bell((u - 0.48) / 0.52));
  state.yield = amount * bell((u - 0.05) / 0.95) ** 2;
  state.snap = amount * bell((u - 0.09) / 0.61);
  const weary = a.broken ? clamp(a.broken * 4) : model.friend ? 0 : 0.35 * clamp((a.stun || 0) * 5);
  state.fatigue = (state.fatigue || 0) + (weary - (state.fatigue || 0)) * (1 - exp(-dt * 19));

  // Fold on ascent, stretch towards the floor on descent, compress once
  // more on landing. The clock starts only on an actual airborne transition.
  const flight = a.flight;
  const progress = flight ? clamp(flight.time / flight.duration) : 1;
  state.air = flight ? bell(progress) ** 0.65 : clamp(a.y || 0);
  state.descent = flight ? -cos(progress * PI) * state.air : 0;
  if (state.wasFlying && !flight) state.grounded = 0;
  state.wasFlying = !!flight;
  state.grounded = min(1, (state.grounded ?? 1) + dt / 0.24);
  state.land = a.dash || flight ? 0 : bell(state.grounded ** 0.65) ** 2;
}

// Stagger the two hands, keeping the arm on the compressed side close to
// the ribs. The lift, flinch, stumble and collapse can overlap.
export function reactionPose(q, model, state, death) {
  const { reel, side, back, snap, air, land, fatigue } = state;
  const flung = model.friend ? 0 : air;
  const spread = 0.27 * reel + 0.26 * flung;
  const tired = fatigue * (1 - death);
  q[0] += -spread + 0.17 * tired - 0.14 * side * snap;
  q[1] += 0.28 * snap + 0.17 * flung - 0.12 * tired - 0.13 * land;
  q[2] += 0.19 * back * reel - 0.3 * flung + 0.21 * tired;
  q[3] += spread + 0.24 * land - 0.19 * side * snap;
  q[4] += 0.12 * reel + 0.39 * flung - 0.21 * tired;
  q[5] += 0.25 * back * reel - 0.51 * flung + 0.17 * tired;
  q[6] -= 0.47 * snap + 0.51 * tired;
  q[7] += 0.33 * reel - 0.59 * tired - 0.17 * land;
  if (death) {
    const lower = smooth(clamp(death * 1.4));
    for (let s = -1; s < 2; s += 2) {
      const i = s < 0 ? 0 : 3;
      q[i] += (s * 0.72 + 0.64 * side - q[i]) * lower;
      q[i + 1] += (-0.08 - q[i + 1]) * lower;
      q[i + 2] += (0.49 * back - q[i + 2]) * lower;
    }
    q[6] += (-1.59 - q[6]) * death;
    q[7] *= 1 - death;
  }
}

// Secondary motion follows the displayed orientation, including turns
// inside a clip. Two successive filters let the loose ends arrive later
// than the hair and the top of the garment, also on a sudden stop.
export function follow(state, yaw, twist, pitch, dt) {
  if (!dt) {
    state.facing = yaw + twist;
    state.pitch = pitch;
    return;
  }
  const turn = yaw + twist - (state.facing ?? yaw + twist);
  const drive = Math.atan2(sin(turn), cos(turn)) / dt;
  const bend = (pitch - (state.pitch ?? pitch)) / dt;
  state.facing = yaw + twist;
  state.pitch = pitch;
  const fast = 1 - exp(-17 * dt);
  const slow = 1 - exp(-8 * dt);
  state.drape += (max(-0.94, min(0.94, drive * 0.067)) - state.drape) * fast;
  state.hem += (state.drape - state.hem) * slow;
  state.lag += (max(-0.36, min(0.36, bend * 0.062)) - state.lag) * slow;
}
