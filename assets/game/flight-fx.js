// Every spark, glow, tail and shock wave shares this point-sprite draw.
export function makePlumes(T, scene, light, random) {
  const capacity = light ? 1024 : 2112;
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(capacity * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array(capacity * 4), 4);
  const marks = new T.BufferAttribute(new Float32Array(capacity * 2), 2);
  geometry.setAttribute('position', positions.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('tint', colors.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('mark', marks.setUsage(T.DynamicDrawUsage));
  const pixels = { value: 500 };
  const material = new T.ShaderMaterial({
    uniforms: { pixels },
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float pixels;
      attribute vec4 tint;
      attribute vec2 mark;
      varying vec4 col;
      varying float form;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        col=tint;
        form=mark.y;
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(pixels*projectionMatrix[1][1]*mark.x/max(.01,-eye.z),1.,220.);
      }`,
    fragmentShader: `
      varying vec4 col;
      varying float form;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float d=dot(p,p);
        float alpha=exp(-d*5.);
        if(form>.5){
          float curve=exp(-abs(d-.46)*9.);
          if(form<1.5)alpha+=exp(-abs(p.x*p.y)*55.)*max(0.,1.-d)*.59;
          else alpha=curve+exp(-d*14.);
        }
        gl_FragColor=vec4(col.rgb,col.a*alpha*(1.-smoothstep(.8,1.,d)));
        #include <colorspace_fragment>
      }`,
  });
  const points = new T.Points(geometry, material);
  const size = new T.Vector2();
  points.frustumCulled = false;
  points.renderOrder = 5;
  points.onBeforeRender = (renderer) => {
    pixels.value = renderer.getDrawingBufferSize(size).y * 0.5;
  };
  scene.add(points);
  let count = 0,
    cursor = 0;
  const ink = new T.Color();
  function glow(x, y, z, d, tint, a = 1, form = 0) {
    if (count >= capacity) return;
    ink.set(tint);
    positions.setXYZ(count, x, y, z);
    colors.setXYZW(count, ink.r, ink.g, ink.b, a);
    marks.setXY(count, d, form);
    count++;
  }
  const sparks = Array.from({ length: light ? 120 : 340 }, () => ({ life: 0 }));
  function spray(p, n, tint, speed = 18) {
    for (let j = 0; j < (light ? n * 0.55 : n); j++) {
      const s = sparks[cursor];
      cursor = (cursor + 1) % sparks.length;
      s.x = p.x;
      s.y = p.y;
      s.z = p.z;
      s.vx = (random() - 0.5) * speed * 2;
      s.vy = (random() - 0.44) * speed * 2;
      s.vz = (random() - 0.17) * speed * 2;
      s.life = s.span = 0.16 + random() * 0.67;
      s.size = 0.26 + random() * 0.79;
      s.c = j % 3 ? tint : 0xfff7d8;
    }
  }
  function flush(dt) {
    for (const s of sparks) {
      if (s.life <= 0) continue;
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      s.vy -= dt * 14;
      if (s.life <= 0) continue;
      const t = s.life / s.span;
      glow(s.x, s.y, s.z, s.size * t, s.c, t, 1);
      if (!light) glow(s.x, s.y, s.z, s.size * 2.5 * t, s.c, 0.36 * t);
    }
    geometry.setDrawRange(0, count);
    for (const attr of [positions, colors, marks]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, count * attr.itemSize);
      attr.needsUpdate = true;
    }
    count = 0;
  }
  return { glow, spray, flush };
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
        const w = (0.066 + 0.19 * intensity) * (1 + f);
        const z = v.z + (k ? k * spacing + progress : 0);
        const at = (i * n + k) * 3;
        for (let j = 0; j < 3; j++) {
          pos.setXYZ(at + j, v.x + (j - 1) * w, v.y + (j - 1) * w * 0.45, z);
          tint.setXYZW(at + j, 0.36, 0.84, 1, j === 1 ? (1 - f) ** 1.8 * (0.34 + intensity * 0.59) : 0);
        }
      }
    }
    started = true;
    pos.needsUpdate = tint.needsUpdate = true;
  };
}
