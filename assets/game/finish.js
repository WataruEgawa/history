// The final image. The scene is drawn into a high-range buffer, then contact
// shading, light bloom, sun shafts and a colour grade are laid over it. Every
// step can be switched off on its own, so a slow phone keeps its frame rate.
const full = `
  varying vec2 uv0;
  void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}
`;
const head = `
  precision highp float;
  varying vec2 uv0;
  uniform sampler2D tex;
  uniform vec2 px;
`;
// Only light above paper white blooms. The first step weighs each tap by its
// brightness, which stops single sparks from flickering.
const prefilter =
  head +
  `
  vec4 tap(vec2 o){
    vec3 c=min(texture2D(tex,uv0+o*px).rgb,vec3(24.));
    float l=max(c.r,max(c.g,c.b));
    c*=smoothstep(.82,1.7,l);
    return vec4(c,1.)/(1.+l);
  }
  void main(){
    vec4 s=tap(vec2(0.))*2.+tap(vec2(1.5,.5))+tap(vec2(-.5,1.5))+tap(vec2(-1.5,-.5))+tap(vec2(.5,-1.5));
    gl_FragColor=vec4(s.rgb/s.a,1.);
  }
`;
const down =
  head +
  `
  void main(){
    vec3 c=texture2D(tex,uv0).rgb*4.;
    for(int i=0;i<4;i++){
      vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);
      c+=texture2D(tex,uv0+o*px).rgb;
    }
    gl_FragColor=vec4(c/8.,1.);
  }
`;
const up =
  head +
  `
  uniform sampler2D base;
  uniform float mixing;
  void main(){
    vec3 c=vec3(0.);
    c+=texture2D(tex,uv0+px*vec2(-1.,0.)).rgb+texture2D(tex,uv0+px*vec2(1.,0.)).rgb;
    c+=texture2D(tex,uv0+px*vec2(0.,-1.)).rgb+texture2D(tex,uv0+px*vec2(0.,1.)).rgb;
    c*=2.;
    c+=texture2D(tex,uv0+px*vec2(-1.,-1.)).rgb+texture2D(tex,uv0+px*vec2(1.,-1.)).rgb;
    c+=texture2D(tex,uv0+px*vec2(-1.,1.)).rgb+texture2D(tex,uv0+px*vec2(1.,1.)).rgb;
    c+=texture2D(tex,uv0).rgb*4.;
    gl_FragColor=vec4(texture2D(base,uv0).rgb+c/16.*mixing,1.);
  }
`;
// Contact shading from the depth buffer: corners, feet, folds and hulls.
const contact =
  head +
  `
  uniform mat4 lens, unlens;
  uniform float reach;
  vec3 at(vec2 uv){
    vec4 p=unlens*vec4(uv*2.-1.,texture2D(tex,uv).r*2.-1.,1.);
    return p.xyz/p.w;
  }
  void main(){
    float raw=texture2D(tex,uv0).r;
    vec3 p=at(uv0);
    float dist=-p.z;
    if(raw>.99999){gl_FragColor=vec4(1.,1.,0.,1.);return;}
    vec3 r=at(uv0+vec2(px.x,0.))-p,l=p-at(uv0-vec2(px.x,0.));
    vec3 t=at(uv0+vec2(0.,px.y))-p,b=p-at(uv0-vec2(0.,px.y));
    vec3 dx=abs(r.z)<abs(l.z)?r:l;
    vec3 dy=abs(t.z)<abs(b.z)?t:b;
    vec3 n=normalize(cross(dx,dy));
    float noise=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    float turn=noise*6.2832;
    float radius=min(.09,reach*lens[1][1]*.5/dist);
    float sum=0.;
    for(int i=0;i<TAPS;i++){
      float f=(float(i)+noise)/float(TAPS);
      float a=turn+float(i)*2.39996;
      vec2 o=vec2(cos(a)*px.x/px.y,sin(a))*radius*sqrt(f+.02);
      vec3 q=at(uv0+o)-p;
      float d2=dot(q,q);
      float fall=max(0.,1.-d2/(reach*reach));
      sum+=fall*max(0.,dot(q,n)/sqrt(d2+.00001)-.12);
    }
    float ao=clamp(1.-sum*2.3/float(TAPS),0.,1.);
    ao=mix(ao,1.,smoothstep(reach*45.,reach*130.,dist));
    gl_FragColor=vec4(ao,clamp(dist/200.,0.,1.),0.,1.);
  }
`;
const smoothing =
  head +
  `
  void main(){
    vec2 mid=texture2D(tex,uv0).rg;
    float sum=0.,weight=0.;
    for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){
      vec2 s=texture2D(tex,uv0+(vec2(float(x),float(y))+.5)*px).rg;
      float w=1./(.004+abs(s.g-mid.g)/(mid.g+.001));
      sum+=s.r*w;weight+=w;
    }
    gl_FragColor=vec4(sum/weight,mid.g,0.,1.);
  }
`;
// Light that reaches the eye past the edges of clouds, masts and soldiers.
const shafts =
  head +
  `
  uniform sampler2D depth;
  uniform vec2 sunAt;
  uniform float aspect;
  void main(){
    vec2 stride=(sunAt-uv0)/float(RAYS)*.92;
    float noise=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    vec2 p=uv0+stride*noise;
    vec3 sum=vec3(0.);
    float fade=1.;
    for(int i=0;i<RAYS;i++){
      float open=step2(p);
      vec2 d=(p-sunAt)*vec2(aspect,1.);
      vec3 c=min(texture2D(tex,p).rgb,vec3(3.));
      sum+=c*open*fade*exp(-dot(d,d)*7.);
      fade*=.965;
      p+=stride;
    }
    gl_FragColor=vec4(sum/float(RAYS),1.);
  }
`;
const composite =
  head +
  `
  uniform sampler2D bloomed, shade, rays;
  uniform vec3 tintLow, tintHigh, rayTint;
  uniform float bloom, contactOn, rayPower, saturation, contrast, vignette, clock, aspect;
  void main(){
    vec3 c=texture2D(tex,uv0).rgb;
    // A light unsharp mask returns the crispness lost in the resolve.
    vec3 near=texture2D(tex,uv0+px*vec2(1.,0.)).rgb+texture2D(tex,uv0-px*vec2(1.,0.)).rgb
             +texture2D(tex,uv0+px*vec2(0.,1.)).rgb+texture2D(tex,uv0-px*vec2(0.,1.)).rgb;
    c=max(c*.0,c+clamp(c-near*.25,-.12,.12)*.45);
    if(contactOn>.5){
      float ao=texture2D(shade,uv0).r;
      float l=dot(c,vec3(.3,.6,.1));
      c*=mix(vec3(ao),vec3(1.),smoothstep(.8,2.4,l));
    }
    c+=texture2D(bloomed,uv0).rgb*bloom;
    c+=texture2D(rays,uv0).rgb*rayTint*rayPower;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    vec3 g=clamp(gl_FragColor.rgb,0.,1.);
    float l=dot(g,vec3(.299,.587,.114));
    g=mix(vec3(l),g,saturation);
    g=mix(g,g*g*(3.-2.*g),contrast);
    g+=tintLow*(1.-l)*(1.-l)+tintHigh*l*l*(1.-l)*2.;
    vec2 v=(uv0-.5)*vec2(min(aspect,1.6),min(1./aspect,1.6));
    g*=1.-vignette*smoothstep(.16,1.1,dot(v,v)*1.5);
    float grain=fract(sin(dot(gl_FragCoord.xy+fract(clock)*61.,vec2(12.9898,78.233)))*43758.5453);
    g+=(grain-.5)*.014;
    gl_FragColor=vec4(g,1.);
  }
`;

