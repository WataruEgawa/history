// Named keepsakes for the second objective. The first objective uses the
// marker roles from the route, and supplies use the names on the action bar.
import { inherit } from './variants.js';
const { sin, cos, min, max, PI } = Math;
const tau = 2 * PI;
const sides = [-1, 1];
const quest = {
  'jp-honnoji': 'beacon',
  'gr-marathon': 'wreath',
  'mx-fall': 'sun',
  'tn-carthage': 'chart',
  'fr-alesia': 'letter',
  'gb-hastings': 'cloth',
  'iq-mongols': 'folio',
  'jp-bunei': 'beacon',
  'tr-istanbul': 'key',
  'in-panipat': 'stone',
  'pe-cajamarca': 'knots',
  'et-adwa': 'lyre',
};
inherit(quest, 'quest');

const gold = 0xf5c06c,
  pale = 0xffe7ac,
  brass = 0xbb722c,
  bronze = 0x724331,
  wood = 0x692e1d,
  black = 0x232029,
  lapis = 0x113954,
  jade = 0x21a89c,
  aqua = 0x57e9fd,
  green = 0x49e5ac,
  amber = 0xffb249,
  ruby = 0xac3029,
  ivory = 0xffedba,
  ink = 0x4e3029;

// Assemble indexed templates lazily. Geometry is packed into a single mesh
// when the visible inventory changes. The moving poses are uniforms.
function model(T, name) {
  const positions = [],
    normals = [],
    colors = [],
    indices = [];
  const brush = new T.Color();
  function piece(geo, c, x = 0, y = 0, z = 0, polish = 0) {
    const start = positions.length / 3;
    const p = geo.attributes.position,
      n = geo.attributes.normal;
    brush.set(c);
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z);
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
      colors.push(brush.r, brush.g, brush.b, polish);
    }
    if (geo.index) for (const i of geo.index.array) indices.push(i + start);
    else for (let i = 0; i < p.count; i++) indices.push(i + start);
    geo.dispose();
  }
  function box(c, x, y, z, w, h, d, angle = 0, polish = 0) {
    piece(new T.BoxGeometry(w, h, d).rotateZ(angle), c, x, y, z, polish);
  }
  function bar(c, x1, y1, x2, y2, z, thickness, polish = 0) {
    box(
      c,
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      z,
      Math.hypot(x2 - x1, y2 - y1),
      thickness,
      thickness,
      Math.atan2(y2 - y1, x2 - x1),
      polish,
    );
  }
  function drum(c, y, r, h, top = r, n = 10, shine = 1) {
    piece(new T.CylinderGeometry(top, r, h, n), c, 0, y, 0, shine);
  }
  function band(c, r, gauge, y = 0, z = 0, horizontal = false) {
    const ring = new T.TorusGeometry(r, gauge, 5, 18);
    if (horizontal) ring.rotateX(PI * 0.5);
    piece(ring, c, 0, y, z, 1);
  }
  function jewel(c, x, y, z, w, h, angle = 0, shine = 2) {
    piece(new T.OctahedronGeometry(1).scale(w, h, w * 0.74).rotateZ(angle), c, x, y, z, shine);
  }
  function rod(y, length, r, c) {
    piece(new T.CylinderGeometry(r, r, length, 10).rotateZ(PI * 0.5), c, 0, y, 0, 1);
    for (const s of sides) jewel(gold, s * length * 0.5, y, 0, 0.085, 0.086, 0, 1);
  }

  // A cool, unlit cage turns to amber from within as the player arrives.
  if (name === 'beacon') {
    drum(black, -0.442, 0.127, 0.144, 0.283, 8);
    drum(gold, -0.373, 0.348, 0.067, 0.355, 8);
    drum(wood, -0.302, 0.341, 0.066, 0.32, 8);
    drum(amber, 0.023, 0.297, 0.622, 0.33, 8, 3);
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8;
      box(bronze, 0.322 * sin(a), 0.024, 0.322 * cos(a), 0.053, 0.652, 0.052);
    }
    for (const y of [-0.214, 0.236]) band(gold, 0.327, 0.018, y, 0, true);
    drum(brass, 0.343, 0.393, 0.098, 0.379, 8);
    drum(black, 0.47, 0.464, 0.194, 0.13, 8);
    drum(gold, 0.59, 0.11, 0.051, 0.104, 8);
    band(brass, 0.116, 0.026, 0.681);
    jewel(gold, 0, -0.567, 0, 0.074, 0.136);
  } else if (name === 'seal') {
    // Shards sit at different angles so the polished fracture faces catch
    // the light independently of the dark faces of the central crystal.
    jewel(0x211734, 0, 0.019, 0, 0.382, 0.792, -0.11, 0.37);
    jewel(0x663b7d, -0.263, -0.12, 0.073, 0.181, 0.527, 0.37, 4);
    jewel(0x382249, 0.29, -0.11, 0.027, 0.14, 0.477, -0.43, 4);
    jewel(0xd58bff, 0.029, -0.009, 0.292, 0.095, 0.316, -0.14);
    for (const s of sides) {
      piece(
        new T.TorusGeometry(0.462, 0.027, 5, 18).rotateX(PI * 0.49).rotateZ(s * 0.37),
        bronze,
        0,
        0,
        0,
        1,
      );
      jewel(0xaf7ad6, s * 0.54, 0.21, 0, 0.044, 0.148, -s * 0.31, 2);
    }
  } else if (name === 'carry') {
    box(wood, 0, -0.035, 0, 1.06, 0.68, 0.728);
    for (let i = 0; i < 4; i++) box(brass, 0, -0.297 + i * 0.168, 0.369, 1.043, 0.151, 0.026);
    box(brass, 0, 0.332, 0, 1.071, 0.154, 0.714);
    for (const s of sides) {
      box(wood, s * 0.501, 0.381, 0, 0.047, 0.086, 0.661, 0.139 * s);
      box(bronze, s * 0.189, -0.041, 0.388, 0.225, 0.251, 0.021, 0, 1);
      box(wood, s * 0.189, -0.041, 0.404, 0.192, 0.214, 0.023);
      box(gold, s * 0.189, -0.041, 0.418, 0.101, 0.106, 0.015, PI / 4, 1);
    }
    box(gold, 0, 0.418, 0, 0.997, 0.041, 0.659, 0, 1);
    box(black, 0, 0.117, 0, 1.08, 0.045, 0.742);
    for (const s of sides) {
      box(gold, 0, s * 0.318, 0, 1.113, 0.075, 0.785, 0, 1);
      box(pale, s * 0.373, 0.018, 0, 0.081, 0.856, 0.792, 0, 1);
      for (const y of [-0.21, 0.247]) jewel(bronze, s * 0.373, y, 0.406, 0.041, 0.038, 0, 1);
    }
    box(lapis, 0, 0.05, 0.39, 0.248, 0.301, 0.065);
    box(gold, 0, 0.044, 0.433, 0.176, 0.179, 0.044, PI / 4, 1);
    jewel(aqua, 0, 0.052, 0.469, 0.077, 0.092);
  } else if (name === 'return') {
    drum(brass, -0.508, 0.275, 0.117, 0.335);
    drum(bronze, -0.391, 0.302, 0.139, 0.173);
    drum(gold, -0.272, 0.158, 0.118, 0.313);
    for (const a of [-0.61, 0.61])
      piece(new T.TorusGeometry(0.423, 0.031, 5, 22).rotateY(a), pale, 0, 0.17, 0, 1);
    jewel(0x428ff5, 0, 0.15, 0, 0.253, 0.411);
    jewel(aqua, 0, 0.212, 0.183, 0.103, 0.251);
    jewel(aqua, 0, 0.65, 0, 0.061, 0.112);
  } else if (name === 'trail') {
    for (const s of sides) {
      box(bronze, s * 0.453, -0.064, 0, 0.134, 0.969, 0.195);
      for (const y of [-0.53, 0.294]) box(gold, s * 0.453, y, 0, 0.189, 0.086, 0.269, 0, 1);
      bar(gold, s * 0.558, 0.344, 0, 0.669, 0, 0.122, 1);
      for (const y of [-0.17, 0.082]) bar(aqua, s * 0.234, y - 0.062, 0, y + 0.117, 0.041, 0.075, 2);
    }
    jewel(pale, 0, 0.665, 0.061, 0.122, 0.145);
  } else if (name === 'chart' || name === 'folio' || name === 'letter' || name === 'cloth') {
    const chart = name === 'chart',
      cloth = name === 'cloth',
      letter = name === 'letter';
    const w = chart || letter ? 0.558 : 0.422,
      h = letter ? 0.361 : 0.523;
    box(ink, 0, 0, -0.017, w * 2 + 0.026, h * 2 + 0.039, 0.065);
    box(cloth ? ruby : ivory, 0, 0, 0.019, w * 2, h * 2, 0.029, 0, cloth ? 0 : -1);
    for (const s of sides) {
      box(cloth ? gold : brass, s * (w - 0.05), 0, 0.036, 0.026, h * 2 - 0.079, 0.008);
      box(cloth ? gold : brass, 0, s * (h - 0.05), 0.036, 2 * w - 0.079, 0.025, 0.009);
    }
    if (chart || cloth) {
      rod(h, 2 * w + 0.196, 0.076, wood);
      if (chart) rod(-h, 2 * w + 0.196, 0.076, wood);
    }
    if (chart) {
      const edges = [-0.214, -0.304, -0.194, -0.259, -0.104, -0.073, -0.188, -0.057];
      for (let i = 0; i < edges.length - 1; i++) {
        const y = -0.419 + i * 0.119;
        bar(ink, edges[i], y, edges[i + 1], y + 0.119, 0.055, 0.021);
        bar(brass, edges[i] - 0.047, y, edges[i + 1] - 0.047, y + 0.119, 0.05, 0.011);
        const x = 0.053 + 0.098 * sin(i);
        box(ruby, x, y + 0.064, 0.051, 0.034, 0.067, 0.014, 0.51 * cos(i));
        if (i < 4) bar(brass, 0.238, y + 0.021, 0.397, y + 0.019, 0.049, 0.013);
      }
      piece(new T.TorusGeometry(0.132, 0.011, 4, 14), brass, 0.315, 0.248, 0.061);
      jewel(lapis, 0.315, 0.248, 0.058, 0.059, 0.165, 0.27, 1);
      jewel(lapis, 0.315, 0.248, 0.06, 0.041, 0.123, 1.84, 1);
      jewel(gold, -0.022, -0.317, 0.076, 0.089, 0.098);
    } else if (letter) {
      for (const s of sides) bar(bronze, s * 0.498, 0.297, 0, -0.136, 0.048, 0.031);
      box(brass, 0, 0, 0.05, 0.046, 0.73, 0.025);
      piece(new T.CylinderGeometry(0.146, 0.134, 0.058, 10).rotateX(PI * 0.5), ruby, 0, -0.034, 0.081);
      jewel(gold, 0, -0.03, 0.113, 0.061, 0.084, 0, 1);
    } else if (cloth) {
      for (const scale of [0.232, 0.133])
        box(scale > 0.2 ? gold : lapis, 0, 0.096, 0.07, 2 * scale, 2 * scale, 0.039, PI * 0.25, 1);
      for (let i = -3; i <= 3; i++) box(pale, i * 0.121, -0.549, 0.029, 0.053, 0.232, 0.051);
      jewel(aqua, 0, 0.099, 0.124, 0.081, 0.1);
    } else {
      for (let i = 0; i < 8; i++) {
        const y = 0.206 - i * 0.079;
        const width = 0.174 + 0.072 * sin(i * 8);
        box(i % 3 === 0 ? ruby : ink, 0.258 - width * 0.5, y, 0.043, width, 0.021, 0.012);
        box(ink, -0.194, y, 0.043, 0.134, 0.017, 0.012);
        box(i % 2 ? ruby : ink, -0.061, y + 0.004, 0.042, 0.082, 0.026, 0.014, -0.096);
        for (let j = 0; j < 3; j++)
          box(ink, 0.081 * j - 0.047, y + 0.024, 0.042, 0.021, 0.016, 0.012, PI * 0.17);
      }
      box(lapis, 0, 0.336, 0.057, 0.586, 0.11, 0.029);
      jewel(gold, 0, 0.34, 0.092, 0.081, 0.078);
      for (const s of sides) box(gold, s * 0.211, 0.34, 0.088, 0.061, 0.061, 0.036, PI / 4);
      box(ruby, 0.227, -0.462, 0, 0.066, 0.302, 0.046);
    }
  } else if (name === 'knots') {
    rod(0.439, 1.04, 0.053, brass);
    const strands = [jade, ruby, brass, lapis, amber];
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.177,
        y = -0.343 - 0.136 * (1 + sin(i * 4.6));
      const c = strands[i];
      bar(pale, x, 0.448, x - 0.026, y, 0, 0.047);
      for (let j = 0; j < 3; j++) {
        const h = 0.286 + j * (y - 0.288) * 0.43;
        piece(new T.CylinderGeometry(0.068, 0.061, 0.107, 6).rotateZ(0.23), c, x - 0.01, h, 0.014);
        piece(
          new T.CylinderGeometry(0.068, 0.066, 0.028, 6).rotateZ(-0.21),
          gold,
          x - 0.01,
          h - 0.035,
          0.014,
          1,
        );
      }
      jewel(c, x - 0.026, y, 0, 0.069, 0.154, 0.02, 1);
    }
  } else if (name === 'wreath') {
    for (const s of sides) {
      for (let i = 0; i < 8; i++) {
        const a = -1.48 + i * 0.393;
        const x = s * 0.484 * cos(a),
          y = 0.468 * sin(a);
        jewel(i % 2 ? gold : pale, x, y, 0.029, 0.083, 0.215, s * (a - 0.46), 1);
        if (i < 7) bar(brass, x, y, s * 0.484 * cos(a + 0.393), 0.468 * sin(a + 0.393), 0, 0.044);
      }
    }
    jewel(lapis, 0, -0.433, 0.094, 0.141, 0.188, 0.12, 1);
    jewel(aqua, 0, 0.04, 0, 0.158, 0.302);
  } else if (name === 'sun') {
    piece(new T.CylinderGeometry(0.467, 0.47, 0.133, 16).rotateX(PI * 0.5), jade);
    band(brass, 0.486, 0.049);
    band(gold, 0.358, 0.033, 0, 0.088);
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12;
      box(j % 2 ? brass : gold, sin(a) * 0.499, cos(a) * 0.499, 0.041, 0.088, 0.223, 0.125, -a, 1);
    }
    box(lapis, 0, 0, 0.077, 0.389, 0.389, 0.094, PI / 4);
    box(gold, 0, 0, 0.13, 0.281, 0.281, 0.074, PI / 4, 1);
    jewel(aqua, 0, 0, 0.187, 0.136, 0.156);
  } else if (name === 'stone') {
    drum(bronze, -0.488, 0.411, 0.161, 0.37, 6);
    drum(gold, -0.384, 0.35, 0.063, 0.32, 6);
    drum(lapis, 0.014, 0.299, 0.782, 0.218, 6);
    drum(brass, 0.442, 0.27, 0.117, 0.302, 6);
    drum(bronze, 0.58, 0.336, 0.174, 0.099, 6);
    jewel(pale, 0, 0.717, 0, 0.082, 0.118);
    for (const s of sides) bar(gold, s * 0.181, 0.184, 0, 0.311, 0.25, 0.046, 1);
    jewel(aqua, 0, 0.014, 0.271, 0.085, 0.176);
  } else if (name === 'key') {
    band(gold, 0.249, 0.059, 0.367);
    bar(brass, 0, 0.165, 0, -0.558, 0, 0.108, 1);
    for (const y of [-0.313, -0.512]) bar(gold, 0, y, 0.239, y, 0, 0.098, 1);
    jewel(aqua, 0, 0.359, 0, 0.093, 0.133);
  } else if (name === 'lyre') {
    rod(0.357, 0.834, 0.047, gold);
    for (const s of sides) bar(brass, s * 0.404, 0.451, s * 0.302, -0.354, 0, 0.081, 1);
    for (let i = -2; i <= 2; i++) bar(pale, 0.139 * i, 0.367, 0.097 * i, -0.398, 0.036, 0.021);
    box(wood, 0, -0.354, 0, 0.67, 0.239, 0.218);
    jewel(aqua, 0, -0.375, 0.123, 0.093, 0.134);
  } else if (name === 'mend') {
    const profile = [
      [0, -0.311],
      [0.134, -0.311],
      [0.242, -0.204],
      [0.251, -0.034],
      [0.107, 0.15],
      [0.107, 0.227],
      [0, 0.227],
    ];
    piece(
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        10,
      ),
      green,
      0,
      0,
      0,
      2,
    );
    drum(gold, 0.237, 0.14, 0.085, 0.135);
    drum(wood, 0.324, 0.081, 0.107, 0.091);
    for (const y of [-0.242, 0.13]) band(brass, y > 0 ? 0.123 : 0.22, 0.026, y, 0, true);
    jewel(ivory, 0, -0.102, 0.233, 0.084, 0.136);
  } else if (name === 'ward') {
    jewel(lapis, 0, 0, 0, 0.294, 0.429, 0, 1);
    band(gold, 0.225, 0.037, 0, 0.086);
    jewel(aqua, 0, 0.017, 0.156, 0.169, 0.306);
    for (const s of sides) jewel(pale, 0, 0.352 * s, 0.094, 0.061, 0.085);
  } else if (name === 'haste') {
    // Tapering vanes meet a fine central shaft. Cut the silhouette into
    // small overlapping barbs so the feather reads at a distance.
    const shaft = (x, y) => [x * 0.84 + y * 0.545, y * 0.84 - x * 0.545];
    for (const side of sides) {
      for (let i = 0; i < 6; i++) {
        const a = -0.275 + i * 0.099;
        const length = (0.149 - 0.013 * (i - 2) ** 2) * (side < 0 ? 1 : 0.82);
        const vane = new T.Shape();
        vane.moveTo(0, a);
        vane.quadraticCurveTo(side * length * 0.76, a + 0.041, side * length, a + 0.145);
        vane.lineTo(side * length * 0.93, a + 0.229);
        vane.lineTo(0, a + 0.116);
        const geo = new T.ExtrudeGeometry(vane, { depth: 0.027, bevelEnabled: false, curveSegments: 3 });
        piece(geo.rotateZ(-0.577), i % 2 ? gold : amber, 0, 0, i * 0.005, 1);
        const [x, y] = shaft(0, a + 0.051),
          [x2, y2] = shaft(side * length, a + 0.168);
        bar(pale, x, y, x2, y2, 0.055, 0.014, 1);
      }
    }
    bar(pale, -0.222, -0.342, 0.224, 0.346, 0.074, 0.026, 1);
    jewel(gold, 0.224, 0.349, 0.03, 0.059, 0.135, -0.547, 1);
  } else {
    // A free healing drop is deliberately distinct from a stored flask.
    jewel(green, 0, 0, 0, 0.205, 0.372, 0.039);
    band(pale, 0.18, 0.019, 0, 0, true);
    jewel(ivory, 0, -0.033, 0.124, 0.045, 0.152);
  }
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(colors),
    indices: new Uint16Array(indices),
    size: positions.length / 3,
  };
}

