// All distances here are stage units. The landscape scrolls under a fixed
// flight area; wrapping two identical tiles keeps geometry and draw calls
// independent of the length of the run.
const { PI, abs, cos, sin, min, max, floor, pow } = Math;
const tau = 2 * PI;
const sat = (x) => min(1, max(0, x));
const smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
export function sequence(seed) {
  let n = seed | 0;
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
}
// Zenith, horizon haze, cloud shadow, lit cloud, sun, deep water, ground,
// high ground, light direction, celestial elevation, cloud cover.
const skies = {
  blue: [0x11518e, 0xbdd8df, 0x778fa8, 0xfff8e3, 0xfff0b6, 0x0a5476, 0x536835, 0xb79566, -0.53, 0.42, 0.45],
  azure: [0x08539f, 0xa0e4f1, 0x7294ab, 0xfbfaff, 0xfff2c2, 0x074479, 0x28724a, 0x96af4d, 0.41, 0.41, 0.33],
  sunrise: [
    0x344777, 0xffbb76, 0x846276, 0xffc281, 0xffd68d, 0x3c5b63, 0x3e5134, 0x977550, -0.42, 0.13, 0.48,
  ],
  gold: [0x325e8c, 0xffc985, 0x976861, 0xffd8a1, 0xffdf94, 0x195268, 0x587047, 0xb87841, 0.45, 0.23, 0.47],
  mist: [0x405573, 0xc4d3d0, 0x7d8395, 0xffedc5, 0xffdd8a, 0x48697c, 0x505e39, 0x978852, 0.35, 0.29, 0.62],
  night: [0x07112f, 0x435e86, 0x283259, 0x7796ba, 0xd1ecff, 0x0b2447, 0x172640, 0x37435c, -0.31, 0.34, 0.41],
  storm: [0x183554, 0xa2b3b8, 0x444e65, 0xd5d5c8, 0xf8dcc1, 0x0f394e, 0x314b3c, 0x6c765b, 0.38, 0.22, 0.71],
  snow: [0x426b96, 0xd0dae3, 0x869bab, 0xfff2de, 0xffeccc, 0x335975, 0x384651, 0xcbd4d7, -0.37, 0.29, 0.52],
};

