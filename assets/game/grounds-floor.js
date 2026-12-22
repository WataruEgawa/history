// Signed clearance to a simple polygon. The closest point and normal are
// optional so the same predicate can be used at spawn, on the move and
// when selecting sites. All units remain metres on the ground plane.
const { min, max, sqrt } = Math;
export function margin(x, z, boundary, out) {
  let best = Infinity,
    inside = false,
    edge,
    qx,
    qz;
  for (const e of boundary.edges) {
    const ax = x - e.x,
      az = z - e.z;
    if (e.z > z !== e.endZ > z && ax < (az * e.dx) / e.dz) inside = !inside;
    const t = min(1, max(0, (ax * e.dx + az * e.dz) * e.inverse));
    const dx = ax - t * e.dx,
      dz = az - t * e.dz;
    const square = dx * dx + dz * dz;
    if (square < best) {
      best = square;
      edge = e;
      qx = dx;
      qz = dz;
    }
  }
  const d = (inside ? 1 : -1) * sqrt(best);
  if (out) {
    out.nx = best > 1e-14 ? qx / d : edge.nx;
    out.nz = best > 1e-14 ? qz / d : edge.nz;
  }
  return d;
}

export function clearance(x, z, layout) {
  let closest = margin(x, z, layout.boundary);
  for (const b of layout) closest = min(closest, Math.hypot(x - b.x, z - b.z) - b.r);
  return closest;
}

// A short range test for the unobstructed majority of moves. Intersect
// the segment against each edge and allow room around projecting corners.
// Both endpoints are already constrained by the movement solver.
function obstructed(a, b, layout, r) {
  const u = b.x - a.x,
    v = b.z - a.z,
    d = u * u + v * v;
  if (d < 0.01) return false;
  for (const e of layout.boundary.edges) {
    const x = e.x - a.x,
      z = e.z - a.z;
    const cross = x * v - z * u;
    if (cross * (cross + e.dx * v - e.dz * u) < 0) {
      const side = x * e.dz - z * e.dx;
      if (side * (side - u * e.dz + v * e.dx) < 0) return true;
    }
    const along = x * u + z * v;
    if (along > 0 && along < d && cross * cross < r * r * d) return true;
  }
  for (const e of layout) {
    const x = e.x - a.x,
      z = e.z - a.z;
    const along = x * u + z * v;
    if (along > 0 && along < d && (x * v - z * u) ** 2 < (e.r + r) ** 2 * d) return true;
  }
  return false;
}

// Only detours need a search. Cache a clearance field per battle, then
// reuse a single queue for all actors. This keeps the geometry identical
// across quality settings. The border of the lattice is never walkable.
const fields = new WeakMap();
const step = 0.6,
  width = 57,
  middle = (width - 1) / 2;
const directions = [1, -1, width, -width, width + 1, width - 1, 1 - width, -width - 1];
function buildField(layout) {
  const cells = Array.from({ length: width * width }, (_, id) => {
    const x = ((id % width) - middle) * step,
      z = (Math.floor(id / width) - middle) * step;
    return { x, z, margin: clearance(x, z, layout), id };
  });
  const field = { cells, queue: new Int16Array(cells.length), parent: new Int16Array(cells.length) };
  fields.set(layout, field);
  return field;
}

function closestCell(cells, a, r) {
  const center = Math.round(a.x / step + middle) + width * Math.round(a.z / step + middle);
  if (cells[center]?.margin >= r) return center;
  // Tight edges, or an ally formation point outside a bend.
  let best = Infinity,
    index;
  for (const c of cells) {
    if (c.margin < r) continue;
    const distance = (a.x - c.x) ** 2 + (a.z - c.z) ** 2;
    if (distance < best) {
      best = distance;
      index = c.id;
    }
  }
  return index;
}

function route(a, target, layout, r) {
  const { cells, queue, parent } = fields.get(layout) || buildField(layout);
  const start = closestCell(cells, a, r + 0.09),
    end = closestCell(cells, target, r + 0.09);
  parent.fill(-1);
  parent[start] = start;
  queue[0] = start;
  let length = 1;
  for (let i = 0; i < length && parent[end] < 0; i++) {
    const id = queue[i];
    for (const delta of directions) {
      const next = id + delta;
      if (parent[next] !== -1 || cells[next].margin < r + 0.09) continue;
      parent[next] = id;
      queue[length++] = next;
    }
  }
  if (parent[end] < 0) return null;
  // String-pull to the farthest visible waypoint, removing the lattice
  // corners before the steering and body rotation springs take over.
  let id = end;
  while (parent[id] !== start && obstructed(a, cells[id], layout, r + 0.04)) id = parent[id];
  return cells[id];
}

export function via(a, target, layout, dt) {
  const r = a.radius * 0.76;
  const path = a.waypoint;
  if (
    path &&
    (a.routeTimer -= dt) > 0 &&
    (target.x - a.goalX) ** 2 + (target.z - a.goalZ) ** 2 < 1.8 &&
    (a.x - path.x) ** 2 + (a.z - path.z) ** 2 > 0.2
  )
    return path;
  a.waypoint = null;
  if (!obstructed(a, target, layout, r + 0.04)) return null;
  a.goalX = target.x;
  a.goalZ = target.z;
  a.routeTimer = 0.46;
  a.waypoint = route(a, target, layout, r);
  return a.waypoint;
}

// A wide actor may be spawned or knocked between a wall and an object
// that leaves room for infantry only. Project onto the nearest accessible
// side of the pinch rather than oscillating between the two contacts.
export function resolvePinch(a, layout, r) {
  if (clearance(a.x, a.z, layout) >= r - 1e-6) return;
  const { cells } = fields.get(layout) || buildField(layout);
  const free = cells[closestCell(cells, a, r + 0.01)];
  let lo = 0,
    hi = 1;
  const dx = free.x - a.x,
    dz = free.z - a.z;
  for (let i = 0; i < 12; i++) {
    const t = (lo + hi) * 0.5;
    if (clearance(a.x + t * dx, a.z + t * dz, layout) < r) lo = t;
    else hi = t;
  }
  a.x += dx * hi;
  a.z += dz * hi;
}