const limit = 20;
const capacity = 16384;
function dynamic(T, geo, name, width, size) {
  const attr = new T.BufferAttribute(new Float32Array(width * size), width);
  geo.setAttribute(name, attr.setUsage(T.DynamicDrawUsage));
  return attr;
}
function upload(attr, n) {
  attr.clearUpdateRanges();
  attr.addUpdateRange(0, attr.itemSize * n);
  attr.needsUpdate = true;
}

function artifacts(T, scene) {
  const geometry = new T.BufferGeometry();
  const point = dynamic(T, geometry, 'position', 3, capacity);
  const normal = dynamic(T, geometry, 'normal', 3, capacity);
  const color = dynamic(T, geometry, 'paint', 4, capacity);
  const slot = dynamic(T, geometry, 'slot', 1, capacity);
  const index = new T.BufferAttribute(new Uint16Array(capacity * 6), 1);
  geometry.setIndex(index.setUsage(T.DynamicDrawUsage));
  const poses = Array.from({ length: limit }, () => new T.Matrix4());
  const states = Array.from({ length: limit }, () => new T.Vector2());
  // A soft fill and a moving rim keep the miniature engravings legible in
  // both smoky courtyards and full sun. The fourth channel is the finish.
  const material = new T.ShaderMaterial({
    uniforms: { poses: { value: poses }, states: { value: states } },
    vertexShader: `
      uniform mat4 poses[${limit}];
      uniform vec2 states[${limit}];
      attribute float slot;
      attribute vec4 paint;
      varying vec3 pigment,face,eye,local;
      varying float coat;
      void main(){
        int i=int(slot);
        vec2 state=states[i];
        mat4 pose=poses[i];
        local=position;
        if(state.x<0.)local.x+=.061*max(0.,.429-position.y)*sin(state.y+position.x*5.);
        if(paint.w>3.5) {
          local.x+=sign(position.x)*state.x*.21;
          local.y+=state.x*.068*sin(state.y+position.x);
        }
        vec4 world=pose*vec4(local,1.);
        vec3 n=normalize(mat3(pose)*normal);
        face=n;
        eye=normalize(cameraPosition-world.xyz);
        vec3 key=normalize(vec3(-.54,.81,.51));
        float rim=pow(max(0.,1.-abs(dot(n,eye))),2.);
        coat=paint.w;
        float polish=pow(max(0.,dot(n,normalize(key+eye))),19.);
        vec3 base=paint.rgb;
        float diffuse=.32+.75*max(0.,dot(n,key))+.18*n.y;
        pigment=base*diffuse + vec3(.13,.21,.25)*rim*.36;
        if(coat>.5) pigment+=vec3(1.,.78,.46)*polish*.67+base*rim*.43;
        if(coat>1.5) pigment+=base*(.31+.14*sin(state.y));
        if(coat>3.5) pigment+=state.x*vec3(.36,.052,.43);
        else if(coat>2.5) {
          vec3 wick=mix(vec3(.09,.36,.5),vec3(1.74,.61,.098),state.x);
          pigment=wick*(.96+.13*sin(state.y*3.25)+.29*max(0.,dot(n,eye)));
        }
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      varying vec3 pigment,face,eye,local;
      varying float coat;
      float grain(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1033,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      void main(){
        vec3 color=pigment;
        vec2 uv=local.xy+local.z*vec2(.6,.22);
        float fleck=grain(floor(uv*137.));
        if(coat<0.){
          // Darker fibres and foxing around the edges of parchment.
          float age=smoothstep(.265,.557,max(abs(uv.x),abs(uv.y)));
          float pulp=grain(floor(uv*vec2(36.,83.)));
          color*=mix(vec3(.97,.93,.83),vec3(.92,.62,.37),age);
          color*=.76+.17*pulp+.15*fleck;
        }else if(coat>.5 && coat<1.5){
          vec3 reflection=reflect(-normalize(eye),normalize(face));
          float bright=smoothstep(.36,.87,abs(reflection.y-.25*reflection.x));
          color*=.55+bright*.56+.13*fleck;
          color+=vec3(.32,.204,.098)*pow(bright,4.);
        }else if(coat>2.5){
          float fibre=step(.84,fract(local.y*12.));
          color*=.94+.12*fleck-.12*fibre;
        }else color*=.87+.16*fleck;
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
    side: T.DoubleSide,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Keepsakes and supplies';
  mesh.frustumCulled = mesh.visible = false;
  scene.add(mesh);

  const cache = new Map(),
    pieces = [];
  const pose = new T.Object3D();
  let count = 0,
    changed = false;
  function add(name, x, y, z, scale, yaw, roll, pitch, active, beat) {
    if (count >= limit) return;
    if (!cache.has(name)) cache.set(name, model(T, name));
    const shape = cache.get(name);
    if (shape !== pieces[count]) {
      pieces[count] = shape;
      changed = true;
    }
    pose.position.set(x, y, z);
    pose.rotation.set(pitch, yaw, roll, 'YXZ');
    pose.scale.setScalar(scale);
    pose.updateMatrix();
    poses[count].copy(pose.matrix);
    states[count].set(active, beat);
    count++;
  }
  function flush() {
    mesh.visible = count > 0;
    if (count && (changed || pieces.length !== count)) {
      pieces.length = count;
      let vertex = 0,
        used = 0;
      for (let i = 0; i < count; i++) {
        const obj = pieces[i];
        if (vertex + obj.size > capacity || used + obj.indices.length > index.count) break;
        point.array.set(obj.positions, vertex * 3);
        normal.array.set(obj.normals, vertex * 3);
        color.array.set(obj.colors, vertex * 4);
        slot.array.fill(i, vertex, vertex + obj.size);
        for (const n of obj.indices) index.array[used++] = vertex + n;
        vertex += obj.size;
      }
      for (const attr of [point, normal, color, slot]) upload(attr, vertex);
      upload(index, used);
      geometry.setDrawRange(0, used);
    }
    count = 0;
    changed = false;
  }
  return { add, flush };
}

// One point draw for all halos and slow-rising, depth-tested flecks of light.
function wisps(T, scene) {
  const geo = new T.BufferGeometry();
  const positions = dynamic(T, geo, 'position', 3, limit * 9);
  const tint = dynamic(T, geo, 'tint', 4, limit * 9);
  const pixels = { value: 640 };
  const material = new T.ShaderMaterial({
    uniforms: { pixels },
    vertexShader: `
      uniform float pixels;
      attribute vec4 tint;
      varying vec4 light;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*eye;
        float size=abs(tint.w)*pixels*projectionMatrix[1][1]/max(.08,-2.*eye.z);
        gl_PointSize=clamp(size,1.,164.);
        light=vec4(tint.rgb,min(size*.58,1.)*sign(tint.w));
      }`,
    fragmentShader: `
      varying vec4 light;
      void main(){
        vec2 q=abs(gl_PointCoord*2.-1.);
        float aura=max(0.,1.-length(q));
        float star=max(0.,1.-min(q.x*6.+q.y,q.x+q.y*6.));
        float opacity=light.w<0.?.34*aura*aura:.77*aura*aura+star*.67;
        gl_FragColor=vec4(light.rgb,opacity*abs(light.w));
        #include <colorspace_fragment>
      }`,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  });
  const dots = new T.Points(geo, material);
  dots.name = 'Memory motes';
  dots.frustumCulled = dots.visible = false;
  dots.renderOrder = 3;
  const size = new T.Vector2();
  dots.onBeforeRender = (renderer) => {
    pixels.value = renderer.getDrawingBufferSize(size).y;
  };
  scene.add(dots);
  const brush = new T.Color();
  let count = 0;
  function add(x, y, z, r, color, t, n) {
    if (count + n >= positions.count) return;
    brush.set(color);
    positions.setXYZ(count, x, y, z);
    tint.setXYZW(count++, brush.r, brush.g, brush.b, -r * 3.8);
    for (let i = 0; i < n; i++) {
      const life = (i * 0.618 + t * 0.32) % 1;
      const angle = i * 2.39996 + t * 0.58;
      const d = r * (0.83 + 0.24 * sin(i + life * 3));
      positions.setXYZ(count, x + sin(angle) * d, y + r * (life * 2.5 - 1.45), z + cos(angle) * d);
      tint.setXYZW(count++, brush.r, brush.g, brush.b, r * (i % 3 ? 0.135 : 0.279) * sin(life * PI));
    }
  }
  function flush() {
    dots.visible = count > 0;
    if (count) {
      geo.setDrawRange(0, count);
      upload(positions, count);
      upload(tint, count);
    }
    count = 0;
  }
  return { add, flush };
}

export function makeRelics(T, scene, stage) {
  const keepsakes = artifacts(T, scene);
  const particles = wisps(T, scene);
  const reduce = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const mission = quest[stage.id] || 'sun';
  // Keep the motion of remaining drops continuous when an earlier one
  // disappears. Weak keys don't retain old objectives across waves.
  const offsets = new WeakMap();
  let serial = 0;
  function offset(object) {
    if (!offsets.has(object)) offsets.set(object, (++serial * 1.43) % tau);
    return offsets.get(object);
  }
  return function draw(elapsed, game) {
    if (game && !game.result) {
      const t = reduce ? 0 : elapsed;
      for (const mark of game.runes) {
        const { x, z, r, role } = mark;
        const kind = game.phase === 1 || !role ? mission : role;
        const distance = Math.hypot(x - game.hero.x, z - game.hero.z);
        const inside = distance <= r;
        const phase = t * 1.64 + offset(mark);
        const charge = min(1, mark.charge || 0);
        const lit = kind === 'beacon' ? (!role ? 1 : max(inside ? 0.45 : 0, charge)) : 0;
        const hue = lit || kind === 'carry' ? amber : kind === 'seal' ? 0xcf8fff : aqua;
        // Lower a token when standing on it so it never obscures the face.
        const near = min(1, distance / 1.24);
        const scale = 0.73 + 0.33 * near;
        const y = 0.83 + 0.54 * near + 0.092 * sin(phase);
        const yaw = kind === 'seal' ? phase * 0.53 : 0.45 * sin(0.67 * phase);
        const tilt = kind === 'beacon' ? 0.031 : 0.084;
        keepsakes.add(
          kind,
          x,
          y,
          z,
          scale,
          yaw,
          tilt * sin(0.81 * phase),
          -0.18 + 0.05 * cos(phase),
          kind === 'knots' ? -1 : kind === 'seal' ? charge : lit,
          phase,
        );
        particles.add(x, y, z, 0.718 * scale, hue, t + offset(mark), reduce ? 2 : 8);
        if (kind === 'return' && game.mission?.role === 'carry') {
          // Leave a little copy of the cargo beside its carrier until
          // delivery, including when the destination is behind the camera.
          const { x: px, z: pz, yaw, dash } = game.hero;
          const sideX = 0.716 * cos(yaw),
            sideZ = -0.716 * sin(yaw);
          keepsakes.add(
            'carry',
            px + sideX,
            dash ? 0.71 : 1.23 + 0.042 * sin(phase),
            pz + sideZ,
            0.43,
            yaw + PI,
            0.05 * sin(phase),
            -0.093,
            1,
            phase,
          );
        }
      }
      for (const drop of game.loot) {
        const { x, z, ttl, item } = drop;
        const phase = t * 2.21 + offset(drop);
        const y = 0.654 + 0.079 * sin(phase);
        const scale = max(0.025, min(1, ttl * 1.73));
        const hue = item === 'ward' ? aqua : item === 'haste' ? amber : green;
        keepsakes.add(
          item || 'drop',
          x,
          y,
          z,
          scale,
          0.504 * sin(phase * 0.78),
          0.093 * sin(phase),
          -0.189,
          1,
          phase,
        );
        particles.add(x, y, z, 0.397 * scale, hue, t + offset(drop), reduce ? 1 : 4);
      }
    }
    keepsakes.flush();
    particles.flush();
  };
}
