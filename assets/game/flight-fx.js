import { billows, dot, streak } from './billows.js';

const { min } = Math;

// Glows and gunfire for the air battle, drawn by the shared particle system.
export function makePlumes(T, scene, light, tones, night) {
  const cloud = billows(T, scene, {
    light,
    capacity: 1100,
    sun: tones.sun
      .clone()
      .lerp(new T.Color(0xffffff), 0.4)
      .multiplyScalar(night ? 0.4 : 0.95),
    shade: tones.shade.clone().multiplyScalar(night ? 0.8 : 0.9),
    haze: tones.haze,
    far: 420,
  });
  const { emit, now, random } = cloud;
  const glow = (x, y, z, d, tint, a = 1) => now(x, y, z, d * 0.8, tint, a, dot);
  // A round in flight: a white-hot head on a longer burning tail.
  function tracer(p, v, size, tint) {
    const l = Math.hypot(v.x, v.y, v.z) || 1;
    const run = (k) => [(v.x / l) * k, (v.y / l) * k, (v.z / l) * k];
    now(p.x, p.y, p.z, size, tint, 1, streak, 1.2, 0, ...run(size * 15));
    now(p.x, p.y, p.z, size * 0.5, 0xfff3d6, 1, streak, 1.6, 0, ...run(size * 8));
    now(p.x, p.y, p.z, size * 3.2, tint, 0.3, dot);
  }
  function trail(x, y, z, k, burning) {
    emit({
      x: x + (random() - 0.5) * 0.4 * k,
      y: y + (random() - 0.5) * 0.4 * k,
      z: z + (random() - 0.5) * 0.4 * k,
      vx: (random() - 0.5) * 1.2,
      vy: 0.8 + random() * 0.8,
      size: 0.55 * k,
      grow: 1.7 * k,
      life: 1.5 + random() * 1.1,
      tint: burning ? 0x2b2624 : 0x57504b,
      alpha: burning ? 0.88 : 0.5,
      heat: burning,
      cool: 3.4,
      drag: 0.6,
      rise: 0.03,
    });
  }
  return { ...cloud, glow, tracer, trail };
}

// Wind streams retain sampled wing positions, including the roll. Resample
// in world distance rather than frames so a fast display has the same trail.
export function makeWake(T, scene, light) {
  const n = light ? 16 : 28;
  const geometry = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(n * 2 * 3 * 3), 3);
  const tint = new T.BufferAttribute(new Float32Array(n * 2 * 3 * 4), 4);
  const index = [];
  geometry.setAttribute('position', pos.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('color', tint.setUsage(T.DynamicDrawUsage));
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < n - 1; j++)
      for (let k = 0; k < 2; k++) {
        const p = (i * n + j) * 3 + k;
        index.push(p, p + 1, p + 3, p + 1, p + 4, p + 3);
      }
  geometry.setIndex(index);
  const material = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexColors: true,
    toneMapped: false,
  });
  const wake = new T.Mesh(geometry, material);
  wake.frustumCulled = false;
  wake.renderOrder = 3;
  scene.add(wake);
  const path = Array.from({ length: 2 }, () => Array.from({ length: n }, () => new T.Vector3()));
  let started = false;
  let progress = 0;
  return (wings, travel, intensity) => {
    const spacing = 18 / n;
    progress += travel;
    const count = Math.min(n - 1, Math.floor(progress / spacing));
    progress -= spacing * count;
    for (let i = 0; i < 2; i++) {
      const records = path[i];
      if (!started) for (const v of records) v.copy(wings[i]);
      if (count > 0) {
        for (let j = n - 1; j >= count; j--) records[j].copy(records[j - count]);
        for (let k = 0; k < count; k++) records[k].lerpVectors(wings[i], records[count], k / count);
      }
      for (let k = 0; k < n; k++) {
        const v = k ? records[k] : wings[i];
        const f = k / (n - 1);
        const w = (0.03 + 0.13 * intensity) * (1 + f * 1.6);
        const z = v.z + (k ? k * spacing + progress : 0);
        const at = (i * n + k) * 3;
        for (let j = 0; j < 3; j++) {
          pos.setXYZ(at + j, v.x + (j - 1) * w, v.y + (j - 1) * w * 0.45, z);
          tint.setXYZW(
            at + j,
            0.9,
            0.95,
            1,
            j === 1 ? (1 - f) ** 1.6 * min(0.55, 0.05 + intensity * 0.8) : 0,
          );
        }
      }
    }
    started = true;
    pos.needsUpdate = tint.needsUpdate = true;
  };
}

// Blurred airscrews: two swept blades and a bright rim where the tips catch
// the sun. All of them share one draw.
export function airscrews(T, scene, limit) {
  const turn = { value: 0 };
  const mesh = new T.InstancedMesh(
    new T.CircleGeometry(1, 32),
    new T.ShaderMaterial({
      uniforms: { turn },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec2 at;varying float each;
        void main(){at=position.xy;each=instanceMatrix[3].x;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 at;varying float each;uniform float turn;
        void main(){
          float r=length(at),a=atan(at.y,at.x)-turn-each;
          float blade=pow(abs(cos(a)),9.)*smoothstep(1.,.94,r);
          float ghost=pow(abs(cos(a+.9)),5.)*smoothstep(1.,.94,r);
          float rim=smoothstep(.9,.95,r)*smoothstep(1.,.97,r);
          float alpha=.05+.42*blade+.14*ghost+.05*rim;
          vec3 c=mix(vec3(.05,.045,.04),vec3(.6,.5,.3),rim*.5);
          gl_FragColor=vec4(c,alpha*step(r,1.));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
    limit,
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  scene.add(mesh);
  const local = new T.Matrix4();
  return {
    begin(time) {
      mesh.count = 0;
      turn.value = (time * 23) % 6.2832;
    },
    add(plane, z, radius) {
      if (mesh.count >= limit) return;
      plane.updateMatrixWorld();
      local.makeScale(radius, radius, 1).setPosition(0, 0.02, z);
      mesh.setMatrixAt(mesh.count++, local.premultiply(plane.matrixWorld));
    },
    end() {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
