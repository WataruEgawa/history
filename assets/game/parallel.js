import { nations } from '../../data/nations/index.js';
import { yearLabel } from '../../atlas.js';
import { icon } from '../../icons.js';

// Dynasties of every country on one scale of years. Closer scales reveal the
// shorter states first and then the reigns inside each dynasty.
export const scales = [
  ['概観', 0.55],
  ['王朝', 1.6],
  ['皇帝・時期', 4.5],
];
const first = -3500,
  last = 2025;
const span = last - first;
const hues = ['#8f3b34', '#27685c', '#3c5a8c', '#76497f', '#93602b', '#2d7280', '#6d6c2a', '#8b3d63'];
const key = 'echoes:lanes';

// States of one country that overlap in time stand side by side.
export function pack(ages) {
  const shared = (a, b) => Math.min(a.to, b.to) - Math.max(a.from, b.from);
  // A short handover, as from Ming to Qing, only notches the two blocks.
  const brief = (a, b) => shared(a, b) <= Math.min(a.to - a.from, b.to - b.from) * 0.13;
  const columns = [];
  const placed = [...ages]
    .sort((a, b) => a.from - b.from || b.to - a.to)
    .map((age) => {
      let column = columns.findIndex((list) => list.every((q) => brief(q, age)));
      if (column < 0) column = columns.push([]) - 1;
      columns[column].push(age);
      return { age, column };
    });
  // A state with no contemporary fills the whole lane.
  return placed.map((p) => {
    const others = placed.filter((q) => q !== p && shared(p.age, q.age) > 0);
    const rival = others.some((q) => !brief(p.age, q.age));
    const mates = others.filter((q) => brief(p.age, q.age) && q.column === p.column);
    return {
      ...p,
      columns: columns.length,
      width: rival ? 1 : columns.length,
      notchTop: Math.max(0, ...mates.filter((q) => q.age.from <= p.age.from).map((q) => q.age.to - p.age.from)),
      notchEnd: Math.max(0, ...mates.filter((q) => q.age.from > p.age.from).map((q) => p.age.to - q.age.from)),
    };
  });
}

