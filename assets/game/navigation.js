import { margin, via, resolvePinch } from './grounds-floor.js';
import { threatens } from './zones.js';
// Heading zero is +Z. All actors move in the same plane as the authored footprints.
const { hypot, abs, sin, cos, atan2, min, max, exp, PI } = Math;
export const range = (a, b) => hypot(a.x - b.x, a.z - b.z);
export const angle = (a, b) => atan2(b.x - a.x, b.z - a.z);
export function nearest(a, list) {
  let dist = Infinity,
    target;
  for (const b of list) {
    if (b.hp <= 0) continue;
    const d = range(a, b);
    if (d < dist) {
      target = b;
      dist = d;
    }
  }
  return target;
}
const normal = {};
export function constrain(a, obstacles) {
  const radius = (a.radius || 0) * 0.76;
  const boundary = obstacles.boundary;
  // Corrections are perpendicular to the contact: running against an
  // angled bank slides along it. Repeat at corners and prop junctions.
  for (let pass = 0; pass < 12; pass++) {
    let displaced = false;
    if (boundary) {
      const distance = margin(a.x, a.z, boundary, normal);
      if (distance < radius - 1e-6) {
        const push = radius - distance + 1e-5;
        a.x += normal.nx * push;
        a.z += normal.nz * push;
        displaced = true;
      }
    }
    for (const b of obstacles) {
      const dx = a.x - b.x,
        dz = a.z - b.z;
      const gap = b.r + radius;
      const d2 = dx * dx + dz * dz;
      if (d2 >= gap * gap - 1e-6) continue;
      const d = Math.sqrt(d2);
      a.x = b.x + (d ? dx / d : 1) * gap;
      a.z = b.z + (d ? dz / d : 0) * gap;
      displaced = true;
    }
    if (!displaced) return;
  }
  if (boundary) resolvePinch(a, obstacles, radius);
}
export function advance(a, dir, amount, obstacles) {
  const steps = max(1, Math.ceil(abs(amount) / 0.45));
  const dx = (sin(dir) * amount) / steps,
    dz = (cos(dir) * amount) / steps;
  for (let i = 0; i < steps; i++) {
    a.x += dx;
    a.z += dz;
    constrain(a, obstacles);
  }
}
export function turn(a, yaw, dt, rate = 9) {
  const diff = atan2(sin(yaw - a.yaw), cos(yaw - a.yaw));
  a.yaw += max(-rate * dt, min(rate * dt, diff));
}
// Start steering before contact. Choose a tangent on approach and keep that
// side until a direct line opens up, otherwise crowds oscillate at corners.
function detour(a, heading, distance, obstacles) {
  const x = sin(heading),
    z = cos(heading);
  let closest,
    first = Infinity,
    side;
  for (const b of obstacles) {
    const dx = b.x - a.x,
      dz = b.z - a.z;
    const ahead = dx * x + dz * z,
      lateral = dx * z - dz * x;
    const radius = b.r + a.radius * 0.78 + 0.18;
    if (
      ahead < 0 ||
      ahead > distance + 0.08 ||
      ahead > radius + 2.4 ||
      ahead >= first ||
      abs(lateral) > radius
    )
      continue;
    closest = b;
    side = lateral;
    first = ahead;
  }
  if (!closest) {
    a.avoiding = null;
    return heading;
  }
  if (a.avoiding !== closest) {
    a.avoiding = closest;
    a.side = abs(side) < 0.06 ? (Number(a.id) % 2 ? 1 : -1) : -Math.sign(side);
  }
  const tangent = Math.asin(min(1, (closest.r + a.radius * 0.78 + 0.22) / range(a, closest)));
  return angle(a, closest) + a.side * (tangent + 0.07);
}
export function steer(a, target, speed, dt, obstacles, offset = 0, face = target) {
  let dir = a.yaw;
  if (target && speed > 0) {
    const distance = range(a, target);
    const waypoint =
      obstacles.boundary && abs(offset) < 1.1 && distance > 1.25 && via(a, target, obstacles, dt);
    if (waypoint) {
      dir = angle(a, waypoint);
      a.avoiding = waypoint;
    } else dir = detour(a, angle(a, target) + offset, distance, obstacles);
  }
  const k = 1 - exp(-dt * (speed > 0 ? 8.5 : 16));
  a.vx += (speed * sin(dir) - a.vx) * k;
  a.vz += (speed * cos(dir) - a.vz) * k;
  const velocity = hypot(a.vx, a.vz);
  const fromX = a.x,
    fromZ = a.z;
  if (velocity > 0.025) {
    a.x += a.vx * dt;
    a.z += a.vz * dt;
    constrain(a, obstacles);
  }
  const stride = hypot(a.x - fromX, a.z - fromZ) / dt;
  a.move += (min(1, stride / (a.speed * 0.88)) - a.move) * (1 - exp(-dt * 16));
  if (face) {
    // Face the direction of travel on a curved run. A close sidestep or a
    // retreat still faces the opposing actor, never a sudden half-turn.
    const running = speed > 0 && (a.avoiding || (abs(offset) < 1.1 && range(a, face) > 4.5));
    turn(a, running ? dir : angle(a, face), dt, a.kind === 'boss' ? 5.7 : 9.8);
  }
}
export function stop(a, dt) {
  a.vx = a.vz = 0;
  a.move *= exp(-dt * 17);
}
export function separate(a, b, obstacles) {
  if (a.dash || b.dash) return;
  const d = range(a, b),
    overlap = a.radius + b.radius - d;
  if (overlap <= 0) return;
  const dir = d < 0.001 ? a.phase : angle(b, a);
  const weight = (o) => (o.wind || o.broken ? 0 : o.kind === 'hero' ? 0.1 : o.kind === 'boss' ? 0.2 : 0.47);
  const push = min(0.105, overlap);
  if (weight(a)) advance(a, dir, push * weight(a), obstacles);
  if (weight(b)) advance(b, dir, -push * weight(b), obstacles);
}
// Without a stick direction, favour a clear exit from the most urgent
// threat. With a stick, only bend the roll if a wall blocks that exit.
export function escape(game, heading, manual) {
  const { hero, foes, obstacles, hazards } = game;
  const live = foes.filter((f) => f.hp);
  const threats = [...live, ...hazards].filter((f) => threatens(f, hero));
  const danger = threats.sort((a, b) => a.wind - b.wind)[0] || nearest(hero, live);
  const preferred = manual || !danger ? heading : angle(danger, hero);
  let best = -Infinity,
    choice = preferred;
  const probe = { radius: hero.radius };
  for (const fraction of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8]) {
    const dir = preferred + (fraction * PI) / 8;
    probe.x = hero.x;
    probe.z = hero.z;
    for (let i = 0; i < 8; i++) advance(probe, dir, 0.6, obstacles);
    const length = range(hero, probe);
    if (manual && !fraction && length > 4.35) return dir;
    let score = length * 2.5 - abs(fraction) * (manual ? 0.96 : 0.23);
    for (const enemy of live)
      score -= max(0, (enemy.wind ? 4 : 2.3) - range(probe, enemy)) * (manual ? 0.35 : 1.45);
    for (const h of [...hazards, ...live]) {
      if (threatens(h, probe)) score -= manual ? 1 : 10;
    }
    if (score > best) {
      best = score;
      choice = dir;
    }
  }
  return choice;
}
