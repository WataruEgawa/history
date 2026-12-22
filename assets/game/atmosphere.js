// All atmospheric passes and masonry use the same small, tileable noise atlas.
// The channels hold cloud density, wave slopes, fine grain and a second turbulent layer.
export function weatherMap(T, rand) {
  const n = 256,
    count = n * n;
  const field = new Float32Array(count),
    grain = new Uint8Array(count * 4);
  for (let cells = 4; cells <= n; cells *= 2) {
    const tile = Float32Array.from({ length: cells * cells }, () => rand() - 0.5);
    const amplitude = 0.7 * (4 / cells) ** 0.72;
    const frac = (x) => x * x * (3 - 2 * x);
    for (let row = 0; row < n; row++) {
      const y = (row * cells) / n,
        iy = y | 0;
      const f = frac(y - iy),
        start = iy * cells,
        next = ((iy + 1) % cells) * cells;
      for (let col = 0; col < n; col++) {
        const x = (col * cells) / n,
          ix = x | 0;
        const g = frac(x - ix),
          j = (ix + 1) % cells;
        const a = tile[start + ix] * (1 - g) + tile[start + j] * g;
        const b = tile[next + ix] * (1 - g) + tile[next + j] * g;
        field[row * n + col] += amplitude * (a * (1 - f) + b * f);
      }
    }
  }
  const byte = (x) => Math.max(0, Math.min(255, 128 + 255 * x));
  for (let i = 0; i < count; i++) {
    grain[4 * i] = byte(field[i]);
    grain[4 * i + 1] = byte(5 * (field[i] - field[(i + n) % count]));
    grain[4 * i + 2] = rand() * 255;
    grain[4 * i + 3] = byte(field[(i + count / 2 + 111) % count]);
  }
  const map = new T.DataTexture(grain, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

const output = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

// The dome stays at infinity. Perspective on the two cloud strata comes
// from intersecting the view ray with planes above the horizon.
export function skyDome(T, scene, p, noise) {
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      zenith: { value: new T.Color(p.zenith) },
      sky: { value: new T.Color(p.sky) },
      horizon: { value: new T.Color(p.horizon) },
      sun: { value: new T.Vector3(...p.sun).normalize() },
      t: { value: 0 },
      weather: { value: noise },
      smoke: { value: p.smoke || 0 },
    },
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform vec3 sky,zenith,horizon,sun;
      uniform float t,smoke;
      uniform sampler2D weather;
      void main() {
        vec3 r=normalize(ray);
        float d=length(r-sun);
        float elev=max(0.,r.y);
        float height=smoothstep(-.025,.35,elev);
        vec3 air=mix(horizon,sky,smoothstep(-.035,.23,elev));
        air=mix(air,zenith,smoothstep(.14,.67,elev));
        vec2 uv=.117*r.xz/(elev+.08);
        vec2 wind=vec2(-.0024,.00084)*t;
        vec4 high=texture2D(weather,uv*.53+wind*.45);
        vec4 low=texture2D(weather,uv+wind+.042*high.ar);
        vec4 veil=texture2D(weather,uv*3.4+wind*2.);
        float density=low.r*.55+high.a*.29+veil.a*.16;
        float cloud=smoothstep(.38-smoke,.72-smoke,density);
        float light=exp(-d*3.);
        vec3 lit=mix(horizon,vec3(1.1,.84,.56),.51)*(.82+1.04*light);
        vec3 overcast=mix(zenith*.78,air,.35);
        vec3 billows=mix(lit,overcast,smoothstep(.46-smoke,.67-smoke,density));
        vec3 col=mix(air,billows,cloud*(.62+.19*height));
        float rayWidth=atan(r.y-sun.y,r.x-sun.x);
        float shafts=texture2D(weather,vec2(sin(rayWidth),cos(rayWidth))*.42+wind).r;
        vec3 sunTint=vec3(1.,.66,.34);
        col+=sunTint*((.23+shafts*.39)*light+1.45*exp(-d*12.)+3.*exp(-d*56.))*(1.-.78*cloud);
        col+=sunTint*(1.-smoothstep(.018,.019,d))*(5.-4.*cloud);
        gl_FragColor=vec4(col,1.);
        ${output}
      }`,
  });
  const sky = new T.Mesh(new T.SphereGeometry(1, 24, 14), material);
  sky.frustumCulled = false;
  sky.renderOrder = 100;
  scene.add(sky);
  return (t) => (material.uniforms.t.value = t);
}

export function lagoon(T, scene, jade, p, noise) {
  const material = new T.ShaderMaterial({
    uniforms: {
      t: { value: 0 },
      coastal: { value: p.sea ? 1 : 0 },
      weather: { value: noise },
      sun: { value: new T.Vector3(...p.sun).normalize() },
      deep: { value: new T.Color(p.sea ? (p.overcast ? 0x283339 : 0x423635) : jade ? 0x163c3d : 0x124361) },
      shallow: {
        value: new T.Color(p.sea ? (p.overcast ? 0x3b4647 : 0x715842) : jade ? 0x40776e : 0x487f81),
      },
      haze: { value: new T.Color(p.haze) },
    },
    vertexShader: `
      varying vec3 pos;
      void main() {
        vec4 wp=modelMatrix*vec4(position,1.);
        pos=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader: `
      varying vec3 pos;
      uniform float t,coastal;
      uniform sampler2D weather;
      uniform vec3 shallow,deep,haze,sun;
      void main() {
        vec3 viewDir=normalize(cameraPosition-pos);
        float d=length(pos.xz);
        vec2 coord=pos.xz*vec2(.017,.039);
        vec2 offset=vec2(.009,.04)*t;
        vec4 a=texture2D(weather,coord+offset);
        vec4 b=texture2D(weather,coord*1.87-offset+.04*a.ar);
        vec4 c=texture2D(weather,coord*4.5-offset*.5);
        vec2 slope=(a.ag+b.rg+c.ga*.5-1.25)*vec2(.31,.55);
        vec3 normal=normalize(vec3(slope.x,1.,slope.y));
        vec3 reflected=reflect(-viewDir,normal);
        float facing=clamp(dot(normal,viewDir),0.,1.);
        float glare=pow(max(dot(reflected,sun),0.),72.);
        float fresnel=.046+.61*pow(1.-facing,3.);
        vec3 col=mix(shallow,deep,smoothstep(16.,35.,d));
        col*=.68+.49*a.a+.23*b.r;
        vec3 cloud=mix(haze*.43,vec3(.24,.37,.47),smoothstep(0.,.48,reflected.y));
        col=mix(col,cloud,fresnel*(1.-.71*coastal));
        col+=vec3(1.,.74,.4)*((glare*.26+2.*pow(glare,6.))*(1.-.76*coastal))*(.25+.86*c.g);
        float foam=1.-smoothstep(17.,18.7,d+.85*(a.a-.5));
        col+=vec3(.63,.71,.73)*foam*smoothstep(.49,.78,b.g*.57+c.r*.43);
        col=mix(col,haze,smoothstep(37.,103.,d));
        gl_FragColor=vec4(col,1.);
        ${output}
      }`,
  });
  const water = new T.Mesh(new T.PlaneGeometry(260, 242), material);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -1.12;
  scene.add(water);
  return (t) => (material.uniforms.t.value = t);
}

