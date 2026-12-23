import { landscape } from './ranged-landscape.js';
import { company } from './ranged-company.js';
import { rangedRun } from './ranged-play.js';
import { armies } from './ranged-armies.js';

export function controls(stage) {
  const scope = stage.mode === 'scope';
  const skill = scope ? '集中' : '一斉射';
  const attack = scope ? '射撃' : '放つ';
  const steps = scope
    ? 'スティックか画面のドラッグで狙い、射撃ボタンで撃つ。'
    : '左の円を押さえて弓を引く。右側をなぞって狙い、離すと放つ。マウスは押して引き、離して放つ。';
  const special = scope ? '狙いが安定し威力が増す' : '味方の弓兵が加勢';
  return {
    attack,
    skill,
    dash: '回避',
    guide: `${steps}中央が急所。赤い印で回避、${skill}で${special}。`,
  };
}

// A light screen-space layer around the 3D scene. The same normalized
// reticle coordinates drive both the lens markings and the HTML reticle.
function field(T, camera, scope) {
  const uniforms = {
    pointer: { value: new T.Vector2() },
    ratio: { value: 1 },
    focus: { value: 0 },
    alarm: { value: 0 },
    wound: { value: 0 },
    slide: { value: 0 },
    scope: { value: Number(scope) },
  };
  const vignette = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      vertexShader: `varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `varying vec2 coord;
      uniform vec2 pointer;
      uniform float focus,ratio,alarm,wound,slide,scope;
      void main(){
        vec2 delta=(coord-pointer)*vec2(ratio,1.)/min(ratio,1.);
        float r=length(delta);
        vec2 screen=(coord-.5)*2.;
        float edge=smoothstep(.35,1.47,length(screen));
        float rim=smoothstep(.855,1.36,length(screen));
        float pulse=clamp(.57*alarm+1.42*wound,0.,1.);
        float flare=0.;
        float lens=smoothstep(.314,.37,r)*flare;
        float ring=(1.-smoothstep(.0008,.003,abs(r-.323)))*flare;
        float tick=step(.735,cos(atan(delta.y,delta.x)*48.))*smoothstep(.284,.302,r)
                  *(1.-smoothstep(.302,.309,r))*flare;
        vec3 hue=mix(vec3(.013,.023,.063),vec3(.04,.17,.21),focus+slide*.4);
        hue=mix(hue,vec3(.78,.124,.05),pulse);
        hue=mix(hue,vec3(.84,.93,1.),max(tick,ring));
        float a=edge*(.42+slide*.28)+rim*(.66*pulse+.32*focus)+lens*.45+.59*ring+.37*tick;
        gl_FragColor=vec4(hue,clamp(a,0.,.88));
      }`,
    }),
  );
  vignette.frustumCulled = false;
  vignette.renderOrder = 19;
  camera.add(vignette);
  return uniforms;
}

export function create(options) {
  const { T, camera, stage, reducedMotion } = options;
  const placeCamera = landscape(options);
  const troop = company({ ...options, land: placeCamera });
  const host = armies({ ...options, land: placeCamera });
  let focus = 0;
  const run = rangedRun(stage, troop.emit, (state, dt) => {
    const before = Math.tan((camera.fov * Math.PI) / 360);
    placeCamera(camera, state, dt, Math.max(focus, state.draw * (state.scoped ? 0.85 : 0.45)));
    // Zoom about the sight, so the mark stays under it while drawing.
    const zoom = before / Math.tan((camera.fov * Math.PI) / 360);
    const at = state.view.reticle;
    for (const i of [0, 1]) at[i] = Math.min(0.975, Math.max(0.025, 0.5 + (at[i] - 0.5) * zoom));
  });
  const glass = field(T, camera, run.scoped);
  function update(dt, input) {
    run.aspect = camera.aspect;
    const view = run.update(dt, input);
    focus += ((run.concentration > 0 ? 1 : 0) - focus) * (1 - Math.exp(-dt * 10));
    troop.draw(run, dt, focus);
    host(run.time);
    let alarm = 0;
    for (const f of run.targets) alarm = Math.max(alarm, f.warn);
    glass.pointer.value.set(view.reticle[0], 1 - view.reticle[1]);
    glass.ratio.value = camera.aspect;
    glass.focus.value = focus;
    glass.wound.value = run.wound * (reducedMotion ? 0.31 : 1);
    glass.slide.value = run.evade;
    glass.alarm.value = alarm;
    return view;
  }
  return {
    update,
    dispose() {
      troop.dispose();
      placeCamera.dispose();
    },
  };
}
