const TAU = Math.PI * 2;
const { sin, cos } = Math;
const directions = [-1, 1];
export function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Assign UVs on the dominant plane. Positions remain continuous across adjoining
// panels, and repeat wrapping keeps the texel density independent of prop size.
export function batch(T, scene, luminous, noise, kyoto, wind = null, lightMode = false) {
  const positions = [],
    colors = [],
    slack = [];
  const color = new T.Color();
  function face(c, a, b, d, e, railHeight) {
    color.set(c);
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2]);
    if (e) positions.push(a[0], a[1], a[2], d[0], d[1], d[2], e[0], e[1], e[2]);
    if (wind)
      for (const q of e ? [a, b, d, a, d, e] : [a, b, d]) {
        slack.push(Math.min(1, Math.max(0, (railHeight - q[1]) * 0.41)));
      }
    for (let i = 0; i < (e ? 6 : 3); i++) colors.push(color.r, color.g, color.b);
  }
  function bake() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    if (wind) g.setAttribute('slack', new T.Float32BufferAttribute(slack, 1));
    const uv = new Float32Array((positions.length / 3) * 2);
    const normals = g.attributes.normal.array;
    for (let j = 0, i = 0; j < positions.length; j += 3) {
      const x = Math.abs(normals[j]),
        y = Math.abs(normals[j + 1]),
        z = Math.abs(normals[j + 2]);
      uv[i++] = x > z && x > y ? positions[j + 2] : positions[j];
      uv[i++] = y > x && y > z ? positions[j + 2] : positions[j + 1];
    }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    const Material = luminous ? T.MeshBasicMaterial : T.MeshLambertMaterial;
    const material = new Material({ vertexColors: true, side: T.DoubleSide, map: noise });
    material.onBeforeCompile = (shader) => {
      if (wind) shader.uniforms.windClock = wind;
      shader.vertexShader =
        (wind ? 'uniform float windClock;attribute float slack;\n' : '') +
        'varying vec3 local;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        local=position;
        ${
          wind
            ? `
         float billow=sin(position.y*4.31+windClock*4.8+position.x*.9);

         transformed.z+=slack*(.27*billow+.063*sin(position.x*10.+windClock*1.8));
         transformed.x+=slack*(.31+.19*sin(position.y*2.6+windClock*3.+position.x));
         transformed.y+=.075*slack*billow;`
            : ''
        }
      `,
        );
      shader.fragmentShader =
        'varying vec3 local;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
        vec4 erosion=texture2D(map,vMapUv*.087);
        vec4 speckle=texture2D(map,vMapUv*vec2(.49,.15));
        float pitting=${lightMode ? 'speckle.a' : 'texture2D(map,vMapUv*vec2(1.14,.82)+.03*erosion.ar).a'};
        float grain=(erosion.r-.5)*.42+(speckle.a-.5)*.36+(erosion.b-.5)*.19+(pitting-.5)*.34;
        float stain=smoothstep(.18,.52,erosion.a+.32*(speckle.r-.5));
        ${
          luminous
            ? 'diffuseColor.rgb *= mix(.55,2.2,erosion.a)+grain;'
            : `float occlusion = mix(.56,1.,smoothstep(-.3,1.7,local.y+.78*(erosion.r-.4)));
           float flow=abs(fract(vMapUv.y*2.25+speckle.r*.033)-.5);
           float bevel=1.-.14*smoothstep(.459,.5,flow);
           float corrosion=1.-smoothstep(.065,.47,erosion.a+.39*speckle.g-.17);
           diffuseColor.rgb*=mix(vec3(1.),vec3(.67,.62,.53),corrosion);
           diffuseColor.rgb *= occlusion * bevel * max(.22,.67+.26*stain+grain);
           float depth=length(local.xz);
           // Layered scattering over the foothills keeps their lower flanks in mist.
           if(depth>36.){
             float aerial=smoothstep(36.,72.,depth)*exp(-.09*max(0.,local.y));
             totalEmissiveRadiance += fogColor*.22*aerial;
             float thicket=smoothstep(.29,.86,.58*erosion.r+.28*speckle.r+.37*pitting);
             diffuseColor.rgb*=mix(vec3(.49,.56,.52),vec3(1.46,1.38,1.14),thicket);
           }
           ${
             kyoto
               ? `
              float fire=exp(-.10*abs(local.z+19.)-.23*abs(local.y-1.65));
              totalEmissiveRadiance += vec3(1.,.19,.033)*fire*(.085+.3*diffuseColor.r)*(.44+.8*speckle.a);
           `
               : ''
           }`
        }
      `,
        );
      if (!luminous && !wind && !lightMode)
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          `
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 rx=cross(dy,normal),ry=cross(normal,dx);
        float det=dot(dx,rx);
        float height=(.042*speckle.a+.013*pitting+.026*erosion.r);
        vec3 slope=(rx*dFdx(height)+ry*dFdy(height))*sign(det);
        normal=normalize(normal-slope/max(abs(det),.0001));
      `,
        );
    };
    material.customProgramCacheKey = () =>
      'stone-v2-' + kyoto + '-' + luminous + '-' + Boolean(wind) + '-' + lightMode;
    const mesh = new T.Mesh(g, material);
    mesh.name = luminous ? 'Interior light' : wind ? 'Pennants' : 'Landscape';
    mesh.receiveShadow = true;
    mesh.castShadow = !luminous && !wind;
    scene.add(mesh);
    positions.length = colors.length = slack.length = 0;
  }
  return { face, bake };
}

