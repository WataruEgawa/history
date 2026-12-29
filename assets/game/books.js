import { art, byId, events, country, yearLabel, dateLabel, region } from '../../atlas.js';
import { nations } from '../../data/nations/index.js';
import { realms, worldAt, extent } from '../../data/realms/index.js';
import { paint } from './realms.js';
import { project } from '../../map.js';
import { icon } from '../../icons.js';
import { english, tr } from './i18n.js';
import { importance, starLabel } from './importance.js';
import { parallel } from './parallel.js';
import { faceIn } from './people.js';
import world from '../../data/world.js';

export { nations };
export const years = (p) => yearLabel(p.from) + ' – ' + (p.to >= 2025 ? '現在' : yearLabel(p.to) + '年');
const inside = (p, year) => year >= p.from && year <= p.to;

// Every article belongs to a chapter: new ones are written into it, older
// ones and the short chronicle notes join by country and date.
for (const n of nations) {
  const local = events.filter((e) => n.codes.includes(e.country) && !e.lookup);
  for (const age of n.ages) {
    age.path = n.id + '/' + age.id;
    age.nation = n;
    age.items = age.own.map((id) => byId.get(id));
    age.notes = [];
    for (const r of age.reigns) {
      r.path = age.path + '/' + r.id;
      r.age = age;
      r.nation = n;
      r.items = r.own.map((id) => byId.get(id));
      r.notes = [];
    }
    if (!age.apart)
      for (const e of local) {
        // The later chapter takes the year in which one reign follows another.
        const home =
          age.reigns.findLast((r) => inside(r, e.year) && r.from !== r.to) || (inside(age, e.year) && age);
        if (home) home[e.revision ? 'notes' : 'items'].push(e);
      }
    for (const p of [age, ...age.reigns]) p.items.sort((a, b) => a.year - b.year);
    age.all = [...age.items, ...age.reigns.flatMap((r) => r.items)].sort((a, b) => a.year - b.year);
    age.records = age.notes.length + age.reigns.reduce((sum, r) => sum + r.notes.length, 0);
  }
  n.path = n.id;
  n.all = [...new Set(n.ages.flatMap((a) => a.all))];
}
const homes = new Map();
for (const n of nations)
  for (const age of n.ages)
    for (const p of [age, ...age.reigns])
      for (const e of p.items) if (!homes.has(e.id) || p.own.includes(e.id)) homes.set(e.id, p);
export const homeOf = (e) => homes.get(e.id);
const chapterOrder = (n) => n.ages.flatMap((a) => (a.reigns.length ? a.reigns : [a]));

export function find(path) {
  const [first, second, third] = path.split('/');
  const n = nations.find((x) => x.id === first);
  const age = n?.ages.find((a) => a.id === second);
  return age?.reigns.find((r) => r.id === third) || age || n;
}

// Names of dynasties and rulers inside an article lead to their own pages.
const terms = new Map();
for (const n of nations)
  for (const p of n.ages.flatMap((a) => [a, ...a.reigns]))
    if (/^[^・、とのから（]{3,}$/.test(p.name) && !/時代$|植民地/.test(p.name)) {
      const name = tr(p.name).replace(/^The /, '');
      // English prose needs whole names, not single common words.
      if (!english || /^[A-Z].{4,}$/.test(name)) terms.set(name, p.path);
    }
const names = [...terms.keys()].sort((a, b) => b.length - a.length).join('|');
const pattern = new RegExp(english ? `\\b(?:${names.replace(/[()]/g, '\\$&')})\\b` : names, 'g');
export function linked(text, own = '') {
  const used = new Set([own]);
  return tr(text).replace(pattern, (name) => {
    const path = terms.get(name);
    if (used.has(path)) return name;
    used.add(path);
    return `<button class="term" data-book="${path}">${name}</button>`;
  });
}

