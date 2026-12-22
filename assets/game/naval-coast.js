import { lane } from './naval-voyage.js';
import { sculpt } from './naval-vessels.js';

const { sin, cos, PI, floor, abs } = Math;
const sides = [-1, 1];
const variation = (n) => 0.5 + 0.5 * sin(29.417 * n + sin(n * 43.2) * 1.64);

// Repeatable terrain furniture. Positions are derived from the course knot
// space, so the same headland remains in place when graphics quality changes.
export function batch(T, scene, shape, material, capacity, name, order = 0) {
  const group = new T.InstancedMesh(shape, material, capacity);
  group.count = 0;
  group.frustumCulled = false;
  group.name = 'Voyage · ' + name;
  group.renderOrder = order;
  group.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(group);
  return group;
}

export function upload(groups) {
  for (const group of groups) {
    group.visible = group.count > 0;
    if (!group.visible) continue;
    for (const attribute of [group.instanceMatrix, group.instanceColor]) {
      if (!attribute) continue;
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, attribute.itemSize * group.count);
      attribute.needsUpdate = true;
    }
  }
}

function port(T, stage) {
  const { sheet, box, beam, build } = sculpt(T);
  const eastern = stage.hull === 'junk';
  const steam = stage.hull === 'steamer' || stage.hull === 'liner';
  const ancient = stage.hull === 'galley';
  const desert = stage.country === 'EG' || stage.country === 'IN' || stage.country === 'CL';
  const wall = desert ? 0xc99e71 : eastern ? 0xe1cab2 : steam ? 0x826859 : 0xd3ba91;
  const roof = desert ? 0x996541 : eastern ? 0x2a333f : 0x7b382a;
  const wood = 0x433029;
  // The local seaward direction is +X; the layout faces the fairway.
  box(1, -0.48, 0, 3.8, 2.61, 15, 0x706457);
  box(1, 0.91, 0, 4.2, 0.24, 15.34, 0x998568);
  box(3.88, 0.66, 0.82, 2.3, 0.29, 5.9, wood);
  for (let j = 0; j < 6; j++) {
    const z = -1.7 + j * 1.03;
    box(4.88, 0.09, z, 0.16, 1.72, 0.18, wood);
    box(3.36, 0.09, z, 0.16, 1.72, 0.18, wood);
  }
  for (let j = 0; j < 4; j++) {
    const z = -5.28 + 3.51 * j;
    const tower = j === 2,
      h = tower ? 6.63 : 3.06 + 1.46 * variation(stage.year + j);
    box(1.3, h / 2 + 0.7, z, 2.42, h, 3.31, wall);
    for (let y = 2; y < h + 0.24; y += 1.62) {
      for (let i = -1; i <= 1; i++) {
        box(2.52, y, z + i * 0.857, 0.092, 0.66, 0.426, wood);
        if ((i + j) % 2 === 0) box(2.58, y, z + i * 0.857, 0.019, 0.49, 0.26, 0xffc66b);
      }
    }
    for (let i = 0; i < (tower && eastern ? 3 : 1); i++) {
      const y = h + 0.66 - i * 1.63;
      box(1.3, y, z, 2.97, 0.256, 3.74, roof);
      if (!desert || tower) {
        for (const side of sides) {
          const r = side * 1.54;
          sheet(
            [
              [
                [1.3 + r, y, z - 1.9],
                [1.3 + r, y, z],
                [1.3 + r, y, z + 1.9],
              ],
              [
                [1.3, y + 0.94, z - 1.32],
                [1.3, y + 1.16, z],
                [1.3, y + 0.94, z + 1.32],
              ],
            ],
            roof,
          );
          sheet(
            [
              [
                [1.3 - 1.51, y, z + 1.89 * side],
                [1.3 + 1.51, y, z + 1.89 * side],
              ],
              [
                [1.29, y + 0.94, z + 1.32 * side],
                [1.31, y + 0.94, z + 1.32 * side],
              ],
            ],
            roof,
          );
        }
      }
    }
    if (tower) {
      if (steam) {
        beam([0.46, 5, z], [0.46, 11, z], 0.64, 0x79392b, 0, 8, 0.412);
        beam([0.46, 10.73, z], [0.46, 11.1, z], 0.508, wood, 0, 8);
      } else {
        beam([1.3, h + 1, z], [1.3, h + 4.18, z], 0.066, wood);
        sheet(
          [
            [
              [1.3, h + 3.91, z],
              [1.68, h + 4.01, z + 1.43],
              [1.46, h + 3.72, z + 2.15],
            ],
            [
              [1.3, h + 2.73, z],
              [1.68, h + 2.89, z + 1.43],
              [1.46, h + 2.69, z + 2.37],
            ],
          ],
          eastern ? 0xb93421 : 0xd9943d,
        );
      }
    }
  }
  if (ancient)
    for (let j = 0; j <= 7; j++) {
      const z = -6.48 + j * 1.82;
      beam([2.77, 0.96, z], [2.77, 3.44, z], 0.144, wall, 0, 7, 0.119);
      box(2.77, 3.49, z, 0.43, 0.182, 0.46, wall);
    }
  return build();
}

