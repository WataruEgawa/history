const { sin, cos, min, max, atan2, hypot, exp } = Math;

// Transform both input and left/right audio cues by the same ground-plane
// rotation as the view. No change to the world simulation or its fixed step.
export function screenToWorld(input, yaw) {
  if (!yaw) return input;
  const x = input.x * cos(yaw) + input.z * sin(yaw);
  const z = input.z * cos(yaw) - input.x * sin(yaw);
  return { ...input, x, z };
}
export function panPoint(point, hero, yaw) {
  if (!yaw || point.x === undefined) return point;
  const delta = screenToWorld({ x: point.x - hero.x, z: point.z - hero.z }, -yaw);
  return { ...point, x: hero.x + delta.x, z: hero.z + delta.z };
}
export function followAngle(heading, hero, target, dt, first = false) {
  const dx = hero.x - target.x,
    dz = hero.z - target.z;
  if (hypot(dx, dz) < 1.55) return heading;
  const yaw = atan2(dx, dz);
  if (first) return yaw;
  const diff = atan2(sin(yaw - heading), cos(yaw - heading));
  return heading + min(2.38 * dt, max(-2.38 * dt, diff * (1 - exp(-3.85 * dt))));
}

// Keep the lens on the playable side of the perimeter buildings. Along
// this ray the positive root is the remaining distance to the courtyard rim.
export function cameraArm(x, z, yaw, wanted) {
  const projection = x * sin(yaw) + z * cos(yaw);
  const free = Math.sqrt(max(0, 17.35 ** 2 - x * x - z * z + projection ** 2)) - projection;
  return min(wanted, max(0, free));
}
