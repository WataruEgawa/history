// The painted leaves used by every wood, hedge and headland. Four drawings
// share one sheet: two broadleaved crowns, a conifer and a stand of grass.
// Each crown is built from boughs, and each bough from leaves lit from above.
const { min, max, cos, sin, hypot, floor, ceil, PI, sqrt } = Math;
const sheets = new Map();

export function leaves(T, { autumn = false, dry = false, light = false } = {}) {
  const key = [autumn, dry, light].join();
  if (sheets.has(key)) return sheets.get(key);
  const n = light ? 192 : 512;
  const w = n * 2;
  const rgba = new Uint8Array(w * w * 4);
  let seed = 83;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const spread = () => random() * 2 - 1;
  let tile = 0;
  // One leaf or a length of bark. Coordinates run from 0 to 1 in the tile.
  function dab(x, y, rx, ry, turn, r, g, b) {
    const reach = max(rx, ry) + 1 / n;
    const c = cos(turn),
      s = sin(turn);
    const left = max(2, floor((x - reach) * n)),
      right = min(n - 3, ceil((x + reach) * n));
    const low = max(1, floor((y - reach) * n)),
      high = min(n - 3, ceil((y + reach) * n));
    const ox = (tile % 2) * n,
      oy = floor(tile / 2) * n;
    for (let iy = low; iy <= high; iy++)
      for (let ix = left; ix <= right; ix++) {
        const dx = ix / n - x,
          dy = iy / n - y;
        const u = (c * dx + s * dy) / rx,
          v = (c * dy - s * dx) / ry;
        if (u * u + v * v > 1) continue;
        const i = 4 * ((oy + iy) * w + ox + ix);
        const vein = 1 + 0.16 * v;
        rgba[i] = min(255, r * vein);
        rgba[i + 1] = min(255, g * vein);
        rgba[i + 2] = min(255, b * vein);
        rgba[i + 3] = 255;
      }
  }
  function stroke(x, y, dx, dy, r0, r1, r, g, b) {
    const steps = max(2, ceil((hypot(dx, dy) * n) / max(1, r1 * n * 0.8)));
    for (let j = 0; j <= steps; j++) {
      const u = j / steps,
        k = max(0.7 / n, r0 + (r1 - r0) * u),
        t = 0.82 + 0.3 * random();
      dab(x + dx * u, y + dy * u, k, k, 0, r * t, g * t, b * t);
    }
  }
  const greens = autumn
    ? [
        [150, 92, 38],
        [176, 122, 46],
        [126, 74, 34],
        [118, 104, 48],
      ]
    : dry
      ? [
          [122, 126, 70],
          [108, 118, 66],
          [134, 128, 78],
          [94, 108, 62],
        ]
      : [
          [82, 108, 48],
          [96, 120, 52],
          [70, 98, 46],
          [104, 118, 58],
        ];
  for (tile = 0; tile < 2; tile++) {
    const wide = tile === 0;
    // Trunk and forks first, so foliage covers them.
    stroke(0.5, 0, 0.01, 0.34, 0.026, 0.017, 92, 76, 60);
    const boughs = [];
    const total = wide ? 34 : 30;
    for (let i = 0; i < total; i++) {
      const u = (i + 0.5) / total;
      const a = i * 2.39996;
      const rad = sqrt(u);
      const x = 0.5 + cos(a) * rad * (wide ? 0.34 : 0.25) * (1 + 0.16 * spread());
      const y = (wide ? 0.6 : 0.59) + sin(a) * rad * (wide ? 0.255 : 0.32) * (1 + 0.16 * spread());
      boughs.push([x, y, (wide ? 0.105 : 0.095) * (0.75 + 0.5 * random())]);
    }
    for (const [x, y] of boughs)
      if (random() < 0.6) stroke(0.505, 0.3 + random() * 0.1, x - 0.505, y - 0.36, 0.011, 0.003, 84, 70, 56);
    // Shaded boughs lie behind; the sunlit crown is painted last.
    boughs.sort((p, q) => p[1] - q[1] + (random() - 0.5) * 0.16);
    for (const [bx, by, br] of boughs) {
      const tone = greens[floor(random() * 4)];
      const hang = 0.62 + 0.62 * ((by - 0.3) / 0.6);
      const count = light ? 90 : 260;
      for (let j = 0; j < count; j++) {
        const q = j / count;
        const a = random() * 2 * PI,
          rr = sqrt(random()) * br;
        const x = bx + cos(a) * rr * 1.15,
          y = by + sin(a) * rr * 0.8;
        const above = (y - by) / br;
        const sunny = max(0.2, 0.42 + 0.36 * above + 0.34 * q + 0.2 * spread()) * hang;
        const size = (0.0055 + 0.0065 * random()) * (light ? 1.9 : 1);
        dab(
          x,
          y,
          size,
          size * 0.55,
          random() * PI,
          tone[0] * sunny * 1.55,
          tone[1] * sunny * 1.5,
          tone[2] * sunny * 1.25,
        );
      }
    }
  }
  tile = 2;
  stroke(0.5, 0, 0, 0.93, 0.017, 0.003, 78, 62, 50);
  const tiers = light ? 22 : 38;
  for (let j = 0; j < tiers; j++) {
    const u = j / tiers;
    const y = 0.1 + 0.86 * u;
    const span = (1 - u) ** 0.86 * (0.31 + 0.09 * random()) + 0.012;
    for (const side of [-1, 1, -0.45, 0.4]) {
      const reach = span * (side * side < 0.5 ? 0.6 : 0.8 + 0.3 * random());
      const way = Math.sign(side);
      const front = side * side < 0.5;
      const count = ceil((light ? 60 : 190) * reach * 3.4);
      for (let k = 0; k < count; k++) {
        const t = random();
        const x = 0.5 + way * reach * t;
        const bow = -0.24 * t * t * reach * 2.4 + 0.02 * sin(t * 9 + j);
        const droop = random();
        const sunny =
          (0.34 + 0.55 * (1 - droop) + 0.24 * t + 0.22 * random()) * (front ? 1.12 : 0.86) * (0.8 + 0.35 * u);
        const len = (0.012 + 0.017 * random()) * (0.6 + 0.6 * (1 - u));
        dab(
          x,
          y + bow * 0.8 - droop * 0.034 * (1.1 - u),
          len,
          (light ? 0.0055 : 0.0026) * (1 + random()),
          -way * (0.5 + 0.8 * droop),
          78 * sunny,
          (autumn ? 104 : 112) * sunny,
          66 * sunny,
        );
      }
    }
  }
  tile = 3;
  const blades = light ? 120 : 330;
  for (let j = 0; j < blades; j++) {
    const x = 0.12 + 0.76 * random();
    const h = (0.3 + 0.62 * random()) * (1 - 1.1 * (x - 0.5) ** 2);
    const lean = (x - 0.5) * 0.5 + 0.17 * spread();
    const tone = 0.62 + 0.6 * random();
    const gold = autumn || dry ? 0.55 + 0.45 * random() : random() < 0.24 ? 0.7 : 0.12;
    const steps = ceil(h * n * 0.42);
    for (let k = 0; k <= steps; k++) {
      const u = k / steps;
      const t = (0.3 + 0.85 * u) * tone;
      const width = (light ? 0.0062 : 0.0042) * (1 - u * u * 0.85);
      dab(
        x + lean * u * u,
        h * u * (1 - 0.1 * lean * lean * u),
        width,
        0.004,
        0,
        (112 + 74 * gold) * t,
        (128 + 26 * gold) * t,
        (62 + 24 * gold) * t,
      );
    }
    if (j % 9 === 0)
      for (let k = 0; k < 9; k++)
        dab(
          x + lean + 0.006 * spread(),
          h + 0.006 * k,
          0.0035,
          0.0062,
          0.5 * spread(),
          196 * tone,
          166 * tone,
          104 * tone,
        );
  }
  // Spread colour into the clear pixels, which stops dark fringes at a distance.
  for (let pass = 0; pass < 6; pass++)
    for (let y = 1; y < w - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = 4 * (y * w + x);
        if (rgba[i + 3] || rgba[i + 1]) continue;
        for (const k of [i - 4, i + 4, i - 4 * w, i + 4 * w])
          if (rgba[k + 1]) {
            rgba[i] = rgba[k];
            rgba[i + 1] = rgba[k + 1];
            rgba[i + 2] = rgba[k + 2];
            break;
          }
      }
  const texture = new T.DataTexture(rgba, w, w);
  texture.colorSpace = T.SRGBColorSpace;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  sheets.set(key, texture);
  return texture;
}