// Polyhedra come without shared corners. Average the normals at each corner so
// that worn stone and tree crowns are shaded as one rounded surface.
export function rounded(T, geometry) {
  const p = geometry.attributes.position;
  geometry.computeVertexNormals();
  const n = geometry.attributes.normal;
  const sums = new Map();
  const key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 2e3)).join();
  for (let i = 0; i < p.count; i++) {
    const k = key(i);
    const s = sums.get(k) ?? [0, 0, 0];
    s[0] += n.getX(i);
    s[1] += n.getY(i);
    s[2] += n.getZ(i);
    sums.set(k, s);
  }
  for (let i = 0; i < p.count; i++) {
    const s = sums.get(key(i));
    const l = Math.hypot(...s) || 1;
    n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l);
  }
  return geometry;
}

// Reflections and ambient light sampled once from the painted sky.
export function ambience(T, renderer, scene, meshes, intensity = 1) {
  if (!renderer) return null;
  const stage = new T.Scene();
  const homes = meshes.map((m) => m.parent);
  for (const m of meshes) stage.add(m);
  const maker = new T.PMREMGenerator(renderer);
  const map = maker.fromScene(stage, 0.02, 0.1, 2000);
  for (const [i, m] of meshes.entries()) homes[i]?.add(m);
  maker.dispose();
  scene.environment = map.texture;
  scene.environmentIntensity = intensity;
  return map;
}

