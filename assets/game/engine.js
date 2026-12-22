import { lightActors, makeLens } from './optics.js';
import { grades } from './flair.js';
import { orderHint, rewards } from './field-orders.js';
import { makePennant } from './pennant.js';
import { cast, dispatch, muster } from './cast.js';
import * as T from './three.js';
import { Battle, STEP, stages } from './battle.js';
import { screenToWorld, panPoint, followAngle, cameraArm } from './view.js';
import { army } from './armies.js';
import { conversation, dialogue, portrait as face } from './lines.js';
import { DASH_COOL, ITEMS } from './actions.js';
import { threatens, encounters } from './encounters.js';
import { makeActors } from './actors.js';
import { makeWorld } from './world.js';
import { preloadGround } from './terrain.js';
import { routes } from './routes.js';
import { makeEffects } from './effects.js';
import { makeRelics } from './relics.js';
import { controls } from './input.js';
import { drawOverlay } from './overlay.js';
import { recordFor } from './history.js';

const $ = (id) => document.getElementById(id);
const set = (id, value) => {
  const el = $(id);
  if (el.textContent !== String(value)) el.textContent = value;
};
const bar = (id, fraction) => ($(id).style.width = 100 * fraction + '%');
let renderer;

export async function run({ index, sounds, finish, showIntro, retry, onIntro, quality, lockOn = true }) {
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
    record = recordFor(stage);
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
  const world = extra
    ? extra.makeExpedition(T, scene, stage, panorama, lightMode)
    : makeWorld(T, scene, stage.biome, lightMode);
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
  const actors = makeActors(T, scene, stage.biome, stage.id, feedback);
  if (!lightMode) lightActors(T, scene, key, renderer, stage.biome === 'kyoto');
  const lens = high ? makeLens(T, renderer, camera) : null;
  const fx = makeEffects(T, scene, { lightMode });
  const relics = makeRelics(T, scene, stage);
  const canvas = $('overlay'),
    ctx = canvas.getContext('2d');
  const game = new Battle(index, feedback),
    hero = game.hero;
  const talk = conversation(stage, record.hero);
  const people = cast(stage);
  $('muster').innerHTML = muster(stage);
  const openingName = (people[2] || people[0]).name;
  let orbit = 0,
    aligned = false;
  let shown,
    slow = 0,
    impact = 0,
    introBoss = 0,
    bossSeen = false,
    noticePriority = 0;
  $('heroFace').src = face(stage);
  $('speech').hidden = $('arrival').hidden = true;
  set('bossTitle', stage.boss);
  set('bossQuote', '「' + dialogue(stage, record.hero, 3).text + '」');
  for (const [id, meta] of Object.entries(ITEMS)) {
    $(id).style.setProperty('--item', meta.color);
    $(id).title = meta.name + '　' + meta.effect;
  }
  const lowMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pennant = makePennant(T, scene, lowMotion);
  $('skill').title = game.skill.name + '（L）　' + game.skill.effect;
  $('skill').setAttribute('aria-label', '固有技 ' + game.skill.name);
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
    lens?.resize();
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
  function notice(text, duration = 2, priority = 0) {
    if (game.time < noticeEnd && priority < noticePriority) return;
    noticePriority = priority;
    set('notice', text);
    $('notice').hidden = false;
    noticeEnd = game.time + duration;
  }
  function feedback(e) {
    if (e.type === 'boss') {
      numbers = [];
      slow = impact = red = shake = zoom = 0;
      fx.clear();
    }
    fx.emit(e);
    if (!e.repeat) sounds.play(e.type, panPoint(e, hero, orbit), hero);
    switch (e.type) {
      case 'aerial':
        notice('空中連携', 0.82, 4);
        if (!lowMotion) {
          zoom = 4;
          slow = 0.15;
        }
        break;
      case 'link':
        notice(
          '連携　' +
            ({ skill: game.skill.name, burst: '奥義', finisher: '三段目', counter: '反撃' }[e.to] || '連撃'),
          0.62,
          3,
        );
        impact = Math.max(impact, 0.035);
        break;
      case 'skill':
        if (!e.repeat) {
          notice(game.skill.name, 0.86, 2);
          zoom = e.motion === 'rush' ? 5 : 2;
        }
        break;
      case 'courier':
        talk.add(
          {
            who: 'dispatch',
            name: (e.done ? '副任務達成' : '伝令・副任務') + '　' + e.title,
            face: './assets/game/courier.svg',
            text: e.text,
            effect: e.effect,
          },
          game.time,
        );
        notice(e.done ? '副任務達成　＋1,200' : '伝令　' + e.title, 1.6, 1);
        break;
      case 'parcel':
        notice('受け取った　次の緑の旗へ', 1.35, 2);
        break;
      case 'hit':
        if (e.byPlayer) {
          numbers.push({ ...e, at: game.time });
          shake = Math.max(shake, e.move === 'finisher' ? 0.098 : 0.04);
          if (e.move === 'skill') impact = Math.max(impact, 0.052);
          if (e.move === 'finisher' || e.move === 'counter')
            impact = Math.max(impact, e.move === 'counter' ? 0.065 : 0.033);
        }
        break;
      case 'hurt':
        shake = e.ward ? 0.055 : 0.17;
        if (game.cool > 0) notice('回避で緊急離脱', 0.6, 1);
        else if (hero.hp <= 50 && game.bag.mend) notice('命の雫で回復', 1.5);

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
        slow = 0.54;
        notice('見切り　連撃で反撃！', 1.2, 4);
        break;
      case 'counter':
        notice('返しの一閃', 0.75, 4);
        zoom = 4;
        break;
      case 'break':
        notice('体勢崩し　追撃の好機', 1.1, 4);
        slow = 0.3;
        break;
      case 'evade':
        notice('緊急離脱', 0.68, 2);
        break;
      case 'report':
        talk.add({ ...dispatch(stage, e.person), effect: e.effect }, game.time, e.person === 1);
        break;
      case 'dispatch':
        talk.add(7, game.time);
        notice(e.title, 1.9, 1);
        break;
      case 'objective':
        notice(e.title, 1.6, 1);
        break;
      case 'rally':
        notice('隊長の号令　敵兵が加速', 1.4);
        break;
      case 'field':
        notice(e.name + '　赤い範囲を避けろ', 1.7);
        break;
      case 'mend':
      case 'ward':
      case 'haste':
        if (e.report) break;
        notice(ITEMS[e.type].name + '　' + ITEMS[e.type].effect, 1.45, 2);
        break;
      case 'pickup':
        if (e.item) notice(ITEMS[e.item].name + '　＋1', 1.1);
        break;
      case 'step':
        if (e.role === 'carry') notice('荷を受け取った　青い光へ', 1.5, 2);
        else if (e.role === 'return') notice('運搬完了　体力回復', 1, 2);
        else if (game.phase === 1 && game.task === 2) notice('記憶のかけら　' + game.progress + ' / 3', 1);
        break;
      case 'charge':
        notice('奥義発動可能', 1.4);
        break;
      case 'wave':
        talk.add(2, game.time);
        notice(stage.taskText || ['敵の護衛が出現', '光の環を守れ', '三つの封印を解け'][game.task]);
        break;
      case 'boss':
        talk.add(3, game.time, true);
        notice(stage.boss + '　出現', 1.6, 2);
        if (!lowMotion && !bossSeen) {
          inputs.reset();
          introBoss = 1.38;
          game.boss.entrance = 0;
          $('hud').hidden = true;
          $('arrival').hidden = false;
          noticeEnd = 0;
        } else game.boss.entrance = 1;
        bossSeen = true;
        break;
      case 'rage':
        talk.add(4, game.time, true);
        notice('激昂　' + encounters[stage.id][4], 1.55, 2);
        break;
    }
  }
  function hud() {
    set('hpNum', hero.hp + ' / ' + hero.maxHp);
    bar('hp', hero.hp / hero.maxHp);
    bar('sp', game.power / 100);
    set('kills', game.kills);
    const f = game.flair,
      o = game.orders;
    $('flair').hidden = !f.rank;
    set('grade', grades[f.rank]);
    if ($('flair').dataset.rank !== String(f.rank)) $('flair').dataset.rank = f.rank;
    $('flair').classList.toggle('promote', !lowMotion && game.time < f.highlight);
    $('subGoal').hidden = !o.target;
    if (o.target) set('subGoal', '⚑ 任意　' + orderHint(game));
    const wait = game.skillCool;
    $('skill').classList.toggle('cool', wait > 0);
    $('skill').style.setProperty('--progress', Math.round(100 * (1 - wait / game.skill.cooldown)) + '%');
    set('skillText', wait > 0 ? Math.ceil(wait) + '秒' : game.skill.name);
    const chain = game.linkWindow > 0 && !lowMotion;
    $('attack').classList.toggle('linkable', chain && game.linkFrom === 'skill');
    $('skill').classList.toggle('linkable', chain && !wait);
    $('burst').classList.toggle('linkable', chain && game.power >= 100);
    set('combo', game.combo > 1 ? game.combo + ' HIT' : '');
    if (!game.boss) set('phase', game.phase === 0 ? '戦記　' + openingName : '戦記　' + people[1].name);
    set('target', game.boss ? stage.boss : game.goal);
    $('bossMeter').hidden = !game.boss;
    $('balance').hidden = !game.boss;
    if (game.boss) {
      bar('bossHp', game.boss.hp / game.boss.maxHp);
      bar('stagger', game.boss.broken ? game.boss.broken / 2.45 : game.boss.stagger / 100);
      $('mission').classList.toggle('exposed', game.boss.broken > 0);
      set('phase', game.boss.broken ? '体勢崩し' : game.rage ? '激昂' : '創作ボス');
    }
    const canDodge = game.cool <= 0 || game.emergency > 0;
    const now = [...game.foes, ...game.hazards].some((f) => f.wind && f.wind < 0.42 && threatens(f, hero));
    $('dash').classList.toggle('cool', !canDodge);
    $('dash').classList.toggle('alert', canDodge && now);
    $('dash').style.setProperty('--progress', Math.round(100 * (1 - game.cool / DASH_COOL)) + '%');
    $('dash').classList.toggle('emergency', game.emergency > 0);
    set('dashText', game.emergency ? '離脱' : '回避');
    $('attack').classList.toggle('riposte', game.response > 0);
    set('attackText', game.response ? '反撃' : '連撃');
    for (const id of Object.keys(ITEMS)) {
      const active = game[id] > 0;
      $(id).classList.toggle('empty', !game.bag[id] && !active);
      $(id).classList.toggle('active', active);
      set(id + 'Count', active ? Math.ceil(game[id]) + 's' : game.bag[id]);
    }
    const speech = talk.update(game.time);
    if (shown !== speech) {
      shown = speech;
      $('speech').hidden = !speech;
      if (speech) {
        $('speech').dataset.side = speech.who;
        $('speakerArt').src = speech.face;
        set('speaker', speech.name);
        set('words', speech.text);
        set('reportEffect', speech.effect || '');
        if (!lowMotion && speech.who !== 'dispatch')
          $('speech').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
      }
    }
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
    // Keep simultaneous crowd hits readable on a small screen. Prefer
    // the newest impact and only render one value per occupied area.
    const compact = w < 680 || h < 480;
    const labels = [];
    for (let i = numbers.length - 1; i >= 0; i--) {
      const n = numbers[i];
      const age = game.time - n.at;
      point.set(n.x, (n.kind === 'boss' ? 4.1 : 2.3) + age * 2.7, n.z).project(camera);
      if (point.z > 1) continue;
      const x = (1 + point.x) * w * 0.5,
        y = (1 - point.y) * h * 0.5;
      const fontSize = (n.value > 40 ? 26 : 19) * (compact ? 0.78 : 1);
      if (
        x < 0 ||
        x > w ||
        y < Math.min(90, h * 0.17) ||
        y > h ||
        labels.some((p) => Math.abs(p.x - x) < fontSize * 1.58 && Math.abs(p.y - y) < fontSize)
      )
        continue;
      labels.push({ x, y });
      ctx.globalAlpha = Math.min(1, (0.56 - age) * 6);
      ctx.font = 'bold ' + fontSize + 'px Score, sans-serif';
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
    [
      '対陣　' + stage.place,
      army(stage).name,
      army(stage).soldier + 'が迫る。戦場から、名もなき人々の記憶を持ち帰れ。',
      4.1,
    ],
    ['記憶を守る者', record.hero, 'その手に宿る蒼い光で、消えゆく声を未来へつなげ。', 4.2],
    [
      (stage.era === 'BC' ? '紀元前' : '') + stage.year + '年　' + stage.place,
      stage.title,
      chapter.battle,
      6.2,
    ],
  ];
  if (stage.story) shots.push(['記憶の主　' + record.hero, stage.subtitle, stage.story, 4.2]);
  let shot = showIntro ? 0 : 3,
    cutTime = 0;
  function cut() {
    const [label, title, caption] = shots[shot];
    $('muster').hidden = shot !== 3;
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
    talk.add(0, 0);
    talk.add(1, 0);
    notice('連撃を長押し → ' + game.skill.name, 2.4);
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
      // Keep the witness inside the narrow field of view on a tall phone.
      const offset = portrait ? 0.78 : 2.25;
      camera.position.set(offset * (1 - t), 2.1 + 1.8 * t, 11.7 + 3 * t);
      camera.lookAt(0, 1.6, 0);
    }
  }
  const inputs = controls(signal, () => !cinematic && !introBoss && !paused && !game.result, enter);
  function endArrival() {
    introBoss = 0;
    game.boss.entrance = 1;
    $('arrival').hidden = true;
    $('hud').hidden = false;
    inputs.reset();
  }
  function skipBoss() {
    if (introBoss && !paused) endArrival();
  }
  $('play').addEventListener('pointerdown', skipBoss, { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (!e.repeat && e.code !== 'Escape') skipBoss();
    },
    { signal },
  );
  $('skip').addEventListener('click', enter, { signal });
  $('hud').hidden = true;
  $('cinema').hidden = false;
  sounds.music(stage.biome, stage.id);
  if (retry) enter();
  else cut();

  // Frame the character against the horizon on approach. Only pull up when
  // threatened from behind or flanked. Input follows any rotation used during duels.
  let pressure = 0;
  function track(dt) {
    follow.lerp(point.set(hero.x, 0, hero.z), 1 - Math.exp(-dt * 15));
    const jitter = lowMotion ? 0 : shake;
    const x = follow.x + Math.sin(elapsed * 94) * jitter,
      z = follow.z;
    const danger = game.boss
      ? !lockOn || Math.hypot(game.boss.x - hero.x, game.boss.z - hero.z) < 4
      : game.foes.some((f) => f.hp && f.z > hero.z - 1.1 && Math.hypot(hero.x - f.x, hero.z - f.z) < 6.4);
    const target = lowMotion ? 0.66 : danger ? 1 : game.phase === 2 ? 0.58 : 0.0;
    pressure += (target - pressure) * (1 - Math.exp(-dt * (target > pressure ? 3.7 : 1.55)));
    const focus = lockOn && !lowMotion && game.boss?.hp;
    if (focus) {
      orbit = followAngle(orbit, hero, game.boss, dt, !aligned);
      aligned = true;
    } else if (!game.finishTime) {
      orbit = 0;
      aligned = false;
    }
    const side = portrait ? Math.min(1, (h / w - 1) * 1.3) : 0;
    const wanted = 5.12 + pressure * 2.44 + side * 1.74 + (focus ? 0.42 : 0);
    const back = cameraArm(x, z, orbit, wanted);
    const ux = Math.sin(orbit),
      uz = Math.cos(orbit);
    camera.position.set(
      x + ux * back,
      2.87 + (wanted - back) * 0.51 + pressure * 3.72 + side * 1.68 + Math.cos(elapsed * 109) * jitter,
      z + uz * back,
    );
    const ahead = focus
      ? Math.min(3.45 + 0.27 * (wanted - back), Math.hypot(game.boss.x - hero.x, game.boss.z - hero.z) * 0.38)
      : 2.55;
    const lift = lowMotion ? 0 : hero.y * 0.38;
    camera.lookAt(x - ux * ahead, (focus ? 1.25 : 1.13 - 0.35 * pressure) + lift, z - uz * ahead);
    camera.fov = Math.min(
      88,
      49.5 + pressure * 7.2 + side * 18 + (lowMotion ? 0 : zoom) + (wanted - back) * 4.6,
    );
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
    const pace = cinematic || lowMotion ? 1 : impact > 0 ? 0.09 : slow > 0 ? 0.39 : 1;
    slow = Math.max(0, slow - dt);
    impact = Math.max(0, impact - dt);
    const motion = dt * pace;
    elapsed += motion;
    if (cinematic) intro(dt);
    let arriving = false;
    if (!cinematic) {
      if (introBoss > 0) {
        arriving = true;
        const boss = game.boss;
        const t = 1 - introBoss / 1.38;
        introBoss = Math.max(0, introBoss - dt);
        const a = boss.yaw + 0.44 - 0.63 * t;
        const distance = (portrait ? Math.min(9.5, Math.max(6.8, (3.52 * h) / w)) : 5.6) - t * 0.75;
        camera.position.set(boss.x + Math.sin(a) * distance, 1.08 + t, boss.z + Math.cos(a) * distance);
        boss.entrance = 1 - introBoss / 1.38;
        camera.lookAt(boss.x, 2.1 + 0.3 * t, boss.z);
        camera.fov = portrait ? 54 : 47;
        if (!introBoss) endArrival();
      } else {
        acc += motion;
        while (acc >= STEP) {
          game.tick(STEP, screenToWorld(inputs.read(), orbit));
          acc -= STEP;
          if (introBoss > 0) {
            acc = 0;
            break;
          }
        }
        track(dt);
      }
      hud();
    }
    camera.updateProjectionMatrix();
    world(elapsed, game);
    relics(elapsed, cinematic || introBoss ? null : game);
    pennant(cinematic || arriving ? null : game.orders, elapsed);
    actors(arriving ? [game.boss] : game.actors, elapsed);
    fx.update(motion, arriving ? null : game, actors.relic);
    if (lens) lens.draw(scene);
    else renderer.render(scene, camera);
    ctx.clearRect(0, 0, w, h);
    if (!cinematic && !arriving && !introBoss && !game.finishTime) overlay();
    if (game.result) {
      inputs.reset();
      finish(game);
      return;
    }
    raf = requestAnimationFrame(frame);
  }
  frame(performance.now());
  return {
    get log() {
      const additional = game.orders.log.filter((text) => !talk.log.some((line) => line.text === text));
      return talk.log.concat(
        additional.map((text) => ({
          name: '伝令・副任務　' + game.orders.title,
          text,
          face: './assets/game/courier.svg',
        })),
      );
    },
    get orderInfo() {
      const o = game.orders;
      return o.state === 'waiting'
        ? ''
        : o.state === 'missed'
          ? '副任務「' + o.title + '」終了'
          : o.bonus
            ? '副任務「' + o.title + '」達成 ＋1,200'
            : '任意「' + o.title + '」　' + orderHint(game) + ' ／ ' + rewards[o.type];
    },
    setTracking(enabled) {
      lockOn = enabled;
      aligned = false;
    },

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
      $('arrival').hidden = $('cinema').hidden = $('hud').hidden = true;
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
      lens?.dispose();
      scene.clear();
      renderer.renderLists.dispose();
    },
  };
}
