// Mesh construction in joint-local space. A costume is built once per
// archetype; all copies share a single palette of bone transforms and draw.
import {
  Color,
  Vector3,
  BufferGeometry,
  Float32BufferAttribute,
  Uint16BufferAttribute,
  Uint8BufferAttribute,
  Bone,
  Matrix4,
  Skeleton,
  SkinnedMesh,
} from './three.js';
import { surface } from './actor-surface.js';

const tau = Math.PI * 2;
const { cos, sin, abs, min, max } = Math;
const shades = new Map();
function colour(c) {
  if (!shades.has(c)) shades.set(c, new Color(c));
  return shades.get(c);
}

// Per-vertex material channels let silk, skin, lacquer, gilt and spell
// light coexist in a single opaque, shadow-casting mesh.
export const silk = [0.77, 0.02, 0],
  skin = [0.59, 0, 0, -1],
  facial = [0.57, 0, 0, -4],
  ocular = [0.41, 0, 0, -5],
  damask = [0.626, 0.05, 0, 9],
  lamella = [0.35, 0.35, 0, 10],
  hairFiber = [0.453, 0.034, 0, -3],
  lacquer = [0.325, 0.37, 0],
  walnut = [0.43, 0.04, 0, 11],
  rosewood = [0.36, 0.06, 0, 12],
  gold = [0.302, 0.595, 0.016],
  leather = [0.64, 0.04, 0, -2],
  jewel = [0.27, 0.18, 0.05],
  flame = [0.41, 0, 3.2];

// Pattern numbers are stored in the same vertex channel as the surface.
// Their coordinates use the garment before animation, so seams move with it.
export const check = [0.81, 0.01, 0, 1],
  tartan = [0.94, 0, 0, 2],
  lozenge = [0.8, 0.01, 0, 3],
  braid = [0.73, 0.04, 0, 4],
  brocade = [0.68, 0.025, 0, 5],
  scales = [0.42, 0.29, 0, 6],
  mail = [0.52, 0.43, 0, 7],
  quilt = [0.83, 0, 0, 8];
const clamp = (x) => max(0, min(1, x));
const dip = (x) => max(0, 1 - x * x);

// Local contact shadows follow the joints, even on devices with no shadow
// map. Keep the upper face and outward-facing folds open to the light.
function cavity(bone, x, y, z) {
  if (typeof bone !== 'string') return 1;
  if (bone === 'chest') {
    const neck = clamp((y - 0.643) * 8) * clamp(2.5 - abs(x) * 12);
    const flank = dip((y - 0.452) * 3.7) * clamp((abs(x) - 0.105) * 6.5);
    const belt = dip((y - 0.165) * 16);
    return 1 - 0.56 * neck - 0.55 * flank - 0.33 * belt;
  }
  if (bone === 'head') return 1 - 0.35 * clamp((0.052 - y) * 20) * clamp((0.116 - z) * 11);
  if (bone.startsWith('foot')) return 0.49 + 0.51 * clamp((y + 0.124) * 8);
  const inner = bone.endsWith('-1') ? x : -x;
  if (bone.startsWith('arm')) return 1 - 0.37 * clamp(inner * 8.5) - 0.19 * dip((y - 0.042) * 10);
  if (bone.startsWith('hand')) return 1 - 0.32 * clamp((y + 0.145) * 6);
  if (bone.startsWith('thigh')) return (1 - 0.32 * clamp(inner * 7)) * (1 - 0.47 * clamp((y + 0.35) * 4.6));
  if (bone.startsWith('calf')) return 1 - 0.27 * clamp((y + 0.138) * 7) - 0.18 * clamp(inner * 9);
  return 1;
}

// Add rings only to cloth that needs a rounded silhouette and pronounced
// compressive folds. Interpolate radii and section centres along the axis.
function tailor(rows) {
  const result = [rows[0]];
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      b = rows[i],
      span = b[0] - a[0];
    const steps = min(4, Math.ceil(span / 0.047));
    for (let j = 1; j < steps; j++) {
      const row = [],
        u = j / steps;
      for (let k = 0; k < 6; k++) {
        const v0 = a[k] ?? (k === 5 ? 1 : 0),
          v1 = b[k] ?? (k === 5 ? 1 : 0);
        const curve =
          k === 1 || k === 2
            ? 0.16 * sin(u * Math.PI) * (v0 - (rows[i - 2]?.[k] ?? v0) + (v1 - (rows[i + 1]?.[k] ?? v1)))
            : 0;
        row.push(v0 + (v1 - v0) * u + curve);
      }
      result.push(row);
    }
    result.push(b);
  }
  return result;
}

