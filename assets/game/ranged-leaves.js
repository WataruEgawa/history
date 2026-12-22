// A compact, procedural foliage atlas. Fractal trunks carry clusters of
// leaves, with cut-out silhouettes down to individual sprays of needles.
// No DOM, remote images or per-frame texture uploads are needed.
export function woodland(T, scene, stage, clock, light) {
  const n = light ? 128 : 256;
  const rgba = new Uint8Array(2 * n * 2 * n * 4);
  let seed = 83;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let tile = 0;
  const color = new T.Color();
  const ink = (hue, intensity = 1) => color.set(hue).multiplyScalar(intensity);
  const { min, max, cos, sin } = Math;
  function brush(x, y, rx, ry) {
    // Keep the outermost sprays inside their tile, including lower mip levels.
    if (tile < 2) {
      x = 0.5 + (x - 0.5) * 0.79;
      y *= 0.84;
    }
    if (tile === 3) {
      x = 0.5 + (x - 0.5) * 0.65;
    }
    const left = max(1, Math.floor((x - rx) * n)),
      right = min(n - 2, Math.ceil((x + rx) * n));
    const bottom = max(1, Math.floor((y - ry) * n)),
      top = min(n - 2, Math.ceil((y + ry) * n));
    for (let iy = bottom; iy <= top; iy++)
      for (let ix = left; ix <= right; ix++) {
        if (((ix / n - x) / rx) ** 2 + ((iy / n - y) / ry) ** 2 > 1) continue;
        const i = 4 * ((tile % 2) * n + ix + (Math.floor(tile / 2) * n + iy) * n * 2);
        rgba[i] = min(255, 255 * color.r);
        rgba[i + 1] = min(255, 255 * color.g);
        rgba[i + 2] = min(255, 255 * color.b);
        rgba[i + 3] = 255;
      }
  }
  function branch(x, y, dx, dy, r) {
    const length = max(2, Math.ceil(Math.hypot(dx, dy) * n));
    for (let j = 0; j <= length; j++) {
      const u = j / length,
        k = max(0.7 / n, r * (1 - 0.7 * u));
      brush(x + dx * u, y + dy * u, k, k);
    }
  }
  const autumn = stage.sky === 'rose' || stage.sky === 'amber';
  for (tile = 0; tile < 2; tile++) {
    const tree = (x, y, len, angle, width, generation) => {
      const dx = len * sin(angle),
        dy = len * cos(angle);
      ink(0x49382c, 0.59 + random() * 0.42);
      branch(x, y, dx, dy, width);
      if (generation) {
        const delta = 0.25 + random() * 0.48;
        for (const side of [-1, 1])
          tree(
            x + dx,
            y + dy,
            len * (0.61 + random() * 0.24),
            angle + delta * side,
            width * 0.63,
            generation - 1,
          );
        if (generation > 2)
          tree(x + dx * 0.82, y + dy * 0.82, len * 0.68, angle * 0.32, width * 0.46, generation - 1);
      } else {
        const cx = x + dx,
          cy = y + dy;
        const leaves = autumn ? (tile ? 0x8c602e : 0x884e22) : tile ? 0x545f43 : 0x30483b;
        for (let j = 0; j < 85; j++) {
          const a = random() * 6.28,
            r = random() * 0.12;
          const sx = cx + r * cos(a),
            sy = cy + r * sin(a) * 0.7;
          const ratio = 0.22 + random() + (0.38 * (sy - y)) / 0.11;
          ink(leaves, max(0.18, ratio));
          brush(sx, sy, 0.004 + random() * 0.013, 0.002 + random() * 0.008);
        }
      }
    };
    tree(0.5, 0.006, 0.275, tile ? 0.056 : -0.046, 0.033, 5);
  }
  tile = 2;
  ink(0x3f332b);
  branch(0.5, 0.004, 0, 0.946, 0.027);
  for (let j = 0; j < 74; j++) {
    const y = 0.139 + j * 0.011;
    const w = (1 - y) * (0.32 + 0.29 * random());
    const side = j % 2 ? 1 : -1;
    ink(0x29382f);
    branch(0.5, y, side * w, -0.28 * w, 0.008);
    for (let k = 0; k < 92; k++) {
      const x = w * random();
      const u = 1 - x / w;
      const top = y - 0.28 * x + 0.063 * u;
      ink(0x355144, 0.28 + random() * 0.85 + 0.47 * y);
      branch(0.5 + side * x, top, side * random() * 0.05, -0.026 - 0.06 * u * random(), 0.009);
    }
  }
  tile = 3;
  for (let j = 0; j < 146; j++) {
    const x = 0.05 + random() * 0.9;
    const r = 0.22 + random() * 0.72;
    const bend = (x - 0.5) * 0.5 + random() * 0.21 - 0.12;
    ink(autumn ? 0xb88e42 : 0x7d834a, 0.34 + random() * 0.81);
    branch(x, 0.007, bend * 0.3, r * 0.6, 0.009);
    branch(x + bend * 0.3, 0.007 + r * 0.6, bend * 0.7, r * 0.34, 0.006);
    if (j % 5 === 0) {
      ink(0xd5ac68, 0.82);
      brush(x + bend, r * 0.94, 0.009, 0.043);
    }
  }

  const texture = new T.DataTexture(rgba, n * 2, n * 2);
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  const positions = [],
    uv = [],
    colors = [],
    wind = [];
  const seasonal = stage.sky === 'night' ? 0x779fc4 : stage.sky === 'rain' ? 0xbacada : 0xffedda;
  function spray(x, y, z, w, h, kind, angle, lightness) {
    const dx = 0.5 * w * cos(angle),
      dz = 0.5 * w * sin(angle);
    ink(seasonal, lightness);
    for (const i of [0, 1, 2, 2, 3, 0]) {
      const up = i >= 2 ? 1 : 0,
        sign = i === 1 || i === 2 ? 1 : -1;
      positions.push(x + dx * sign, y + h * up, z + dz * sign);
      uv.push((0.5 + sign * 0.493 + (kind % 2)) * 0.5, (0.004 + 0.992 * up + Math.floor(kind / 2)) * 0.5);
      colors.push(color.r, color.g, color.b);
      wind.push(up * min(0.19, h * 0.124));
    }
  }
  function tree(x, y, d, h, pine) {
    const kind = pine ? 2 : random() < 0.5 ? 0 : 1;
    const width = h * (pine ? 0.72 : 1.21);
    const brightness = 0.65 + random() * 0.93;
    const angle = (random() - 0.5) * 0.58;
    spray(x, y - 0.29, -d, width, h * (pine ? 1 : 1.21), kind, angle, brightness);
    if (d < 35 && !light)
      spray(x, y - 0.23, -d, width * 0.95, h * 0.98, kind, angle + 1.35, brightness * 0.83);
  }
  function grass(x, y, d, h) {
    spray(x, y - 0.155, -d, h * 1.81, h, 3, (random() - 0.5) * 1.41, 0.5 + random() * 0.74);
  }
  function mount() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.setAttribute('wind', new T.Float32BufferAttribute(wind, 1));
    const material = new T.MeshBasicMaterial({
      map: texture,
      side: T.DoubleSide,
      vertexColors: true,
      alphaTest: 0.34,
    });
    material.onBeforeCompile = (s) => {
      s.uniforms.clock = clock;
      s.vertexShader =
        'uniform float clock;attribute float wind;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        transformed.x+=sin(position.x*.82+position.z*.76+clock*2.31)*wind;`,
        );
    };
    const mesh = new T.Mesh(geo, material);
    mesh.name = 'Ranged · woodland';
    scene.add(mesh);
  }
  return { tree, grass, mount };
}
