// One small leaf-cluster mask reused for all the crowns and bushes.
// Each branch consists of several overlapping planes at different angles.
export function nursery(T, scene, biome, rand) {
  const maple = biome === 'kyoto',
    maritime = biome === 'marathon';
  const colors = maple
    ? [0x8e4722, 0x8d341a, 0x81271b, 0xc75c18, 0xc66e2b]
    : maritime
      ? [0x49503d, 0x526044, 0x343e34, 0x676b42, 0x707547]
      : [0x3b603a, 0x234536, 0x394932, 0x71763c, 0x738a4f];
  const mask = document.createElement('canvas');
  mask.width = mask.height = 256;
  const ctx = mask.getContext('2d');
  ctx.translate(128, 128);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 535; i++) {
    const a = rand() * 2 * Math.PI,
      r = rand() ** 0.57 * 116;
    const x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    const m = rand() * 0.45 + 0.46;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + rand() * 2 - 1);
    ctx.scale(m, m);
    const value = Math.round((1 - rand() * 0.36) * (208 + 0.32 * y * -1 + rand() * 16));
    ctx.fillStyle = 'rgb(' + value + ',' + value + ',' + value + ')';
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.quadraticCurveTo(-5, -7, 12, 0);
    ctx.quadraticCurveTo(-4, 6, -12, 0);
    ctx.fill();
    if (maple && i % 3 === 0) {
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(6, -9);
      ctx.lineTo(0, 0);
      ctx.lineTo(6, 9);
      ctx.fill();
    }
    ctx.restore();
  }
  const map = new T.CanvasTexture(mask);
  const pos = [],
    tint = [],
    uv = [];
  const c = new T.Color();
  function crown(x, y, z, r, planes) {
    for (let i = 0; i < planes; i++) {
      const angle = ((i + rand()) * Math.PI) / planes;
      const scale = (0.81 + rand() * 0.5) * r;
      const u = Math.cos(angle) * scale,
        v = Math.sin(angle) * scale;
      const h = (maple ? 0.39 : 0.67) + rand() * 0.33;
      const offset = rand() * 0.96 - 0.48;
      c.set(colors[Math.floor(rand() * colors.length)]);
      for (const [s, t] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        pos.push(
          x + s * u + (offset + t * 0.19) * v,
          y + r * (t * h + 0.56 * offset),
          z + s * v - (offset + t * 0.19) * u,
        );
        const light = t === 1 ? 1.07 : 0.44;
        tint.push(c.r * light, c.g * light, c.b * light);
        uv.push(0.5 + 0.5 * s, 0.5 + 0.5 * t);
      }
    }
  }
  function bake() {
    const g = new T.BufferGeometry();
    for (const [name, data, size] of [
      ['position', pos, 3],
      ['color', tint, 3],
      ['uv', uv, 2],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(data, size));
    g.computeVertexNormals();
    const time = { value: 0 };
    const m = new T.MeshLambertMaterial({
      alphaTest: 0.48,
      side: T.DoubleSide,
      map,
      vertexColors: true,
      emissive: maple ? 0x290e06 : 0x080d08,
    });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.windClock = time;
      shader.vertexShader =
        'uniform float windClock;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        float wind=sin(position.x*.9+position.z*.76+windClock*2.7);
        transformed.x+=wind*(.019+.057*uv.y);
        transformed.y+=.033*sin(windClock*3.7+position.y+wind);
      `,
        );
    };
    const plants = new T.Mesh(g, m);
    plants.name = 'Canopies';
    plants.castShadow = true;
    scene.add(plants);
    return (t) => (time.value = t);
  }
  return { crown, bake };
}
