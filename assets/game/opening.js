import { symbol, preferencesPanel } from './preferences.js';
import './notice.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const stage = params.get('stage');
const atlas = './assets/game/atlas.html';

async function boot() {
  // Only an explicit join link in the reader or battle list loads the 3D engine.
  if (stage) {
    const { routes } = await import('./routes.js');
    if (routes.some((r) => r.stage.id === stage)) {
      if (params.get('join') === '1') {
        $('loading').hidden = false;
        const selected = routes.find((r) => r.stage.id === stage).stage;
        if (selected.mode) return (await import('./saga.js')).launch(selected);
        await import('./menu.js');
      } else location.replace(atlas + '?route=1#' + stage);
      return;
    }
  }
  if (/^#[a-z]{2}-[a-z0-9-]+$/.test(location.hash)) {
    location.replace(atlas + location.hash);
    return;
  }
  opening();
}

function opening() {
  const title = $('title');
  const advance = $('advance');
  const start = $('start');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const timings = [5200, 2600];
  let scene, timer;
  // Warm the map while the credits are playing, without running the atlas or game.
  for (const href of [start.href, './style.css', './app.js', './data/world.js']) {
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = href;
    document.head.append(link);
  }
  const artwork = new Image();
  artwork.src = './assets/game/observatory.webp';
  for (let i = 0; i < 34; i++) {
    const mote = document.createElement('i');
    mote.style.cssText = `left:${Math.random() * 96}%;animation-delay:-${Math.random() * 14}s;animation-duration:${8 + Math.random() * 11}s`;
    $('dust').append(mote);
  }
  function schedule() {
    clearTimeout(timer);
    if (scene < 2 && !document.hidden && !reduced.matches) timer = setTimeout(next, timings[scene]);
  }
  function present(n) {
    const focusStart = n === 2 && document.activeElement === advance;
    scene = n;
    $('disclaimer').hidden = n !== 0;
    $('credits').hidden = n !== 1;
    $('prologue').hidden = n === 2;
    $('front').hidden = n !== 2;
    title.hidden = false;
    if (focusStart) start.focus({ preventScroll: true });
    schedule();
  }
  function next() {
    if (scene < 2) present(scene + 1);
  }
  const prefs = $('titlePrefs'),
    modal = $('modal');
  prefs.insertAdjacentHTML('afterbegin', symbol('settings'));
  prefs.onclick = () => {
    const close = () => modal.close();
    $('close').textContent = '×';
    $('close').onclick = close;
    preferencesPanel($('panel'), close);
    modal.showModal();
  };
  advance.onclick = next;
  $('replay').onclick = () => {
    present(0);
    advance.focus({ preventScroll: true });
  };
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', schedule);
  window.addEventListener('pagehide', () => clearTimeout(timer));
  window.addEventListener('pageshow', (e) => {
    title.classList.remove('departing');
    if (e.persisted) schedule();
  });
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
    if (e.code === 'Escape' && scene < 2) return present(2);
    if (!['Enter', 'Space'].includes(e.code) || ![document.body, start].includes(e.target)) return;
    e.preventDefault();
    if (scene === 2) start.click();
    else next();
  });
  start.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || reduced.matches) return;
    e.preventDefault();
    if (title.classList.contains('departing')) return;
    title.classList.add('departing');
    setTimeout(() => location.assign(start.href), 360);
  };
  present(params.get('title') === '1' ? 2 : 0);
}
boot().catch(() => {
  $('loading').hidden = false;
  $('loading').innerHTML =
    '<p>読み込みに失敗しました</p><a class="outline" href="./assets/game/atlas.html">世界地図へ</a>';
});
