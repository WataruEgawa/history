import { initJourneys } from './assets/game/journeys.js';
import { leaders, choices, requestedLeader, effect } from './assets/game/leaders.js';
import { stages } from './assets/game/battle.js';
import { illustration as cover } from './assets/game/illustrations.js';
import { points } from './assets/game/turning-points.js';
import { importance, starLabel } from './assets/game/importance.js';
import { modes } from './data/campaigns.js';
import { lifespan } from './data/lifespans.js';
import {
  events,
  byId,
  themes,
  regions,
  region,
  periods,
  periodOf,
  rangeLabel,
  grains,
  stepsOf,
  stepAt,
  yearLabel,
  dateLabel,
  country,
  inPeriod,
  search,
  art,
} from './atlas.js';
import { initBooks } from './assets/game/books.js';
import { initPeople } from './assets/game/people.js';
import { createRealms } from './assets/game/realms.js';
import { initMap, project } from './map.js';
import { icon, addIcons } from './icons.js';
import { routes, routeFor, playable, banner } from './assets/game/routes.js';

const $ = (id) => document.getElementById(id);
addIcons();
const dialog = $('dialog'),
  content = $('content');
const storageKey = 'history-atlas:saved:v1';
let saved = new Set();
try {
  saved = new Set(JSON.parse(localStorage.getItem(storageKey) || '[]').filter((id) => byId.has(id)));
} catch {
  /* Private browsing may disable storage. */
}
const params = new URLSearchParams(location.search);
const entry = byId.get(location.hash.slice(1));
const request = params.get('route');
if (params.get('open') === '1' && !entry) document.body.classList.add('unfold');
const initialEra = Number(params.get('era') ?? 7);
// The ruler can move by period, century, quarter, decade or year. `era` is the
// step along the chosen scale and `focusYear` survives a change of scale.
let grain = grains.some(([id]) => id === params.get('grain')) ? params.get('grain') : 'era';
let steps = stepsOf(grain);
const requestedYear = Number(params.get('year'));
let chapter = request === '1' ? 0 : request === 'after' ? 2 : 1;
let era = grain === 'era' ? (periods[initialEra] ? initialEra : 7) : stepAt(grain, requestedYear || 1582),
  active = null,
  visible = [],
  noRecord = '';
let focusYear = requestedYear || steps[era].year;
const here = () => [steps[era].from, steps[era].to];
const nowLabel = () => steps[era].label;
let battlesOnly = false,
  realmsOnly = false,
  timer = null;
const playLabel = $('playTime').innerHTML;
const mapLabel = $('viewport').getAttribute('aria-label');
function syncMarkers() {
  // The battle directory always shows its flags. Playback only hides pins temporarily.
  const hidden = realmsOnly && !battlesOnly;
  document.body.classList.toggle('realms-only', hidden);
  $('realmsOnly').setAttribute('aria-pressed', String(hidden));
  $('realmsOnly').title = hidden ? '出来事のピンと戦場の旗を戻す' : '出来事のピンと戦場の旗を隠す';
  $('pins').hidden = hidden;
  $('pins').inert = hidden || timer !== null;
  $('viewport').setAttribute('aria-label', hidden
    ? '版図のみ。矢印キーで移動、プラスとマイナスで拡大縮小。'
    : mapLabel);
  $('guide').lastChild.textContent = battlesOnly
    ? '旗を押すと戦いの史実と参加ボタンが表示されます。'
    : hidden
      ? '年代を動かして版図を比較できます。「版図のみ」をもう一度押すとピンと旗が戻ります。'
      : '年代を選び、地図のピンを押して歴史をたどろう。';
}
$('realmsOnly').onclick = () => {
  realmsOnly = !realmsOnly;
  if (realmsOnly) realms.enable();
  if (active || noRecord || !visible.length) return explore('stay');
  syncMarkers();
  map.update(visible, null, '', 'stay');
};
function stopTime() {
  if (timer === null) return;
  clearInterval(timer);
  timer = null;
  document.body.classList.remove('playing-time');
  $('playTime').setAttribute('aria-pressed', 'false');
  $('playTime').setAttribute('aria-label', '版図を自動再生');
  $('playTime').innerHTML = playLabel;
  $('timeCaption').hidden = true;
  syncMarkers();
}
$('playTime').onclick = () => {
  if (timer !== null) return stopTime();
  clearFilters();
  realms.enable();
  document.body.classList.add('playing-time');
  $('playTime').setAttribute('aria-pressed', 'true');
  $('playTime').setAttribute('aria-label', '版図の自動再生を停止');
  $('playTime').innerHTML = '<span>Ⅱ</span> 停止';
  if (era === steps.length - 1) era = 0;
  timer = setInterval(() => {
    if (era === steps.length - 1) return stopTime();
    moveTo(era + 1);
    explore('stay');
  }, { era: 3500, century: 2600, quarter: 2000, decade: 1700, year: 1300 }[grain]);
  explore('stay');
  $('timeCaption').hidden = false;
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopTime();
});
document.addEventListener(
  'click',
  (e) => {
    if (!e.target.closest('#playTime')) stopTime();
  },
  true,
);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') stopTime();
});
window.addEventListener('pagehide', stopTime);
const journeys = initJourneys({ show, select, cover, playable, compare });
const books = initBooks({
  show, select, dialog, content, cover, playable,
  focus: () => active?.year ?? focusYear,
  goTo(year) {
    battlesOnly = false;
    clearFilters();
    moveTo(stepAt(grain, year), year);
    explore('world');
    window.scrollTo({ top: 0, behavior: 'instant' });
  },
});
$('nations').onclick = () => books.open('home');
$('dynasties').onclick = () => books.open('parallel');
const openPeople = initPeople({ show, select, dialog });
const map = initMap({
  pick: (e) => select(e, 'stay'),
  chooseGroup: (items) => showList('近くの出来事', items),
  chooseCountry(code) {
    if (battlesOnly || realmsOnly) return;
    if (timer !== null) return;
    const matches = visible.filter((e) => e.country === code);
    if (matches.length > 1) showList(country(code) + 'の出来事', matches);
    else if (matches.length) select(matches[0], 'stay');
    else {
      noRecord = code;
      active = null;
      render('stay');
    }
  },
});
const realms = createRealms({
  map, dialog, show,
  onHide() {
    realmsOnly = false;
    syncMarkers();
  },
});
for (const name of regions) $('region').add(new Option(name, name));
for (const name of themes) $('theme').add(new Option(name, name));

