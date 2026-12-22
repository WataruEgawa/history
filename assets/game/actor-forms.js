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
  skin = [0.64, 0, 0, -1],
  hairFiber = [0.578, 0.027, 0, -3],
  lacquer = [0.38, 0.26, 0],
  gold = [0.33, 0.48, 0.014],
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
function surface(flashes, tone, stride) {
  const mat = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.flash = { value: flashes };
    shader.uniforms.stride = { value: stride };
    shader.uniforms.tone = { value: tone };
    shader.vertexShader =
      'attribute vec4 surface; varying vec4 vFinish; varying vec4 vWeave; uniform float flash[24];uniform float tone[24];uniform int stride;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n int unitIndex=int(skinIndex.x)/stride; vFinish = vec4(surface.xyz,flash[unitIndex]); vColor.rgb*=1.+tone[unitIndex]*vec3(1.,.87,.72); vWeave=vec4(uv,position.z,surface.w);',
      );
    shader.fragmentShader =
      'varying vec4 vFinish; varying vec4 vWeave;\n' +
      shader.fragmentShader.replace(
        '#include <metalnessmap_fragment>',
        `
    #include <metalnessmap_fragment>
    vec3 cell=fract(floor(vWeave.xyz*350.)*vec3(.1031,.11369,.13787));
    cell+=dot(cell,cell.yzx+19.19);
    float grain=fract((cell.x+cell.y)*cell.z)-.5;
    float footprint=length(fwidth(vWeave.xy));
    float visibility=1.-smoothstep(.009,.036,footprint);
    float motif=vWeave.w;
    float relief=0.;
    float woven=step(.66,vFinish.x)*step(-.5,motif);
    float fabric=step(.5,motif)+.59*woven;
    float warp=vWeave.y*51.+sin(vWeave.x*17.+vWeave.z*11.)+vWeave.z*9.;
    float ridge=abs(sin(warp+.4*sin(warp*1.76)));
    float wrinkle=(.27-smoothstep(.03,.329,ridge))*woven;
    float fibers=sin(vWeave.y*510.+2.*sin(vWeave.x*126.))*cos(vWeave.x*371.);
    if (motif< -2.5) {
      float strand=sin(613.*(vWeave.x+.39*vWeave.z)+2.37*sin(vWeave.y*22.));
      diffuseColor.rgb*=1.+strand*.197*visibility;
      relief=.041*strand;
    }
    if (motif<-.5 && motif>-1.5) {
      // Warm skin tones in the hollows. Skin does not receive the woven pattern.
      diffuseColor.rgb*=vec3(1.018,.977,.986);
    }
    if(motif>.5) {
      vec2 cellUV=vWeave.xy*vec2(4.,4.);
      vec2 phase=fract(cellUV)-.5;
      vec2 edge=abs(phase);
      float fade=1.-smoothstep(.016,.085,footprint);
      float line=max(.012,footprint*2.);
      vec3 textile=diffuseColor.rgb;
      if(motif<1.5) {
        float dark=sign(phase.x*phase.y)*smoothstep(0.,line,min(min(edge.x,edge.y),.5-max(edge.x,edge.y)));
        textile=mix(textile,vec3(.009,.018,.029),.49+.49*dark);
      } else if(motif<2.5) {
        textile*=1.-.42*step(.19,edge.x)-.32*step(.215,edge.y);
        float stripe=1.-smoothstep(.008,.022+line,abs(max(edge.x,edge.y)-.343));
        textile=mix(textile,vec3(.68,.43,.19),stripe*.68);
      } else if(motif<3.5) {
        float diamond=edge.x+edge.y;
        float silkMark=1.-smoothstep(.025,.034+line,abs(diamond-.23));
        textile=mix(textile,vec3(.84,.78,.57),max(silkMark,1.-step(.08,diamond))*.82);
      } else if(motif<4.5) {
        float strand=abs(fract((abs(phase.x*2.)-phase.y)*4.)-.5);
        textile*=.5+.5*smoothstep(.12,.39,strand);
      } else if(motif<5.5) {
        float petal=length(phase)-.109-.033*cos(6.*atan(phase.y,phase.x+.00001));
        textile=mix(textile,vec3(.64,.35,.06),.87*(1.-smoothstep(.017,.023+line,abs(petal))));
      } else if (motif<6.5) {
        float flake=fract(cellUV.y*3.+edge.x*1.37);
        textile*=.57+.65*smoothstep(0.,.43,flake);
      } else if (motif<7.5) {
        vec2 metal=cellUV*vec2(11.,14.);
        metal.x+=.5*mod(floor(metal.y),2.);
        vec2 link=fract(metal)-.5;
        float ring=abs(length(link)-.362);
        float highlight=(1.-smoothstep(.05,.153,ring))*(1.+link.y);
        relief=.11*highlight;
        textile*=mix(1.,.32+highlight,.93*(1.-smoothstep(.008,.032,footprint)));
      } else {
        vec2 folds=fract(vec2(cellUV.x+cellUV.y,cellUV.x-cellUV.y)*1.75);
        float seam=min(abs(folds.x-.5),abs(folds.y-.5));
        relief=.187*smoothstep(.01,.32,seam);
        textile*=.61+.45*smoothstep(.018,.14,seam);
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,textile,fade);
    }
    float clothGrain=grain*(.102+fabric*.13)+woven*(.052*fibers-.09*wrinkle);
    diffuseColor.rgb*=1.+visibility*clothGrain;
    relief+=woven*(.027*fibers-.069*wrinkle)+(.028+.08*woven)*grain;
    roughnessFactor=clamp(vFinish.x+.147*grain*visibility,.16,1.);
    metalnessFactor=vFinish.y;
    totalEmissiveRadiance+=vFinish.z*diffuseColor.rgb+max(0.,vFinish.w)*vec3(1.,.58,.22)+max(0.,-vFinish.w)*vec3(.14,.85,1.);
   `,
      );
    // Recover the surface gradient in screen space, fading away subpixel
    // weave on distant troops. No texture fetch or per-frame upload.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      vec3 flowX=dFdx(-vViewPosition),flowY=dFdy(-vViewPosition);
      vec3 dirX=cross(flowY,normal), dirY=cross(normal,flowX);
      float metric=dot(flowX,dirX);
      vec3 delta=dirX*dFdx(relief)+dirY*dFdy(relief);
      normal=normalize(normal-.0026*visibility*sign(metric)*delta/max(.0000003,abs(metric)));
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
    const creased =
      mat[0] > 0.66 &&
      sections.length >= 5 &&
      typeof bone === 'string' &&
      /^(arm|hand|chest|thigh|calf)/.test(bone);
    for (let r = 0; r < sections.length; r++) {
      const [y, w, d, z = 0, x = 0, ao = 1] = sections[r];
      const start = position.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          wave = folds * cos(pleats * a + r * 0.39),
          tension =
            creased && r > 0 && r < sections.length - 1
              ? 0.019 * sin(4 * a + 22 * y) + 0.016 * cos(7 * a - 15 * y)
              : 0,
          swell = 1 + wave + tension;
        const bind = typeof bone === 'function' ? bone(y, a) : bone;
        vertex(
          bind,
          c,
          mat,
          x + w * sin(a) * swell,
          y + tension * 0.226,
          z + d * cos(a) * swell,
          ao * (1 + wave * 2.6 + tension * 3),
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
    const uv = new Float32Array(2 * count);
    for (let i = 0; i < count; i++) {
      uv[2 * i] = restPosition[3 * i];
      uv[2 * i + 1] = restPosition[3 * i + 1];
    }
    attribute('uv', uv, 2);
    attribute('surface', finishes, 4);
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
    const mesh = new SkinnedMesh(geometry, surface(flashes, tone, stride));
    mesh.name = 'Warriors · ' + kind;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.bind(new Skeleton(bones), new Matrix4());
    scene.add(mesh);
    return {
      rigs,
      flashes,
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
  return { loft, oval, cord, sheet, build, joint, lock };
}