export function props(face, flags, foliage, rand, id) {
  const kyoto = id === 'jp-honnoji';
  const select = (list) => list[Math.floor(rand() * list.length)];
  function box(x, y, z, w, h, d, c, draw = face) {
    const x0 = x - w / 2,
      x1 = x + w / 2;
    const y0 = y - h / 2,
      y1 = y + h / 2;
    const z0 = z - d / 2,
      z1 = z + d / 2;
    const a = [x0, y0, z0],
      b = [x1, y0, z0],
      e = [x1, y0, z1],
      f = [x0, y0, z1];
    const l = [x0, y1, z0],
      m = [x1, y1, z0],
      n = [x1, y1, z1],
      o = [x0, y1, z1];
    draw(c, o, n, m, l);
    draw(c, a, b, e, f);
    draw(c, f, e, n, o);
    draw(c, b, a, l, m);
    draw(c, e, b, m, n);
    draw(c, a, f, o, l);
  }
  function post(x, y, z, r, top, h, c, sides = 8, dx = 0, dz = 0) {
    for (let i = 0; i < sides; i++) {
      const v = (TAU * i) / sides,
        w = (TAU * (i + 1)) / sides;
      const a = [x + r * sin(v), y, z + r * cos(v)],
        b = [x + r * sin(w), y, z + r * cos(w)];
      const u = [x + dx + top * sin(v), y + h, z + dz + top * cos(v)];
      const t = [x + dx + top * sin(w), y + h, z + dz + top * cos(w)];
      if (top) {
        face(c, a, b, t, u);
        face(c, u, t, [x + dx, y + h, z + dz]);
      } else face(c, a, b, u);
    }
  }
  // Irregular faceted crown or boulder, built from two offset rings.
  function rock(x, y, z, w, h, d, tint) {
    const a = [],
      b = [];
    for (let i = 0; i < 7; i++) {
      const u = (i * TAU) / 7,
        r = 0.7 + rand() * 0.34;
      a.push([x + w * r * sin(u), y - h * rand() * 0.27, z + d * r * cos(u)]);
      b.push([x + w * 0.68 * sin(u + 0.3), y + h * (0.26 + rand() * 0.36), z + d * 0.68 * cos(u + 0.3)]);
    }
    for (let i = 0; i < 7; i++) {
      const j = (i + 1) % 7;
      face(tint, a[i], a[j], b[j], b[i]);
      face(tint, b[i], b[j], [x + 0.15 * w, y + 0.82 * h, z]);
      face(tint, a[j], a[i], [x, y - 0.51 * h, z]);
    }
  }
  function pennant(x, z, h, ground, cloth, border) {
    const y = h + ground;
    post(x, ground, z, 0.075, 0.065, h + 0.15, 0x50281d, 6);
    box(x + 0.5, y, z, 1.33, 0.095, 0.095, 0x6c3c25);
    // Warp the cloth on the free edge. The rail and tie loops stay still.
    const fork = ['gr-marathon', 'tr-istanbul', 'gb-hastings', 'in-panipat'].includes(id);
    const point = (u, v, lift = 0) => [
      x + 0.074 + 0.508 * (u + 1),
      y - 0.048 - v * 2.69 + (fork ? Math.max(0, v - 0.74) * (1 - Math.abs(u)) * 0.87 : 0),
      z + 0.043 * Math.sin(u * 4 - v * 6) * v + lift,
    ];
    const clothFace = (c, a, b, d, e) => flags.face(c, a, b, d, e, y - 0.048);
    for (let i = 0; i < 6; i++) {
      const lo = i / 3 - 1,
        hi = lo + 1 / 3;
      for (let j = 0; j < 17; j++) {
        const a = j / 17,
          b = (j + 1) / 17;
        clothFace(
          j === 1 || j === 15 ? border : cloth,
          point(lo, a),
          point(hi, a),
          point(hi, b),
          point(lo, b),
        );
      }
      box(x + 0.108 + i * 0.176, y - 0.048, z, 0.048, 0.153, 0.115, 0xb18b57);
      const corner = point(lo, 1);
      clothFace(i % 2 ? cloth : border, corner, point(lo + 0.18, 1), [
        corner[0] + 0.05,
        corner[1] - 0.19,
        corner[2],
      ]);
    }
    // Local embroidery. Use the same cloth deformation for the motif as
    // its backing, lifting it a few millimetres to avoid depth fighting.
    function ring(u, v, r, sides, rosette) {
      const pos = (a, d) => point(u + r * d * sin(a), v + r * d * cos(a) * 0.19, 0.019);
      for (let i = 0; i < sides; i++) {
        const a = (i * TAU) / sides,
          b = ((i + 1) * TAU) / sides;
        clothFace(border, pos(a, 0.84), pos(a, 1), pos(b, 1), pos(b, 0.84));
        if (rosette) {
          const mid = (a + b) * 0.5;
          clothFace(border, pos(a, 0.11), pos(a, 0.54), pos(mid, 0.79), pos(b, 0.54));
        }
      }
    }
    if (kyoto || id === 'jp-bunei') {
      ring(0, 0.428, 0.647, 16, false);
      ring(0, 0.428, 0.508, 5, true);
      for (const s of directions) ring(0.244 * s, 0.674, 0.18, 8, false);
    } else if (id === 'mx-fall' || id === 'pe-cajamarca') {
      for (let j = 0; j < 3; j++) ring(0, 0.279 + 0.173 * j, 0.443, 4, true);
    } else {
      ring(0, 0.432, 0.681, id === 'gr-marathon' ? 14 : 8, true);
      for (let j = 0; j < 6; j++) {
        const x0 = -0.782 + 0.258 * j;
        clothFace(
          border,
          point(x0, 0.637, 0.014),
          point(x0 + 0.131, 0.69, 0.014),
          point(x0 + 0.261, 0.637, 0.014),
        );
      }
    }
    post(x, y + 0.12, z, 0.12, 0, 0.27, border);
  }
  function undergrowth(x, y, z, r) {
    for (let i = 0; i < 5; i++) {
      const scale = r * (0.42 + rand() * 0.31);
      foliage.crown(x + rand() * r * 2 - r, y + scale * 0.36, z + rand() * r - r * 0.5, scale, 3);
    }
    for (let i = 0; i < 73; i++) {
      const ox = x + (rand() - 0.5) * r * 3.7,
        oz = z + (rand() - 0.5) * r * 1.3;
      const dx = rand() * 0.44 - 0.22,
        dy = (rand() * 0.48 + 0.16) * r;
      face(
        select(kyoto ? [0x874a2c, 0x6d6430, 0x9b6c42] : [0x8a8445, 0x5c7539, 0x7a744b, 0x4f6028]),
        [ox - 0.052, y, oz],
        [ox + 0.052, y, oz],
        [ox + dx, y + dy, oz + 0.08],
      );
    }
  }
  function masonry(x, y, z, w, h, base, tiles) {
    const th = h / Math.ceil(h / 0.43);
    for (let j = 0; j < Math.ceil(h / 0.43); j++) {
      let a = 0;
      while (a < w - 0.001) {
        const dx = Math.min(w - a, (0.7 + 0.52 * rand()) * (j % 2 && !a ? 0.64 : 1));
        box(
          x - w * 0.5 + a + dx * 0.5,
          y + (j + 0.5) * th,
          z + 0.041 + rand() * 0.021,
          Math.max(0.002, dx - 0.024),
          th - 0.021,
          0.085,
          select(tiles),
        );
        a += dx;
      }
    }
    if (base) box(x, y + h + 0.04, z + 0.015, w + 0.14, 0.1, 0.3, base);
  }

  function boat(x, z, size) {
    const w = size * 3.07,
      waterline = -1.1;
    const section = (u, heave) => [
      x + u * w * (0.86 + heave * 0.17),
      waterline + size * (u ** 4 * 0.79 + heave * 0.64 - 0.14),
      z + size * (1 - u * u) * 0.51,
    ];
    for (let i = 0; i < 18; i++) {
      const a = i / 9 - 1,
        b = (i + 1) / 9 - 1;
      face(0x5a3121, section(a, 0), section(b, 0), section(b, 0.88), section(a, 0.88));
      face(0xbb864e, section(a, 0.88), section(b, 0.88), section(b, 1), section(a, 1));
      if (i % 2 === 0)
        box(x + a * w * 0.92, waterline + 0.34 * size, z + size * 0.47, 0.084, 0.61 * size, 0.08, 0x764630);
    }
    box(x, waterline + size * 2.24, z, 0.117, size * 4.63, 0.129, 0x573924);
    box(x, waterline + size * 3.9, z, size * 4.68, 0.128, 0.128, 0x573924);
    for (const s of directions) {
      const line = (u, v) => [x + u * w * s, waterline + v * size, z + 0.08];
      face(0x69472c, line(0, 4.47), line(0.82, 0.76), line(0.821, 0.81), line(0, 4.55));
      face(0x604736, line(0.65, 3.91), line(0.82, 0.76), line(0.827, 0.85), line(0.66, 3.91));
    }
    function point(a, b) {
      return [
        x + a * size * 2.11,
        waterline + size * (0.96 + 2.9 * b + 0.16 * (1 - b) * a * a),
        z + size * (0.17 + 0.67 * sin(b * 3.04) * (1 - 0.32 * a * a)),
      ];
    }
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 6; j++) {
        const a = (i * 2) / 9 - 1,
          b = ((i + 1) * 2) / 9 - 1,
          d = j / 6,
          e = (j + 1) / 6;
        face(
          i === 4 ? 0x922c23 : i % 2 ? 0xf8e3b1 : 0xe7d7b7,
          point(a, d),
          point(b, d),
          point(b, e),
          point(a, e),
        );
      }
  }
  function palm(x, z, h) {
    const dx = rand() * 1.45 - 0.72;
    post(x, -0.36, z, 0.26, 0.15, h + 0.36, 0x62462e, 8, dx);
    for (let k = 0; k < h / 0.24; k++)
      post(
        x + dx * ((k * 0.24) / h),
        k * 0.24,
        z,
        0.269 - (0.1 * k * 0.24) / h,
        0.24 - (0.1 * k * 0.24) / h,
        0.065,
        0x855e39,
        6,
      );
    for (let i = 0; i < 11; i++) {
      const a = (i * TAU) / 11,
        span = h * (0.29 + 0.26 * rand()),
        drop = rand() * 1.36;
      const point = (u, lift, side) => [
        x + dx + span * u * sin(a) + side * cos(a),
        h + 0.88 * sin(Math.PI * u) - drop * u * u + lift,
        z + span * u * cos(a) - side * sin(a),
      ];
      const tint = select([0x51733d, 0x6d8041, 0x365b34, 0x345639]);
      for (let j = 0; j < 12; j++) {
        const u = j / 12,
          v = (j + 1) / 12;
        const w = 0.38 * (sin(Math.PI * u) * 0.81 + 0.23);
        for (const side of directions)
          face(
            tint,
            point(u, 0, 0),
            point(v, 0, 0),
            point(v + 0.02, -w * 0.51, side * w),
            point(u + 0.046, -w * 0.46, side * w),
          );
      }
    }
  }
  return { box, post, rock, pennant, undergrowth, masonry, palm, boat };
}