function show(title, markup) {
  $('dialog-title').textContent = title;
  content.innerHTML = markup;
  if (!dialog.open) dialog.showModal();
  content.scrollTop = 0;
  $('close').focus({ preventScroll: true });
}
$('close').onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
};
// A time range is a view of the world, not a request for the first event in it.
function explore(mode = 'world') {
  active = null;
  chapter = 1;
  noRecord = '';
  render(mode);
}
function closeArticle() {
  explore('world');
  $('viewport').focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
}
function filtered() {
  if (battlesOnly) return routes.map((r) => r.event);
  return inPeriod(here(), $('region').value, $('theme').value, $('nationFilter').value);
}
function clearFilters() {
  $('region').value = $('nationFilter').value = '';
  $('theme').value = '';
}
function moveTo(index, year) {
  era = index;
  focusYear = year ?? steps[era].year;
}
function setGrain(next) {
  if (next === grain) return;
  stopTime();
  const year = active ? active.year : focusYear;
  grain = next;
  steps = stepsOf(grain);
  moveTo(stepAt(grain, year), year);
  battlesOnly = false;
  buildScale();
  if (active) {
    if (!filtered().includes(active)) clearFilters();
    render('stay');
  } else explore('stay');
}
function setEra(index, requestedYear) {
  stopTime();
  if (index < 0 || index >= steps.length) return;
  battlesOnly = false;
  moveTo(index, requestedYear);
  // Moving through time never moves the reader's map. A typed year still opens
  // the nearest event, but only one inside the area being viewed.
  if (requestedYear !== undefined && !realmsOnly) {
    const closest = filtered()
      .filter(map.inView)
      .sort((a, b) => Math.abs(a.year - requestedYear) - Math.abs(b.year - requestedYear))[0];
    if (closest) return select(closest, 'stay');
  }
  explore('stay');
}
function select(item, mode, step = 1) {
  stopTime();
  realmsOnly = false;
  if (battlesOnly) {
    battlesOnly = false;
    mode = 'world';
  }
  const route = routeFor(item);
  if (step === 0 && route?.opening) item = byId.get(route.opening);
  chapter = item.id === route?.opening ? 0 : step;
  if (dialog.open) dialog.close();
  moveTo(stepAt(grain, item.year), item.year);
  if (!filtered().includes(item)) clearFilters();
  active = item;
  noRecord = '';
  render(mode);
  const detail = $('detail');
  if (matchMedia('(max-width:925px)').matches) {
    const top = detail.getBoundingClientRect().top;
    const action = detail.querySelector('.enlist') || detail;
    if (action.getBoundingClientRect().bottom > innerHeight || top < 0) {
      const mapRoom = Math.max(0, innerHeight - detail.offsetHeight - 18);
      window.scrollBy({ top: top - Math.min(top + scrollY, mapRoom), behavior: 'instant' });
    }
  } else if (mode !== 'stay' && mode !== 'chapter') window.scrollTo({ top: 0, behavior: 'instant' });
}
function updateFilters() {
  stopTime();
  const nation = $('nationFilter').value;
  explore(nation ? 'stay' : $('region').value ? 'area' : 'world');
  if (nation) map.frame(nation);
}
// Present-day countries nested under the broad regions. The counts follow the
// chosen period and theme, so an empty country is visible before it is picked.
const nations = [...new Set(events.map((e) => e.country))].sort((a, b) =>
  country(a).localeCompare(country(b), 'ja'),
);
function renderNations() {
  const field = $('nationFilter'),
    chosen = field.value,
    broad = $('region').value;
  const counts = new Map();
  for (const e of inPeriod(here(), broad, $('theme').value))
    counts.set(e.country, (counts.get(e.country) || 0) + 1);
  const option = (code) => new Option(`${country(code)}（${counts.get(code) || 0}）`, code);
  field.replaceChildren(new Option('すべての国・地域', ''));
  if (broad) field.append(...nations.filter((c) => region(c) === broad).map(option));
  else
    for (const name of regions) {
      const group = document.createElement('optgroup');
      group.label = name;
      group.append(...nations.filter((c) => region(c) === name).map(option));
      field.append(group);
    }
  field.value = chosen;
}
$('region').onchange = () => {
  $('nationFilter').value = '';
  updateFilters();
};
$('nationFilter').onchange = updateFilters;
$('theme').onchange = updateFilters;
$('home').onclick = () => {
  battlesOnly = false;
  clearFilters();
  closeArticle();
};
$('past').onclick = () => setEra(era - 1);
$('future').onclick = () => setEra(era + 1);
$('slider').oninput = (e) => setEra(Number(e.target.value));
for (const [id, name] of grains) {
  const button = document.createElement('button');
  button.dataset.grain = id;
  button.textContent = name;
  button.onclick = () => setGrain(id);
  $('grain').append(button);
}
// Long scales show one stretch of about fifty steps at a time. The ruler turns
// to the next stretch at its ends, so a finger can still pick a single step.
const stretch = 48;
let shown = [0, 15];
function buildScale() {
  const long = steps.length > 64;
  const first = long ? Math.max(0, Math.min(steps.length - stretch - 1, Math.floor(era / stretch) * stretch)) : 0;
  const last = long ? Math.min(steps.length - 1, first + stretch) : steps.length - 1;
  shown = [first, last];
  const place = (index) => ((index - first) / (last - first)) * 100 + '%';
  for (const id of ['epochs', 'ticks', 'years']) $(id).replaceChildren();
  $('slider').min = first;
  $('slider').max = last;
  // Five ages for the whole span, or arrows to the neighbouring stretches.
  if (!long) {
    for (const [from, to, label] of [
      [-3500, 499, '古代'],
      [500, 1399, '中世'],
      [1400, 1799, '近世'],
      [1800, 1918, '近代'],
      [1919, 2025, '現代'],
    ]) {
      const a = Math.max(first, stepAt(grain, from)),
        b = Math.min(last, stepAt(grain, to));
      const btn = document.createElement('button');
      btn.style.left = place((a + b) / 2);
      btn.textContent = label;
      btn.dataset.from = a;
      btn.dataset.to = b;
      btn.onclick = () => setEra(a);
      $('epochs').append(btn);
    }
  } else
    for (const [index, at, text] of [
      [first - stretch, '0%', '◀ 前へ'],
      [last + 1, '100%', '次へ ▶'],
    ]) {
      if (index < -stretch + 1 || index >= steps.length || (at === '0%' && first === 0)) continue;
      const btn = document.createElement('button');
      btn.className = at === '0%' ? 'turn-left' : 'turn-right';
      btn.style.left = at;
      btn.textContent = text;
      btn.onclick = () => setEra(Math.max(0, index));
      $('epochs').append(btn);
    }
  const eraMarks = { 0: '紀元前3500', 2: '1', 3: '500', 4: '1000', 5: '1200', 6: '1400', 7: '1500', 8: '1600', 9: '1700', 10: '1800', 12: '1900', 14: '1946', 15: '1990' };
  const every = Math.ceil((last - first) / 6);
  for (let index = first; index <= last; index++) {
    const mark = document.createElement('i');
    mark.style.left = place(index);
    $('ticks').append(mark);
    const text = grain === 'era' ? eraMarks[index] : (index - first) % every === 0 ? yearLabel(steps[index].from) : '';
    if (!text) continue;
    const btn = document.createElement('button');
    btn.style.left = place(index);
    btn.textContent = text;
    btn.title = steps[index].label;
    btn.onclick = () => setEra(index);
    $('years').append(btn);
  }
}
buildScale();
function renderTime() {
  if (era < shown[0] || era > shown[1]) buildScale();
  $('past').disabled = era === 0;
  $('future').disabled = era === steps.length - 1;
  const text = nowLabel();
  $('era').innerHTML =
    '<strong>' +
    (text.endsWith('年') ? text.slice(0, -1) + '<small> 年</small>' : text) +
    '</strong>' +
    icon('down');
  $('era').setAttribute('aria-label', text + '。年代を選択');
  $('slider').value = era;
  $('slider').setAttribute('aria-valuetext', text);
  document
    .querySelector('.scale')
    .style.setProperty('--pos', ((era - shown[0]) / (shown[1] - shown[0])) * 100 + '%');
  document.querySelectorAll('#years button').forEach((b) => b.classList.toggle('lit', b.title === text));
  for (const b of $('epochs').children)
    b.classList.toggle('lit', era >= Number(b.dataset.from) && era <= Number(b.dataset.to));
  for (const b of $('grain').children) b.setAttribute('aria-pressed', String(b.dataset.grain === grain));
}
$('era').onclick = () => {
  show(
    '年代を選ぶ',
    '<form id="year-form"><select aria-label="紀元" id="ad"><option value="1">西暦</option><option value="-1">紀元前</option></select>' +
      '<input id="year" aria-label="年" type="number" inputmode="numeric" placeholder="例 1582" min="1" max="2025" required><button class="primary">この年を含む年代へ</button></form>' +
      '<p class="note">' +
      (realmsOnly ? '入力した年を含む年代の版図を表示します。' : 'その年に最も近い出来事を、選んだ年代の中から表示します。') +
      '</p><div class="choices">' +
      periods
        .map(
          ([, , name], i) =>
            '<button class="' +
            (i === periodOf(focusYear) ? 'chosen' : '') +
            '" data-era="' +
            i +
            '">' +
            rangeLabel(i) +
            '<small>' +
            name +
            '</small></button>',
        )
        .join('') +
      '</div>',
  );
  $('ad').onchange = () => {
    $('year').max = $('ad').value === '1' ? 2025 : 3500;
  };
  $('year-form').onsubmit = (e) => {
    e.preventDefault();
    const year = Number($('year').value) * Number($('ad').value);
    dialog.close();
    setEra(stepAt(grain, year), year);
  };
};
function locator(item) {
  const [x, y] = project(item.lon, item.lat);
  return (
    '<svg class="locator" aria-hidden="true" viewBox="' +
    [x - 180, y - 90, 360, 180].join(' ') +
    '" preserveAspectRatio="xMidYMid slice">' +
    '<use href="#grid"/><use href="#land" fill="#e7d4a8" stroke="#a89977" stroke-width="0.75"/>' +
    '<use href="#land-' +
    item.country +
    '" fill="#c59055"/>' +
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="12" fill="#b34823" opacity=".35"/>' +
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="6" fill="#ab381c" stroke="#fff7db" stroke-width="2"/></svg>'
  );
}
function credits(e) {
  if (!e.revision) return '';
  return (
    '<small class="credits">年表ノート　<a href="' +
    e.source +
    '" target="_blank" rel="noopener">Wikipedia 日本語版の執筆者</a>による記述を抜粋・編集（<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.ja" target="_blank" rel="noopener">CC BY-SA 4.0</a>）。関連地と重要度は自動推定。座標の一部は <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a>（<a href="https://creativecommons.org/licenses/by/4.0/deed.ja" target="_blank" rel="noopener">CC BY 4.0</a>）。</small>'
  );
}
function note(e) {
  const main = e.revision && e.title === e.text.replace(/。$/, '') ? '' : '<p>' + e.text + '</p>';
  if (!e.revision) return main;
  const nearby = inPeriod(periodOf(e.year))
    .filter(
      (x) => x !== e && x.country === e.country && Math.abs(x.year - e.year) <= (e.year < 500 ? 80 : 25),
    )
    .sort((a, b) => Math.abs(e.year - a.year) - Math.abs(e.year - b.year) || importance(b) - importance(a));
  const related = nearby[0];
  return (
    main +
    (related
      ? '<button class="nearby" data-event="' +
        related.id +
        '"><small>同じ地域の出来事　' +
        dateLabel(related) +
        '</small>' +
        related.title +
        ' ›</button>'
      : '') +
    credits(e)
  );
}
function source(item) {
  return (
    '<a class="source" href="' +
    item.source +
    '" target="_blank" rel="noopener noreferrer">' +
    (item.lookup ? 'Wikipediaで調べる' : '参考資料') +
    icon('external') +
    '</a>'
  );
}
function updateSave() {
  const yes = saved.has(active.id);
  $('save').setAttribute('aria-pressed', String(yes));
  const label = yes ? '保存を解除' : 'この出来事を保存';
  $('save').setAttribute('aria-label', label);
  $('save').title = label;
  $('saved').classList.toggle('has-items', saved.size > 0);
}
const badge = '<span class="battle-badge">' + banner + '参戦可</span>';
$('flag-key').innerHTML = banner + '参戦可';
$('battleList').innerHTML = banner + '戦場一覧 <b>' + routes.length + '</b>';
function showBattles() {
  const cards = routes
    .map(({ stage, event, place }) => {
      const scene = stage.scene || stage.biome;
      return `<div class="dispatch-card" data-mode="${stage.mode || 'melee'}">
      <img loading="lazy" src="./${scene}.webp" alt="">
      <div><small>${dateLabel(event)}　${place}</small><strong>${stage.title}</strong>
      <span>${modes[stage.mode || 'melee']} ・ ${leaders(stage).ally.name}</span></div>
      <div class="dispatch-actions"><a href="../../?stage=${stage.id}&amp;join=1" aria-label="${stage.title}に出陣">${banner}出陣</a>
      <button data-event="${stage.id}" aria-label="${stage.title}の史実を読む">史実を読む</button></div>
    </div>`;
    })
    .join('');
  show(
    '戦場一覧',
    `<div class="dispatch"><button id="battleMap">${icon('map')}全${routes.length}戦場だけを地図で見る${icon('arrow')}</button>
    <div class="roster-filter"><button aria-pressed="true" data-pick="">全て</button>${Object.entries(modes)
      .map(([key, mode]) => `<button data-pick="${key}" aria-pressed="false">${mode}</button>`)
      .join('')}</div>${cards}</div>`,
  );
  document.querySelector('.roster-filter').onclick = (e) => {
    const pick = e.target.closest('[data-pick]');
    if (!pick) return;
    for (const el of content.querySelectorAll('[data-pick]'))
      el.setAttribute('aria-pressed', String(el === pick));
    for (const el of content.querySelectorAll('[data-mode]'))
      el.hidden = !!pick.dataset.pick && pick.dataset.pick !== el.dataset.mode;
  };
  $('battleMap').onclick = () => {
    dialog.close();
    battlesOnly = true;
    explore('world');
    $('viewport').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
}
$('battleList').onclick = showBattles;
$('returnMap').onclick = () => {
  battlesOnly = false;
  updateFilters();
  $('era').focus({ preventScroll: true });
};
function historyCard({ stage, event, place }) {
  let best;
  try {
    best = Number(localStorage.getItem('echoes:' + stage.id));
  } catch {
    /* Reading the atlas never requires storage. */
  }
  return `<button data-battle="${stage.id}" aria-pressed="${routeFor(active)?.stage === stage}">
    <img src="./${stage.scene || stage.biome}.webp" alt="" loading="lazy">
    <span><small>${dateLabel(event)}　${place}</small><strong>${stage.title}</strong>
    ${best ? '<small>踏破　' + best.toLocaleString() + ' 点</small>' : ''}</span></button>`;
}
$('campaigns').onclick = () =>
  show(
    '歴史の旅',
    '<p class="note">各地の戦いを、前史からその後までたどります。途中で物語に参加することもできます。</p><div id="directory">' +
      routes.map(historyCard).join('') +
      '</div>',
  );
content.addEventListener('click', (e) => {
  const button = e.target.closest('[data-battle]');
  if (button) select(byId.get(button.dataset.battle), 'world', 0);
});

function commandCard(stage) {
  const { ally, enemy, context, threat } = leaders(stage);
  const portrait = (person) =>
    person.face ? '<img alt="" src="' + person.face.replace('./assets/game/', './') + '">' : '';
  const options = choices(stage, stages);
  const requested = requestedLeader(stage);
  const current = options.find((p) => p.name === requested) || options[0];
  return `<section class="command">
    <div class="command-sides">
      <span>${portrait(ally)}<b>${ally.name}</b><small class="life">${lifespan(ally.name)}</small></span>
      <i>×</i><span>${portrait(enemy)}<b>${enemy.name}</b><small class="life">${lifespan(enemy.name)}</small></span>
    </div>
    <small class="enemy-call">敵の号令　${threat}</small>
    <small>${stage.mode ? context : ally.role + '　／　' + enemy.role}</small>
    <label>号令を選択<select id="fieldLeader">${options.map((p) => `<option value="${p.name}" ${p === current ? 'selected' : ''}>${p.guest ? '客将・' : ''}${p.name}　${p.order}</option>`).join('')}</select></label>
    <div class="current-order"><img id="orderFace" alt=""><small id="trait"></small></div>
  </section>`;
}
function setupLeader(stage) {
  const field = $('fieldLeader');
  if (!field) return;
  const update = () => {
    const options = choices(stage, stages);
    const p = options.find((o) => o.name === field.value) || options[0];
    $('orderFace').src = p.face.replace('./assets/game/', './');
    $('trait').textContent =
      (stage.mode ? '' : '局面が変わると') +
      effect(p, stage) +
      (stage.mode ? '。肖像タップで一度だけ4秒間スロー' : '。肖像タップで一度だけ追加発動');
    const link = $('detail').querySelector('a.enlist');
    const url = new URL(link.href);
    if (p === options[0]) url.searchParams.delete('leader');
    else url.searchParams.set('leader', p.name);
    link.href = url.href;
    link.querySelector('small').textContent = '3D' + modes[stage.mode || 'melee'] + '　' + p.name;
  };
  field.onchange = () => {
    try {
      sessionStorage.setItem('echoes:leader:' + stage.id, field.value);
    } catch {}
    update();
  };
  update();
}
function chapterText(route) {
  const { stage, record } = route;
  const step = active.id === route.opening ? 0 : chapter;
  const synopsis = [
    stage.mode ? '創作手記　' + route.prologue : route.prologue || active.text,
    route.battle,
    route.aftermath,
  ][step];
  const action =
    step === 1
      ? `<a class="enlist" href="../../?stage=${stage.id}&amp;join=1">${banner}<span><small>3D${modes[stage.mode || 'melee']}　${record.hero}</small>戦いに参加</span>${icon('arrow')}</a>`
      : `<button class="enlist" data-chapter="1"><span><small>${step === 0 ? '次の章で参戦可能' : '戦いを振り返る'}</small>${stage.title}</span>${icon('arrow')}</button>`;
  const steps = ['前史', '戦い', 'その後']
    .map((label, i) => `<button data-chapter="${i}" aria-pressed="${step === i}">${label}</button>`)
    .join('');
  const next = byId.get(route.next);
  const extra =
    step === 0 && route.bridge
      ? '<p class="bridge">' + route.bridge + '</p>'
      : step === 2 && next
        ? `<button class="follow" data-event="${next.id}">${dateLabel(next)}　${next.title}${icon('next')}</button>`
        : '';
  return `<div class="steps" role="group" aria-label="戦いの経緯">${steps}</div>
    <p>${synopsis}</p>${extra}
    ${stage.mode ? `<p class="bridge">創作任務　${stage.objective}</p>` : `<button id="chapterPeople">${icon('people')}この物語の人物と史実${icon('next')}</button>`}
    ${step === 1 ? commandCard(stage) : ''}
    ${action}
    ${step === 1 && stage.id === 'jp-bunei' ? '<small class="fiction">「てつはう」と矢の演出は『蒙古襲来絵詞』に着想を得ています。絵巻には後世の加筆も指摘されています。出現の順や回数は創作です。</small>' : ''}
    ${step === 1 ? '<small class="fiction">肖像は想像図です。号令や客将の参戦は創作で、実際に動かすのは架空の人物や機体です。</small>' : ''}`;
}
function references(route) {
  const { stage, record, event } = route;
  const links = new Map();
  const pair = leaders(stage);
  if (pair.source) links.set(pair.source, '両陣営　' + pair.ally.name + '・' + pair.enemy.name);
  if (points[stage.id]) links.set(points[stage.id].source, '戦況の転機　' + points[stage.id].title);
  if (stage.id === 'jp-bunei') {
    links.set(
      'https://collection.shozokan.nich.go.jp/?artpic_id=&at=detail&ated=search&id=2942&rec_no=8',
      '皇居三の丸尚蔵館　蒙古襲来絵詞',
    );
    links.set(
      'https://www.saitama-u.ac.jp/edu/grad/master/report/pdf/r-04/104.pdf#page=5',
      '絵巻の読み方と「てつはう」の描写',
    );
  }
  const entries = [byId.get(route.opening), event, byId.get(route.next)].filter(Boolean);
  for (const item of entries) links.set(item.source, item.title);
  record.sources.forEach((url, i) => {
    if (!links.has(url)) links.set(url, record.hero + 'の背景　' + (i + 1));
  });
  show(
    '参考資料',
    '<h3>' +
      stage.title +
      '</h3><p class="note">歴史地図の解説と、陣営や物語の背景に関する資料です。</p>' +
      [...links]
        .map(
          ([url, label]) =>
            `<a class="row" target="_blank" rel="noopener noreferrer" href="${url}"><span><small>${new URL(url).hostname}</small><b>${label}</b></span>${icon('external')}</a>`,
        )
        .join(''),
  );
}
$('detail').addEventListener('click', (e) => {
  const step = e.target.closest('[data-chapter]');
  const route = routeFor(active);
  if (!step || !route) return;
  const value = Number(step.dataset.chapter);
  const next = value === 0 && route.opening ? byId.get(route.opening) : route.event;
  select(next, 'chapter', value);
  const current = $('detail').querySelector('[aria-pressed="true"][data-chapter]');
  if (e.detail === 0) current.focus({ preventScroll: true });
});
$('detail').addEventListener('click', handleSelection);
function renderDetail() {
  const exploring = !active && !noRecord;
  $('detail').hidden = exploring && (realmsOnly || visible.length > 0);
  document.querySelector('.workspace').classList.toggle('exploring', $('detail').hidden);
  $('guide').hidden = !$('detail').hidden;
  $('flag-key').hidden = !visible.some(playable);
  $('detail').classList.toggle('chronicle', !!routeFor(active));
  if ($('detail').hidden) {
    $('detail').replaceChildren();
    return;
  }
  if (!active) {
    const other = noRecord ? events.filter((e) => e.country === noRecord) : inPeriod(here());
    const area = noRecord
      ? country(noRecord)
      : [$('nationFilter').value ? country($('nationFilter').value) : $('region').value, $('theme').value].filter(Boolean).join('・');
    $('detail').innerHTML =
      '<div class="empty"><h2>' +
      area +
      '</h2><p>' +
      nowLabel() +
      'に該当する出来事は収録されていません。</p>' +
      (noRecord && other.length
        ? '<button id="other" class="primary">この国・地域の全時代を見る（' + other.length + '件）</button>'
        : '') +
      '<button id="reset" class="secondary">この年代の世界を見る</button></div>';
    if ($('other')) $('other').onclick = () => showList(area + 'の全時代', other);
    $('reset').onclick = () => {
      $('home').click();
    };
    return;
  }
  const e = active;
  const route = routeFor(e);
  const image = playable(e)
    ? '<img alt="" src="./' + (route.stage.scene || route.stage.biome) + '.webp">'
    : cover(e);
  $('detail').innerHTML =
    '<div class="cover">' +
    image +
    (!art(e) && !playable(e) ? '<span class="artkey">時代のイメージ</span>' + locator(e) : '') +
    (playable(e) && chapter === 1 ? badge : '') +
    '<button id="unselect" aria-label="解説を閉じて世界地図に戻る">' +
    icon('close') +
    '</button>' +
    '<button id="save">' +
    icon('save') +
    '</button></div>' +
    '<div class="reading"><div class="meta"><span class="date">' +
    dateLabel(e) +
    '</span><span class="tag">' +
    e.theme +
    '</span></div>' +
    '<div class="art-line">' +
    starLabel(e) +
    '<button id="viewArt">' +
    icon('fit') +
    '挿絵を見る</button></div>' +
    '<h2>' +
    e.title +
    '</h2><button class="location" id="local">' +
    icon('pin') +
    country(e.country) +
    '・' +
    e.place +
    (e.revision && !e.place.includes('目安') ? '（関連地の目安）' : '') +
    icon('next') +
    '</button>' +
    (route ? chapterText(route) : note(e)) +
    '<div class="actions">' +
    (route ? '<button class="source">参考資料' + icon('book') + '</button>' : source(e)) +
    '<button id="compare" class="primary">' +
    icon('compare') +
    '同時代と比較</button></div></div>';
  $('viewArt').onclick = () =>
    show(
      '歴史の風景',
      '<div class="gallery-view">' +
        image +
        '</div><h3>' +
        dateLabel(e) +
        '　' +
        e.title +
        '</h3><p class="note">' +
        country(e.country) +
        ' ・ ' +
        e.place +
        '</p><p class="note">' +
        (playable(e) ? '物語のために描いた想像図です。' : '時代や地域の雰囲気を伝える共通の挿絵です。') +
        '当時の写真や史料ではありません。</p>' +
        credits(e),
    );
  $('unselect').onclick = closeArticle;
  if (route) {
    setupLeader(route.stage);
    if ($('chapterPeople')) $('chapterPeople').onclick = () => openPeople(route);
    $('detail').querySelector('.source').onclick = () => references(route);
  }
  updateSave();
  $('save').onclick = () => {
    if (saved.has(e.id)) saved.delete(e.id);
    else saved.add(e.id);
    updateSave();
    try {
      localStorage.setItem(storageKey, JSON.stringify([...saved]));
    } catch {
      show(
        '保存について',
        '<p>ブラウザの保存機能を利用できないため、今開いているページの中だけで保存します。</p>',
      );
    }
  };
  $('local').onclick = () =>
    showList(
      country(e.country) + 'の全時代',
      events.filter((item) => item.country === e.country),
    );
  $('compare').onclick = compare;
}
function row(item) {
  return (
    '<button class="row" data-event="' +
    item.id +
    '"><span class="thumb">' +
    cover(item) +
    '</span><span><small>' +
    dateLabel(item) +
    '　' +
    country(item.country) +
    (playable(item) ? badge : '') +
    '</small>' +
    starLabel(item) +
    '<b>' +
    item.title +
    '</b></span>' +
    icon('next') +
    '</button>'
  );
}
function rows(items) {
  return items.length
    ? items.map(row).join('')
    : '<p class="note">該当する出来事がありません。年代やキーワードを変えてみてください。</p>';
}
function showList(title, items) {
  show(title, rows(items));
}
function render(mode) {
  renderNations();
  visible = filtered();
  document.body.classList.toggle('battles-only', battlesOnly);
  $('returnMap').hidden = $('allEras').hidden = !battlesOnly;
  syncMarkers();
  renderTime();
  realms.update(steps[era], grain, battlesOnly);
  renderDetail();
  journeys(active);
  if (active) books.mount(active, $('detail').querySelector('.reading'));
  map.update(visible, active, noRecord, mode);
  $('count').textContent = (battlesOnly ? '戦場 ' : '出来事 ') + visible.length + '件';
  const all = inPeriod(here());
  const others = all.filter((e) => e !== active);
  const featured = [
    'de-luther',
    'mx-fall',
    'tr-suleiman',
    'in-panipat',
    'es-magellan',
    'cn-single-whip',
    'pe-cajamarca',
    'ml-tondibi',
  ];
  const rank = (e) => (featured.includes(e.id) ? featured.indexOf(e.id) : 100);
  others.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      Number(playable(b)) - Number(playable(a)) ||
      importance(b) - importance(a) ||
      Boolean(a.revision) - Boolean(b.revision),
  );
  $('total').textContent = nowLabel() + '・全' + all.length + '件';
  $('cards').innerHTML = others
    .slice(0, 32)
    .map(
      (e) =>
        '<button data-event="' +
        e.id +
        '" class="card"><span class="thumb">' +
        cover(e) +
        '</span><span><small>' +
        dateLabel(e) +
        '　' +
        country(e.country) +
        (playable(e) ? badge : '') +
        '</small>' +
        starLabel(e) +
        '<b>' +
        e.title +
        '</b></span></button>',
    )
    .join('');
  $('cards').scrollLeft = 0;
  const nextHash = active ? '#' + active.id : '';
  const params = new URLSearchParams(location.search);
  params.delete('open');
  params.delete('battles');
  if (battlesOnly) params.set('map', 'battles');
  else params.delete('map');
  if (active || grain !== 'era' || era === 7) params.delete('era');
  else params.set('era', era);
  if (grain === 'era') params.delete('grain');
  else params.set('grain', grain);
  if (active || grain === 'era') params.delete('year');
  else params.set('year', focusYear);
  if (chapter !== 1 && playable(active)) params.set('route', chapter === 2 ? 'after' : '1');
  else params.delete('route');
  const nextSearch = params.toString() ? '?' + params.toString() : '';
  if (location.hash !== nextHash || location.search !== nextSearch)
    history.replaceState(null, '', location.pathname + nextSearch + nextHash);
}
function handleSelection(e) {
  const btn = e.target.closest('[data-event],[data-era]');
  if (!btn) return;
  if (btn.dataset.event) select(byId.get(btn.dataset.event));
  else {
    dialog.close();
    const chosen = Number(btn.dataset.era);
    if (grain === 'era') setEra(chosen);
    else setEra(stepAt(grain, periods[chosen][0]));
  }
}
content.addEventListener('click', handleSelection);
$('cards').addEventListener('click', handleSelection);
$('all').onclick = () => showList(nowLabel() + 'の世界', inPeriod(here()));
$('saved').onclick = () => {
  if (saved.size)
    showList(
      '保存した出来事',
      [...saved].reverse().map((id) => byId.get(id)),
    );
  else show('保存した出来事', '<p>解説の右上にあるしおりを押すと、気になる出来事をここに保存できます。</p>');
};
function directory(isSearch) {
  show(
    isSearch ? '出来事を検索' : '世界史年表',
    '<div class="finder">' +
      (isSearch
        ? '<input type="search" id="query" aria-label="検索語" placeholder="国名・都市・人物・西暦など">'
        : '<select aria-label="年代" id="term"><option value="">すべての年代</option>' +
          periods.map((_, i) => '<option value="' + i + '">' + rangeLabel(i) + '</option>').join('') +
          '</select>') +
      '<select aria-label="地域" id="continent"><option value="">すべての地域</option>' +
      regions.map((r) => '<option>' + r + '</option>').join('') +
      '</select>' +
      '<select aria-label="国・地域" id="nation"></select>' +
      '<select aria-label="重要度" id="importance"><option value="1">重要度すべて</option><option value="5">★5 のみ</option><option value="4">★4 以上</option><option value="3">★3 以上</option><option value="2">★2 以上</option></select></div>' +
      '<p class="note">★は学習の目安です。地域を越えた広がりや、後の社会に与えた影響をもとに編集しています。</p>' +
      '<p class="note" id="matches"></p><div id="results"></div>',
  );
  const update = () => {
    const broad = $('continent').value;
    let entries = events.filter(
      (e) =>
        importance(e) >= Number($('importance').value) &&
        (!broad || region(e.country) === broad) &&
        (!$('nation').value || e.country === $('nation').value),
    );
    if (isSearch) entries = search($('query').value, entries);
    else if ($('term').value !== '')
      entries = entries.filter((e) => periodOf(e.year) === Number($('term').value));
    $('matches').textContent = entries.length + '件の出来事';
    const renderPage = (start = 0) => {
      const chunk = entries.slice(start, start + 80);
      const results = $('results');
      if (!start) results.replaceChildren();
      $('moreRows')?.remove();
      results.insertAdjacentHTML('beforeend', rows(chunk));
      const end = start + chunk.length;
      if (end < entries.length) {
        results.insertAdjacentHTML(
          'beforeend',
          '<button class="secondary" id="moreRows">さらに表示（' +
            end +
            ' / ' +
            entries.length +
            '）</button>',
        );
        $('moreRows').onclick = () => renderPage(end);
      }
    };
    renderPage();
    content.scrollTop = 0;
  };
  const countries = [...new Set(events.map((e) => e.country))].sort((a, b) =>
    country(a).localeCompare(country(b), 'ja'),
  );
  $('continent').onchange = () => {
    const broad = $('continent').value;
    $('nation').replaceChildren(
      new Option('すべての国', ''),
      ...countries.filter((c) => !broad || region(c) === broad).map((c) => new Option(country(c), c)),
    );
    update();
  };
  $('importance').onchange = $('nation').onchange = update;
  if (isSearch) {
    $('query').oninput = update;
    $('query').focus();
  } else $('term').onchange = update;
  $('continent').onchange();
}
$('chronology').onclick = () => directory(false);
$('search').onclick = () => directory(true);

