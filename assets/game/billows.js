// Smoke, fire, spray, sparks and splinters in a single sorted draw. Colour is
// premultiplied, so a puff can block the light behind it, a flame can add to
// it, and one sprite can cool from the first into the second.
const { sin, cos, min, max, sqrt, floor, exp, abs, PI, hypot } = Math;
const sat = (x) => min(1, max(0, x));
const soft = (a, b, x) => {
  const t = sat((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

let atlas;
// Eight drawings: four billowing puffs, two sheets of spray, a splinter and a
// ragged flash. Red is density, green the light from above, blue fine detail.
function paint(T) {
  if (atlas) return atlas;
  const n = 128,
    w = n * 4,
    h = n * 2;
  let seed = 977;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const hash = Float32Array.from({ length: 65536 }, random);
  const value = (x, y) => {
    const i = floor(x),
      j = floor(y);
    const a = soft(0, 1, x - i),
      b = soft(0, 1, y - j);
    const at = (u, v) => hash[(u & 255) + ((v & 255) << 8)];
    return (
      (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
    );
  };
  const cloud = (x, y, octaves = 5) => {
    let sum = 0,
      p = 0.5;
    for (let k = 0; k < octaves; k++) {
      sum += p * value(x, y);
      x = x * 2.03 + 11.7;
      y = y * 2.03 + 5.3;
      p *= 0.5;
    }
    return sum;
  };
  const data = new Uint8Array(w * h * 4);
  const height = new Float32Array(n * n);
  for (let tile = 0; tile < 8; tile++) {
    const ox = tile * 37.3;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) * 2) / n - 1,
          y = ((j + 0.5) * 2) / n - 1;
        const r = hypot(x, y);
        const warp = cloud(x * 2.1 + ox, y * 2.1 + 9, 3);
        const f = cloud(x * 2.7 + warp * 2.2 + ox, y * 2.7 - warp * 1.8 + 31);
        let d;
        if (tile < 4) d = soft(0.98, 0.18, r + (0.56 - f) * 1.65) * soft(1, 0.82, r);
        else if (tile < 6) {
          const spots = value(x * 26 + ox, y * 26);
          const lace = cloud(x * 7 + ox, y * 7, 3);
          d = soft(1, 0.1, r + (0.5 - f) * 1.4) * (0.35 + 0.9 * soft(0.42, 0.6, lace)) * soft(1, 0.8, r);
          d = sat(d + soft(0.78, 0.92, spots) * soft(1, 0.5, r) * 0.7);
        } else if (tile === 6) {
          const edge = 0.5 + 0.34 * value(Math.atan2(y, x) * 1.9 + 9, 3.7);
          d = soft(edge, edge - 0.05, hypot(x * 1.2, y * 2.4));
        } else {
          const a = Math.atan2(y, x);
          const ray = 0.35 + 0.55 * value(a * 3.2 + 40, 2.2) ** 2 + 0.2 * value(a * 9 + 60, 8);
          d = soft(ray, 0.02, r) + soft(0.34, 0, r);
        }
        // Only the broad lumps are lit. Fine detail would read as fur.
        const lump = cloud(x * 2.7 + warp * 2.2 + ox, y * 2.7 - warp * 1.8 + 31, 2);
        height[j * n + i] = tile < 6 ? soft(0, 0.7, d) * 0.35 + lump * 1.5 : sat(d);
        const k = 4 * ((floor(tile / 4) * n + j) * w + (tile % 4) * n + i);
        data[k] = 255 * sat(d);
        data[k + 2] = 255 * sat((f - 0.28) * 2.4);
        data[k + 3] = 255;
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const at = (u, v) => height[min(n - 1, max(0, v)) * n + min(n - 1, max(0, u))];
        const dx = (at(i + 4, j) - at(i - 4, j)) * 2.1,
          dy = (at(i, j + 4) - at(i, j - 4)) * 2.1;
        const x = ((i + 0.5) * 2) / n - 1,
          y = ((j + 0.5) * 2) / n - 1;
        // A puff is lit as a ball with lumps on it.
        const nx = x * 0.7 - dx,
          ny = y * 0.7 - dy,
          nz = 0.8;
        const l = (nx * 0.32 + ny * 0.84 + nz * 0.42) / hypot(nx, ny, nz);
        data[4 * ((floor(tile / 4) * n + j) * w + (tile % 4) * n + i) + 1] = 255 * sat(0.5 + 0.55 * l);
      }
  }
  atlas = new T.DataTexture(data, w, h);
  atlas.magFilter = T.LinearFilter;
  atlas.minFilter = T.LinearMipmapLinearFilter;
  atlas.generateMipmaps = true;
  atlas.needsUpdate = true;
  return atlas;
}

export { paint as puffSheet };
export const puffs = [0, 1, 2, 3],
  wash = 4,
  chip = 6,
  flash = 7,
  dot = 8,
  streak = 9,
  ring = 10;

export function billows(T, scene, { light, capacity = 760, sun, shade, haze, far = 220, order = 6 }) {
  const limit = light ? Math.round(capacity * 0.42) : capacity;
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const add = (name, size) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(limit * size), size);
    a.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute(name, a);
    return a;
  };
  const place = add('place', 4),
    form = add('form', 4),
    tint = add('tint', 3),
    along = add('along', 3);
  const uniforms = {
    map: { value: paint(T) },
    sun: { value: new T.Color(sun ?? 0xffe4bd) },
    shade: { value: new T.Color(shade ?? 0x64748c) },
    haze: { value: new T.Color(haze ?? 0xbbbbbb) },
    far: { value: far },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: T.OneFactor,
    blendDstAlpha: T.OneMinusSrcAlphaFactor,
    vertexShader: `
      attribute vec4 place, form;
      attribute vec3 tint, along;
      varying vec2 at;
      varying vec3 hue;
      varying vec3 mode;
      varying float mist, nearness;
      void main(){
        vec4 eye=viewMatrix*vec4(place.xyz,1.);
        vec2 p=position.xy;
        float c=cos(form.x),s=sin(form.x);
        vec2 o=vec2(c*p.x-s*p.y,s*p.x+c*p.y)*place.w;
        float run=length(along);
        if(run>.0001){
          // Sparks and rounds stretch along their path as seen on screen.
          vec3 a=(viewMatrix*vec4(along,0.)).xyz;
          vec2 d=length(a.xy)>.0001?normalize(a.xy):vec2(0.,1.);
          eye.xyz+=a*p.x;
          o=d*p.x*place.w+vec2(-d.y,d.x)*p.y*place.w;
        }
        eye.xy+=o;
        at=p;
        hue=tint;
        mode=form.yzw;
        nearness=smoothstep(.15,1.6+place.w*2.6,-eye.z);
        mist=1.-exp(-pow(length(eye.xyz)/far*1.4,2.));
        gl_Position=projectionMatrix*eye;
      }`.replace('varying float mist', 'uniform float far;\n      varying float mist'),
    fragmentShader: `
      varying vec2 at;
      varying vec3 hue;
      varying vec3 mode;
      varying float mist, nearness;
      uniform sampler2D map;
      uniform vec3 sun, shade, haze;
      vec3 ember(float t){
        return vec3(1.7,.62,.13)*smoothstep(0.,.45,t)*(.35+t*2.6)+vec3(1.4,1.35,.95)*smoothstep(.55,1.1,t)*2.2;
      }
      void main(){
        float alpha=mode.x,frame=mode.y,heat=mode.z;
        vec4 result;
        if(frame>7.5){
          float d=dot(at,at);
          float g=frame>8.5?exp(-at.y*at.y*7.)*smoothstep(1.,.1,abs(at.x)):exp(-d*4.6);
          if(frame>9.5)g=exp(-abs(sqrt(d)-.72)*34.)+exp(-d*90.);
          g*=smoothstep(1.,.7,max(abs(at.x),abs(at.y)))*(frame>8.5?1.:smoothstep(1.,.75,d));
          result=vec4(hue*g*alpha*(1.+heat*3.),0.);
        }else{
          vec2 cell=vec2(mod(frame,4.),floor(frame/4.));
          vec3 m=texture2D(map,(cell+.5+at*.492)/vec2(4.,2.)).rgb;
          // Thin edges dissolve first as a puff ages.
          float a=smoothstep(.02+.5*(1.-alpha)*(1.-alpha),1.05,m.r)*alpha;
          if(frame>6.5)a=m.r*alpha;
          else if(frame>5.5)a=smoothstep(.3,.6,m.r)*alpha;
          vec3 c=hue*(shade*(.62+.5*m.b)+sun*m.g*m.g*1.35);
          float core=heat*(.45+.75*m.b)*smoothstep(.1,.85,m.r);
          vec3 fire=ember(core);
          if(frame>6.5){c=vec3(0.);fire=ember(m.r*heat);}
          float burn=clamp(core*1.6,0.,1.);
          c=mix(c,haze,mist*.9)*(1.-burn);
          result=vec4(c*a+fire*a*(1.-mist*.5),a*(1.-burn*.55)*(frame>6.5?0.:1.));
        }
        result*=nearness;
        if(max(result.a,max(result.r,result.g))<.003)discard;
        gl_FragColor=result;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Billows';
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  scene.add(mesh);

  const pool = Array.from({ length: limit }, () => ({ age: 1, life: 0 }));
  const still = [];
  let cursor = 0,
    used = 0,
    seed = 31;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const ink = new T.Color();
  const eye = new T.Vector3(),
    gaze = new T.Vector3();

  // A particle with a life of its own. Omitted values stay at rest.
  function emit(o) {
    let p = pool[cursor];
    for (let tries = 0; tries < 24 && p.age < p.life && p.life - p.age > 0.15; tries++) {
      cursor = (cursor + 1) % limit;
      p = pool[cursor];
    }
    cursor = (cursor + 1) % limit;
    ink.set(o.tint ?? 0xffffff);
    p.x = o.x;
    p.y = o.y;
    p.z = o.z;
    p.vx = o.vx || 0;
    p.vy = o.vy || 0;
    p.vz = o.vz || 0;
    p.size = o.size ?? 1;
    p.grow = o.grow || 0;
    p.life = o.life ?? 1;
    p.age = -(o.delay || 0);
    p.r = ink.r;
    p.g = ink.g;
    p.b = ink.b;
    p.alpha = o.alpha ?? 1;
    p.heat = o.heat || 0;
    p.cool = o.cool ?? 3;
    p.drag = o.drag || 0;
    p.fall = o.fall || 0;
    p.frame = o.frame ?? floor(random() * 4);
    p.turn = o.turn ?? random() * 6.28;
    p.spin = o.spin ?? (random() - 0.5) * 0.7;
    p.tail = o.tail || 0;
    p.floor = o.floor ?? -Infinity;
    p.rise = o.rise ?? 0.12;
    p.trail = o.trail || null;
    p.wait = 0;
    return p;
  }
  // A sprite for this frame only.
  function now(x, y, z, size, color, alpha = 1, frame = dot, heat = 0, turn = 0, ax = 0, ay = 0, az = 0) {
    const s = (still[used] ??= {});
    used++;
    ink.set(color);
    Object.assign(s, {
      x,
      y,
      z,
      s: size,
      r: ink.r,
      g: ink.g,
      b: ink.b,
      a: alpha,
      frame,
      heat,
      turn,
      ax,
      ay,
      az,
    });
  }
  const list = [];
  function flush(dt, camera, drift = 0) {
    list.length = 0;
    camera.getWorldPosition(eye);
    camera.getWorldDirection(gaze);
    for (const p of pool) {
      if (p.age >= p.life) continue;
      p.age += dt;
      if (p.age < 0) continue;
      if (p.age >= p.life) continue;
      const k = exp(-p.drag * dt);
      p.vx *= k;
      p.vy = p.vy * k - p.fall * dt;
      p.vz *= k;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt + drift;
      p.turn += p.spin * dt;
      if (p.y < p.floor) {
        p.y = p.floor;
        if (p.fall) p.life = min(p.life, p.age + 0.12);
      }
      const u = p.age / p.life;
      if (p.trail) {
        p.wait -= dt;
        if (p.wait <= 0) {
          p.wait = p.trail.every;
          p.trail.drop(p, u);
        }
      }
      p.s = p.size + p.grow * (1 - (1 - u) * (1 - u));
      p.a = p.alpha * soft(0, p.rise, u) * (1 - soft(0.45, 1, u));
      p.hot = p.heat * exp(-p.age * p.cool);
      p.ax = p.vx * p.tail;
      p.ay = p.vy * p.tail;
      p.az = p.vz * p.tail;
      list.push(p);
    }
    for (let i = 0; i < used; i++) list.push(still[i]);
    used = 0;
    for (const p of list) p.far = (p.x - eye.x) * gaze.x + (p.y - eye.y) * gaze.y + (p.z - eye.z) * gaze.z;
    list.sort((a, b) => b.far - a.far);
    let n = 0;
    for (const p of list) {
      if (p.far < 0.05 || n >= limit) continue;
      place.setXYZW(n, p.x, p.y, p.z, p.s);
      form.setXYZW(n, p.turn, p.a, p.frame, p.hot ?? p.heat);
      tint.setXYZ(n, p.r, p.g, p.b);
      along.setXYZ(n, p.ax, p.ay, p.az);
      n++;
    }
    geometry.instanceCount = n;
    mesh.visible = n > 0;
    for (const a of [place, form, tint, along]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * a.itemSize);
      a.needsUpdate = true;
    }
  }

  const few = light ? 0.5 : 1;
  const many = (n) => Math.max(1, Math.round(n * few));
  const spread = (k) => (random() - 0.5) * 2 * k;
  const smoky = {
    every: 0.045,
    drop: (p, u) =>
      emit({
        x: p.x,
        y: p.y,
        z: p.z,
        size: 0.16 * p.scale,
        grow: 0.5 * p.scale,
        life: 0.9,
        tint: 0x3c3733,
        alpha: 0.6 * (1 - u),
        heat: 0.8 * (1 - u),
        cool: 7,
      }),
  };
  // A flash, a rolling fireball that cools to soot, splinters and embers.
  function explode(x, y, z, k = 1, { ground = -Infinity, vz = 0 } = {}) {
    emit({
      x,
      y,
      z,
      vz,
      size: 3.4 * k,
      grow: 1.6 * k,
      life: 0.16,
      tint: 0xffd9a0,
      frame: flash,
      heat: 1.6,
      cool: 4,
      rise: 0.02,
    });
    emit({ x, y, z, vz, size: 5.5 * k, life: 0.32, tint: 0xff9a4a, frame: dot, alpha: 0.9, rise: 0.02 });
    for (let i = 0; i < many(15); i++) {
      const a = random() * 6.28,
        e = random() * 2 - 0.7,
        v = (2 + random() * 4.4) * k;
      emit({
        x: x + spread(0.4 * k),
        y: y + spread(0.4 * k),
        z: z + spread(0.4 * k),
        vx: cos(a) * v,
        vy: e * v * 0.8 + 1.4 * k,
        vz: vz + sin(a) * v,
        size: (0.7 + random() * 0.7) * k,
        grow: (1.5 + random() * 1.6) * k,
        life: 1.1 + random() * 1.5,
        tint: i % 3 ? 0x4a423c : 0x2b2624,
        alpha: 0.95,
        heat: 1.15 + random() * 0.5,
        cool: 2.4 + random() * 2,
        drag: 2.3,
        fall: -0.7 * k,
        rise: 0.03,
      });
    }
    for (let i = 0; i < many(18); i++) {
      const a = random() * 6.28,
        v = (7 + random() * 15) * k;
      emit({
        x,
        y,
        z,
        vx: cos(a) * v,
        vy: (random() * 1.25 - 0.25) * v,
        vz: vz + sin(a) * v,
        size: 0.06 * k,
        life: 0.35 + random() * 0.7,
        tint: 0xffb058,
        frame: streak,
        heat: 1.2,
        cool: 0,
        drag: 1.6,
        fall: 9,
        tail: 0.028,
        floor: ground,
        rise: 0.01,
      });
    }
    for (let i = 0; i < many(7); i++) {
      const a = random() * 6.28,
        v = (5 + random() * 7) * k;
      const p = emit({
        x,
        y,
        z,
        vx: cos(a) * v,
        vy: (0.5 + random()) * v * 0.8,
        vz: vz + sin(a) * v,
        size: (0.13 + random() * 0.18) * k,
        life: 1 + random() * 0.7,
        tint: 0x3a2d24,
        frame: chip,
        spin: spread(14),
        drag: 0.4,
        fall: 13,
        floor: ground,
        trail: i % 2 ? smoky : null,
        rise: 0.01,
      });
      p.scale = k;
    }
  }
  // A heavy shot in water: a tall white column, a crown and falling rain.
  function splash(x, y, z, k = 1) {
    for (let i = 0; i < many(13); i++) {
      const u = i / 13;
      emit({
        x: x + spread(0.35 * k),
        y,
        z: z + spread(0.35 * k),
        vx: spread(1.1 * k),
        vy: (5 + 11 * u) * k,
        vz: spread(1.1 * k),
        size: (0.55 + 0.35 * (1 - u)) * k,
        grow: (0.9 + random() * 0.8) * k,
        life: 1.2 + 0.7 * u,
        tint: 0xf2fbff,
        alpha: 0.92,
        frame: i % 3 ? wash + (i % 2) : undefined,
        drag: 0.5,
        fall: 11 * k,
        floor: y - 0.6 * k,
        rise: 0.04,
      });
    }
    for (let i = 0; i < many(16); i++) {
      const a = random() * 6.28,
        v = (3 + random() * 4) * k;
      emit({
        x,
        y,
        z,
        vx: cos(a) * v,
        vy: (3 + random() * 5) * k,
        vz: sin(a) * v,
        size: (0.3 + random() * 0.4) * k,
        grow: 0.8 * k,
        life: 0.7 + random() * 0.6,
        tint: 0xe6f5fa,
        alpha: 0.8,
        frame: wash + (i % 2),
        drag: 0.8,
        fall: 12 * k,
        floor: y - 0.3,
        rise: 0.04,
      });
    }
    for (let i = 0; i < many(8); i++)
      emit({
        x: x + spread(1.4 * k),
        y: y + 0.5 * k,
        z: z + spread(1.4 * k),
        vy: 0.5,
        size: 0.9 * k,
        grow: 2.2 * k,
        life: 1.6,
        tint: 0xdfeef4,
        alpha: 0.34,
      });
  }
  // Fire and a rolling bank of powder smoke thrown along the barrel.
  function muzzle(x, y, z, dx, dy, dz, k = 1, white = true) {
    const l = hypot(dx, dy, dz) || 1;
    dx /= l;
    dy /= l;
    dz /= l;
    emit({
      x: x + dx * 0.5 * k,
      y: y + dy * 0.5 * k,
      z: z + dz * 0.5 * k,
      size: 1.5 * k,
      life: 0.11,
      tint: 0xffffff,
      frame: flash,
      heat: 1.7,
      cool: 6,
      rise: 0.02,
    });
    emit({ x, y, z, size: 2.6 * k, life: 0.17, tint: 0xffa04a, frame: dot, alpha: 0.8, rise: 0.02 });
    for (let i = 0; i < many(11); i++) {
      const v = (2.5 + random() * 9) * k;
      emit({
        x: x + dx * 0.4 * k,
        y: y + dy * 0.4 * k,
        z: z + dz * 0.4 * k,
        vx: dx * v + spread(1.1 * k),
        vy: dy * v + spread(0.7 * k) + 0.2,
        vz: dz * v + spread(1.1 * k),
        size: 0.28 * k,
        grow: (1.1 + random() * 1.2) * k,
        life: 1.1 + random() * 1.5,
        tint: white ? 0xd9d6cf : 0x6f6a66,
        alpha: 0.72,
        heat: i < 5 ? 1 : 0,
        cool: 15,
        drag: 3.4,
        fall: -0.25,
        rise: 0.03,
      });
    }
    for (let i = 0; i < many(7); i++) {
      const v = (10 + random() * 14) * k;
      emit({
        x,
        y,
        z,
        vx: dx * v + spread(2.6 * k),
        vy: dy * v + spread(2 * k),
        vz: dz * v + spread(2.6 * k),
        size: 0.035 * k,
        life: 0.16 + random() * 0.22,
        tint: 0xffbd68,
        frame: streak,
        heat: 1,
        cool: 0,
        drag: 3,
        fall: 6,
        tail: 0.03,
        rise: 0.01,
      });
    }
  }
  // Earth and grit kicked up by a boot, a ball or a fall.
  function dust(x, y, z, k = 1, color = 0x9a8264) {
    for (let i = 0; i < many(8); i++) {
      const a = random() * 6.28,
        v = (0.5 + random() * 1.3) * k;
      emit({
        x,
        y,
        z,
        vx: cos(a) * v,
        vy: (0.3 + random() * 1.1) * k,
        vz: sin(a) * v,
        size: 0.12 * k,
        grow: (0.4 + random() * 0.5) * k,
        life: 0.6 + random() * 0.8,
        tint: color,
        alpha: 0.55,
        drag: 2.6,
        fall: 0.2,
        rise: 0.06,
      });
    }
    for (let i = 0; i < many(6); i++) {
      const a = random() * 6.28,
        v = (1 + random() * 2.2) * k;
      emit({
        x,
        y,
        z,
        vx: cos(a) * v,
        vy: (1.4 + random() * 2.4) * k,
        vz: sin(a) * v,
        size: (0.018 + random() * 0.03) * k,
        life: 0.5 + random() * 0.4,
        tint: 0x4a3a2c,
        frame: chip,
        spin: spread(9),
        fall: 9,
        floor: y - 0.05,
        rise: 0.01,
      });
    }
  }
  // Metal on metal: a hard glint and a fan of short sparks.
  function sparks(x, y, z, k = 1, n = 10, color = 0xffc67a) {
    emit({ x, y, z, size: 0.5 * k, life: 0.1, tint: color, frame: dot, heat: 0.6, rise: 0.02 });
    for (let i = 0; i < many(n); i++) {
      const a = random() * 6.28,
        v = (2 + random() * 5) * k;
      emit({
        x,
        y,
        z,
        vx: cos(a) * v,
        vy: (random() * 1.3 - 0.2) * v,
        vz: sin(a) * v,
        size: 0.022 * k,
        life: 0.14 + random() * 0.32,
        tint: color,
        frame: streak,
        heat: 1,
        cool: 0,
        drag: 2,
        fall: 9,
        tail: 0.03,
        rise: 0.01,
      });
    }
  }
  return { emit, now, flush, explode, splash, muzzle, dust, sparks, random, mesh, uniforms, few };
}