// The map of a chapter follows its realms through every recorded border.
const byName = new Map(realms.map((r) => [r.name, r]));
const boxes = new Map();
function box(area) {
  if (boxes.has(area)) return boxes.get(area);
  const rings = area.split('|').flatMap((ring) => {
    if (!/^[A-Z]{2}$/.test(ring)) return [ring.split(' ').map((s) => project(...s.split(',').map(Number)))];
    return (world[ring] || []).map((flat) => {
      const points = [];
      for (let i = 0; i < flat.length; i += 2) points.push(project(flat[i] / 10, flat[i + 1] / 10));
      return points;
    });
  });
  const bounds = rings.map((ring) => {
    const xs = ring.map((p) => p[0]),
      ys = ring.map((p) => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  });
  const size = (b) => (b[2] - b[0]) * (b[3] - b[1]);
  const top = Math.max(...bounds.map(size));
  const joined = bounds.filter((b) => size(b) > top * 0.08).reduce(join);
  boxes.set(area, joined);
  return joined;
}
const join = (a, b) => [
  Math.min(a[0], b[0]),
  Math.min(a[1], b[1]),
  Math.max(a[2], b[2]),
  Math.max(a[3], b[3]),
];
// A small chart of the place an article speaks of, with its realms that year.
export function chart(e) {
  const [x, y] = project(e.lon, e.lat);
  const w = 132,
    h = 88;
  const left = Math.max(0, Math.min(1440 - w, x - w / 2)),
    top = y - h / 2;
  const near = worldAt(e.year).filter((s) => {
    const b = box(s.area);
    return b[2] > left && b[0] < left + w && b[3] > top && b[1] < top + h;
  });
  const side = x - left > w * 0.62 ? -1 : 1;
  return `<svg class="chart" viewBox="${left.toFixed(1)} ${top.toFixed(1)} ${w} ${h}" aria-hidden="true"><use href="#land" class="ground"/><g stroke-width=".35">${near.map(paint).join('')}</g><circle cx="${x}" cy="${y}" r="5.5"/><circle class="spot" cx="${x}" cy="${y}" r="2.4"/><text x="${(x + side * 7.5).toFixed(1)}" y="${(y + 2.6).toFixed(1)}" text-anchor="${side > 0 ? 'start' : 'end'}">${e.place}</text></svg>`;
}
export function territory(page) {
  const age = page.age || page;
  const own = (age.realms || []).map((name) => byName.get(name)).filter(Boolean);
  const phases = own.flatMap((r) =>
    r.phases.filter((p) => p.from <= page.to && p.to >= page.from).map((p) => ({ ...p, realm: r })),
  );
  if (!phases.length) return null;
  const marks = [...new Set(phases.map((p) => Math.max(p.from, page.from)))].sort((a, b) => a - b);
  // A single overseas empire must not shrink the homeland to a dot.
  let [x1, y1, x2, y2] = phases.map((p) => box(p.area)).reduce(join);
  const pad = Math.max(8, (x2 - x1) * 0.12, (y2 - y1) * 0.12);
  let w = Math.max(x2 - x1 + pad * 2, (y2 - y1 + pad * 2) * 1.5, 60);
  w = Math.min(w, 1440);
  const h = w / 1.5,
    cx = Math.max(w / 2, Math.min(1440 - w / 2, (x1 + x2) / 2)),
    cy = (y1 + y2) / 2;
  const view = [cx - w / 2, cy - h / 2, w, h];
  const at = (year) => {
    const states = worldAt(year);
    const mine = states.filter((s) => age.realms.includes(s.name));
    const others = states.filter((s) => !age.realms.includes(s.name));
    const named = w > 600 ? others.slice(0, 9) : others;
    const placed = [];
    const label = (s, main) => {
      const [x, y] = project(s.lon, s.lat);
      const size = w / (main ? 21 : 32);
      const name = tr(s.name.replace(/（.*?）/g, ''));
      const half = (name.length * size * (english ? 0.56 : 1)) / 2;
      if (x - half < view[0] || x + half > view[0] + w || y < view[1] + size || y > view[1] + h - size) return '';
      if (placed.some((b) => Math.abs(b.x - x) < b.half + half && Math.abs(b.y - y) < size * 1.15)) return '';
      placed.push({ x, y, half });
      return `<text class="${main ? 'main' : ''}" x="${x.toFixed(1)}" y="${(y + size / 3).toFixed(1)}" font-size="${size.toFixed(1)}" stroke-width="${(size / 5).toFixed(1)}">${name}</text>`;
    };
    const changes = own
      .map((r) => r.phases.find((p) => p.from === year && p.change))
      .filter(Boolean)
      .map((p) => p.change);
    return {
      markup:
        `<use href="#land" class="ground"/><g class="others" stroke-width="${w / 900}">${others.map(paint).join('')}</g>` +
        `<g class="mine" stroke-width="${w / 380}">${mine.map(paint).join('')}</g>` +
        [...mine].sort((a, b) => extent(b.area) - extent(a.area)).map((s) => label(s, true)).join('') +
        named.map((s) => label(s, false)).join(''),
      caption: changes.join('　') || mine.map((s) => s.name).join('、'),
    };
  };
  return { marks, view, at };
}

export function initBooks({ show, select, dialog, content, cover, playable, goTo, focus }) {
  // A portrait joins the scene when the text names someone in the gallery.
  const scene = (e) => {
    const sitter = !art(e) && !playable(e) && faceIn(e.title + e.text);
    return cover(e) + (sitter ? `<img class="sitter" src="${sitter.src}" alt="" loading="lazy">` : '');
  };
  const picture = (e) => `<span class="plate">${scene(e)}</span>`;
  // Scenes are shared by many articles: on one page a repeat becomes a chart.
  const fresh = (e) => {
    const view = scene(e);
    const again = printed.has(view);
    printed.add(view);
    if (!again) return `<span class="plate">${view}</span>`;
    if (printed.has(e.place)) return '';
    printed.add(e.place);
    return `<span class="plate">${chart(e)}</span>`;
  };
  let printed = new Set();
  // Chapters on one page show different scenes, set in the country itself.
  let used = new Set();
  const face = (p) => {
    const home = (list) =>
      list
        .filter((e) => p.nation.codes.includes(e.country))
        .sort((a, b) => importance(b) + Number(!!art(b)) * 2 - importance(a) - Number(!!art(a)) * 2);
    const near = home(p.all || p.items);
    const pool = [...near, ...home((p.age || p).all), byId.get(p.nation.cover)];
    const pick = near.find((e) => !used.has(cover(e))) || pool[0];
    used.add(cover(pick));
    return pick;
  };
  const trail = (page) => {
    const chain = [['', '国ごとの歴史']];
    if (page) {
      const n = page.nation || page;
      chain.push([n.path, n.name]);
      if (page.age) chain.push([page.age.path, page.age.name]);
      if (page !== n) chain.push([page.path, page.name]);
    }
    return chain;
  };
  const crumbs = (chain) =>
    `<div class="way"><button class="back" data-back="${chain.at(-2)?.[0] ?? ''}">${icon('prev')}戻る</button><nav class="crumbs" aria-label="現在の場所">` +
    chain
      .map(([path, name], i) =>
        i === chain.length - 1
          ? `<b aria-current="page">${name}</b>`
          : `<button data-book="${path}">${name}</button><i>›</i>`,
      )
      .join('') +
    '</nav></div>';
  const row = (e) =>
    `<button class="moment" data-article="${e.id}">${picture(e)}<span><small>${dateLabel(e)}${playable(e) ? '　⚑ 参戦可' : ''}</small><b>${e.title}</b></span>${icon('next')}</button>`;
  const article = (e, own) => {
    const plate = fresh(e);
    return `<article class="entry${plate ? '' : ' plain'}">${plate && `<button class="look" data-article="${e.id}" aria-label="${e.title}を詳しく">${plate}</button>`}
      <div><small>${dateLabel(e)}　${country(e.country)}・${e.place}</small><h4>${e.title}</h4><p>${linked(e.text, own)}</p>
      <div class="links"><button data-article="${e.id}">詳しく</button><button data-map="${e.id}">地図で見る</button></div></div></article>`;
  };
  const records = (page) => {
    const list = page.age || !page.reigns ? page.notes : [...page.notes, ...page.reigns.flatMap((r) => r.notes)];
    if (!list.length) return '';
    return `<details class="records" data-records="${page.path}"><summary>同じ時期の年表記録　${list.length}件</summary>
      <p class="note">Wikipedia日本語版の年表から抜粋した短い記録です。関連地は自動推定で、誤りがあり得ます。</p><div></div></details>`;
  };
  // What the rest of the world was doing while this chapter ran.
  const beside = (page) => {
    const middle = Math.round((page.from + page.to) / 2) || 1;
    const peers = nations
      .filter((n) => n !== page.nation)
      .map((n) => n.ages.find((a) => inside(a, middle)))
      .filter(Boolean)
      .sort((a, b) => Number(b.nation.area === page.nation.area) - Number(a.nation.area === page.nation.area));
    return `<section><h3>同じころの世界<small>${yearLabel(middle)}年</small></h3><div class="peers">${peers
      .map((a) => `<button data-book="${a.path}"><small>${a.nation.name}</small>${a.name}</button>`)
      .join('')}</div><button class="secondary wide" data-book="parallel" data-year="${middle}">王朝を並べて見る</button></section>`;
  };
  const atlasBox = (page) => {
    const land = territory(page);
    if (!land) return '';
    return `<figure class="territory"><div class="territory-view"><svg viewBox="${land.view.map((v) => v.toFixed(1)).join(' ')}" role="img" aria-label="${page.name}の版図"></svg></div>
      <div class="territory-scale">
        <button data-factor="${1 / 1.5}" aria-label="${en ? 'Zoom map out' : '版図を縮小'}">−</button>
        <button data-factor="1" aria-label="${en ? 'Reset map' : '版図を元に戻す'}">100%</button>
        <button data-factor="1.5" aria-label="${en ? 'Zoom map in' : '版図を拡大'}">＋</button>
      </div>
      <figcaption><b></b><span></span></figcaption>
      ${land.marks.length > 1 ? `<div class="stepper"><button data-step="-1" aria-label="前の版図">${icon('prev')}</button><input type="range" min="0" max="${land.marks.length - 1}" value="0" aria-label="版図の年"><button data-step="1" aria-label="次の版図">${icon('next')}</button></div>` : ''}</figure>`;
  };
  const turn = (page) => {
    const order = chapterOrder(page.nation);
    const i = order.indexOf(page);
    const link = (p, label) =>
      p ? `<button data-book="${p.path}"><small>${label}</small>${p.name}</button>` : '<span></span>';
    return `<div class="turning">${link(order[i - 1], '前の時代')}${link(order[i + 1], '次の時代')}</div>`;
  };

  function home() {
    const areas = [...new Set(nations.map((n) => n.area))];
    return `<div class="book">${crumbs(trail())}
      <p class="lead">国を選ぶと、王朝、皇帝や政権の時代、ひとつひとつの出来事へと順に詳しくなります。</p>
      <button class="compare-banner" data-book="parallel"><span><strong>王朝を並べて見る</strong><small>${nations.length}の国・地域を、ひとつの時間軸で</small></span>${icon('arrow')}</button>
      ${areas
        .map(
          (area) =>
            `<h3>${area}</h3><div class="shelf">${nations
              .filter((n) => n.area === area)
              .map(
                (n) =>
                  `<button data-book="${n.path}">${picture(byId.get(n.cover))}<span><b>${n.name}</b><small>${n.ages.length}の時代　出来事${n.all.length}件</small></span></button>`,
              )
              .join('')}</div>`,
        )
        .join('')}</div>`;
  }
  function nationPage(n) {
    return `<div class="book">${crumbs(trail(n))}
      <header class="opening">${picture(byId.get(n.cover))}<div><h2>${n.name}の歴史</h2></div></header>
      <p class="lead">${n.note}</p>
      <h3>時代の流れ</h3>
      <ol class="ages">${n.ages
        .map(
          (a) => `<li><button data-book="${a.path}"><span class="when">${years(a)}</span>${picture(face(a))}
        <span class="what"><b>${a.name}</b><span>${a.note}</span><small>${a.reigns.length > 1 ? a.reigns.length + 'の時期　' : ''}出来事${a.all.length}件</small></span></button></li>`,
        )
        .join('')}</ol>
      <button class="secondary wide" data-book="parallel" data-lane="${n.id}">ほかの国の王朝と並べて見る</button></div>`;
  }
  // The great turns of a dynasty: its rise, its borders and its five-star events.
  const turns = (age) =>
    age.all
      .map((e) => ({ e, weight: importance(e) + (/版図|成立|滅/.test(e.title) ? 3 : 0) }))
      .filter((x) => x.weight >= 5)
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 9)
      .map((x) => x.e)
      .sort((a, b) => a.year - b.year);
  function agePage(age) {
    const big = age.reigns.length ? turns(age) : [];
    return `<div class="book">${crumbs(trail(age))}
      <header class="opening">${picture(face(age))}<div><small>${years(age)}</small><h2>${age.name}</h2></div></header>
      <p class="lead">${linked(age.note, age.path)}</p>
      ${atlasBox(age)}
      ${big.length ? `<section><h3>大きな流れ</h3><div class="moments">${big.map(row).join('')}</div></section>` : ''}
      ${age.items.length ? `<section>${age.items.map((e) => article(e, age.path)).join('')}</section>` : ''}
      ${
        age.reigns.length
          ? `<section><h3>時期ごとに詳しく</h3><div class="reigns">${age.reigns
              .map(
                (r) =>
                  `<button data-book="${r.path}">${picture(face(r))}<span><small>${years(r)}</small><b>${r.name}</b><span>${r.note}</span><small>出来事${r.items.length}件</small></span>${icon('next')}</button>`,
              )
              .join('')}</div></section>`
          : ''
      }
      ${records(age)}${beside(age)}${age.reigns.length ? '' : turn(age)}</div>`;
  }
  function reignPage(r) {
    return `<div class="book">${crumbs(trail(r))}
      <header class="opening">${picture(face(r))}<div><small>${r.age.name}　${years(r)}</small><h2>${r.name}</h2></div></header>
      <p class="lead">${linked(r.note, r.path)}</p>
      ${atlasBox(r)}
      <section><h3>この時代の出来事</h3>${r.items.map((e) => article(e, r.path)).join('') || '<p class="note">下の年表記録に、この時期の出来事があります。</p>'}</section>
      ${records(r)}${beside(r)}${turn(r)}</div>`;
  }
  function articlePage(e) {
    const page = homeOf(e);
    const list = page?.items || [];
    const i = list.indexOf(e);
    const near = events
      .filter((x) => !x.revision && region(x.country) !== region(e.country))
      .sort((a, b) => Math.abs(a.year - e.year) - Math.abs(b.year - e.year) || importance(b) - importance(a))
      .slice(0, 4);
    const chain = page ? [...trail(page), ['article/' + e.id, e.title]] : [['', '国ごとの歴史'], ['article/' + e.id, e.title]];
    const [x, y] = project(e.lon, e.lat);
    const side = (item, label) =>
      item ? `<button data-article="${item.id}"><small>${label}　${dateLabel(item)}</small>${item.title}</button>` : '<span></span>';
    return `<div class="book">${crumbs(chain)}
      <header class="opening tall">${picture(e)}<div><small>${dateLabel(e)}　${e.theme}</small><h2>${e.title}</h2></div></header>
      <div class="facts">${starLabel(e)}<span>${icon('pin')}${country(e.country)}・${e.place}</span></div>
      <p class="lead">${linked(e.text)}</p>
      <p class="note">挿絵は時代や地域のイメージです。</p>
      <figure class="territory"><svg viewBox="${[Math.max(0, Math.min(1200, x - 120)), y - 80, 240, 160].map((v) => v.toFixed(1)).join(' ')}" role="img" aria-label="${e.place}の位置"><use href="#land" class="ground"/><g class="mine" stroke-width=".5">${worldAt(e.year).map(paint).join('')}</g><circle class="spot" cx="${x}" cy="${y}" r="4"/></svg>
        <figcaption><b>${yearLabel(e.year)}年</b><span>${e.place}の位置と、このころの主な勢力</span></figcaption></figure>
      <div class="actions"><button class="primary" data-map="${e.id}">${icon('map')}世界地図で見る</button>
        <a class="secondary" href="${e.source}" target="_blank" rel="noopener noreferrer">${e.lookup ? 'Wikipediaで調べる' : '参考資料を読む'}${icon('external')}</a></div>
      <section><h3>同じころ、別の地域では</h3><div class="moments">${near.map(row).join('')}</div></section>
      ${page ? `<div class="turning">${side(list[i - 1], '前')}${side(list[i + 1], '次')}</div>` : ''}</div>`;
  }

  function wire(page) {
    const land = page && !page.ages && territory(page);
    const figure = content.querySelector('.territory');
    if (land && figure) {
      const viewport = figure.querySelector('.territory-view');
      const svg = viewport.querySelector('svg');
      let factor = 1;
      viewport.style.aspectRatio = land.view[2] + ' / ' + land.view[3];
      const buttons = figure.querySelectorAll('[data-factor]');
      function resizeMap(step) {
        const x = (viewport.scrollLeft + viewport.clientWidth / 2) / viewport.scrollWidth;
        const y = (viewport.scrollTop + viewport.clientHeight / 2) / viewport.scrollHeight;
        factor = step === 1 ? 1 : Math.max(1, Math.min(5, factor * step));
        svg.style.width = factor * 100 + '%';
        svg.style.maxHeight = factor * 52 + 'dvh';
        viewport.scrollLeft = x * viewport.scrollWidth - viewport.clientWidth / 2;
        viewport.scrollTop = y * viewport.scrollHeight - viewport.clientHeight / 2;
        buttons[0].disabled = factor === 1;
        buttons[1].textContent = Math.round(factor * 100) + '%';
        buttons[2].disabled = factor === 5;
      }
      for (const button of buttons) button.onclick = () => resizeMap(Number(button.dataset.factor));
      resizeMap(1);
      const field = figure.querySelector('input');
      const draw = (i) => {
        const { markup, caption } = land.at(land.marks[i]);
        figure.querySelector('svg').innerHTML = markup;
        figure.querySelector('b').textContent = yearLabel(land.marks[i]) + '年ごろ';
        figure.querySelector('figcaption span').textContent = caption;
        if (!field) return;
        field.value = i;
        field.setAttribute('aria-valuetext', yearLabel(land.marks[i]) + '年');
        const [back, on] = figure.querySelectorAll('[data-step]');
        back.disabled = !i;
        on.disabled = i === land.marks.length - 1;
      };
      // Open on the widest extent, the picture a textbook would print.
      const own = (i) =>
        worldAt(land.marks[i])
          .filter((s) => (page.age || page).realms.includes(s.name))
          .reduce((sum, s) => sum + extent(s.area), 0);
      draw(land.marks.reduce((b, _, i) => (own(i) > own(b) ? i : b), 0));
      if (field) {
        field.oninput = () => draw(Number(field.value));
        for (const b of figure.querySelectorAll('[data-step]'))
          b.onclick = () => draw(Number(field.value) + Number(b.dataset.step));
      }
    }
    for (const fold of content.querySelectorAll('.records'))
      fold.ontoggle = () => {
        const holder = fold.querySelector('div');
        if (!fold.open || holder.children.length) return;
        const p = find(fold.dataset.records);
        const list = (p.age || !p.reigns ? p.notes : [...p.notes, ...p.reigns.flatMap((r) => r.notes)]).sort(
          (a, b) => a.year - b.year,
        );
        const more = (start) => {
          holder.querySelector('.secondary')?.remove();
          holder.insertAdjacentHTML('beforeend', list.slice(start, start + 40).map(row).join(''));
          if (start + 40 >= list.length) return;
          holder.insertAdjacentHTML('beforeend', '<button class="secondary wide">さらに表示</button>');
          holder.lastElementChild.onclick = () => more(start + 40);
        };
        more(0);
      };
  }

  const url = (path) => {
    const params = new URLSearchParams(location.search);
    for (const key of ['open', 'battles']) params.delete(key);
    if (path === null) params.delete('book');
    else params.set('book', path || 'home');
    const query = params.toString();
    return location.pathname + (query ? '?' + query : '') + location.hash;
  };
  let turning = false;
  const controls = document.createElement('div');
  controls.className = 'book-controls';
  const en = document.documentElement.lang === 'en';
  controls.innerHTML = `<button class="compact-back" aria-label="${en ? 'Back' : '戻る'}">‹</button>
    <button data-size="-1" aria-label="${en ? 'Zoom out' : '縮小'}">−</button>
    <button data-size="1" aria-label="${en ? 'Zoom in' : '拡大'}">＋</button>
    <button class="fold-book" aria-expanded="true"></button>`;
  dialog.querySelector('.dialog-head').insertBefore(controls, dialog.querySelector('#close'));
  const fold = controls.querySelector('.fold-book');
  let size = 100;
  function foldBar(compact) {
    controls.classList.toggle('compact', compact);
    fold.setAttribute('aria-expanded', String(!compact));
    fold.textContent = compact ? (en ? 'Show ▾' : '開く ▾') : (en ? 'Hide ▴' : '畳む ▴');
    content.querySelector('.lanes')?.dispatchEvent(new Event('refit'));
  }
  foldBar(false);
  fold.onclick = () => foldBar(!controls.classList.contains('compact'));
  controls.querySelector('.compact-back').onclick = () => content.querySelector('.way .back')?.click();
  for (const button of controls.querySelectorAll('[data-size]')) {
    button.onclick = () => {
      const book = content.querySelector('.book');
      const step = Number(button.dataset.size);
      if (book.classList.contains('lanes')) {
        book.dispatchEvent(new CustomEvent('magnify', { detail: step }));
        return;
      }
      const position = content.scrollTop / book.getBoundingClientRect().height;
      size = Math.max(75, Math.min(175, size + step * 12.5));
      book.style.zoom = size + '%';
      content.scrollTop = position * book.getBoundingClientRect().height;
    };
  }
  function draw(path, options = {}) {
    shown = path;
    turning = true;
    used = new Set();
    printed = new Set();
    if (path === 'parallel') {
      show('王朝を並べて見る', '<div class="book lanes"></div>');
      parallel(content.querySelector('.lanes'), {
        crumbs: crumbs([['', '国ごとの歴史'], ['', '王朝を並べて見る']]),
        year: options.year ?? focus(),
        lane: options.lane,
        goTo(year) {
          leave();
          dialog.close();
          goTo(year);
        },
      });
    } else if (path.startsWith('article/')) {
      const e = byId.get(path.slice(8));
      if (!e) return draw('');
      show('歴史の本', articlePage(e));
    } else {
      const page = path && find(path);
      show('歴史の本', !page ? home() : page.ages ? nationPage(page) : page.reigns ? agePage(page) : reignPage(page));
      content.querySelector('.book').style.zoom = size + '%';
      wire(page);
    }
    turning = false;
    ribbon.hidden = true;
    const trail = content.querySelector('.crumbs');
    trail.scrollLeft = trail.scrollWidth;
  }
  // Each page is a step in the browser's history, so the phone's back
  // gesture returns to the chapter before.
  function open(path, options) {
    path = path === 'home' ? '' : path;
    // Steps taken inside the book can be undone one by one.
    const depth = dialog.open && content.querySelector('.book') ? (history.state?.depth ?? 0) + 1 : 0;
    remember();
    history.pushState({ book: path, depth }, '', url(path));
    draw(path, options);
  }
  // Going back returns to the same line of the page, not to its top.
  const spots = new Map();
  let shown = null;
  function remember() {
    if (shown !== null && content.querySelector('.book')) spots.set(shown, content.scrollTop);
  }
  function back(parent) {
    if (history.state?.depth > 0) history.back();
    else if (shown === '') dialog.close();
    else {
      history.replaceState({ book: parent, depth: 0 }, '', url(parent));
      draw(parent);
    }
  }
  // After a jump to the map this ribbon keeps the way back to the page.
  const ribbon = document.createElement('div');
  ribbon.className = 'book-ribbon';
  ribbon.hidden = true;
  ribbon.innerHTML = `<button>${icon('prev')}<span></span></button><button aria-label="戻るボタンを消す">${icon('close')}</button>`;
  document.body.append(ribbon);
  let left = '';
  ribbon.firstElementChild.onclick = () => {
    open(left);
    content.scrollTop = spots.get(left) || 0;
  };
  ribbon.lastElementChild.onclick = () => (ribbon.hidden = true);
  function leave() {
    remember();
    left = shown || '';
    const page = left.startsWith('article/') ? byId.get(left.slice(8)) : find(left);
    ribbon.querySelector('span').textContent =
      left === 'parallel' ? '王朝比較に戻る' : `「${page ? page.title || page.name : '国ごとの歴史'}」に戻る`;
    ribbon.hidden = false;
  }
  content.addEventListener('click', (e) => {
    const link = e.target.closest('[data-back],[data-book],[data-article],[data-map]');
    if (!link || !content.querySelector('.book')) return;
    if ('back' in link.dataset) return back(link.dataset.back);
    if (link.dataset.map) leave();
    if (link.dataset.map) return select(byId.get(link.dataset.map), 'world');
    if (link.dataset.article) return open('article/' + link.dataset.article);
    open(link.dataset.book, {
      year: link.dataset.year && Number(link.dataset.year),
      lane: link.dataset.lane,
    });
  });
  dialog.addEventListener('close', () => {
    if (!turning && new URLSearchParams(location.search).has('book')) history.replaceState(null, '', url(null));
  });
  window.addEventListener('popstate', () => {
    const path = new URLSearchParams(location.search).get('book');
    if (path) {
      const page = path === 'home' ? '' : path;
      draw(page);
      content.scrollTop = spots.get(page) || 0;
    }
    else if (dialog.open && content.querySelector('.book')) dialog.close();
  });
  return {
    open,
    // The reader on the map points back to its place in the book.
    mount(e, reading) {
      const page = e && homeOf(e);
      if (!page) return;
      const button = document.createElement('button');
      button.className = 'in-book';
      button.innerHTML = `${icon('book')}<span><small>${page.nation.name}の歴史${page.age ? '　' + page.age.name : ''}</small>${page.name}の時期を読む</span>${icon('next')}`;
      button.onclick = () => open(page.path);
      reading.append(button);
    },
  };
}
