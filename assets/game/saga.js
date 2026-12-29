import { orderButton } from './order-button.js';
import { stages } from './battle.js';
import { leaders, choose, effect, requestedLeader, campaignOrder } from './leaders.js';
import * as T from './three.js';
import { modes } from '../../data/campaigns.js';
import { controls as makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { outcome, playOutcome } from './outcome.js';
import { finish as polish } from './finish.js';
import { preferences, preferencesPanel, save, load } from './preferences.js';

const $ = (id) => document.getElementById(id);
const set = (id, value) => {
  if ($(id).textContent !== String(value)) $(id).textContent = value;
};
const clamp = (x) => Math.min(1, Math.max(0, x));
const at = (s) => (s.year < 0 ? '紀元前' : '') + Math.abs(s.year) + '年　' + s.place;
const library = {
  flight: () => import('./flight.js'),
  naval: () => import('./naval.js'),
  bow: () => import('./ranged.js'),
  scope: () => import('./ranged.js'),
};

export async function launch(stage) {
  const chief = choose(stage, stages, requestedLeader(stage));
  const { ally, enemy, context, threat, rhythm } = leaders(stage);
  let order,
    orderLabel = '',
    orderLeft = 0;
  const returnTo = './assets/game/atlas.html#' + stage.id;
  const panel = $('panel'),
    modal = $('modal'),
    canvas = $('game');
  history.replaceState(null, '', '?stage=' + stage.id);
  const audio = makeAudio();
  audio.mute(!preferences.sound);
  let module,
    renderer,
    scene,
    camera,
    world,
    help,
    mode = 'intro',
    frameID,
    last,
    back,
    counted = false,
    image = null,
    slow = 0,
    ceiling = 3,
    sharpness = 1,
    tension = 0;
  const abort = new AbortController();
  const listen = (el, key, fn) => el.addEventListener(key, fn, { signal: abort.signal });
  const play = $('play');
  play.hidden = false;
  play.classList.add('saga');
  const reticle = document.createElement('i');
  reticle.className = 'sight';
  reticle.hidden = true;
  $('hud').append(reticle);
  $('close').textContent = '×';
  const running = () => mode === 'running';
  const renewOrder = orderButton(abort.signal, chief, running, () => {
    order.intervene();
    orderLabel = chief.name + '　' + chief.order;
    orderLeft = 4;
    audio.play('charge');
  });
  const input = makeInput(abort.signal, running, () => {
    if (mode === 'intro') begin();
  });
  let mouse = false,
    drag = null,
    dx = 0,
    dy = 0,
    x = 0.5,
    y = 0.5,
    hover = false;
  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    const nx = clamp((e.clientX - r.left) / r.width),
      ny = clamp((e.clientY - r.top) / r.height);
    if (e.type === 'pointermove' && drag === e.pointerId) {
      dx += nx - x;
      dy += ny - y;
    }
    x = nx;
    y = ny;
  };
  const archery = stage.mode === 'bow';
  let leftFinger = null, released = false, cancelled = false;
  if (archery) {
    play.classList.add('archery');
    const english = document.documentElement.lang === 'en';
    $('pad').dataset.label = english ? 'Draw' : '引く';
    const aimPad = document.createElement('div');
    aimPad.className = 'aim-pad';
    aimPad.textContent = english ? 'Aim' : '狙う';
    $('hud').append(aimPad);
  }
  listen(canvas, 'pointerdown', (e) => {
    if (archery && running() && e.pointerType !== 'mouse') {
      const rect = canvas.getBoundingClientRect();
      // A finger keeps its original role even when crossing the centre.
      if (e.clientX < rect.left + rect.width / 2) {
        if (leftFinger === null) {
          leftFinger = e.pointerId;
          canvas.setPointerCapture(leftFinger);
          $('pad').classList.add('pulling');
        }
        return;
      }
    }
    if (!running() || drag !== null || e.button !== 0) return;
    drag = e.pointerId;
    point(e);
    canvas.setPointerCapture(drag);
    mouse = e.pointerType === 'mouse';
    // A finger drags the sight; only a mouse places it directly.
    if (!mouse) hover = false;
  });
  listen(canvas, 'pointermove', (e) => {
    if (!running() || (drag !== e.pointerId && e.pointerType !== 'mouse')) return;
    if (e.pointerType === 'mouse') hover = true;
    point(e);
  });
  listen(canvas, 'pointerleave', () => {
    hover = false;
  });
  for (const key of ['pointerup', 'pointercancel', 'lostpointercapture'])
    listen(window, key, (e) => {
      if (e.pointerId === leftFinger) {
        released = key === 'pointerup';
        cancelled = !released;
        leftFinger = null;
        $('pad').classList.remove('pulling');
      }
      if (e.pointerId === drag) {
        if (archery && mouse && key !== 'pointerup') cancelled = true;
        mouse = false;
        drag = null;
      }
    });
  function reset() {
    input.reset();
    if (archery) {
      leftFinger = null;
      released = false;
      cancelled = true;
      $('pad').classList.remove('pulling');
    }
    drag = null;
    mouse = hover = false;
    dx = dy = 0;
    last = null;
  }
  function status(value) {
    mode = value;
    reset();
    $('hud').hidden = !running();
    if (!running()) cancelAnimationFrame(frameID);
    audio.pause(!running());
  }
  function popup(title, body, exit) {
    back = exit;
    $('close').hidden = !exit;
    panel.innerHTML = '<h2 id="heading">' + title + '</h2>' + body;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
  }
  function dismiss() {
    back?.();
  }
  $('close').onclick = dismiss;
  modal.oncancel = (e) => {
    e.preventDefault();
    dismiss();
  };
  function fit() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    const pixels =
      preferences.quality === 'high' ? 2500000 : preferences.quality === 'light' ? 520000 : 1230000;
    renderer.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(pixels / (w * h))) * sharpness);
    renderer.setSize(w, h, false);
    image?.resize();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function resize() {
    fit();
    reset();
  }
  function release() {
    if (!scene) return;
    world?.dispose?.();
    image?.dispose();
    image = null;
    const resources = new Set();
    scene.traverse((o) => {
      if (o.isInstancedMesh) resources.add(o);
      if (o.geometry) resources.add(o.geometry);
      if (!o.material) return;
      for (const m of [o.material].flat()) {
        resources.add(m);
        for (const v of Object.values(m)) if (v?.isTexture) resources.add(v);
        for (const u of Object.values(m.uniforms || {})) if (u.value?.isTexture) resources.add(u.value);
      }
    });
    if (scene.background?.isTexture) resources.add(scene.background);
    for (const item of resources) item.dispose();
    scene.clear();
    world = scene = null;
  }
  // Watch the frame rate. If a phone falls behind for a second or two, give up
  // the costliest effects one by one, then resolution, and remember it.
  function pace(dt) {
    if (!dt || document.hidden) return;
    slow = Math.max(0, slow + (dt > 0.036 ? dt : -dt * 0.8));
    if (slow < 1.6) return;
    slow = 0;
    if (image?.ease()) ceiling = image.level();
    else if (sharpness > 0.55) {
      sharpness *= 0.82;
      fit();
    } else if (renderer.shadowMap.enabled) {
      renderer.shadowMap.enabled = false;
      scene.traverse((o) => {
        if (o.material) for (const m of [o.material].flat()) m.needsUpdate = true;
      });
    }
  }
  function update(now) {
    if (!running()) return;
    const dt = last === null ? 0 : Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    const state = input.read();
    state.skill ||= input.held('skill');
    state.dash ||= state.burst || input.held('dash') || input.held('burst');
    state.attack ||= mouse;
    if (archery) {
      state.pull = leftFinger !== null;
      state.releaseDraw = released;
      state.cancelDraw = cancelled;
      released = cancelled = false;
    }
    const view = world.update(order.advance(dt), {
      ...state,
      dx,
      dy,
      pointerX: x,
      pointerY: y,
      aiming: hover || drag !== null,
      relative: !hover && drag !== null,
    });
    dx = dy = 0;
    const label = order.apply(view);
    if (label) {
      orderLabel = label;
      orderLeft = 2.5;
    }
    orderLeft -= dt;
    set(
      'phase',
      order.pressure
        ? enemy.name + '　' + threat
        : orderLeft > 0
          ? orderLabel
          : order.slowed
            ? '号令　' + chief.order
            : stage.title + '　' + modes[stage.mode],
    );
    $('mission').classList.toggle('pressure', order.pressure);
    $('opposingFace').hidden = !order.pressure;
    set('hpNum', Math.round(clamp(view.health) * 100) + '%');
    $('hp').style.width = 100 * clamp(view.health) + '%';
    set('target', stage.objective + '　' + view.progress + ' / ' + view.goal);
    set('kills', Math.round(view.score + order.bonus).toLocaleString());
    set('notice', view.notice || '');
    $('notice').hidden = !view.notice;
    for (const key of ['dash', 'skill']) {
      $(key).style.setProperty('--ready', 360 * clamp(view[key] ?? 1) + 'deg');
      $(key).classList.toggle('recharging', view[key] < 0.999);
    }
    reticle.hidden = !view.reticle;
    if (view.reticle) {
      reticle.style.left = 100 * view.reticle[0] + '%';
      reticle.style.top = 100 * view.reticle[1] + '%';
      if (view.heat !== undefined) $('attack').style.setProperty('--heat', view.heat);
      if (view.draw !== undefined) {
        reticle.classList.add('drawn');
        reticle.classList.toggle('ready', view.draw > 0.96);
        reticle.style.setProperty('--draw', view.draw);
      }
    }
    if (view.sound) audio.play(view.sound);
    $('bossMeter').hidden = !view.foe;
    if (view.foe) $('bossHp').style.width = 100 * clamp(view.foe[1]) + '%';
    // The last quarter plays like a boss fight. It never drops back mid-battle.
    const progress = view.progress / Math.max(1, view.goal);
    tension = Math.max(tension, progress >= 0.75 ? 3 : progress >= 0.45 ? 2 : progress >= 0.2 ? 1 : 0);
    audio.level(tension);
    if (image) image.render(dt, view);
    else renderer.render(scene, camera);
    pace(dt);
    if (view.result) {
      finish(view);
      return;
    }
    frameID = requestAnimationFrame(update);
  }
  function begin() {
    if (!module || !renderer || running()) return;
    audio.unlock();
    modal.close();
    $('cinema').hidden = true;
    release();
    order = campaignOrder(chief, rhythm);
    renewOrder();
    orderLeft = 0;
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(57, 1, 0.08, 1500);
    resize();
    slow = 0;
    world = module.create({
      T,
      renderer,
      scene,
      camera,
      stage,
      quality: preferences.quality,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
    image = polish({ T, renderer, scene, camera, quality: preferences.quality });
    image.resize();
    while (image.level() > ceiling && image.ease());
    status('running');
    audio.music(
      'marathon',
      { flight: 'et-adwa', naval: 'tr-istanbul', bow: 'gb-hastings', scope: 'fr-alesia' }[stage.mode],
    );
    audio.play('start');
    tension = 0;
    if (!counted && location.origin === 'https://world-history-atlas-one.vercel.app') {
      counted = true;
      fetch('https://kagilegames.vercel.app/api/plays', {
        method: 'POST',
        credentials: 'omit',
        referrerPolicy: 'origin',
        keepalive: true,
      }).catch(() => {});
    }
    update(performance.now());
    if (document.hidden) pause();
  }
  function resume() {
    if (mode !== 'paused') return;
    modal.close();
    status('running');
    frameID = requestAnimationFrame(update);
  }
  function pause() {
    if (!running() && mode !== 'paused') return;
    status('paused');
    popup(
      '一時停止',
      `<div class="stack"><button id="resume" class="gold">ゲームに戻る</button>
   <button id="settings" class="outline">設定</button>
   <button id="retry" class="outline">もう一度挑む</button>
   <button id="list" class="outline">戦場一覧に戻る</button>
   <button id="back" class="outline">地図に戻る</button></div>
   <h3>${stage.title}</h3><p>${help.guide}</p><p>肖像をタップ、またはQキーで一度だけ敵の加速を止めて4秒間スローにできます。</p><p class="note">${context}</p><p class="note">${stage.text}</p>`,
      resume,
    );
    $('resume').onclick = resume;
    $('settings').onclick = () => {
      back = pause;
      preferencesPanel(panel, pause, (p) => audio.mute(!p.sound));
      $('tracking').closest('label').hidden = true;
    };
    for (const id of ['back', 'retry', 'list'])
      $(id).onclick = () => {
        const retry = id === 'retry';
        popup(
          retry
            ? '最初からやり直しますか？'
            : id === 'list'
              ? '戦場一覧に戻りますか？'
              : '地図に戻りますか？',
          '<p>今回の任務の進行は失われます。</p><div class="stack"><button id="cancelExit" class="outline">キャンセル</button><button id="confirmExit" class="gold">' +
            (retry ? '再挑戦' : id === 'list' ? '戦場一覧に戻る' : '地図に戻る') +
            '</button></div>',
          pause,
        );
        $('cancelExit').onclick = pause;
        $('confirmExit').onclick = retry
          ? begin
          : () => location.replace(id === 'list' ? './assets/game/atlas.html?battles=1' : returnTo);
      };
  }
  function finish(view) {
    status('done');
    const cleared = view.result === 'clear';
    const points = Math.round(view.score + order.bonus);
    const previous = Number(load(stage.id)) || 0;
    if (cleared) save(stage.id, Math.max(previous, points));
    const again = `<button class="${cleared ? 'outline' : 'gold'}" id="retry">もう一度挑む</button>`;
    const onward = `<a class="${cleared ? 'gold' : 'outline'}" href="${returnTo}">史実と地図に戻る</a>`;
    popup(
      cleared ? '勝利' : '敗北',
      outcome({
        won: cleared,
        stage,
        line: cleared ? '任務達成　' + stage.objective : '任務失敗。' + help.guide,
        score: points,
        record: cleared && points > previous,
        stats: [
          ['戦い方', modes[stage.mode]],
          ['任務', view.progress + ' / ' + view.goal],
          ['残り体力', Math.round(clamp(view.health) * 100) + '%'],
        ],
        actions: cleared ? onward + again : again + onward,
        more: `<h3>史実のその後</h3><p>${stage.aftermath}</p><p class="note">この任務と勝敗は創作です。</p>
          <div class="stack"><a class="outline" href="./assets/game/atlas.html?battles=1">戦場一覧へ</a></div>`,
      }),
    );
    playOutcome(panel);
    $('retry').onclick = begin;
  }
  $('pause').onclick = pause;
  listen(window, 'blur', () => {
    if (running()) pause();
  });
  listen(document, 'visibilitychange', () => {
    if (document.hidden && running()) pause();
  });
  listen(window, 'keydown', (e) => {
    if (e.code === 'Escape' && running()) {
      e.preventDefault();
      pause();
    }
  });
  listen(window, 'pagehide', (e) => {
    if (e.persisted) {
      if (running()) pause();
      return;
    }
    abort.abort();
    cancelAnimationFrame(frameID);
    release();
    renderer?.dispose();
    audio.stop();
  });
  try {
    module = await library[stage.mode]();
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: preferences.quality !== 'light',
      powerPreference: 'high-performance',
    });
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.shadowMap.enabled = preferences.quality !== 'light';
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    listen(window, 'resize', () => {
      if (scene) resize();
    });
    help = module.controls(stage);
    for (const key of ['attack', 'skill', 'dash']) set(key + 'Text', help[key]);
    document.querySelector('.keys').innerHTML = archery
      ? '<span>WASD 照準　 J 長押しで引く・離して放つ</span>'
      : `<span>WASD 移動　 J ${help.attack}　 K ${help.dash}　 L ${help.skill}</span>`;
    $('counter').innerHTML = '<b id="kills">0</b> PT';
    set('phase', modes[stage.mode] + '　' + stage.title);
    set('heroName', chief.name);
    $('heroFace').src = chief.face;
    const rival = document.createElement('img');
    rival.id = 'opposingFace';
    rival.alt = enemy.name;
    rival.src = enemy.face;
    rival.hidden = true;
    $('mission').append(rival);
    const illustration = new URL('./' + stage.scene + '.webp', import.meta.url);
    $('cinema').innerHTML = `
      <section class="briefing" aria-labelledby="battle-title">
        <div class="briefing-scene" style="--view:url('${illustration.href}')">
          <div class="briefing-date"><b>${modes[stage.mode]}</b><span>${at(stage)}</span></div>
          <h2 id="battle-title">${stage.title}</h2>
        </div>
        <div class="briefing-body">
          <div class="briefing-goal">
            <small>任務目標</small>
            <h3>${stage.objective}</h3>
          </div>
          <h4>操作方法</h4>
          <p>${help.guide}</p>
          <details class="armies">
            <summary>
              <img alt="" src="${ally.face}"><img alt="" src="${enemy.face}">
              <span><small>両陣営と史実</small>${ally.name} × ${enemy.name}</span>
            </summary>
            <p>${context}</p>
          </details>
          <details class="briefing-orders">
            <summary><span><small>号令の効果</small>${chief.guest ? '客将・' : ''}${chief.name}「${chief.order}」</span></summary>
            <p><b>味方</b>　${effect(chief, stage)}。肖像を押すか Q キーで一度だけ敵の加速を止め、4秒間スローにできます。</p>
            <p><b>敵</b>　「${threat}」で${rhythm.hint}。</p>
          </details>
          <details>
            <summary><span><small>創作手記</small>${stage.hero}</span></summary>
            <p>${stage.prologue}</p>
          </details>
          <p class="briefing-note">任務・号令・客将の参戦は創作です。肖像は想像図です。</p>
        </div>
      </section>
      <div class="briefing-actions">
        <a href="${returnTo}">地図に戻る</a>
        <button class="gold" id="sortie">任務開始</button>
      </div>`;
    $('cinema').hidden = false;
    $('sortie').onclick = begin;
  } catch (error) {
    console.error(error);
    popup(
      '3D画面を開けませんでした',
      `<p>WebGL 2が有効なブラウザで開き直してください。</p><a class="outline" href="${returnTo}">地図に戻る</a>`,
    );
  } finally {
    $('loading').hidden = true;
  }
}