function cloudNoise(T, random) {
  const size = 128;
  const noise = new Uint8Array(size * size);
  for (let i = 0; i < noise.length; i++) noise[i] = random() * 255;
  const map = new T.DataTexture(noise, size, size, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

const field = `
  uniform vec3 sun, lightTint, haze;
  uniform sampler2D grain;
  uniform float drift;
  varying vec3 point;
  float noiseAt(vec2 p){return texture2D(grain,p/128.).r;}
  float billows(vec2 p){
    float w=0.;
    for(int i=0;i<OCTAVES;++i){
      w+=noiseAt(p)*exp2(-float(i));
      p=mat2(1.8,1.13,-1.13,1.8)*p+4.9;
    }
    return w;
  }
`;
const worldPosition = `
  varying vec3 point;
  void main(){
    point=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
  }
`;
const skyFragment =
  field +
  `
  uniform vec3 zenith, shade, cloud;
  uniform float cover, night;
  void main(){
    vec3 d=normalize(point-cameraPosition);
    float y=max(d.y,0.);
    float distanceToSun=length(d-sun);
    vec3 c=mix(haze,zenith,pow(smoothstep(0.,.73,y),.33));
    vec2 p=d.xz / (y+.056)*2.55;
    p.y-=drift*.00088;
    if(night>.5){
      vec2 grid=d.xy*291.;
      float a=fract(sin(dot(floor(grid),vec2(12.989,78.23)))*6789.322);
      c+=vec3(step(.988,a)*pow(max(0.,1.-length(fract(grid)-.5)*2.),3.));
    }
    c+=lightTint*(.075/(.082+distanceToSun)+1.4*exp(-distanceToSun*27.));
    c+=lightTint*(4.2*(1.-smoothstep(.032,.036,distanceToSun)));
    float mass=billows(p);
    float density=smoothstep(1.32-cover*.65,1.62-cover*.65,mass);
    float rim=billows(p+sun.xz*.14);
    vec3 top=mix(shade,cloud,clamp(1.22-mass*.44+(mass-rim)*2.,0.,1.));
    top+=lightTint*exp(-distanceToSun*6.)*(1.-density*.85);
    c=mix(c,top,density*smoothstep(.0,.07,y)*.91);
    c=mix(haze,c,smoothstep(-.04,.032,d.y));
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
// The water normal is a pair of differently stretched, scrolling ripples.
// Shore colours come from the same heightfield as the dry terrain.
const seaFragment =
  field +
  `
  uniform vec3 sea;
  void main(){
    vec3 d=normalize(point-cameraPosition);
    vec2 p=point.xz;
    p.y-=drift;
    float chop=noiseAt(p*vec2(.38,1.09)+drift*.026);
    float wind=noiseAt(p*vec2(.16,.53)-drift*.015);
    float waves=noiseAt(p*vec2(.08,.21)+vec2(0.,drift*.011));
    vec3 n=normalize(vec3(.085*(wind-.5),1.,.129*(chop-.5)+.11*(waves-.5)));
    float glint=max(0.,dot(reflect(d,n),sun));
    float horizon=pow(1.-max(0.,dot(-d,n)),3.);
    vec3 c=mix(sea*vec3(.54,.72,.91),sea*vec3(.8,1.2,1.3),wind*waves);
    c=mix(c,haze*.8,horizon*.76);
    c+=lightTint*(pow(glint,680.)*2.85+pow(glint,39.)*.39);
    c+=vec3(smoothstep(.81,1.,chop*wind)*.43);
    c=mix(c,haze,smoothstep(135.,670.,distance(point,cameraPosition)));
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function tile(T, stage, color, light, random, grain) {
  const { route, seed } = stage;
  const width = 1330,
    length = 840;
  const nx = light ? 94 : 152,
    nz = light ? 122 : 188;
  const ground = new T.PlaneGeometry(width, length, nx, nz);
  ground.rotateX(-PI / 2);
  const pos = ground.attributes.position;
  const colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3);
  const low = new T.Color(color[6]),
    high = new T.Color(color[7]),
    rock = new T.Color(0x66554e);
  const pale = new T.Color(route === 'snow' ? 0xfffaff : route === 'atoll' ? 0xe7d698 : 0xd3c298);
  const sea = new T.Color(color[5]),
    reef = new T.Color(
      route === 'atoll' ? 0x36cbbd : route === 'city' ? 0x374b61 : route === 'snow' ? 0x5f8699 : 0x569995,
    );
  const road = new T.Color(0x746b61),
    tone = new T.Color();
  const blocks = ['city', 'delta', 'fields', 'harbour'].includes(route);
  const snowy = route === 'snow',
    shallow = route === 'atoll';
  const n = grain.image.data;
  const sample = (x, y) => n[(floor(x) & 127) + 128 * (floor(y) & 127)] / 255;
  const noise = (x, y) => {
    const u = smooth(x - floor(x)),
      v = smooth(y - floor(y));
    return (
      (1 - v) * ((1 - u) * sample(x, y) + u * sample(x + 1, y)) +
      v * ((1 - u) * sample(x, y + 1) + u * sample(x + 1, y + 1))
    );
  };
  const bend = (z) => sin(z * 2 + seed) * 43 + cos(z * 3) * 27 + sin(z * 5) * 12;
  function height(x, z) {
    const s = (z * tau) / length;
    const u = x - bend(s);
    // Sample on a cylinder so that both ends share the same fine detail.
    const wave = noise(x * 0.024 + 14 * sin(s), 14 * cos(s)) - 0.5;
    const ridge = noise(x * 0.008 + 3 * sin(s), 3 * cos(s)) - 0.5;
    const m = abs(x) * 0.0075;
    const rough = wave * 5 + ridge * 17 + 2 * sin(x * 0.085 + s * 5);
    const shelf = smooth((abs(x) - 72) / 180);
    switch (route) {
      case 'fields':
        return 4.2 + rough * 0.37 + shelf * (21 + rough) + 14 * m;
      case 'cliffs':
        return -9 + smooth((u + 32) * 0.049) * (22 + rough * 0.49) + shelf * (x > 0 ? 15 + rough : 0);
      case 'ridges':
        return 7.2 + rough * 0.69 + shelf * (54 + rough * 4 + 23 * sin(s * 3 + x * 0.038));
      case 'harbour':
        return min(11, 3.4 + u * 0.09 + rough * 0.41) + shelf * (x > 0 ? 32 + rough : 0);
      case 'atoll': {
        // A broken reef with several inlets and sand bars. Keep the
        // lagoon asymmetric so it reads as a coastline from above.
        const reef = abs(Math.hypot((x + 48) * 0.83, sin(s) * 184) - 99 + rough * 2.7 + 18 * sin(s * 8));
        const breakwater = sin(x * 0.024 + s * 6) + cos(x * 0.034 - s * 7);
        return -13 + smooth((53 - reef + rough * 0.56) / 49) * max(0, 14 + breakwater * 3.2);
      }
      case 'islands':
        return -11 + smooth((abs(u) - 11) / 25) * (8 + rough * 2.4) + shelf * max(0, 19 + rough * 4);
      case 'city':
        return min(1, abs(u) * 0.044 - 0.41) * 4 + rough * 0.11;
      case 'delta':
        return min(2, (abs(u) - 31) * 0.23, abs(x - 140) * 0.28 - 2) + rough * 0.12;
      case 'snow':
        return (
          min(1, (abs(u) - 14) * 0.08) * 5 +
          rough * 0.27 +
          shelf * (48 + rough * 4 + 27 * sin(s * 3 - x * 0.02))
        );
      case 'sound':
        return -7 + smooth((abs(u) - 45) / 85) * (24 + rough * 1.3) + shelf * (13 + rough * 0.72);
      default:
        return min(1, (abs(u) - 8) * 0.07) * 4 + rough * 0.53 + shelf * (26 + rough * 1.66);
    }
  }
  for (let k = 0; k < pos.count; k++) {
    const q = (pos.getX(k) * 2) / width;
    const x = q * width * 0.5 * (0.43 + 0.57 * abs(q)),
      z = pos.getZ(k);
    const y = height(x, z);
    // Blend from shallows into the ocean, placing the outermost samples
    // below the water sheet and leaving foam on the inner edge.
    pos.setXYZ(k, x, y < 0 ? y * 0.043 + 0.29 : y + 0.29, z);
    tone.copy(low).lerp(high, sat((y + 4) / 32 + random() * 0.18));
    if (blocks) {
      const row = floor((x + sin(z * 0.009) * 2) / 21);
      const field = floor((z + 420) / 30);
      tone.lerp(high, sample(row, field));
      if (route === 'city') tone.lerp(road, 0.69);
      if (route === 'fields' || route === 'delta') tone.multiplyScalar(0.73 + sample(row + 11, field) * 0.61);
    }
    if (y < 0) tone.copy(reef).lerp(sea, sat(-y / 5.7));
    if (y >= 0 && y < (shallow ? 2.4 : 1.32)) tone.lerp(pale, blocks ? 0.23 : 0.82);
    if (y > 17 && !snowy) tone.lerp(rock, sat(y / 97));
    if (snowy && y > 9) tone.lerp(pale, sat((y - 8) / 29));
    colors.setXYZ(k, tone.r, tone.g, tone.b);
  }
  ground.setAttribute('color', colors);
  ground.computeVertexNormals();
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  // Fine grain and broad cloud shadows sit above the baked relief.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: grain };
    shader.vertexShader =
      'varying vec2 localXZ;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalXZ=position.xz;');
    shader.fragmentShader =
      'uniform sampler2D grain; varying vec2 localXZ;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float grainy=texture2D(grain,localXZ/35.).r;
      float flecks=texture2D(grain,localXZ/140.).r;
      float rolls=texture2D(grain,localXZ/840.).r;
      diffuseColor.rgb*=.50+grainy*.41+flecks*.35+rolls*.29;`,
      );
  };
  const island = new T.Group();
  island.add(new T.Mesh(ground, material));
  // Cluster buildings or tree crowns by the contours and avoid the water.
  // All of a tile's trees and roofs share only two instanced draws.
  const amount = light ? 660 : 1370;
  const facades = new T.MeshLambertMaterial({ flatShading: true });
  const models = blocks ? new T.BoxGeometry() : new T.CylinderGeometry(0, 0.5, 1, 5, light ? 2 : 4, true);
  const night = stage.sky === 'night';
  if (blocks) {
    // Recessed windows. Their warm reflection is visible at dusk even
    // when the building facing the camera is in shadow.
    facades.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 facade; varying float lamp;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nfacade=position;lamp=instanceMatrix[3].x;',
        );
      shader.fragmentShader =
        'varying vec3 facade; varying float lamp;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec2 grid=vec2(facade.x+facade.z,facade.y)*vec2(5.,4.);
          vec2 edge=abs(fract(grid)-.5);
          float lampMask=(1.-smoothstep(.16,.26,edge.x))*(1.-smoothstep(.17,.31,edge.y));
          float lit=fract(sin(dot(floor(grid),vec2(37.2,62.3))+lamp)*254.9);
          float ambient=smoothstep(-.44,.13,facade.y);
          diffuseColor.rgb*=mix(.39,1.,ambient)*(1.-.79*lampMask);
          totalEmissiveRadiance+=vec3(1.,.52,.12)*lampMask*step(.58,lit)*${night ? '1.48' : '.041'};
        `,
        );
    };
  } else if (!light) {
    const verts = models.attributes.position;
    for (let j = 0; j < verts.count; j++) {
      const u = verts.getY(j);
      const r = u < -0.45 ? 0.43 : u === 0 ? 1.08 : u > 0 ? 0.72 : 1.23;
      verts.setXYZ(j, verts.getX(j) * r, u, verts.getZ(j) * r);
    }
    models.computeVertexNormals();
  }
  const objects = new T.InstancedMesh(models, facades, amount);
  const marks = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), amount + 144);
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-PI * 0.5),
    new T.MeshBasicMaterial({ color: 0x14131a, transparent: true, opacity: 0.31, depthWrite: false }),
    amount,
  );
  const instance = new T.Object3D();
  let instances = 0,
    roofs = 0;
  function put(mesh, index, x, y, z, w, h, d, tint, angle = 0) {
    instance.position.set(x, y, z);
    instance.scale.set(w, h, d);
    instance.rotation.y = angle;
    instance.updateMatrix();
    mesh.setMatrixAt(index, instance.matrix);
    mesh.setColorAt(index, tint);
  }
  let cx = 0,
    cz = 0;
  for (let i = 0; i < amount; i++) {
    if (!(i % (blocks ? 3 : 7))) {
      cx = (random() - 0.5) * 443;
      cz = (random() - 0.5) * (length - 32);
    }
    const x = cx + (random() - 0.5) * 35;
    const z = cz + (random() - 0.5) * 25;
    const h = height(x, z);
    if (h < 1 || route === 'sound' || route === 'atoll') continue;
    if (blocks) {
      const urban = route === 'city' || route === 'harbour';
      if (!urban && random() < 0.75) continue;
      const angle = 0.07 * floor(x / 80);
      const w = 3.1 + random() * 6,
        d = 2.7 + random() * 4.4;
      const size = 1.9 + random() * (urban ? 6.6 : 2.15);
      tone.copy(pale).lerp(road, random() * 0.9);
      put(shadows, instances, x - size * 0.28, h + 0.57, z + size * 0.63, w + 0.6, 1, d + size, road, angle);
      put(objects, instances++, x, h + size * 0.5 - 0.51, z, w, size + 1.58, d, tone, angle);
      tone.set(random() < 0.5 ? 0x654038 : 0x4d545a);

      put(marks, roofs++, x, h + size + 0.48, z, w + 0.4, 0.58, d + 0.4, tone, angle);
    } else {
      const size = 1.8 + random() * 4.1;
      tone.copy(low).multiplyScalar(0.31 + random() * 0.51);
      if (snowy && random() > 0.42) tone.lerp(pale, 0.43);
      put(
        shadows,
        instances,
        x - size * 0.22,
        h + 0.52,
        z + size * 0.43,
        size * 0.42,
        1,
        size * 1.27,
        road,
        -0.42,
      );
      put(objects, instances++, x, h + size * 0.31, z, size * 0.67, size, size * 0.68, tone);
    }
  }
  if (['delta', 'city', 'valley', 'snow'].includes(route)) {
    for (const z of [-225, 135, 341]) {
      const x = bend((z * tau) / length);
      const w = route === 'delta' ? 129 : 116;
      const y = route === 'delta' ? 4 : 7;
      put(marks, roofs++, x, y, z, w, 1.12, 5, road);
      for (const dir of [-1, 1]) {
        put(marks, roofs++, x, y + 0.81, z + dir * 2.32, w, 0.53, 0.34, rock);
        for (let k = -2; k <= 2; k++) {
          put(marks, roofs++, x + w * k * 0.17, y * 0.48, z + dir * 2.2, 2.1, y, 1.63, rock);
          put(marks, roofs++, x + w * k * 0.17, y + 1.04, z + dir * 2.2, 1.27, 2.04, 1.31, rock);
        }
      }
    }
  }
  objects.count = instances;
  marks.count = roofs;
  objects.visible = !!instances;
  marks.visible = !!roofs;
  shadows.count = instances;
  shadows.visible = !!instances;
  island.add(objects, marks, shadows);
  return { island, length };
}

