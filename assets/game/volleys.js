// The encounter clock owns every warning and its contact frame. Project a
// moving illustration into that warning without introducing another hit test.
import { particleMask } from './effects-impact.js';

const { sin, cos, PI, max, min, sqrt } = Math;
const clamp = (v) => min(1, max(0, v));
const cloud = 0,
  glow = 1,
  streak = 2,
  ink = 3,
  shade = 4;

// Shared camera-facing quads for smoke, glints and tapered marks. A zero
// opacity contribution with premultiplied RGB gives the luminous marks an
// additive blend without adding another material or draw per streak.
function brush(T, scene, limit) {
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3),
  );
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  function stream(name) {
    const buffer = new T.InstancedBufferAttribute(new Float32Array(limit * 4), 4);
    geometry.setAttribute(name, buffer.setUsage(T.DynamicDrawUsage));
    return buffer;
  }
  const origins = stream('originSize'),
    traces = stream('pathStyle'),
    colors = stream('pigment');
  const material = new T.ShaderMaterial({
    uniforms: { billows: { value: particleMask(T, false) } },
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      attribute vec4 originSize, pathStyle, pigment;
      varying vec2 vPoint;
      varying vec4 vColor;
      varying float vStyle;
      void main(){
        vPoint=position.xy;
        vColor=pigment;
        vStyle=pathStyle.w;
        vec4 eye=modelViewMatrix*vec4(originSize.xyz,1.);
        if(vStyle>3.5) {
          eye.xyz+=mat3(modelViewMatrix)*vec3(vPoint.x,0.,-vPoint.y)*originSize.w;
        } else if(vStyle<1.5) {
          eye.xy+=vPoint*originSize.w;
        } else {
          vec3 direction=mat3(modelViewMatrix)*pathStyle.xyz;
          vec2 right=vec2(direction.y,-direction.x)/max(.0001,length(direction.xy));
          eye.xyz+=direction*(vPoint.y*.5+.5);
          eye.xy+=right*originSize.w*vPoint.x*(.59-.41*vPoint.y);
        }
        gl_Position=projectionMatrix*eye;
      }
    `,
    fragmentShader: `
      uniform sampler2D billows;
      varying vec2 vPoint;
      varying vec4 vColor;
      varying float vStyle;
      void main(){
        float coverage;
        if(vStyle<.5) coverage=texture2D(billows,vPoint*.5+.5).a;
        else if(vStyle<1.5 || vStyle>3.5) {
          float r2=dot(vPoint,vPoint);
          coverage=exp(-5.*r2)*(1.-smoothstep(.45,1.,r2));
        } else {
          coverage=(1.-smoothstep(.29,1.,abs(vPoint.x)))*(1.-smoothstep(-.18,1.,vPoint.y));
        }
        gl_FragColor=vec4(vColor.rgb,1.);
        #include <colorspace_fragment>
        float alpha=coverage*vColor.a;
        bool lit=vStyle>.5 && vStyle<2.5;
        gl_FragColor=vec4(gl_FragColor.rgb*alpha,lit?0.:alpha);
      }
    `,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Field · sky and smoke';
  mesh.frustumCulled = mesh.visible = false;
  mesh.renderOrder = 3;
  scene.add(mesh);
  let count = 0;
  function dab(style, x, y, z, size, c, alpha, dx = 0, dy = 0, dz = 0) {
    if (count === limit || alpha <= 0) return;
    origins.setXYZW(count, x, y, z, size);
    traces.setXYZW(count, dx, dy, dz, style);
    colors.setXYZW(count, c.r, c.g, c.b, alpha);
    count++;
  }
  function flush() {
    mesh.visible = count > 0;
    geometry.instanceCount = count;
    if (count)
      for (const attribute of [origins, traces, colors]) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, count * 4);
        attribute.needsUpdate = true;
      }
    count = 0;
  }
  return { dab, flush };
}

export function makeVolleys(T, scene, lightMode = false) {
  const reduced = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const sparse = lightMode || reduced;
  const { dab, flush } = brush(T, scene, sparse ? 128 : 256);
  const ash = new T.Color(0x342d31),
    soot = new T.Color(0x120f13),
    mist = new T.Color(0xc4c5c6);
  const flame = new T.Color(0xff5e21),
    gold = new T.Color(0xffbc61),
    white = new T.Color(0xfff3ce);
  const sand = new T.Color(0x987957),
    stone = new T.Color(0x635447);
  const rock = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ roughness: 0.87, flatShading: true }),
    sparse ? 36 : 72,
  );
  rock.name = 'Field · falling fragments';
  rock.frustumCulled = rock.visible = false;
  rock.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(rock);
  const model = new T.Object3D();
  const after = Array.from({ length: 6 }, () => ({ life: 0 }));
  let cursor = 0;
  function emit(e) {
    if (e.type !== 'shock' || !e.volley) return;
    const mark = after[cursor++ % after.length];
    mark.life = mark.duration = e.volley === 'ember' ? 1.17 : 0.78;
    mark.volley = e.volley;
    mark.x = e.x;
    mark.z = e.z;
    mark.inner = e.shape === 'ring' ? e.inner : 0;
    mark.zone = e.radius;
  }
  function chip(x, y, z, r, a, c) {
    if (rock.count === rock.instanceMatrix.count || r <= 0) return;
    model.position.set(x, y, z);
    model.rotation.set(a * 1.37, a + 0.21, a * 0.43);
    model.scale.set(r * 1.14, r * 0.81, r);
    model.updateMatrix();
    rock.setMatrixAt(rock.count, model.matrix);
    rock.setColorAt(rock.count++, c);
  }
  function ember(h, u) {
    const t = reduced ? 0.03 : 1 - u;
    const x = h.x - 3.8 * t;
    const z = h.z - 5.1 * t;
    const y = 0.24 + t * (8.5 - 2.7 * t);
    const r = reduced ? 0.126 : 0.213;
    if (!reduced) {
      for (let j = sparse ? 5 : 11; j > 0; j--) {
        const f = j / (sparse ? 6 : 12);
        const v = t + 0.217 * f;
        const offset = sin(19 * f + u * 7) * 0.127 * f;
        const left = h.x - 3.8 * v + offset;
        const high = 0.25 + v * (8.5 - 2.7 * v);
        const back = h.z - 5.1 * v;
        dab(cloud, left, high, back, 0.33 + 0.59 * f, ash, 0.83 * (1 - f));
        dab(glow, left, high, back, 0.21 + 0.32 * f, flame, 0.77 * (1 - f));
      }
    }
    dab(shade, x, 0.062, z, 0.85 + t * 0.33, soot, 0.55 * (1 - t));
    chip(x, y, z, r, 6 * u, soot);
    dab(glow, x, y, z, r * 4.9, flame, reduced ? 0.29 : 0.86);
    dab(glow, x + 0.08, y + 0.175, z + 0.07, r * 1.72, gold, 0.97);
    dab(glow, x + 0.08, y + 0.197, z + 0.08, r * 0.87, white, 0.88);
  }

  function burst(h, t) {
    const fade = 1 - t;
    const radius = h.zone;
    const number = reduced ? 3 : sparse ? 9 : 18;
    for (let i = 0; i < number; i++) {
      const a = i * 2.4 + h.x;
      const p = sin(i * 36.13);
      const r = radius * (reduced ? 0.16 : (0.21 + 0.18 * p) * (0.42 + sqrt(t) * 1.65));
      const x = h.x + r * cos(a) - 0.5 * t;
      const z = h.z + r * sin(a);
      const y = 0.35 + t * (1.46 + 0.82 * cos(i * 8.12));
      const size = (1.11 + 0.32 * p) * (0.82 + 1.35 * t);
      dab(cloud, x, y, z, size, i % 6 === 0 ? mist : ash, (reduced ? 0.16 : 0.82) * fade * sqrt(fade));
      if (!reduced && t < 0.48) dab(glow, x, y - 0.067, z, size, flame, 0.35 * (1 - t / 0.48));
    }
    if (reduced) return;
    if (t < 0.28) {
      const hot = 1 - t / 0.28;
      dab(glow, h.x, 0.41, h.z, 1.8 + 2 * t, flame, hot);
      dab(glow, h.x, 0.42, h.z, 0.89 + 2 * t, white, hot);
    }
    for (let i = 0; i < (sparse ? 13 : 33); i++) {
      const a = i * 2.4 + h.z;
      const f = clamp(t * (1.38 + 0.43 * sin(i * 6.7)));
      const dist = radius * (0.68 + 0.27 * sin(i * 3.36)) * f * (2 - f);
      const height = 0.24 + sin(f * PI) * (1.4 + 0.9 * cos(i * 8.74));
      dab(
        streak,
        h.x + cos(a) * dist,
        height,
        h.z + sin(a) * dist,
        0.031,
        i % 3 ? gold : flame,
        1 - f,
        -0.24 * cos(a) * (1 - f),
        0.53 * (f - 0.5),
        -0.24 * sin(a) * (1 - f),
      );
    }
  }

  // Use the same polar sample for the falling marks and their short-lived
  // dust. In an annular warning even the nearest stone misses the centre.
  function shower(h, t, landed) {
    const rubble = h.volley === 'stone';
    const count = rubble ? (sparse ? 9 : 19) : sparse ? 7 : 16;
    const inner = rubble ? h.inner : 0;
    const seed = h.x * 1.327 + h.z * 0.478;
    for (let i = 0; i < count; i++) {
      const a = seed + i * 2.39996 + 0.18 * cos(5.382 * i + seed);
      const w = (i + 0.5) / count;
      const r = inner + (h.zone - inner) * (rubble ? 0.12 + 0.76 * w : 0.91 * sqrt(w));
      const x = h.x + r * sin(a),
        z = h.z + r * cos(a);
      const noise = sin(1.641 * i + cos(i * 6.781) + seed);
      const scale = rubble ? 0.2 + 0.082 * noise : 0.038 + 0.011 * noise;
      if (!landed) {
        const v = reduced ? 0.061 : clamp((1 - t) * (1 + 0.263 * noise));
        const height = 0.14 + v * (rubble ? 8.7 : 7.3);
        const dy = 1.6 + 0.43 * noise;
        const driftX = 0.52 + 0.17 * cos(seed * 2 + 0.91 * i);
        const driftZ = 0.29 + 0.19 * sin(a);
        const px = x - (height - 0.14) * driftX,
          pz = z - (height - 0.14) * driftZ;
        if (rubble) {
          dab(shade, px, 0.069, pz, scale * 4, soot, 0.59 * (1 - v));
          chip(px, height, pz, scale, a + 7 * v, stone);
          if (!reduced) dab(streak, px, height, pz, 0.07, sand, 0.47, -1.3 * driftX, 1.3, -1.3 * driftZ);
        } else {
          dab(ink, px, height, pz, scale * 1.49, soot, 0.95, -driftX * dy, dy, -driftZ * dy);
          dab(streak, px, height, pz, scale * 0.78, white, 0.96, -driftX * dy, dy, -driftZ * dy);
          if (!sparse) dab(glow, px, height, pz, 0.17, gold, 0.8);
        }
        continue;
      }
      const fade = 1 - t;
      dab(
        cloud,
        x,
        0.13 + t * (0.53 + 0.26 * noise),
        z,
        (rubble ? 1.04 : 0.43) * (0.61 + t),
        rubble ? sand : mist,
        0.68 * fade,
      );
      if (rubble && !reduced) {
        const f = clamp(t * 1.52);
        dab(shade, x, 0.052, z, scale * 3.65, soot, 0.64 * fade);
        chip(x, 0.08 + Math.abs(sin(PI * f * 2)) * 0.41 * (1 - f), z, scale * fade, a + 3 * f, stone);
        chip(
          x + 0.14,
          0.07 + sin(PI * f) * (0.45 + 0.23 * noise),
          z - 0.11,
          scale * 0.42 * fade,
          a - 7 * f,
          sand,
        );
      } else if (!rubble) {
        const u = 0.65 * fade;
        dab(ink, x, 0.03, z, 0.027, soot, fade, -0.6 * u, u, -0.34 * u);
        if (!reduced) dab(streak, x, 0.1, z, 0.026, gold, fade * fade, -0.22, u * 0.73, -0.21);
      }
    }
  }
  function submit() {
    flush();
    rock.visible = rock.count > 0;
    if (rock.visible) {
      rock.instanceMatrix.needsUpdate = true;
      rock.instanceColor.needsUpdate = true;
    }
  }
  function clear() {
    for (const item of after) item.life = 0;
    rock.count = 0;
    submit();
  }
  function update(game, motion) {
    if (!game || game.finishTime || game.phase === 2) return clear();
    rock.count = 0;
    for (const item of after) {
      if (item.life <= 0) continue;
      item.life -= motion;
      if (item.life <= 0) continue;
      const t = 1 - item.life / item.duration;
      if (item.volley === 'ember') burst(item, t);
      else shower(item, t, true);
    }
    for (const h of game.hazards) {
      if (!h.volley || h.wind <= 0) continue;
      const t = clamp(1 - h.wind / h.duration);
      if (h.volley === 'ember') ember(h, t);
      else shower(h, t, false);
    }
    submit();
  }
  return { update, emit, clear };
}
