import { lane } from './naval-voyage.js';
import { sculpt } from './naval-vessels.js';
import { rounded } from './finish.js';
import { cards, leaves, leafMaterial } from './foliage.js';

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
  const { sheet, box: block, beam, build } = sculpt(T);
  // Surface numbers: 6 plaster, 7 roof tiles, 8 dressed stone.
  const box = (x, y, z, w, h, d, tint, tag = tint === wall ? 6 : tint === roof ? 7 : 0) =>
    block(x, y, z, w, h, d, tint, tag);
  const eastern = stage.hull === 'junk';
  const steam = stage.hull === 'steamer' || stage.hull === 'liner';
  const ancient = stage.hull === 'galley';
  const desert = stage.country === 'EG' || stage.country === 'IN' || stage.country === 'CL';
  const wall = desert ? 0xc99e71 : eastern ? 0xe1cab2 : steam ? 0x826859 : 0xd3ba91;
  const roof = desert ? 0x996541 : eastern ? 0x2a333f : 0x7b382a;
  const wood = 0x433029;
  // The local seaward direction is +X; the layout faces the fairway.
  box(1, -0.48, 0, 3.8, 2.61, 15, 0x857a6c, 8);
  box(1, 0.91, 0, 4.2, 0.24, 15.34, 0xa39680, 8);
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
            7,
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
            7,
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

// Three trees and their undergrowth, drawn on crossed cards.
function copse(T, stage, light) {
  const { card, build } = cards(T);
  const pines = Math.abs(stage.lat) > 47 || ['GR', 'TR', 'JP', 'KR'].includes(stage.country);
  for (let j = -1; j <= 1; j++) {
    const x = 0.7 * sin(j * 13.4),
      z = j * 1.6,
      h = 4.6 + 1.3 * sin(4.82 * j + 1);
    const kind = pines && j !== 1 ? 2 : j ? 0 : 1;
    const w = h * (kind === 2 ? 0.86 : 1.04);
    for (let i = 0; i < (light ? 2 : 3); i++)
      card(
        x,
        -0.4,
        z,
        w,
        h * (kind === 2 ? 1.12 : 1),
        kind,
        j * 1.3 + (i * PI) / (light ? 2 : 3),
        1 - 0.1 * i,
      );
  }
  for (let j = 0; j < (light ? 4 : 11); j++) {
    const a = j * 2.4;
    card(
      sin(a) * (0.7 + j * 0.13),
      -0.3,
      cos(a) * (1 + j * 0.2),
      1.5,
      0.75 + 0.3 * sin(j * 5),
      3,
      a * 1.7,
      0.9,
    );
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
    }
  }
  return build();
}

// Weathered boulders: cut by a few flat planes, then worn by noise.
function boulder(T, light) {
  const g = new T.IcosahedronGeometry(1, light ? 2 : 6);
  const p = g.attributes.position;
  const v = new T.Vector3();
  const cuts = Array.from({ length: 11 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 11,
      r = Math.sqrt(1 - y * y);
    return new T.Vector3(r * cos(i * 2.4 + 0.6), y, r * sin(i * 2.4 + 0.6));
  });
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let r = 1.12;
    for (const [k, c] of cuts.entries()) {
      const d = v.dot(c);
      if (d > 0.1) r = Math.min(r, (0.76 + 0.17 * variation(k * 3.1)) / d);
    }
    const crack = 1 - Math.abs(sin(v.x * 5.1 + 2 * sin(v.y * 4.3)) * cos(v.z * 4.7 + v.y * 3));
    r += 0.035 * sin(v.x * 9 + v.y * 7) * cos(v.z * 8) - 0.07 * crack ** 6 + 0.014 * sin(v.y * 31 + v.x * 23);
    p.setXYZ(i, v.x * r + 0.2 * v.y, v.y * r, v.z * r + 0.12 * v.y);
  }
  return rounded(T, g);
}

