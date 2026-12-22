import { cameraArm, followAngle } from './view.js';

const { sin, cos, exp, min, max, hypot, sqrt } = Math;
const clamp = (n, lo, hi) => max(lo, min(hi, n));

// The lens belongs to the display, not the current attack. A constant
// subject distance is preserved when the outside buildings force the
// camera arm to shorten: compensate with height rather than zoom.
export function fieldCamera(camera, hero, lowMotion) {
  let angle = 0,
    locked = false;
  let x = hero.x,
    z = hero.z,
    dx = 0,
    dz = 0;
  let lastX = x,
    lastZ = z,
    lead = 0,
    lateral = 0,
    finishAngle = null;
  return function track(dt, elapsed, game, shake, lockOn) {
    const boss = game.boss;
    const ending = game.finishTime > 0;
    const duel = lockOn && !lowMotion && boss?.hp;
    if (duel) {
      angle = followAngle(angle, hero, boss, dt, !locked);
      locked = true;
    } else if (!ending) {
      angle = 0;
      locked = false;
    }
    if (ending && !lowMotion && finishAngle === null) finishAngle = angle;
    const t = ending && !lowMotion ? clamp(1 - game.finishTime, 0, 1) : 0;
    const settle = t * t * (3 - 2 * t);
    if (t > 0) angle = finishAngle + settle * 0.23;
    const ux = sin(angle),
      uz = cos(angle);
    const side = clamp((1 / camera.aspect - 1) * 1.3, 0, 1);
    const blend = 1 - exp(-dt * 8);
    const damp = 1 - exp(-dt * 19);
    x += (hero.x - x) * damp;
    z += (hero.z - z) * damp;
    // Follow sudden, authored displacements without pulling away from
    // the hero. Only ordinary running contributes to the lead spring.
    x = clamp(x, hero.x - 0.38, hero.x + 0.38);
    z = clamp(z, hero.z - 0.38, hero.z + 0.38);
    const running = dt > 0 && !lowMotion && !hero.dash && !duel && !ending;
    dx += ((running ? clamp((hero.x - lastX) / dt, -8, 8) : 0) - dx) * blend;
    dz += ((running ? clamp((hero.z - lastZ) / dt, -8, 8) : 0) - dz) * blend;
    lastX = hero.x;
    lastZ = hero.z;
    const shoulder = (0.42 - 0.31 * side) * (lowMotion || duel ? 0 : 1);
    lateral += ((dx * uz - dz * ux) * 0.117 + shoulder - lateral) * blend;
    lead += ((-dx * ux - dz * uz) * 0.134 - lead) * blend;
    const jitter = lowMotion ? 0 : min(0.086, shake * 0.48);
    const offset = lateral * (1 - side * 0.48) + jitter * sin(elapsed * 62);
    const pivotX = x + offset * uz,
      pivotZ = z - offset * ux;
    const arm = 6.02 + side * 1.08;
    const lift = 3.08 + side * 1.48;
    const radius = hypot(arm, lift);
    const wall = cameraArm(pivotX, pivotZ, angle, arm + 1);
    // Smooth the knee as the arm meets its limit. Stay strictly inside
    // the wall even if a dash crosses most of the margin in one frame.
    const room = wall - arm;
    const back = min(arm, wall) - max(0, 1 - Math.abs(room)) ** 2 * 0.25;
    const height = sqrt(max(0, radius * radius - back * back));
    const ahead =
      duel || (ending && !lowMotion)
        ? min(2.95, hypot(boss.x - hero.x, boss.z - hero.z) * 0.38)
        : 2.08 + lead;
    const halfway = min(1, back / arm);
    const jump = lowMotion ? 0 : hero.y * 0.42;
    camera.position.set(
      pivotX + ux * back,
      1.03 + height + jump + jitter * cos(elapsed * 49),
      pivotZ + uz * back,
    );
    const toward = ahead * (0.67 + 0.33 * halfway);
    camera.lookAt(
      pivotX - ux * toward,
      1.11 + jump + (duel ? 0.14 : 0) + settle * 0.12,
      pivotZ - uz * toward,
    );
    camera.fov = 52 + side * 14;
    return angle;
  };
}