// Leaves glow when the sun stands behind them, and cast cut-out shadows.
export function leafMaterial(T, map, { clock, sway = 0.12, soft = true, gust = '1.' } = {}) {
  const material = new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    vertexColors: true,
    alphaTest: 0.42,
    alphaToCoverage: soft,
  });
  const move = `
    vec4 rootAt=vec4(0.,0.,0.,1.);
    #ifdef USE_INSTANCING
      rootAt=instanceMatrix*rootAt;
    #endif
    float phase=position.x*.42+position.z*.37+rootAt.x*.61+rootAt.z*.53;
    float bendBy=wind*${sway.toFixed(3)}*(${gust});
    transformed.x+=bendBy*(sin(clock*1.7+phase)+.4*sin(clock*4.3+phase*2.7));
    transformed.z+=bendBy*.5*sin(clock*2.3+phase*1.4);
  `;
  const animate = (shader) => {
    shader.uniforms.clock = clock;
    shader.vertexShader =
      'attribute float wind;uniform float clock;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + move);
  };
  material.onBeforeCompile = (shader) => {
    animate(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal=normalize(vNormal);',
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS>0
        {
          float through=pow(max(0.,dot(-geometryViewDir,directionalLights[0].direction)),3.);
          reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*through*.32;
        }
        #endif`,
      );
  };
  material.customProgramCacheKey = () => 'leaves' + sway + gust;
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    map,
    alphaTest: 0.42,
    side: T.DoubleSide,
  });
  depth.onBeforeCompile = animate;
  depth.customProgramCacheKey = () => 'leaf-shade' + sway + gust;
  return { material, depth };
}