// One shadow-casting sun that follows the action. The box is moved in whole
// texels, so edges stay still while the camera travels.
export function sunlight(T, light, { size, depth = 90, map = 2048, bias = -0.0006, normalBias = 0.03 }) {
  light.castShadow = true;
  const { shadow } = light;
  shadow.mapSize.set(map, map);
  Object.assign(shadow.camera, {
    left: -size,
    right: size,
    top: size,
    bottom: -size,
    near: 1,
    far: depth * 2,
  });
  shadow.camera.updateProjectionMatrix();
  shadow.bias = bias;
  shadow.normalBias = normalBias;
  shadow.radius = 2.4;
  const ray = light.position.clone().normalize();
  const side = new T.Vector3(0, 1, 0).cross(ray).normalize();
  const top = ray.clone().cross(side);
  const texel = (2 * size) / map;
  const aim = new T.Vector3();
  return (x, y, z) => {
    aim.set(x, y, z);
    const a = Math.round(aim.dot(side) / texel) * texel - aim.dot(side);
    const b = Math.round(aim.dot(top) / texel) * texel - aim.dot(top);
    aim.addScaledVector(side, a).addScaledVector(top, b);
    light.target.position.copy(aim);
    light.position.copy(aim).addScaledVector(ray, depth);
    light.target.updateMatrixWorld();
  };
}