export function makeHorizon(T, scene, stage, light) {
  const random = sequence(stage.seed);
  const color = skies[stage.sky];
  const night = stage.sky === 'night';
  const sun = new T.Vector3(color[8], color[9], -1).normalize();
  const grain = cloudNoise(T, random);
  const uniforms = {
    grain: { value: grain },
    drift: { value: 0 },
    sun: { value: sun },
    night: { value: Number(night) },
    cover: { value: color[10] },
  };
  for (const [i, key] of ['zenith', 'haze', 'shade', 'cloud', 'lightTint', 'sea'].entries()) {
    uniforms[key] = { value: new T.Color(color[i]) };
  }
  scene.fog = new T.FogExp2(color[1], night ? 0.0031 : 0.00295);
  scene.background = new T.Color(color[1]);
  const dome = new T.Mesh(
    new T.SphereGeometry(890, 32, 18),
    new T.ShaderMaterial({
      vertexShader: worldPosition,
      fragmentShader: skyFragment,
      uniforms,
      defines: { OCTAVES: light ? 3 : 5 },
      side: T.BackSide,
      depthWrite: false,
    }),
  );
  dome.renderOrder = -10;
  const sea = new T.Mesh(
    new T.PlaneGeometry(2520, 2520),
    new T.ShaderMaterial({
      vertexShader: worldPosition,
      fragmentShader: seaFragment,
      uniforms,
      defines: { OCTAVES: 2 },
    }),
  );
  sea.rotation.x = -PI / 2;
  const key = new T.DirectionalLight(color[4], night ? 1.34 : 3.15);
  key.position.copy(sun);
  const fill = new T.HemisphereLight(night ? 0x8babee : 0xebf2ff, 0x7a604c, night ? 1.13 : 1.8);
  const edge = new T.DirectionalLight(0x96d3ff, night ? 0.82 : 1.26);
  edge.position.set(1, 1, 1);
  scene.add(dome, sea, key, fill, edge);
  const { island, length } = tile(T, stage, color, light, random, grain);
  const far = island.clone();
  scene.add(island, far);

  // Slowly drifting banks slide past at different depths to give scale.
  const cloudTexture = new Uint8Array(96 * 96 * 4);
  for (let i = 0; i < 96 * 96; i++) {
    const x = ((i % 96) + 0.5) / 48 - 1,
      y = (floor(i / 96) + 0.5) / 48 - 1;
    const edge = x * x + y * y;
    const billow = sin(7 * x + cos(9 * y)) * 0.049 + cos(16 * y + sin(6 * x)) * 0.064;
    const a = sat(1 - edge * 1.38 + billow);
    const shade = sat(0.74 + y * 0.29 + billow);
    cloudTexture[i * 4] = 255 * shade;
    cloudTexture[i * 4 + 1] = 255 * shade;
    cloudTexture[i * 4 + 2] = 255;
    cloudTexture[i * 4 + 3] = 255 * a * a * sat(1 - edge);
  }
  const mist = new T.DataTexture(cloudTexture, 96, 96);
  mist.magFilter = mist.minFilter = T.LinearFilter;
  mist.needsUpdate = true;
  const cloud = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: mist,
      transparent: true,
      depthWrite: false,
      opacity: night ? 0.37 : 0.57,
    }),
    light ? 58 : 123,
  );
  cloud.renderOrder = 1;
  const banks = [];
  for (let i = 0; i < cloud.count; i++) {
    const b = i % 5 === 0 ? null : banks[i - 1];
    const x = b ? b.x + random() * 62 - 31 : (i % 2 ? 1 : -1) * (79 + random() * 205);
    const y = b ? b.y + random() * 19 - 8 : 33 + random() * 95;
    const z = b ? b.z + random() * 18 : random() * 740;
    const size = 36 + random() * 101;
    banks.push({ x, y, z, size });
    cloud.setColorAt(i, new T.Color(color[3]).multiplyScalar(1.34));
  }
  const matrix = new T.Matrix4();
  cloud.frustumCulled = false;
  scene.add(cloud);
  return (distance) => {
    uniforms.drift.value = distance;
    const wrap = distance % length;
    island.position.z = wrap - length * 0.5 + 56;
    far.position.z = island.position.z - length;
    for (let i = 0; i < banks.length; i++) {
      const b = banks[i];
      const z = ((distance * 0.84 + b.z) % 740) - 694;
      const s = smooth((46 - z) / 80);
      matrix.makeScale(b.size * s, b.size * 0.58 * s, 1);
      matrix.setPosition(b.x, b.y, z);
      cloud.setMatrixAt(i, matrix);
    }
    cloud.instanceMatrix.needsUpdate = true;
  };
}
