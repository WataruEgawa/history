// A location in the 3D world, not a HUD marker that floats over faces.
export function makePennant(T, scene, reduce) {
  const group = new T.Group();
  group.visible = false;
  scene.add(group);
  const shaft = new T.Mesh(
    new T.CylinderGeometry(0.021, 0.036, 3.05, 8),
    new T.MeshStandardMaterial({ color: 0x84512a }),
  );
  shaft.position.y = 1.52;
  const tip = new T.Mesh(new T.OctahedronGeometry(0.14), new T.MeshBasicMaterial({ color: 0xffd995 }));
  tip.position.y = 3.1;
  tip.scale.y = 1.6;
  const cloth = new T.PlaneGeometry(1.28, 0.9, 12, 6);
  const flag = new T.Mesh(
    cloth,
    new T.ShaderMaterial({
      vertexShader: `varying vec2 vUv;
     uniform float time;
     void main(){
       vUv=uv;
       vec3 p=position;
       p.z+=uv.x*(sin(8.*uv.x-time)*.18+cos(5.*uv.y-time)*.05);
       p.y+=uv.x*.06*sin(uv.x*8.-time);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
      uniforms: { time: { value: 0 }, mark: { value: 0 } },
      fragmentShader: `varying vec2 vUv;
    uniform float time, mark;
    void main(){
      vec2 d=abs(vUv-.5);
      if(d.x>.43&&vUv.x>.5&&d.y<(d.x-.43)*4.)discard;
      float edge=max(d.x,d.y);
      float band=d.x*1.42+d.y;
      vec3 ink=vec3(.009,.44,.23)*(.8+.2*sin(8.*vUv.x-time));
      vec2 a=d*vec2(1.42,1.);
      bool emblem=(band<.31&&band>.23)||band<.1;
      if(mark>1.5){
        emblem=max(a.x,a.y)<.26 && (max(a.x,a.y)>.20 || min(a.x,a.y)<.04);
      }else if(mark>.5){
        emblem=min(a.x,a.y)<.082 && max(a.x,a.y)<.28;
      }
      if(emblem||edge>.458)ink=vec3(1.,.86,.49);
      gl_FragColor=vec4(ink,1.);
      #include <colorspace_fragment>
    }`,
      side: T.DoubleSide,
    }),
  );
  flag.position.set(0.64, 2.48, 0);
  group.add(shaft, tip, flag);
  return (orders, t) => {
    const p = orders?.target;
    group.visible = !!p;
    if (!p) return;
    group.position.set(p.x, 0, p.z);
    flag.material.uniforms.time.value = reduce ? 0 : t * 4.5;
    flag.material.uniforms.mark.value = orders.type === 'carry' ? 2 : orders.type === 'rescue' ? 1 : 0;
  };
}
