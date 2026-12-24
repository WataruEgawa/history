import { dateLabel, search } from '../../atlas.js';
import { icon } from '../../icons.js';
import { army } from './armies.js';
import { historicalCast } from './leaders.js';
import { dialogue, portrait } from './lines.js';
import { routes } from './routes.js';
import { lifespan } from '../../data/lifespans.js';

// The game runs at the site root, the atlas beside its faces/ directory.
const face = (src) => src.replace('./assets/game/', './');
const source = (url, label) =>
  `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}${icon('external')}</a>`;
const image = (src) => `<img src="${face(src)}" alt="" width="354" height="354" loading="lazy">`;
const life = (name) => (lifespan(name) ? `<span class="life">${lifespan(name)}</span>` : '');
const portraitNote = '肖像は、資料をもとに想像を交えて描いたものです。';

function profile({ face, role, name, bio, life: years = '' }, link = '') {
  return `<section class="person-profile">
    ${image(face)}
    <div><small>${role}</small><h3>${name}</h3>${years}</div>
    <div class="person-bio"><p>${bio}</p>${link}</div>
  </section>`;
}

function chapter(route) {
  const { event, stage, record } = route;
  const enemy = army(stage);
  const sources = new Map([[event.source, event.title]]);
  record.sources.forEach((url, i) => sources.set(url, record.sourceTitles[i]));
  sources.set(enemy.url, enemy.reference);
  const people = historicalCast(stage).map((person) =>
    profile({ ...person, life: life(person.name) }, person.source ? source(person.source, person.label) : ''),
  );
  const characters = [
    { face: portrait(stage), role: '主人公', name: record.hero, bio: record.outfit },
    { face: portrait(stage, 'soldier'), role: enemy.name, name: enemy.soldier, bio: enemy.uniform },
    {
      face: portrait(stage, 'boss'),
      role: '精鋭隊長（創作）',
      name: stage.boss,
      bio: '「' + dialogue(stage, record.hero, 3).text + '」',
    },
  ];
  return `<div class="people-page">
    <div class="people-toolbar">
      <span>${dateLabel(event)}　${stage.place}</span>
      <button id="openCast">${icon('book')}人物一覧</button>
    </div>
    <h3 class="people-section">歴史上の人物</h3>
    <p class="people-note">${portraitNote}</p>
    ${people.join('')}
    <h3 class="people-section">物語の登場人物と衣装</h3>
    <p class="people-note">軍の名称は史実に基づいています。主人公や個々の兵士、ボス、台詞、伝令はゲームのために創作しました。</p>
    ${(record.hero === record.person ? characters.slice(1) : characters).map((person) => profile(person)).join('')}
    <h3 class="people-section">出来事・人物・衣装の参考資料</h3>
    <div class="people-sources">${[...sources].map(([url, label]) => source(url, label)).join('')}</div>
  </div>`;
}

// Faces of the figures a text names, for pages without a painting of their own.
const faces = new Map();
for (const route of routes)
  for (const { name, face: src } of historicalCast(route.stage))
    if (name.replace(/[・=]/g, '').length > 2 && !faces.has(name)) faces.set(name, face(src));
export function faceIn(text) {
  for (const [name, src] of faces) if (text.includes(name)) return { name, src };
}

export function initPeople({ show, select, dialog }) {
  const content = dialog.querySelector('#content');
  const people = new Map();
  for (const route of routes) {
    for (const person of historicalCast(route.stage)) {
      const existing = people.get(person.name);
      if (existing) {
        existing.related.push(route);
        existing.index.text += ' ' + route.event.title + ' ' + dateLabel(route.event);
        continue;
      }
      people.set(person.name, {
        related: [],
        route,
        person,
        // Use the atlas's kana and date matching, scoped to this person.
        index: {
          ...route.event,
          text: [person.name, person.role, route.stage.title, route.stage.place].join(' '),
        },
      });
    }
  }
  const entries = [...people.values()];
  function biography(entry, back) {
    const { person, route } = entry;
    const { event, stage, record } = route;
    const link = source(person.source || record.sources[0], person.label || record.sourceTitles[0]);
    show(
      person.name,
      `<div class="people-page people-reader">
      ${profile({ ...person, life: life(person.name), name: dateLabel(event) + '　' + stage.title }, link)}
      <p class="people-note">${portraitNote}　政治指導者など、現地にいなかった人物も含みます。</p>
      ${entry.related.map((r) => `<button class="row" data-event="${r.event.id}">${dateLabel(r.event)}　${r.event.title}${icon('next')}</button>`).join('')}
      <div class="people-actions">
        <button id="fromBiography">${icon('map')}地図で歴史をたどる</button>
        <button id="returnCast">${icon('prev')}人物一覧に戻る</button>
      </div>
    </div>`,
    );
    content.querySelector('#fromBiography').onclick = () => select(event, 'world', 0);
    content.querySelector('#returnCast').onclick = back;
  }

  function gallery(query = '', scroll = 0, focus) {
    const tiles = entries.map(
      ({ person, route }) => `
      <button class="fromCast">
        <span>${image(person.face)}<small>${dateLabel(route.event)}</small></span>
        <b>${person.name}</b>
        ${life(person.name)}
        <small>${route.stage.title}</small>
      </button>`,
    );
    show(
      '人物図鑑',
      `<div class="people-page people-gallery">
      <div class="people-toolbar">
        <label>${icon('search')}<input type="search" placeholder="人名・出来事・年代" aria-label="人物を検索"></label>
        <span role="status"></span>
      </div>
      <p class="people-note">${portraitNote}</p>
      <div class="people-grid">${tiles.join('')}</div>
      <p class="people-empty" hidden>該当する人物がいません。別の言葉で検索してください。</p>
    </div>`,
    );
    const input = content.querySelector('input');
    const buttons = content.querySelectorAll('.fromCast');
    const index = entries.map((entry) => entry.index);
    const filter = () => {
      const matches = new Set(search(input.value, index));
      buttons.forEach((button, i) => {
        button.hidden = !matches.has(index[i]);
      });
      content.querySelector('[role="status"]').textContent = matches.size + ' / ' + entries.length + ' 人';
      content.querySelector('.people-empty').hidden = matches.size > 0;
    };
    input.value = query;
    input.oninput = filter;
    filter();
    buttons.forEach((button, i) => {
      button.onclick = () => {
        const top = content.scrollTop;
        const term = input.value;
        biography(entries[i], () => gallery(term, top, i));
      };
    });
    content.scrollTop = scroll;
    buttons[focus]?.focus({ preventScroll: true });
  }

  document.getElementById('people').onclick = () => gallery();
  return function openPeople(route) {
    show(route.stage.title, chapter(route));
    content.querySelector('#openCast').onclick = () => gallery();
  };
}