// Packed quads prevent draw-call growth with the number of fires or smoke plumes.
function plumes(T, scene, sites, noise, smoke) {
  const positions = [],
    offsets = [],
    uv = [];
  for (const [x, y, z, w, h, phase] of sites) {
    for (const [s, t] of [
      [-1, 0],
      [1, 0],
      [-1, 1],
      [-1, 1],
      [1, 0],
      [1, 1],
    ]) {
      positions.push(x, y, z);
      offsets.push(w, h, phase);
      uv.push(s, t);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('offsets', new T.Float32BufferAttribute(offsets, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const material = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, weather: { value: noise } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    defines: smoke ? { SMOKE: 1 } : {},
    vertexShader: `
      uniform float t;
      attribute vec3 offsets;
      varying vec2 coords;
      varying float phase;
      void main() {
        coords=uv;
        phase=offsets.z;
        vec3 p=position;
        #ifdef SMOKE
        p.x+=offsets.x*(uv.x+uv.y*(.09*sin(t+phase)+.64));
        p.y+=offsets.y*uv.y;
        #else
        p.x+=offsets.x*(uv.x+uv.y*(.17*sin(phase+t*4.)+.19));
        p.y+=offsets.y*(uv.y*(.96+.085*sin(phase+t*6.8))-.09);
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float t;
      uniform sampler2D weather;
      varying vec2 coords;
      varying float phase;
      void main() {
        float y=coords.y;
        #ifdef SMOKE
        vec2 drift=vec2(.009,.035)*t;
        vec2 uv=coords*vec2(.23,.5)+phase;
        vec4 haze=texture2D(weather,uv-drift);
        vec4 detail=texture2D(weather,uv*2.8+.21*haze.ar-drift*1.86);
        float radius=length(vec2(coords.x,2.*y-1.));
        float billow=(haze.r*.65+detail.a*.35);
        float density=1.-smoothstep(.19,.98,radius+(.51-billow)*.69);
        vec3 tint=mix(vec3(.83,.22,.043),vec3(.054,.041,.046),smoothstep(.06,.45,y));
        tint*=.67+.76*detail.r;
        gl_FragColor=vec4(tint,density*.74*smoothstep(0.,.3,y)*(1.-smoothstep(.69,1.,y)));
        #else
        vec2 uv=coords*vec2(.34,.63)+phase;
        vec4 eddy=texture2D(weather,uv+vec2(0.,-.49)*t);
        vec4 turbulence=texture2D(weather,uv*1.86+vec2(.1,-.98)*t+.16*eddy.ra);
        float fringe=abs(coords.x+.42*(eddy.r-.5)*y+.1*(turbulence.a-.5));
        float fuel=1.-fringe*1.51-y*1.32 + (.77*eddy.a+.42*turbulence.r-.61)*(.37+y);
        float alpha=smoothstep(-.13,.14,fuel);
        vec3 tint=mix(vec3(1.9,.094,.008),vec3(4.1,1.37,.17),smoothstep(.02,.59,fuel));
        tint+=vec3(1.,.8,.39)*smoothstep(.54,.93,fuel)*2.;
        float halo=.22*max(0.,1.-fringe)*pow(1.-y,1.8);
        gl_FragColor=vec4(tint,(alpha*.88+halo)*smoothstep(0.,.11,y)*(1.-smoothstep(.8,1.,y)));
        #endif
        ${output}
      }`,
  });
  const mesh = new T.Mesh(g, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = smoke ? 1 : 2;
  scene.add(mesh);
  return (t) => (material.uniforms.t.value = t);
}

export function firelight(T, scene, sites, rand, noise) {
  const fires = [],
    smoke = [];
  for (const [x, y, z, scale] of sites) {
    fires.push([x, y, z, scale * (0.28 + rand() * 0.25), scale * (1.05 + rand() * 0.49), rand() * 9]);
    if (rand() < 0.18) smoke.push([x, y - 0.65, z - 0.38, 2.35 + rand() * 4, 6 + rand() * 11, rand() * 8]);
  }
  const flames = plumes(T, scene, fires, noise, false),
    clouds = plumes(T, scene, smoke, noise, true);
  return (t) => {
    flames(t);
    clouds(t);
  };
}