// Plaster, tiles and masonry share the ship's vertex layout.
function masonry(T, tile) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: T.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: tile };
    shader.vertexShader =
      'attribute vec4 weave;varying float kind;varying vec3 spot,ways;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nkind=weave.w;spot=position;ways=abs(normal);',
      );
    shader.fragmentShader =
      'varying float kind;varying vec3 spot,ways;uniform sampler2D grain;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        vec2 face=ways.x>ways.z?spot.zy:spot.xy;
        if(ways.y>.7)face=spot.xz;
        float g1=texture2D(grain,face*.13).r,g2=texture2D(grain,face*.71).r;
        float cut=0.;
        if(kind>7.5){
          vec2 b=face*vec2(.95,1.9);
          b.x+=.5*floor(mod(b.y,2.));
          vec2 e=abs(fract(b)-.5);
          cut=smoothstep(.43,.49,max(e.x,e.y));
          float each=fract(sin(dot(floor(b),vec2(12.7,78.2)))*437.5);
          diffuseColor.rgb*=(.62+.5*each)*(.6+.8*g2)*(1.-.5*cut);
          diffuseColor.rgb*=mix(vec3(.42,.5,.42),vec3(1.),smoothstep(-.7,.5,spot.y));
        }else if(kind>6.5){
          // Overlapping courses of curved tiles.
          vec2 t=vec2((ways.x>ways.z?spot.z:spot.x)*5.6,spot.y*6.4);
          float barrel=abs(fract(t.x)-.5)*2.;
          float lip=fract(t.y);
          float each=fract(sin(dot(floor(t),vec2(3.7,91.2)))*917.3);
          diffuseColor.rgb*=(.55+.55*each)*(.55+.55*(1.-barrel*barrel))*(.6+.45*smoothstep(0.,.3,lip))*(.75+.5*g2);
        }else if(kind>5.5){
          float streak=texture2D(grain,vec2(face.x*.9,face.y*.07)).r;
          float patchy=smoothstep(.56,.68,texture2D(grain,face*.29+4.).r);
          diffuseColor.rgb*=.74+.34*g1+.16*g2-.26*streak*smoothstep(1.,6.,spot.y);
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.62,.52),patchy*.6);
          diffuseColor.rgb*=.62+.38*smoothstep(.9,2.4,spot.y);
        }else diffuseColor.rgb*=.6+.7*texture2D(grain,vec2(face.x*1.4,face.y*.3)).r;`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          'if(kind<.5&&vColor.r>.9&&vColor.b<.2)totalEmissiveRadiance+=vColor.rgb*.7;',
        );
  };
  mat.customProgramCacheKey = () => 'harbour';
  return mat;
}

export function coast(T, scene, stage, light, tile, clock) {
  const rock = boulder(T, light);
  const solid = masonry(T, tile);
  const dry = ['CL', 'EG', 'IN'].includes(stage.country) || stage.id === 'au-coral';
  const cragMaterial = new T.MeshStandardMaterial({ roughness: 0.93 });
  cragMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: tile };
    shader.vertexShader =
      'varying vec3 localRock;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalRock=position;');
    shader.fragmentShader =
      'varying vec3 localRock; uniform sampler2D grain;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec3 rp=localRock*2.2;
        vec3 rw=abs(normalize(localRock));
        vec2 panel=rw.x>rw.z?rp.zy:rp.xy;
        if(rw.y>.75)panel=rp.xz;
        float stratum=texture2D(grain,panel*vec2(.05,.21)).r;
        float rough=texture2D(grain,panel*.47).r;
        float fine=texture2D(grain,panel*1.9).r;
        float crack=smoothstep(.0,.14,abs(texture2D(grain,panel*.11+3.).r*2.-1.));
        diffuseColor.rgb*=(.4+stratum*.75+rough*.45)*(.6+.6*fine)*(.5+.5*crack);
        float tide=smoothstep(-.12,.24,localRock.y+rough*.14);
        diffuseColor.rgb*=mix(vec3(.3,.34,.27),vec3(1.),tide);
        float moss=smoothstep(.6,.95,localRock.y+rough*.4);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.17,.06)*(.5+fine),moss*.75);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
        vec2 bump=texture2D(grain,panel*.33).gb+texture2D(grain,panel*1.1).gb*.7-.85;
        normal=normalize(normal+vec3(bump.x,bump.y,0.)*.9);
        roughnessFactor=mix(.35,.94,tide);`,
        );
  };
  const stone = batch(T, scene, rock, cragMaterial, 210, 'crags');
  const autumn = stage.weather === 'amber' || stage.weather === 'cinder';
  const leaf = dry ? null : leafMaterial(T, leaves(T, { autumn, light }), { clock, soft: !light });
  const trees = batch(
    T,
    scene,
    dry ? grove(T, true, light) : copse(T, stage, light),
    leaf ? leaf.material : solid,
    light ? 25 : 90,
    'coastal groves',
  );
  if (leaf) trees.customDepthMaterial = leaf.depth;
  const haven = batch(T, scene, port(T, stage), solid, 8, 'port');
  const items = [stone, trees, haven];
  for (const item of items) item.castShadow = item.receiveShadow = !light;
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
          if (!light && variation(k + 31) > 0.4)
            add(
              trees,
              edge + sign * (4.6 + 2 * variation(k + 9)),
              1.7,
              s + 3,
              2.1 * k,
              scale,
              scale * 0.9,
              scale,
            );
        }
      }
    }
    for (const o of v.things) if (o.type === 'reef') reef(o.x, o.s, o.radius, o.seed, false);
    upload(items);
  };
}
