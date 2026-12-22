import * as T from './three.js';
import { Battle, STEP, stages } from './battle.js';
import { makeActors } from './actors.js';
import { makeWorld } from './world.js';
import { preloadGround } from './terrain.js';
import { routes } from './routes.js';
import { makeEffects } from './effects.js';
import { controls } from './input.js';
import { drawOverlay } from './overlay.js';
import { records } from './history.js';

const $ = (id) => document.getElementById(id);
const set = (id, value) => {
  const el = $(id);
  if (el.textContent !== String(value)) el.textContent = value;
};
const bar = (id, fraction) => ($(id).style.width = 100 * fraction + '%');
let renderer;

export async function run({ index, sounds, finish, showIntro, retry, onIntro, quality }) {
  const chapter = routes.find((r) => r.stage === stages[index]);
  const landscape = stages[index].scene ? import('./outlands.js') : null;
  const panorama = new Image();
  if (landscape) panorama.src = new URL('./' + stages[index].scene + '.webp', import.meta.url).href;
  const [, , extra] = await Promise.all([
    preloadGround(),
    landscape && panorama.decode().catch(() => {}),
    landscape,
  ]);
  const stage = stages[index],
    record = records[stage.biome];
  const abort = new AbortController(),
    { signal } = abort;
  renderer ??= new T.WebGLRenderer({
    canvas: $('game'),
    antialias: true,
    powerPreference: 'high-performance',
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.08, 190);
  const lightMode = quality === 'light';
  const high = quality === 'high';
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.shadowMap.enabled = !lightMode;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const world = extra ? extra.makeExpedition(T, scene, stage, panorama) : makeWorld(T, scene, stage.biome);
  const key = scene.getObjectByName('sun') || scene.children.find((n) => n.isDirectionalLight);
  if (key && !lightMode) {
    key.castShadow = true;
    const size = high || innerWidth > 1024 ? 2048 : 1024;
    key.shadow.mapSize.set(size, size);
    Object.assign(key.shadow.camera, { left: -21, right: 21, bottom: -21, top: 21, near: 0.1, far: 78 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.00024;
    key.shadow.normalBias = 0.036;
  }
  const actors = makeActors(T, scene, stage.biome);
  const fx = makeEffects(T, scene);
  const canvas = $('overlay'),
    ctx = canvas.getContext('2d');
  const game = new Battle(index, feedback),
    hero = game.hero;
  const lowMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w,
    h,
    portrait,
    raf,
    prev = 0,
    elapsed = 0,
    acc = 0,
    paused = false,
    cinematic = true;
  let noticeEnd = 0,
    shake = 0,
    red = 0,
    zoom = 0,
    numbers = [];
  const point = new T.Vector3(),
    follow = new T.Vector3(hero.x, 0, hero.z);
  let budget = high ? 2800000 : lightMode ? 560000 : 1500000;
  let frames = 0,
    measureStart = 0;
  function resize() {
    w = $('play').clientWidth;
    h = $('play').clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(budget / (w * h)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = w * scale;
    canvas.height = h * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    portrait = w < h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize, { signal });
  function notice(text, duration = 2) {
    set('notice', text);
    $('notice').hidden = false;
    noticeEnd = game.time + duration;
  }
  function feedback(e) {
    fx.emit(e);
    sounds.play(e.type);
    switch (e.type) {
      case 'hit':
        if (e.byPlayer) {
          numbers.push({ ...e, at: game.time });
          shake = Math.max(shake, 0.042);
        }
        break;
      case 'hurt':
        shake = 0.21;
        red = 0.36;
        break;
      case 'slam':
        shake = 0.14;
        break;
      case 'burst':
        shake = 0.29;
        zoom = 7;
        break;
      case 'perfect':
        notice('見切り　＋28', 0.95);
        break;
      case 'charge':
        notice('奥義発動可能', 1.4);
        break;
      case 'wave':
        notice(stage.taskText || ['影の護衛が出現', '光の環を守れ', '三つの封印を解け'][game.task]);
        break;
      case 'boss':
        notice(stage.boss + '　出現');
        break;
      case 'rage':
        notice('影の主が激昂した');
        break;
    }
  }
  function hud() {
    set('hpNum', hero.hp + ' / ' + hero.maxHp);
    bar('hp', hero.hp / hero.maxHp);
    bar('sp', game.power / 100);
    set('kills', game.kills);
    set('combo', game.combo > 1 ? game.combo + ' HIT' : '');
    set('phase', ['第一陣', '第二陣', '最終決戦'][game.phase]);
    set('target', game.boss ? stage.boss : game.goal);
    $('bossMeter').hidden = !game.boss;
    if (game.boss) bar('bossHp', game.boss.hp / game.boss.maxHp);
    $('dash').classList.toggle('cool', game.cool > 0);
    $('burst').classList.toggle('cool', game.power < 100);
    $('burst').classList.toggle('ready', game.power >= 100);
    $('notice').hidden = game.time >= noticeEnd;
  }
  function overlay() {
    drawOverlay(ctx, camera, game, w, h);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#200f12b0';
    numbers = numbers.filter((n) => game.time - n.at < 0.56);
    for (const n of numbers) {
      const age = game.time - n.at;
      point.set(n.x, (n.kind === 'boss' ? 4.1 : 2.3) + age * 2.7, n.z).project(camera);
      if (point.z > 1) continue;
      const x = (1 + point.x) * w * 0.5,
        y = (1 - point.y) * h * 0.5;
      ctx.globalAlpha = Math.min(1, (0.56 - age) * 6);
      ctx.font = 'bold ' + (n.value > 40 ? 26 : 19) + 'px Score, sans-serif';
      ctx.fillStyle = n.value > 40 ? '#ffda76' : '#fff7df';
      ctx.strokeText(n.value, x, y);
      ctx.fillText(n.value, x, y);
    }
    if (red > 0) {
      ctx.globalAlpha = red;
      const edge = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.58);
      edge.addColorStop(0.3, 'transparent');
      edge.addColorStop(1, '#ff270e');
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  // The opening is shot in the same scene the player takes control of.
  const shots = [
    ['序　章', '名もなき者たち', '戦のあと、歴史に刻まれるのは、ほんの一握りの名。', 3.9],
    ['時の裂け目', '影の軍勢', '忘れられた人々の記憶を喰らい、影の主が目を覚ます。', 4.1],
    ['記憶を守る者', record.hero, 'その手に宿る蒼い光で、消えゆく声を未来へつなげ。', 4.2],
    [
      (stage.era === 'BC' ? '紀元前' : '') + stage.year + '年　' + stage.place,
      stage.title,
      chapter.battle,
      6.2,
    ],
  ];
  if (stage.story) shots.push(['時を渡る者　' + record.hero, stage.subtitle, stage.story, 4.2]);
  let shot = showIntro ? 0 : 3,
    cutTime = 0;
  function cut() {
    const [label, title, caption] = shots[shot];
    $('caption').innerHTML = '<small>' + label + '</small><h2>' + title + '</h2><p>' + caption + '</p>';
    if (shot === 1) sounds.play('wave');
    if (shot === 2) {
      fx.emit({ type: 'pickup', x: hero.x, z: hero.z });
      sounds.play('charge');
    }
    if (shot === 3) sounds.play('start');
  }
  function enter() {
    if (!cinematic || paused) return;
    cinematic = false;
    onIntro();
    $('cinema').hidden = true;
    $('hud').hidden = false;
    set('heroName', record.hero);
    notice('「連撃」か J を長押し', 2.6);
    hud();
    sounds.play('start');
  }
  function intro(dt) {
    cutTime += dt;
    if (cutTime >= shots[shot][3]) {
      cutTime = 0;
      if (++shot === shots.length) {
        enter();
        return;
      }
      cut();
    }
    const duration = shots[shot][3],
      t = lowMotion ? 0.5 : cutTime / duration;
    $('caption').style.opacity = Math.min(1, cutTime * 4, (duration - cutTime) * 3);
    camera.fov = portrait ? 64 : 49;
    if (shot === 0) {
      camera.position.set(-7 + 8 * t, 5.8 - 3 * t, 13 - 3 * t);
      camera.lookAt(0, 3, -15);
    } else if (shot === 1) {
      camera.position.set(2 - t * 4, 1.3, 5.9 - 0.9 * t);
      camera.lookAt(0, 1, 1);
    } else if (shot === 2) {
      camera.position.set(-1.25 + 1.82 * t, 1.54 + 0.4 * t, 5.68 + 0.67 * t);
      camera.lookAt(0, 1.72, 8);
    } else {
      camera.position.set(2.25 - 2.25 * t, 2.1 + 1.8 * t, 11.7 + 3 * t);
      camera.lookAt(0, 1.6, 0);
    }
  }
  const inputs = controls(signal, () => !cinematic && !paused && !game.result, enter);
  $('skip').addEventListener('click', enter, { signal });
  $('hud').hidden = true;
  $('cinema').hidden = false;
  sounds.music(stage.biome);
  if (retry) enter();
  else cut();

  // Frame the character against the horizon on approach. Only pull up when
  // threatened from behind or flanked; keep screen up aligned with movement.
  let pressure = 0;
  function track(dt) {
    follow.lerp(point.set(hero.x, 0, hero.z), 1 - Math.exp(-dt * 15));
    const jitter = lowMotion ? 0 : shake;
    const x = follow.x + Math.sin(elapsed * 94) * jitter,
      z = follow.z;
    const danger = game.foes.some(
      (f) => f.hp && f.z > hero.z - 1.1 && Math.hypot(hero.x - f.x, hero.z - f.z) < 6.4,
    );
    const target = lowMotion ? 0.66 : danger ? 1 : game.phase === 2 ? 0.58 : 0.0;
    pressure += (target - pressure) * (1 - Math.exp(-dt * (target > pressure ? 3.7 : 1.55)));
    const side = portrait ? Math.min(1, (h / w - 1) * 1.3) : 0;
    camera.position.set(
      x,
      3.98 + pressure * 3.25 + side * 1.62 + Math.cos(elapsed * 109) * jitter,
      z + 7.18 + pressure * 1.34 + side * 1.65,
    );
    camera.lookAt(x, 1.15 - 0.4 * pressure, z - 2.72);
    camera.fov = 54 + pressure * 4 + side * 16 + (lowMotion ? 0 : zoom);
    zoom = Math.max(0, zoom - dt * 19);
    shake = Math.max(0, shake - dt * 1.4);
    red = Math.max(0, red - dt);
  }
  function frame(now) {
    if (paused || signal.aborted) return;
    const dt = prev ? Math.max(0, Math.min((now - prev) / 1000, cinematic ? 0.25 : 0.1)) : 0;
    // Monitor sustained frame rate in automatic mode only. Long pauses,
    // backgrounding and initial shader compilation are excluded.
    if (!high && !lightMode && budget > 565000 && prev && elapsed > 0.8) {
      if (!measureStart) measureStart = now;
      else if (++frames >= 24) {
        const fps = (1000 * frames) / (now - measureStart);
        if (fps < 27) {
          budget = Math.max(560000, Math.round(Math.min(w * h * devicePixelRatio ** 2, budget) * 0.67));
          resize();
        }
        frames = 0;
        measureStart = 0;
      }
    }
    prev = now;
    elapsed += dt;
    if (cinematic) intro(dt);
    if (!cinematic) {
      acc += dt;
      while (acc >= STEP) {
        game.tick(STEP, inputs.read());
        acc -= STEP;
      }
      track(dt);
      hud();
    }
    camera.updateProjectionMatrix();
    world(elapsed);
    actors(game.actors, elapsed);
    fx.update(dt);
    renderer.render(scene, camera);
    ctx.clearRect(0, 0, w, h);
    if (!cinematic) overlay();
    if (game.result) {
      inputs.reset();
      finish(game);
      return;
    }
    raf = requestAnimationFrame(frame);
  }
  frame(performance.now());
  return {
    pause(value) {
      if (paused === value || game.result) return;
      paused = value;
      inputs.reset();
      prev = frames = measureStart = 0;
      if (value) cancelAnimationFrame(raf);
      else raf = requestAnimationFrame(frame);
    },
    dispose() {
      abort.abort();
      cancelAnimationFrame(raf);
      inputs.reset();
      $('cinema').hidden = $('hud').hidden = true;
      ctx.clearRect(0, 0, w, h);
      const resources = new Set();
      scene.traverse((o) => {
        if (o.isInstancedMesh) resources.add(o);
        if (o.isSkinnedMesh) resources.add(o.skeleton);
        if (o.shadow) resources.add(o.shadow);
        if (o.geometry) resources.add(o.geometry);
        if (o.material) {
          resources.add(o.material);
          for (const v of Object.values(o.material)) if (v?.isTexture) resources.add(v);
          for (const u of Object.values(o.material.uniforms || {}))
            if (u.value?.isTexture) resources.add(u.value);
        }
      });
      for (const resource of resources) resource.dispose();
      scene.clear();
      renderer.renderLists.dispose();
    },
  };
}