// Collects crossed cards. Normals fan out from the crown's heart, so a flat
// card is shaded as a rounded mass.
export function cards(T) {
  const position = [],
    normal = [],
    uv = [],
    color = [],
    wind = [];
  const tint = new T.Color();
  function card(x, y, z, w, h, kind, angle, shade = 1, hue = 0xffffff, lean = 0) {
    const c = cos(angle),
      s = sin(angle);
    tint.set(hue).multiplyScalar(shade);
    for (const i of [0, 1, 2, 2, 3, 0]) {
      const up = i >= 2 ? 1 : 0,
        side = i === 1 || i === 2 ? 1 : -1;
      position.push(
        x + c * side * w * 0.5 + lean * up * s * h,
        y + h * up,
        z + s * side * w * 0.5 - lean * up * c * h,
      );
      const l = hypot(side * 0.75, up * 1.2 - 0.25, 0.45);
      const k = kind === 3 ? 0.25 : 1;
      normal.push(
        (c * side * 0.75 * k) / l,
        kind === 3 ? 1 : (up * 1.2 - 0.05) / l + 0.35,
        (s * side * 0.75 * k + 0.2) / l,
      );
      uv.push(((kind % 2) + 0.5 + side * 0.496) * 0.5, (floor(kind / 2) + 0.004 + 0.992 * up) * 0.5);
      const foot = kind === 3 && !up ? 0.5 : 1;
      color.push(tint.r * foot, tint.g * foot, tint.b * foot);
      wind.push(up * min(1.5, h * 0.24));
    }
  }
  function build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    g.setAttribute('wind', new T.Float32BufferAttribute(wind, 1));
    return g;
  }
  return { card, build, size: () => position.length / 18 };
}
