const { sin, cos, abs, hypot } = Math;
// The same dimensions are used for collision, perfect evades and projections.
export function threatens(source, point) {
  if (!source.wind || source.ordering) return false;
  const dx = point.x - source.x,
    dz = point.z - source.z;
  const d = hypot(dx, dz);
  const along = dx * sin(source.yaw) + dz * cos(source.yaw);
  switch (source.shape) {
    case 'line':
      return (
        along >= 0 &&
        along <= source.zone &&
        abs(dx * cos(source.yaw) - dz * sin(source.yaw)) <= source.halfWidth
      );
    case 'sector':
      return d <= source.zone && along >= d * cos(source.arc);
    case 'ring':
      return d <= source.zone && d >= source.inner;
    default:
      return d <= source.zone;
  }
}
