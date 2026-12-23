import { inherit } from './variants.js';
import { procession } from './procession.js';
import { district } from './districts.js';
import { climate } from './weather.js';
import { furnish } from './furnishings.js';
import { courtyard, verge } from './terrain.js';
import { weatherMap, lagoon, firelight } from './atmosphere.js';
import { nursery } from './vegetation.js';
import { props, batch, seededRandom } from './landscape.js';

// Panorama framing is measured from the bottom-left corner of each painting.
// Match the side of the key light and its temperature to the visible sky.
const places = {
  'tn-carthage': {
    center: 0.357,
    horizon: 0.146,
    light: 0xffa766,
    sun: -0.68,
    haze: 0xa46d59,
    ground: 0x94664b,
    sea: true,
  },
  'fr-alesia': {
    center: 0.49,
    horizon: 0.198,
    light: 0xffe6c9,
    sun: -0.64,
    haze: 0x93979f,
    ground: 0x796345,
    overcast: true,
  },
  'gb-hastings': {
    center: 0.53,
    horizon: 0.162,
    light: 0xffe2ad,
    sun: -0.61,
    haze: 0x868e96,
    ground: 0x536036,
    overcast: true,
  },
  'iq-mongols': {
    center: 0.617,
    horizon: 0.207,
    light: 0xffb774,
    sun: 0.67,
    haze: 0xb08562,
    ground: 0x8c694f,
    sea: true,
  },
  'jp-bunei': {
    center: 0.621,
    horizon: 0.215,
    light: 0xffc2a1,
    sun: 0.57,
    haze: 0x646b75,
    ground: 0x544f4c,
    sea: true,
    overcast: true,
  },
  'tr-istanbul': {
    center: 0.351,
    horizon: 0.177,
    light: 0xffba7b,
    sun: -0.63,
    haze: 0xab826d,
    ground: 0x745543,
  },
  'in-panipat': {
    center: 0.565,
    horizon: 0.118,
    light: 0xffbc70,
    sun: 0.59,
    haze: 0xd19762,
    ground: 0xb48752,
  },
  'pe-cajamarca': {
    center: 0.506,
    horizon: 0.109,
    light: 0xffe6b9,
    sun: -0.57,
    haze: 0x9eb0b8,
    ground: 0x957451,
  },
  'et-adwa': { center: 0.449, horizon: 0.166, light: 0xffcf95, sun: -0.59, haze: 0xad8870, ground: 0x947140 },
};
inherit(places, 'places');
const { sin, cos, PI } = Math;
const directions = [-1, 1];

function panorama(T, scene, id, p, image, pressure) {
  const map = image?.naturalWidth
    ? new T.Texture(image)
    : new T.TextureLoader().load(new URL('./' + id + '.webp', import.meta.url).href);
  if (image?.naturalWidth) map.needsUpdate = true;
  map.colorSpace = T.SRGBColorSpace;

  const material = new T.ShaderMaterial({
    side: T.BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      pressure,
      base: { value: p.sea ? -0.66 : 0.015 },
      viewImage: { value: map },
      framing: { value: new T.Vector2(p.center, p.horizon) },
      mist: { value: new T.Color(p.haze) },
    },
    vertexShader: `
    varying vec3 direction;
    uniform float base;
    void main(){
      direction=position;
      // Fold the bottom of the panorama onto the ground or water, so the
      // edge dissolves across twenty metres instead of a hard horizon line.
      vec3 point=position;
      if(position.y<.01){
        point.xz*=max(0.,1.+position.y*.039);
        point.y=base;
      }
      gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
    }`,
    fragmentShader: `
    uniform sampler2D viewImage;
    uniform float pressure;
    uniform vec2 framing;
    uniform vec3 mist;
    varying vec3 direction;
    void main(){
      vec3 r=normalize(direction);
      float angle=atan(r.x,-r.z);
      // Preserve the composition in front and mirror the far landscape
      // continuously behind the protagonist for the reverse intro shot.
      float azimuth=angle/3.14159265+.096*sin(angle);
      vec2 uv=framing+vec2(azimuth,(r.y>0.?1.69:.55)*asin(clamp(r.y,-1.,1.)));
      uv.x=1.-abs(mod(uv.x,2.)-1.);
      vec3 col=texture2D(viewImage,uv).rgb;
      float dusk=smoothstep(.57,.77,pressure);
      col*=1.-.34*pressure;
      col=mix(col,col*vec3(.28,.31,.52)+vec3(.018,.016,.032),dusk);
      float veil=.25*(1.-smoothstep(-.03,.031,r.y));
      veil+=.95*smoothstep(.86,1.18,uv.y);
      veil+=.16*smoothstep(1.7,3.12,abs(angle))+.12*pressure;
      gl_FragColor=vec4(mix(col,mist*(.53-.34*dusk),clamp(veil,0.,1.)),smoothstep(-.207,-.009,r.y));
      #include <colorspace_fragment>
    }`,
  });
  // A finite radius gives the immediate slopes parallax, and hides the far
  // boundary of the sea. Photographic colour is already display-referred.
  const sky = new T.Mesh(new T.SphereGeometry(54, 60, 30), material);
  sky.name = 'Distant terrain';
  sky.renderOrder = -5;
  scene.add(sky);
}

