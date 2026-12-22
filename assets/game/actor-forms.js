// Mesh construction in joint-local space. A costume is built once per
// archetype; all copies share a single palette of bone transforms and draw.
import {
  Color,
  Vector3,
  BufferGeometry,
  Float32BufferAttribute,
  Uint16BufferAttribute,
  Bone,
  Matrix4,
  Skeleton,
  SkinnedMesh,
  MeshStandardMaterial,
  DoubleSide,
} from './three.js';

const tau = Math.PI * 2;
const { cos, sin } = Math;
const shades = new Map();
function colour(c) {
  if (!shades.has(c)) shades.set(c, new Color(c));
  return shades.get(c);
}

// Per-vertex material channels let silk, skin, lacquer, gilt and spell
// light coexist in a single opaque, shadow-casting mesh.
export const silk = [0.77, 0.02, 0],
  skin = [0.64, 0, 0],
  lacquer = [0.38, 0.26, 0],
  gold = [0.33, 0.48, 0.014],
  leather = [0.64, 0.04, 0],
  jewel = [0.27, 0.18, 0.05],
  flame = [0.41, 0, 3.2];

function surface(flashes, stride) {
  const mat = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.flash = { value: flashes };
    shader.uniforms.stride = { value: stride };
    shader.vertexShader =
      'attribute vec3 surface; varying vec4 vFinish; varying vec3 vWeave; uniform float flash[24];uniform int stride;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vFinish = vec4(surface,flash[int(skinIndex.x)/stride]); vWeave = position;',
      );
    shader.fragmentShader =
      'varying vec4 vFinish; varying vec3 vWeave;\n' +
      shader.fragmentShader.replace(
        '#include <metalnessmap_fragment>',
        `
    #include <metalnessmap_fragment>
    vec3 cell=fract(floor(vWeave*350.)*vec3(.1031,.11369,.13787));
    cell+=dot(cell,cell.yzx+19.19);
    float grain=fract((cell.x+cell.y)*cell.z)-.5;
    float visibility=1.-smoothstep(.009,.045,length(fwidth(vWeave)));
    float thread=sin(vWeave.y*540.+2.*sin(vWeave.x*135.));
    diffuseColor.rgb*=1.+visibility*(grain*.20+.045*thread);
    roughnessFactor=clamp(vFinish.x+.08*grain*visibility,.16,1.);
    metalnessFactor=vFinish.y;
    totalEmissiveRadiance+=vFinish.z*diffuseColor.rgb+vFinish.w*vec3(1.,.58,.22);
   `,
      );
  };
  mat.customProgramCacheKey = () => 'garment';
  return mat;
}

export function sculpt(sides) {
  const position = [],
    colors = [],
    indices = [],
    weights = [],
    finishes = [],
    joints = [],
    names = new Map();
  function joint(name) {
    if (!names.has(name)) names.set(name, names.size);
    return names.get(name);
  }
  function vertex(bone, c, mat, x, y, z, shade = 1) {
    position.push(x, y, z);
    const color = colour(c);
    colors.push(color.r * shade, color.g * shade, color.b * shade);
    finishes.push(...mat);
    joints.push(joint(bone), 0, 0, 0);
    weights.push(1, 0, 0, 0);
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
    for (let r = 0; r < sections.length; r++) {
      const [y, w, d, z = 0, x = 0, ao = 1] = sections[r];
      const start = position.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          wave = folds * cos(pleats * a + r * 0.39),
          swell = 1 + wave;
        vertex(bone, c, mat, x + w * sin(a) * swell, y, z + d * cos(a) * swell, ao * (1 + wave * 2.6));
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
  const rest = [];
  function sheet(bone, c, mat, rows, axis = 2) {
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i],
        start = position.length / 3;
      for (const p of row) {
        if (Array.isArray(bone)) rest.push([position.length + axis, i * 0.2]);
        vertex(Array.isArray(bone) ? bone[i] : bone, c, mat, ...p);
      }
      if (i) connect(start - row.length, row.length, false);
    }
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
    attribute('surface', finishes, 3);
    attribute('skinIndex', joints, 4, stride);
    attribute('skinWeight', weights, 4);
    const index = new Uint16BufferAttribute(limit * indices.length, 1);
    if (count * limit > 65535) throw Error('Actor mesh exceeds vertex budget');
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
        bones.push(b);
        rig[name] = b.matrixWorld;
      }
      rigs.push(rig);
    }
    const flashes = new Float32Array(24);
    const mesh = new SkinnedMesh(geometry, surface(flashes, stride));
    mesh.name = 'Warriors · ' + kind;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.bind(new Skeleton(bones), new Matrix4());
    scene.add(mesh);
    return {
      rigs,
      flashes,
      mesh,
      count: 0,
      apply() {
        mesh.visible = this.count > 0;
        geometry.setDrawRange(0, this.count * indices.length);
        this.count = 0;
      },
    };
  }
  return { loft, oval, cord, sheet, build };
}
