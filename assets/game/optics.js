// Bake a small light stage for the character materials. Three prefilters
// this for each roughness, so lacquer and cloth retain different highlights.
export function lightActors(T, scene, key, renderer, night) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) return;
  const w = 256,
    h = 128,
    texels = new Uint16Array(w * h * 4);
  const sun = (key?.position.clone() || new T.Vector3(1, 0.6, -1)).normalize();
  const rim = new T.Vector3(-0.84, 0.42, -0.63).normalize();
  const front = new T.Vector3(0.47, 0.14, 1).normalize();
  const d = new T.Vector3();
  const half = T.DataUtils.toHalfFloat;
  let i = 0;
  for (let y = 0; y < h; y++) {
    const lat = ((y + 0.5) / h - 0.5) * Math.PI;
    for (let x = 0; x < w; x++) {
      const lon = ((x + 0.5) / w - 0.5) * Math.PI * 2;
      d.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
      const open = Math.max(0, d.y);
      const sky = (night ? 0.16 : 0.27) + open * 0.51;
      const window = Math.max(0, d.dot(front)) ** 42 * 1.6;
      const amber = Math.max(0, d.dot(sun)) ** 126 * 12;
      const edge = Math.max(0, d.dot(rim)) ** 59 * 9.4;
      // A narrow strip of skylight breaks up the reflection on dark
      // lacquer and picks out the silhouette against smoky backgrounds.
      const strip = Math.max(0, 1 - Math.abs(d.y - 0.34) * 9.5) ** 2 * Math.max(0, -d.z) * 1.98;
      const bounce = Math.max(0, -d.y) * 0.14;
      texels[i++] = half(0.69 * sky + amber + edge * 0.57 + strip * 0.67 + window + bounce);
      texels[i++] = half(
        0.86 * sky + amber * 0.72 + edge * 0.84 + strip * 0.84 + window * 0.91 + bounce * 0.59,
      );
      texels[i++] = half(sky + amber * 0.46 + edge + strip + window * 0.78 + bounce * 0.41);
      texels[i++] = half(1);
    }
  }
  const env = new T.DataTexture(texels, w, h, T.RGBAFormat, T.HalfFloatType);
  env.mapping = T.EquirectangularReflectionMapping;
  env.minFilter = env.magFilter = T.LinearFilter;
  env.needsUpdate = true;
  scene.traverse((o) => {
    if ((o.isSkinnedMesh || o.name.startsWith('Relics ·')) && o.material?.isMeshStandardMaterial) {
      o.material.envMap = env;
      o.material.envMapIntensity = o.isSkinnedMesh ? 0.53 : 0.77;
    }
  });
}

// High mode keeps the image linear until the final pass. A depth-limited
// neighbourhood gives a narrow contact shadow and retains fine cloth detail.
export function makeLens(T, renderer, camera) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) return null;
  const gl = renderer.getContext();
  const samples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES);
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: samples.includes(4) ? 4 : samples.includes(2) ? 2 : 0,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  });
  const px = new T.Vector2();
  const pass = new T.ShaderMaterial({
    uniforms: {
      colorMap: { value: target.texture },
      zMap: { value: target.depthTexture },
      clip: { value: new T.Vector2(camera.near, camera.far) },
      px: { value: px },
      finale: { value: 0 },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 vUv;
     void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 vUv;
   uniform sampler2D colorMap,zMap;
   uniform vec2 clip,px;
   uniform float finale;
   float depth(vec2 uv){
     return (clip.x*clip.y)/mix(clip.y,clip.x,texture2D(zMap,uv).r);
   }
   void main(){
    vec3 center=texture2D(colorMap,vUv).rgb;
    float z=depth(vUv);
    float occ=0.;
    vec3 mid=vec3(0.),light=vec3(0.);
    for (int i=0;i<8;i++){
      float a=.3927+float(i)*.785398;
      vec2 axis=vec2(cos(a),sin(a))*px;
      vec2 delta=axis*clamp(.055/(px.y*z),2.,15.);
      float dz=z-depth(vUv+delta);
      occ+=smoothstep(.026,.12,dz)*(1.-smoothstep(.2,.6,dz));
      vec3 soft=texture2D(colorMap,vUv+axis*1.42).rgb;
      mid+=soft;
      vec3 glow=texture2D(colorMap,vUv+axis*(3.+float(i)*.94)).rgb;
      light+=min(vec3(4.),max(vec3(0.),glow-1.12));
    }
    vec3 detail=clamp(center-mid*.125,-center*.25,center*.25);
    float resolve=smoothstep(0.,.45,finale);
    vec3 c=(center+detail*.24)*(1.-occ*.043)+light*(.010+.013*resolve);
    vec2 screen=vUv*2.-1.;
    c*=1.035-(.11+.08*resolve)*dot(screen,screen);
    // Preserve quiet shadows while giving the last second a warm shoulder.
    float highlight=smoothstep(.23,2.1,dot(c,vec3(.2126,.7152,.0722)));
    c*=mix(vec3(.984,1.,1.027),vec3(1.03,1.012,.982),highlight);
    c*=vec3(1.+.089*resolve,1.+.035*resolve,1.-.067*resolve);
    c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.052);
    gl_FragColor=vec4(max(vec3(0.),c),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), pass);
  quad.frustumCulled = false;
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    resize() {
      const { width, height } = renderer.domElement;
      target.setSize(width, height);
      px.set(1 / width, 1 / height);
    },
    draw(scene, finale = 0) {
      pass.uniforms.finale.value = finale;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(quad, lens);
    },
    dispose() {
      quad.geometry.dispose();
      pass.dispose();
      target.dispose();
    },
  };
}