export function parallel(root, { crumbs, year, lane, goTo }) {
  let chosen;
  try {
    chosen = JSON.parse(localStorage.getItem(key));
  } catch {
    /* The choice of lanes is only a convenience. */
  }
  chosen = new Set((chosen || nations.map((n) => n.id)).filter((id) => nations.some((n) => n.id === id)));
  if (!chosen.size) chosen = new Set(nations.map((n) => n.id));
  if (lane) chosen.add(lane);
  let zoom = 1;
  root.innerHTML = `${crumbs}
    <div class="lane-tools"><div role="group" aria-label="細かさ">${scales.map(([name], i) => `<button data-zoom="${i}">${name}</button>`).join('')}</div>
      <details class="lane-pick"><summary>国を選ぶ</summary><div></div></details></div>
    <div class="lane-view" tabindex="0" aria-label="王朝の並行年表"><div class="lane-heads"></div><div class="lane-body"></div></div>
    <button class="year-line" title="この年の地図を見る"><b></b>${icon('map')}地図で見る</button>`;
  const view = root.querySelector('.lane-view'),
    heads = root.querySelector('.lane-heads'),
    body = root.querySelector('.lane-body'),
    line = root.querySelector('.year-line');
  let current = year || 1500;
  // The year at the reading line, a third of the way down the view.
  const reading = () => view.clientHeight * 0.36;
  let pixels = scales[zoom][1];
  const scale = () => pixels;
  const read = () => {
    let y = Math.round((view.scrollTop + reading() - heads.offsetHeight) / scale() + first);
    y = Math.max(first, Math.min(last, y)) || 1;
    current = y;
    line.querySelector('b').textContent = yearLabel(y) + '年';
  };
  const seek = (y) => {
    view.scrollTop = (y - first) * scale() + heads.offsetHeight - reading();
    read();
  };
  function draw() {
    const kept = current;
    const px = scale();
    const shown = nations.filter((n) => chosen.has(n.id));
    const narrow = view.clientWidth < 600;
    const unit = narrow ? 92 : 112;
    const packs = shown.map((n) => pack(n.ages));
    const widths = packs.map((p) => unit * Math.min(2, p[0].columns));
    const total = widths.reduce((a, b) => a + b, 0) + 52;
    const grid = `grid-template-columns:52px ${widths.map((w) => w + 'px').join(' ')};width:${total}px`;
    heads.style.cssText = grid;
    heads.innerHTML = '<i></i>' + shown.map((n) => `<button data-book="${n.id}">${n.name}</button>`).join('');
    root.classList.toggle('fine', zoom === 2);
    body.style.cssText = grid + `;height:${span * px}px`;
    const every = [500, 100, 50][zoom];
    let ticks = '';
    for (let y = -3500; y <= last; y += every)
      ticks += `<span style="top:${((y || 1) - first) * px}px">${y < 0 ? '前' + -y : y || 1}</span>`;
    body.innerHTML =
      `<div class="ticks" style="--every:${every * px}px">${ticks}</div>` +
      shown
        .map(
          (n, i) =>
            '<div class="lane">' +
            packs[i]
              .map(({ age, column, width, columns, notchTop, notchEnd }, k) => {
                const height = (age.to - age.from) * px;
                if (height < 11) return '';
                const cut =
                  notchTop || notchEnd
                    ? `;clip-path:polygon(${notchTop ? 51 : 0}% 0,100% 0,100% calc(100% - ${notchEnd * px}px),${notchEnd ? 49 : 100}% calc(100% - ${notchEnd * px}px),${notchEnd ? 49 : 100}% 100%,0 100%,0 ${notchTop * px}px,${notchTop ? 51 : 0}% ${notchTop * px}px);--drop:${notchTop * px}px`
                    : '';
                const inner =
                  zoom === 2
                    ? age.reigns
                        .filter((r) => (r.to - r.from) * px >= 17)
                        .map(
                          (r) =>
                            `<button data-book="${n.id}/${age.id}/${r.id}" style="top:${(r.from - age.from) * px}px;height:${(r.to - r.from) * px - 1}px"><span>${r.name}</span></button>`,
                        )
                        .join('')
                    : '';
                return `<div class="reach" style="--hue:${hues[(k + i * 3) % hues.length]};top:${(age.from - first) * px}px;height:${height - 1}px;left:${(column / columns) * 100}%;width:${(width / columns) * 100}%${cut}">
                  <button class="state" data-book="${n.id}/${age.id}" title="${age.name}　${yearLabel(age.from)}〜${yearLabel(age.to)}年"><span>${age.name}${height > 48 ? `<small>${yearLabel(age.from)}〜</small>` : ''}</span></button>${inner}</div>`;
              })
              .join('') +
            '</div>',
        )
        .join('');
    for (const b of root.querySelectorAll('[data-zoom]'))
      b.setAttribute('aria-pressed', String(Number(b.dataset.zoom) === zoom));
    current = kept;
    seek(kept);
  }
  const picker = root.querySelector('.lane-pick div');
  function choices() {
    const areas = [...new Set(nations.map((n) => n.area))];
    picker.innerHTML =
      `<div class="sets"><button data-set="">すべて</button>${areas.map((a) => `<button data-set="${a}">${a}</button>`).join('')}</div>` +
      nations
        .map((n) => `<button data-lane-id="${n.id}" aria-pressed="${chosen.has(n.id)}">${n.name}</button>`)
        .join('');
  }
  picker.onclick = (e) => {
    const set = e.target.closest('[data-set]'),
      one = e.target.closest('[data-lane-id]');
    if (set) {
      const area = set.dataset.set;
      chosen = new Set(nations.filter((n) => !area || n.area === area).map((n) => n.id));
    } else if (one) {
      const id = one.dataset.laneId;
      if (!chosen.delete(id)) chosen.add(id);
      else if (!chosen.size) chosen.add(id);
    } else return;
    try {
      localStorage.setItem(key, JSON.stringify([...chosen]));
    } catch {
      /* Private browsing may disable storage. */
    }
    choices();
    draw();
  };
  root.querySelector('.lane-tools > div').onclick = (e) => {
    const pick = e.target.closest('[data-zoom]');
    if (!pick) return;
    zoom = Number(pick.dataset.zoom);
    pixels = scales[zoom][1];
    draw();
  };
  function magnify(factor) {
    read();
    pixels = Math.max(0.25, Math.min(12, pixels * factor));
    zoom = pixels < 1 ? 0 : pixels < 3 ? 1 : 2;
    draw();
  }
  root.addEventListener('magnify', (e) => magnify(1.5 ** e.detail));
  root.addEventListener('refit', () => seek(current));
  const distance = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  let pinch = 0;
  view.addEventListener('touchstart', (e) => {
    pinch = e.touches.length === 2 ? distance(e.touches) : 0;
  }, { passive: true });
  view.addEventListener('touchmove', (e) => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    const next = distance(e.touches);
    if (next > 0 && Math.abs(Math.log(next / pinch)) > 0.12) {
      magnify(next / pinch);
      pinch = next;
    }
  }, { passive: false });
  view.addEventListener('wheel', (e) => {
    if (!e.ctrlKey || !e.deltaY) return;
    e.preventDefault();
    magnify(Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) / 300));
  }, { passive: false });
  view.onscroll = read;
  line.onclick = () => goTo(current);
  choices();
  draw();
  if (lane) {
    const head = heads.querySelector(`[data-book="${lane}"]`);
    if (head) view.scrollLeft = head.offsetLeft - 60;
  }
}