export function makeExpedition(T, scene, stage, image, lightMode = false) {
  const { id } = stage,
    p = places[id];
  const rand = seededRandom(Object.keys(places).indexOf(id) * 3301 + 82571);
  const select = (list) => list[Math.floor(rand() * list.length)];
  const noise = weatherMap(T, seededRandom(3741854));
  const update = [];
  const key = new T.DirectionalLight(p.light, p.overcast ? 1.76 : 3.17);
  key.name = 'sun';
  key.position.set(p.sun * 22, p.overcast ? 18 : 13, -13);
  const fill = new T.DirectionalLight(p.overcast ? 0xdfe7ff : 0xffe7d1, 1.09);
  fill.position.set(-p.sun * 10, 6, 11);
  scene.background = new T.Color(p.haze);
  scene.fog = new T.Fog(p.haze, 16, p.overcast ? 66 : 79);
  scene.add(new T.HemisphereLight(0xdce7fc, p.ground, p.overcast ? 1.68 : 1.24), key, fill);
  const { wind, pressure, step } = climate(T, scene, id, key, fill, noise, lightMode);
  const wake = { value: new T.Vector2() };
  update.push(
    step,
    courtyard(T, scene, id, pressure, lightMode),
    procession(T, scene, id, wind, pressure, noise, wake),
  );
  panorama(T, scene, id, p, image, pressure);
  const fires = [];
  const solid = batch(T, scene, false, noise, false, null, lightMode);
  const cloth = batch(T, scene, false, noise, false, wind, lightMode);
  const { face } = solid;
  const foliage = nursery(
    T,
    scene,
    id === 'fr-alesia' ? 'kyoto' : p.overcast ? 'tenochtitlan' : 'marathon',
    rand,
  );
  const { box, post, rock, pennant, undergrowth, masonry, palm, boat } = props(
    face,
    cloth,
    foliage,
    rand,
    id,
  );
  const rubble = p.overcast
    ? [0x6d6960, 0x686256, 0x594e40, 0x4c4941]
    : [0x8c684e, 0x9b785b, 0x796555, 0x70564a];
  const wood = [0x67412c, 0x503123, 0x4d392e, 0x7b502c];
  const ivory = [0xc5a17d, 0xb28f6a, 0xb49573, 0xae8061];
  if (p.sea) {
    update.push(
      lagoon(
        T,
        scene,
        id !== 'jp-bunei',
        { ...p, sun: [p.sun, 0.165, -1] },
        noise,
        pressure,
        id === 'jp-bunei',
        wake,
      ),
    );
  } else {
    box(0, -1.44, 0, 112, 1.61, 112, p.ground);
  }
  // Loose piles of stones, with small fragments between the outer boulders.
  for (let i = 0; i < 143; i++) {
    const a = rand() * 2 * PI;
    const r = 16.78 + rand() ** 2 * 1.91;
    const x = sin(a) * r,
      z = cos(a) * r;
    const w = 0.13 + rand() ** 2 * (p.sea ? 1.14 : 0.73);
    const y = p.sea ? -0.66 : -0.084;
    rock(x, y, z, w * 1.17, w * (0.49 + rand() * 0.53), w, select(rubble));
    for (let j = 0; j < (lightMode ? 1 : 4); j++) {
      const s = 0.032 + 0.175 * rand();
      rock(x + rand() - 0.5, y + 0.034, z + rand() - 0.5, s, s * 0.74, s * 0.82, select(rubble));
    }
  }
  if (!p.sea) {
    for (let i = 0; i < (lightMode ? 19 : 43); i++) {
      const angle = rand() * PI * 1.29 - 2.04;
      const r = 17.28 + rand() ** 2 * 21;
      undergrowth(r * sin(angle), -0.071, -r * cos(angle), 0.48 + rand() * 1.17);
    }
    // Tall grass leans in the prevailing wind and shares the landscape draw call.
    const straw = p.overcast ? [0x696e32, 0x53522b, 0x847342] : [0x88723e, 0xa18953, 0xc99e60];
    for (let i = 0; i < (lightMode ? 149 : 340); i++) {
      const a = rand() * 2 * PI,
        r = 16.82 + rand() ** 1.9 * 25;
      const x = sin(a) * r,
        z = cos(a) * r;
      for (let j = 0; j < 15; j++) {
        const ox = x + rand() * 1.9,
          oz = z + rand() * 1.9;
        face(
          select(straw),
          [ox, -0.1, oz],
          [ox + 0.075, -0.1, oz],
          [ox + rand() * 0.32, 0.14 + rand() * 0.57, oz + 0.09],
        );
      }
    }
  }
  function tree(x, z, h, flat = false) {
    const spread = flat ? 0.68 : 0.52;
    const dx = rand() * 1.2 - 0.6;
    post(x, -0.16, z, h * 0.056, h * 0.027, h * 0.59, 0x4a3323, 7, dx);
    for (let j = 0; j < (lightMode ? 9 : 13); j++) {
      const angle = j * 2.4;
      const length = h * spread * (0.28 + rand() * 0.59);
      const endX = length * sin(angle),
        endZ = length * cos(angle);
      const endY = flat ? h * (0.75 + rand() * 0.27) : h * (0.55 + rand() * 0.46);
      const baseY = h * (0.26 + rand() * 0.21);
      const midX = x + dx * 0.62 + endX * 0.37,
        midY = baseY + (endY - baseY) * (0.38 + rand() * 0.32);
      post(
        x + (dx * baseY) / (h * 0.59),
        baseY,
        z,
        h * 0.027,
        h * 0.016,
        midY - baseY,
        select(wood),
        5,
        endX * 0.37,
        endZ * 0.4,
      );
      post(
        midX,
        midY,
        z + endZ * 0.4,
        h * 0.016,
        0.037,
        endY - midY,
        select(wood),
        5,
        endX * 0.63,
        endZ * 0.6,
      );
      foliage.crown(x + dx * 0.61 + endX, endY, z + endZ, h * (flat ? 0.22 : 0.29), 6);
    }
  }
  function wall(x, z, w, h, d, tiles = rubble) {
    box(x, h * 0.5 - 0.16, z, w, h + 0.31, d, 0x4d372e);
    masonry(x, -0.09, z + d * 0.5, w, h + 0.09, null, tiles);
    if (d > 2) {
      const rows = Math.ceil(h / 0.42);
      for (let j = 0; j < rows; j++) {
        const columns = Math.ceil(d / 1.14) + (j % 2);
        for (let i = 0; i < columns; i++) {
          box(
            x - Math.sign(x) * w * 0.5,
            ((j + 0.5) * h) / rows,
            z - d * 0.5 + (d * (i + 0.5)) / columns,
            0.17,
            h / rows - 0.018,
            d / columns - 0.029,
            select(tiles),
          );
        }
      }
    }
    for (let i = 0; i < Math.ceil(w / 1.06); i++) {
      const e = w / Math.ceil(w / 1.06);
      box(x - w * 0.5 + (i + 0.5) * e, h + 0.088, z, e - 0.016, 0.19, d + 0.17, select(tiles));
    }
  }
  function pyre(x, z, size) {
    for (let j = 0; j < 6; j++) {
      const ox = x + rand() * 2 - 1,
        oz = z + rand() - 0.5;
      post(
        ox,
        -0.02,
        oz,
        0.125,
        0.09,
        0.26 + rand() * 0.69,
        select(wood),
        6,
        rand() * 1.63 - 0.8,
        rand() * 1.11,
      );
      fires.push([ox, 0.017, oz, size * (0.67 + rand() * 0.73)]);
    }
  }
  function quay(x, z, w) {
    for (let j = 0; j < 16; j++) box(x, -0.19, z - j * 0.319, w, 0.16, 0.31, select(wood));
    for (const s of directions)
      for (let i = 0; i < 4; i++) {
        const a = x + s * (w * 0.5 - 0.18),
          b = z - 1.58 * i;
        post(a, -1.45, b, 0.146, 0.13, 1.96, select(wood));
        for (let k = 0; k < 4; k++) post(a, 0.19 + 0.052 * k, b, 0.166, 0.162, 0.039, 0x986f44);
      }
    for (const s of directions) {
      const tx = x + s * (w * 0.5 - 0.18);
      for (let i = 0; i < 3; i++) {
        const cord = (u, offset) => [tx, 0.28 - 0.18 * sin(u * PI) + offset, z - 1.58 * (i + u)];
        for (let j = 0; j < 8; j++) {
          const u = j / 8,
            v = u + 0.125;
          face(0xb18754, cord(u, 0), cord(u, 0.044), cord(v, 0.044), cord(v, 0));
        }
      }
      box(tx, -0.31, z - 2.28, 0.19, 0.23, 5.3, 0x543623);
    }
  }
  function pavilion(x, z, r, h, color) {
    const hue = 0.5 + 0.5 * sin(x * 1.25);
    const accent = hue > 0.6 ? 0x88432c : hue > 0.32 ? 0x6a6758 : 0xae894d;
    const tint = hue > 0.53 ? color : hue > 0.22 ? 0xc3a57a : 0x94765d;
    // Deep open entrance, supporting lines and pegs around each tent.
    face(
      0x372318,
      [x - r * 0.36, -0.13, z + r * 0.91],
      [x + r * 0.36, -0.13, z + r * 0.91],
      [x, h - 0.08, z],
    );
    for (let i = 0; i < 7; i++) {
      const u = (i * PI * 2) / 7 + 0.38;
      const point = (amount, offset) => [x + sin(u) * r * amount + offset, -0.13, z + cos(u) * r * amount];
      const [a, b, c] = point(1.33, 0);
      post(a, b - 0.31, c, 0.064, 0.048, 0.55, 0x6b4226, 4);
      const start = [x + sin(u) * r * 0.47, h * 0.41, z + cos(u) * r * 0.47];
      face(0x563c29, start, [start[0] + 0.034, start[1], start[2]], point(1.33, 0.035), point(1.33, 0));
    }
    post(x, -0.13, z, 0.086, 0.054, h + 0.54, 0x4d3524);
    const clothPoint = (u, v) => [
      x + sin(u) * r * (1 - v),
      h * v * v * 0.43 + h * v * 0.57 - 0.073,
      z + cos(u) * r * (1 - v),
    ];
    for (let i = 0; i < 18; i++) {
      const a = (i * PI) / 9,
        b = ((i + 1) * PI) / 9;
      if (!i || i === 17) continue;
      for (let k = 0; k < 5; k++) {
        const v = k * 0.2;
        const strip = k === 0 ? accent : i % 5 === 0 ? color : tint;
        face(strip, clothPoint(a, v), clothPoint(b, v), clothPoint(b, v + 0.2), clothPoint(a, v + 0.2));
      }
    }
  }
  switch (id) {
    case 'tn-carthage':
      quay(-5, -16.3, 4.38);
      boat(-17, -29, 1.5);
      boat(-31, -26, 1.06);
      for (const s of directions) {
        box(s * 18, -0.82, -11, 8.8, 1.64, 15, 0x795745);
        for (let j = 0; j < 5; j++) {
          const x = s * (14.95 + rand() * 0.81),
            z = -16.97 + j * 2.47;
          const h = 1.73 + rand() * 4.28;
          box(x, 0.178, z, 1.46, 0.36, 1.46, 0xa67952);
          post(x, 0.35, z, 0.51, 0.43, h, 0xc4a986, 14);
          post(x, h + 0.23, z, 0.5, 0.68, 0.28, 0xc0a280, 12);
          box(x, h + 0.61, z, 1.27, 0.24, 1.27, 0xd2ac78);
        }
        pyre(s * 16.33, -14, 2.58);
        palm(s * 17.81, -8, 6.44);
        undergrowth(s * 15, -12.32, 0, 1.38);
      }
      quay(9, -13.9, 4);
      pyre(9, -16.8, 1.42);
      pennant(10.38, -14.48, 4.93, -0.12, 0x672137, 0xc58a52);
      break;
    case 'fr-alesia':
      for (const s of directions) {
        for (let i = 0; i < 54; i++) {
          const x = s * (6.8 + i * 0.302),
            z = -18.5 + Math.sin(i * 0.13) * 1.17;
          const h = 1.48 + rand() * 0.56;
          const dx = rand() * 0.23 - 0.115;
          post(x, -0.18, z, 0.156, 0.145, h, select(wood), 6, dx);
          post(x + dx, h - 0.18, z, 0.145, 0, 0.33 + rand() * 0.28, 0xa8855a, 6, dx * 0.14);
          if (i % 7 === 0) post(x, -0.1, z + 1.08, 0.18, 0.134, h * 0.73, 0x473426, 6, 0.04, -1);
        }
        tree(s * 18, -20.7, 6.4);
        tree(s * 21, -12, 7.17);
        pennant(s * 9.89, -17, 4.75, 0, 0x792724, 0xd3a353);
      }
      pyre(-5, -19.33, 1.34);
      break;
    case 'gb-hastings':
      for (const s of directions) {
        tree(s * 17.83, -11, 7.25);
        tree(s * 23.11, -19, 5.8);
        for (let j = 0; j < 16; j++)
          pavilion(s * (6 + j * 1.81), -32 - rand() * 8, 2.06, 2.26 + rand() * 0.66, 0xdacab1);
        for (let i = 0; i < 7; i++) {
          const x = s * (7.82 + i * 1.89),
            z = -17.6 + i * 0.17;
          post(x, -0.1, z, 0.096, 0.079, 1.29, select(wood), 5, 0.17 * s);
          for (const k of [0.46, 0.92]) box(x + s * 0.93, k, z, 2.12, 0.132, 0.141, select(wood));
        }
      }
      pennant(-12, -16.4, 5, -0.13, 0x942d25, 0xdbc77f);
      tree(-9, -24, 4.17);
      break;
    case 'iq-mongols':
      quay(-1.69, -16.78, 3.68);
      for (const s of directions) {
        box(s * 18, -0.78, -16, 13.7, 1.54, 18.24, 0x80573f);
        wall(s * 16.56, -14, 9.87, 1.29, 1.61, ivory);
        for (let i = 0; i < 3; i++) {
          const x = s * (13.39 + i * 3.47);
          palm(x, -19.34 + rand() * 3.7, 6.13 + rand() * 3.17);
          undergrowth(x, -0.07, -12.33, 1.41);
        }
        pyre(s * 12.93, -16, 2.39);
        for (let i = 0; i < 2; i++) box(s * 16.55, 0.43 + i * 0.82, -14, 10, 0.105, 1.88, 0x41636a);
      }
      pennant(-12.42, -13, 4.62, 0, 0x225252, 0xe5bb72);
      break;
    case 'jp-bunei':
      quay(3.32, -16.48, 2.18);
      boat(-12.28, -36, 0.94);
      for (const s of directions) {
        for (let i = 0; i < 26; i++) {
          const x = s * (9.4 + rand() * 14.29),
            z = -14.63 - rand() * 8;
          rock(x, -0.89, z, 1.57 + rand() * 1.42, 0.69 + rand() * 1.58, 1.93, select(rubble));
        }
        rock(s * 18.1, -1.14, -9.65, 2.63, 2.27, 2.51, 0x504e4c);
        tree(s * 18.1, -9.65, 4.63, true);
        pennant(s * 11.64, -14.4, 4.94, -0.46, 0xebe5d4, 0x7b2622);
        for (let i = 0; i < 5; i++) undergrowth(s * (11.33 + i * 1.51), -0.6, -14, 1.6);
        for (let i = 0; i < 3; i++) {
          const x = s * (5.2 + i * 1.3),
            z = -16.31 + 0.52 * i;
          post(x, -1.4, z, 0.18, 0.13, 2.55, 0x532e22);
          fires.push([x, 1.11, z, 1.15]);
        }
      }
      break;
    case 'tr-istanbul':
      for (const s of directions) {
        wall(s * 15.8, -17.35, 11.93, 2.02, 2.8);
        for (let j = 0; j < 6; j++) wall(s * (10.68 + j * 2.03), -16.64, 1.27, 2.88, 1.58, ivory);
        wall(s * 19.7, -14.34, 5.83, 6.92, 5.68);
        for (let j = 0; j < 4; j++) box(s * (17.5 + 1.44 * j), 7.49, -11.86, 0.91, 1.2, 1.11, select(ivory));
        for (let j = 0; j < 2; j++) box(s * 19.7, 2.34 + j * 3.44, -11.36, 6, 0.19, 0.46, 0xa85339);
        pyre(s * 9.71, -17.34, 1.63);
        pennant(s * 14.21, -15.46, 5, 0, 0x731a2d, 0xc69a66);
      }
      break;
    case 'in-panipat':
      for (const s of directions) {
        tree(s * 17.18, -12.83, 5.79, true);
        for (let j = 0; j < 7; j++)
          pavilion(s * (7.81 + j * 4.61), -25.7 - rand() * 3.5, 2.47, 3.1 + rand() * 1.62, 0xc99b67);
        pennant(s * 10.31, -15.93, 4.86, 0, 0x9b361f, 0xe4bf84);
      }
      tree(-16, -29, 7.17, true);
      break;
    case 'pe-cajamarca':
      for (const s of directions) {
        wall(s * 13.17, -17.4, 10.8, 1.31, 1.23);
        wall(s * 19.67, -14, 7, 3.37, 7.24);
        face(0x8d684a, [s * 16.15, 3, -17.75], [s * 16.15, 3, -10.25], [s * 16.15, 6, -14]);
        box(s * 16.05, 1.21, -14, 0.15, 2.53, 1.73, 0x241f19);
        for (let i = 0; i < 22; i++) {
          const x = s * (15.82 + i * 0.347);
          for (const t of directions) {
            const z = -14 + 4.18 * t,
              h = 3.11;
            face(
              i % 3 ? 0x936739 : 0xb48446,
              [x, h, z],
              [x + s * 0.35, h, z],
              [x + s * 0.35, 6, -14],
              [x, 6, -14],
            );
            const drop = 0.18 + rand() * 0.24;
            face(0x6e4b2e, [x, h, z], [x + s * 0.35, h, z], [x + s * 0.35, h - drop, z], [x, h - drop, z]);
          }
        }
        for (let i = 0; i < 2; i++) {
          const x = s * (9.62 + i * 3.47);
          wall(x, -16.91, 1.5, 2.63, 1.58);
          pennant(x - 0.48, -16.06, 4.91, 0, 0x973628, 0xe4b563);
        }
      }
      break;
    case 'et-adwa':
      for (const s of directions) {
        for (let j = 0; j < 32; j++) {
          const x = s * (10.81 + rand() * 18.14),
            z = -18.31 + rand() * 5.93;
          rock(x, -0.18, z, 1.14 + rand() * 1.28, rand() * (Math.abs(x) - 9) * 0.36, 1.74, select(rubble));
        }
        tree(s * 17.91, -17, 5.64, true);
        const x = s * 29.2,
          z = -26.87;
        post(x, -0.13, z, 3.41, 3.37, 3.64, 0x90674a, 24);
        post(x, 3.26, z, 4.14, 0.26, 3.78, 0xb3834f, 26);
        box(x, 1.13, z + 3.34, 1.16, 2.28, 0.21, 0x432d24);
      }
      tree(13.2, -27.64, 4.46, true);
      pennant(-11.52, -15.03, 4.72, -0.08, 0x375034, 0xcf9956);
      break;
    default:
      // A field camp of the Chinese chapters: tents, banners, a stockade and
      // two timber watchtowers framing the road.
      for (const s of directions) {
        for (let j = 0; j < 5; j++)
          pavilion(s * (9.2 + j * 5.1), -24.5 - rand() * 4, 2.3, 2.9 + rand(), 0xb9a27a);
        for (let j = 0; j < 13; j++) {
          const h = 1.9 + rand() * 0.5;
          post(s * (6.4 + j * 0.74), -0.15, -19.2 + 0.05 * j * j * 0.4, 0.15, 0.11, h, select(wood), 5);
        }
        box(s * 10.8, 1.15, -19, 9.4, 0.14, 0.12, 0x4d3524);
        const x = s * 16.4,
          z = -15.6;
        for (const a of directions)
          for (const b of directions) post(x + a * 1.05, -0.15, z + b * 1.05, 0.15, 0.12, 6.4, 0x553723, 6);
        for (const h of [2.1, 4.2]) {
          box(x, h, z + 1.05, 2.4, 0.13, 0.12, 0x6b452b);
          box(x, h, z - 1.05, 2.4, 0.13, 0.12, 0x6b452b);
          box(x + s * 1.05, h, z, 0.12, 0.13, 2.4, 0x6b452b);
        }
        box(x, 5.1, z, 3, 0.2, 3, 0x70492d);
        for (const a of directions) {
          box(x, 5.65, z + a * 1.45, 3, 0.9, 0.09, 0x5d3c26);
          box(x + a * 1.45, 5.65, z, 0.09, 0.9, 3, 0x5d3c26);
        }
        for (let k = 0; k < 4; k++) {
          const u = (k * PI) / 2 + PI / 4,
            v = u + PI / 2;
          face(
            0x4a4238,
            [x + 2.6 * sin(u), 6.5, z + 2.6 * cos(u)],
            [x + 2.6 * sin(v), 6.5, z + 2.6 * cos(v)],
            [x, 7.9, z],
          );
        }
        pennant(s * 7.1, -16.6, 5.6, 0, 0x9b2a1f, 0xe6c26a);
        pennant(s * 12.6, -17.4, 6.4, 0.05, 0x2f4668, 0xd9c48a);
      }
      tree(-20, -21, 6.4);
      tree(21, -24, 7.2);
      break;
  }
  district(id, face, null, fires);
  furnish(id, face, null, fires);
  if (fires.length) update.push(firelight(T, scene, fires, rand, noise, pressure, lightMode));
  verge(id, foliage, face, lightMode);
  solid.bake();
  cloth.bake();
  update.push(foliage.bake());
  return (t, game) => {
    for (const tick of update) tick(t, game);
  };
}