function grove(T, dry, light) {
  const { sheet, beam, build } = sculpt(T);
  for (let j = -1; j <= 1; j++) {
    const x = 0.58 * sin(j * 13.4),
      z = j * 1.45,
      h = 3.72 + 1.43 * sin(4.82 * j);
    beam([x, -0.57, z], [x + 0.27, h, z], 0.173, 0x54402b, 0, 4, 0.094);
    if (dry) {
      for (let i = 0; i < 8; i++) {
        const a = i * PI * 0.25;
        const path = [];
        for (const [r, y, w] of [
          [0, 0, 0.032],
          [0.83, 0.41, 0.31],
          [1.69, -0.13, 0.199],
          [1.96, -0.69, 0.018],
        ]) {
          path.push(
            sides.map((side) => [
              x + 0.27 + sin(a) * r + side * w * cos(a),
              h + y,
              z + cos(a) * r - side * w * sin(a),
            ]),
          );
        }
        sheet(path, 0x617539);
      }
    } else {
      // Each lower bough sags at a different angle. Staggering the
      // tips also breaks up the outline against the horizon.
      const n = light ? 8 : 14;
      for (let i = 0; i < 4; i++) {
        const rows = [[], []];
        for (let k = 0; k <= n; k++) {
          const theta = (2 * PI * k) / n + i * 0.416;
          const f = variation((k % n) * 3.86 + i * 11.1 + j * 63);
          const r = (1.35 - 0.228 * i) * (0.56 + 0.48 * f + 0.17 * (k % 2));
          const y = h * (0.24 + i * 0.183);
          rows[0].push([
            x + 0.17 + r * sin(theta),
            y + 0.44 * f - 0.28 * (k % 2),
            z + r * cos(theta),
            0.52 + 0.48 * f,
          ]);
          rows[1].push([x + 0.28, y + h * 0.442, z, 1]);
        }
        sheet(rows, [0x143934, 0x1d4e3a, 0x2d5a43, 0x476c49][i]);
      }
    }
  }
  return build();
}

export function coast(T, scene, stage, light, tile) {
  const rock = new T.DodecahedronGeometry(1, 0);
  const p = rock.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    p.setXYZ(i, x + 0.294 * y, y + 0.124 * sin(23 * z + 16 * x), z + 0.175 * y);
  }
  rock.computeVertexNormals();
  const solid = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, side: T.DoubleSide });
  const dry = ['CL', 'EG', 'IN'].includes(stage.country) || stage.id === 'au-coral';
  const cragMaterial = new T.MeshStandardMaterial({ roughness: 0.95, flatShading: true });
  cragMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: tile };
    shader.vertexShader =
      'varying vec3 localRock;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalRock=position;');
    shader.fragmentShader =
      'varying vec3 localRock; uniform sampler2D grain;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        vec2 panel=vec2(localRock.x+.63*localRock.z,localRock.y-.26*localRock.z);
        float stratum=texture2D(grain,panel*vec2(.14,.37)).r;
        float rough=texture2D(grain,panel*1.63).r;
        diffuseColor.rgb*=.26+stratum*.73+rough*.59;
        diffuseColor.rgb*=.27+.75*smoothstep(-.26,.29,localRock.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.096,.171,.065),smoothstep(.73,.94,localRock.y+stratum*.18)*.69);`,
      );
  };
  const stone = batch(T, scene, rock, cragMaterial, 210, 'crags');
  const trees = batch(T, scene, grove(T, dry, light), solid, light ? 25 : 54, 'coastal groves');
  const haven = batch(T, scene, port(T, stage), solid, 8, 'port');
  const items = [stone, trees, haven];
  const pivot = new T.Object3D();
  const tint = new T.Color();
  const seed = stage.year + stage.lon;
  function add(group, x, y, s, angle, w, h, d, color) {
    if (group.count === group.instanceMatrix.count) return;
    pivot.position.set(x, y, -s);
    pivot.rotation.set(0, angle, 0);
    pivot.scale.set(w, h, d);
    pivot.updateMatrix();
    group.setMatrixAt(group.count, pivot.matrix);
    if (color) group.setColorAt(group.count, color);
    group.count++;
  }
  function reef(x, s, r, j, land) {
    const count = land ? (light ? 1 : 3) : 6;
    for (let i = 0; i < count; i++) {
      const t = i / count,
        a = i * 2.4 + j;
      const scale = r * (1 - t * 0.69);
      const y = land ? 0.61 : 0.09;
      tint.setHex(dry ? 0xa67856 : 0x615749).multiplyScalar(0.52 + variation(a) * 0.76);
      add(
        stone,
        x + r * t * sin(a),
        y,
        s + r * t * cos(a),
        a,
        scale,
        scale * (0.59 + 0.79 * variation(j)),
        scale,
        tint,
      );
    }
  }
  return function update(v) {
    for (const item of items) item.count = 0;
    const first = floor(v.s / 7) - 4;
    for (let i = first; i < first + 29; i++) {
      const s = i * 7 + variation(i + seed) * 2.6;
      const { x, w } = lane(stage, s);
      for (const sign of sides) {
        const k = seed + i * 2.81 + sign * 5;
        const edge = x + w * sign;
        const dx = lane(stage, s + 1).x - x;
        if ((i + sign * 3 + 4) % 11 === 0) {
          add(haven, edge, 0, s, (sign === 1 ? PI : 0) + dx, 1, 1, 1);
          continue;
        }
        if (variation(k) > 0.26) reef(edge + sign * 0.12, s, 1.09 + 1.84 * variation(k + 5), k, true);
        if ((!light || i % 2) && variation(k + 14) > 0.23) {
          const scale = 0.69 + variation(k + 66) * 0.91;
          add(trees, edge + sign * 1.86, 0.57, s, 3.61 * k, scale, scale, scale);
        }
      }
    }
    for (const o of v.things) if (o.type === 'reef') reef(o.x, o.s, o.radius, o.seed, false);
    upload(items);
  };
}