function compare(peer) {
  const candidates = inPeriod(periodOf(active.year))
    .filter((e) => e.country !== active.country)
    .sort((a, b) => Math.abs(a.year - active.year) - Math.abs(b.year - active.year));
  const block = (e) =>
    '<section><div class="mini">' +
    cover(e) +
    '</div><small>' +
    dateLabel(e) +
    '・' +
    country(e.country) +
    '</small><h3>' +
    e.title +
    '</h3><p>' +
    e.text +
    '</p>' +
    (credits(e) || source(e)) +
    '</section>';
  show(
    '同じ時代の出来事を比較',
    '<label class="compare-select">比べる相手<select id="other-event">' +
      candidates
        .map(
          (e) =>
            '<option value="' +
            e.id +
            '">' +
            dateLabel(e) +
            '　' +
            country(e.country) +
            '・' +
            e.title +
            '</option>',
        )
        .join('') +
      '</select></label><div class="pair" id="pair"></div><div id="gap"></div>',
  );
  const draw = () => {
    const other = byId.get($('other-event').value);
    $('pair').innerHTML = block(active) + block(other);
    const delta = Math.abs(active.year - other.year);
    $('gap').innerHTML =
      '<b>' +
      (delta
        ? (active.approx || other.approx ? '約' : '') + delta + '年の差'
        : '同じ年' + (active.approx || other.approx ? 'ごろ' : '')) +
      '</b><button class="primary" data-event="' +
      other.id +
      '">地図で見る' +
      icon('arrow') +
      '</button>';
  };
  if (candidates.includes(peer)) $('other-event').value = peer.id;
  $('other-event').onchange = draw;
  draw();
}
function shuffled(items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function quiz() {
  // A quiz needs a period's worth of events, however fine the ruler is.
  const term = periodOf(focusYear);
  const items = inPeriod(term).filter((e) => !e.revision);
  const questions = shuffled(items).slice(0, 5);
  let current = 0,
    score = 0;
  function question() {
    const answer = questions[current];
    const options = shuffled([
      answer,
      ...shuffled(events.filter((e) => !e.revision && periodOf(e.year) !== term)).slice(0, 2),
    ]);
    show(
      '同時代クイズ　' + (current + 1) + ' / 5',
      '<p class="question"><strong>' +
        rangeLabel(term) +
        '</strong>の出来事はどれ？</p><div class="answers">' +
        options.map((e, i) => '<button data-answer="' + i + '">' + e.title + '</button>').join('') +
        '</div><div id="feedback"></div>',
    );
    content.querySelectorAll('[data-answer]').forEach(
      (button) =>
        (button.onclick = () => {
          const correct = options[button.dataset.answer] === answer;
          score += Number(correct);
          content.querySelectorAll('[data-answer]').forEach((b) => {
            const e = options[b.dataset.answer];
            b.disabled = true;
            b.textContent += '（' + dateLabel(e) + '）';
            if (e === answer) b.className = 'correct';
            else if (b === button) b.className = 'incorrect';
          });
          $('feedback').innerHTML =
            '<h3>' +
            (correct ? '正解！' : '正解は「' + answer.title + '」') +
            '</h3><p>' +
            answer.text +
            '</p><button class="primary" id="next-question">' +
            (current < 4 ? '次の問題' : '結果を見る') +
            icon('arrow') +
            '</button>';
          $('next-question').onclick = () => {
            if (++current < questions.length) question();
            else {
              show(
                'クイズの結果',
                '<h3>5問中 ' +
                  score +
                  ' 問正解</h3><button class="primary" id="again">もう一度挑戦</button><p>出題した出来事を地図でふり返ろう。</p>' +
                  rows(questions),
              );
              $('again').onclick = quiz;
            }
          };
          $('next-question').focus();
        }),
    );
  }
  question();
}
$('quiz').onclick = quiz;
$('help').onclick = () =>
  show(
    'ECHOES OF WAR の遊び方',
    '<h3>国ごとの歴史を読む</h3><p>上の「国の歴史」で国を選ぶと、王朝、皇帝や政権の時代、出来事の順に詳しくなります。各時代には版図の移り変わりを示す地図があります。「王朝比較」では、各国の王朝をひとつの時間軸に並べて見られます。</p>' +
      '<h3>日本史と世界史を順に読む</h3><p>地図の下で通史を選ぶと、目次から主な転換点を開けます。解説の最後で別の地域と比較したり、次の出来事に進んだりできます。読んだ位置はブラウザに保存します。</p>' +
      '<h3>年代を選ぶ</h3><p>年を押して西暦・紀元前を入力するか、目盛りを動かして年代を選びます。「目盛り」で時代・世紀・25年・10年・1年を切り替えると、ピンと版図も同じ細かさで分かれます。記録のない年は飛ばします。</p>' +
      '<h3>地図を探索する</h3><p>ピンや国を押して解説を読みます。数字は近くの出来事の件数です。＋で拡大して地図を動かせます。地域を選ぶと、右隣で現在の国・地域まで絞り込めます。年代を動かしても、拡大した場所はそのままです。</p>' +
      '<h3>戦いに参加する</h3><p>赤地に金の旗が参戦できる場所です。「戦場一覧」から全時代の戦場だけを地図に表示したり、「出陣」で直接参加したりできます。地図の下の「歴史の旅」や上の人物一覧から、各地の前史を開くこともできます。「前史」「戦い」「その後」を押すと、歴史を順にたどれます。「戦いに参加」で、当時の人々をモデルにした架空の主人公としてゲームを始めます。</p>' +
      '<h3>版図を比べる</h3><p>「版図のみ」でピンと旗を隠せます。拡大したまま年代を動かし、同じ地域の変化を比較できます。もう一度押すとピンと旗が戻ります。境界が動いた勢力は前の範囲を破線で示し、地図の上に「この間の動き」を並べます。「再生」で選んだ目盛りごとに地図が切り替わり、「停止」で再生前のピン表示に戻ります。</p>' +
      '<h3>重要度の目安</h3><p>★5は世界史の大きな転換点、★4は複数の地域や世代に及ぶ変化、★3は一国や一つの分野の節目、★2は背景を補う話題、★1は地域や個人に焦点を当てた記事です。史料の信頼性・人命の重みやゲームの難易度を表すものではありません。</p>' +
      '<h3>比べる・ふり返る</h3><p>「同時代と比較」で別の国の出来事を並べて読めます。しおりはこのブラウザに保存されます。「クイズ」では今の年代から5問出題します。</p>' +
      '<h3>収録範囲と資料</h3><p>紀元前3500年〜2025年の代表的な出来事を選んで収録しています。年は開始年や代表年を、地点は関連地の一例を示します。「版図」を開くと、代表年の主要な勢力と資料を確認できます。色は支配・影響が及んだおおよその範囲で、個々の出来事と年が異なる場合があります。国名や国ごとの記事検索は現代の位置を基準にしています。</p>' +
      '<p>短い年表ノートは Wikipedia 日本語版の各年の記録から抜粋・編集しています。著者・版・ライセンスは各項目を参照してください。関連地や重要度の自動推定には誤りがあり得ます。挿絵はAIで制作した時代や地域のイメージです。参考資料には外国語のページやPDFも含まれます。地図データは Natural Earth を利用しています。</p>',
  );
window.addEventListener('hashchange', () => {
  const next = byId.get(location.hash.slice(1));
  if (next) select(next, 'world');
  else explore();
});
$('saved').classList.toggle('has-items', saved.size > 0);
if (entry) select(entry, 'world', chapter);
else {
  battlesOnly = params.get('map') === 'battles';
  explore();
  if (params.get('battles') === '1') showBattles();
}
// A link to a page of the history book opens it over the map.
if (params.get('book')) books.open(params.get('book'));
