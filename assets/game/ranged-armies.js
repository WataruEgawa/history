import { outfits } from './ranged-soldiers.js';

const { PI, max } = Math;

// The two hosts behind the duel: ranks of men with shields, spears or
// muskets, standing in the distance and stirring as they wait. One draw each.
function figure(T, modern) {
  const position = [],
    color = [],
    part = [];
  const c = new T.Color();
  function add(geometry, x, y, z, tint, tag = 0, rx = 0, rz = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.rotateX(rx);
    g.rotateZ(rz);
    const p = g.attributes.position;
    c.set(tint);
    for (let i = 0; i < p.count; i++) {
      position.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z);
      color.push(c.r, c.g, c.b);
      part.push(tag);
    }
  }
  const limb = (a, b, h) => new T.CylinderGeometry(a, b, h, 6, 1);
  // Tag 1 takes the coat's colour, tag 2 the trim.
  for (const s of [-1, 1]) {
    add(limb(0.1, 0.075, 0.84), s * 0.12, 0.44, 0, 0x5a4a40);
    add(limb(0.075, 0.06, 0.6), s * 0.31, 1.17, 0.06, 0xffffff, 1, -0.35, s * 0.12);
  }
  add(new T.CylinderGeometry(0.2, 0.29, 0.86, 8, 1), 0, 1.13, 0, 0xffffff, 1);
  add(new T.CylinderGeometry(0.12, 0.2, 0.12, 8, 1), 0, 1.6, 0, 0xffffff, 1);
  add(new T.SphereGeometry(0.13, 8, 6), 0, 1.77, 0.01, 0xb8825f);
  add(
    new T.CylinderGeometry(modern ? 0.12 : 0.05, 0.15, modern ? 0.17 : 0.2, 8, 1),
    0,
    1.89,
    -0.01,
    modern ? 0x2a2c33 : 0x8d8a82,
  );
  add(new T.CylinderGeometry(0.215, 0.235, 0.07, 8, 1), 0, 1.02, 0, 0x3a2a20);
  if (modern) {
    add(limb(0.025, 0.035, 1.35), 0.3, 1.35, 0.2, 0x4a3324, 0, 0.1);
    add(limb(0.006, 0.014, 0.42), 0.3, 2.2, 0.29, 0xc4c9cf, 0, 0.1);
  } else {
    add(limb(0.018, 0.022, 2.9), 0.34, 1.5, 0.16, 0x5b4128);
    add(limb(0.002, 0.045, 0.3), 0.34, 3.08, 0.16, 0xc4c9cf);
    const shield = new T.CylinderGeometry(0.34, 0.34, 0.05, 12, 1);
    add(shield, -0.3, 1.2, 0.24, 0xffffff, 2, PI / 2);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  g.setAttribute('part', new T.Float32BufferAttribute(part, 1));
  g.computeVertexNormals();
  return g;
}

export function armies({ T, scene, stage, land, quality }) {
  const light = quality === 'light';
  const modern = stage.mode === 'scope';
  const outfit = outfits[stage.id];
  const clock = { value: 0 };
  const count = light ? 44 : 170;
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock;
    shader.uniforms.trim = { value: new T.Color(outfit[4]) };
    shader.vertexShader =
      'attribute float part;uniform float clock;uniform vec3 trim;\n' +
      shader.vertexShader
        .replace(
          '#include <color_vertex>',
          `#include <color_vertex>
        vec3 coat=instanceColor;
        vColor=color*(part>1.5?mix(trim,coat,.35):part>.5?coat:vec3(1.));`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        float own=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9,78.2)))*437.5)*6.28;
        float lift=max(0.,position.y-.5);
        transformed.x+=lift*.045*sin(clock*1.3+own);
        transformed.z+=lift*.06*sin(clock*1.7+own*2.);
        transformed.y+=.03*abs(sin(clock*2.2+own));`,
        );
  };
  const mesh = new T.InstancedMesh(figure(T, modern), material, count);
  mesh.name = 'Ranged · hosts';
  mesh.frustumCulled = false;
  mesh.receiveShadow = !light;
  const o = new T.Object3D(),
    c = new T.Color();
  let seed = 7,
    n = 0;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const files = modern ? 12 : 9;
  for (let block = 0; block < 6 && n < count; block++) {
    const side = block % 2 ? 1 : -1;
    const row = Math.floor(block / 2);
    for (let k = 0; k < 40 && n < count; k++) {
      const d = 32 + row * 9 + Math.floor(k / files) * 1.7 + random() * 0.3;
      const out = land.shore && side > 0 ? 0.4 : 3.4;
      const x = land.road(d) + side * (out + (k % files) * 1.12) + (random() - 0.5) * 0.25;
      if (land.shore && x - land.road(d) > 3) continue;
      if (!land.open && Math.abs(x) < 12) continue;
      o.position.set(x, land.height(x, d) - 0.04, -d);
      o.rotation.y = (random() - 0.5) * 0.24;
      o.scale.setScalar(0.94 + random() * 0.12);
      o.updateMatrix();
      mesh.setMatrixAt(n, o.matrix);
      mesh.setColorAt(n++, c.set(outfit[1]).multiplyScalar(0.7 + random() * 0.45));
    }
  }
  mesh.count = max(1, n);
  mesh.visible = n > 0;
  scene.add(mesh);
  return (time) => {
    clock.value = time;
  };
}
