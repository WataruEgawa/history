// The four quadrants hold stone, sand, basalt and gravel respectively.
// Keep one decoded image between matches, but own GL textures per arena.
const file = new URL('./ground.webp', import.meta.url).href;
let ground;
export function preloadGround() {
  if (!ground) {
    ground = new Image();
    ground.src = file;
  }
  return ground.decode().catch(() => {
    /* A neutral stone surface remains if the image failed. */
  });
}

// Material, repeat count, wetness, mineral tint, diffuse gain.
const surfaces = {
  kyoto: [0, 6, 0.9, 0xffe6da, 1.05],
  marathon: [1, 6, 0.18, 0xfff0d4, 0.88],
  tenochtitlan: [2, 5, 0.58, 0xfff2e9, 1.04],
  'tn-carthage': [2, 6, 0.58, 0xffdfbc, 1.12],
  'fr-alesia': [3, 6, 0.67, 0xb9ae86, 1.0],
  'gb-hastings': [1, 6, 0.73, 0x979c68, 0.77],
  'iq-mongols': [2, 7, 0.11, 0xffd4a5, 1.25],
  'jp-bunei': [3, 7, 0.98, 0xc0cdd8, 1.13],
  'tr-istanbul': [0, 5, 0.46, 0xffead1, 1.27],
  'in-panipat': [1, 5, 0.07, 0xffddaf, 1.1],
  'pe-cajamarca': [2, 4, 0.28, 0xe3d3c0, 1.06],
  'et-adwa': [1, 7, 0.08, 0xd5bf90, 0.97],
};
export function courtyard(T, scene, biome) {
  const [kind, repeat, wet, tint, gain] = surfaces[biome];
  if (!ground) preloadGround();
  const tile = new T.Texture(ground);
  if (ground.naturalWidth) tile.needsUpdate = true;
  else
    ground.addEventListener(
      'load',
      () => {
        tile.needsUpdate = true;
      },
      { once: true },
    );
  tile.colorSpace = T.SRGBColorSpace;
  tile.anisotropy = 4;
  const material = new T.MeshStandardMaterial({
    color: new T.Color(tint).multiplyScalar(gain),
    map: tile,
    roughness: 0.86,
  });
  // Sample mirrored patches of the albedo atlas. A second oblique layer
  // breaks up repeats and varies the amount of ash, dampness and edge wear.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.groundTile = { value: new T.Vector2(kind % 2, 1 - Math.floor(kind / 2)) };
    shader.uniforms.wetness = { value: wet };
    shader.uniforms.tiles = { value: repeat };
    shader.fragmentShader =
      `
      uniform vec2 groundTile;
      uniform float wetness, tiles;
      vec2 patchUV(vec2 coords,vec2 cell){
        return cell*.5+.004+.492*abs(fract(coords*.5)*2.-1.);
      }
    ` +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      vec2 xy=vMapUv-.5;
      vec2 pattern=xy*tiles+vec2(.237,.813);
      vec2 uvStone=patchUV(pattern,groundTile);
      vec3 base=texture2D(map,uvStone).rgb;
      vec2 skew=mat2(.82,-.57,.57,.82)*pattern;
      vec3 mineral=texture2D(map,patchUV(skew*1.32,vec2(1.,0.))).rgb;
      float variation=texture2D(map,patchUV(skew*.46,vec2(1.,0.)),3.).r;
      float rad=length(xy)*33.44;
      float edge=smoothstep(12.,16.65,rad);
      float grit=clamp(.07+edge*.39+smoothstep(.085,.21,variation)*.46,0.,.83);
      float damp=wetness*(1.-smoothstep(.045,.155,variation));
      float grain=dot(base,vec3(.26,.6,.14));
      vec3 surface=mix(base,mineral*.76,grit)*(.87+variation*1.7)*(1.-damp*.34);
      surface*=1.-edge*.38;
      if(dot(base,base)<.000001)surface=vec3(.12);
      // Inlaid boundary and a faint series of worn circular grooves.
      float band=abs(rad-15.9);
      float line=1.-smoothstep(.012,.048+fwidth(rad),min(band,abs(band-.19)));
      float worn=line*clamp(.48+mineral.g*3.,.42,1.);
      diffuseColor.rgb*=mix(surface,vec3(.65,.4,.14),worn);
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      float roughnessFactor=clamp(.88-.56*damp-.23*worn+mineral.r*.19,.26,.97);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      // Derive small surface slopes in view space; mipmaps smooth distant stones.
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      vec3 rx=cross(dy,normal),ry=cross(normal,dx);
      float det=dot(dx,rx);
      float relief=(sqrt(grain)*.017+mineral.r*.012)*(1.-.66*damp);
      vec3 slope=(rx*dFdx(relief)+ry*dFdy(relief))*sign(det);
      normal=normalize(normal-slope/max(abs(det),.0001));
    `,
        );
  };
  const mesh = new T.Mesh(new T.CircleGeometry(16.72, 128), material);
  mesh.receiveShadow = true;
  mesh.rotation.x = -Math.PI / 2;
  scene.add(mesh);
}
