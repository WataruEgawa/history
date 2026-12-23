import { inherit } from './variants.js';
import { margin } from './grounds-floor.js';

// Inset slabs and borders share the landscape batch and its stone shader.
// Keep the inlay under the actors and the combat warnings.
const roads = {
  'jp-honnoji': [0, 3.45, 0x82766e, 0xbba388],
  'mx-fall': [0, 5.8, 0xa08e74, 0x206862],
  'tn-carthage': [0.26, 3.6, 0xad9672, 0x793421],
  'iq-mongols': [0.11, 3.95, 0xc6aa81, 0x285962],
  'tr-istanbul': [-0.14, 4.63, 0x928472, 0x6d5340],
  'pe-cajamarca': [Math.PI / 2, 5.2, 0x938977, 0xad7c42],
};
inherit(roads, 'roads');

export function paving(id, boundary, face, rand) {
  if (!roads[id]) return;
  const [angle, width, color, trim] = roads[id];
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const plan = (x, z, y = 0.007) => [c * x + s * z, y, c * z - s * x];
  const inner = id === 'tr-istanbul',
    canal = id === 'mx-fall',
    mosaic = id === 'iq-mongols',
    temple = id === 'jp-honnoji';
  const cols = canal ? 6 : mosaic ? 7 : inner ? 9 : Math.ceil(width / 0.9),
    step = width / cols;
  const course = inner ? 0.43 : mosaic ? 0.553 : 0.68;
  for (let row = -Math.ceil(16 / course); row < 16 / course; row++) {
    const z = row * course;
    if (canal && z >= -1.37 && z < 2.8) {
      // The crossing binds the two quay halves between the inlets.
      const timber = [0x89563c, 0x69412c, 0x775038, 0x9d6e47];
      for (let plank = 0; plank < 2; plank++) {
        const y = z + plank * 0.34;
        face(
          timber[Math.floor(rand() * 4)],
          plan(-3.4, y),
          plan(3.4, y + 0.013),
          plan(3.4, y + 0.323),
          plan(-3.4, y + 0.311),
        );
        for (const u of [-2.9, 2.9])
          face(
            0x39342f,
            plan(u - 0.047, y + 0.15, 0.011),
            plan(u + 0.047, y + 0.15, 0.011),
            plan(u + 0.047, y + 0.22, 0.011),
            plan(u - 0.047, y + 0.22, 0.011),
          );
      }
      continue;
    }
    for (let i = 0; i < cols; i++) {
      const x = -width * 0.5 + step * i + (inner && row % 2 ? step * 0.5 : 0);
      const center = plan(x + 0.5 * step, z + 0.34);
      if (margin(center[0], center[2], boundary) < 0.54 || rand() < 0.043) continue;
      const d = 0.012 + rand() ** 4 * 0.058;
      const shade = rand() < 0.16 ? 0x847a6c : color;
      face(
        shade,
        plan(x + d, z + 0.016),
        plan(x + step - 0.014, z + d),
        plan(x + step - d, z + course - 0.014),
        plan(x + 0.017, z + course - d),
      );
      if (mosaic && i % 3 === 0 && row % 2 === 0) {
        for (const [r, col, y] of [
          [0.207, trim, 0.011],
          [0.142, 0xb58649, 0.014],
          [0.081, 0x283d54, 0.016],
        ]) {
          const u = x + 0.5 * step,
            v = z + 0.5 * course;
          face(col, plan(u - r, v, y), plan(u, v + r, y), plan(u + r, v, y), plan(u, v - r, y));
        }
      }
    }
    if (inner) continue;
    for (const side of [-1, 1]) {
      const x = width * side * 0.5;
      const p = plan(x, z + 0.34);
      if (margin(p[0], p[2], boundary) < 0.52) continue;
      face(
        trim,
        plan(x, z),
        plan(x + side * 0.23, z),
        plan(x + side * 0.23, z + course - 0.018),
        plan(x, z + course - 0.018),
      );
      const v = x + side * 0.115;
      if ((temple || canal) && rand() > 0.19)
        face(
          color,
          plan(v, z + 0.16, 0.011),
          plan(v + 0.066, z + 0.34, 0.011),
          plan(v, z + 0.516, 0.011),
          plan(v - 0.066, z + 0.34, 0.011),
        );
    }
  }
}