export function sculpt(sides) {
  const position = [],
    colors = [],
    indices = [],
    weights = [],
    finishes = [],
    weather = [],
    joints = [],
    names = new Map();
  function joint(name) {
    if (!names.has(name)) names.set(name, names.size);
    return names.get(name);
  }
  function vertex(bone, c, mat, x, y, z, shade = 1) {
    position.push(x, y, z);
    // Worn cuffs and splashes follow the garment rather than world height.
    // Store the two cloak coordinates, cut and dust in four normalized bytes.
    const name = Array.isArray(bone) ? bone[0] : bone;
    const ground = name.startsWith('foot')
      ? 0.94 - y
      : name.startsWith('calf')
        ? 0.31 - y
        : name.startsWith('thigh')
          ? -0.07 - 0.62 * y
          : name === 'waist' || name.startsWith('hem') || name.startsWith('ankle')
            ? -0.04 - 0.74 * y
            : name.startsWith('hand')
              ? 0.13 - 0.43 * y
              : 0.04;
    weather.push(0, 0, 0, Math.round(255 * clamp(ground)));
    const color = colour(c);
    shade *= cavity(bone, x, y, z);
    colors.push(color.r * shade, color.g * shade, color.b * shade);
    finishes.push(mat[0], mat[1], mat[2], mat[3] ?? 0);
    if (Array.isArray(bone)) {
      // Four influences interpolate around and down a continuous garment.
      const [a, b, c, d, u, v] = bone;
      joints.push(joint(a), joint(b), joint(c), joint(d));
      weights.push((1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v);
    } else {
      joints.push(joint(bone), 0, 0, 0);
      weights.push(1, 0, 0, 0);
    }
  }
  function connect(start, n, closed = true) {
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = start + i,
        b = start + ((i + 1) % n);
      indices.push(a, b, a + n, b, b + n, a + n);
    }
  }
  // Horizontal cross-sections ordered bottom to top. Each row contains
  // height, lateral and sagittal radii, center z and x, and optional shade.
  function loft(bone, c, mat, sections, n = sides, folds = 0, pleats = 6) {
    const robe = typeof bone === 'function';
    const textile = mat[0] > 0.66 || mat === damask;
    const tailored = textile && sections.length >= 5 && (robe || /^(arm|hand|chest|thigh|calf)/.test(bone));
    const anatomy = mat === skin && sections.length >= 6 && /^(arm|thigh|calf)/.test(bone);
    if (tailored && sides >= 16) sections = tailor(sections);
    const first = sections[0][0],
      height = max(0.001, sections.at(-1)[0] - first);
    const mirrored = typeof bone === 'string' && bone.endsWith('-1') ? -1 : 1;
    for (let r = 0; r < sections.length; r++) {
      const [y, w, d, z = 0, x = 0, ao = 1] = sections[r];
      const start = position.length / 3;
      const u = clamp((y - first) / height),
        taper = sin(Math.PI * u);
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          side = sin(a),
          front = cos(a);
        let wave = folds * cos(pleats * a + r * 0.39),
          crimp = 0,
          tint = 1,
          rise = 0;
        if (robe) {
          // The two stitched bands and the fabric share a common pleat
          // phase so the raised edges remain attached as the hem sways.
          const phase = pleats * a + sin(3 * a + 0.7) + 0.63 * sin(2.2 * y + a);
          const trough = max(0, -cos(phase));
          wave =
            mat === lamella || (pleats === 8 && mat === braid)
              ? 0.012 * cos(8 * a)
              : (folds + 0.017) * (0.89 * cos(phase) - 0.51 * trough * trough + 0.24 * sin(2 * phase));
          rise = 0.012 * sin(3 * a + 0.36) + 0.004 * cos(phase);
          tint = 1 - 0.35 * trough * trough;
        } else if (tailored) {
          const turn = a * mirrored;
          const lengthwise = cos(pleats * turn + 0.79 * sin(y * 6.2) + 0.53 * sin(3 * turn - 2.2 * y));
          const tuck = cos(y * 47 + 3.5 * sin(2 * turn + 3 * y) + 0.88 * sin(5 * turn));
          const valley = max(0, -lengthwise);
          wave = folds * (lengthwise - 0.51 * valley * valley);
          crimp = taper * (0.052 * tuck + 0.036 * sin(3 * turn + 22 * y) + 0.025 * cos(6 * turn - 17 * y));
          rise = taper * (0.016 * sin(3 * turn + 8 * y) + 0.005 * tuck);
          tint = 1 - 0.37 * valley * valley * (0.5 + 0.5 * taper) - 0.136 * max(0, -tuck);
        } else if (anatomy) {
          const muscle = bone.startsWith('calf') ? -front : front;
          crimp = taper * (0.072 * muscle + 0.032 * cos(3 * a + 6 * y));
          tint = 1 - 0.17 * dip((u - 0.14) * 8);
        }
        const swell = 1 + wave + crimp;
        const bind = robe ? bone(y, a) : bone;
        vertex(
          bind,
          c,
          mat,
          x + w * side * swell,
          y + rise,
          z + d * front * swell,
          ao * tint * max(0.34, 1 + wave * 2.5 + crimp * 2.7),
        );
      }
      if (r) connect(start - n, n);
    }
  }
  function oval(bone, c, mat, x, y, z, w, h, d, n = sides, rows = 4) {
    const profile = [];
    for (let i = 0; i <= rows; i++) {
      const a = (i / rows - 0.5) * Math.PI,
        s = Math.max(0.001, cos(a));
      profile.push([y + h * sin(a), s * w, s * d, z, x, i === 0 ? 0.63 : 1]);
    }
    loft(bone, c, mat, profile, n);
  }
  // Curved locks of hair, lacing, horns and raised trim. Transport the
  // section frame along the curve so the strip won't twist at a bend.
  function cord(bone, c, mat, points, n = 5) {
    const v = points.map((p) => new Vector3(p[0], p[1], p[2]));
    const normal = new Vector3(),
      binormal = new Vector3(),
      tangent = new Vector3();
    for (let j = 0; j < v.length; j++) {
      tangent.subVectors(v[Math.min(j + 1, v.length - 1)], v[Math.max(0, j - 1)]).normalize();
      if (j === 0) normal.set(0, 0, 1);
      normal.addScaledVector(tangent, -normal.dot(tangent));
      if (normal.lengthSq() < 0.001) normal.set(0, 1, 0).cross(tangent);
      normal.normalize();
      binormal.crossVectors(tangent, normal);
      const start = position.length / 3,
        center = v[j],
        r = points[j][3];
      for (let k = 0; k < n; k++) {
        const a = (tau * k) / n,
          s = cos(a) * r,
          t = sin(a) * (points[j][4] ?? r);
        vertex(
          bone,
          c,
          mat,
          center.x + s * normal.x + t * binormal.x,
          center.y + s * normal.y + t * binormal.y,
          center.z + s * normal.z + t * binormal.z,
          points[j][5] ?? 1,
        );
      }
      if (j) connect(start - n, n);
    }
  }
  // Subdivide the centerline of a hanging lock with a cubic spline.
  // The section radii are interpolated linearly to preserve thin tips.
  function lock(bone, color, path, width = 5) {
    const points = [];
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[Math.max(0, i - 1)],
        b = path[i],
        c = path[i + 1],
        d = path[Math.min(i + 2, path.length - 1)];
      points.push(
        b,
        b.map((value, j) => (j < 3 ? (-a[j] + 9 * value + 9 * c[j] - d[j]) / 16 : (value + c[j]) * 0.5)),
      );
    }
    points.push(path.at(-1));
    cord(bone, color, hairFiber, points, width);
  }
  const rest = [],
    scarfUV = [];
  function sheet(bone, c, mat, rows, axis = 2, step = 0.2, embroidered = false) {
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i],
        start = position.length / 3;
      for (const p of row) {
        if (Array.isArray(bone) && step) {
          const arc = i * step;
          rest.push([position.length + axis, arc]);
          if (axis === 2) scarfUV.push([position.length / 3, -arc]);
        }
        vertex(Array.isArray(bone) ? bone[i] : bone, c, mat, ...p);
        if (embroidered) {
          // The dense base sheet and trim use the same bones. Only the base
          // needs the emblem; give it coordinates independent of folds.
          const j = position.length / 3 - start - 1;
          const u = i / (rows.length - 1);
          weather[weather.length - 4] = Math.round((255 * j) / (row.length - 1));
          weather[weather.length - 3] = Math.round(255 * u);
          weather[weather.length - 2] = axis === 2 ? 128 : 255;
          weather[weather.length - 1] = Math.round((axis === 2 ? 29 : 102) * u * u);
        }
      }
      if (i) connect(start - row.length, row.length, false);
    }
  }
  // Smooth a drape in motion using a quadratic B-spline on three adjacent
  // cloth joints. Two of the four skinning weights share the middle bone.
  function train(bones, c, mat, rows, axis = 1, embroidered = false) {
    const chain = [],
      folds = [];
    const last = bones.length - 1;
    for (let i = -1; i < last; i++) {
      for (let j = 0; j < (i === last - 1 ? 4 : 3); j++) {
        const t = j / 3;
        const sum = 0.5 + t,
          discr = Math.sqrt(sum * sum - 2 * t * t);
        const a = max(0, i),
          b = i + 1,
          d = min(last, i + 2);
        chain.push([bones[a], bones[b], bones[b], bones[d], (sum + discr) / 2, (sum - discr) / 2]);
        const wa = 0.5 * (1 - t) * (1 - t),
          wd = 0.5 * t * t;
        folds.push(
          rows[b].map((point, k) =>
            point.map((v, q) => v * (1 - wa - wd) + rows[a][k][q] * wa + rows[d][k][q] * wd),
          ),
        );
      }
    }
    sheet(chain, c, mat, folds, axis, 0.2 / 3, embroidered);
  }
  function build(scene, kind, limit) {
    const stride = names.size,
      count = position.length / 3;
    const geometry = new BufferGeometry();
    // Calculate normals on one unfurled garment, before the vertices
    // occupy their individual joint spaces. Reuse them for the crowd.
    const prototype = new BufferGeometry();
    const restPosition = position.slice();
    for (const [index, length] of rest) restPosition[index] -= length;
    prototype.setAttribute('position', new Float32BufferAttribute(restPosition, 3));
    prototype.setIndex(indices);
    prototype.computeVertexNormals();
    function attribute(key, values, itemSize, jointOffset = 0) {
      const attr = jointOffset
        ? new Uint16BufferAttribute(limit * values.length, itemSize)
        : new Float32BufferAttribute(limit * values.length, itemSize);
      for (let i = 0; i < limit; i++) {
        const start = i * values.length;
        attr.array.set(values, start);
        if (jointOffset) for (let j = start; j < start + values.length; j++) attr.array[j] += i * jointOffset;
      }
      geometry.setAttribute(key, attr);
    }
    attribute('position', position, 3);
    attribute('color', colors, 3);
    attribute('normal', prototype.attributes.normal.array, 3);
    const uv = new Float32Array(2 * count);
    for (let i = 0; i < count; i++) {
      uv[2 * i] = restPosition[3 * i];
      uv[2 * i + 1] = restPosition[3 * i + 1];
    }
    for (const [index, v] of scarfUV) uv[2 * index + 1] = v;
    attribute('uv', uv, 2);
    attribute('surface', finishes, 4);
    const wear = new Uint8BufferAttribute(limit * weather.length, 4, true);
    for (let i = 0; i < limit; i++) wear.array.set(weather, i * weather.length);
    geometry.setAttribute('wear', wear);
    attribute('skinIndex', joints, 4, stride);
    attribute('skinWeight', weights, 4);
    const index = new Uint16BufferAttribute(limit * indices.length, 1);
    if (count * limit > 65535)
      throw Error('Actor mesh exceeds vertex budget for ' + kind + ': ' + count * limit);
    for (let i = 0; i < limit; i++)
      for (let j = 0; j < indices.length; j++) index.array[indices.length * i + j] = indices[j] + count * i;
    geometry.setIndex(index);
    prototype.dispose();
    const bones = [],
      rigs = [];
    for (let i = 0; i < limit; i++) {
      const rig = {};
      for (const name of names.keys()) {
        const b = new Bone();
        b.name = name;
        bones.push(b);
        rig[name] = b.matrixWorld;
      }
      rigs.push(rig);
    }
    const flashes = new Float32Array(24);
    const tone = new Float32Array(24);
    const expression = new Float32Array(24);
    const mesh = new SkinnedMesh(geometry, surface(scene, flashes, tone, stride, expression));
    mesh.name = 'Warriors · ' + kind;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.bind(new Skeleton(bones), new Matrix4());
    scene.add(mesh);
    return {
      rigs,
      flashes,
      expression,
      tone,
      mesh,
      count: 0,
      apply() {
        mesh.visible = this.count > 0;
        geometry.setDrawRange(0, this.count * indices.length);
        this.count = 0;
      },
    };
  }
  return { loft, oval, cord, sheet, train, build, joint, lock };
}
