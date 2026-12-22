import {
  events,
  byId,
  themes,
  regions,
  periods,
  periodOf,
  rangeLabel,
  dateLabel,
  country,
  inPeriod,
  search,
  art,
} from './atlas.js';
import { initMap, project } from './map.js';
import { icon, addIcons } from './icons.js';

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
const start = byId.get(location.hash.slice(1)) || byId.get('jp-honnoji');
let era = periodOf(start.year),
  active = start,
  visible = [],
  noRecord = '';
const map = initMap({
  pick: (e) => select(e, 'stay'),
  chooseGroup: (items) => showList('近くの出来事', items),
  chooseCountry(code) {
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
function pickDefault(items) {
  return (
    items.find((e) => e.country === (noRecord || active?.country)) ||
    items.find((e) => e.country === 'JP') ||
    items[0] ||
    null
  );
}
function filtered() {
  return inPeriod(era, $('region').value, $('theme').value);
}
function clearFilters() {
  $('region').value = '';
  $('theme').value = '';
}
function setEra(index, requestedYear) {
  if (index < 0 || index >= periods.length) return;
  era = index;
  const items = filtered();
  if (requestedYear !== undefined) {
    active =
      items.slice().sort((a, b) => Math.abs(a.year - requestedYear) - Math.abs(b.year - requestedYear))[0] ||
      null;
  } else active = pickDefault(items);
  noRecord = '';
  render($('region').value ? 'area' : 'world');
}
function select(item, mode) {
  if (dialog.open) dialog.close();
  era = periodOf(item.year);
  if (!filtered().includes(item)) clearFilters();
  active = item;
  noRecord = '';
  render(mode);
  if (mode !== 'stay') window.scrollTo({ top: 0, behavior: 'instant' });
}
function updateFilters() {
  const items = filtered();
  if (!items.includes(active)) active = pickDefault(items);
  noRecord = '';
  render($('region').value ? 'area' : 'world');
}
$('region').onchange = updateFilters;
$('theme').onchange = updateFilters;
$('home').onclick = () => {
  clearFilters();
  noRecord = '';
  updateFilters();
};
$('past').onclick = () => setEra(era - 1);
$('future').onclick = () => setEra(era + 1);
$('slider').oninput = (e) => setEra(Number(e.target.value));
function buildScale() {
  for (const [start, end, label] of [
    [0, 2, '古代'],
    [3, 5, '中世'],
    [6, 9, '近世'],
    [10, 12, '近代'],
    [13, 15, '現代'],
  ]) {
    const btn = document.createElement('button');
    btn.style.left = ((start + end) / 30) * 100 + '%';
    btn.textContent = label;
    btn.onclick = () => setEra(start);
    $('epochs').append(btn);
  }
  const labels = {
    0: '紀元前3500',
    2: '1',
    3: '500',
    4: '1000',
    5: '1200',
    6: '1400',
    7: '1500',
    8: '1600',
    9: '1700',
    10: '1800',
    12: '1900',
    14: '1946',
    15: '1990',
  };
  periods.forEach((_, idx) => {
    const mark = document.createElement('i');
    mark.style.left = (idx / 15) * 100 + '%';
    $('ticks').append(mark);
    if (labels[idx]) {
      const btn = document.createElement('button');
      btn.style.left = mark.style.left;
      btn.textContent = labels[idx];
      btn.title = rangeLabel(idx);
      btn.onclick = () => setEra(idx);
      $('years').append(btn);
    }
  });
}
buildScale();
function renderTime() {
  $('past').disabled = era === 0;
  $('future').disabled = era === 15;
  $('era').innerHTML =
    '<strong>' + rangeLabel(era).slice(0, -1) + '<small> 年</small></strong>' + icon('down');
  $('era').setAttribute('aria-label', rangeLabel(era) + '。年代を選択');
  $('slider').value = era;
  $('slider').setAttribute('aria-valuetext', rangeLabel(era));
  document.querySelector('.scale').style.setProperty('--pos', (era / 15) * 100 + '%');
  document
    .querySelectorAll('#years button')
    .forEach((b) => b.classList.toggle('lit', b.title === rangeLabel(era)));
  [...$('epochs').children].forEach((b, idx) =>
    b.classList.toggle('lit', idx === [0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4][era]),
  );
}
$('era').onclick = () => {
  show(
    '年代を選ぶ',
    '<form id="year-form"><select aria-label="紀元" id="ad"><option value="1">西暦</option><option value="-1">紀元前</option></select>' +
      '<input id="year" aria-label="年" type="number" inputmode="numeric" placeholder="例 1582" min="1" max="2025" required><button class="primary">この年を含む年代へ</button></form>' +
      '<p class="note">その年に最も近い出来事を、選んだ年代の中から表示します。</p><div class="choices">' +
      periods
        .map(
          ([, , name], i) =>
            '<button class="' +
            (i === era ? 'chosen' : '') +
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
    setEra(periodOf(year), year);
  };
};
function cover(item, compact = false) {
  const src = art(item)?.replace('./assets/', '../');
  if (src) return '<img alt="" src="' + src + '" loading="lazy">';
  if (compact) return '<span class="cover-alt"><img alt="" src="../rose.svg"></span>';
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
function source(item) {
  return (
    '<a class="source" href="' +
    item.source +
    '" target="_blank" rel="noopener noreferrer">参考資料' +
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
function renderDetail() {
  if (!active) {
    const other = noRecord ? events.filter((e) => e.country === noRecord) : inPeriod(era);
    const area = noRecord
      ? country(noRecord)
      : [$('region').value, $('theme').value].filter(Boolean).join('・');
    $('detail').innerHTML =
      '<div class="empty"><h2>' +
      area +
      '</h2><p>' +
      rangeLabel(era) +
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
  $('detail').innerHTML =
    '<div class="cover">' +
    cover(e) +
    '<button id="save">' +
    icon('save') +
    '</button></div>' +
    '<div class="reading"><div class="meta"><span class="date">' +
    dateLabel(e) +
    '</span><span class="tag">' +
    e.theme +
    '</span></div>' +
    '<h2>' +
    e.title +
    '</h2><button class="location" id="local">' +
    icon('pin') +
    country(e.country) +
    '・' +
    e.place +
    icon('next') +
    '</button>' +
    '<p>' +
    e.text +
    '</p><div class="actions">' +
    source(e) +
    '<button id="compare" class="primary">' +
    icon('compare') +
    '同時代と比較</button></div></div>';
  if (['jp-honnoji', 'gr-marathon', 'mx-fall'].includes(e.id)) {
    const join = document.createElement('a');
    join.href = '../../?stage=' + e.id;
    join.className = 'primary';
    join.style.cssText = 'width:100%;margin-top:12px;justify-content:center;background:#843825';
    join.textContent = 'この時代の戦場へ';
    document.querySelector('.reading').append(join);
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
    cover(item, true) +
    '</span><span><small>' +
    dateLabel(item) +
    '　' +
    country(item.country) +
    '</small><b>' +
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
  visible = filtered();
  renderTime();
  map.update(visible, active, noRecord, mode);
  $('count').textContent = '出来事 ' + visible.length + '件';
  renderDetail();
  const all = inPeriod(era);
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
  others.sort((a, b) => rank(a) - rank(b));
  $('total').textContent = rangeLabel(era) + '・全' + all.length + '件';
  $('cards').innerHTML = others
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
        '</small><b>' +
        e.title +
        '</b></span></button>',
    )
    .join('');
  $('cards').scrollLeft = 0;
  const nextHash = active ? '#' + active.id : '';
  if (location.hash !== nextHash)
    history.replaceState(null, '', location.pathname + location.search + nextHash);
}
function handleSelection(e) {
  const btn = e.target.closest('[data-event],[data-era]');
  if (!btn) return;
  if (btn.dataset.event) select(byId.get(btn.dataset.event));
  else {
    dialog.close();
    setEra(Number(btn.dataset.era));
  }
}
content.addEventListener('click', handleSelection);
$('cards').addEventListener('click', handleSelection);
$('all').onclick = () => showList(rangeLabel(era) + 'の世界', inPeriod(era));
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
      '<select aria-label="国・地域" id="nation"><option value="">すべての国・地域</option>' +
      [...new Set(events.map((e) => e.country))]
        .sort((a, b) => country(a).localeCompare(country(b), 'ja'))
        .map((c) => '<option value="' + c + '">' + country(c) + '</option>')
        .join('') +
      '</select></div>' +
      '<p class="note" id="matches"></p><div id="results"></div>',
  );
  const update = () => {
    let entries = events.filter((e) => !$('nation').value || e.country === $('nation').value);
    if (isSearch) entries = search($('query').value, entries);
    else if ($('term').value !== '')
      entries = entries.filter((e) => periodOf(e.year) === Number($('term').value));
    $('matches').textContent = entries.length + '件の出来事';
    $('results').innerHTML = rows(entries);
    content.scrollTop = 0;
  };
  $('nation').onchange = update;
  if (isSearch) {
    $('query').oninput = update;
    $('query').focus();
  } else $('term').onchange = update;
  update();
}
$('chronology').onclick = () => directory(false);
$('search').onclick = () => directory(true);

function compare() {
  const candidates = inPeriod(era)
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
    source(e) +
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
  const items = inPeriod(era);
  const questions = shuffled(items).slice(0, 5);
  let current = 0,
    score = 0;
  function question() {
    const answer = questions[current];
    const options = shuffled([
      answer,
      ...shuffled(events.filter((e) => periodOf(e.year) !== era)).slice(0, 2),
    ]);
    show(
      '同時代クイズ　' + (current + 1) + ' / 5',
      '<p class="question"><strong>' +
        rangeLabel(era) +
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
    '世界史アトラスの使い方',
    '<h3>年代を選ぶ</h3><p>年を押して西暦・紀元前を入力するか、目盛りを動かして年代を選びます。目盛りは時代ごとに間隔が異なります。</p>' +
      '<h3>地図を探索する</h3><p>ピンや国を押して解説を読みます。数字は近くの出来事の件数です。＋で拡大して地図を動かせます。地域とテーマの絞り込みは地図に適用されます。</p>' +
      '<h3>比べる・ふり返る</h3><p>「同時代と比較」で別の国の出来事を並べて読めます。しおりはこのブラウザに保存されます。「クイズ」では今の年代から5問出題します。</p>' +
      '<h3>収録範囲と資料</h3><p>紀元前3500年〜2025年の代表的な出来事を選んで収録しています。年は開始年や代表年を、地点は関連地の一例を示します。現在の国名と簡略化した境界線は位置を探すための目安で、当時の領域を表しません。</p>' +
      '<p>挿絵はAIで制作した時代や地域のイメージです。参考資料には外国語のページやPDFも含まれます。地図データは Natural Earth を利用しています。</p>',
  );
window.addEventListener('hashchange', () => {
  const next = byId.get(location.hash.slice(1));
  if (next) select(next, 'world');
});
render('world');