// Cut the playable polygon out of the water. The mask is only used to
// soften transitions into the existing offshore backdrop, not collision.
export function waterline(T, scene, id, noise, boundary) {
  const beach = ['gr-marathon', 'jp-bunei'].includes(id);
  const canal = id === 'mx-fall',
    quay = id === 'tn-carthage';
  if (!beach && !canal && !quay) return;
  const outside = [
    [-22, -22],
    [-22, 22],
    [22, 22],
    [22, -22],
  ].map(([x, z]) => new T.Vector2(x, z));
  const bank = boundary.points.map(([x, z]) => new T.Vector2(x, z));
  const faces = T.ShapeUtils.triangulateShape(outside, [bank]);
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [...outside, ...bank].flatMap((p) => [p.x, 0.017, p.y]),
      3,
    ),
  );
  geo.setIndex(faces.flat());
  // Distance to the bank drives a narrow line of wash on the shore
  // and dark, sheltered edges along the retaining walls.
  const n = 112;
  const texels = new Uint8Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const distance = -margin(((i + 0.5) / n - 0.5) * 44, ((j + 0.5) / n - 0.5) * 44, boundary);
      texels[i + n * j] = Math.round(Math.min(255, Math.max(0, 64 + distance * 52)));
    }
  const shore = new T.DataTexture(texels, n, n, T.RedFormat);
  shore.magFilter = shore.minFilter = T.LinearFilter;
  shore.needsUpdate = true;
  const shader = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      t: { value: 0 },
      grain: { value: noise },
      shore: { value: shore },
      depth: { value: new T.Color(beach ? 0x223c42 : 0x1f383b) },
      light: { value: new T.Color(id === 'gr-marathon' ? 0x6fadaa : canal ? 0x457875 : 0x516775) },
    },
    vertexShader: `varying vec2 p;
      void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float t;
      uniform sampler2D grain,shore;
      uniform vec3 depth,light;
      varying vec2 p;
      void main(){
        float mask=${beach ? '1.-smoothstep(-5.8,-1.6,p.y)' : quay ? '1.-smoothstep(-6.4,-2.5,p.y)' : 'smoothstep(-4.,-1.95,p.y)*(1.-smoothstep(2.8,4.15,p.y))'};
        mask*=1.-smoothstep(14.8,18.3,length(p));
        if(mask<.02)discard;
        vec4 flow=texture2D(grain,p*vec2(.062,.154)+vec2(.006*t,.032*t));
        vec4 ripple=texture2D(grain,p*vec2(.15,.72)+flow.rg*.12-vec2(.013*t,.057*t));
        float wave=flow.r*.53+ripple.b*.29+ripple.r*.18;
        float distanceToLand=texture2D(shore,.5+p/44.).r-.25;
        float glint=smoothstep(.58,.79,ripple.r*.62+ripple.b*.38);
        float wash=distanceToLand+.05*flow.r+.031*sin(.61*t+p.y);
        float froth=smoothstep(.49,.77,ripple.a)*(1.-smoothstep(.04,.165,abs(wash-.14)));
        vec3 base=mix(depth,light,smoothstep(.22,.76,wave));
        gl_FragColor=vec4(base*(.51+.49*smoothstep(0.,.24,distanceToLand))+glint*vec3(.23,.24,.19)+froth*${beach ? '.44' : '.05'},.95*mask);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(geo, shader);
  mesh.name = 'Water beyond playable banks';
  scene.add(mesh);
  return shader.uniforms.t;
}