export function finish({ T, renderer, scene, camera, quality }) {
  const gl = renderer.getContext();
  const able =
    quality !== 'light' &&
    (renderer.extensions.has('EXT_color_buffer_float') ||
      renderer.extensions.has('EXT_color_buffer_half_float'));
  let level = able ? 3 : 0;
  const { look = {} } = scene.userData;
  const plain = () => renderer.render(scene, camera);
  if (!able) return { render: plain, resize() {}, dispose() {}, ease: () => false, level: () => 0 };

  const rig = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const stage = new T.Scene();
  const sheet = new T.Mesh(
    new T.BufferGeometry().setAttribute(
      'position',
      new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
    ),
  );
  sheet.frustumCulled = false;
  stage.add(sheet);
  const passes = [];
  function pass(fragmentShader, values = {}, defines = {}) {
    const uniforms = { tex: { value: null }, px: { value: new T.Vector2() } };
    for (const key in values) uniforms[key] = { value: values[key] };
    const m = new T.ShaderMaterial({
      vertexShader: full,
      fragmentShader,
      uniforms,
      defines,
      depthTest: false,
      depthWrite: false,
      toneMapped: fragmentShader === composite,
    });
    passes.push(m);
    return m;
  }
  const high = quality === 'high';
  const cut = pass(prefilter),
    shrink = pass(down),
    grow = pass(up, { base: null, mixing: 1 });
  const occlude = pass(
    contact,
    { lens: camera.projectionMatrix, unlens: camera.projectionMatrixInverse, reach: look.reach ?? 0.7 },
    { TAPS: high ? 14 : 9 },
  );
  const soften = pass(smoothing);
  const radiate = pass(
    shafts.replace('step2(p)', 'step(.99999,texture2D(depth,p).r)'),
    { depth: null, sunAt: new T.Vector2(), aspect: 1 },
    { RAYS: high ? 30 : 18 },
  );
  const last = pass(composite, {
    bloomed: null,
    shade: null,
    rays: null,
    tintLow: new T.Color(0, 0, 0),
    tintHigh: new T.Color(0, 0, 0),
    rayTint: new T.Color(look.light ?? 0xffffff),
    bloom: look.bloom ?? 0.55,
    contactOn: 1,
    rayPower: 0,
    saturation: look.saturation ?? 1.06,
    contrast: look.contrast ?? 0.22,
    vignette: look.vignette ?? 0.34,
    clock: 0,
    aspect: 1,
  });
  last.uniforms.tintLow.value.setRGB(...(look.low ?? [0, 0.004, 0.012]));
  last.uniforms.tintHigh.value.setRGB(...(look.high ?? [0.016, 0.008, -0.008]));

  const half = {
    type: T.HalfFloatType,
    depthBuffer: false,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
  };
  let main,
    chain = [],
    rise = [],
    dusk = [],
    beams;
  const drop = () => {
    for (const t of [main, beams, ...chain, ...rise, ...dusk]) {
      t?.depthTexture?.dispose();
      t?.dispose();
    }
  };
  function resize() {
    const size = renderer.getDrawingBufferSize(new T.Vector2());
    const w = Math.max(16, size.x),
      h = Math.max(16, size.y);
    if (main?.width === w && main.height === h) return;
    drop();
    main = new T.WebGLRenderTarget(w, h, {
      type: T.HalfFloatType,
      samples: Math.min(4, gl.getParameter(gl.MAX_SAMPLES)),
      depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType),
    });
    chain = [];
    rise = [];
    for (let i = 1; i <= 6; i++) {
      const cw = Math.max(2, w >> i),
        ch = Math.max(2, h >> i);
      chain.push(new T.WebGLRenderTarget(cw, ch, half));
      if (i < 6) rise.push(new T.WebGLRenderTarget(cw, ch, half));
    }
    const flat = { ...half, type: T.UnsignedByteType };
    dusk = [0, 1].map(() => new T.WebGLRenderTarget(w >> 1, h >> 1, flat));
    beams = new T.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), half);
    last.uniforms.aspect.value = radiate.uniforms.aspect.value = w / h;
  }
  function run(material, source, target) {
    material.uniforms.tex.value = source;
    const image = source.image;
    material.uniforms.px.value.set(1 / image.width, 1 / image.height);
    sheet.material = material;
    renderer.setRenderTarget(target);
    renderer.render(stage, rig);
  }
  const sun = new T.Vector3(),
    front = new T.Vector3();
  function render(dt = 0) {
    if (!level) {
      plain();
      return;
    }
    if (!main) resize();
    const resets = renderer.info.autoReset;
    renderer.setRenderTarget(main);
    renderer.render(scene, camera);
    renderer.info.autoReset = false;
    // Post passes never need to redraw the shadow map.
    const shadows = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    run(cut, main.texture, chain[0]);
    for (let i = 1; i < chain.length; i++) run(shrink, chain[i - 1].texture, chain[i]);
    let warm = chain.at(-1);
    for (let i = rise.length - 1; i >= 0; i--) {
      grow.uniforms.base.value = chain[i].texture;
      grow.uniforms.mixing.value = 0.86;
      run(grow, warm.texture, rise[i]);
      warm = rise[i];
    }
    const u = last.uniforms;
    u.contactOn.value = level > 2 ? 1 : 0;
    if (level > 2) {
      run(occlude, main.depthTexture, dusk[0]);
      run(soften, dusk[0].texture, dusk[1]);
    }
    u.rayPower.value = 0;
    if (look.sun && level > 1) {
      camera.getWorldDirection(front);
      const facing = front.dot(look.sun);
      if (facing > 0.1) {
        sun.copy(camera.position).addScaledVector(look.sun, 100).project(camera);
        radiate.uniforms.sunAt.value.set(sun.x * 0.5 + 0.5, sun.y * 0.5 + 0.5);
        radiate.uniforms.depth.value = main.depthTexture;
        const off = Math.max(0, Math.abs(sun.x) - 1, Math.abs(sun.y) - 1);
        run(radiate, main.texture, beams);
        u.rayPower.value = (look.shafts ?? 0.5) * Math.max(0, 1 - off * 0.9) * Math.min(1, facing * 2);
      }
    }
    u.bloomed.value = warm.texture;
    u.shade.value = dusk[1].texture;
    u.rays.value = beams.texture;
    u.clock.value = (u.clock.value + dt) % 10;
    run(last, main.texture, null);
    renderer.shadowMap.autoUpdate = shadows;
    renderer.info.autoReset = resets;
  }
  return {
    render,
    resize,
    level: () => level,
    // Give up the costliest step first. Returns false when nothing is left.
    ease() {
      if (!level) return false;
      level--;
      if (!level) {
        drop();
        main = null;
      }
      return true;
    },
    dispose() {
      drop();
      for (const m of passes) m.dispose();
      sheet.geometry.dispose();
    },
  };
}
